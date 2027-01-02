"""Xuồng chỉ đi trên nước, người được đưa tới điểm tập kết và không ai bị dẫn qua nơi nguy hiểm."""
import math

import pytest

from research_core.domain.models import VEHICLES, Hazard, VehicleType
from research_core.experiments.relay import timeline
from research_core.experiments.rolling import TeamState, _turn_back, run_rolling
from research_core.experiments.runner import SuiteConfig, build_instances, get_graph
from research_core.hazard.generator import ScenarioSpec, generate
from research_core.oracle.assembly import MAX_WALK_M, Guide, Walkers
from research_core.oracle.boats import BoatNetwork, hot_nodes
from research_core.roadgraph.graph import RoadGraph
from research_core.roadgraph.motion import BODY, MAX_STROKES
from research_core.roadgraph.passability import PassabilityLayer

BOAT, HEAVY, PICKUP = VehicleType.BOAT, VehicleType.HEAVY, VehicleType.PICKUP
SQUAD = ("heavy", "pickup", "motorbike", "boat")


def _steps(seed, **over):
    graph = get_graph("danang-hamnghi")
    spec = ScenarioSpec(graph.id, 16, SQUAD, "high", 2, 15, 65, incidents=3)
    sc = generate(graph, spec, seed)
    return graph, sc, list(run_rolling(SuiteConfig("t", spec, iterations=8, **over), sc, graph, ("mmas_warm",)))


@pytest.fixture(scope="module", params=range(6))
def drill(request):
    return _steps(request.param)


def test_boat_never_moves_by_itself_on_dry_road():
    """Cả bộ thực nghiệm lẫn web dùng chung mạng đi lại này."""
    graph = get_graph("danang-small")
    floated = 0
    for seed in range(6):
        sc = generate(graph, ScenarioSpec(graph.id), seed)
        _, _, cache = build_instances(graph, sc)
        for (_, i, _), leg in cache.boat_leg.items():
            for p in leg.parts if leg else ():
                for e in p.edges:
                    wet = cache.layer.hazard[e].flood_m if e in cache.layer.hazard else 0
                    if p.towed:
                        assert cache.layer.cost[PICKUP][e] < math.inf
                        assert i < cache.K or i >= cache.K + cache.n  # đang chở người thì không lên xe kéo
                    else:
                        assert wet >= VEHICLES[BOAT].draft_m
                        floated += 1
    assert floated


def test_timeline_matches_what_the_ants_were_told(drill):
    """Giờ về và chỗ ngồi của từng đội trong lịch trình phải đúng bằng con số đàn kiến dùng để so phương án."""
    _, _, steps = drill
    for step in steps:
        for p in step.results["mmas_warm"].archive:
            alone = timeline(step.inst, step.cache, p.routes)  # không có điểm tập kết nên không chèn việc đón tiếp
            for k, r in enumerate(p.routes):
                want = step.inst.route_metrics(k, r)[0] + step.inst.free(k)
                got = alone.stops[k][-1].leave if alone.stops[k] else step.inst.free(k)
                assert got == pytest.approx(want, abs=1e-6)


def test_relay_picks_people_up_after_they_are_dropped(drill):
    _, _, steps = drill
    for step in steps:
        for p in step.results["mmas_warm"].archive:
            line = step.line(p)
            for hub in step.slots.values():
                flow = [(x.leave, 1, -x.took) for s in line.stops for x in s if x.kind == "drop" and x.site == hub]
                flow += [(x.begin, 2, -x.took) for s in line.stops for x in s if x.kind == "site" and x.site == hub]
                here = step.left[hub]
                for _, _, n in sorted(flow):
                    here += n
                    assert here >= 0
                waits = hub not in {s for r in p.routes for s in r}
                assert here == line.stranded.get(hub, 0) + (step.left[hub] if waits else 0)
            for k, s in enumerate(line.stops):
                if s:
                    assert s[-1].leave <= step.inst.free(k) + step.inst.time_budget[k] + 1e-6


def test_walking_guides_avoid_every_hazard(drill):
    graph, sc, steps = drill
    told = {}
    for step in steps:
        layer = PassabilityLayer(graph, [HEAVY])
        for ev in sc.events[: steps.index(step) + 1]:
            layer.apply(ev.changes)
        hot = hot_nodes(layer)
        for s, g in enumerate(step.guides):
            if not step.left[s]:
                continue
            for c in g.path:
                e = graph.edges[abs(c) - 1]
                assert abs(c) - 1 not in layer.hazard and not {e.u, e.v} & hot
            assert sum(graph.edges[abs(c) - 1].length_m for c in g.path[1:]) <= MAX_WALK_M
            assert g.hub or g.why in ("cut", "far")
            assert g.node not in hot or not g.hub
            told.setdefault(s, []).append(g)
    assert any(g.hub and g.path for x in told.values() for g in x)


def test_nobody_disappears(drill):
    _, sc, steps = drill
    people = sum(s.people for s in sc.sites)
    last = people
    for step in steps:
        here = sum(step.left) + sum(t.load for t in step.teams)
        assert here <= last  # chỉ giảm khi có người về tới trạm
        last = here


def test_group_turns_back_when_the_road_ahead_becomes_unsafe(graph):
    layer = PassabilityLayer(graph, [HEAVY])
    start = next(n for n in range(len(graph.nodes)) if len(graph.adj[n]) > 1)
    walk, end = Walkers(graph, [start]), (len(graph.nodes) - 1,)
    walk.refresh(layer, 0.0, [4], [HEAVY], end)
    first = walk.guides[0]
    assert first.hub and first.path == ()  # chỗ đang đứng đã an toàn và xe vào được
    for _, e in graph.adj[start]:
        layer.apply({e: Hazard(flood_m=.3)})
    walk.refresh(layer, 5.0, [4], [HEAVY], end)
    assert walk.guides[0].node == start and not walk.guides[0].hub and walk.guides[0].why == "cut"


def test_walker_position_follows_the_path(graph):
    layer = PassabilityLayer(graph, [HEAVY])
    u = 0
    v, e = graph.adj[u][0]
    walk = Walkers(graph, [u])
    code = e + 1 if graph.edges[e].u == u else -(e + 1)
    whole = walk._minutes(code)
    walk.guides = [Guide(v, True, (code,), 0.0, whole)]
    assert walk.where(0, whole / 2) == (v, code, pytest.approx(.5)) and walk.where(0, whole + 1)[:2] == (v, None)
    layer.apply({e: Hazard(electric=.9)})
    walk.refresh(layer, whole / 2, [3], [HEAVY], (len(graph.nodes) - 1,))
    assert walk.guides[0].path[0] == -code and walk.guides[0].at == pytest.approx(.5)


def test_vehicle_turns_back_when_its_road_is_cut(graph):
    layer = PassabilityLayer(graph, [HEAVY])
    x = TeamState(graph.edges[0].v, 50, 9, ready=1.5, move=(1, .25, 1.5), load=3)
    assert _turn_back(graph, layer, HEAVY, x) == x
    layer.apply({0: Hazard(flood_m=2.0)})
    y = _turn_back(graph, layer, HEAVY, x)
    assert y.node == graph.edges[0].u and y.move[:2] == (-1, .75) and y.load == 3 and y.came == 0
    assert .5 < y.ready <= .5 + BODY[HEAVY].spin(MAX_STROKES)  # đi ngược lại một phần tư đoạn, cộng lúc quay đầu


def test_boat_can_launch_from_a_station_cut_off_by_water():
    """Trạm bị nước vây: xe kéo không ra được đường lớn nhưng vẫn hạ được xuồng ở mép nước cạnh trạm."""
    line = [[16, 108 + i / 1000] for i in range(4)]
    road = {"len": 100, "width": 6, "cls": "residential", "speed": 30, "elev": 5, "slope": 0, "bridge": False}
    graph = RoadGraph.from_dict({"id": "vay", "nodes": [[*p, 5] for p in line],
                                 "edges": [{**road, "u": i, "v": i + 1, "geom": line[i:i + 2]} for i in range(3)]})
    layer = PassabilityLayer(graph, [BOAT, PICKUP])
    layer.apply({1: Hazard(flood_m=1.5)})  # 0 (trạm) - 1 ~~nước~~ 2 (người chờ) - 3 (trạm kia)
    net = BoatNetwork(layer, BOAT, [0, 3], {2: 4}, [BOAT, PICKUP])
    leg = net.travel(0, {2}, False)[2]
    assert [p.towed for p in leg.parts] == [True, False]
    assert net.landings == (2,)
