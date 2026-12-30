"""Chọn phương án chịu được bất ngờ: thử mỗi phương án trên nhiều diễn biến có thể xảy ra rồi mới chọn.

Các diễn biến giữ nguyên tình trạng lúc này và chỉ khác phần sau: nước dâng thêm bao nhiêu, lan tới đâu, đoạn nào
bị chặn mới. Đây là giả định của mô phỏng, không phải dự báo thủy văn.
"""
from __future__ import annotations

import random
from dataclasses import replace

import numpy as np

from research_core.domain.models import NO_HAZARD, Event, Hazard, Scenario
from research_core.expert.engine import ExpertSystem
from research_core.mmas.solver import MMASConfig, MMASSolver
from research_core.oracle.cache import CostMatrixCache
from research_core.roadgraph.graph import RoadGraph
from research_core.roadgraph.passability import PassabilityLayer

from .field import FieldOptions, Outcome, rehearse
from .rolling import priority
from .runner import PRESETS, make_rng

TAIL = 0.2  # "trường hợp xấu" là một phần năm số diễn biến tệ nhất


def futures(graph: RoadGraph, sc: Scenario, count: int, seed: int = 0, steps: int = 2, gap: float = 15.0
            ) -> list[Scenario]:
    """`count` diễn biến khác nhau từ cùng một tình trạng ban đầu."""
    start = sc.events[0]
    near: dict[int, list[int]] = {}
    for i, e in enumerate(graph.edges):
        near.setdefault(e.u, []).append(i)
        near.setdefault(e.v, []).append(i)
    out = []
    for c in range(count):
        rng = random.Random(f"future-{sc.scenario_seed}-{seed}-{c}")
        rise, rate = rng.uniform(0.0, 0.9), 0.012 * rng.uniform(0.5, 2.0)
        blocks = {i: (rng.randint(1, steps), round(rng.uniform(.4, 1.0), 2))
                  for i, e in enumerate(graph.edges) if not e.bridge and rng.random() < rate}
        events, prev = [start], dict(start.changes)
        for step in range(1, steps + 1):
            now = dict(start.changes)
            level = {i: graph.edges[i].elev_min + h.flood_m + rise * step / steps
                     for i, h in now.items() if h.flood_m >= .05}
            ring = list(level)
            for _ in range(3 * step):  # nước tràn dần sang các đoạn thấp kề bên
                fresh = []
                for i in ring:
                    for j in (*near[graph.edges[i].u], *near[graph.edges[i].v]):
                        if j not in level and not graph.edges[j].bridge and level[i] - .1 > graph.edges[j].elev_min:
                            level[j] = level[i] - .1
                            fresh.append(j)
                ring = fresh
            for i, y in level.items():
                depth = round(min(max(y - graph.edges[i].elev_min, 0.0), 3.0) * 20) / 20
                if depth >= .05:
                    old = now.get(i, NO_HAZARD)
                    now[i] = replace(old, flood_m=max(old.flood_m, depth))
            for i, (at, sev) in blocks.items():
                if step >= at:
                    old = now.get(i, Hazard())
                    now[i] = replace(old, obstruction=max(old.obstruction, sev))
            diff = {i: h for i, h in sorted(now.items()) if prev.get(i, NO_HAZARD) != h}
            events.append(Event(step * gap, f"Diễn biến giả định, bước {step}", diff))
            prev = now
        out.append(replace(sc, events=tuple(events)))
    return out


def candidates(graph: RoadGraph, sc: Scenario, most: int = 12, iterations: int = 60, runs: int = 3,
               expert: ExpertSystem | None = None) -> list[tuple[tuple[int, ...], ...]]:
    """Các phương án tốt nhất theo tình trạng lúc này; phần tử đầu là phương án vẫn chọn khi không nghĩ tới bất ngờ."""
    layer = PassabilityLayer(graph, sorted({t.vehicle for t in sc.teams}), expert)
    layer.apply(sc.events[0].changes)
    inst = CostMatrixCache(layer, replace(sc, bases=sc.stations)).instance()
    first, pool = None, {}
    for r in range(runs):
        solver = MMASSolver(replace(MMASConfig(), **PRESETS["mmas_warm"]), make_rng(r + 1, sc.scenario_seed))
        plans = sorted(solver.solve(inst, iterations).archive, key=priority(inst))
        first = first or plans[0]
        pool |= {p.routes: p for p in plans[: most]}
    fewest = first.objectives[2]
    rest = sorted((p for p in pool.values() if p.objectives[2] <= fewest + 1 and p.routes != first.routes),
                  key=priority(inst))
    return [first.routes, *(p.routes for p in rest[: most - 1])]


def tail(values) -> float:
    """Trung bình của một phần năm trường hợp tệ nhất (giá trị nhỏ là tệ)."""
    x = np.sort(np.asarray(values, float))
    return float(x[: max(1, round(len(x) * TAIL))].mean())


def trial(graph: RoadGraph, worlds: list[Scenario], routes, rethink: bool = False) -> list[Outcome]:
    return [rehearse(graph, w, FieldOptions(routes=routes, rethink=rethink, iterations=20)) for w in worlds]


def choose(graph: RoadGraph, sc: Scenario, plans, worlds: list[Scenario]) -> tuple[int, list[dict]]:
    """Phương án đón được nhiều người nhất trong các trường hợp xấu; bằng nhau thì xét trung bình rồi thời gian chờ."""
    table = []
    for p in plans:
        got = [o.metrics() for o in trial(graph, worlds, p)]
        table.append({"saved": float(np.mean([m["saved"] for m in got])), "tail": tail([m["saved"] for m in got]),
                      "wait": float(np.mean([m["wait"] for m in got]))})
    best = max(range(len(plans)), key=lambda i: (table[i]["tail"], table[i]["saved"], -table[i]["wait"], -i))
    return best, table
