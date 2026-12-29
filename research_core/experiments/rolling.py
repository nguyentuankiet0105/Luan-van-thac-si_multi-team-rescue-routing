"""Diễn tập liên tục cho web: khi có sự cố, mỗi đội lập lại kế hoạch từ đúng chỗ đang đứng.

Bộ thực nghiệm trong `runner` cố ý cho các đội xuất phát lại từ căn cứ, để mọi thuật toán gặp đúng cùng một
chuỗi bài toán. Ở đây chỉ có một dòng thời gian: các đội đi theo phương án cứu được nhiều điểm
nhất của thuật toán đầu tiên, các thuật toán khác giải cùng bài toán tại từng mốc để so sánh.
"""
from __future__ import annotations

import math
from collections.abc import Iterator
from dataclasses import dataclass, field, replace

from research_core.domain.models import EpochResult, Event, Plan, Scenario
from research_core.expert.engine import ExpertSystem
from research_core.mmas.solver import MMASConfig, MMASSolver
from research_core.objectives.instance import TaskInstance
from research_core.oracle.cache import CostMatrixCache
from research_core.roadgraph.graph import RoadGraph
from research_core.roadgraph.passability import PassabilityLayer

from .runner import PRESETS, SuiteConfig, make_rng


@dataclass(frozen=True)
class TeamState:
    """Đội ở đầu một mốc. Đội làm nốt việc dở trong `ready` phút rồi mới theo kế hoạch mới từ `node`."""

    node: int
    time_left: float  # tính từ đầu mốc, gồm cả `ready`
    fuel_left: float
    ready: float = 0.0
    serving: int | None = None  # điểm đang cứu dở
    move: tuple[int, float, float] | None = None  # (mã cạnh ±(id+1), đã đi tới tỉ lệ nào, số phút đi nốt)
    load: int = 0  # số người trên xe sau khi làm xong việc dở
    boarding: int = 0  # trong đó có bao nhiêu người đang được đưa lên xe ở điểm `serving`

    def as_dict(self) -> dict:
        out = {"node": self.node, "ready": round(self.ready, 2)}
        if self.serving is not None:
            out |= {"serving": self.serving, "boarding": self.boarding}
        if self.load:
            out["load"] = self.load
        if self.move:
            out["move"] = [self.move[0], round(self.move[1], 4)]
        return out


@dataclass
class Step:
    event: Event
    teams: tuple[TeamState, ...]
    done: dict[int, int]  # điểm không còn ai (kể cả nhóm cuối đang lên xe) -> đội
    left: tuple[int, ...]  # số người còn ở mỗi điểm
    inst: TaskInstance
    cache: CostMatrixCache
    results: dict[str, EpochResult] = field(default_factory=dict)


def priority(inst: TaskInstance):
    """Thứ tự chọn phương án để thi hành: cứu nhiều điểm nhất trước, rồi mới xét thời gian và rủi ro.

    Hàm vô hướng một mình có thể bỏ lại điểm vẫn tới được khi quỹ thời gian đã cạn dần.
    """
    return lambda p: (p.objectives[2], inst.scalar(p))


def advance(graph: RoadGraph, step: Step, plan: Plan, minutes: float
            ) -> tuple[tuple[TeamState, ...], dict[int, int], tuple[int, ...]]:
    """Cho các đội đi theo `plan` trong `minutes` phút: (trạng thái mới, các điểm đã nhận, số người còn ở mỗi điểm)."""
    done, left, out = dict(step.done), list(step.left), []
    for k, (team, route) in enumerate(zip(step.teams, plan.routes)):
        state, taken = _advance_team(graph, step, k, team, route, minutes)
        out.append(state)
        for s, count in taken:
            left[s] -= count
            if not left[s]:
                done[s] = k
    return tuple(out), done, tuple(left)


def _advance_team(graph, step, k, team, route, minutes) -> tuple[TeamState, list[tuple[int, int]]]:
    inst, cache = step.inst, step.cache
    v, end = cache.scenario.teams[k].vehicle, inst.K + inst.n
    budget = max(team.time_left - minutes, 0.0)
    if minutes < team.ready:  # vẫn chưa xong việc dở của mốc trước
        move = team.move
        if move:
            code, at, total = move
            move = code, at + (1 - at) * minutes / team.ready, total
        return replace(team, time_left=budget, ready=team.ready - minutes, move=move), []
    t, node, fuel, load, cur = team.ready, team.node, team.fuel_left, team.load, k
    rest, taken = dict(enumerate(step.left)), []
    for j in inst.visits(k, route):
        path, leg, _, burn = cache.leg(v, cur, j)
        if minutes < t + leg:
            return _on_road(graph, path, node, (minutes - t) / leg, leg, budget, fuel, burn, load), taken
        t += leg
        fuel -= burn
        node, cur = cache.terminals[j], j
        if j >= end:
            load = 0
            continue
        s = j - inst.K
        count, first = min(rest[s], inst.seats[k] - load), all(s != x for x, _ in taken)
        load, rest[s] = load + count, rest[s] - count
        taken.append((s, count))
        if first and minutes < t + inst.service[s]:
            return TeamState(node, budget, fuel, t + inst.service[s] - minutes, s, load=load, boarding=count), taken
        t += inst.service[s] if first else 0
    return TeamState(node, budget, fuel, load=load), taken


def _on_road(graph, path, node, share, leg, left, fuel, burn, load) -> TeamState:
    """Đội đang ở giữa một cạnh: đi hết cạnh đó rồi mới đổi hướng. Tốc độ trong chặng coi là đều, như trên web."""
    total = sum(graph.edges[e].length_m for e in path)
    gone, cum = share * total, 0.0
    for e in path:
        edge = graph.edges[e]
        code, end = (e + 1, edge.v) if edge.u == node else (-(e + 1), edge.u)
        if gone < cum + edge.length_m or e == path[-1]:
            at = min(max((gone - cum) / edge.length_m, 0.0), 1.0) if edge.length_m else 1.0
            reach = (cum + edge.length_m) / total
            ready = max(leg * (reach - share), 0.0)
            return TeamState(end, left, fuel - burn * reach, ready, move=(code, at, ready), load=load)
        cum += edge.length_m
        node = end
    raise AssertionError("chặng rỗng")


def run_rolling(cfg: SuiteConfig, sc: Scenario, graph: RoadGraph, algorithms: tuple[str, ...],
                expert: ExpertSystem | None = None) -> Iterator[Step]:
    solvers = {}
    for i, name in enumerate(algorithms):
        if not name.startswith("mmas"):
            raise ValueError(f"Diễn tập liên tục chỉ hỗ trợ MMAS, không phải {name}")
        conf = replace(MMASConfig(**cfg.mmas), **PRESETS[name])
        # Chỉ thuật toán đầu được ghi từng vòng lặp để web chiếu lại quá trình tìm.
        solvers[name] = MMASSolver(conf, make_rng(cfg.algo_seed, sc.scenario_seed), record=i == 0)
    layer = PassabilityLayer(graph, sorted({t.vehicle for t in sc.teams}), expert)
    teams = tuple(TeamState(t.depot_node, t.time_budget_min, t.fuel_budget) for t in sc.teams)
    done: dict[int, int] = {}
    left = tuple(s.people for s in sc.sites)
    step: Step | None = None
    for ev in sc.events:
        if step:
            main = step.results[algorithms[0]]
            plan = min(main.archive, key=priority(step.inst))
            teams, done, left = advance(graph, step, plan, ev.t_sim - step.event.t_sim)
            if len(done) == len(sc.sites) and not any(t.load for t in teams):
                return  # mọi người đã về trạm, sự cố sau không đổi được gì
        layer.apply(ev.changes)
        # Điểm đã có đội tới thì sơ cứu xong rồi, người còn lại chỉ chờ xe.
        now = replace(sc, bases=sc.stations, sites=tuple(
            x if p == x.people else replace(x, people=p, service_min=0.0) for x, p in zip(sc.sites, left)), teams=tuple(
            replace(t, depot_node=x.node, time_budget_min=max(x.time_left - x.ready, 0.0),
                    fuel_budget=max(x.fuel_left, 0.0), load=x.load) for t, x in zip(sc.teams, teams)))
        cache = CostMatrixCache(layer, now, risk_mode=cfg.risk_mode)
        inst = cache.instance()
        # Điểm đã xong có thời gian phục vụ vô hạn nên không đội nào nhận lại được.
        inst = replace(inst, service=[math.inf if s in done else x for s, x in enumerate(inst.service)])
        step = Step(ev, teams, done, left, inst, cache)
        for name, solver in solvers.items():
            solver.drop_sites(set(done))
            step.results[name] = solver.solve(inst, cfg.iterations)
        yield step
