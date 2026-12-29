"""Đổi mặt nạ ngữ nghĩa của RescueNet thành nhãn YOLO-seg (mỗi vùng liền khối là một đối tượng)."""
from __future__ import annotations

import cv2
import numpy as np

# Số trên mặt nạ RescueNet -> lớp của mô hình. Nền, cây và hồ bơi không dùng.
CLASSES = ("water", "building", "building_damaged", "building_destroyed", "vehicle", "road_clear", "road_blocked")
FROM_MASK = {1: 0, 2: 1, 3: 1, 4: 2, 5: 3, 6: 4, 7: 5, 8: 6}  # hư hại nhẹ gộp vào nhà còn nguyên
MIN_AREA = 0.0002  # tỉ lệ diện tích ảnh; vùng nhỏ hơn là viền nhãn, không phải vật thể


def remap(mask: np.ndarray) -> np.ndarray:
    """Mặt nạ 0..10 của RescueNet -> 0 (nền) hoặc 1 + lớp."""
    table = np.zeros(256, np.uint8)
    for k, c in FROM_MASK.items():
        table[k] = c + 1
    return table[mask]


def _with_holes(outer: np.ndarray, holes: list[np.ndarray]) -> np.ndarray:
    """Nối từng lỗ vào đường bao bằng một khe, vì nhãn YOLO chỉ có một đường khép kín."""
    ring = outer
    for h in holes:
        d = ((ring[:, None, :].astype(np.int64) - h[None, :, :]) ** 2).sum(-1)
        i, j = np.unravel_index(int(d.argmin()), d.shape)
        ring = np.concatenate([ring[: i + 1], h[j:], h[: j + 1], ring[i:]])
    return ring


def polygons(mask: np.ndarray) -> list[tuple[int, np.ndarray]]:
    """Các đối tượng trên một mặt nạ đã `remap`: (lớp, đa giác n x 2 theo điểm ảnh)."""
    h, w = mask.shape
    least, out = MIN_AREA * h * w, []
    kernel = np.ones((3, 3), np.uint8)
    for c in range(len(CLASSES)):
        m = (mask == c + 1).astype(np.uint8)
        if not m.any():
            continue
        m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, kernel)
        cs, tree = cv2.findContours(m, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_SIMPLE)
        for i, outer in enumerate(cs):
            if tree[0][i][3] != -1 or cv2.contourArea(outer) < least:
                continue
            holes, k = [], tree[0][i][2]
            while k != -1:
                if cv2.contourArea(cs[k]) >= 4 * least:
                    holes.append(cv2.approxPolyDP(cs[k], 1.5, True)[:, 0])
                k = tree[0][k][0]
            ring = cv2.approxPolyDP(outer, 1.5, True)[:, 0]
            if len(ring) >= 3:
                out.append((c, _with_holes(ring, [q for q in holes if len(q) >= 3])))
    return out


def yolo_lines(mask: np.ndarray) -> list[str]:
    h, w = mask.shape
    return [f"{c} " + " ".join(f"{x / w:.5f} {y / h:.5f}" for x, y in p) for c, p in polygons(mask)]
