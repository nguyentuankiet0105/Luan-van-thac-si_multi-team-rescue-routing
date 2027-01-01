"""Xuồng chỉ đi trên nước. Lên cạn thì nằm trên xe kéo, và chỉ đổi giữa hai cách ở điểm tập kết bên mép nước."""
from __future__ import annotations

from dataclasses import dataclass
from functools import cached_property
from types import SimpleNamespace

from research_core.domain.models import NO_HAZARD, TOW, VEHICLES, VehicleType
from research_core.roadgraph.passability import INF, PassabilityLayer

from .routers import DijkstraRouter

# Các số dưới đây là GIẢ ĐỊNH mô phỏng.
LAUNCH_MIN = 3.0  # hạ xuồng xuống nước, hoặc đưa xuồng lên xe kéo
UNLOAD_MIN = 3.0  # đưa người từ xuồng lên bờ
DRY_M = 0.1  # bờ phải khô tới mức này thì mới cho người đứng chờ
PER_POOL = 2  # số điểm tập kết tối đa cho mỗi vùng nước liền nhau
WORTH = 0.75  # chỉ mở thêm điểm khi tổng thời gian đi xuồng còn dưới chừng này


@dataclass(frozen=True)
class Part:
    """Một đoạn liền mạch của chặng đi: trên nước hoặc trên xe kéo."""

    towed: bool
    edges: tuple[int, ...]
    minutes: float
    risk: float
    fuel: float


@dataclass(frozen=True)
class Leg:
    parts: tuple[Part, ...]
    minutes: float  # gồm cả thời gian hạ hoặc kéo xuồng giữa các đoạn
    risk: float
    fuel: float

    @property
    def edges(self) -> list[int]:
        return [e for p in self.parts for e in p.edges]


def hot_nodes(layer: PassabilityLayer) -> set[int]:
    """Các nút sát đám cháy, dây điện đứt hoặc công trình sập: không cho người đứng chờ hay đi qua."""
    return {n for e, h in layer.hazard.items() if h.fire or h.electric or h.collapse
            for n in (layer.graph.edges[e].u, layer.graph.edges[e].v)}


def reach(layer: PassabilityLayer, v: VehicleType, sources) -> dict[int, float]:
    """Các nút loại xe `v` tới được từ một trong các nguồn, kèm số phút ngắn nhất."""
    out: dict[int, float] = {}
    router = DijkstraRouter(layer.graph, layer.cost[v])
    every = set(range(len(layer.graph.nodes)))
    for s in sources:
        for n, path in router.paths(s, every).items():
            if path is not None:
                out[n] = min(out.get(n, INF), sum(layer.time[v][e] for e in path))
    return out


def carriers(vehicles) -> list[VehicleType]:
    """Xe đường bộ chở người từ điểm tập kết về trạm: bỏ xe máy khi đội hình có xe chở được nhiều người hơn."""
    land = sorted({v for v in vehicles if not VEHICLES[v].floats}, key=lambda v: -VEHICLES[v].seats)
    return [v for v in land if VEHICLES[v].seats > 1] or land


class BoatNetwork:
    """Mạng đi lại của xuồng tại một mốc. `need` là {nút: số người} đang chờ, để đặt điểm tập kết gần họ.

    Cho sẵn `landings` thì dùng đúng các điểm đó, không chọn lại.
    """

    def __init__(self, layer: PassabilityLayer, boat: VehicleType, stations, need: dict[int, int], vehicles,
                 keep: tuple[int, ...] = (), landings: tuple[int, ...] | None = None):
        self.layer, self.boat, self.stations, self.risk_mode = layer, boat, tuple(stations), "sum"
        self.water = DijkstraRouter(layer.graph, layer.cost[boat])
        self.pool = self._pools()
        self.landings = self._landings(need, carriers(vehicles), keep) if landings is None else tuple(landings)

    def afloat(self, node: int) -> bool:
        return node in self.pool

    def _pools(self) -> dict[int, int]:
        """Nút -> số hiệu vùng nước liền nhau mà xuồng đi lại được."""
        adj, cost, out = self.layer.graph.adj, self.layer.cost[self.boat], {}
        for e, c in enumerate(cost):
            u = self.layer.graph.edges[e].u
            if c == INF or u in out:
                continue
            todo, out[u] = [u], e
            while todo:
                for n, x in adj[todo.pop()]:
                    if cost[x] < INF and n not in out:
                        out[n] = e
                        todo.append(n)
        return out

    @cached_property
    def ramps(self) -> tuple[int, ...]:
        """Các chỗ ở mép nước mà xe kéo hạ được xuồng trống: có đường khô, không sát đám cháy hay dây điện."""
        layer, hot = self.layer, hot_nodes(self.layer)
        return tuple(n for n in sorted(self.pool) if n not in hot and any(
            layer.cost[TOW][e] < INF and layer.hazard.get(e, NO_HAZARD).flood_m <= DRY_M
            for _, e in layer.graph.adj[n]))

    def _landings(self, need, land, keep) -> tuple[int, ...]:
        layer = self.layer
        people = {n: p for n, p in need.items() if n in self.pool and p}
        if not people:
            return ()
        pools = {self.pool[n] for n in people}
        road = reach(layer, TOW, self.stations)
        for v in land[:1]:  # xe chở nhiều nhất phải vào được; xe khác vào được hay không là lợi thêm
            far = reach(layer, v, self.stations)
            best = {n: t for n, t in road.items() if n in far}
            if any(self.pool.get(n) in pools for n in best):
                road = best
        shore: dict[int, list[int]] = {}
        for n in self.ramps:
            if n in road and self.pool[n] in pools:
                shore.setdefault(self.pool[n], []).append(n)
        out: list[int] = []
        for pool, nodes in sorted(shore.items()):
            trips = []
            for n, p in people.items():
                if self.pool[n] == pool:
                    ways = self.water.paths(n, set(nodes))
                    trips.append((p, {m: sum(layer.time[self.boat][e] for e in w) for m, w in ways.items()}))

            def total(chosen, trips=trips):
                return sum(p * min(t[m] for m in chosen) for p, t in trips)

            chosen = [n for n in keep if n in nodes][:PER_POOL]
            while len(chosen) < PER_POOL:
                best = min((n for n in nodes if n not in chosen), default=None,
                           key=lambda n: (total([*chosen, n]) + 0.5 * road[n], n))
                if best is None or chosen and total([*chosen, best]) >= WORTH * total(chosen):
                    break
                chosen.append(best)
            out += chosen
        return tuple(out)

    # ------------------------------------------------------------ đường đi
    @cached_property
    def _mixed(self) -> tuple[DijkstraRouter, int]:
        """Đồ thị hai tầng: tầng nước, tầng xe kéo, nối với nhau ở mọi chỗ mép nước hạ được xuồng."""
        g, n, m = self.layer.graph, len(self.layer.graph.nodes), len(self.layer.graph.edges)
        adj = [list(x) for x in g.adj] + [[(v + n, e + m) for v, e in x] for x in g.adj]
        ramps = tuple(dict.fromkeys([*self.landings, *self.ramps]))
        for i, h in enumerate(ramps):
            adj[h].append((h + n, 2 * m + i))
            adj[h + n].append((h, 2 * m + i))
        cost = [*self.layer.cost[self.boat], *self.layer.cost[TOW], *[LAUNCH_MIN] * len(ramps)]
        return DijkstraRouter(SimpleNamespace(adj=adj), cost), n

    def _leg(self, path: list[int], towed: bool = False) -> Leg:
        m = len(self.layer.graph.edges)
        groups: list[tuple[bool, list[int]]] = [(towed, [])]
        for x in path:
            if x >= 2 * m:
                groups.append((not groups[-1][0], []))
            else:
                groups[-1][1].append(x % m)
        parts = []
        for towed, edges in groups:
            v = TOW if towed else self.boat
            t, r, f = self.layer.path_metrics(v, edges, self.risk_mode)
            parts.append(Part(towed, tuple(edges), t, r, 0.0 if towed else f))  # xe kéo dùng nhiên liệu của nó
        risks = [p.risk for p in parts]
        return Leg(tuple(parts), sum(p.minutes for p in parts) + LAUNCH_MIN * (len(parts) - 1),
                   max(risks) if self.risk_mode == "max" else sum(risks), sum(p.fuel for p in parts))

    def sail(self, a: int, targets: set[int]) -> dict[int, Leg | None]:
        """Chỉ đi trên nước, dùng khi trên xuồng có người."""
        found = self.water.paths(a, targets)
        return {b: None if p is None else self._leg(p) for b, p in found.items()}

    def travel(self, a: int, targets: set[int], afloat: bool) -> dict[int, Leg | None]:
        """Xuồng trống: đi trên nước, hoặc lên xe kéo để sang vùng nước khác. Đích luôn ở dưới nước."""
        router, n = self._mixed
        afloat = afloat and a in self.pool  # nước rút thì xuồng mắc cạn, phải chờ xe kéo
        found = router.paths(a if afloat else a + n, {b for b in targets if b in self.pool})
        return {b: None if found.get(b) is None else self._leg(found[b], not afloat) for b in targets}
