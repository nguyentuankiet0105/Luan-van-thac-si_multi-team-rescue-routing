"""Bề rộng mặt đường trên ảnh chụp thẳng đứng, đo từ mặt nạ YOLO.

Ở mỗi điểm trên trục giữa của mặt đường, bề rộng bằng hai lần khoảng cách tới mép gần nhất. Trong ảnh thường có cả
lối vào nhà hẹp hơn đường, nên mỗi điểm được tính trọng số theo bình phương bề rộng để con đường chính quyết định.
Kết quả tính bằng điểm ảnh; nhân với kích thước một điểm ảnh trên mặt đất (từ độ cao bay và góc nhìn) mới ra mét, nên
độ cao sai bao nhiêu phần trăm thì bề rộng sai bấy nhiêu. apps/web/lib/width.ts làm y như vậy trong trình duyệt.
"""
from __future__ import annotations

import numpy as np

MIN_AXIS = 8  # trục giữa có ít điểm hơn mức này thì không kết luận
MIN_HALF = 3.0  # nửa bề rộng nhỏ hơn mức này (điểm ảnh) là vệt nhiễu
WINDOW = 9  # điểm trục giữa phải xa mép nhất trong ô vuông cạnh này
CLOSE = 3  # vá các khe và lỗ thủng hẹp trong mặt nạ


def road_width_px(road: np.ndarray) -> float | None:
    """Bề rộng con đường chính trong mặt nạ `road`, theo điểm ảnh. None khi không thấy đủ mặt đường."""
    from scipy.ndimage import distance_transform_edt, maximum_filter

    road = np.asarray(road, bool)
    if not road.any() or road.all():
        return None
    near = np.pad(distance_transform_edt(~road) <= CLOSE, CLOSE + 1, constant_values=True)
    closed = distance_transform_edt(near)[CLOSE + 1:-CLOSE - 1, CLOSE + 1:-CLOSE - 1] > CLOSE if not near.all() \
        else np.ones_like(road)
    if closed.all():
        return None
    half = distance_transform_edt(closed)
    h, w = road.shape
    y, x = np.ogrid[:h, :w]
    border = np.minimum(np.minimum(x + 1, w - x), np.minimum(y + 1, h - y))
    # Sát mép ảnh thì phần đường ngoài khung không nhìn thấy, không đo ở đó.
    axis = (half >= MIN_HALF) & (half >= maximum_filter(half, WINDOW) - 1e-6) & (half < border)
    values = np.sort(2 * half[axis] - 1)
    if len(values) < MIN_AXIS:
        return None
    weight = np.cumsum(values ** 2)
    return float(values[np.searchsorted(weight, weight[-1] / 2)])
