"""Khảo sát lối đi: kiệt, ngõ, hẻm rộng bao nhiêu, thoáng bao cao, xe nào vào được.

Bề rộng có căn cứ là khoảng hở giữa hai dãy nhà trên bản đồ dấu nhà. Lòng đường dùng được suy ra từ đó nên là
ước lượng. Khoảng trống phía trên (dây điện, mái hiên, cổng) không có trong dữ liệu mở nào, vì vậy là GIẢ ĐỊNH có seed
cho tới khi có số đo LiDAR hoặc ảnh chụp xiên. Mỗi số luôn đi kèm nguồn của nó.
"""
from __future__ import annotations

import math
import random
from dataclasses import replace

from research_core.domain.models import NO_HAZARD, VEHICLES, EdgeState, VehicleType
from research_core.expert.engine import ExpertSystem, Verdict

from .graph import CLASS_DEFAULTS, DEFAULT_CLASS, RoadEdge, RoadGraph
from .overture import ALLEYS

STEP_M = 3.0  # khoảng cách giữa hai lát cắt
REACH_M = 15.0  # nhà xa hơn mức này không còn là vách của lối đi
SHOULDER_M = 0.3  # mỗi bên chừa cho bậc thềm, xe dựng, cột điện
QUANTILE = 0.1  # lấy chỗ hẹp gần nhất nhưng bỏ vài lát cắt cá biệt do dấu nhà vẽ lệch
MAIN = {"motorway", "trunk", "primary", "secondary", "tertiary"}
# Lòng đường không rộng hơn mức này dù hai dãy nhà cách xa nhau.
MAX_WIDTH = {"service": 4.0, "path": 2.0, "residential": 5.0, "living_street": 4.5}
# Khoảng trống phía trên giả định (thấp nhất, cao nhất) theo loại đường, mét.
CLEARANCE = {"main": (4.8, 6.0), "street": (3.6, 5.5), "alley": (2.0, 4.6)}


def _metres(graph: RoadGraph):
    lat0, lon0 = graph.nodes[0][:2]
    kx = math.cos(math.radians(lat0)) * 111320
    return lambda lat, lon: ((lon - lon0) * kx, (lat - lat0) * 110650)


def wall_gap(points: list[tuple[float, float]], tree, shapes) -> float | None:
    """Khoảng hở hẹp nhất giữa hai dãy nhà dọc một đoạn (mét). None nếu phần lớn đoạn không có nhà ở cả hai bên."""
    from shapely.geometry import LineString, Point

    line, gaps, cuts = LineString(points), [], 0
    n = max(1, int(line.length / STEP_M))
    for i in range(n):
        s = (i + 0.5) * line.length / n
        p, a, b = (line.interpolate(max(0.0, min(line.length, s + d))) for d in (0, -1, 1))
        ln = a.distance(b)
        if not ln:
            continue
        cuts += 1
        nx, ny, sides = -(b.y - a.y) / ln, (b.x - a.x) / ln, []
        if any(shapes[k].contains(p) for k in tree.query(p)):
            continue  # tim đường nằm trong dấu nhà: hai nguồn dữ liệu lệch nhau, không đo được
        for side in (1, -1):
            ray = LineString([p, (p.x + nx * side * REACH_M, p.y + ny * side * REACH_M)])
            hits = [Point(p).distance(shapes[k].intersection(ray)) for k in tree.query(ray, predicate="intersects")]
            sides.append(min(hits, default=math.inf))
        gaps.append(sum(sides))
    gaps.sort()
    if not gaps or len(gaps) < cuts / 2:
        return None
    gap = gaps[int(QUANTILE * len(gaps))]
    return None if math.isinf(gap) else round(gap, 1)


def assume_clearance(e: RoadEdge, seed: int) -> float:
    """Khoảng trống phía trên giả định, chỉ phụ thuộc seed và vị trí nên dựng lại đồ thị vẫn ra cùng số."""
    kind = "main" if e.road_class in MAIN else "alley" if e.road_class in ALLEYS or e.width_m < 3.5 else "street"
    lo, hi = CLEARANCE[kind]
    a, b = sorted((tuple(round(x, 5) for x in e.geometry[0]), tuple(round(x, 5) for x in e.geometry[-1])))
    return round(random.Random(f"clearance-{seed}-{a}-{b}").triangular(lo, hi, lo + (hi - lo) * .6), 1)


def survey(graph: RoadGraph, footprints: list, seed: int = 0) -> RoadGraph:
    """Gắn bề rộng và khoảng trống phía trên vào mọi cạnh. `footprints`: đa giác nhà theo (kinh độ, vĩ độ)."""
    import shapely
    from shapely.strtree import STRtree

    xy = _metres(graph)

    def project(a):
        import numpy as np

        return np.column_stack(xy(a[:, 1], a[:, 0]))

    shapes = shapely.buffer(shapely.transform(footprints, project), 0) if len(footprints) else []
    shapes = [s for s in shapes if s.area >= 12]  # nhỏ hơn thường là lỗi nhận dạng
    tree, edges = STRtree(shapes), []
    for e in graph.edges:
        cap = MAX_WIDTH.get(e.road_class)
        gap = None if e.bridge else wall_gap([xy(*p) for p in e.geometry], tree, shapes)
        width, source = CLASS_DEFAULTS.get(e.road_class, DEFAULT_CLASS)[0], "class"
        if cap and gap is not None and gap - 2 * SHOULDER_M < cap:
            width, source = round(max(gap - 2 * SHOULDER_M, 0.5), 1), "map"
        e = replace(e, width_m=width, wall_m=gap, width_source=source)
        edges.append(replace(e, clearance_m=assume_clearance(e, seed), clearance_source="assumed"))
    return RoadGraph(graph.id, graph.nodes, edges, graph.meta | {"survey": "wall-gap-v1", "clearance_seed": seed})


def narrow(graph: RoadGraph) -> list[int]:
    """Các đoạn cần UAV bay thấp để xem kỹ: kiệt hẻm, và đường nhỏ mà nhà hai bên ép lòng đường lại."""
    return [i for i, e in enumerate(graph.edges) if e.road_class in ALLEYS or e.width_source == "map"]


def access(graph: RoadGraph, vehicles: tuple[VehicleType, ...] = tuple(VehicleType),
           expert: ExpertSystem | None = None) -> dict[int, dict[str, Verdict]]:
    """Khi không có sự cố, xe nào KHÔNG đi bình thường được trên từng đoạn đã khảo sát, và vì sao.
    Xuồng không tính vì trên cạn đoạn nào cũng phải khiêng."""
    es, out = expert or ExpertSystem(), {}
    for i, e in enumerate(graph.edges):
        if e.clearance_m is None:
            continue
        seen = {v.value: es.evaluate(NO_HAZARD, VEHICLES[v], e.width_m, e.slope, e.clearance_m)
                for v in vehicles if not VEHICLES[v].floats}
        out[i] = {v: d for v, d in seen.items() if d.state is not EdgeState.AVAILABLE}
    return out
