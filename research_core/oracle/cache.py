"""Cache ma trận chi phí theo khóa (i, j, phương tiện); chỉ tính lại cặp bẩn khi bản đồ đổi."""
from __future__ import annotations

import time

import numpy as np

from research_core.domain.models import VEHICLES, Hazard, Scenario, VehicleType
from research_core.objectives.instance import Moves, TaskInstance
from research_core.roadgraph.motion import board
from research_core.roadgraph.passability import INF, PassabilityLayer

from .boats import UNLOAD_MIN, BoatNetwork, Leg
from .routers import ROUTERS


class CostMatrixCache:
    """Đỉnh của G_task: 0..K-1 là điểm xuất phát của các đội, K..K+n-1 là điểm nạn nhân, sau đó là các trạm.

    Xuồng có mạng đi lại riêng (xem `boats`): "trạm" của nó là các điểm tập kết ở mép nước, đánh số tiếp sau các trạm.
    Cho sẵn `landings` thì dùng đúng các điểm đó; không thì chọn theo nơi người đang chờ và giữ lại khi còn dùng được.
    """

    def __init__(self, layer: PassabilityLayer, scenario: Scenario, router: str = "dijkstra", risk_mode: str = "sum",
                 landings: tuple[int, ...] | None = None):
        self.layer, self.scenario, self.risk_mode, self.router_name = layer, scenario, risk_mode, router
        self.K, self.n = len(scenario.teams), len(scenario.sites)
        self.terminals = [t.depot_node for t in scenario.teams] + [s.node for s in scenario.sites]
        self.terminals += scenario.stations
        # Điểm không còn ai thì khỏi tìm đường, trừ bến đang dùng vì xe đường bộ sẽ tới đó đón tiếp.
        self.empty = {self.K + s for s, x in enumerate(scenario.sites)
                      if not x.people and not (x.source == "handover" and x.node in (landings or ()))}
        self.sources: dict[VehicleType, list[int]] = {}
        self.boats: dict[VehicleType, BoatNetwork | None] = {}
        for k, t in enumerate(scenario.teams):
            if VEHICLES[t.vehicle].floats:
                self.boats[t.vehicle] = None
            else:
                self.sources.setdefault(t.vehicle, []).append(k)
        for v in self.sources:
            self.sources[v] += [i for i in range(self.K, len(self.terminals)) if i not in self.empty]
        self.routers = {v: ROUTERS[router](layer.graph, layer.cost[v]) for v in self.sources}
        size = len(self.terminals)
        self.path: dict[tuple[VehicleType, int, int], list[int] | None] = {}
        self.by_edge: dict[tuple[VehicleType, int], set[tuple[int, int]]] = {}
        self.metric = {v: [[[INF] * size for _ in range(size)] for _ in range(3)] for v in self.sources}
        self.stats = {"queries": 0, "ms": 0.0, "dirty_pairs": 0, "total_pairs": 0}
        self.turns: dict[tuple[VehicleType, int, int], float] = {}
        self.fixed, self.landings = landings, landings or ()
        self.boat_leg: dict[tuple[VehicleType, int, int], Leg | None] = {}
        self._compute({v: {i: self._targets(i) for i in src} for v, src in self.sources.items()})
        self._float()

    def _targets(self, i: int) -> set[int]:
        """Từ nơi xuất phát và từ điểm nạn nhân thì tới các điểm khác; từ trạm thì tới mọi đỉnh.

        Đường hai chiều có cùng chi phí nên chặng về trạm chính là đường từ trạm đi ngược lại.
        """
        end = self.K + self.n
        return {j for j in range(0 if i >= end else self.K, end) if j != i and j not in self.empty}

    def leg(self, v: VehicleType, i: int, j: int) -> tuple[list[int], float, float, float]:
        """(đường, phút, rủi ro, nhiên liệu) giữa hai đỉnh bất kỳ; chặng về trạm là chặng từ trạm đi ngược lại."""
        if v in self.boats:
            x = self.boat_leg[v, i, j]
            return x.edges, x.minutes, x.risk, x.fuel
        if j >= self.K + self.n:
            path, *cost = self.leg(v, j, i)
            return (path[::-1], *cost)
        return (self.path[v, i, j], *(m[i][j] for m in self.metric[v]))

    def ends(self, v: VehicleType, i: int, j: int) -> tuple[int, int]:
        """(đoạn đầu, đoạn cuối) của chặng i -> j; -1 nếu không có, hoặc ở đầu đó xuồng nằm trên xe kéo."""
        if v in self.boats:
            x = self.boat_leg.get((v, i, j))
            if x is None:
                return -1, -1
            a, b = x.parts[0], x.parts[-1]
            return (-1 if a.towed or not a.edges else a.edges[0]), (-1 if b.towed or not b.edges else b.edges[-1])
        if j >= self.K + self.n:
            return self.ends(v, j, i)[::-1]
        path = self.path.get((v, i, j))
        return (path[0], path[-1]) if path else (-1, -1)

    def about(self, v: VehicleType, i: int, j: int) -> float:
        """Phút quay đầu ở đỉnh i để đi chặng i -> j, khi đội vừa tới i bằng chính đoạn đầu của chặng đó.

        Giữ nguyên kết quả của lần `instance()` gần nhất, vì lịch trình có thể được dựng sau khi bản đồ đã đổi tiếp.
        """
        if (v, i, j) not in self.turns:
            self.turns[v, i, j] = self._about(v, i, j)
        return self.turns[v, i, j]

    def _about(self, v: VehicleType, i: int, j: int) -> float:
        if self.ends(v, i, j)[0] < 0:
            return 0.0
        path = self.boat_leg[v, i, j].parts[0].edges if v in self.boats else self.leg(v, i, j)[0]
        return self.layer.motion.about(v, self.terminals[i], path, self.layer.cost[v], self.layer.time[v])

    def _moves(self, v: VehicleType, base: list[int], via) -> Moves:
        """Bảng quay đầu của một loại xe. Cộng luôn lần quay đầu ở trạm vào `via`, vì nó không tùy đội tới từ đâu."""
        N = self.K + self.n
        rows = range(N)
        ends = [[self.ends(v, i, j) if j >= self.K and i != j else (-1, -1) for j in rows] for i in rows]
        turn = [[self.about(v, i, j) if ends[i][j][0] >= 0 else 0.0 for j in rows] for i in rows]
        home = [self.ends(v, i, N + base[i]) for i in rows]
        back = [[-1] * N for _ in rows]
        for i in rows:
            b = N + base[i]
            for j in range(self.K, N):
                first, back[i][j] = self.ends(v, b, j)
                if back[i][j] < 0 and v not in self.boats:
                    back[i][j] = home[i][1]
                if first >= 0 and first == home[i][1]:
                    via[i][j] += self.about(v, b, j)
        return Moves([[a for a, _ in r] for r in ends], [[b for _, b in r] for r in ends], turn,
                     [a for a, _ in home], [self.about(v, i, N + base[i]) if home[i][0] >= 0 else 0.0 for i in rows],
                     back)

    @property
    def expanded(self) -> int:
        return sum(r.expanded for r in self.routers.values())

    def update(self, changes: dict[int, Hazard]) -> None:
        t0 = time.perf_counter()
        diffs = self.layer.apply(changes)
        work: dict = {}
        for v, diff in diffs.items():
            if v not in self.sources or not diff:
                continue
            self.routers[v].edges_changed(diff.keys())
            if any(new < old for old, new in diff.values()):
                # Có đường tốt lên: tuyến cũ nào cũng có thể không còn tối ưu.
                work[v] = {i: self._targets(i) for i in self.sources[v]}
                continue
            dirty: dict[int, set[int]] = {}
            for e in diff:
                for i, j in self.by_edge.get((v, e), ()):
                    dirty.setdefault(i, set()).add(j)
            work[v] = dirty
        self.stats["ms"] += (time.perf_counter() - t0) * 1000
        self._compute(work)
        if any(diffs.values()):
            self._float()

    # ------------------------------------------------------------ xuồng
    def _float(self) -> None:
        """Dựng lại toàn bộ đường đi của xuồng: nước đổi thì cả vùng nước lẫn chỗ tập kết đều có thể đổi."""
        sc, K, N = self.scenario, self.K, self.K + self.n
        if not self.boats:
            return
        t0 = time.perf_counter()
        need: dict[int, int] = {}
        for s in sc.sites:
            need[s.node] = need.get(s.node, 0) + s.people
        for t in sc.teams:  # người đang ở trên xuồng cũng cần một bến
            if t.vehicle in self.boats and t.load:
                need[t.depot_node] = need.get(t.depot_node, 0) + t.load
        crew = [t.vehicle for t in sc.teams]
        sites = {j: self.terminals[j] for j in range(K, N) if j not in self.empty and not self._on_shore(j)}
        shore = N + len(sc.stations)
        for v in self.boats:
            net = BoatNetwork(self.layer, v, sc.stations, need, crew, self.landings, self.fixed)
            net.risk_mode = self.risk_mode
            self.boats[v], self.landings = net, net.landings
            self.terminals[shore:] = net.landings
            self.boat_leg = {key: x for key, x in self.boat_leg.items() if key[0] != v}
            ends = {shore + i: h for i, h in enumerate(net.landings)}
            for i in range(len(self.terminals)):
                if K <= i < N and i not in sites or N <= i < shore or i < K and sc.teams[i].vehicle != v:
                    continue
                a = self.terminals[i]
                free = i >= shore or i < K and not sc.teams[i].load  # xuồng trống thì được lên xe kéo
                hit = net.travel(a, set(sites.values()), i >= shore or sc.teams[i].afloat) if free \
                    else net.sail(a, set(sites.values()))
                back = {} if free else net.sail(a, set(ends.values()))
                self.boat_leg |= {(v, i, j): hit[b] for j, b in sites.items() if j != i}
                self.boat_leg |= {(v, i, j): back[b] for j, b in ends.items() if b in back}
        self.stats["ms"] += (time.perf_counter() - t0) * 1000

    def _on_shore(self, j: int) -> bool:
        """Người xuồng đã đưa lên bờ, nơi xe đường bộ còn vào được: xuồng không đón lại."""
        if self.scenario.sites[j - self.K].source != "handover":
            return False
        first, last = self.K + self.n, self.K + self.n + len(self.scenario.stations)
        return any(m[0][i][j] < INF for m in self.metric.values() for i in range(first, last))

    def _boat_tables(self, v: VehicleType):
        """(đi thẳng, về điểm tập kết gần nhất, ghé điểm tập kết rồi đi tiếp, điểm nào gần nhất) của xuồng."""
        N, shore = self.K + self.n, self.K + self.n + len(self.scenario.stations)
        ends = range(shore, len(self.terminals))

        def cost(i: int, j: int) -> tuple[float, float, float]:
            x = self.boat_leg.get((v, i, j))
            return (x.minutes, x.risk, x.fuel) if x else (INF, INF, INF)

        direct = np.full((3, N, N), INF)
        home, via, near = np.full((3, N), INF), np.full((3, N, N), INF), [0] * N
        hop = {(h, j): cost(h, j) for h in ends for j in range(self.K, N)}
        for i in range(N):
            for j in range(self.K, N):
                direct[:, i, j] = cost(i, j)
            best = min(ends, key=lambda h: cost(i, h)[0], default=None)
            if best is None or cost(i, best)[0] == INF:
                continue
            near[i] = best - N
            t, r, f = cost(i, best)
            home[:, i] = t + UNLOAD_MIN, r, f
            for j in range(self.K, N):
                a, b, c = hop[best, j]
                via[:, i, j] = t + UNLOAD_MIN + a, max(r, b) if self.risk_mode == "max" else r + b, f + c
        return direct, home, via, near

    def _compute(self, work: dict[VehicleType, dict[int, set[int]]]) -> None:
        t0 = time.perf_counter()
        dirty = 0
        for v, per_source in work.items():
            for i in sorted(per_source):
                targets = per_source[i]
                if not targets:
                    continue
                self.stats["queries"] += 1
                dirty += len(targets)
                found = self.routers[v].paths(self.terminals[i], {self.terminals[j] for j in targets})
                for j in targets:
                    self._store(v, i, j, found[self.terminals[j]])
        self.stats["ms"] += (time.perf_counter() - t0) * 1000
        self.stats["dirty_pairs"] = dirty
        self.stats["total_pairs"] = sum(len(self._targets(i)) for s in self.sources.values() for i in s)

    def _store(self, v: VehicleType, i: int, j: int, path: list[int] | None) -> None:
        for e in self.path.get((v, i, j)) or ():
            self.by_edge[(v, e)].discard((i, j))
        self.path[(v, i, j)] = path
        m = self.metric[v]
        if path is None:
            m[0][i][j] = m[1][i][j] = m[2][i][j] = INF
            return
        m[0][i][j], m[1][i][j], m[2][i][j] = self.layer.path_metrics(v, path, self.risk_mode)
        for e in path:
            self.by_edge.setdefault((v, e), set()).add((i, j))

    def instance(self) -> TaskInstance:
        """Ảnh chụp bất biến của G_task tại thời điểm hiện tại."""
        sc, N = self.scenario, self.K + self.n
        base, home, via, self.turns = {}, {}, {}, {}
        for v, metric in self.metric.items():
            m = np.array(metric)  # [chỉ số, đỉnh đi, đỉnh đến]
            out = m[:, N:, :N]  # từ từng trạm
            near = out[0].argmin(axis=0)
            home[v.value] = tuple(x[near, np.arange(N)].tolist() for x in out)
            base[v.value] = near.tolist()
            go, ret = out[:, near, :], out[:, near, np.arange(N)][:, :, None]
            total = go + ret
            if self.risk_mode == "max":
                total[1] = np.maximum(go[1], ret[1])
            via[v.value] = tuple(x.tolist() for x in total)
        table = {v.value: tuple([r[:N] for r in x[:N]] for x in m) for v, m in self.metric.items()}
        for v in self.boats:
            direct, h, over, near = self._boat_tables(v)
            table[v.value] = direct.tolist()
            home[v.value], via[v.value], base[v.value] = tuple(h.tolist()), tuple(over.tolist()), near
        moves = {v.value: self._moves(v, base[v.value], via[v.value][0]) for v in (*self.metric, *self.boats)}
        return TaskInstance(
            vehicles=tuple(t.vehicle.value for t in sc.teams),
            time={v: m[0] for v, m in table.items()},
            risk={v: m[1] for v, m in table.items()},
            fuel={v: m[2] for v, m in table.items()},
            service=[s.service_min for s in sc.sites],
            time_budget=[t.time_budget_min for t in sc.teams],
            fuel_budget=[t.fuel_budget for t in sc.teams],
            risk_mode=self.risk_mode,
            people=tuple(s.people for s in sc.sites),
            seats=tuple(VEHICLES[t.vehicle].seats for t in sc.teams),
            load=tuple(t.load for t in sc.teams),
            base=base, home=home, via=via,
            moves=moves, board=(board(1) - (each := board(2) - board(1)), each),
            docked=frozenset(v.value for v in self.boats),
        )
