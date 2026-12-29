"""Dựng dữ liệu cảnh 3D đường Bạch Đằng, Đà Nẵng cho trang "Phố 3D".

Chạy: python scripts/build_street3d.py   (cần mạng, extra [data])

Vị trí nhà, đường, bờ sông là dữ liệu thật (OpenStreetMap, Microsoft, Google qua Overture Maps). Nhà nào nguồn
không ghi chiều cao thì được ước lượng theo diện tích và đánh dấu. Cây, đèn và bồn nước chỉ để minh họa.
Tọa độ trong file: x hướng đông, y hướng bắc, gốc tại ORIGIN, đơn vị decimet.
"""
from __future__ import annotations

import json
import math
import zlib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from research_core.domain.models import VEHICLES, Hazard, VehicleType
from research_core.expert.engine import ExpertSystem
from research_core.roadgraph.graph import CLASS_DEFAULTS, DEFAULT_CLASS
from research_core.roadgraph.overture import fetch_rows

RELEASE = "2026-12-16.0"
OUT = Path(__file__).resolve().parents[1] / "apps" / "web" / "public" / "street3d" / "bach-dang.json"
STREET = "Đường Bạch Đằng"
ORIGIN = (108.2245, 16.066)  # (lon, lat)
BBOX = (108.2205, 16.0575, 108.2332, 16.0745)
WINDOW = (-420, -900, 900, 900)  # vùng có nhà, mét: (tây, nam, đông, bắc)
FAR = 2600  # mặt đất kéo dài tới đây, phần xa chìm trong sương
SPAN = (-640, 800)  # đoạn phố được dựng, theo trục bắc nam
WALK = 3.0  # bề rộng vỉa hè giả định, mét
STREET_WIDTH = 11.0  # bề rộng lòng đường Bạch Đằng, giả định ba làn
FLOOR = 3.4
LAYERS = {"segment": "transportation/type=segment", "building": "buildings/type=building",
          "part": "buildings/type=building_part", "water": "base/type=water", "use": "base/type=land_use"}
KX, KY = math.cos(math.radians(ORIGIN[1])) * 111320, 110650
FLOOD_STEP = 0.05
FLOOD_MAX = 2.0


def flood_table() -> dict:
    """Kết luận của hệ chuyên gia cho từng mức ngập, để web không phải chép lại luật."""
    es, (width, _) = ExpertSystem(), CLASS_DEFAULTS["primary"]
    depths = [round(i * FLOOD_STEP, 2) for i in range(round(FLOOD_MAX / FLOOD_STEP) + 1)]
    out = {}
    for v in (VehicleType.HEAVY, VehicleType.PICKUP, VehicleType.MOTORBIKE, VehicleType.BOAT):
        got = [es.evaluate(Hazard(flood_m=d), VEHICLES[v], width, 0.0) for d in depths]
        out[v.value] = {"label": VEHICLES[v].label, "kmh": VEHICLES[v].max_speed_kmh,
                        "states": [g.state.value for g in got], "speed": [round(g.speed, 2) for g in got]}
    return {"step": FLOOD_STEP, "vehicles": out}


def build(rows: dict[str, list[dict]]) -> dict:
    import shapely
    from shapely import wkb
    from shapely.geometry import LineString, Point, Polygon, box
    from shapely.ops import linemerge, unary_union
    from shapely.strtree import STRtree

    def geom(r):
        return shapely.transform(wkb.loads(r["geometry"]), lambda a: (a - ORIGIN) * (KX, KY))

    def polys(g):
        return [p for p in getattr(g, "geoms", [g]) if isinstance(p, Polygon) and p.area > 0.5]

    def biggest(g):
        return max(polys(g), key=lambda p: p.area, default=None)

    def ring(coords):
        pts = [(round(x * 10), round(y * 10)) for x, y in coords][:-1]
        return [v for i, p in enumerate(pts) if p != pts[i - 1] for v in p]

    def pack(g, tol=0.15):
        return [[ring(r.coords) for r in (p.exterior, *p.interiors)] for p in polys(g.simplify(tol))]

    def name(r):
        return (r["names"] or {}).get("primary") or ""

    def chance(i, salt=0):  # giả ngẫu nhiên, chạy lại cho cùng kết quả
        return zlib.crc32(f"{i}:{salt}".encode()) / 2**32

    window, world = box(*WINDOW), box(-FAR, -FAR, FAR, FAR)
    water = unary_union([geom(r).buffer(0) for r in rows["water"]
                         if r["class"] in ("river", "bay", "ocean", "water", "pond")
                         and "Polygon" in geom(r).geom_type]).intersection(world)

    # Đường: hợp các vùng đệm quanh tim đường. Cầu dựng riêng vì nằm trên cao.
    asphalt, walks, bridges, street, sides = [], [], {}, [], []
    for r in rows["segment"]:
        if r["subtype"] != "road" or r["class"] in ("footway", "path", "steps", "pedestrian", "cycleway", "track"):
            continue
        g = geom(r)
        flags = {v for f in r["road_flags"] or [] for v in f["values"] or []}
        if "is_bridge" in flags:
            bridges.setdefault(name(r), []).append(g)
            continue
        w = STREET_WIDTH if name(r) == STREET else CLASS_DEFAULTS.get(r["class"], DEFAULT_CLASS)[0]
        w = {"service": 3.5, "residential": min(w, 5.0)}.get(r["class"], w)
        asphalt.append(g.buffer(w / 2, quad_segs=4))
        if r["class"] != "service":
            walks.append(g.buffer(w / 2 + (WALK if r["class"] != "residential" else 1.2), quad_segs=4))
        if name(r) == STREET:
            street.append(g)
        elif r["class"] in ("primary", "secondary") and g.intersects(window):
            sides.append((g, w))
    road = unary_union(asphalt).intersection(world).difference(water)
    walk = unary_union(walks).intersection(world).difference(water).difference(road)
    line = linemerge(street).intersection(box(-400, SPAN[0], 400, SPAN[1]))
    line = line if isinstance(line, LineString) else max(line.geoms, key=lambda g: g.length)
    if line.coords[0][1] > line.coords[-1][1]:
        line = line.reverse()  # đường một chiều, chạy từ nam lên bắc

    green = unary_union([geom(r).buffer(0) for r in rows["use"] if r["class"] in ("grass", "park")
                         and "Polygon" in geom(r).geom_type]).intersection(window)
    green = green.difference(unary_union([water, road, walk]))
    land = world.difference(unary_union([water, road, walk, green]))

    # Nhà
    parts = [(geom(r), r) for r in rows["part"] if r["height"] or r["num_floors"]]
    buildings, names, shapes, tanks = [], [], [], []

    def add(poly, height, estimated, label):
        poly = biggest(poly.simplify(0.3))
        if poly is None or len(poly.exterior.coords) < 4:
            return
        poly = shapely.geometry.polygon.orient(poly)
        if label and label not in names:
            names.append(label)
        buildings.append([round(height * 10), int(estimated), names.index(label) + 1 if label else 0,
                          ring(poly.exterior.coords)])
        shapes.append(poly)
        c = poly.representative_point()
        if estimated and 35 < poly.area < 260 and chance(len(shapes), 3) < 0.55 and line.distance(c) < 260:
            tanks.append([round(c.x * 10), round(c.y * 10), round(height * 10)])

    for r in sorted(rows["building"], key=lambda r: r["id"]):
        g = biggest(geom(r).buffer(0))
        if g is None or g.area < 12 or not window.contains(g.centroid) or water.contains(g.centroid):
            continue
        clipped = biggest(g.difference(road))
        if clipped is None or clipped.area < 0.45 * g.area:
            continue  # dấu nhà nằm gần hết trong lòng đường: lỗi nhận dạng từ ảnh vệ tinh
        if r["height"] or r["num_floors"]:
            h, est = r["height"] or r["num_floors"] * FLOOR, False
        else:
            a, u = g.area, chance(r["id"])
            lo, hi = (1, 3) if a < 40 else (2, 5) if a < 160 else (3, 7) if a < 500 else (2, 5)
            h, est = (lo + int(u * (hi - lo + 1))) * FLOOR, True
        add(clipped, h, est, name(r))
        for pg, pr in parts:  # khối tháp nằm trên khối đế
            if r["has_parts"] and g.buffer(3).contains(pg.centroid):
                add(biggest(pg), pr["height"] or pr["num_floors"] * FLOOR, False, name(r))

    # Cây và đèn dọc các phố lớn: vị trí minh họa, tránh nhà, lòng đường và sông
    tree_of, trees, lamps = STRtree(shapes), [], []

    def free(p, gap):
        return not (road.distance(p) < 0.6 or water.distance(p) < 1.2
                    or any(shapes[k].distance(p) < gap for k in tree_of.query(p.buffer(gap))))

    for g, w in [(line, STREET_WIDTH), *sides]:
        for ln in getattr(g, "geoms", [g]):
            for side in (1, -1):
                d, i = 4.0, 0
                while d < ln.length:
                    a, b = ln.interpolate(d), ln.interpolate(min(d + 0.5, ln.length))
                    n = math.hypot(b.x - a.x, b.y - a.y) or 1
                    off = side * (w / 2 + 1.3)
                    p = Point(a.x - (b.y - a.y) / n * off, a.y + (b.x - a.x) / n * off)
                    if window.contains(p) and free(p, 0.4 if i % 3 == 0 else 1.6):
                        (lamps if i % 3 == 0 else trees).append([round(p.x * 10), round(p.y * 10)])
                    d, i = d + 9, i + 1
    # Hàng cây thứ hai trên lối dạo ven sông
    d = 0.0
    while d < line.length:
        a, b = line.interpolate(d), line.interpolate(min(d + 0.5, line.length))
        n = math.hypot(b.x - a.x, b.y - a.y) or 1
        p = Point(a.x + (b.y - a.y) / n * 14, a.y - (b.x - a.x) / n * 14)
        if free(p, 2) and walk.distance(p) > 0.5:
            trees.append([round(p.x * 10), round(p.y * 10)])
        d += 10

    def bridge(label):
        """Tim cầu = trung bình các phần đường xe chạy, lấy mẫu theo trục đông tây."""
        gs = [linemerge(bridges[label])]
        gs = [p for g in gs for p in getattr(g, "geoms", [g])]
        x0, x1 = min(g.bounds[0] for g in gs), max(g.bounds[2] for g in gs)
        pts = []
        for i in range(41):
            x = x0 + (x1 - x0) * i / 40
            cuts = [g.intersection(LineString([(x, -9e3), (x, 9e3)])) for g in gs]
            ys = [c.y for c in cuts if c.geom_type == "Point"]
            if ys:
                pts.append([round(x * 10), round(sum(ys) / len(ys) * 10)])
        return pts

    def at(label):
        i = names.index(label) + 1
        k = [j for j, b in enumerate(buildings) if b[2] == i]
        top = max(k, key=lambda j: buildings[j][0])
        c = shapes[top].representative_point()
        return [round(c.x * 10), round(c.y * 10), buildings[top][0]]

    return {
        "meta": {"street": STREET, "origin": ORIGIN, "release": RELEASE, "length_m": round(line.length),
                 "buildings": len(buildings), "known": sum(1 - b[1] for b in buildings), "width_m": STREET_WIDTH,
                 "attribution": "© OpenStreetMap contributors, Microsoft, Google, Overture Maps Foundation"},
        "street": [[round(x * 10), round(y * 10)] for x, y in line.simplify(0.2).coords],
        "road": pack(road), "walk": pack(walk), "green": pack(green, 0.4), "land": pack(land),
        "ground": pack(world.difference(water)),  # lót dưới cùng, che khe hở giữa các mảng
        "water": pack(water, 0.5),
        "names": names, "buildings": buildings, "trees": trees, "lamps": lamps, "tanks": tanks,
        "bridges": {"rong": bridge("Cầu Rồng"), "han": bridge("Cầu Sông Hàn")},
        "landmarks": [{"name": t, "at": at(n)} for n, t in (
            ("Chợ Hàn", "Chợ Hàn"), ("Indochina Park Towers", "Indochina Riverside"),
            ("Courtyard Danang Han River", "Courtyard"), ("Hilton Da Nang", "Hilton"),
            ("Nhà thờ Chính tòa Đà Nẵng", "Nhà thờ Chính tòa"), ("VTV8", "VTV8"))],
        "flood": flood_table(),
    }


if __name__ == "__main__":
    with ThreadPoolExecutor(len(LAYERS)) as ex:
        data = dict(zip(LAYERS, ex.map(lambda k: fetch_rows(k, BBOX, RELEASE), LAYERS.values())))
    scene = build(data)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(scene, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(scene["meta"], f"{OUT.stat().st_size / 1e3:.0f} KB → {OUT}")
