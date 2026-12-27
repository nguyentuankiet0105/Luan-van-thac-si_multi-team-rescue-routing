"""Dựng RoadGraph từ các đoạn đường thô: rút gọn nút bậc 2, lấy thành phần liên thông lớn nhất."""
from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass

from .graph import CLASS_DEFAULTS, DEFAULT_CLASS, RoadEdge, RoadGraph, haversine_m


@dataclass
class RawSegment:
    a: str
    b: str
    points: list[tuple[float, float]]  # (lat, lon) từ a tới b
    road_class: str
    bridge: bool = False
    name: str = ""


def _largest_component(segs: list[RawSegment]) -> list[RawSegment]:
    parent: dict[str, str] = {}

    def find(x: str) -> str:
        parent.setdefault(x, x)
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for s in segs:
        parent[find(s.a)] = find(s.b)
    count: dict[str, int] = {}
    for x in list(parent):
        r = find(x)
        count[r] = count.get(r, 0) + 1
    if not count:
        raise ValueError("Không có đoạn đường nào trong vùng đã chọn")
    best = max(sorted(count), key=lambda r: count[r])
    return [s for s in segs if find(s.a) == best]


def _contract(segs: list[RawSegment]) -> list[RawSegment]:
    """Gộp hai đoạn cùng loại gặp nhau ở nút bậc 2, để nút còn lại là giao lộ thật."""
    live = dict(enumerate(segs))
    inc: dict[str, list[int]] = {}
    for i, s in live.items():
        inc.setdefault(s.a, []).append(i)
        inc.setdefault(s.b, []).append(i)
    for node in sorted(inc):
        ids = inc[node]
        if len(ids) != 2 or ids[0] == ids[1]:
            continue
        s, t = live[ids[0]], live[ids[1]]
        if (s.road_class, s.bridge) != (t.road_class, t.bridge):
            continue
        p1 = s.points if s.b == node else s.points[::-1]
        a = s.a if s.b == node else s.b
        p2 = t.points if t.a == node else t.points[::-1]
        b = t.b if t.a == node else t.a
        if a == b:
            continue
        merged = RawSegment(a, b, p1 + p2[1:], s.road_class, s.bridge, s.name or t.name)
        live[ids[0]] = merged
        del live[ids[1]]
        inc[b] = [ids[0] if i == ids[1] else i for i in inc[b]]
        inc[node] = []
    return list(live.values())


def _prune_stubs(segs: list[RawSegment], min_len: float) -> list[RawSegment]:
    """Bỏ các ngõ cụt ngắn: chúng không ảnh hưởng tới định tuyến giữa các điểm."""
    deg: dict[str, int] = {}
    for s in segs:
        deg[s.a] = deg.get(s.a, 0) + 1
        deg[s.b] = deg.get(s.b, 0) + 1
    return [s for s in segs if min(deg[s.a], deg[s.b]) > 1 or _length(s.points) >= min_len]


def _length(pts: list[tuple[float, float]]) -> float:
    return sum(haversine_m(p, q) for p, q in zip(pts, pts[1:]))


def build_graph(graph_id: str, segs: list[RawSegment], elevation: Callable[[float, float], float],
                meta: dict, prune_m: float = 0.0) -> RoadGraph:
    segs = _largest_component([s for s in segs if s.a != s.b])
    for _ in range(4):
        n = len(segs)
        if prune_m:
            segs = _prune_stubs(segs, prune_m)
        segs = _contract(segs)
        if len(segs) == n:
            break
    index: dict[str, int] = {}
    nodes: list[tuple[float, float, float]] = []

    def node(key: str, p: tuple[float, float]) -> int:
        if key not in index:
            index[key] = len(nodes)
            nodes.append((p[0], p[1], elevation(*p)))
        return index[key]

    best: dict[tuple[int, int], RoadEdge] = {}
    for s in segs:
        u, v = node(s.a, s.points[0]), node(s.b, s.points[-1])
        length = max(_length(s.points), 1.0)
        elev = [elevation(*p) for p in s.points]
        width, speed = CLASS_DEFAULTS.get(s.road_class, DEFAULT_CLASS)
        # Cầu nằm cao hơn mặt nước nên không suy ra độ dốc từ DEM bên dưới.
        slope = 0.0 if s.bridge else min((max(elev) - min(elev)) / max(length, 60.0), 0.4)
        e = RoadEdge(u, v, length, s.road_class, width, speed, min(elev), slope, s.bridge, s.name,
                     tuple(s.points))
        key = (min(u, v), max(u, v))
        if key not in best or e.length_m / e.speed_kmh < best[key].length_m / best[key].speed_kmh:
            best[key] = e
    return RoadGraph(graph_id, nodes, [best[k] for k in sorted(best)], meta)
