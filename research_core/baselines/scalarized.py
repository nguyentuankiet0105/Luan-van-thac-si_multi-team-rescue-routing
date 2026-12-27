"""Đối chứng: gộp thời gian và rủi ro thành một chi phí, Dijkstra trên chi phí gộp rồi phân công tham lam."""
from __future__ import annotations

from research_core.domain.models import Plan
from research_core.objectives.instance import TaskInstance


def scalarized_plan(inst: TaskInstance, risk_weight: float) -> Plan:
    """`inst` phải được dựng từ oracle có cùng `risk_weight` (phút trên một đơn vị rủi ro)."""
    K = inst.K
    routes: list[list[int]] = [[] for _ in range(K)]
    t, f, cur = [0.0] * K, [0.0] * K, list(range(K))
    left, active = set(range(inst.n)), set(range(K))
    while left and active:
        k = min(active, key=lambda a: (t[a], a))
        v = inst.vehicles[k]
        options = []
        for s in left:
            j = K + s
            nt = t[k] + inst.time[v][cur[k]][j] + inst.service[s]
            nf = f[k] + inst.fuel[v][cur[k]][j]
            if nt <= inst.time_budget[k] and nf <= inst.fuel_budget[k]:
                options.append((inst.time[v][cur[k]][j] + risk_weight * inst.risk[v][cur[k]][j], s, nt, nf))
        if not options:
            active.discard(k)
            continue
        _, s, t[k], f[k] = min(options)
        routes[k].append(s)
        cur[k] = K + s
        left.discard(s)
    return inst.evaluate(tuple(map(tuple, routes)))
