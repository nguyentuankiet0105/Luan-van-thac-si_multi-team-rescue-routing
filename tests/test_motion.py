"""Tăng giảm tốc, quay đầu và lên xuống xe trong thời gian mà thuật toán dùng."""
import itertools
import math

import numpy as np
import pytest

from research_core.baselines.exact import exact_front
from research_core.domain.models import VehicleType
from research_core.experiments.field import FieldOptions, rehearse
from research_core.experiments.runner import build_instances, get_graph
from research_core.hazard.generator import ScenarioSpec, generate
from research_core.mmas.solver import MMASConfig, MMASSolver, _Tensors
from research_core.objectives.pareto import ParetoArchive
from research_core.roadgraph.graph import RoadGraph
from research_core.roadgraph.motion import BODY, board
from research_core.roadgraph.passability import PassabilityLayer

HEAVY, PICKUP, MOTO, FOOT = (VehicleType(v) for v in ("heavy", "pickup", "motorbike", "foot"))
EDGE = {"cls": "residential", "speed": 36, "elev": 5, "slope": 0, "bridge": False}


def _road(points, edges) -> RoadGraph:
    """Mạng đường vẽ tay: điểm theo mét, cạnh là (u, v, bề rộng)."""
    at = [[16 + y / 110650, 108 + x / (111320 * math.cos(math.radians(16)))] for x, y in points]
    return RoadGraph.from_dict({"id": "tay", "nodes": [[*p, 5] for p in at], "edges": [
        {**EDGE, "u": u, "v": v, "width": w, "len": math.dist(points[u], points[v]), "geom": [at[u], at[v]]}
        for u, v, w in edges]})


def test_speed_profile_matches_hand_calculation():
    graph = _road([(0, 0), (500, 0), (1000, 0), (1000, 500)], [(0, 1, 9), (1, 2, 9), (2, 3, 9)])
    layer = PassabilityLayer(graph, [PICKUP, FOOT])
    even, g, v = 50 / 60, BODY[PICKUP].pull, 10.0  # 36 km/h là 10 m/s, 500 m hết 50 giây
    assert layer.time[PICKUP][0] == pytest.approx(even)
    assert layer.path_metrics(PICKUP, [0])[0] == pytest.approx(even + v / g / 60)
    assert layer.path_metrics(PICKUP, [0, 1])[0] == pytest.approx(2 * even + v / g / 60)  # đi thẳng thì không chậm lại
    bend = layer.motion.corner(BODY[PICKUP], 1, 2)
    assert 2 < bend < 5  # cua vuông góc
    lost = (v + (v - bend) ** 2 / v) / g / 60
    assert layer.path_metrics(PICKUP, [1, 2])[0] == pytest.approx(2 * even + lost, rel=1e-3)
    assert layer.path_metrics(FOOT, [0, 1])[0] == pytest.approx(layer.time[FOOT][0] * 2)


def test_same_time_in_both_directions_and_never_faster_than_steady():
    graph = get_graph("danang-small")
    layer = PassabilityLayer(graph, [HEAVY, PICKUP, MOTO])
    sc = generate(graph, ScenarioSpec(graph.id, 8), 1)
    _, _, cache = build_instances(graph, sc)
    for (v, _, _), path in cache.path.items():
        if path and v in layer.time:
            t = layer.path_metrics(v, path)[0]
            assert t == pytest.approx(layer.path_metrics(v, path[::-1])[0])
            assert t >= sum(layer.time[v][e] for e in path)


def test_heavy_vehicle_backs_out_of_an_alley():
    """Kiệt cụt dài 100 m: xe nặng phải lùi ra ngã ba, xe máy quay ngay tại chỗ, đường rộng thì ai cũng quay được."""
    points = [(0, 0), (100, 0), (100, 200), (100, -200)]

    def turn(width, v):
        layer = PassabilityLayer(_road(points, [(0, 1, width), (1, 2, 9), (1, 3, 9)]), [HEAVY, PICKUP, MOTO])
        return layer.motion.about(v, 0, [0, 1], layer.cost[v], layer.time[v])

    backing = 100 / (BODY[HEAVY].back / 3.6) / 60 - 10 / 60
    assert turn(4, HEAVY) == pytest.approx(backing + min(BODY[HEAVY].side(), BODY[HEAVY].spin(5)))
    assert turn(4, MOTO) == BODY[MOTO].spin(3) < 0.3
    assert turn(14, HEAVY) < 1 < turn(4, HEAVY)
    need = BODY[HEAVY].room
    assert need[1] > need[3] > need[5] > 2 * BODY[HEAVY].length / 2
    assert BODY[HEAVY].spin(5) > BODY[HEAVY].spin(3) > BODY[HEAVY].spin(1)


@pytest.fixture(scope="module")
def real():
    graph = get_graph("danang-medium")
    spec = ScenarioSpec(graph.id, 5, ("heavy", "pickup", "motorbike", "boat"), n_events=2, time_budget_min=70)
    return [i for s in range(3) for i in build_instances(graph, generate(graph, spec, s))[0]]


def test_ants_and_route_metrics_agree(real):
    """Cả đàn kiến tính gộp bằng mảng; từng bước phải ra đúng con số của `extend` và `back`."""
    turned = 0
    for inst in real:
        x, N = _Tensors(inst, MMASConfig()), inst.K + inst.n
        for k in range(inst.K):
            m = inst.moves[inst.vehicles[k]]
            for cur, load in itertools.product([k, *range(inst.K, N)], (0, 1, inst.seats[k])):
                for came in {-1, m.out[cur], *m.first[cur][inst.K:]}:
                    kk, c, on = np.array([k]), np.array([cur]), np.array([[load]])
                    full = (on > 0) & ((on + x.people > inst.seats[k]) | ~x.direct[kk, c])
                    new = np.where(full, 0, on) + x.rest[kk]
                    lead, more, edge = x.turns(kk, c, on, np.array([[came]]), full, new)
                    t = lead + np.where(full, x.T[1][kk, c], x.T[0][kk, c]) + x.stay[kk]
                    for s in range(inst.n):
                        if inst.K + s == cur or t[0, s] == math.inf:
                            continue
                        dt, _, _, at = inst.extend(k, cur, (load, came), s)
                        assert (dt, *at) == pytest.approx((t[0, s], new[0, s], edge[0, s]))
                        assert inst.back(k, inst.K + s, at)[0] == pytest.approx(x.home_t[k, s] + more[0, s])
                        turned += inst.turning(k, cur, came, inst.K + s) > 0
    assert turned > 20


def test_exact_still_optimal_when_turning_costs_time():
    graph = get_graph("danang-medium")
    spec = ScenarioSpec(graph.id, 5, ("heavy",), n_events=0, time_budget_min=60)
    for seed in range(3):
        inst = build_instances(graph, generate(graph, spec, seed))[0][0]
        brute = ParetoArchive(10**9)
        for m in range(6):
            for route in itertools.permutations(range(5), m):
                if not inst.violations((route,)):
                    brute.add(inst.evaluate((route,)))
        want = sorted(p.objectives for p in brute.plans)
        assert np.allclose(sorted(p.objectives for p in exact_front(inst)), want)
        got = MMASSolver(MMASConfig(), np.random.default_rng(1)).solve(inst, 10).archive
        assert got and not any(inst.violations(p.routes) for p in got)


def test_boarding_hides_inside_first_aid():
    assert board(0) == 0 and board(1) == pytest.approx(19.5 / 60)
    graph = get_graph("danang-small")
    inst = build_instances(graph, generate(graph, ScenarioSpec(graph.id, 6), 0))[0][0]
    for k, s in itertools.product(range(inst.K), range(inst.n)):
        assert inst.stay(k, s) == inst.service[s]  # sơ cứu từ 5 phút nên đủ cho chuyến đầu lên xe
    assert inst.boarding(6) == pytest.approx(board(6))


def test_field_rehearsal_takes_as_long_as_the_plan_says():
    """Diễn tập đi từng đoạn một; khi không có gì bất ngờ thì giờ về phải đúng bằng con số lúc lập kế hoạch."""
    graph = get_graph("danang-hamnghi")
    spec = ScenarioSpec(graph.id, 4, ("pickup",), "low", 0, time_budget_min=200)
    calm = 0
    for seed in range(5):
        sc = generate(graph, spec, seed)
        inst = build_instances(graph, sc)[0][0]
        route = tuple(s for s in range(4) if not inst.violations(((s,),)))
        out = rehearse(graph, sc, FieldOptions(info="none", routes=(route,)))
        if any(n["kind"] == "surprise" for n in out.notes):
            continue
        assert out.crews[0].log[-1].t1 == pytest.approx(inst.route_metrics(0, route)[0])
        calm += 1
    assert calm
