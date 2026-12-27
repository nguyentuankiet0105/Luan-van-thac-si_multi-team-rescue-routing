"""Cache ma trận chi phí theo khóa (i, j, phương tiện); chỉ tính lại cặp bẩn khi bản đồ đổi."""
from __future__ import annotations

import time

from research_core.domain.models import Hazard, Scenario, VehicleType
from research_core.objectives.instance import TaskInstance
from research_core.roadgraph.passability import INF, PassabilityLayer

from .routers import ROUTERS


class CostMatrixCache:
    """Đỉnh của G_task: 0..K-1 là điểm xuất phát của các đội, K..K+n-1 là điểm nạn nhân."""

    def __init__(self, layer: PassabilityLayer, scenario: Scenario, router: str = "dijkstra", risk_mode: str = "sum"):
        self.layer, self.scenario, self.risk_mode, self.router_name = layer, scenario, risk_mode, router
        self.K, self.n = len(scenario.teams), len(scenario.sites)
        self.terminals = [t.depot_node for t in scenario.teams] + [s.node for s in scenario.sites]
        self.sources: dict[VehicleType, list[int]] = {}
        for k, t in enumerate(scenario.teams):
            self.sources.setdefault(t.vehicle, []).append(k)
        for v in self.sources:
            self.sources[v] += range(self.K, self.K + self.n)
        self.routers = {v: ROUTERS[router](layer.graph, layer.cost[v]) for v in self.sources}
        size = self.K + self.n
        self.path: dict[tuple[VehicleType, int, int], list[int] | None] = {}
        self.by_edge: dict[tuple[VehicleType, int], set[tuple[int, int]]] = {}
        self.metric = {v: [[[INF] * size for _ in range(size)] for _ in range(3)] for v in self.sources}
        self.stats = {"queries": 0, "ms": 0.0, "dirty_pairs": 0, "total_pairs": 0}
        self._compute({v: {i: self._targets(i) for i in src} for v, src in self.sources.items()})

    def _targets(self, i: int) -> set[int]:
        return {j for j in range(self.K, self.K + self.n) if j != i}

    @property
    def expanded(self) -> int:
        return sum(r.expanded for r in self.routers.values())

    def update(self, changes: dict[int, Hazard]) -> None:
        t0 = time.perf_counter()
        diffs = self.layer.apply(changes)
        work: dict = {}
        for v, diff in diffs.items():
            if v not in self.sources or not diff:
                continue
            self.routers[v].edges_changed(diff.keys())
            if any(new < old for old, new in diff.values()):
                # Có đường tốt lên: tuyến cũ nào cũng có thể không còn tối ưu.
                work[v] = {i: self._targets(i) for i in self.sources[v]}
                continue
            dirty: dict[int, set[int]] = {}
            for e in diff:
                for i, j in self.by_edge.get((v, e), ()):
                    dirty.setdefault(i, set()).add(j)
            work[v] = dirty
        self.stats["ms"] += (time.perf_counter() - t0) * 1000
        self._compute(work)

    def _compute(self, work: dict[VehicleType, dict[int, set[int]]]) -> None:
        t0 = time.perf_counter()
        dirty = 0
        for v, per_source in work.items():
            for i in sorted(per_source):
                targets = per_source[i]
                if not targets:
                    continue
                self.stats["queries"] += 1
                dirty += len(targets)
                found = self.routers[v].paths(self.terminals[i], {self.terminals[j] for j in targets})
                for j in targets:
                    self._store(v, i, j, found[self.terminals[j]])
        self.stats["ms"] += (time.perf_counter() - t0) * 1000
        self.stats["dirty_pairs"] = dirty
        self.stats["total_pairs"] = sum(len(s) * self.n - self.n for s in self.sources.values())

    def _store(self, v: VehicleType, i: int, j: int, path: list[int] | None) -> None:
        for e in self.path.get((v, i, j)) or ():
            self.by_edge[(v, e)].discard((i, j))
        self.path[(v, i, j)] = path
        m = self.metric[v]
        if path is None:
            m[0][i][j] = m[1][i][j] = m[2][i][j] = INF
            return
        m[0][i][j], m[1][i][j], m[2][i][j] = self.layer.path_metrics(v, path, self.risk_mode)
        for e in path:
            self.by_edge.setdefault((v, e), set()).add((i, j))

    def instance(self) -> TaskInstance:
        """Ảnh chụp bất biến của G_task tại thời điểm hiện tại."""
        sc = self.scenario
        return TaskInstance(
            vehicles=tuple(t.vehicle.value for t in sc.teams),
            time={v.value: [r[:] for r in m[0]] for v, m in self.metric.items()},
            risk={v.value: [r[:] for r in m[1]] for v, m in self.metric.items()},
            fuel={v.value: [r[:] for r in m[2]] for v, m in self.metric.items()},
            service=[s.service_min for s in sc.sites],
            time_budget=[t.time_budget_min for t in sc.teams],
            fuel_budget=[t.fuel_budget for t in sc.teams],
            risk_mode=self.risk_mode,
        )
