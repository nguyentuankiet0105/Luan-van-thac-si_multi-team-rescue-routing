"""Đóng góp 1: đồ thị khả thông theo năng lực. Mỗi cạnh mang một vector khả thông theo loại phương tiện."""
from __future__ import annotations

import math

from research_core.domain.models import NO_HAZARD, TOW, VEHICLES, EdgeState, Hazard, VehicleType
from research_core.expert.engine import ExpertSystem, Verdict

from .graph import RoadGraph
from .motion import Motion

INF = math.inf


class PassabilityLayer:
    """Trạng thái hiện hành của mọi cạnh với từng phương tiện đang dùng.

    `cost[v][e]` là trọng số cho oracle: phút + risk_weight * rủi ro (mặc định risk_weight = 0).
    """

    def __init__(self, graph: RoadGraph, vehicles: list[VehicleType], expert: ExpertSystem | None = None,
                 risk_weight: float = 0.0):
        if any(VEHICLES[v].floats for v in vehicles) and TOW not in vehicles:
            vehicles = [*vehicles, TOW]  # cần biết xe kéo xuồng đi được ở đâu
        self.graph, self.vehicles, self.expert = graph, vehicles, expert or ExpertSystem()
        self.risk_weight = risk_weight
        self.motion = Motion(graph)
        self.hazard: dict[int, Hazard] = {}
        n = len(graph.edges)
        self.time = {v: [0.0] * n for v in vehicles}
        self.risk_level = {v: [0.0] * n for v in vehicles}
        self.fuel = {v: [0.0] * n for v in vehicles}
        self.state = {v: [EdgeState.AVAILABLE] * n for v in vehicles}
        self.cost = {v: [0.0] * n for v in vehicles}
        for v in vehicles:
            for e in range(n):
                self._refresh(v, e)

    def verdict(self, v: VehicleType, eid: int, h: Hazard | None = None) -> Verdict:
        e = self.graph.edges[eid]
        return self.expert.evaluate(h or self.hazard.get(eid, NO_HAZARD), VEHICLES[v], e.width_m, e.slope,
                                    e.clearance_m)

    def _refresh(self, v: VehicleType, eid: int) -> tuple[float, float]:
        """Tính lại một cạnh, trả về (trọng số cũ, trọng số mới)."""
        cap, e, d = VEHICLES[v], self.graph.edges[eid], self.verdict(v, eid)
        km = e.length_m / 1000
        # Xuồng chạy trên nước không phụ thuộc cấp đường.
        speed = cap.max_speed_kmh if cap.floats else min(cap.max_speed_kmh, e.speed_kmh)
        minutes = 60 * km / (speed * d.speed)
        self.time[v][eid] = minutes
        self.risk_level[v][eid] = d.risk
        self.fuel[v][eid] = km * cap.fuel_per_km * (1 + .5 * (1 - d.speed))
        self.state[v][eid] = d.state
        old = self.cost[v][eid]
        new = INF if d.state is EdgeState.BLOCKED else minutes + self.risk_weight * d.risk * km
        self.cost[v][eid] = new
        return old, new

    def apply(self, changes: dict[int, Hazard]) -> dict[VehicleType, dict[int, tuple[float, float]]]:
        """Áp tình trạng mới; trả về các cạnh thật sự đổi kết luận, theo phương tiện."""
        for eid, h in changes.items():
            if h.is_clear():
                self.hazard.pop(eid, None)
            else:
                self.hazard[eid] = h
        out: dict = {}
        for v in self.vehicles:
            diff = {}
            for eid in changes:
                before = (self.cost[v][eid], self.risk_level[v][eid], self.fuel[v][eid])
                old, new = self._refresh(v, eid)
                if before != (self.cost[v][eid], self.risk_level[v][eid], self.fuel[v][eid]):
                    diff[eid] = (old, new)
            out[v] = diff
        return out

    def path_metrics(self, v: VehicleType, path: list[int], risk_mode: str = "sum") -> tuple[float, float, float]:
        """(phút, rủi ro, nhiên liệu) dọc một dãy cạnh. Phút gồm cả tăng tốc, phanh và vào cua."""
        f = self.fuel[v]
        return self.motion.run(v, path, self.time[v]), self.path_risk(v, path, risk_mode), sum(f[e] for e in path)

    def path_risk(self, v: VehicleType, path: list[int], mode: str) -> float:
        lv, edges = self.risk_level[v], self.graph.edges
        if mode == "sum":  # mức rủi ro x km, cộng dồn
            return sum(lv[e] * edges[e].length_m / 1000 for e in path)
        if mode == "max":  # nút thắt: đoạn nguy hiểm nhất
            return max((lv[e] for e in path), default=0.0)
        if mode == "neglog":  # -log xác suất an toàn
            return sum(-math.log(1 - min(lv[e], .99)) * edges[e].length_m / 1000 for e in path)
        raise ValueError(f"risk_mode không hợp lệ: {mode}")
