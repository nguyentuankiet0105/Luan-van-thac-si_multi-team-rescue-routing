"""Đối chiếu dấu nhà với lưới vệ tinh: đưa về một khung, bỏ nhà không có thật, lấp chỗ thiếu, lấy chiều cao."""
import numpy as np
import pytest
import shapely

from scripts import build_scene3d as scene3d
from scripts import satellite

AREA = scene3d.Area((108.2, 16.06), (-150, -150, 150, 150))
REACH, NORTH, HEIGHT = 200, 5, 12


def _grid():
    """Các căn 10 × 10 m cách nhau 18 m."""
    return [shapely.box(x, y, x + 10, y + 10) for x in range(-140, 130, 18) for y in range(-140, 130, 18)]


def _raster(houses):
    """Lưới nhìn thấy đúng các nhà này nhưng bị lệch lên phía bắc NORTH mét, như lưới thật của Google."""
    zone, n = 49, 2 * REACH
    x0, y0 = (round(float(v)) for v in satellite.utm(*AREA.origin, zone))
    d = {"w": n, "h": n, "x0": x0 - REACH, "y0": y0 + REACH, "step": 1, "zone": zone,
         "presence": bytes(n * n), "height": bytes(n * n)}
    probe = satellite.Raster(d, AREA.origin, AREA.k)
    seen = np.zeros((n, n), np.uint8)
    for h in houses:
        x, y = np.meshgrid(np.arange(h.bounds[0], h.bounds[2], .5) + .25, np.arange(h.bounds[1], h.bounds[3], .5) + .25)
        seen[probe.index(x, y + NORTH)] = 200
    return d | {"presence": seen.tobytes(), "height": (seen // 200 * HEIGHT * 2).astype(np.uint8).tobytes()}


def _row(shape, i, dataset):
    back = shapely.transform(shape, lambda a: a / AREA.k + AREA.origin)
    return {"id": f"{dataset}{i}", "geometry": shapely.to_wkb(back), "names": None, "height": None, "num_floors": None,
            "dataset": dataset}


@pytest.fixture(scope="module")
def merged():
    houses = _grid()
    google, microsoft, missing = houses[:150], houses[150:-3], houses[-3:]
    ghost = shapely.box(-131, -131, -124, -123)  # nằm giữa các nhà, ảnh không thấy gì
    rows = {"google": [_row(g, i, "google") for i, g in enumerate([*google, ghost])],
            "building": [_row(shapely.affinity.translate(g, 3, 0), i, "Microsoft ML Buildings")
                         for i, g in enumerate(microsoft)]}
    out = satellite.merge(rows, AREA.origin, AREA.k, AREA.window, REACH,
                          sat := satellite.Raster(_raster(houses), AREA.origin, AREA.k))
    return *out, sat, missing


def test_sources_share_one_frame(merged):
    homes, stats, *_ = merged
    assert stats["shift"] == pytest.approx([0, -NORTH], abs=1)
    assert stats["microsoft_shift"] == pytest.approx([-3, 0], abs=1.5)


def test_ghosts_go_and_gaps_are_filled(merged):
    homes, stats, sat, missing = merged
    assert stats["ghost"] >= 1 and not any(h["shape"].contains(shapely.Point(-127.5, -127)) for h in homes)
    filled = [h["shape"] for h in homes if h["source"] == "raster"]
    assert len(filled) == stats["sources"]["raster"] >= len(missing)
    assert all(max(f.intersection(m).area for f in filled) > 60 for m in missing)
    after = sat.match(np.array([h["shape"] for h in homes], dtype=object), AREA.window)
    assert after["covered_near"] > .97 and after["right_near"] > .95


def test_heights_come_from_the_image(merged):
    homes, _, sat, _ = merged
    seen, height = sat.read(np.array([h["shape"] for h in homes], dtype=object))
    assert np.median(height) == HEIGHT and seen.min() > .25


def test_without_satellite_data_the_map_is_used_as_is():
    rows = {"building": [_row(g, i, "OpenStreetMap") for i, g in enumerate(_grid())]}
    homes, stats = satellite.merge(rows, AREA.origin, AREA.k, AREA.window, REACH, None)
    assert len(homes) == len(_grid()) and stats["year"] is None and "seen" not in stats


def test_grid_codes():
    # Tâm Đà Nẵng nằm trong ô 31424 mà Google dùng đặt tên thư mục
    assert satellite.s2_cell(16.0635, 108.2105) >> 44 in range(0x31420, 0x31428)
    assert satellite.utm(108.2105, 16.0635, 49) == pytest.approx((201540.914, 1777970.910), abs=.01)
