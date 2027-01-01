"""Cache ma trận chi phí theo khóa (i, j, phương tiện); chỉ tính lại cặp bẩn khi bản đồ đổi."""
from __future__ import annotations

import time

import numpy as np

from research_core.domain.models import VEHICLES, Hazard, Scenario, VehicleType
from research_core.objectives.instance import TaskInstance
from research_core.roadgraph.passability import INF, PassabilityLayer

from .routers import ROUTERS

HANDOVER_MIN = 3.0  # phút chuyển người từ xuồng lên bờ; GIẢ ĐỊNH, để xuồng chỉ trung chuyển khi thật sự lợi


class CostMatrixCache:
    """Đỉnh của G_task: 0..K-1 là điểm xuất phát của các đội, K..K+n-1 là điểm nạn nhân, sau đó là các trạm."""

    def __init__(self, layer: PassabilityLayer, scenario: Scenario, router: str = "dijkstra", risk_mode: str = "sum"):
        self.layer, self.scenario, self.risk_mode, self.router_name = layer, scenario, risk_mode, router
        self.K, self.n = len(scenario.teams), len(scenario.sites)
        self.terminals = [t.depot_node for t in scenario.teams] + [s.node for s in scenario.sites]
        self.terminals += scenario.stations + scenario.handover
        self.sources: dict[VehicleType, list[int]] = {}
        for k, t in enumerate(scenario.teams):
            self.sources.setdefault(t.vehicle, []).append(k)
        for v in self.sources:
            self.sources[v] += range(self.K, len(self.terminals))
        self.routers = {v: ROUTERS[router](layer.graph, layer.cost[v]) for v in self.sources}
        size = len(self.terminals)
        self.path: dict[tuple[VehicleType, int, int], list[int] | None] = {}
        self.by_edge: dict[tuple[VehicleType, int], set[tuple[int, int]]] = {}
        self.metric = {v: [[[INF] * size for _ in range(size)] for _ in range(3)] for v in self.sources}
        self.stats = {"queries": 0, "ms": 0.0, "dirty_pairs": 0, "total_pairs": 0}
        self._compute({v: {i: self._targets(i) for i in src} for v, src in self.sources.items()})

    def _targets(self, i: int) -> set[int]:
        """Từ nơi xuất phát và từ điểm nạn nhân thì tới các điểm khác; từ trạm thì tới mọi đỉnh.

        Đường hai chiều có cùng chi phí nên chặng về trạm chính là đường từ trạm đi ngược lại.
        """
        end = self.K + self.n
        return {j for j in range(0 if i >= end else self.K, end) if j != i}

    def leg(self, v: VehicleType, i: int, j: int) -> tuple[list[int], float, float, float]:
        """(đường, phút, rủi ro, nhiên liệu) giữa hai đỉnh bất kỳ; chặng về trạm là chặng từ trạm đi ngược lại."""
        if j >= self.K + self.n:
            path, *cost = self.leg(v, j, i)
            return (path[::-1], *cost)
        return (self.path[v, i, j], *(m[i][j] for m in self.metric[v]))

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
        self.stats["total_pairs"] = sum(len(self._targets(i)) for s in self.sources.values() for i in s)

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
        sc, N = self.scenario, self.K + self.n
        base, home, via = {}, {}, {}
        for v, metric in self.metric.items():
            m = np.array(metric)  # [chỉ số, đỉnh đi, đỉnh đến]
            out = m[:, N:, :N]  # từ từng trạm
            if sc.handover:  # điểm trung chuyển là trạm của riêng xuồng
                first = len(sc.stations)
                out[0, first:] += HANDOVER_MIN if VEHICLES[v].floats else INF
            near = out[0].argmin(axis=0)
            home[v.value] = tuple(x[near, np.arange(N)].tolist() for x in out)
            base[v.value] = near.tolist()
            go, ret = out[:, near, :], out[:, near, np.arange(N)][:, :, None]
            total = go + ret
            if self.risk_mode == "max":
                total[1] = np.maximum(go[1], ret[1])
            via[v.value] = tuple(x.tolist() for x in total)
        return TaskInstance(
            vehicles=tuple(t.vehicle.value for t in sc.teams),
            time={v.value: [r[:N] for r in m[0][:N]] for v, m in self.metric.items()},
            risk={v.value: [r[:N] for r in m[1][:N]] for v, m in self.metric.items()},
            fuel={v.value: [r[:N] for r in m[2][:N]] for v, m in self.metric.items()},
            service=[s.service_min for s in sc.sites],
            time_budget=[t.time_budget_min for t in sc.teams],
            fuel_budget=[t.fuel_budget for t in sc.teams],
            risk_mode=self.risk_mode,
            people=tuple(s.people for s in sc.sites),
            seats=tuple(VEHICLES[t.vehicle].seats for t in sc.teams),
            load=tuple(t.load for t in sc.teams),
            base=base, home=home, via=via,
        )
