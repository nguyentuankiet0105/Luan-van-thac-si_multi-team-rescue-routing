"""Runner chung: mọi thuật toán chạy trên cùng chuỗi bản đồ, cùng ngân sách, có seed."""
from __future__ import annotations

import time
from concurrent.futures import ProcessPoolExecutor
from dataclasses import dataclass, field, replace

import numpy as np

from research_core.baselines.nsga2 import NSGA2Solver
from research_core.baselines.scalarized import scalarized_plan
from research_core.domain.models import EpochResult, Scenario
from research_core.expert.engine import ExpertSystem
from research_core.hazard.generator import ScenarioSpec, generate
from research_core.mmas.solver import MMASConfig, MMASSolver
from research_core.objectives.instance import TaskInstance
from research_core.objectives.pareto import ParetoArchive, hypervolume, spread
from research_core.oracle.cache import CostMatrixCache
from research_core.roadgraph.graph import RoadGraph, load_graph
from research_core.roadgraph.passability import PassabilityLayer
from research_core.roadgraph.synthetic import synthetic_graph

PRESETS: dict[str, dict] = {
    "mmas_warm": {"restart": "impact"},  # phương án đề xuất
    "mmas_plain": {"restart": "scratch"},  # MMAS chuẩn: chạy lại từ đầu, không kế thừa gì
    "mmas_cold": {"restart": "full"},  # gamma = 1: kế thừa nghiệm, xóa pheromone
    "mmas_noreset": {"restart": "none"},  # gamma = 0
    "mmas_eta": {"restart": "eta"},
    "mmas_binary": {"restart": "binary"},
    "nsga2": {},
    "scalarized": {},
}
RISK_WEIGHTS = (0.0, 20.0, 100.0, 500.0)  # phút trên một đơn vị rủi ro, cho đối chứng gộp


@dataclass(frozen=True)
class SuiteConfig:
    name: str
    scenario: ScenarioSpec
    scenarios: int = 30
    first_seed: int = 0
    algo_seed: int = 1
    iterations: int = 60
    presets: tuple[str, ...] = tuple(PRESETS)
    mmas: dict = field(default_factory=dict)  # ghi đè MMASConfig cho mọi preset MMAS
    variants: dict = field(default_factory=dict)  # tên -> ghi đè MMASConfig, cho thí nghiệm phụ
    risk_mode: str = "sum"
    expert: dict = field(default_factory=dict)


def get_graph(graph_id: str) -> RoadGraph:
    if graph_id.startswith("synthetic-"):  # synthetic-<rows>x<cols>-s<seed>
        size, seed = graph_id.removeprefix("synthetic-").split("-s")
        rows, cols = map(int, size.split("x"))
        return synthetic_graph(rows, cols, int(seed))
    return load_graph(graph_id)


def build_instances(graph: RoadGraph, sc: Scenario, router: str = "dijkstra", risk_mode: str = "sum",
                    risk_weight: float = 0.0, expert: ExpertSystem | None = None):
    """Chuỗi G_task theo các mốc biến động, kèm cache để truy vết tuyến."""
    layer = PassabilityLayer(graph, sorted({t.vehicle for t in sc.teams}), expert, risk_weight)
    layer.apply(sc.events[0].changes)
    cache = CostMatrixCache(layer, sc, router, risk_mode)
    out, ms = [cache.instance()], [cache.stats["ms"]]
    for ev in sc.events[1:]:
        before = cache.stats["ms"]
        cache.update(ev.changes)
        out.append(cache.instance())
        ms.append(cache.stats["ms"] - before)
    return out, ms, cache


def make_rng(algo_seed: int, scenario_seed: int) -> np.random.Generator:
    return np.random.default_rng([algo_seed, scenario_seed])


def run_algorithm(name: str, cfg: SuiteConfig, sc: Scenario, graph: RoadGraph, instances: list[TaskInstance],
                  expert: ExpertSystem | None = None, record: bool = False) -> list[EpochResult]:
    rng = make_rng(cfg.algo_seed, sc.scenario_seed)
    if name == "nsga2":
        solver = NSGA2Solver(rng, population=MMASConfig(**cfg.mmas).ants)
        return [solver.solve(i, cfg.iterations) for i in instances]
    if name == "scalarized":
        return _run_scalarized(cfg, sc, graph, instances, expert)
    over = cfg.variants[name] if name in cfg.variants else PRESETS[name]
    solver = MMASSolver(replace(MMASConfig(**cfg.mmas), **over), rng, record)
    return [solver.solve(i, cfg.iterations) for i in instances]


def _run_scalarized(cfg, sc, graph, instances, expert) -> list[EpochResult]:
    archives = [ParetoArchive() for _ in instances]
    ms = [0.0] * len(instances)
    for w in RISK_WEIGHTS:
        insts = instances if w == 0 else build_instances(graph, sc, risk_mode=cfg.risk_mode, risk_weight=w,
                                                         expert=expert)[0]
        for e, inst in enumerate(insts):
            t0 = time.perf_counter()
            archives[e].add_with_truncations(scalarized_plan(inst, w), inst)
            ms[e] += (time.perf_counter() - t0) * 1000
    return [EpochResult(a.plans, {"hv": [hypervolume(a.plans, i)], "ms": [m]}, {})
            for a, i, m in zip(archives, instances, ms)]


def summarize(res: EpochResult, inst: TaskInstance, check: bool = True) -> dict:
    plans = res.archive
    best = min(plans, key=inst.scalar) if plans else None
    return {
        "hv": hypervolume(plans, inst), "spread": spread(plans, inst), "size": len(plans),
        "min_unserved": min((p.objectives[2] for p in plans), default=inst.n),
        "best": best.objectives if best else None,
        "violations": sum(bool(inst.violations(p.routes)) for p in plans) if check else None,
        "ms": res.history["ms"][-1], "hv_history": [round(x, 6) for x in res.history["hv"]],
        "diversity": [round(x, 4) for x in res.history.get("diversity", [])],
        "info": res.info,
    }


def run_scenario(cfg: SuiteConfig, scenario_seed: int) -> list[dict]:
    graph = get_graph(cfg.scenario.graph_id)
    expert = ExpertSystem(**cfg.expert)
    sc = generate(graph, cfg.scenario, scenario_seed)
    instances, oracle_ms, _ = build_instances(graph, sc, risk_mode=cfg.risk_mode, expert=expert)
    rows = []
    for name in [*cfg.presets, *cfg.variants]:
        results = run_algorithm(name, cfg, sc, graph, instances, expert)
        rows.append({
            "suite": cfg.name, "scenario": sc.id, "scenario_seed": scenario_seed, "algo_seed": cfg.algo_seed,
            "algorithm": name, "iterations": cfg.iterations, "oracle_ms": oracle_ms,
            # scalarized có thể đi các tuyến khác nên không kiểm tra lại trên ma trận thời gian.
            "epochs": [summarize(r, i, name != "scalarized") for r, i in zip(results, instances)],
        })
    return rows


def run_suite(cfg: SuiteConfig, workers: int = 4) -> list[dict]:
    seeds = range(cfg.first_seed, cfg.first_seed + cfg.scenarios)
    if workers <= 1:
        return [r for s in seeds for r in run_scenario(cfg, s)]
    with ProcessPoolExecutor(workers) as pool:
        return [r for rows in pool.map(run_scenario, [cfg] * len(seeds), seeds) for r in rows]
