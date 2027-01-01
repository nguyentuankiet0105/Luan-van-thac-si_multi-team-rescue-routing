"""Thuật toán chính xác cho K = 1: gán nhãn trên trạng thái (tập điểm đã thăm, điểm cuối, số người trên xe).
Nhãn bị trội thì loại.

Trả về toàn bộ mặt Pareto thật của G_task. Số trạng thái là O(2^n · n · sức chứa) nên chỉ dùng cho n nhỏ.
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
    use_max = inst.risk_mode == "max"
    archive = ParetoArchive(capacity=10**9)
    archive.add(inst.evaluate(((),)))
    # Tải trên xe quyết định lúc nào phải về trạm, nên chỉ nhãn cùng tải mới so được với nhau.
    layer = {(0, 0, inst.start_load(0)): [(0.0, 0.0, 0.0, ())]}  # (mặt nạ, đỉnh cuối, tải) -> nhãn (t, r, f, tuyến)
    while layer:
        nxt: dict[tuple[int, int, int], list] = {}
        for (mask, cur, load), labels in layer.items():
            for s in range(n):
                if mask >> s & 1:
                    continue
                dt, dr, df, new = inst.extend(0, cur, load, s)
                key = (mask | 1 << s, s + 1, new)
                for t, r, f, route in labels:
                    if inst.ready:  # thời gian chờ tùy thuộc lúc tới
                        dt = inst.extend(0, cur, load, s, t)[0]
                    nt, nf = t + dt, f + df
                    if nt > inst.time_budget[0] or nf > inst.fuel_budget[0]:
                        continue
                    nr = max(r, dr) if use_max else r + dr
                    bucket = nxt.setdefault(key, [])
                    if any(a <= nt and b <= nr and c <= nf for a, b, c, _ in bucket):
                        continue
                    bucket[:] = [q for q in bucket if not (nt <= q[0] and nr <= q[1] and nf <= q[2])]
                    bucket.append((nt, nr, nf, route + (s,)))
        for (_, cur, _), labels in nxt.items():
            ht, hr, _ = inst.back(0, cur)
            for t, r, f, route in labels:
                if inst.fits(0, cur, t, f):
                    archive.add(Plan((route,), (t + ht, max(r, hr) if use_max else r + hr, float(n - len(route)))))
        layer = nxt
    return archive.plans
