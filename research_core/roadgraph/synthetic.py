"""Đồ thị tổng hợp dạng lưới, chỉ dùng cho phát triển và kiểm thử."""
from __future__ import annotations

import math
import random

from .build import RawSegment, build_graph
from .graph import RoadGraph


def synthetic_graph(rows: int = 10, cols: int = 10, seed: int = 0, step_m: float = 400) -> RoadGraph:
    rng = random.Random(seed)
    lat0, lon0 = 16.80, 107.09
    dlat = step_m / 111320
    dlon = step_m / (111320 * math.cos(math.radians(lat0)))
    pos = {
        (r, c): (lat0 + (r + rng.uniform(-.25, .25)) * dlat, lon0 + (c + rng.uniform(-.25, .25)) * dlon)
        for r in range(rows) for c in range(cols)
    }
    hills = [(rng.uniform(0, rows), rng.uniform(0, cols), rng.uniform(15, 60)) for _ in range(3)]

    def elevation(lat: float, lon: float) -> float:
        r, c = (lat - lat0) / dlat, (lon - lon0) / dlon
        return 2 + sum(h * math.exp(-((r - a) ** 2 + (c - b) ** 2) / 6) for a, b, h in hills)

    segs = []
    for r in range(rows):
        for c in range(cols):
            for nr, nc in ((r + 1, c), (r, c + 1)):
                if nr >= rows or nc >= cols or rng.random() < 0.08:
                    continue
                cls = "primary" if (r % 4 == 0 and nr == r) or (c % 4 == 0 and nc == c) else \
                    rng.choice(["tertiary", "residential", "residential", "track"])
                segs.append(RawSegment(f"{r:03}_{c:03}", f"{nr:03}_{nc:03}", [pos[r, c], pos[nr, nc]], cls,
                                       bridge=rng.random() < 0.03))
    return build_graph(f"synthetic-{rows}x{cols}-s{seed}", segs, elevation, {"source": "synthetic", "seed": seed})
