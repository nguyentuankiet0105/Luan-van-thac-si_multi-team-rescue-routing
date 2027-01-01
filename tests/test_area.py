"""Địa bàn do người dùng chọn: dựng cảnh, mạng đường và kế hoạch bằng đúng mã mà trình duyệt chạy."""
import json
import re
from pathlib import Path

import pytest

from research_core.roadgraph.graph import haversine_m, load_graph

pytest.importorskip("shapely")
from scripts import area  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
LAT, LON = 16.4637, 107.5905


def _town(blocks=5, step=0.0022):
    """Khu phố bàn cờ nhỏ theo khuôn Overture: đường, vài căn nhà, không có hồ, cây hay cửa hàng."""
    from shapely import wkb
    from shapely.geometry import LineString, box

    def row(i, g, **k):
        x0, y0, x1, y1 = g.bounds
        return {"id": f"{i:04}", "geometry": wkb.dumps(g), "names": None, "class": None,
                "bbox": {"xmin": x0, "ymin": y0, "xmax": x1, "ymax": y1}} | k

    at = [(k - (blocks - 1) / 2) * step for k in range(blocks)]
    share = [k / (blocks - 1) for k in range(blocks)]
    roads = []
    for i, a in enumerate(at):
        for name, line, cid in (
            (f"Ngang {i}", [(LON + b, LAT + a) for b in at], [f"{j}-{i}" for j in range(blocks)]),
            (f"Dọc {i}", [(LON + a, LAT + b) for b in at], [f"{i}-{j}" for j in range(blocks)]),
        ):
            roads.append(row(len(roads), LineString(line), names={"primary": name}, subtype="road", road_flags=None,
                             connectors=[{"connector_id": c, "at": t} for c, t in zip(cid, share)],
                             **{"class": "secondary" if i == 2 else "residential"}))
    houses = [row(100 + k, box(x, LAT + 0.0002, x + 0.0001, LAT + 0.0003), height=None, num_floors=None)
              for k, x in enumerate(LON - 0.003 + 0.0002 * j for j in range(20))]
    return {"segment": roads, "building": houses, "water": [], "use": [], "place": []}


@pytest.fixture(scope="module")
def town():
    return area.make_place(_town(), LAT, LON, 1200, "Khu thử", "thử", "khu-thu", area.GivenTiles({}))


def test_place_without_lakes_shops_or_landmarks(town):
    meta = town["scene"]["meta"]
    assert meta["name"] == "Khu thử" and meta["street"] in {"Ngang 2", "Dọc 2"} and meta["buildings"] >= 20
    assert town["scene"]["landmarks"] == [] and town["scene"]["water"] == []
    assert len(town["graph"]["edges"]) >= 36
    json.dumps(town, allow_nan=False)


def test_tiny_holes_never_reach_the_browser():
    """Lỗ co lại còn một điểm sau khi làm tròn từng làm hỏng cả cảnh 3D ở một khu 2 km."""
    from shapely import wkb
    from shapely.geometry import Point

    rows = _town()
    lake = Point(LON + 0.0011, LAT + 0.0011).buffer(0.0006) - Point(LON + 0.0011, LAT + 0.0011).buffer(2e-7)
    x0, y0, x1, y1 = lake.bounds
    rows["water"] = [{"id": "ho", "geometry": wkb.dumps(lake), "names": None, "subtype": "lake", "class": "lake",
                      "bbox": {"xmin": x0, "ymin": y0, "xmax": x1, "ymax": y1}}]
    scene = area.make_place(rows, LAT, LON, 1200, "Khu thử", "thử", "khu-thu", area.GivenTiles({}))["scene"]
    assert scene["water"]
    layers = [scene[k] for k in ("road", "walk", "green", "land", "ground", "water")]
    assert all(len(ring) >= 6 for layer in layers for p in layer for ring in p)


def test_place_is_surveyed_like_ham_nghi(town):
    assert all("clearance_m" in e and e["width_source"] in {"map", "class"} for e in town["graph"]["edges"])
    assert not any(e.get("wall_m") for e in town["graph"]["edges"])  # nhà chỉ ở một bên đường thì không tự bịa số đo
    run = area.make_plan(town["graph"], {"simulate": False, "vehicles": ["pickup"]})["run"]
    assert run["access"] == {} and len(run["fleet"]["fleets"]) == 6  # đường rộng cả, không đoạn nào hạn chế xe


def test_plan_uses_what_the_user_entered(town):
    out = area.make_plan(town["graph"], {
        "simulate": False, "vehicles": ["pickup", "motorbike"],
        "sites": [{"lat": LAT, "lon": LON, "people": 9}, {"lat": LAT, "lon": LON, "people": 2}],
        "stations": [{"lat": LAT + 0.0022, "lon": LON}],
        "reports": [{"lat": LAT, "lon": LON + 0.0011, "kind": "flood_m", "level": 1.5}]})
    run = out["run"]
    assert [(s["people"], s["source"]) for s in run["sites"]] == [(11, "user")]
    assert len(run["stations"]) == 1 and len(run["epochs"]) == 1
    wet = [e for e in run["epochs"][0]["edges"].values() if e["h"].get("flood_m")]
    assert [e["h"]["flood_m"] for e in wet] == [1.5] and wet[0]["s"]["motorbike"] == "BLOCKED"
    assert run["epochs"][0]["algorithms"]["mmas_warm"]["plans"][0]["obj"][2] == 0


def test_urgency_from_messages_reaches_the_rehearsal(town):
    at = {"lat": LAT, "lon": LON}
    run = area.make_plan(town["graph"], {"sites": [at | {"people": 1}, at | {"people": 2, "urgency": 2}]})["run"]
    assert [(s["people"], s["urgency"], s["deadline"]) for s in run["sites"]] == [(3, 2, 25.0)]
    got = area.make_field(town["graph"], run, {"info": "uav", "uavs": 2, "find": "camera", "urgent": True})
    assert got["metrics"]["people"] == 3 and got["metrics"]["due"] == 3


def test_photos_go_where_gps_says_and_the_rest_is_marked_simulated():
    g = load_graph("danang-hamnghi")
    lat, lon = g.midpoint(120)
    shot = {"width": 640, "height": 480, "seen": 0.3, "blocked": 0.9, "detections": []}
    photos = [shot | {"file": "co-gps", "lat": lat, "lon": lon}, shot | {"file": "khong-gps"},
              shot | {"file": "noi-khac", "lat": 10.0, "lon": 106.0}]
    out = area.make_plan(g.to_dict(), {"simulate": False}, photos)
    images = {i["file"]: i for i in out["uav"]["images"]}
    assert out["uav"]["outside"] == ["noi-khac"] and set(images) == {"co-gps", "khong-gps"}
    pose = images["co-gps"]["pose"]
    assert not pose["simulated"] and haversine_m((pose["lat"], pose["lon"]), (lat, lon)) < 1
    assert images["khong-gps"]["pose"]["simulated"]
    first = out["run"]["epochs"][0]["edges"]
    assert all(first[i["edge"] if i["edge"] in first else str(i["edge"])]["h"]["debris"] == 0.9
               for i in images.values())


@pytest.mark.parametrize("options", [
    {"sites": [{"lat": 0, "lon": 0, "people": 1}]}, {"stations": [{"lat": 0, "lon": 0}]},
    {"reports": [{"lat": 0, "lon": 0, "kind": "fire", "level": 1}]}])
def test_far_away_marks_are_refused(town, options):
    with pytest.raises(area.AreaError):
        area.make_plan(town["graph"], options)


def test_place_with_no_roads_is_refused():
    with pytest.raises(area.AreaError):
        area.make_place({k: [] for k in _town()}, LAT, LON, 1200, "x", "x", "x", area.GivenTiles({}))


def test_browser_loads_every_column_the_builder_reads():
    """Trình duyệt chỉ tải các cột khai trong overture.ts; thiếu cột thì cảnh dựng trên web sẽ hỏng."""
    source = "".join((ROOT / f"scripts/{f}.py").read_text(encoding="utf-8") for f in ("build_scene3d", "satellite"))
    loader = (ROOT / "apps/web/lib/area/overture.ts").read_text(encoding="utf-8")
    used = set(re.findall(r'\br\["(\w+)"\]', source)) - {"shape", "dataset"} | {"sources"}
    assert used and used <= set(re.findall(r'"(\w+)"', loader))
