"""Các thí nghiệm phụ không thuộc dạng "suite so sánh thuật toán"."""
from __future__ import annotations

import itertools
import statistics as st
import time
from concurrent.futures import ProcessPoolExecutor
from dataclasses import replace

from research_core.baselines.exact import exact_front
from research_core.domain.models import VehicleType
from research_core.expert.engine import ExpertSystem
from research_core.hazard.generator import ScenarioSpec, generate
from research_core.mmas.solver import MMASConfig, MMASSolver
from research_core.objectives.pareto import hypervolume
from research_core.oracle.cache import CostMatrixCache
from research_core.oracle.routers import DijkstraRouter
from research_core.roadgraph.passability import INF, PassabilityLayer

from .runner import build_instances, get_graph, make_rng


def _pool(fn, jobs, workers):
    if workers <= 1:
        return [fn(*j) for j in jobs]
    with ProcessPoolExecutor(workers) as pool:
        return list(pool.map(fn, *zip(*jobs)))


def _oracle_one(spec: ScenarioSpec, seed: int) -> dict:
    graph = get_graph(spec.graph_id)
    sc = generate(graph, spec, seed)
    out: dict = {"graph": spec.graph_id, "seed": seed, "nodes": len(graph.nodes)}
    ref = None
    for router in ("dijkstra", "dstar_lite"):
        layer = PassabilityLayer(graph, sorted({t.vehicle for t in sc.teams}))
        layer.apply(sc.events[0].changes)
        c = CostMatrixCache(layer, sc, router)
        first = c.expanded, c.stats["ms"], c.stats["queries"]
        dirty = []
        for ev in sc.events[1:]:
            c.update(ev.changes)
            dirty.append(c.stats["dirty_pairs"])
        # Hai đường cùng thời gian chạy đều có thể khác số cua, nên so đúng thứ mà oracle tối thiểu.
        cost = {key: INF if p is None else sum(layer.cost[key[0]][e] for e in p) for key, p in c.path.items()}
        if ref is None:
            ref = cost
        elif ref.keys() != cost.keys() or any(a != ref[k] and abs(a - ref[k]) > 1e-6 for k, a in cost.items()):
            raise AssertionError("Hai oracle cho chi phí khác nhau")
        out[router] = {"init_expanded": first[0], "init_ms": first[1], "expanded": c.expanded - first[0],
                       "ms": c.stats["ms"] - first[1], "queries": c.stats["queries"] - first[2]}
        out["dirty_ratio"] = st.fmean(dirty) / c.stats["total_pairs"]
    return out


def oracle_benchmark(specs: list[ScenarioSpec], scenarios: int) -> list[dict]:
    """Chạy tuần tự để thời gian đo không bị nhiễu bởi tiến trình khác."""
    return [_oracle_one(s, seed) for s in specs for seed in range(scenarios)]


def _exact_one(spec: ScenarioSpec, seed: int, iterations: int, algo_seed: int) -> dict:
    graph = get_graph(spec.graph_id)
    sc = generate(graph, spec, seed)
    inst = build_instances(graph, sc)[0][0]
    t0 = time.perf_counter()
    truth = exact_front(inst)
    exact_ms = (time.perf_counter() - t0) * 1000
    res = MMASSolver(MMASConfig(), make_rng(algo_seed, seed)).solve(inst, iterations)
    hv_true, hv = hypervolume(truth, inst), hypervolume(res.archive, inst)
    found = {tuple(round(x, 6) for x in p.objectives) for p in res.archive}
    hit = sum(tuple(round(x, 6) for x in p.objectives) in found for p in truth)
    return {"seed": seed, "n": inst.n, "exact_ms": exact_ms, "mmas_ms": res.history["ms"][-1],
            "hv_exact": hv_true, "hv_mmas": hv, "gap_pct": 100 * (1 - hv / hv_true) if hv_true else 0.0,
            "front_size": len(truth), "front_found_pct": 100 * hit / len(truth)}


def exact_gap(spec: ScenarioSpec, sizes, scenarios: int, iterations: int, workers: int, algo_seed: int = 1):
    jobs = [(replace(spec, n_sites=n), s, iterations, algo_seed) for n in sizes for s in range(scenarios)]
    return _pool(_exact_one, jobs, workers)


def _sens_one(spec: ScenarioSpec, seed: int, iterations: int, algo_seed: int) -> list[dict]:
    """Đổi từng nhóm hệ số ±30% rồi đo mức thay đổi của phương án được đề xuất."""
    graph = get_graph(spec.graph_id)
    sc = generate(graph, spec, seed)
    rows, base = [], None
    # "seed khác" là mức nền: độ lệch chỉ do tính ngẫu nhiên của thuật toán, không đổi hệ số nào.
    for name, kw in [("base", {}), ("seed khác", {}), *((f"{p}{s:+.0%}", {f"{p}_scale": 1 + s})
                                     for p in ("risk", "speed", "threshold") for s in (-.3, .3))]:
        expert = ExpertSystem(**kw)
        inst = build_instances(graph, sc, expert=expert)[0][-1]
        rng = make_rng(algo_seed + (name == "seed khác"), seed)
        res = MMASSolver(MMASConfig(), rng).solve(inst, iterations)
        best = min(res.archive, key=inst.scalar)
        served = frozenset(s for r in best.routes for s in r)
        assign = {s: k for k, r in enumerate(best.routes) for s in r}
        if base is None:
            base = served, assign, best.objectives
        both = served & base[0]
        rows.append({
            "seed": seed, "case": name, "time": best.objectives[0], "risk": best.objectives[1],
            "unserved": best.objectives[2],
            "served_overlap": len(both) / max(len(served | base[0]), 1),
            "same_team": sum(assign[s] == base[1][s] for s in both) / max(len(both), 1),
        })
    return rows


def sensitivity(spec: ScenarioSpec, scenarios: int, iterations: int, workers: int, algo_seed: int = 1):
    out = _pool(_sens_one, [(spec, s, iterations, algo_seed) for s in range(scenarios)], workers)
    return [r for rows in out for r in rows]


def vehicle_routes(spec: ScenarioSpec, seeds: range, vehicles=("heavy", "pickup", "motorbike")) -> dict:
    """Đóng góp 1: tìm một cặp điểm mà ba phương tiện cho ba tuyến khác nhau trong cùng tình huống.

    Đồng thời đếm tần suất hiện tượng này để ví dụ không bị hiểu là chọn lọc.
    """
    graph = get_graph(spec.graph_id)
    distinct = {1: 0, 2: 0, 3: 0}
    best = None
    for seed in seeds:
        sc = generate(graph, spec, seed)
        vs = [VehicleType(v) for v in vehicles]
        layer = PassabilityLayer(graph, vs)
        for ev in sc.events:
            layer.apply(ev.changes)
        src = sc.teams[0].depot_node
        targets = {s.node for s in sc.sites}
        paths = {v: DijkstraRouter(graph, layer.cost[v]).paths(src, targets) for v in vs}
        for t in sorted(targets):
            ps = [paths[v][t] for v in vs]
            if any(p is None for p in ps):
                continue
            k = len({tuple(p) for p in ps})
            distinct[k] += 1
            if k == 3:
                sets = [set(p) for p in ps]
                overlap = max(len(a & b) / len(a | b) for a, b in itertools.combinations(sets, 2))
                if best is None or overlap < best[0]:
                    best = (overlap, seed, src, t, {
                        v.value: {"edges": paths[v][t],
                                  "metrics": [round(x, 3) for x in layer.path_metrics(v, paths[v][t])]} for v in vs})
    out: dict = {"distinct_counts": distinct, "pairs": sum(distinct.values())}
    if best:
        out |= {"seed": best[1], "source": best[2], "target": best[3], "routes": best[4]}
    return out
