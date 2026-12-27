"""G_task: bài toán phân công và sắp thứ tự trên các điểm, dùng chung cho mọi thuật toán."""
from __future__ import annotations

import math
from dataclasses import dataclass
from functools import cached_property

from research_core.domain.models import Plan

INF = math.inf
Routes = tuple[tuple[int, ...], ...]


@dataclass(frozen=True)
class TaskInstance:
    vehicles: tuple[str, ...]
    time: dict[str, list[list[float]]]
    risk: dict[str, list[list[float]]]
    fuel: dict[str, list[list[float]]]
    service: list[float]
    time_budget: list[float]
    fuel_budget: list[float]
    risk_mode: str = "sum"

    @property
    def K(self) -> int:
        return len(self.vehicles)

    @property
    def n(self) -> int:
        return len(self.service)

    def route_metrics(self, k: int, route) -> tuple[float, float, float]:
        """(phút kể cả thời gian cứu hộ, rủi ro, nhiên liệu) của đội k; INF nếu có chặng không đi được."""
        v, K = self.vehicles[k], self.K
        T, R, F = self.time[v], self.risk[v], self.fuel[v]
        t = r = f = 0.0
        cur = k
        for s in route:
            j = K + s
            t += T[cur][j] + self.service[s]
            r = max(r, R[cur][j]) if self.risk_mode == "max" else r + R[cur][j]
            f += F[cur][j]
            cur = j
        return t, r, f

    def feasible_prefix(self, k: int, route) -> tuple[int, ...]:
        """Phần đầu dài nhất của tuyến còn đi được và trong giới hạn tài nguyên."""
        v, K = self.vehicles[k], self.K
        t = f = 0.0
        cur, out = k, []
        for s in route:
            j = K + s
            t += self.time[v][cur][j] + self.service[s]
            f += self.fuel[v][cur][j]
            if t > self.time_budget[k] or f > self.fuel_budget[k]:
                break
            out.append(s)
            cur = j
        return tuple(out)

    def violations(self, routes: Routes) -> list[str]:
        out = []
        seen: set[int] = set()
        for k, route in enumerate(routes):
            for s in route:
                if s in seen:
                    out.append(f"điểm {s} được phục vụ hai lần")
                seen.add(s)
            t, _, f = self.route_metrics(k, route)
            if t == INF:
                out.append(f"đội {k}: có chặng không khả thông")
            elif t > self.time_budget[k] + 1e-6:
                out.append(f"đội {k}: vượt thời gian {t:.1f} > {self.time_budget[k]:.1f}")
            if INF > f > self.fuel_budget[k] + 1e-6:
                out.append(f"đội {k}: vượt nhiên liệu {f:.2f} > {self.fuel_budget[k]:.2f}")
        return out

    def evaluate(self, routes: Routes) -> Plan:
        ts, rs, served = 0.0, 0.0, 0
        for k, route in enumerate(routes):
            if route:
                t, r, _ = self.route_metrics(k, route)
                ts += t
                rs = max(rs, r) if self.risk_mode == "max" else rs + r
                served += len(route)
        return Plan(tuple(tuple(r) for r in routes), (ts, rs, float(self.n - served)))

    # --- Vô hướng hóa f(s): CHỈ dùng nội bộ (chọn nghiệm bồi pheromone, tính tau_max) ---

    @cached_property
    def greedy(self) -> Plan:
        """Nghiệm tham lam tất định: đội rảnh sớm nhất nhận điểm gần nhất."""
        K, n = self.K, self.n
        routes: list[list[int]] = [[] for _ in range(K)]
        t, f, cur = [0.0] * K, [0.0] * K, list(range(K))
        left, active = set(range(n)), set(range(K))
        while left and active:
            k = min(active, key=lambda a: (t[a], a))
            v = self.vehicles[k]
            best = None
            for s in left:
                j = K + s
                nt = t[k] + self.time[v][cur[k]][j] + self.service[s]
                nf = f[k] + self.fuel[v][cur[k]][j]
                if nt <= self.time_budget[k] and nf <= self.fuel_budget[k]:
                    cand = (self.time[v][cur[k]][j], s, nt, nf)
                    best = cand if best is None or cand < best else best
            if best is None:
                active.discard(k)
                continue
            _, s, t[k], f[k] = best
            routes[k].append(s)
            cur[k] = K + s
            left.discard(s)
        return self.evaluate(tuple(map(tuple, routes)))

    @cached_property
    def scales(self) -> tuple[float, float]:
        """Mốc chuẩn hóa (thời gian, rủi ro); giống nhau cho mọi thuật toán trên cùng một bản đồ."""
        return sum(self.time_budget), max(3 * self.greedy.objectives[1], 0.5)

    def scalar(self, p: Plan) -> float:
        t, r, u = p.objectives
        ts, rs = self.scales
        return 0.2 * t / ts + 0.2 * r / rs + 0.6 * u / self.n + 0.02
