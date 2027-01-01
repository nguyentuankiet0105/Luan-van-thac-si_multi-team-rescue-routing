"""UAV nào thấy đoạn đường nào vào phút thứ mấy, suy ra từ phương án bay của `plan_fleet`."""
from __future__ import annotations

import math
from dataclasses import dataclass

from research_core.roadgraph.graph import RoadGraph

from .coverage import FlightSpec


@dataclass(frozen=True)
class Look:
    """Một lần UAV nhìn thấy đoạn `edge` ở phút `t`."""

    t: float
    edge: int
    uav: int


def looks(graph: RoadGraph, fleet: dict, k: int, base_node: int) -> tuple[list[Look], float]:
    """(các lần nhìn trong một vòng quét, số phút của một vòng) khi có k UAV.

    Đường rộng thấy được ở lượt bay cao, kiệt hẹp chỉ thấy khi UAV bay thấp dọc theo nó.
    """
    spec = FlightSpec(**fleet["spec"])
    lat0, lon0 = graph.nodes[base_node][:2]
    kx, ky = math.cos(math.radians(lat0)) * 111320, 110650

    def xy(p):
        return (p[1] - lon0) * kx, (p[0] - lat0) * ky

    low = set(fleet["edges"])
    mids = {e: xy(graph.midpoint(e)) for e in range(len(graph.edges)) if e not in low}
    out: list[Look] = []
    best: dict[int, tuple[float, float, int]] = {}  # đoạn -> (lệch luống bao nhiêu mét, phút, UAV)
    longest = 0.0
    for u, plan in enumerate(fleet["fleets"][k - 1]["uavs"]):
        air, pos = 0.0, (0.0, 0.0)

        def clock(minutes: float) -> float:
            """Thời gian đồng hồ, tính cả các lần về thay pin."""
            return minutes + math.floor(minutes / spec.battery_min) * spec.swap_min

        for a, b in plan["sweep"]:
            a, b = xy(a), xy(b)
            air += math.dist(pos, a) / spec.transit_mps / 60
            ln = math.dist(a, b) or 1.0
            ux, uy = (b[0] - a[0]) / ln, (b[1] - a[1]) / ln
            for e, m in mids.items():
                s = min(max((m[0] - a[0]) * ux + (m[1] - a[1]) * uy, 0.0), ln)
                off = math.dist(m, (a[0] + ux * s, a[1] + uy * s))
                cand = off, clock(air + s / spec.sweep_mps / 60), u
                if e not in best or cand < best[e]:
                    best[e] = cand
            air += ln / spec.sweep_mps / 60
            pos = b
        for code in plan["alleys"]:
            edge = graph.edges[abs(code) - 1]
            ends = [xy(edge.geometry[0]), xy(edge.geometry[-1])][::1 if code > 0 else -1]
            air += math.dist(pos, ends[0]) / spec.transit_mps / 60 + edge.length_m / spec.alley_mps / 60
            pos = ends[1]
            out.append(Look(clock(air), abs(code) - 1, u))
        longest = max(longest, clock(air + math.dist(pos, (0.0, 0.0)) / spec.transit_mps / 60))
    out += [Look(t, e, u) for e, (_, t, u) in best.items()]
    return sorted(out, key=lambda x: (x.t, x.edge)), longest
