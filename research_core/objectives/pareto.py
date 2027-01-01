"""Tập Pareto, hypervolume và các chỉ số chất lượng. Mọi mục tiêu đều tối thiểu hóa."""
from __future__ import annotations

import bisect
import math

from research_core.domain.models import Plan

from .instance import TaskInstance


def dominates(a, b) -> bool:
    return all(x <= y for x, y in zip(a, b)) and any(x < y for x, y in zip(a, b))


class ParetoArchive:
    """Giữ các nghiệm không trội; vượt `capacity` thì bỏ nghiệm ở vùng dày nhất."""

    def __init__(self, capacity: int = 150):
        self.capacity = capacity
        self.plans: list[Plan] = []

    def add(self, p: Plan) -> bool:
        a, b, c = p.objectives
        for q in self.plans:
            x, y, z = q.objectives
            if x <= a and y <= b and z <= c:
                return False
        self.plans = [q for q in self.plans
                      if not (a <= q.objectives[0] and b <= q.objectives[1] and c <= q.objectives[2])]
        self.plans.append(p)
        if len(self.plans) > self.capacity:
            self._drop_crowded()
        return True

    def add_with_truncations(self, p: Plan, inst: TaskInstance) -> bool:
        """Thêm nghiệm cùng các bản rút gọn (bỏ dần chặng cuối đắt nhất) để trải trục số điểm bỏ lại.

        Dùng chung cho mọi thuật toán nên không thiên vị bên nào.
        """
        if not self.add(p):
            return False
        ts, rs = inst.scales
        # parts[k][i]: (phút, rủi ro, nhiên liệu) khi đội k chỉ làm i điểm đầu rồi về trạm.
        parts = [[inst.route_metrics(k, r[:i]) for i in range(len(r) + 1)] for k, r in enumerate(p.routes)]
        size = [len(r) for r in p.routes]
        worst = inst.risk_mode == "max"

        def gained(size: list[int]) -> int:
            if not inst.weight:
                return sum(size)
            return sum(inst.gain(k, r[:i]) for k, (r, i) in enumerate(zip(p.routes, size)))

        while any(size):
            best = None
            for k, i in enumerate(size):
                if i:
                    (t1, r1, _), (t0, r0, _) = parts[k][i], parts[k][i - 1]
                    gain = (t1 - t0) / ts + (r1 - r0) / rs
                    if best is None or gain > best[0]:
                        best = (gain, k)
            size[best[1]] -= 1
            now = [parts[k][i] for k, i in enumerate(size)]
            # Bỏ điểm cuối có thể đổi trạm về, nên phải xem lại nhiên liệu.
            if all(not i or (m[0] <= inst.time_budget[k] and m[2] <= inst.fuel_budget[k])
                   for k, (i, m) in enumerate(zip(size, now))):
                risk = max(m[1] for m in now) if worst else sum(m[1] for m in now)
                self.add(Plan(tuple(r[:i] for r, i in zip(p.routes, size)),
                              (sum(m[0] for m in now), risk, float(inst.total - gained(size)))))
        return True

    def _drop_crowded(self) -> None:
        d = crowding([q.objectives for q in self.plans])
        self.plans.pop(min(range(len(d)), key=lambda i: (d[i], i)))


def crowding(pts: list) -> list[float]:
    n = len(pts)
    out = [0.0] * n
    for m in range(len(pts[0]) if n else 0):
        idx = sorted(range(n), key=lambda i: pts[i][m])
        span = pts[idx[-1]][m] - pts[idx[0]][m]
        out[idx[0]] = out[idx[-1]] = math.inf
        if span:
            for a, i, b in zip(idx, idx[1:], idx[2:]):
                out[i] += (pts[b][m] - pts[a][m]) / span
    return out


def hypervolume(plans: list[Plan], inst: TaskInstance) -> float:
    """Hypervolume chuẩn hóa về [0, 1] với điểm tham chiếu (tổng T_k, mốc rủi ro, n + 1).

    Trục thứ ba (số điểm bỏ lại, hoặc tổn thất có trọng số) là số nguyên nên thể tích là tổng các lát cắt hai chiều.
    """
    ts, rs = inst.scales
    n = inst.total
    slices: list[list[tuple[float, float]]] = [[] for _ in range(n + 1)]
    for p in plans:
        t, r, u = p.objectives
        if t < ts and r < rs:
            slices[int(u)].append((t / ts, r / rs))
    xs: list[float] = []
    ys: list[float] = []  # mặt Pareto 2D: xs tăng, ys giảm
    total = 0.0
    for level in slices:
        for x, y in level:
            i = bisect.bisect_right(xs, x)
            if i and ys[i - 1] <= y:
                continue
            j = i - 1 if i and xs[i - 1] == x else i
            end = j
            while end < len(ys) and ys[end] >= y:
                end += 1
            xs[j:end], ys[j:end] = [x], [y]
        total += sum((nx - x) * (1 - y) for x, y, nx in zip(xs, ys, xs[1:] + [1.0]))
    return total / (n + 1)


def spread(plans: list[Plan], inst: TaskInstance) -> float:
    """Độ phủ: trung bình khoảng giá trị (đã chuẩn hóa) mà tập nghiệm trải ra trên ba trục."""
    if len(plans) < 2:
        return 0.0
    ts, rs = inst.scales
    out = 0.0
    for m, s in enumerate((ts, rs, inst.total)):
        vals = [p.objectives[m] for p in plans]
        out += min((max(vals) - min(vals)) / s, 1.0)
    return out / 3
