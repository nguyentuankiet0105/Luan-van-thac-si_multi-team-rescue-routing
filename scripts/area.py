"""Dựng trọn một địa bàn cho Nhiệm vụ 3D: cảnh, mạng đường và kế hoạch cứu hộ.

Web nạp đúng file này bằng Pyodide để người dùng chọn khu khác ngay trong trình duyệt, nên nó chỉ được dùng thư viện
chuẩn, numpy, shapely và pyyaml. Chạy trên máy (cần mạng, extra [data]):

    python scripts/area.py 16.4637 107.5905 --name "Bờ nam sông Hương, Huế" --out hue.json

File tạo ra mở được bằng nút "Mở file địa bàn" trên web.
"""
from __future__ import annotations

import json
import math
from dataclasses import fields, replace

import shapely

try:
    from scripts import build_scene3d as scene3d
    from scripts import satellite
except ImportError:  # chạy thẳng: python scripts/area.py
    import build_scene3d as scene3d
    import satellite

from research_core.domain.models import NO_HAZARD, VEHICLES, Event, Hazard, Scenario, Team, VehicleType, VictimSite
from research_core.experiments.artifact import build_artifact
from research_core.experiments.field import DEADLINES
from research_core.experiments.replay import rehearse_run
from research_core.experiments.runner import SuiteConfig
from research_core.hazard.generator import ScenarioSpec, generate
from research_core.roadgraph.graph import RoadGraph, haversine_m
from research_core.roadgraph.overture import ALLEYS, TerrainTiles, overture_graph
from research_core.roadgraph.survey import survey
from research_core.uav.georef import CameraPose, footprint
from research_core.uav.pipeline import merge_observations, nearest_edge, simulate_poses

SCHEMA = 1
LOCAL = {"motorway", "trunk", "primary", "secondary", "tertiary", "unclassified", "residential", "living_street",
         "track"} | ALLEYS
PRUNE_M = 40  # bỏ ngõ cụt ngắn hơn mức này, như khu Hàm Nghi
MIN_NODES = 12
SNAP_M = 60.0  # điểm người dùng đặt cách đường xa hơn mức này thì báo lỗi thay vì tự dời đi
PHOTO_SNAP_M = 25.0  # GPS của UAV phổ thông lệch vài mét, nên rộng hơn ngưỡng của ảnh mô phỏng
FIELDS = {f.name for f in fields(Hazard)}


class AreaError(ValueError):
    """Lỗi người dùng tự sửa được; nội dung hiện nguyên văn trên web."""


class GivenTiles(TerrainTiles):
    """Độ cao từ các mảnh do trình duyệt tải sẵn: {"x/y": bytes RGBA 256 × 256}."""

    def __init__(self, tiles: dict[str, bytes], zoom: int = 13):
        super().__init__(zoom)
        self.tiles = tiles

    def load(self, x, y):
        px = self.tiles.get(f"{x}/{y}")
        if px is None:  # thiếu mảnh thì coi như bằng mực nước biển
            return lambda i, j: (128, 0, 0)
        return lambda i, j: px[(j * 256 + i) * 4:(j * 256 + i) * 4 + 3]


def read_rows(path: str) -> dict[str, list[dict]]:
    """Các dòng Overture do trình duyệt tải về; hình học là WKB viết dạng hex."""
    with open(path, encoding="utf-8") as f:
        rows = json.load(f)
    for r in (r for layer in rows.values() for r in layer):
        r["geometry"] = bytes.fromhex(r["geometry"])
    return rows


def spec_of(lat: float, lon: float, size_m: float) -> scene3d.Area:
    if not (-80 < lat < 80 and -180 <= lon <= 180):
        raise AreaError("Tọa độ không hợp lệ")
    h = round(min(max(size_m, 600), 2000) / 2)
    return scene3d.Area((lon, lat), (-h, -h, h, h), water=frozenset(scene3d.LAKE | {"canal", "lagoon", "reservoir"}))


def make_place(rows: dict[str, list[dict]], lat: float, lon: float, size_m: float, name: str, release: str,
               area_id: str, elevation=None, raster: dict | None = None) -> dict:
    """Dựng cảnh 3D và mạng đường từ dữ liệu Overture của vùng `spec_of(...).bbox`.

    `raster` là lưới vệ tinh (`satellite.fetch_raster`) và `rows["google"]` là dấu nhà Google, đều có thể thiếu.
    """
    area = spec_of(lat, lon, size_m)
    (kx, ky), (w, s, e, n) = area.k, area.window
    box = lon + w / kx, lat + s / ky, lon + e / kx, lat + n / ky
    roads = [r for r in rows["segment"] if r["subtype"] == "road"]
    try:
        graph = overture_graph(area_id, box, release, LOCAL, PRUNE_M, roads, elevation)
    except ValueError as x:
        raise AreaError("Khu này không có đường cho xe chạy. Hãy chọn chỗ khác.") from x
    if len(graph.nodes) < MIN_NODES:
        raise AreaError(f"Khu này chỉ có {len(graph.nodes)} giao lộ, quá ít để tìm tuyến. Hãy chọn chỗ khác "
                        "hoặc vùng rộng hơn.")
    homes = scene3d.footprints(rows, area, raster)
    near = shapely.box(w - 100, s - 100, e + 100, n + 100)
    walls = [r["shape"] for r in homes[0] if near.intersects(r["shape"])]
    graph = survey(graph, list(shapely.transform(walls, lambda a: a / (kx, ky) + (lon, lat))))
    scene = scene3d.build(rows, area, release, graph, homes)
    scene["meta"]["name"] = name
    return {"scene": scene, "graph": graph.to_dict()}


def _node(graph: RoadGraph, p: dict, what: str) -> int:
    d, i = min((haversine_m((p["lat"], p["lon"]), v[:2]), i) for i, v in enumerate(graph.nodes))
    e = nearest_edge(graph, (p["lat"], p["lon"]), SNAP_M)
    if e is None and d > SNAP_M:
        raise AreaError(f"{what} nằm quá xa đường. Hãy đặt sát một con đường trong khu.")
    if e is None:
        return i
    edge = graph.edges[e]
    return min((edge.u, edge.v), key=lambda k: haversine_m((p["lat"], p["lon"]), graph.nodes[k][:2]))


def _overlay(sc: Scenario, extra: dict[int, Hazard]) -> Scenario:
    """Chồng tình trạng đường do người dùng báo lên mọi mốc, lấy mức nặng hơn."""
    def worst(a: Hazard, b: Hazard) -> Hazard:
        return Hazard(**{k: max(getattr(a, k), getattr(b, k)) for k in FIELDS})

    events = []
    for i, ev in enumerate(sc.events):
        ids = set(ev.changes) | (set(extra) if i == 0 else set())
        changes = {e: worst(ev.changes.get(e, NO_HAZARD), extra.get(e, NO_HAZARD)) for e in sorted(ids)}
        events.append(replace(ev, changes=changes))
    return replace(sc, events=tuple(events))


def _teams(vehicles: list[str], bases: list[int], minutes: float) -> tuple[Team, ...]:
    out = []
    for k, v in enumerate(vehicles):
        cap = VEHICLES[VehicleType(v)]
        fuel = minutes / 60 * min(cap.max_speed_kmh, 30) * cap.fuel_per_km * .7  # như bộ sinh kịch bản
        out.append(Team(f"D{k + 1}", VehicleType(v), bases[k % len(bases)], minutes, round(fuel, 2)))
    return tuple(out)


def make_scenario(graph: RoadGraph, o: dict) -> tuple[Scenario, ScenarioSpec]:
    """Kịch bản từ lựa chọn của người dùng. Phần nào không khai thì bộ sinh có seed điền vào.

    `sites` [{lat, lon, people}], `stations` [{lat, lon}], `reports` [{lat, lon, kind, level}] là dữ liệu tự nhập;
    `simulate` = False thì không thêm bất kỳ nguy cơ mô phỏng nào.
    """
    vehicles, minutes = list(o.get("vehicles") or ("heavy", "pickup", "motorbike", "boat")), float(o.get("minutes", 65))
    n = min(int(o.get("n_sites", 16)), len(graph.nodes) // 2)
    spec = ScenarioSpec(graph.id, n, tuple(vehicles), o.get("intensity", "medium"), int(o.get("events", 2)),
                        float(o.get("gap", 15)), minutes, incidents=int(o.get("incidents", 2)))
    sc = generate(graph, spec, int(o.get("seed", 11)))
    if not o.get("simulate", True):
        sc = replace(sc, events=(Event(0.0, "Tình trạng đã nhập", {}, "user"),))
    if o.get("stations"):
        bases = list(dict.fromkeys(_node(graph, p, f"Trạm {i + 1}") for i, p in enumerate(o["stations"])))
        sc = replace(sc, teams=_teams(vehicles, bases, minutes), bases=tuple(bases))
    if o.get("sites"):
        people: dict[int, int] = {}
        urgency: dict[int, int] = {}  # vài tin cùng một chỗ thì lấy mức nặng nhất
        for i, p in enumerate(o["sites"]):
            v = _node(graph, p, f"Điểm cứu {i + 1}")
            people[v] = people.get(v, 0) + max(1, int(p.get("people", 1)))
            urgency[v] = max(urgency.get(v, 0), min(max(int(p.get("urgency") or 0), 0), 2))
        sc = replace(sc, sites=tuple(VictimSite(f"N{i + 1:02}", v, c, round(4 + min(c, 8) * 1.0, 1), "user",
                                                urgency[v], DEADLINES[urgency[v]])
                                     for i, (v, c) in enumerate(people.items())))
    extra: dict[int, Hazard] = {}
    for i, p in enumerate(o.get("reports") or ()):
        e = nearest_edge(graph, (p["lat"], p["lon"]), SNAP_M)
        if e is None or p["kind"] not in FIELDS:
            raise AreaError(f"Báo cáo đường {i + 1} nằm quá xa đường. Hãy đặt sát một con đường trong khu.")
        old = extra.get(e, NO_HAZARD)
        extra[e] = replace(old, **{p["kind"]: max(getattr(old, p["kind"]), float(p["level"]))})
    return (_overlay(sc, extra) if extra else sc), spec


def place_photos(graph: RoadGraph, sc: Scenario, photos: list[dict], seed: int) -> dict:
    """Gắn ảnh đã qua YOLO vào mạng đường.

    `photos`: [{file, width, height, seen, blocked, road_width_m?, detections, lat?, lon?, altitude?, heading?}].
    Ảnh có GPS được đặt đúng chỗ chụp; ảnh không có GPS được đặt mô phỏng vào đoạn đường còn trống và
    ghi rõ là mô phỏng.
    """
    loose = [p for p in photos if p.get("lat") is None]
    poses = iter(simulate_poses(graph, sc, len(loose), seed))
    images, debris, outside = [], {}, []
    for p in photos:
        if p.get("lat") is None:
            pose = next(poses, None)
        else:
            pose = CameraPose(p["lat"], p["lon"], p.get("altitude") or 55.0, p.get("heading") or 0.0, simulated=False)
        edge = pose and nearest_edge(graph, (pose.lat, pose.lon), PHOTO_SNAP_M)
        if edge is None:
            outside.append(p["file"])
            continue
        if p["blocked"] is not None and p["blocked"] > 0:
            debris[edge] = max(debris.get(edge, 0.0), round(p["blocked"], 2))
        images.append({"file": p["file"], "width": p["width"], "height": p["height"],
                       "pose": {"lat": pose.lat, "lon": pose.lon, "altitude_m": pose.altitude_m,
                                "heading_deg": pose.heading_deg, "simulated": pose.simulated},
                       "footprint": [[round(a, 6), round(b, 6)] for a, b in footprint(pose, p["width"], p["height"])],
                       "edge": edge, "road_seen": round(p["seen"], 3), "blocked": p["blocked"],
                       "road_width_m": p.get("road_width_m"), "detections": p["detections"]})
    return {"schema": 2, "graph": graph.id, "t_sim": 0, "images": images, "outside": outside,
            "debris": {str(e): v for e, v in sorted(debris.items())}}


def make_plan(graph: dict, options: dict, photos: list[dict] | None = None, name: str = "") -> dict:
    """Lập kế hoạch cho địa bàn đã dựng. Trả về {"run", "uav"} đúng khuôn mà web đang đọc."""
    g = RoadGraph.from_dict(graph)
    sc, spec = make_scenario(g, options)
    obs = place_photos(g, sc, photos, int(options.get("seed", 11))) if photos else None
    if obs and obs["debris"]:
        sc = merge_observations(sc, g, obs)
    cfg = SuiteConfig("plan", spec, iterations=int(options.get("iterations", 60)))
    run = build_artifact(g.id, name or g.id, cfg, sc, g, ("mmas_warm",))
    return {"run": run, "uav": obs}


def make_field(graph: dict, run: dict, options: dict) -> dict:
    """Diễn tập thực địa trên một kế hoạch đã có, xem `research_core.experiments.replay`."""
    return rehearse_run(RoadGraph.from_dict(graph), run, options)


def main() -> None:
    import argparse
    import re
    import unicodedata
    from concurrent.futures import ThreadPoolExecutor
    from pathlib import Path

    from research_core.roadgraph.overture import fetch_rows

    ap = argparse.ArgumentParser(description="Dựng một địa bàn mới thành một file mở được trên web")
    ap.add_argument("lat", type=float)
    ap.add_argument("lon", type=float)
    ap.add_argument("--name", required=True)
    ap.add_argument("--size", type=float, default=1400, help="cạnh vùng quét, mét")
    ap.add_argument("--release", default=scene3d.RELEASE, help="bản phát hành Overture Maps")
    ap.add_argument("--options", type=json.loads, default={}, help="JSON, xem make_scenario")
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    bbox = spec_of(a.lat, a.lon, a.size).bbox
    with ThreadPoolExecutor(5) as ex:
        rows = dict(zip(scene3d.LAYERS, ex.map(lambda k: fetch_rows(k, bbox, a.release), scene3d.LAYERS.values())))
    plain = unicodedata.normalize("NFD", a.name.replace("đ", "d").replace("Đ", "D"))
    area_id = re.sub(r"[^a-z0-9]+", "-", "".join(c for c in plain.lower() if not unicodedata.combining(c))).strip("-")
    for r in rows["building"]:
        r["dataset"] = r["sources"][0]["dataset"]
    spec = spec_of(a.lat, a.lon, a.size)
    rows["google"] = satellite.fetch_google(satellite.around(spec.origin, spec.k, scene3d.RING))
    raster = satellite.fetch_raster(spec.origin, spec.k, scene3d.RING + 50)
    place = make_place(rows, a.lat, a.lon, a.size, a.name, a.release, area_id, raster=raster)
    out = {"schema": SCHEMA, "id": area_id, "name": a.name, "center": [a.lat, a.lon], "size": a.size,
           "options": a.options, **place, **make_plan(place["graph"], a.options, None, a.name)}
    Path(a.out).write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    ep = out["run"]["epochs"]
    print(f"{len(place['graph']['nodes'])} nút, {len(place['graph']['edges'])} đoạn đường, "
          f"{place['scene']['meta']['buildings']} nhà, {len(ep)} mốc, {math.ceil(Path(a.out).stat().st_size / 1e6)} MB")


if __name__ == "__main__":
    main()
