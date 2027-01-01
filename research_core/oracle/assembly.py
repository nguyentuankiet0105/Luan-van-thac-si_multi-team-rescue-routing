"""Điểm tập kết và lối đi bộ an toàn cho từng nhóm người đang chờ.

Mỗi nhóm chỉ nhận MỘT điểm tập kết. Lối đi bộ chỉ gồm các đoạn không có nguy cơ nào được ghi nhận và không đi qua nút
sát đám cháy, dây điện đứt hay công trình sập. Không có lối như vậy thì nhóm ở yên tại chỗ, xe hoặc xuồng tới đón.
"""
from __future__ import annotations

import heapq
from dataclasses import dataclass

from research_core.domain.models import VehicleType
from research_core.roadgraph.graph import RoadGraph
from research_core.roadgraph.passability import INF, PassabilityLayer

from .boats import hot_nodes, reach

# GIẢ ĐỊNH mô phỏng: nhóm có người già, trẻ em nên đi chậm, và không bắt đi xa.
WALK_M_PER_MIN = 60.0
MAX_WALK_M = 400.0


@dataclass(frozen=True)
class Guide:
    """Chỉ dẫn cho một nhóm, tính từ lúc ban hành. `path` là các mã cạnh ±(id+1); `at` là phần đoạn đầu đã đi rồi."""

    node: int  # nơi nhóm sẽ chờ
    hub: bool  # False: không có lối an toàn, ở yên tại chỗ
    path: tuple[int, ...] = ()
    at: float = 0.0
    minutes: float = 0.0
    why: str = ""  # cut: mọi lối ra đều có nguy cơ | far: có lối nhưng điểm tập kết quá xa


def _ends(graph: RoadGraph, code: int) -> tuple[int, int]:
    e = graph.edges[abs(code) - 1]
    return (e.u, e.v) if code > 0 else (e.v, e.u)


class Walkers:
    """Theo dõi các nhóm đi bộ qua từng mốc. Đã chỉ định rồi thì giữ nguyên, trừ khi lối đi hay điểm đó hết an toàn."""

    def __init__(self, graph: RoadGraph, nodes: list[int]):
        self.graph = graph
        self.since = 0.0
        self.guides = [Guide(n, False) for n in nodes]

    def _minutes(self, code: int) -> float:
        return self.graph.edges[abs(code) - 1].length_m / WALK_M_PER_MIN

    def where(self, s: int, t: float) -> tuple[int, int | None, float]:
        """Nhóm s ở phút t: (nút đang đứng hoặc sắp tới, mã đoạn đang đi, đã đi tới tỉ lệ nào của đoạn đó)."""
        g, clock = self.guides[s], self.since
        for i, code in enumerate(g.path):
            full = self._minutes(code)
            skip = g.at if i == 0 else 0.0
            if t < clock + full * (1 - skip) - 1e-9:
                if t <= clock and not skip:
                    return _ends(self.graph, code)[0], None, 0.0
                return _ends(self.graph, code)[1], code, skip + (t - clock) / full
            clock += full * (1 - skip)
        return g.node, None, 0.0

    def refresh(self, layer: PassabilityLayer, t: float, left, land: list[VehicleType], stations, landings=()) -> None:
        """Ban hành lại chỉ dẫn ở phút t theo tình trạng đường hiện tại. `left[s]` là số người còn ở điểm s."""
        graph, hot = self.graph, hot_nodes(layer)
        safe = [e not in layer.hazard and (x.u not in hot and x.v not in hot) for e, x in enumerate(graph.edges)]
        road = reach(layer, land[0], stations) if land else {}
        dry = {n for n in road if n not in hot and all(e not in layer.hazard for _, e in graph.adj[n])}
        hubs = (dry | {n for n in landings if n in road}) - set(stations)
        old, start = self.guides, []
        for s, _ in enumerate(old):
            node, code, at = self.where(s, t)
            if code is not None and not safe[abs(code) - 1]:  # đoạn đang đi vừa hết an toàn: quay lại chỗ cũ
                code, at, node = -code, 1 - at, _ends(graph, code)[0]
            start.append((node, code, at))
        self.since = t
        self.guides = list(old)
        ways: dict[int, dict[int, tuple[float, int | None]]] = {}
        todo = []
        for s, (node, code, at) in enumerate(start):
            if s >= len(left) or not left[s]:
                self.guides[s] = Guide(node, old[s].hub)
                continue
            lead = (1 - at) * graph.edges[abs(code) - 1].length_m if code else 0.0
            ways[s] = self._around(node, safe, MAX_WALK_M - lead)
            if old[s].hub and old[s].node in hubs and old[s].node in ways[s]:
                self._send(s, start[s], ways[s], old[s].node)
            else:
                todo.append(s)
        chosen = {g.node for s, g in enumerate(self.guides) if s in ways and s not in todo}
        # Ít điểm tập kết thôi: mỗi lần mở điểm gom được nhiều người nhất, bằng nhau thì lấy điểm phải đi ít nhất.
        while todo:
            best = None
            for n in hubs:
                near = [s for s in todo if n in ways[s]]
                if near:
                    walk = sum(left[s] * ways[s][n][0] for s in near)
                    rank = (-sum(left[s] for s in near) if n not in chosen else -INF, walk, n)
                    best = min(best, (rank, n, near)) if best else (rank, n, near)
            if best is None:
                break
            chosen.add(best[1])
            todo = [s for s in todo if s not in best[2]]
            for s in best[2]:
                self._send(s, start[s], ways[s], best[1])
        for s in [s for s in ways if s not in todo]:  # đã mở hết các điểm thì nhóm nào về điểm gần nhóm đó nhất
            if not (old[s].hub and old[s].node == self.guides[s].node):
                self._send(s, start[s], ways[s], min((n for n in chosen if n in ways[s] and n in hubs),
                                                     key=lambda n: (ways[s][n][0], n)))
        for s in todo:
            node, code, at = start[s]
            lead = (1 - at) * self._minutes(code) if code else 0.0
            why = "far" if any(safe[e] for _, e in graph.adj[node]) else "cut"
            self.guides[s] = Guide(node, False, (code,) if code else (), at if code else 0.0, lead, why)

    def _around(self, node: int, safe: list[bool], limit: float) -> dict[int, tuple[float, int | None]]:
        """Các nút đi bộ an toàn tới được trong `limit` mét: {nút: (mét, mã đoạn cuối)}."""
        out, heap = {}, [(0.0, node, None)]
        while heap:
            d, u, code = heapq.heappop(heap)
            if u in out:
                continue
            out[u] = (d, code)
            for v, e in self.graph.adj[u]:
                x = self.graph.edges[e]
                if safe[e] and v not in out and d + x.length_m <= limit:
                    heapq.heappush(heap, (d + x.length_m, v, e + 1 if x.u == u else -(e + 1)))
        return out

    def _send(self, s: int, start, way, hub: int) -> None:
        node, code, at = start
        path, n = [], hub
        while way[n][1] is not None:
            path.append(way[n][1])
            n = _ends(self.graph, way[n][1])[0]
        path = ([code] if code else []) + path[::-1]
        at = at if code else 0.0
        minutes = sum(map(self._minutes, path)) - (at * self._minutes(code) if code else 0.0)
        self.guides[s] = Guide(hub, True, tuple(path), at, minutes)
