"""G_task: bài toán phân công và sắp thứ tự trên các điểm, dùng chung cho mọi thuật toán."""
from __future__ import annotations

import math
from dataclasses import dataclass, field
from functools import cached_property

from research_core.domain.models import Plan

INF = math.inf
Routes = tuple[tuple[int, ...], ...]
State = tuple[int, int]  # (số người trên xe, đoạn đường vừa đi tới; -1 là xe quay hướng nào cũng được)


@dataclass(frozen=True)
class Moves:
    """Phần quay đầu của một loại xe. Rời đỉnh bằng chính đoạn vừa đi tới thì mất thêm `turn` phút.

    Hàng và cột là đỉnh của G_task; `out` là đoạn đầu của chặng về trạm gần nhất, `back[i][j]` là đoạn cuối khi ghé
    trạm gần i rồi mới tới j.
    """

    first: list[list[int]]
    last: list[list[int]]
    turn: list[list[float]]
    out: list[int]
    out_turn: list[float]
    back: list[list[int]]


@dataclass(frozen=True)
class TaskInstance:
    """Đỉnh 0..K-1 là nơi các đội đang đứng, K..K+n-1 là các điểm nạn nhân.

    Mỗi đội đi theo thứ tự các điểm được giao và tuân theo một quy tắc cố định về chỗ trên xe:
    không đủ chỗ cho cả nhóm ở điểm kế tiếp thì về trạm trả người trước; nhóm đông hơn sức chứa thì chạy
    thêm chuyến đi về giữa điểm đó và trạm; xong điểm cuối thì về trạm. Vì vậy nghiệm vẫn chỉ là thứ tự
    các điểm, còn các chuyến về được suy ra. Với xuồng, "trạm" là điểm tập kết ở mép nước: xuồng trả người ở đó, còn
    chặng ghé trạm (`via`) có thể gồm đoạn nằm trên xe kéo. Đang chở người mà không có đường nước thẳng tới điểm kế
    tiếp thì xuồng cũng phải trả người trước. Bỏ trống `people` là bài toán không giới hạn chỗ, không về trạm.
    """

    vehicles: tuple[str, ...]
    time: dict[str, list[list[float]]]
    risk: dict[str, list[list[float]]]
    fuel: dict[str, list[list[float]]]
    service: list[float]
    time_budget: list[float]
    fuel_budget: list[float]
    risk_mode: str = "sum"
    people: tuple[int, ...] = ()  # số người còn ở mỗi điểm
    seats: tuple[int, ...] = ()  # sức chứa của từng đội
    load: tuple[int, ...] = ()  # số người đang có trên xe của từng đội
    # Từ trạm gần nhất (theo thời gian) tới từng đỉnh: base[v][i] là số thứ tự trạm,
    # home[v] = (phút, rủi ro, nhiên liệu) theo đỉnh, via[v] = ma trận (i, j) khi ghé trạm gần i rồi mới tới j.
    base: dict[str, list[int]] = field(default_factory=dict)
    home: dict[str, tuple[list[float], ...]] = field(default_factory=dict)
    via: dict[str, tuple[list[list[float]], ...]] = field(default_factory=dict)
    # Chế độ ưu tiên người nguy cấp (mặc định tắt). Có `weight` thì trục thứ ba không đếm điểm bỏ lại nữa mà là
    # tổn thất: 2 x trọng số nếu bỏ lại, 1 x trọng số nếu đón trễ hạn, 0 nếu kịp. Trọng số nguyên nên trục vẫn nguyên.
    weight: tuple[int, ...] = ()
    deadline: tuple[float, ...] = ()  # phút, tính từ lúc lập kế hoạch
    ready: tuple[float, ...] = ()  # đội còn bận bao nhiêu phút trước khi đi được
    there: tuple[float, ...] = ()  # phút người ở mỗi điểm đi bộ tới nơi chờ xe; trống là đã có mặt sẵn
    moves: dict[str, Moves] = field(default_factory=dict)  # trống là bỏ qua việc quay đầu
    board: tuple[float, float] = (0.0, 0.0)  # phút lên xuống xe: phần cố định mỗi lần dừng, phần cho mỗi người
    docked: frozenset[str] = frozenset()  # loại xe mà giờ trả người đã nằm sẵn trong `home` và `via`
    came: tuple[int, ...] = ()  # đoạn đường mà từng đội vừa đi tới chỗ đang đứng

    @property
    def K(self) -> int:
        return len(self.vehicles)

    @property
    def n(self) -> int:
        return len(self.service)

    @property
    def total(self) -> int:
        """Giá trị xấu nhất của trục thứ ba: không phục vụ điểm nào."""
        return max(2 * sum(self.weight), 1) if self.weight else self.n

    def gain(self, k: int, route) -> int:
        """Đội k đi `route` thì trục thứ ba giảm bao nhiêu."""
        if not self.weight:
            return len(route)
        t, cur, at, out = self.free(k), k, self.start(k), 0
        for s in route:
            dt, _, _, at = self.extend(k, cur, at, s, t - self.free(k))
            t, cur = t + dt, self.K + s
            out += self.weight[s] * (2 if t - self.stay(k, s) <= self.deadline[s] else 1)
        return out

    def free(self, k: int) -> float:
        """Phút đội k bắt đầu đi được, tính từ lúc lập kế hoạch."""
        return self.ready[k] if self.ready else 0.0

    def start(self, k: int) -> State:
        return self.load[k] if self.load else 0, self.came[k] if self.came else -1

    def boarding(self, people: int) -> float:
        """Phút để ngần ấy người lên hoặc xuống xe."""
        return self.board[0] + self.board[1] * people if people else 0.0

    def unloading(self, k: int, people: int) -> float:
        return 0.0 if self.vehicles[k] in self.docked else self.boarding(people)

    def stay(self, k: int, s: int) -> float:
        """Phút ở điểm s trong lần ghé đầu: sơ cứu, trong lúc đó chuyến đầu lên xe."""
        return max(self.service[s], self.boarding(min(self.people[s], self.seats[k])) if self.people else 0.0)

    def turning(self, k: int, cur: int, came: int, j: int | None) -> float:
        """Phút quay đầu khi rời `cur` để tới đỉnh j, hoặc về trạm gần nhất nếu j là None."""
        m = self.moves.get(self.vehicles[k])
        if m is None or came < 0:
            return 0.0
        first, turn = (m.out[cur], m.out_turn[cur]) if j is None else (m.first[cur][j], m.turn[cur][j])
        return turn if first == came else 0.0

    def arrival(self, k: int, cur: int, came: int, j: int, via: bool) -> int:
        """Đoạn đường mà đội k vừa đi tới khi đứng ở đỉnh j."""
        m = self.moves.get(self.vehicles[k])
        if m is None:
            return -1
        edge = (m.back if via else m.last)[cur][j]
        return edge if edge >= 0 or self.vehicles[k] in self.docked else came  # đứng yên thì mũi xe giữ nguyên

    def shuttles(self, k: int, s: int) -> int:
        """Số chuyến đi về phải chạy thêm vì nhóm ở điểm s đông hơn sức chứa."""
        return max(-(-self.people[s] // self.seats[k]) - 1, 0) if self.people else 0

    def unload_first(self, k: int, cur: int, load: int, s: int) -> bool:
        """Phải trả người đang chở rồi mới tới được điểm s: hết chỗ, hoặc xuồng không có đường nước đi thẳng."""
        return bool(load) and (load + self.people[s] > self.seats[k]
                               or self.time[self.vehicles[k]][cur][self.K + s] == INF)

    def wait(self, k: int, s: int, t: float) -> float:
        """Đội k tới điểm s ở phút t (tính từ lúc đội xuất phát) thì phải chờ người đi bộ tới bao lâu."""
        return max(self.there[s] - self.free(k) - t, 0.0) if self.there else 0.0

    def extend(self, k: int, cur: int, at: State, s: int, now: float = 0.0) -> tuple[float, float, float, State]:
        """Đội k từ đỉnh `cur` ở phút `now`, trong trạng thái `at`, tới đón hết điểm s.

        Trả về (phút, rủi ro, nhiên liệu, trạng thái mới).
        """
        v, j, (load, came) = self.vehicles[k], self.K + s, at
        if not self.people:
            return self.time[v][cur][j] + self.service[s], self.risk[v][cur][j], self.fuel[v][cur][j], (0, -1)
        p, seats = self.people[s], self.seats[k]
        if via := self.unload_first(k, cur, load, s):
            t, r, f = (m[cur][j] for m in self.via[v])
            t += self.turning(k, cur, came, None) + self.unloading(k, load)
            load = 0
        else:
            t, r, f = self.time[v][cur][j], self.risk[v][cur][j], self.fuel[v][cur][j]
            t += self.turning(k, cur, came, j)
        came = self.arrival(k, cur, came, j, via)
        t += self.wait(k, s, now + t)
        extra = self.shuttles(k, s)
        if extra:
            dt, dr, df = (m[j][j] for m in self.via[v])
            t, f = t + extra * dt + self.turning(k, j, came, None) + self.shuttling(k, s), f + extra * df
            came = self.arrival(k, j, came, j, True)
            r = max(r, dr) if self.risk_mode == "max" else r + extra * dr
        return t + self.stay(k, s), r, f, (load + p - extra * seats, came)

    def shuttling(self, k: int, s: int) -> float:
        """Phút lên xuống xe và quay đầu tại điểm s của các chuyến chạy thêm, trừ lần quay đầu thứ nhất."""
        extra, seats, j = self.shuttles(k, s), self.seats[k], self.K + s
        if not extra:
            return 0.0
        again = self.turning(k, j, self.arrival(k, j, -1, j, True), None)
        return (extra * self.unloading(k, seats) + (extra - 1) * (again + self.boarding(seats))
                + self.boarding(self.people[s] - extra * seats))

    def back(self, k: int, cur: int, at: State) -> tuple[float, float, float]:
        """Chặng từ `cur` về trạm gần nhất. Đội chưa đi đâu mà không có lối về thì đứng yên, không tính gì."""
        if not self.people:
            return 0.0, 0.0, 0.0
        t, r, f = (m[cur] for m in self.home[self.vehicles[k]])
        if cur == k and t == INF:
            return 0.0, 0.0, 0.0
        return t + self.turning(k, cur, at[1], None) + self.unloading(k, at[0]), r, f

    def visits(self, k: int, route) -> list[int]:
        """Các đỉnh đội k lần lượt ghé khi theo `route`, kể cả trạm (đánh số từ K+n), kết thúc ở trạm.

        Nhóm đông hơn sức chứa thì điểm đó xuất hiện nhiều lần, xen giữa là các lần về trạm.
        """
        N, out, cur, at = self.K + self.n, [], k, self.start(k)
        base = self.base.get(self.vehicles[k], [])
        for s in route:
            j = self.K + s
            if base and self.unload_first(k, cur, at[0], s):
                out.append(N + base[cur])
            out.append(j)
            for _ in range(self.shuttles(k, s)):
                out += [N + base[j], j]
            at, cur = self.extend(k, cur, at, s)[3], j
        if base and self.home[self.vehicles[k]][0][cur] < INF:
            out.append(N + base[cur])
        return out

    def fits(self, k: int, cur: int, at: State, t: float, f: float) -> bool:
        """Đứng ở `cur` sau t phút và f nhiên liệu thì còn đủ tài nguyên để về trạm không."""
        ht, _, hf = self.back(k, cur, at)
        return t + ht <= self.time_budget[k] and f + hf <= self.fuel_budget[k]

    def route_metrics(self, k: int, route) -> tuple[float, float, float]:
        """(phút kể cả cứu hộ và các chuyến về trạm, rủi ro, nhiên liệu) của đội k; INF nếu có chặng không đi được."""
        t = r = f = 0.0
        cur, at = k, self.start(k)
        worst = self.risk_mode == "max"
        for s in route:
            dt, dr, df, at = self.extend(k, cur, at, s, t)
            t, f, r = t + dt, f + df, max(r, dr) if worst else r + dr
            cur = self.K + s
        dt, dr, df = self.back(k, cur, at)
        return t + dt, max(r, dr) if worst else r + dr, f + df

    def feasible_prefix(self, k: int, route) -> tuple[int, ...]:
        """Phần đầu dài nhất của tuyến còn đi được, còn trong giới hạn tài nguyên và còn về được trạm."""
        t = f = 0.0
        cur, at, keep = k, self.start(k), 0
        for i, s in enumerate(route):
            dt, _, df, at = self.extend(k, cur, at, s, t)
            t, f, cur = t + dt, f + df, self.K + s
            if t > self.time_budget[k] or f > self.fuel_budget[k]:
                break
            if self.fits(k, cur, at, t, f):
                keep = i + 1
        return tuple(route[:keep])

    def violations(self, routes: Routes) -> list[str]:
        out = []
        seen: set[int] = set()
        for k, route in enumerate(routes):
            for s in route:
                if s in seen:
                    out.append(f"điểm {s} được phục vụ hai lần")
                seen.add(s)
            if not route:
                continue  # đội không được giao thêm việc; chặng về (nếu có) là hệ quả của tình huống
            t, _, f = self.route_metrics(k, route)
            if t == INF:
                out.append(f"đội {k}: có chặng không khả thông")
            elif t > self.time_budget[k] + 1e-6:
                out.append(f"đội {k}: vượt thời gian {t:.1f} > {self.time_budget[k]:.1f}")
            if INF > f > self.fuel_budget[k] + 1e-6:
                out.append(f"đội {k}: vượt nhiên liệu {f:.2f} > {self.fuel_budget[k]:.2f}")
        return out

    def evaluate(self, routes: Routes) -> Plan:
        ts, rs, served = 0.0, 0.0, 0
        for k, route in enumerate(routes):
            t, r, _ = self.route_metrics(k, route)
            ts += t
            rs = max(rs, r) if self.risk_mode == "max" else rs + r
            served += self.gain(k, route)
        return Plan(tuple(tuple(r) for r in routes), (ts, rs, float(self.total - served)))

    # --- Vô hướng hóa f(s): CHỈ dùng nội bộ (chọn nghiệm bồi pheromone, tính tau_max) ---

    @cached_property
    def greedy(self) -> Plan:
        """Nghiệm tham lam tất định: đội rảnh sớm nhất nhận điểm gần nhất."""
        return self.evaluate(self.assign(lambda k, cur, s, dt, dr: dt - self.service[s]))

    def assign(self, cost) -> Routes:
        """Phân công tham lam: đội rảnh sớm nhất nhận điểm có `cost(k, cur, s, phút, rủi ro)` nhỏ nhất."""
        K, n = self.K, self.n
        routes: list[list[int]] = [[] for _ in range(K)]
        t, f, cur = [0.0] * K, [0.0] * K, list(range(K))
        at = [self.start(k) for k in range(K)]
        left, active = set(range(n)), set(range(K))
        while left and active:
            k = min(active, key=lambda a: (t[a], a))
            best = None
            for s in left:
                dt, dr, df, new = self.extend(k, cur[k], at[k], s, t[k])
                if self.fits(k, K + s, new, t[k] + dt, f[k] + df):
                    cand = (cost(k, cur[k], s, dt, dr), s, t[k] + dt, f[k] + df, new)
                    best = cand if best is None or cand < best else best
            if best is None:
                active.discard(k)
                continue
            _, s, t[k], f[k], at[k] = best
            routes[k].append(s)
            cur[k] = K + s
            left.discard(s)
        return tuple(map(tuple, routes))

    @cached_property
    def scales(self) -> tuple[float, float]:
        """Mốc chuẩn hóa (thời gian, rủi ro); giống nhau cho mọi thuật toán trên cùng một bản đồ."""
        return sum(self.time_budget), max(3 * self.greedy.objectives[1], 0.5)

    def scalar(self, p: Plan) -> float:
        t, r, u = p.objectives
        ts, rs = self.scales
        return 0.2 * t / ts + 0.2 * r / rs + 0.6 * u / self.total + 0.02
