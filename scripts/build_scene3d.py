"""Dựng dữ liệu cảnh 3D cho trang "Nhiệm vụ 3D". Mặc định là khu đường Hàm Nghi, Đà Nẵng; nơi khác thì đưa `Area` khác.

Chạy: python scripts/build_scene3d.py   (cần mạng, extra [data])

Vị trí nhà, đường, hồ và tên cửa hàng là dữ liệu mở thật (OpenStreetMap, Microsoft, Google, Meta qua Overture Maps).
Dấu nhà và chiều cao được đối chiếu với ảnh vệ tinh, xem scripts/satellite.py. Nhà nào nguồn không ghi chiều cao và
ảnh cũng không đo được thì được ước lượng. Dấu nhà rộng nằm sát phố được chia thành từng căn nhà ống.
Tọa độ trong file: x hướng đông, y hướng bắc, gốc tại `Area.origin`, đơn vị decimet.
"""
from __future__ import annotations

import json
import math
import re
import zlib
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, field
from pathlib import Path

from research_core.roadgraph.graph import CLASS_DEFAULTS, DEFAULT_CLASS, RoadGraph, load_graph
from research_core.roadgraph.overture import fetch_rows

try:
    from scripts import satellite
except ImportError:  # chạy thẳng: python scripts/build_scene3d.py
    import satellite

RELEASE = "2026-12-16.0"
OUT = Path(__file__).resolve().parents[1] / "apps" / "web" / "public" / "scene3d" / "ham-nghi.json"
RING = 1300  # nhà ngoài vùng quét chỉ là khối hộp
FAR = 2400  # mặt đất kéo dài tới đây, phần xa chìm trong sương
WALK = 3.0  # bề rộng vỉa hè giả định, mét
FLOOR = 3.4
LANE = 1.0  # mỗi bên tim đường luôn để trống chừng này; phần còn lại thì đường nhường nhà
PAVED = 0.6  # phần lòng đường trong khoảng hở giữa hai dãy nhà, ước lượng theo mặt cắt phố thường gặp
LOW = 2.5  # ảnh đo thấp hơn mức này thì coi như không đo được
LAYERS = {"segment": "transportation/type=segment", "building": "buildings/type=building",
          "water": "base/type=water", "use": "base/type=land_use", "place": "places/type=place"}
MAIN = {"motorway", "trunk", "primary", "secondary", "tertiary"}
ALLEY = {"service", "track"}
LAKE = {"river", "bay", "ocean", "water", "pond", "lake"}


@dataclass(frozen=True)
class Area:
    """Một địa bàn. Bỏ trống `street` hoặc `landmarks` thì tự chọn theo dữ liệu bản đồ của vùng đó."""

    origin: tuple[float, float]  # (lon, lat)
    window: tuple[float, float, float, float]  # mét quanh gốc: vùng dựng chi tiết và cho UAV quét, khớp đồ thị
    street: str = ""  # phố chính, nơi có góc nhìn dưới đường và biển hiệu
    landmarks: dict[str, str] | None = None  # tên trong dữ liệu -> tên hiện trên cảnh
    lakes: tuple[str, ...] | None = None
    floors: dict[str, int] = field(default_factory=dict)  # số tầng ghi ngay trong tên
    water: frozenset[str] = frozenset(LAKE)

    @property
    def k(self) -> tuple[float, float]:  # mét trên một độ (kinh, vĩ)
        return math.cos(math.radians(self.origin[1])) * 111320, 110650

    @property
    def bbox(self) -> tuple[float, float, float, float]:
        """Vùng cần tải (tây, nam, đông, bắc), gồm cả phần xa."""
        (x, y), (kx, ky) = self.origin, self.k
        return x - FAR / kx, y - FAR / ky, x + FAR / kx, y + FAR / ky


HAM_NGHI = Area(
    (108.2105, 16.0635), (-745, -690, 745, 695), "Đường Hàm Nghi",
    {"Chung cư Hoàng Anh Gia Lai": "Căn hộ Hoàng Anh Gia Lai", "hospital_HoanMyDN stories 6": "Bệnh viện Hoàn Mỹ",
     "Siêu thị GO!": "Siêu thị GO!", "Chợ Tân Chính": "Chợ Tân Chính", "Chùa Vĩnh An": "Chùa Vĩnh An"},
    ("Hồ Thạc Gián", "Hồ Vĩnh Trung"), {"hospital_HoanMyDN stories 6": 6})
HAM_NGHI_BBOX = (108.188, 16.042, 108.233, 16.085)


def sign_text(name: str) -> str:
    """Rút tên cửa hàng cho vừa biển hiệu: bỏ địa chỉ, số điện thoại và phần quảng cáo phía sau."""
    s = re.split(r"\s+[-–|_:.]\s*|\s*[(|:,]|-(?=Đà|hou)|\s+tại\s", name, maxsplit=1, flags=re.I)[0]
    s = re.sub(r"\s*(TP\.?)?\s*(Đà Nẵng|Da Nang)\s*$", "", s, flags=re.I).strip(" -")
    return s if 3 <= len(s) <= 24 and not re.search(r"\d{4,}", s) else ""


def main_street(roads: list[tuple[str, int, object]], window) -> str:
    """Phố có tên dài nhất trong vùng quét, ưu tiên phố lớn và phố chạy qua gần tâm."""
    score: dict[str, float] = {}
    for label, rank, g in roads:
        inside = g.intersection(window)
        if label and inside.length:
            near = 1 / (1 + g.distance(window.centroid) / 200)
            score[label] = score.get(label, 0) + inside.length * near * (0.2, 0.5, 1.0)[rank]
    return max(sorted(score), key=lambda n: score[n], default="")


def footprints(rows: dict[str, list[dict]], area: Area, raster: dict | None):
    """Dấu nhà gộp từ mọi nguồn, xem `satellite.merge`. Trả về (các nhà, thống kê, lưới vệ tinh)."""
    sat = satellite.Raster(raster, area.origin, area.k) if raster else None
    return *satellite.merge(rows, area.origin, area.k, area.window, RING, sat), sat


def build(rows: dict[str, list[dict]], area: Area = HAM_NGHI, release: str = RELEASE, graph: RoadGraph | None = None,
          homes=None, crowns: list[tuple[float, float, float, float]] | None = None) -> dict:
    """`graph`: đồ thị đã khảo sát của cùng vùng, để kiệt trong cảnh rộng đúng như số đo dùng khi tìm tuyến.

    `homes`: kết quả của `footprints`. `crowns`: cây đo từ bản đồ tán lá (x, y, cao, bán kính tán), mét; không có thì
    cây được đặt minh họa.
    """
    import numpy as np
    import shapely
    import shapely.ops
    from shapely.geometry import LineString, Point, Polygon, box
    from shapely.ops import linemerge, unary_union
    from shapely.strtree import STRtree

    ORIGIN, WINDOW, (KX, KY) = area.origin, area.window, area.k

    # Đọc hình một lượt cho cả lớp: trong trình duyệt nhanh hơn hẳn đọc từng dòng.
    flat_geom = {}
    for layer in (rows[k] for k in LAYERS if k != "building"):
        shapes_ = shapely.transform(shapely.from_wkb([r["geometry"] for r in layer]), lambda a: (a - ORIGIN) * (KX, KY))
        flat_geom.update(zip(map(id, layer), shapes_))

    def geom(r):
        return flat_geom[id(r)]

    def polys(g):
        return [p for p in getattr(g, "geoms", [g]) if isinstance(p, Polygon) and p.area > 0.5]

    def biggest(g):
        return max(polys(g), key=lambda p: p.area, default=None)

    def dm(coords):
        pts = [(round(x * 10), round(y * 10)) for x, y in coords]
        return [v for i, p in enumerate(pts) if not i or p != pts[i - 1] for v in p]

    def ring(coords):
        return dm(list(coords)[:-1])

    def thin(g, tol):
        try:
            return g.simplify(tol)
        except shapely.errors.GEOSException:  # bản GEOS trong trình duyệt có lúc lỗi ở vài mảng: để nguyên mảng đó
            parts = polys(g)
            return shapely.MultiPolygon([q for p in parts for q in polys(thin(p, tol))]) if len(parts) > 1 else g

    def pack(g, tol=0.15):
        # lỗ nhỏ có thể co lại còn một, hai điểm sau khi làm tròn: bỏ đi, vì bước chia tam giác của web sẽ lỗi
        rings = ([ring(r.coords) for r in (p.exterior, *p.interiors)] for p in polys(thin(g, tol)))
        return [[outer, *(h for h in holes if len(h) >= 6)] for outer, *holes in rings if len(outer) >= 6]

    def name(r):
        return (r["names"] or {}).get("primary") or ""

    def chance(i, salt=0):  # giả ngẫu nhiên, chạy lại cho cùng kết quả
        return zlib.crc32(f"{i}:{salt}".encode()) / 2**32

    window, world = box(*WINDOW), box(-FAR, -FAR, FAR, FAR)
    # Cắt theo vùng trước khi làm việc khác: có con sông dài cả trăm km chỉ chạm một góc khu này.
    lakes = [(name(r), shapely.clip_by_rect(geom(r), *world.bounds).buffer(0)) for r in rows["water"]
             if r["class"] in area.water and "Polygon" in geom(r).geom_type]
    water = unary_union([g for _, g in lakes]).intersection(world)

    homes, checked, sat = homes or footprints(rows, area, None)
    solid = np.array([r["shape"] for r in homes], dtype=object)
    middle, sizes = shapely.centroid(solid), shapely.area(solid)
    keep, inside = (sizes >= 12) & ~shapely.contains(water, middle), shapely.contains(window, middle)
    near_homes = STRtree(solid[keep & shapely.intersects(solid, window.buffer(60))])

    def corridor(g, step=12.0, reach=22.0) -> float | None:
        """Khoảng hở thường gặp giữa hai dãy nhà dọc con đường (mét), None nếu không đủ nhà hai bên."""
        d = np.arange(step / 2, g.length, step)
        if not len(d):
            return None
        a, b = (shapely.get_coordinates(shapely.line_interpolate_point(g, np.clip(d + e, 0, g.length)))
                for e in (-1, 1))
        mid, t = (a + b) / 2, b - a
        nrm = np.stack([-t[:, 1], t[:, 0]], 1) / np.maximum(np.hypot(*t.T), 1e-6)[:, None]
        gaps = []
        for side in (1, -1):
            far = mid + nrm * side * reach
            rays = shapely.linestrings(np.stack([mid, far], 1))
            i, j = near_homes.query(rays, predicate="intersects")
            out = np.full(len(d), np.inf)
            np.minimum.at(out, i, shapely.distance(shapely.points(mid[i]),
                                                   shapely.intersection(rays[i], near_homes.geometries[j])))
            gaps.append(out)
        both = np.sum(gaps, axis=0)
        both = both[np.isfinite(both) & (np.min(gaps, axis=0) > 0)]
        return float(np.median(both)) if len(both) >= max(2, len(d) * 0.3) else None

    # Đường: hợp các vùng đệm quanh tim đường.
    lanes = [(LineString([((lon - ORIGIN[0]) * KX, (lat - ORIGIN[1]) * KY) for lat, lon in e.geometry]), e.width_m)
             for e in (graph.edges if graph else []) if e.road_class not in MAIN and e.width_source]
    surveyed = unary_union([g.buffer(0.8) for g, _ in lanes])
    asphalt, core, walks, marks, axes, ranks, named = [], [], [], [], [], [], []
    driven = [r for r in rows["segment"] if r["subtype"] == "road" and r["class"] not in
              ("footway", "path", "steps", "pedestrian", "cycleway", "track")]
    measured: dict[str, list[tuple[float, float]]] = {}
    for r in driven:
        g = geom(r)
        if r["class"] not in ALLEY and g.intersects(window):
            gap = corridor(g)
            if gap:
                measured.setdefault(name(r) or r["id"], []).append((gap, g.length))

    def typical(v):  # trung vị theo chiều dài, để cả phố rộng đều nhau
        v, half_ = sorted(v), sum(n for _, n in v) / 2
        return next(a for i, (a, _) in enumerate(v) if sum(n for _, n in v[:i + 1]) >= half_)

    gaps = {k: typical(v) for k, v in measured.items()}
    for r in driven:
        g = geom(r)
        if not g.intersects(world):
            continue
        w = CLASS_DEFAULTS.get(r["class"], DEFAULT_CLASS)[0]
        w = {"service": 3.5, "residential": 5.0, "secondary": 9.0, "tertiary": 7.0}.get(r["class"], w)
        rank = 2 if r["class"] in MAIN else 0 if r["class"] in ALLEY else 1
        gap = gaps.get(name(r) or r["id"])
        side = WALK if rank == 2 else 1.2
        if rank and gap:  # phố có nhà hai bên: rộng theo khoảng hở đo được thay vì theo cấp đường
            w = min(max(gap * PAVED, 6.0), 18.0) if rank == 2 else min(max(gap * PAVED, 3.0), 7.5)
            side = min(max((gap - w) / 2, side), 6.0)
        # Đoạn đã khảo sát thì vẽ theo bề rộng của nó ở dưới, phần còn lại theo cấp đường.
        asphalt.append((g if rank == 2 else g.difference(surveyed)).buffer(w / 2, quad_segs=4))
        if g.intersects(window):
            core.append(g.buffer(min(w / 2, LANE), quad_segs=4))
        if rank:
            walks.append(g.buffer(w / 2 + side, quad_segs=4))
        if g.intersects(window):
            axes.append(g)
            ranks.append((rank, w))
            if rank == 2:
                marks.append([round(w * 10), dm(g.simplify(0.2).coords)])
            named.append((name(r), rank, g))
    asphalt += [g.buffer(w / 2, quad_segs=4) for g, w in lanes]
    core = unary_union(core + [g.buffer(min(w / 2, LANE), quad_segs=4) for g, w in lanes])
    on_core = shapely.prepared.prep(core)
    full = unary_union(asphalt).intersection(world).difference(water)
    # Lòng đường không được ăn vào nhà: dấu nhà đã đối chiếu với ảnh, còn bề rộng đường chỉ là ước lượng.
    shapely.prepare(full)
    block = near_homes.geometries[shapely.intersects(full, near_homes.geometries)]
    full = full.difference(unary_union(block))
    road = unary_union([full, core.intersection(world).difference(water)])
    walk = unary_union(walks).intersection(world).difference(water).difference(road)
    if not named:
        raise ValueError("Vùng này không có đường cho xe chạy")
    title = area.street or main_street(named, window)
    street = [g for n, _, g in named if n == title] if title else [max(axes, key=lambda g: g.length)]
    if not street:
        raise ValueError(f"Không thấy {area.street} trong vùng này")
    line = linemerge(street) if len(street) > 1 else street[0]
    line = line if isinstance(line, LineString) else max(line.geoms, key=lambda g: g.length)
    if line.coords[0][1] > line.coords[-1][1]:
        line = line.reverse()

    green = unary_union([geom(r).buffer(0) for r in rows["use"] if r["class"] in ("grass", "park", "pitch")
                         and "Polygon" in geom(r).geom_type]).intersection(world)
    shore = water.intersection(window.buffer(20)).buffer(9).intersection(window)  # dải cỏ quanh hồ, minh họa
    green = unary_union([green, shore]).difference(unary_union([water, road, walk]))
    for g in (water, window, road):
        shapely.prepare(g)  # hỏi đi hỏi lại nhiều lần
    near = window.buffer(250, join_style="mitre")  # ngoài vùng này chỉ còn lòng đường và mặt đất lót
    walk, green = walk.intersection(near), green.intersection(near)
    land = near.difference(unary_union([water, road, walk, green]))

    axis_tree, axis_arr = STRtree(axes), np.array(axes, dtype=object)
    half, weight = np.array([w / 2 for _, w in ranks]), np.array([(1.6, 1.25, 1.0)[k] for k, _ in ranks])

    def front(poly) -> tuple[int, int]:
        """Cạnh mặt tiền: cạnh quay ra con đường gần nhất, ưu tiên đường lớn. Trả về (chỉ số cạnh, hạng đường)."""
        pts = shapely.get_coordinates(poly.exterior)
        c, reach = poly.centroid, 45 + math.sqrt(poly.area)
        near = axis_tree.query(box(c.x - reach, c.y - reach, c.x + reach, c.y + reach))
        step = np.diff(pts, axis=0)
        ln = np.hypot(step[:, 0], step[:, 1])
        sides = np.flatnonzero(ln >= 2.4)
        if not len(near) or not len(sides):
            return -1, 0
        mid = (pts[sides] + pts[sides + 1]) / 2
        out = mid + step[sides][:, ::-1] * (2, -2) / ln[sides, None]
        lines = axis_arr[near][:, None]
        d = shapely.distance(lines, shapely.points(mid))
        faces = shapely.distance(lines, shapely.points(out)) < d - 1.2
        score = np.where(faces, (d - half[near, None]) * weight[near, None], np.inf)
        if not score.min() < 60:
            return -1, 0
        return min((int(sides[j]), ranks[near[k]][0]) for k, j in np.argwhere(score == score.min()))

    def row_houses(poly, i):
        """Chia dấu nhà rộng theo mặt phố thành các căn nhà ống bề ngang chừng 4,6 m."""
        pts = list(poly.exterior.coords)
        a, b = pts[i], pts[i + 1]
        ln = math.dist(a, b)
        n = round(ln / 4.6)
        ux, uy = (b[0] - a[0]) / ln, (b[1] - a[1]) / ln
        strips = []
        for k in range(n):
            s0, s1 = (-60 if k == 0 else ln * k / n), (ln + 60 if k == n - 1 else ln * (k + 1) / n)
            strips.append([(a[0] + ux * s + uy * t, a[1] + uy * s - ux * t) for s, t in
                           ((s0, 5), (s1, 5), (s1, -90), (s0, -90))])
        return [p for g in shapely.intersection(poly, shapely.polygons(strips)) for p in polys(g) if p.area > 9]

    # Công trình được ghi tên: do địa bàn chỉ định, hoặc các nhà có tên lớn nhất trong vùng quét
    titles = area.landmarks
    if titles is None:
        size: dict[str, float] = {}
        for r, g in zip(homes, solid):
            if name(r) and len(name(r)) <= 40 and window.contains(g.centroid):
                size[name(r)] = max(size.get(name(r), 0), g.area)
        titles = {n: n for n in sorted(size, key=lambda n: (-size[n], n))[:6] if size[n] > 150}

    # Nhà
    buildings, names, shapes, filled, ring_boxes = [], [], [], [], []

    def add(poly, height, estimated, label, seed):
        poly = biggest(poly.simplify(0.3))
        if poly is None or len(poly.exterior.coords) < 4 or poly.area < 8:
            return
        poly = shapely.geometry.polygon.orient(poly)
        poly = Polygon([(round(x, 1), round(y, 1)) for x, y in poly.exterior.coords])
        i, rank = front(poly)
        if height is None:
            u, a = chance(seed), poly.area
            lo, hi = ((1, 2) if a < 30 else (1, 4) if a < 120 else (2, 4) if a < 500 else (2, 4)) if rank == 0 else \
                ((1, 3) if a < 30 else (2, 5) if a < 160 else (3, 5)) if rank == 1 else \
                ((2, 4) if a < 30 else (3, 6) if a < 160 else (4, 8) if a < 700 else (3, 5))
            height = (lo + int(u * (hi - lo + 1))) * FLOOR
        if label and label not in names:
            names.append(label)
        flat = ring(poly.exterior.coords)
        if len(flat) != 2 * (len(poly.exterior.coords) - 1):
            i = -1  # có đỉnh trùng sau khi làm tròn, chỉ số cạnh không còn đúng
        buildings.append([round(height * 10), int(estimated), names.index(label) + 1 if label else 0, i, rank, flat])
        shapes.append(poly)
        filled.append(seed.startswith("r"))  # dựng theo lưới vệ tinh, xem satellite.merge

    # Cắt nhà khỏi lòng đường: chỉ so với phần đường quanh đó, nhanh hơn nhiều so với cả mạng đường
    pieces = {}

    def core_near(g):
        x0, y0, x1, y1 = g.bounds
        cell = int(x0 // 100), int(y0 // 100)
        reach = 100 + 100 * math.ceil(max(x1 - x0, y1 - y0) / 100)
        if (*cell, reach) not in pieces:
            x, y = cell[0] * 100, cell[1] * 100
            pieces[*cell, reach] = core.intersection(box(x - 1, y - 1, x + reach + 1, y + reach + 1))
        return pieces[*cell, reach]

    tall = sat.read(solid)[1] if sat else np.full(len(solid), np.nan)
    for r, g, c, size_, ok, near_, up in zip(homes, solid, middle, sizes, keep, inside, tall.tolist()):
        if not ok:
            continue
        if not near_:
            if size_ > 60 and max(abs(c.x), abs(c.y)) < RING:
                q = list(g.minimum_rotated_rectangle.exterior.coords)
                w, d = math.dist(q[0], q[1]), math.dist(q[1], q[2])
                ring_boxes.append([round(c.x), round(c.y), round(w), round(d),
                                   round(math.degrees(math.atan2(q[1][1] - q[0][1], q[1][0] - q[0][0]))),
                                   round(up if up >= LOW else (2 + int(chance(r["id"]) * 4)) * FLOOR)])
            continue
        clipped = biggest(g.difference(core_near(g))) if on_core.intersects(g) else g
        if clipped is None or clipped.area < 0.45 * g.area:
            continue  # dấu nhà nằm gần hết trong lòng đường: lỗi nhận dạng từ ảnh vệ tinh
        label = name(r) if name(r) in titles else ""
        floors = r["num_floors"] or area.floors.get(name(r))
        if r["height"] or floors:
            add(clipped, r["height"] or floors * FLOOR, False, label, r["id"])
            continue
        poly = shapely.geometry.polygon.orient(clipped.simplify(0.4))
        i, rank = front(poly) if isinstance(poly, Polygon) else (-1, 0)
        if not label and i >= 0 and poly.area < 1400:
            pts = list(poly.exterior.coords)
            if math.dist(pts[i], pts[i + 1]) > (8.5 if rank else 11):
                for k, p in enumerate(row_houses(poly, i)):
                    add(p, None, True, "", f"{r['id']}{k}")
                continue
        add(clipped, None if g.area < 2500 else 3 * FLOOR, True, label, r["id"])

    # Chiều cao đo từ ảnh, từng căn một; số ghi trên bản đồ vẫn được ưu tiên
    if sat:
        for b, up in zip(buildings, sat.read(np.array(shapes, dtype=object))[1].tolist()):
            if b[1] and up >= LOW:
                b[:2] = [round(up * 10), 2]
        final, drawn = np.array(shapes, dtype=object), ~np.array(filled, bool)
        checked |= {"before": sat.match(final[drawn], WINDOW), "after": sat.match(final, WINDOW)}

    # Biển hiệu: cửa hàng có thật dọc Hàm Nghi, gắn vào nhà mặt phố gần nhất
    tree_of, signs, taken = STRtree(shapes), [], set()
    fronting = [k for k, b in enumerate(buildings) if b[3] >= 0 and b[4] == 2 and line.distance(shapes[k]) < 14]
    for r in sorted(rows["place"], key=lambda r: (-r["confidence"], r["id"])):
        p, text = geom(r), sign_text(name(r))
        if r["confidence"] < 0.7 or not text or line.distance(p) > 30 or r["operating_status"] == "permanently_closed" \
                or r["basic_category"] in ("lake", "historic_site") or text in {t for _, t in signs}:
            continue
        free_ = [k for k in fronting if k not in taken]
        k = min(free_, key=lambda k: shapes[k].distance(p), default=None)
        if k is not None and shapes[k].distance(p) < 25:
            taken.add(k)
            signs.append([k, text])

    # Đèn dọc các phố lớn. Không có bản đồ tán lá thì cây dọc phố, trong công viên và quanh hồ cũng là minh họa.
    trees, lamps = [], []

    def free(p, gap):
        return not (road.distance(p) < 0.6 or water.distance(p) < 1.2
                    or any(shapes[k].distance(p) < gap for k in tree_of.query(p.buffer(gap))))

    for g, (rank, w) in zip(axes, ranks):
        if rank < 2:
            continue
        for side in (1, -1):
            d, i = 5.0, 0
            while d < g.length:
                a, b = g.interpolate(d), g.interpolate(min(d + 0.5, g.length))
                n = math.hypot(b.x - a.x, b.y - a.y) or 1
                off = side * (w / 2 + 1.1)
                p = Point(a.x - (b.y - a.y) / n * off, a.y + (b.x - a.x) / n * off)
                if window.contains(p) and free(p, 0.4 if i % 3 == 0 else 1.3):
                    if i % 3 == 0:
                        lamps.append([round(p.x * 10), round(p.y * 10)])
                    elif not crowns:
                        trees.append([round(p.x * 10), round(p.y * 10)])
                d, i = d + 10, i + 1
    x0, y0, x1, y1 = WINDOW
    park, step = shapely.prepared.prep(green), 11
    rim = road.boundary if crowns else None
    shapely.prepare(road)
    for x, y, h, r in crowns or []:
        p = Point(x, y)
        if road.contains(p):  # tán vươn ra đường: gốc cây nằm ở mép đường gần nhất
            edge = shapely.ops.nearest_points(rim, p)[0]
            d = edge.distance(p)
            p = Point(edge.x + (edge.x - x) / d * 0.7, edge.y + (edge.y - y) / d * 0.7) if 0 < d < r else None
        if p is not None and not water.contains(p) and free(p, 0.3):
            trees.append([round(p.x * 10), round(p.y * 10), round(h * 10), round(r * 10)])
    for ix in range(int(x0), int(x1), step) if not crowns else ():
        for iy in range(int(y0), int(y1), step):
            p = Point(ix + chance((ix, iy), 1) * 9, iy + chance((ix, iy), 2) * 9)
            if chance((ix, iy), 3) < 0.75 and park.contains(p) and free(p, 2):
                trees.append([round(p.x * 10), round(p.y * 10)])

    marks3 = []
    for raw, shown in titles.items():
        k = [j for j, b in enumerate(buildings) if raw in names and b[2] == names.index(raw) + 1]
        if not k:
            continue  # dấu nhà có tên bị bỏ vì nằm trong lòng đường
        c = shapes[k[0]].representative_point()
        marks3.append({"name": shown, "at": [round(c.x * 10), round(c.y * 10), buildings[k[0]][0]]})
    inside = {m: g.intersection(window) for m, g in lakes if m}
    big = sorted((m for m in inside if inside[m].area > 1500), key=lambda m: (-inside[m].area, m))[:3]
    for n in big if area.lakes is None else area.lakes:
        c = (next(g for m, g in lakes if m == n) if area.lakes else inside[n]).representative_point()
        marks3.append({"name": n, "at": [round(c.x * 10), round(c.y * 10), 0]})

    return {
        "meta": {"street": title, "origin": ORIGIN, "k": [round(KX, 2), KY], "window": WINDOW, "release": release,
                 "buildings": len(buildings), "known": sum(b[1] == 0 for b in buildings),
                 "measured": sum(b[1] == 2 for b in buildings),
                 "trees": "canopy" if crowns else "drawn", "check": checked, "signs": len(signs),
                 "attribution": "© OpenStreetMap contributors, Microsoft, Google Open Buildings, Meta, "
                                "Overture Maps Foundation, VIDA"},
        "street": [[round(x * 10), round(y * 10)] for x, y in line.simplify(0.2).coords],
        "road": pack(road, 0.3), "walk": pack(walk), "green": pack(green, 0.4), "land": pack(land),
        "ground": pack(world.difference(water)),  # lót dưới cùng, che khe hở giữa các mảng
        "water": pack(water, 0.5), "marks": marks,
        "names": [titles[n] for n in names], "buildings": buildings, "ring": ring_boxes, "signs": signs,
        "trees": trees, "lamps": lamps, "landmarks": marks3,
    }


def main() -> None:
    with ThreadPoolExecutor(len(LAYERS)) as ex:
        data = dict(zip(LAYERS, ex.map(lambda k: fetch_rows(k, HAM_NGHI_BBOX, RELEASE), LAYERS.values())))
    for r in data["building"]:
        r["dataset"] = r["sources"][0]["dataset"]
    area = HAM_NGHI
    data["google"] = satellite.fetch_google(satellite.around(area.origin, area.k, RING))
    homes = footprints(data, area, satellite.fetch_raster(area.origin, area.k, RING + 50))
    crowns = satellite.fetch_crowns(area.origin, area.k, area.window)
    scene = build(data, area, graph=load_graph("danang-hamnghi"), homes=homes, crowns=crowns)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(scene, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    scene["meta"]["check"].pop("seen", None)
    print(scene["meta"], {k: len(v) for k, v in scene.items()}, f"{OUT.stat().st_size / 1e3:.0f} KB → {OUT}")


if __name__ == "__main__":
    main()
