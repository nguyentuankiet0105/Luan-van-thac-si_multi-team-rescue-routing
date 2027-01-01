"""ImpactModel: ánh xạ biến động bản đồ thành cường độ reset gamma_ij trong [0, 1]."""
from __future__ import annotations

import numpy as np

from research_core.objectives.instance import TaskInstance


def _pair_cost(inst: TaskInstance) -> dict[str, np.ndarray]:
    ts, rs = inst.scales
    return {v: np.array(inst.time[v]) / ts + np.array(inst.risk[v]) / rs for v in inst.time}


def _relative_change(old: TaskInstance, new: TaskInstance) -> np.ndarray:
    """|Δc|/c trung bình trên các phương tiện; đổi trạng thái khả thông tính là 1."""
    # Chuẩn hóa theo cùng một mốc để chỉ đo thay đổi của tuyến, không đo thay đổi của mốc.
    ts, rs = old.scales
    size = old.K + old.n
    total, count = np.zeros((size, size)), np.zeros((size, size))
    for v in old.time:
        a = np.array(old.time[v]) / ts + np.array(old.risk[v]) / rs
        b = np.array(new.time[v]) / ts + np.array(new.risk[v]) / rs
        fa, fb = np.isfinite(a), np.isfinite(b)
        with np.errstate(invalid="ignore", divide="ignore"):
            d = np.where(fa & fb, np.abs(b - a) / np.maximum(np.minimum(a, b), 1e-9), 0.0)
        d = np.where(fa != fb, np.inf, d)
        relevant = fa | fb
        total += np.where(relevant, np.minimum(d, 1.0), 0.0)
        count += relevant
    return np.divide(total, count, out=np.zeros_like(total), where=count > 0)


def gamma_matrix(kind: str, old: TaskInstance, new: TaskInstance, saturation: float = 0.5,
                 eta_lambda: float = 1.0) -> np.ndarray:
    size = old.K + old.n
    if kind == "full":
        return np.ones((size, size))
    if kind == "none":
        return np.zeros((size, size))
    change = _relative_change(old, new)
    if kind == "impact":  # phương án đề xuất
        return np.clip(change / saturation, 0.0, 1.0)
    if kind == "binary":
        return (change > 1e-9).astype(float)
    if kind == "eta":
        return _eta_strategy(change, new, eta_lambda)
    raise ValueError(f"impact không hợp lệ: {kind}")


def _eta_strategy(change: np.ndarray, new: TaskInstance, lam: float) -> np.ndarray:
    """η-strategy của Guntsch & Middendorf, điều chỉnh cho sự cố trên cạnh thay vì thêm/bớt thành phố.

    Đỉnh bị ảnh hưởng là đỉnh có cặp đổi chi phí; đỉnh càng gần (η lớn) đỉnh bị ảnh hưởng thì reset càng mạnh.
    """
    # Trung bình trên các phương tiện đi được cặp đó; xuồng không đi trên cạn nên nhiều cặp chỉ có xe đường bộ.
    each = np.stack(list(_pair_cost(new).values()))
    ok = np.isfinite(each)
    cost = np.divide(np.where(ok, each, 0.0).sum(axis=0), ok.sum(axis=0), out=np.full(each.shape[1:], np.inf),
                     where=ok.any(axis=0))
    with np.errstate(invalid="ignore", divide="ignore"):
        eta = np.where(np.isfinite(cost) & (cost > 0), 1.0 / cost, 0.0)
    hit = change.max(axis=1) > 0.25
    if not hit.any():
        return np.zeros_like(change)
    mean = eta[eta > 0].mean()
    with np.errstate(divide="ignore"):
        d = np.where(eta > 0, np.clip(1 - mean / (lam * eta), 0, 1), 0.0)
    node = np.where(hit, 1.0, np.maximum(d[:, hit].max(axis=1), d[hit].max(axis=0)))
    return (node[:, None] + node[None, :]) / 2
