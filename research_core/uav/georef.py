"""Quy đổi điểm ảnh sang tọa độ địa lý cho ảnh chụp thẳng đứng, giả định mặt đất phẳng."""
from __future__ import annotations

import math
from dataclasses import dataclass

M_PER_DEG = 111320.0


@dataclass(frozen=True)
class CameraPose:
    lat: float
    lon: float
    altitude_m: float  # độ cao so với mặt đất
    heading_deg: float  # hướng của cạnh trên ảnh, tính từ Bắc theo chiều kim đồng hồ
    hfov_deg: float = 66.0  # góc nhìn ngang
    simulated: bool = True


def ground_width_m(pose: CameraPose) -> float:
    return 2 * pose.altitude_m * math.tan(math.radians(pose.hfov_deg) / 2)


def pixel_to_latlon(pose: CameraPose, x: float, y: float, width: int, height: int) -> tuple[float, float]:
    gsd = ground_width_m(pose) / width  # mét trên một điểm ảnh
    right, up = (x - width / 2) * gsd, (height / 2 - y) * gsd
    h = math.radians(pose.heading_deg)
    east = right * math.cos(h) + up * math.sin(h)
    north = -right * math.sin(h) + up * math.cos(h)
    return (pose.lat + north / M_PER_DEG,
            pose.lon + east / (M_PER_DEG * math.cos(math.radians(pose.lat))))


def footprint(pose: CameraPose, width: int, height: int) -> list[tuple[float, float]]:
    return [pixel_to_latlon(pose, x, y, width, height)
            for x, y in ((0, 0), (width, 0), (width, height), (0, height))]
