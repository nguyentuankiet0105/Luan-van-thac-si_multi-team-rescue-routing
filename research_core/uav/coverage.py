"""Chia đường bay quét cho K UAV: lượt bay cao phủ kín khu vực, rồi lượt bay thấp dọc từng kiệt hẻm.

Bay thấp phải bám đúng tim kiệt: ở độ cao H, giữa hai dãy nhà cao h và cách nhau w, UAV lệch quá w·H/h là không còn
thấy mặt đường. Vì vậy quét kiệt tốn thời gian theo tổng chiều dài kiệt, và là chỗ thêm UAV có ích nhất.

Cách làm là "xếp một vòng rồi cắt": xếp mọi việc thành một chuỗi ngắn, sau đó cắt chuỗi thành K đoạn liền nhau sao
cho UAV bận nhất xong sớm nhất. Chỉ dùng thư viện chuẩn, không ngẫu nhiên.
"""
from __future__ import annotations

import math
from dataclasses import dataclass

from research_core.roadgraph.graph import RoadGraph

MAX_UAVS = 6
XY = tuple[float, float]


@dataclass(frozen=True)
class FlightSpec:
    """Thông số bay GIẢ ĐỊNH, cỡ một UAV bốn cánh loại nhỏ; đổi theo máy bay thật khi triển khai."""

    sweep_alt_m: float = 120.0
    lane_m: float = 140.0  # khoảng cách hai luống bay, chừa phần ảnh chồng lên nhau
    sweep_mps: float = 12.0
    alley_alt_m: float = 45.0
    alley_mps: float = 7.0
    transit_mps: float = 14.0
    battery_min: float = 25.0  # thời gian bay dùng được của một viên pin
    swap_min: float = 3.0  # hạ cánh, thay pin, cất cánh


@dataclass(frozen=True)
class Job:
    """Một việc bay từ `a` tới `b`. `code`: 0 là luống quét, ±(id + 1) là cạnh đường bay xuôi hoặc ngược."""

    a: XY
    b: XY
    minutes: float
    code: int = 0

    def flipped(self) -> Job:
        return Job(self.b, self.a, self.minutes, -self.code)


def _lanes(box: tuple[float, float, float, float], spec: FlightSpec) -> list[Job]:
    """Các luống bay song song với cạnh dài của khu vực."""
    w, s, e, n = box
    wide = e - w >= n - s
    lo, hi, start, end = (s, n, w, e) if wide else (w, e, s, n)
    count = max(1, math.ceil((hi - lo) / spec.lane_m))
    out = []
    for i in range(count):
        c = lo + (i + .5) * (hi - lo) / count
        p, q = ((start, c), (end, c)) if wide else ((c, start), (c, end))
        job = Job(p, q, (end - start) / spec.sweep_mps / 60)
        out.append(job if i % 2 == 0 else job.flipped())
    return out


def _chain(jobs: list[Job], start: XY) -> list[Job]:
    """Nối các việc theo láng giềng gần nhất, rồi đảo từng đoạn (2-opt có giới hạn) để bớt bay không."""
    left, cur, order = list(jobs), start, []
    while left:
        i, flip = min(((i, f) for i in range(len(left)) for f in (False, True)),
                      key=lambda x: math.dist(cur, left[x[0]].b if x[1] else left[x[0]].a))
        job = left.pop(i)
        order.append(job.flipped() if flip else job)
        cur = order[-1].b
    for _ in range(4):
        better = False
        for i in range(len(order) - 1):
            before = order[i - 1].b if i else start
            for j in range(i + 1, min(i + 60, len(order))):
                after = order[j + 1].a if j + 1 < len(order) else None
                old = math.dist(before, order[i].a) + (math.dist(order[j].b, after) if after else 0)
                new = math.dist(before, order[j].b) + (math.dist(order[i].a, after) if after else 0)
                if new < old - 1e-6:
                    order[i:j + 1] = [x.flipped() for x in reversed(order[i:j + 1])]
                    better = True
        if not better:
            break
    return order


def _minutes(jobs: list[Job], base: XY, spec: FlightSpec) -> float:
    """Phút bay của một UAV: đi từ trạm, làm hết việc, quay về trạm."""
    if not jobs:
        return 0.0
    stops = [base, *[p for j in jobs for p in (j.a, j.b)], base]
    hops = sum(math.dist(stops[i], stops[i + 1]) for i in range(0, len(stops), 2))
    return hops / spec.transit_mps / 60 + sum(j.minutes for j in jobs)


def _split(chain: list[Job], k: int, base: XY, spec: FlightSpec) -> list[list[Job]]:
    """Cắt chuỗi thành tối đa k đoạn liền nhau, thời gian của đoạn dài nhất là nhỏ nhất (tìm nhị phân)."""

    def hop(p: XY, q: XY) -> float:
        return math.dist(p, q) / spec.transit_mps / 60

    def cut(limit: float) -> list[list[Job]] | None:
        parts, cur, used = [], [], 0.0  # used: phút đã bay kể từ trạm, chưa tính chặng về
        for job in chain:
            home = hop(job.b, base)
            more = used + (hop(cur[-1].b, job.a) if cur else hop(base, job.a)) + job.minutes
            if cur and more + home > limit:
                parts.append(cur)
                cur, more = [], hop(base, job.a) + job.minutes
            if more + home > limit:
                return None  # riêng việc này đã vượt giới hạn
            cur.append(job)
            used = more
        parts.append(cur)
        return parts if len(parts) <= k else None

    lo, hi = 0.0, _minutes(chain, base, spec) + 1e-6
    best = cut(hi) or [chain]
    for _ in range(22):
        mid = (lo + hi) / 2
        parts = cut(mid)
        if parts:
            best, hi = parts, mid
        else:
            lo = mid
    return best + [[] for _ in range(k - len(best))]


def _elapsed(minutes: float, spec: FlightSpec) -> float:
    """Thời gian đồng hồ, tính cả những lần về thay pin."""
    return minutes + max(0, math.ceil(minutes / spec.battery_min - 1e-9) - 1) * spec.swap_min


def plan_fleet(graph: RoadGraph, edges: list[int], base_node: int, spec: FlightSpec = FlightSpec(),
               most: int = MAX_UAVS) -> dict:
    """Phương án bay cho 1..`most` UAV. Tọa độ là (vĩ độ, kinh độ); `edges` là các đoạn cần bay thấp."""
    lat0, lon0 = graph.nodes[base_node][:2]
    kx, ky = math.cos(math.radians(lat0)) * 111320, 110650

    def xy(p) -> XY:
        return (p[1] - lon0) * kx, (p[0] - lat0) * ky

    def latlon(p: XY) -> list[float]:
        return [round(lat0 + p[1] / ky, 6), round(lon0 + p[0] / kx, 6)]

    pts = [xy(n) for n in graph.nodes]
    box = (min(x for x, _ in pts), min(y for _, y in pts), max(x for x, _ in pts), max(y for _, y in pts))
    base = (0.0, 0.0)
    sweep = _chain(_lanes(box, spec), base)
    low = _chain([Job(xy(graph.edges[e].geometry[0]), xy(graph.edges[e].geometry[-1]),
                      graph.edges[e].length_m / spec.alley_mps / 60, e + 1) for e in edges], base)
    fleets = []
    for k in range(1, most + 1):
        high_parts, low_parts = _split(sweep, k, base, spec), _split(low, k, base, spec)
        # UAV bay cao lâu nhất nhận phần kiệt ngắn nhất để các máy xong gần như cùng lúc.
        high_parts.sort(key=lambda p: _minutes(p, base, spec))
        low_parts.sort(key=lambda p: -_minutes(p, base, spec))
        uavs = []
        for h, a in zip(high_parts, low_parts):
            minutes = _minutes(h, base, spec) + _minutes(a, base, spec)
            uavs.append({"sweep": [[latlon(j.a), latlon(j.b)] for j in h], "alleys": [j.code for j in a],
                         "flight_min": round(minutes, 1), "batteries": max(1, math.ceil(minutes / spec.battery_min))})
        done = max(_minutes(h, base, spec) for h in high_parts), max(_elapsed(u["flight_min"], spec) for u in uavs)
        fleets.append({"sweep_min": round(done[0], 1), "minutes": round(done[1], 1), "uavs": uavs})
    return {"spec": vars(spec) | {}, "alley_km": round(sum(graph.edges[e].length_m for e in edges) / 1000, 2),
            "edges": sorted(edges), "fleets": fleets}
