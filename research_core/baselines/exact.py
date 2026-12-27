"""Thuật toán chính xác cho K = 1: gán nhãn trên trạng thái (tập điểm đã thăm, điểm cuối), loại nhãn bị trội.

Trả về toàn bộ mặt Pareto thật của G_task. Số trạng thái là O(2^n · n) nên chỉ dùng cho n nhỏ.
"""
from __future__ import annotations

from research_core.domain.models import Plan
from research_core.objectives.instance import TaskInstance
from research_core.objectives.pareto import ParetoArchive

MAX_SITES = 14


def exact_front(inst: TaskInstance) -> list[Plan]:
    if inst.K != 1:
        raise ValueError("Thuật toán chính xác chỉ hỗ trợ K = 1")
    n = inst.n
    if n > MAX_SITES:
        raise ValueError(f"n = {n} vượt giới hạn {MAX_SITES} của thuật toán chính xác")
    v = inst.vehicles[0]
    T, R, F = inst.time[v], inst.risk[v], inst.fuel[v]
    tb, fb = inst.time_budget[0], inst.fuel_budget[0]
    use_max = inst.risk_mode == "max"
    archive = ParetoArchive(capacity=10**9)
    archive.add(inst.evaluate(((),)))
    layer = {(0, 0): [(0.0, 0.0, 0.0, ())]}  # (mặt nạ, đỉnh cuối) -> nhãn (t, r, f, tuyến)
    while layer:
        nxt: dict[tuple[int, int], list] = {}
        for (mask, cur), labels in layer.items():
            for s in range(n):
                if mask >> s & 1:
                    continue
                j = s + 1
                key = (mask | 1 << s, j)
                for t, r, f, route in labels:
                    nt, nf = t + T[cur][j] + inst.service[s], f + F[cur][j]
                    if nt > tb or nf > fb:
                        continue
                    nr = max(r, R[cur][j]) if use_max else r + R[cur][j]
                    bucket = nxt.setdefault(key, [])
                    if any(a <= nt and b <= nr and c <= nf for a, b, c, _ in bucket):
                        continue
                    bucket[:] = [q for q in bucket if not (nt <= q[0] and nr <= q[1] and nf <= q[2])]
                    bucket.append((nt, nr, nf, route + (s,)))
        for labels in nxt.values():
            for t, r, _, route in labels:
                archive.add(Plan((route,), (t, r, float(n - len(route)))))
        layer = nxt
    return archive.plans
