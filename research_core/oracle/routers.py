"""Oracle đường đi ngắn nhất trên G_road: Dijkstra và D* Lite (cập nhật gia tăng).

Một lần tìm kiếm phục vụ mọi đích, nên heuristic bằng 0 và D* Lite quy về LPA*.
Cả hai lớp có cùng giao diện: `paths(source, targets)` trả về {đích: danh sách cạnh hoặc None}.
"""
from __future__ import annotations

import heapq
import math

from research_core.roadgraph.graph import RoadGraph

INF = math.inf


class DijkstraRouter:
    name = "dijkstra"

    def __init__(self, graph: RoadGraph, cost: list[float]):
        self.graph, self.cost = graph, cost
        self.expanded = 0

    def edges_changed(self, edges) -> None:
        """Không giữ trạng thái nên không phải làm gì."""

    def paths(self, source: int, targets: set[int]) -> dict[int, list[int] | None]:
        adj, cost = self.graph.adj, self.cost
        dist = {source: 0.0}
        prev: dict[int, tuple[int, int]] = {}
        done: set[int] = set()
        left = set(targets)
        heap = [(0.0, source)]
        while heap and left:
            d, u = heapq.heappop(heap)
            if u in done:
                continue
            done.add(u)
            left.discard(u)
            for v, e in adj[u]:
                nd = d + cost[e]
                if nd < dist.get(v, INF):
                    dist[v] = nd
                    prev[v] = (u, e)
                    heapq.heappush(heap, (nd, v))
        self.expanded += len(done)
        out: dict[int, list[int] | None] = {}
        for t in targets:
            if t not in done:
                out[t] = None
                continue
            path, x = [], t
            while x != source:
                x, e = prev[x]
                path.append(e)
            out[t] = path[::-1]
        return out


class _LPAStar:
    """Trạng thái tìm kiếm gia tăng cho một nguồn."""

    def __init__(self, graph: RoadGraph, cost: list[float], source: int):
        self.adj, self.edges, self.cost, self.source = graph.adj, graph.edges, cost, source
        n = len(graph.nodes)
        self.g = [INF] * n
        self.rhs = [INF] * n
        self.rhs[source] = 0.0
        self.key = {source: 0.0}  # khóa hiện hành của nút trong hàng đợi (xóa lười)
        self.heap = [(0.0, source)]
        self.pending: set[int] = set()

    def _touch(self, u: int) -> None:
        g, r = self.g[u], self.rhs[u]
        if g != r:
            k = min(g, r)
            if self.key.get(u) != k:
                self.key[u] = k
                heapq.heappush(self.heap, (k, u))
        else:
            self.key.pop(u, None)

    def _recompute(self, u: int) -> None:
        if u != self.source:
            g, c = self.g, self.cost
            self.rhs[u] = min([g[v] + c[e] for v, e in self.adj[u]], default=INF)
        self._touch(u)

    def solve(self, targets: set[int]) -> int:
        g, rhs, cost, adj, heap, key = self.g, self.rhs, self.cost, self.adj, self.heap, self.key
        nodes = set()
        for e in self.pending:
            nodes.update((self.edges[e].u, self.edges[e].v))
        self.pending.clear()
        for u in sorted(nodes):
            self._recompute(u)
        expanded = 0
        while heap:
            k, u = heap[0]
            if key.get(u) != k:
                heapq.heappop(heap)
                continue
            # Dừng khi mọi đích đã nhất quán và không còn khóa nào nhỏ hơn.
            if all(g[t] == rhs[t] and g[t] <= k for t in targets):
                break
            heapq.heappop(heap)
            del key[u]
            expanded += 1
            if g[u] > rhs[u]:
                gu = g[u] = rhs[u]
                for v, e in adj[u]:
                    nd = gu + cost[e]
                    if nd < rhs[v]:
                        rhs[v] = nd
                        self._touch(v)
            else:
                old = g[u]
                g[u] = INF
                self._touch(u)
                for v, e in adj[u]:
                    if v != self.source and rhs[v] == old + cost[e]:
                        self._recompute(v)
        return expanded

    def path(self, t: int) -> list[int] | None:
        if self.g[t] == INF:
            return None
        out, x, g, cost = [], t, self.g, self.cost
        while x != self.source:
            _, x, e = min((g[v] + cost[e], v, e) for v, e in self.adj[x])
            out.append(e)
        return out[::-1]


class DStarLiteRouter:
    name = "dstar_lite"

    def __init__(self, graph: RoadGraph, cost: list[float]):
        self.graph, self.cost = graph, cost
        self.expanded = 0
        self.searches: dict[int, _LPAStar] = {}

    def edges_changed(self, edges) -> None:
        for s in self.searches.values():
            s.pending.update(edges)

    def paths(self, source: int, targets: set[int]) -> dict[int, list[int] | None]:
        s = self.searches.get(source)
        if s is None:
            s = self.searches[source] = _LPAStar(self.graph, self.cost, source)
        self.expanded += s.solve(targets)
        return {t: s.path(t) for t in targets}


ROUTERS = {"dijkstra": DijkstraRouter, "dstar_lite": DStarLiteRouter}
