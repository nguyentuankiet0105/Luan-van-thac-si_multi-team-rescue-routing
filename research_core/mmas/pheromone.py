"""PheromoneStore: nơi DUY NHẤT được sửa ma trận pheromone. Bất biến: tau_min <= tau <= tau_max."""
from __future__ import annotations

import numpy as np

EPS = 1e-9


def bounds(f_best: float, rho: float, n: int, p_best: float = 0.05) -> tuple[float, float]:
    """Khoảng chặn theo Stützle & Hoos: tau_max = 1/(rho f), tau_min suy từ xác suất p_best."""
    tau_max = 1.0 / (rho * f_best)
    root = p_best ** (1.0 / max(n, 2))
    avg = max(n / 2, 2.0)
    return min(tau_max * (1 - root) / ((avg - 1) * root), tau_max * 0.5), tau_max


class PheromoneStore:
    def __init__(self, size: int, tau_min: float, tau_max: float):
        self.tau_min, self.tau_max = tau_min, tau_max
        self._tau = np.full((size, size), tau_max)

    @property
    def tau(self) -> np.ndarray:
        view = self._tau.view()
        view.flags.writeable = False
        return view

    def _clamp(self) -> None:
        np.clip(self._tau, self.tau_min, self.tau_max, out=self._tau)
        self.check()

    def check(self) -> None:
        lo, hi = float(self._tau.min()), float(self._tau.max())
        if lo < self.tau_min - EPS or hi > self.tau_max + EPS or not np.isfinite(self._tau).all():
            raise AssertionError(f"Vi phạm chặn pheromone: [{lo}, {hi}] ngoài [{self.tau_min}, {self.tau_max}]")

    def evaporate_and_deposit(self, rho: float, arcs: list[tuple[int, int]], amount: float) -> None:
        self._tau *= 1 - rho
        for i, j in arcs:
            self._tau[i, j] += amount
        self._clamp()

    def set_bounds(self, tau_min: float, tau_max: float) -> None:
        self.tau_min, self.tau_max = tau_min, tau_max
        self._clamp()

    def reinitialize(self) -> None:
        self._tau[:] = self.tau_max
        self.check()

    def warm_start(self, gamma: np.ndarray, tau_min: float, tau_max: float, order: str = "affine_first",
                   target: str = "tau_max") -> None:
        """Bước 3–5 của Đóng góp 2: ánh xạ affine sang khoảng mới, trộn theo gamma, kẹp và kiểm tra.

        order = blend_first đảo thứ tự hai bước đầu, dùng cho thí nghiệm đối chứng.
        """
        if gamma.shape != self._tau.shape or gamma.min() < 0 or gamma.max() > 1:
            raise ValueError("gamma phải cùng kích thước với tau và nằm trong [0, 1]")
        lo, hi = self.tau_min, self.tau_max
        scale = (tau_max - tau_min) / (hi - lo)

        def level(a: float, b: float) -> float:
            return b if target == "tau_max" else (a + b) / 2

        if order == "affine_first":
            t = tau_min + (self._tau - lo) * scale
            t = (1 - gamma) * t + gamma * level(tau_min, tau_max)
        elif order == "blend_first":
            t = (1 - gamma) * self._tau + gamma * level(tau_min, tau_max)
            t = tau_min + (np.clip(t, lo, hi) - lo) * scale
        else:
            raise ValueError(f"warm_start_order không hợp lệ: {order}")
        self._tau = t
        self.tau_min, self.tau_max = tau_min, tau_max
        self._clamp()
