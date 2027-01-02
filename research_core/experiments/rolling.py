"""Diễn tập liên tục cho web: khi có sự cố, mỗi đội lập lại kế hoạch từ đúng chỗ đang đứng.

Bộ thực nghiệm trong `runner` cố ý cho các đội xuất phát lại từ căn cứ, để mọi thuật toán gặp đúng cùng một
chuỗi bài toán. Ở đây chỉ có một dòng thời gian: các đội đi theo phương án cứu được nhiều điểm
nhất của thuật toán đầu tiên, các thuật toán khác giải cùng bài toán tại từng mốc để so sánh.

Người chờ cũng có dòng thời gian của họ: mỗi nhóm đi bộ tới điểm tập kết được chỉ định nếu có lối an toàn (`assembly`),
còn người được xuồng đưa lên bờ thì chờ ở điểm tập kết cho xe đường bộ tới. Mỗi điểm tập kết ở mép nước chiếm một chỗ
dành sẵn ở cuối danh sách điểm (source = "handover"), nên số điểm của bài toán không đổi giữa các mốc.
"""
from __future__ import annotations

import math
from collections.abc import Iterator
from dataclasses import dataclass, field, replace

from research_core.domain.models import (
    TOW,
    VEHICLES,
    EpochResult,
    Event,
    Hazard,
    Plan,
    Scenario,
    VehicleType,
    VictimSite,
)
from research_core.expert.engine import ExpertSystem
from research_core.mmas.solver import MMASConfig, MMASSolver
from research_core.objectives.instance import TaskInstance
from research_core.oracle.assembly import Guide, Walkers
from research_core.oracle.boats import BoatNetwork, carriers
from research_core.oracle.cache import CostMatrixCache
from research_core.roadgraph.graph import RoadGraph
from research_core.roadgraph.passability import PassabilityLayer

from .relay import Timeline, timeline
from .runner import PRESETS, SuiteConfig, make_rng

SLOTS = 8  # số điểm tập kết ở mép nước tối đa trong cả lượt diễn tập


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
    afloat: bool = False  # xuồng đang ở dưới nước; False là đang nằm trên xe kéo
    dropping: int = 0  # bao nhiêu người đang xuống xe ở trạm trong lúc làm việc dở
    came: int = -1  # đoạn đường vừa đi tới `node`; quay lại đúng đoạn đó thì phải quay đầu

    def as_dict(self) -> dict:
        out = {"node": self.node, "ready": round(self.ready, 2)}
        if self.serving is not None:
            out |= {"serving": self.serving, "boarding": self.boarding}
        if self.dropping:
            out["dropping"] = self.dropping
        if self.load:
            out["load"] = self.load
        if self.afloat:
            out["afloat"] = True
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
    guides: tuple[Guide, ...] = ()  # chỉ dẫn cho từng nhóm, chỉ gồm các điểm thật
    slots: dict[int, int] = field(default_factory=dict)  # nút điểm tập kết ở mép nước -> số thứ tự điểm
    nodes: tuple[int, ...] = ()  # nơi đón người của từng điểm ở mốc này
    hazard: dict[int, Hazard] = field(default_factory=dict)  # tình trạng đường lúc đó
    results: dict[str, EpochResult] = field(default_factory=dict)
    lines: dict[tuple, Timeline] = field(default_factory=dict)

    def line(self, plan: Plan) -> Timeline:
        if plan.routes not in self.lines:
            self.lines[plan.routes] = timeline(self.inst, self.cache, plan.routes, self.slots)
        return self.lines[plan.routes]

    def rank(self, plan: Plan) -> tuple:
        """Cứu nhiều điểm nhất trước, tính cả người xuồng đã đưa lên bờ mà không xe nào kịp tới đón."""
        return plan.objectives[2] + len(self.line(plan).stranded), self.inst.scalar(plan)


def priority(inst: TaskInstance):
    """Thứ tự chọn phương án để thi hành: cứu nhiều điểm nhất trước, rồi mới xét thời gian và rủi ro.

    Hàm vô hướng một mình có thể bỏ lại điểm vẫn tới được khi quỹ thời gian đã cạn dần.
    """
    return lambda p: (p.objectives[2], inst.scalar(p))


def advance(graph: RoadGraph, step: Step, plan: Plan, minutes: float
            ) -> tuple[tuple[TeamState, ...], dict[int, int], tuple[int, ...]]:
    """Cho các đội đi theo `plan` trong `minutes` phút: (trạng thái mới, các điểm đã nhận, số người còn ở mỗi điểm)."""
    done, left, out = dict(step.done), list(step.left), []
    for k, (team, stops) in enumerate(zip(step.teams, step.line(plan).stops)):
        state, moved = _advance_team(graph, team, stops, minutes)
        out.append(state)
        for s, count in moved:
            left[s] -= count
            if s < len(step.guides) and not left[s]:
                done[s] = k
    return tuple(out), done, tuple(left)


def _advance_team(graph, team, stops, minutes) -> tuple[TeamState, list[tuple[int, int]]]:
    budget = max(team.time_left - minutes, 0.0)
    if minutes < team.ready:  # vẫn chưa xong việc dở của mốc trước
        move = team.move
        if move:
            code, at, total = move
            move = code, at + (1 - at) * minutes / team.ready, total
        return replace(team, time_left=budget, ready=team.ready - minutes, move=move), []
    t, fuel, moved = team.ready, team.fuel_left, []
    now = TeamState(team.node, budget, fuel, load=team.load, afloat=team.afloat, came=team.came)
    for x in stops:
        leg = x.leg
        if minutes < x.arrive:
            return _on_road(graph, leg.edges, now.node, (minutes - t) / leg.minutes, leg.minutes, budget, fuel,
                            leg.fuel, now), moved
        fuel -= leg.fuel
        came = x.leg.edges[-1] if x.leg.edges else now.came
        now = replace(now, node=x.node, fuel_left=fuel, came=-1 if x.kind == "launch" else came)
        if minutes < x.begin:
            return now, moved  # đã tới nơi, đang chờ người đi bộ hoặc xuồng tới
        now = replace(now, load=x.load, afloat=x.afloat)
        if x.site >= 0:
            moved.append((x.site, x.took))
        if minutes < x.leave:
            busy = {"serving": x.site, "boarding": x.took} if x.kind == "site" else \
                {"dropping": -x.took} if x.kind == "station" else {}
            return replace(now, ready=x.leave - minutes, **busy), moved
        t = x.leave
    return now, moved


def _on_road(graph, path, node, share, leg, left, fuel, burn, now) -> TeamState:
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
            return TeamState(end, left, fuel - burn * reach, ready, move=(code, at, ready), load=now.load,
                             afloat=now.afloat, came=e)
        cum += edge.length_m
        node = end
    raise AssertionError("chặng rỗng")


def _turn_back(graph: RoadGraph, layer: PassabilityLayer, vehicle: VehicleType, x: TeamState) -> TeamState:
    """Đoạn đang đi vừa bị chặn thì quay lại đầu đoạn, không cố đi tiếp."""
    if not x.move:
        return x
    code, at, _ = x.move
    edge = graph.edges[abs(code) - 1]
    e, v = abs(code) - 1, TOW if VEHICLES[vehicle].floats and not x.afloat else vehicle
    if layer.cost[v][e] < math.inf:
        return x
    ready = x.ready * at / max(1 - at, 1e-6) if at < 1 else x.ready
    ready += layer.motion.retreat(v, e, edge.length_m * at, ready)
    return replace(x, node=edge.u if code > 0 else edge.v, ready=ready, move=(-code, 1 - at, ready), came=e)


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
    stations, count = sc.stations, len(sc.sites)
    land, boats = carriers(t.vehicle for t in sc.teams), [t.vehicle for t in sc.teams if VEHICLES[t.vehicle].floats]
    spare = SLOTS if boats else 0
    sc = replace(sc, bases=stations, sites=sc.sites + tuple(
        VictimSite(f"TK{i + 1}", stations[0], 0, 0.0, "handover") for i in range(spare)))
    walkers, slots, landings = Walkers(graph, [s.node for s in sc.sites[:count]]), {}, ()
    teams = tuple(TeamState(t.depot_node, t.time_budget_min, t.fuel_budget) for t in sc.teams)
    done: dict[int, int] = {}
    left = tuple(s.people for s in sc.sites)
    step: Step | None = None
    for ev in sc.events:
        if step:
            main = step.results[algorithms[0]]
            plan = min(main.archive, key=step.rank)
            teams, done, left = advance(graph, step, plan, ev.t_sim - step.event.t_sim)
            if not any(left) and not any(t.load for t in teams):
                return  # mọi người đã về trạm, sự cố sau không đổi được gì
        layer.apply(ev.changes)
        teams = tuple(_turn_back(graph, layer, t.vehicle, x) for t, x in zip(sc.teams, teams))
        # Nhóm đi bộ được thì tới điểm tập kết, nhóm còn lại ở yên; xuồng chọn bến theo nơi mọi người sẽ chờ.
        walkers.refresh(layer, ev.t_sim, left[:count], land, stations)
        nodes = [g.node for g in walkers.guides] + [s.node for s in sc.sites[count:]]
        if boats:
            need: dict[int, int] = {}
            riding = [(x.node, x.load) for t, x in zip(sc.teams, teams) if t.vehicle in boats]
            for n, p in [*zip(nodes, left), *riding]:
                need[n] = need.get(n, 0) + p
            net = BoatNetwork(layer, boats[0], stations, need, [t.vehicle for t in sc.teams], landings)
            landings = tuple(n for n in net.landings if n in slots or len(slots) < spare
                             and slots.setdefault(n, count + len(slots)) is not None)
            for n, i in slots.items():
                nodes[i] = n
            sc = replace(sc, sites=sc.sites[:count] + tuple(
                replace(s, node=nodes[count + i]) for i, s in enumerate(sc.sites[count:])))
        there = tuple(g.minutes for g in walkers.guides) + (0.0,) * spare
        # Điểm đã có đội tới thì sơ cứu xong rồi, người còn lại chỉ chờ xe.
        now = replace(sc, sites=tuple(
            replace(x, node=n, people=p, service_min=x.service_min if p == x.people else 0.0)
            for x, n, p in zip(sc.sites, nodes, left)), teams=tuple(
            replace(t, depot_node=x.node, time_budget_min=max(x.time_left - x.ready, 0.0),
                    fuel_budget=max(x.fuel_left, 0.0), load=x.load, afloat=x.afloat) for t, x in zip(sc.teams, teams)))
        cache = CostMatrixCache(layer, now, risk_mode=cfg.risk_mode, landings=landings)
        # Điểm không còn ai có thời gian phục vụ vô hạn nên không đội nào nhận lại được.
        empty = {s for s, p in enumerate(left) if not p}
        inst = cache.instance()
        inst = replace(inst, service=[math.inf if s in empty else x for s, x in enumerate(inst.service)],
                       there=there, ready=tuple(x.ready for x in teams), came=tuple(x.came for x in teams))
        step = Step(ev, teams, done, left, inst, cache, tuple(walkers.guides), dict(slots), tuple(nodes),
                    dict(layer.hazard))
        for name, solver in solvers.items():
            solver.drop_sites(empty)
            step.results[name] = solver.solve(inst, cfg.iterations)
        yield step
