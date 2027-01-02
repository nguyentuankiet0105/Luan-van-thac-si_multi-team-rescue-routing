"""Xe thật không đổi vận tốc tức thì, không xoay tại chỗ, và người cần thời gian để lên xuống.

Ba phần thời gian mà "chiều dài chia tốc độ" bỏ qua:
- `run`: tăng tốc, phanh và vào cua dọc một dãy đoạn đường;
- `about`: quay đầu khi phải rời một nơi bằng chính đoạn đường vừa đi tới, gồm cả quãng lùi nếu chỗ đó quá hẹp;
- `board`: người lên hoặc xuống xe.

Mọi khổ xe, gia tốc và thời gian dưới đây là GIẢ ĐỊNH, cùng bộ với `BODY` trong apps/web/lib/scene3d/drive.ts (cảnh 3D
phóng xe to 1,25 lần). Bộ thực nghiệm không có dấu nhà, nên chỗ quay chỉ xét theo bề rộng.
"""
from __future__ import annotations

import math
from dataclasses import dataclass
from functools import cached_property, lru_cache

from research_core.domain.models import VehicleType

from .graph import RoadGraph

INF = math.inf
WALK_M = 2.0  # vỉa hè mỗi bên mà thân xe được lấn qua khi quay đầu
GEAR_S = 0.9  # đổi giữa tiến và lùi
MAX_STROKES = 9  # quá số nhịp này thì thà lùi ra chỗ rộng hơn
BOARD_S, EACH_S = 14.0, 5.5  # mở cửa, hạ bậc; rồi mỗi người


@dataclass(frozen=True)
class Body:
    length: float
    width: float
    base: float  # khoảng cách hai trục
    reach: float  # bán kính quay nhỏ nhất
    back: float  # km/h khi lùi
    crawl: float  # km/h khi quay đầu
    accel: float  # m/s²
    brake: float
    grip: float  # gia tốc ngang chấp nhận được khi vào cua
    hand: bool = False  # xoay được tại chỗ: dắt xe máy, xoay xuồng

    @cached_property
    def pull(self) -> float:
        """Một mức chung cho tăng tốc và phanh, để đi xuôi hay ngược một tuyến đều mất thời gian như nhau."""
        return 2 / (1 / self.accel + 1 / self.brake)

    @cached_property
    def room(self) -> dict[int, float]:
        """Số nhịp tiến lùi -> khoảng trống ngang cần có (m) để quay 180 độ."""
        out = {}
        for n in range(1, MAX_STROKES + 1, 2):
            a = y = lo = hi = 0.0
            for i in range(40 * n):
                d = math.pi / n / 40
                half = self.length / 2 * math.sin(a) + self.width / 2 * abs(math.cos(a))
                lo, hi = min(lo, y - half), max(hi, y + half)
                y += (1 if i // 40 % 2 == 0 else -1) * self.reach * (math.cos(a) - math.cos(a + d))
                a += d
            out[n] = hi - lo
        return out

    def spin(self, strokes: int) -> float:
        """Phút để quay 180 độ bằng ngần ấy nhịp."""
        v = self.crawl / 3.6
        return (math.pi * self.reach / v + strokes * (v / self.pull + GEAR_S)) / 60

    def side(self) -> float:
        """Phút để quay đầu nhờ một nhánh ngang: vào nhánh, lùi sang nhánh kia rồi tiến ra."""
        deep = 0.8 * self.reach + self.base
        return (2 * deep / (self.crawl / 3.6) + 2 * deep / (self.back / 3.6)
                + 3 * (self.crawl / 3.6 / self.pull + GEAR_S)) / 60


BODY: dict[VehicleType, Body] = {
    VehicleType.HEAVY: Body(7.6, 2.5, 4.3, 7.2, 7, 6, 0.9, 1.5, 1.3),
    VehicleType.PICKUP: Body(5.1, 1.85, 2.9, 4.5, 9, 7, 1.7, 2.4, 2.0),
    VehicleType.MOTORBIKE: Body(1.85, 0.7, 1.3, 1.45, 3, 5, 2.0, 2.8, 2.4, hand=True),
    VehicleType.BOAT: Body(4.8, 1.75, 2.4, 2.4, 4, 5, 0.7, 0.9, 1.2, hand=True),
}


def board(people: int) -> float:
    """Phút để ngần ấy người lên hoặc xuống xe."""
    return (BOARD_S + EACH_S * people) / 60 if people else 0.0


@lru_cache(None)
def _about_in(body: Body, room: float) -> float:
    """Phút để quay đầu tại chỗ khi có khoảng trống ngang `room` mét; INF nếu không đủ chỗ."""
    if body.hand:
        return body.spin(3)
    return min((body.spin(n) for n, need in body.room.items() if need <= room), default=INF)


class Motion:
    """Phần hình học của mạng đường mà chuyển động cần: hướng rời nút của từng đoạn và khoảng trống ngang."""

    def __init__(self, graph: RoadGraph):
        self.graph = graph
        self.kx = math.cos(math.radians(graph.nodes[0][0])) if graph.nodes else 1.0
        self._bend: dict[tuple[int, int], float] = {}
        self._heading: dict[tuple[int, int], float] = {}

    def room(self, e: int) -> float:
        x = self.graph.edges[e]
        free = x.width_m + 2 * WALK_M
        return free if x.wall_m is None else max(min(x.wall_m, free), x.width_m)

    def _out(self, e: int, node: int) -> float:
        """Hướng của đoạn `e` khi rời `node`, lấy theo quãng 8 m đầu."""
        if (e, node) not in self._heading:
            x = self.graph.edges[e]
            pts = list(x.geometry) or [self.graph.nodes[x.u][:2], self.graph.nodes[x.v][:2]]
            if x.u != node:
                pts.reverse()
            a = pts[0]
            for b in pts[1:]:
                dx, dy = (b[1] - a[1]) * self.kx * 111320, (b[0] - a[0]) * 110650
                if math.hypot(dx, dy) >= 8:
                    break
            self._heading[e, node] = math.atan2(dy, dx)
        return self._heading[e, node]

    def bend(self, a: int, b: int) -> float:
        """Góc đổi hướng (0..pi) khi đi từ đoạn `a` sang đoạn `b`."""
        if (a, b) not in self._bend:
            x, y = self.graph.edges[a], self.graph.edges[b]
            turns = [math.pi - abs(math.remainder(self._out(a, n) - self._out(b, n), math.tau))
                     for n in {x.u, x.v} & {y.u, y.v}]
            self._bend[a, b] = self._bend[b, a] = min(turns, default=0.0)
        return self._bend[a, b]

    def corner(self, body: Body, a: int, b: int) -> float:
        """Tốc độ vào cua, m/s. Cua càng gắt thì bán kính càng nhỏ."""
        k = math.tan(min(self.bend(a, b), math.pi - 0.1) / 2)
        return max(math.sqrt(body.grip * body.reach / k), body.crawl / 3.6) if k > 1e-3 else INF

    def profile(self, v: VehicleType, path, minutes, came: int = -1, speed: float = 0.0, stop: bool = True
                ) -> list[tuple[float, float]]:
        """[(phút, tốc độ cuối đoạn)] cho từng đoạn, biết `minutes[e]` là số phút nếu chạy đều ở tốc độ của đoạn đó.

        `speed` là tốc độ lúc vào đoạn đầu (đang lăn bánh từ đoạn `came`); `stop` là phải dừng ở cuối đường.
        """
        body = BODY.get(v)
        if body is None or not path:
            return [(minutes[e], 0.0) for e in path]
        size = [self.graph.edges[e].length_m for e in path]
        cap = [x / max(minutes[e] * 60, 1e-9) for x, e in zip(size, path)]
        first = min(speed, cap[0], self.corner(body, came, path[0])) if speed and came >= 0 else 0.0
        at = [first, *(min(cap[i - 1], cap[i], self.corner(body, path[i - 1], path[i])) for i in range(1, len(path))),
              0.0 if stop else cap[-1]]
        g = body.pull
        for i, x in enumerate(size):
            at[i + 1] = min(at[i + 1], math.sqrt(at[i] ** 2 + 2 * g * x))
        for i in range(len(size) - 1, 0, -1):
            at[i] = min(at[i], math.sqrt(at[i + 1] ** 2 + 2 * g * size[i]))
        out = []
        for i, x in enumerate(size):
            a, b = at[i], at[i + 1]
            top = max(min(cap[i], math.sqrt(g * x + (a * a + b * b) / 2)), a, b, 1e-3)
            flat = max(x - (2 * top * top - a * a - b * b) / (2 * g), 0.0)
            out.append(((2 * top - a - b) / g / 60 + flat / top / 60, b))
        return out

    def run(self, v: VehicleType, path, minutes) -> float:
        """Phút đi hết `path`, xuất phát từ chỗ đứng yên và dừng lại ở cuối."""
        return sum(t for t, _ in self.profile(v, path, minutes))

    def about(self, v: VehicleType, node: int, path, cost, minutes) -> float:
        """Phút thêm để rời `node` theo `path` khi mũi xe đang quay ngược lại.

        Quay tại chỗ nếu đủ rộng, không thì nhờ nhánh ngang, không nữa thì lùi dọc tuyến tới nơi đầu tiên quay được.
        `cost[e]` bằng INF là loại xe này không vào được đoạn đó.
        """
        body = BODY.get(v)
        if body is None or not path:
            return 0.0
        extra, before = 0.0, -1
        for i, e in enumerate(path):
            arms = sum(x not in (e, before) and cost[x] < INF for _, x in self.graph.adj[node])
            # Dừng ở nút cần hai nhánh (tiến vào nhánh này, lùi sang nhánh kia); đang lùi tới thì một nhánh là đủ.
            best = min(_about_in(body, self.room(e)), body.side() if arms >= (1 if i else 2) else INF)
            if best < INF:
                return extra + best
            x = self.graph.edges[e]
            extra += max(x.length_m / (body.back / 3.6) / 60 - minutes[e], 0.0)
            node, before = x.v if x.u == node else x.u, e
        return extra  # lùi suốt cả chặng

    def retreat(self, v: VehicleType, e: int, metres: float, minutes: float) -> float:
        """Phút thêm khi đang ở giữa đoạn `e` phải trở lại chỗ cũ cách `metres`: quay đầu tại chỗ, không thì lùi."""
        body = BODY.get(v)
        if body is None:
            return 0.0
        return min(_about_in(body, self.room(e)), max(metres / (body.back / 3.6) / 60 - minutes, 0.0))
