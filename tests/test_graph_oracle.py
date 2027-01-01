import math
import random

import networkx as nx
import pytest

from research_core.domain.models import EdgeState, Hazard, VehicleType
from research_core.experiments.runner import build_instances
from research_core.hazard.generator import INTENSITY, ScenarioSpec, generate
from research_core.oracle.cache import CostMatrixCache
from research_core.oracle.routers import DijkstraRouter, DStarLiteRouter
from research_core.roadgraph.graph import RoadGraph, load_graph
from research_core.roadgraph.passability import PassabilityLayer
from research_core.roadgraph.synthetic import synthetic_graph


def test_graph_connected_and_roundtrip(graph):
    g = nx.Graph([(e.u, e.v) for e in graph.edges])
    assert nx.is_connected(g) and len(g) == len(graph.nodes)
    once = RoadGraph.from_dict(graph.to_dict())
    assert RoadGraph.from_dict(once.to_dict()).to_dict() == once.to_dict()


@pytest.mark.parametrize("gid,lo,hi", [("danang-small", 80, 200), ("danang-medium", 800, 1500),
                                       ("danang-large", 4000, 6500)])
def test_real_graphs(gid, lo, hi):
    g = load_graph(gid)
    assert lo <= len(g.nodes) <= hi
    assert g.meta["license"] == "ODbL-1.0"
    assert all(e.length_m > 0 and 0 <= e.slope <= .4 for e in g.edges)
    for e in g.edges[:200]:  # hình học phải khớp nút đầu và nút cuối
        assert math.dist(e.geometry[0], g.nodes[e.u][:2]) < 1e-5
        assert math.dist(e.geometry[-1], g.nodes[e.v][:2]) < 1e-5


def test_routers_match_networkx_under_random_changes():
    """D* Lite, Dijkstra và networkx phải cùng chi phí sau mỗi đợt đổi trọng số, kể cả chặn và mở lại."""
    for seed in range(6):
        g = synthetic_graph(8, 8, seed)
        rng = random.Random(seed)
        cost = [e.length_m / 100 for e in g.edges]
        dj, ds = DijkstraRouter(g, cost), DStarLiteRouter(g, cost)
        targets = set(rng.sample(range(1, len(g.nodes)), 12))
        for _ in range(15):
            a, b = dj.paths(0, targets), ds.paths(0, targets)
            nxg = nx.Graph()
            nxg.add_nodes_from(range(len(g.nodes)))
            nxg.add_weighted_edges_from((e.u, e.v, c) for e, c in zip(g.edges, cost) if c < math.inf)
            ref = nx.single_source_dijkstra_path_length(nxg, 0)
            for t in targets:
                want = ref.get(t, math.inf)
                for p in (a[t], b[t]):
                    got = math.inf if p is None else sum(cost[e] for e in p)
                    assert got == pytest.approx(want)
            changed = rng.sample(range(len(cost)), 9)
            for e in changed:
                cost[e] = rng.choice([math.inf, g.edges[e].length_m / 100, rng.uniform(1, 20)])
            ds.edges_changed(changed)


@pytest.mark.parametrize("reopen", [False, True])
def test_dirty_pairs_equal_full_recompute(graph, reopen):
    """Chỉ tính lại cặp bẩn phải cho đúng ma trận như khi dựng mới hoàn toàn."""
    sc = generate(graph, ScenarioSpec(graph.id, n_sites=10, n_events=4, intensity="high", reopen=reopen), 2)
    vs = sorted({t.vehicle for t in sc.teams})
    for router in ("dijkstra", "dstar_lite"):
        layer = PassabilityLayer(graph, vs)
        layer.apply(sc.events[0].changes)
        cache = CostMatrixCache(layer, sc, router)
        for ev in sc.events[1:]:
            cache.update(ev.changes)
            fresh, inc = CostMatrixCache(layer, sc, landings=cache.landings).instance(), cache.instance()
            for v in fresh.time:
                for ra, rb in zip(inc.time[v], fresh.time[v]):
                    assert ra == pytest.approx(rb)


def test_routes_avoid_blocked_edges(graph, scenario):
    _, _, cache = build_instances(graph, scenario)
    assert any(s is EdgeState.BLOCKED for v in cache.layer.vehicles for s in cache.layer.state[v])
    for (v, _, _), path in cache.path.items():
        assert all(cache.layer.state[v][e] is not EdgeState.BLOCKED for e in path or ())


def test_scenario_is_seeded_and_structured(graph, spec):
    assert generate(graph, spec, 7) == generate(graph, spec, 7)
    assert generate(graph, spec, 7) != generate(graph, spec, 8)
    flooded, dry = [], []  # ngập phải nghiêng về nơi thấp
    for seed in range(20):
        sc = generate(graph, spec, seed)
        wet = {e for ev in sc.events for e, h in ev.changes.items() if h.flood_m > 0}
        for i, e in enumerate(graph.edges):
            (flooded if i in wet else dry).append(e.elev_min)
    assert sum(flooded) / len(flooded) < sum(dry) / len(dry)


def test_without_reopen_roads_only_get_worse(graph):
    for intensity in INTENSITY:
        sc = generate(graph, ScenarioSpec(graph.id, intensity=intensity), 1)
        layer = PassabilityLayer(graph, [VehicleType.PICKUP])
        layer.apply(sc.events[0].changes)
        for ev in sc.events[1:]:
            assert all(new >= old - 1e-9 for old, new in layer.apply(ev.changes)[VehicleType.PICKUP].values())


def test_clearing_hazard_restores_edge(graph):
    layer = PassabilityLayer(graph, [VehicleType.HEAVY])
    before = layer.cost[VehicleType.HEAVY][:]
    layer.apply({0: Hazard(flood_m=2)})
    assert layer.cost[VehicleType.HEAVY][0] == math.inf
    layer.apply({0: Hazard()})
    assert layer.cost[VehicleType.HEAVY] == before
