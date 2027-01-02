"""Lịch trình từng lần dừng của một phương án, gồm cả phần xe đường bộ đón tiếp người mà xuồng đưa lên bờ.

Đàn kiến chỉ xếp thứ tự các điểm. Từ thứ tự đó, `timeline` dựng đúng từng chặng, mỗi lần xuồng trả người ở điểm tập kết
sinh ra một việc đón tiếp, rồi chèn việc này vào tuyến xe đường bộ ở chỗ làm tăng ít nhất giờ xe về cộng giờ người chờ.
Bước chèn là tất định, không đổi bài toán mà các thuật toán được so sánh.
"""
from __future__ import annotations

from dataclasses import dataclass, field, replace

from research_core.objectives.instance import INF, TaskInstance
from research_core.oracle.boats import LAUNCH_MIN, UNLOAD_MIN, Part
from research_core.oracle.cache import CostMatrixCache


@dataclass(frozen=True)
class Task:
    site: int
    people: int
    service: float = 0.0
    there: float = 0.0  # phút sớm nhất có người ở đó


@dataclass(frozen=True)
class Stop:
    """Một chặng đi rồi dừng. kind: site (đón) | drop (xuồng trả người) | station | launch (hạ hoặc kéo xuồng)."""

    kind: str
    node: int
    leg: Part
    arrive: float
    begin: float
    leave: float
    site: int = -1
    took: int = 0
    load: int = 0
    again: bool = False
    afloat: bool = False


@dataclass
class Timeline:
    stops: list[list[Stop]]
    stranded: dict[int, int] = field(default_factory=dict)  # điểm tập kết -> số người chưa có xe nào kịp tới đón

    @property
    def end(self) -> float:
        return max((x[-1].leave for x in self.stops if x), default=0.0)


def itinerary(inst: TaskInstance, cache: CostMatrixCache, k: int, tasks: list[Task], slots: dict[int, int]
              ) -> list[Stop] | None:
    """Các lần dừng của đội k khi làm lần lượt `tasks`. None nếu có chặng không đi được hoặc quá quỹ thời gian."""
    name, v, N = inst.vehicles[k], cache.scenario.teams[k].vehicle, inst.K + inst.n
    boat, base = v in cache.boats, inst.base[inst.vehicles[k]]
    (load, came), t, cur, fuel, out = inst.start(k), inst.free(k), k, 0.0, []
    afloat, seen = cache.scenario.teams[k].afloat, set()
    limit = t + inst.time_budget[k] + 1e-6

    def go(j: int, kind: str, **x) -> None:
        nonlocal t, cur, fuel, load, afloat, came
        if boat:
            parts = cache.boat_leg[v, cur, j].parts
        else:
            path, minutes, risk, burn = cache.leg(v, cur, j)
            parts = (Part(False, tuple(path), minutes, risk, burn),)
        first, last = cache.ends(v, cur, j)
        if came >= 0 and first == came:  # quay đầu xong mới đi, tính chung vào giờ của chặng
            parts = (replace(parts[0], minutes=parts[0].minutes + cache.about(v, cur, j)), *parts[1:])
        if last >= 0 or boat:
            came = last
        for i, p in enumerate(parts):
            arrive = t + p.minutes
            fuel += p.fuel
            if i < len(parts) - 1:  # đổi giữa xe kéo và mặt nước ở điểm tập kết
                afloat = not parts[i + 1].towed
                t = arrive + LAUNCH_MIN
                out.append(Stop("launch", _end(cache, cur, parts[: i + 1]), p, arrive, arrive, t, load=load,
                                afloat=afloat))
                continue
            begin = max(arrive, x.get("there", 0.0))
            took = x.get("took", -load)
            load += took
            t = begin + x.get("stay", 0.0)
            afloat = boat and not p.towed
            out.append(Stop(kind, cache.terminals[j], p, arrive, begin, t, x.get("site", -1), took, load,
                            x.get("again", False), afloat))
        cur = j

    def home() -> bool:
        if inst.home[name][0][cur] == INF:
            return False
        j = N + base[cur]
        if boat:
            go(j, "drop", site=slots.get(cache.terminals[j], -1), stay=UNLOAD_MIN)
        else:
            go(j, "station", stay=inst.boarding(load))
        return True

    for task in tasks:
        j, rest, first = inst.K + task.site, task.people, True
        if load and (load + rest > inst.seats[k] or inst.time[name][cur][j] == INF) and not home():
            return None
        while rest:
            direct = inst.time[name][cur][j] if cur < N else (0.0 if cache.leg(v, cur, j)[0] is not None else INF)
            if direct == INF and cur != j:
                return None
            took = min(rest, inst.seats[k] - load)
            rest -= took
            stay = max(inst.boarding(took), task.service if first else 0.0)
            go(j, "site", site=task.site, took=took, there=task.there, stay=stay,
               again=not first or task.site in seen)
            first = False
            if rest and not home():
                return None
        seen.add(task.site)
    idle = not boat and not load and inst.home[name][0][cur] < INF \
        and cache.terminals[cur] == cache.terminals[N + base[cur]]
    if (load or not boat) and not idle and not home():
        return None if tasks else []
    return None if tasks and (t > limit or fuel > inst.fuel_budget[k] + 1e-6) else out


def _end(cache: CostMatrixCache, cur: int, parts) -> int:
    node = cache.terminals[cur]
    for p in parts:
        for e in p.edges:
            x = cache.layer.graph.edges[e]
            node = x.v if x.u == node else x.u
    return node


def timeline(inst: TaskInstance, cache: CostMatrixCache, routes, slots: dict[int, int] | None = None) -> Timeline:
    """`slots` là {nút điểm tập kết: số thứ tự điểm}, để người xuồng đưa tới được xe đường bộ đón tiếp."""
    slots = slots or {}
    there = inst.there or (0.0,) * inst.n
    tasks = [[Task(s, inst.people[s], inst.service[s], there[s]) for s in r] for r in routes]
    stops = [itinerary(inst, cache, k, x, slots) or [] for k, x in enumerate(tasks)]
    road = [k for k, t in enumerate(cache.scenario.teams) if t.vehicle not in cache.boats]
    jobs = sorted((x.leave, x.site, -x.took) for k, s in enumerate(stops) if k not in road
                  for x in s if x.kind == "drop" and x.took and x.site >= 0)
    out = Timeline(stops)
    for ready, site, count in jobs:
        job, best = Task(site, count, 0.0, ready), None
        for k in road:
            now = stops[k][-1].leave if stops[k] else inst.free(k)
            for i in range(len(tasks[k]) + 1):
                new = itinerary(inst, cache, k, [*tasks[k][:i], job, *tasks[k][i:]], slots)
                if new is None:
                    continue
                last = max(x.begin for x in new if x.site == site and x.begin >= ready)
                cost = (new[-1].leave - now + last - ready, k, i)
                if best is None or cost < best[0]:
                    best = cost, new
        if best is None:
            out.stranded[site] = out.stranded.get(site, 0) + count
            continue
        (_, k, i), stops[k] = best
        tasks[k].insert(i, job)
    return out
