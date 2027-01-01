"""Dấu nhà và chiều cao nhà đối chiếu với ảnh vệ tinh, dùng khi dựng cảnh 3D.

Ba nguồn, đều cho phép dùng lại và dựng thành bản đồ khác (Google Maps thì không, xem docs/KIEN-TRUC.md):
- Google Open Buildings v3 (CC BY 4.0): dấu từng căn nhà tách từ ảnh vệ tinh nét 0,5 m, lấy từ bản gộp của VIDA (ODbL).
- Google Open Buildings 2.5D Temporal (CC BY 4.0), mốc 2023: lưới cho biết chỗ nào có nhà và nhà cao bao nhiêu.
  Nét thật của lưới khoảng 4 m, tác giả công bố chiều cao lệch trung bình 1,5 m (đo ở châu Âu, Mỹ, Nhật).
- Dấu nhà OpenStreetMap và Microsoft qua Overture Maps.

Trình duyệt tự tải hai nguồn của Google (apps/web/lib/area/satellite.ts) rồi gọi `merge` ở đây, nên file này chỉ dùng
thư viện chuẩn, numpy và shapely. Riêng `fetch_*` chạy trên máy.
"""
from __future__ import annotations

import base64
import json
import math
import re
import urllib.parse
import urllib.request
import zlib

import numpy as np
import shapely

VIDA = "https://s3.us-west-2.amazonaws.com/us-west-2.opendata.source.coop/"
VIDA_DIR = "vida/google-microsoft-osm-open-buildings/geoparquet/by_country_s2/"
GCS = "https://storage.googleapis.com/download/storage/v1/b/open-buildings-temporal-data/o/"
YEAR = 2023
SEEN = 0.5  # xác suất có nhà từ mức này thì coi là nhà
GHOST = 0.25  # dấu nhà mà ảnh gần như không thấy gì thì bỏ
SHIFT = 7  # dò độ lệch giữa các nguồn trong phạm vi này, mét


# ---------- Lưới vệ tinh ----------

def utm(lon, lat, zone: int):
    """Kinh vĩ độ WGS84 sang UTM (mét), chuỗi Krüger; đủ chính xác tới milimet trong vài độ quanh kinh tuyến trục."""
    f = 1 / 298.257223563
    n = f / (2 - f)
    big_a = 6378137 / (1 + n) * (1 + n**2 / 4 + n**4 / 64)
    al = (n / 2 - 2 * n**2 / 3 + 5 * n**3 / 16, 13 * n**2 / 48 - 3 * n**3 / 5, 61 * n**3 / 240)
    e = 2 * math.sqrt(n) / (1 + n)
    phi, lam = np.radians(lat), np.radians(np.asarray(lon) - (zone * 6 - 183))
    t = np.sinh(np.arctanh(np.sin(phi)) - e * np.arctanh(e * np.sin(phi)))
    xi, eta = np.arctan2(t, np.cos(lam)), np.arctanh(np.sin(lam) / np.sqrt(1 + t * t))
    x = eta + sum(a * np.cos(2 * j * xi) * np.sinh(2 * j * eta) for j, a in enumerate(al, 1))
    y = xi + sum(a * np.sin(2 * j * xi) * np.cosh(2 * j * eta) for j, a in enumerate(al, 1))
    return 500000 + 0.9996 * big_a * x, 0.9996 * big_a * y + np.where(np.asarray(lat) < 0, 1e7, 0)


class Raster:
    """Lưới 1 m quanh gốc cảnh. `presence` 0..200 (xác suất × 200), `height` nửa mét; hàng đầu là phía bắc."""

    def __init__(self, d: dict, origin: tuple[float, float], k: tuple[float, float]):
        shape = int(d["h"]), int(d["w"])
        self.presence = np.frombuffer(bytes(d["presence"]), np.uint8).reshape(shape) / np.float32(200)
        self.height = np.frombuffer(bytes(d["height"]), np.uint8).reshape(shape) / np.float32(2)
        self.step = float(d["step"])
        zone = int(d["zone"])
        x0, y0 = utm(origin[0], origin[1], zone)
        # Trong vài km thì UTM và hệ tọa độ của cảnh chỉ khác nhau một phép quay và co giãn nhỏ.
        xe, ye = utm(origin[0] + 1000 / k[0], origin[1], zone)
        xn, yn = utm(origin[0], origin[1] + 1000 / k[1], zone)
        self.m = np.array([[xe - x0, xn - x0], [ye - y0, yn - y0]]) / 1000
        self.at = np.array([x0 - float(d["x0"]), float(d["y0"]) - y0])  # vị trí gốc cảnh tính từ góc tây bắc
        self.shift = (0.0, 0.0)  # lưới phải dời bao nhiêu mét để khớp bản đồ

    def index(self, x, y, dx=0.0, dy=0.0):
        x, y = np.asarray(x) - self.shift[0] - dx, np.asarray(y) - self.shift[1] - dy
        col = (self.at[0] + self.m[0, 0] * x + self.m[0, 1] * y) / self.step
        row = (self.at[1] - self.m[1, 0] * x - self.m[1, 1] * y) / self.step
        h, w = self.presence.shape
        return np.clip(row, 0, h - 1).astype(int), np.clip(col, 0, w - 1).astype(int)

    def see(self, x, y, dx=0.0, dy=0.0):
        return self.presence[self.index(x, y, dx, dy)]

    def inside(self, polys, grid: int = 7):
        """Các điểm lấy mẫu trong từng đa giác: (x, y, có nằm trong không), mỗi đa giác grid × grid điểm."""
        b = shapely.bounds(polys)
        t = (np.arange(grid) + 0.5) / grid
        u, v = (a.ravel() for a in np.meshgrid(t, t))
        x = b[:, :1] + (b[:, 2:3] - b[:, :1]) * u
        y = b[:, 1:2] + (b[:, 3:4] - b[:, 1:2]) * v
        shapely.prepare(polys)
        return x, y, shapely.contains_xy(np.asarray(polys)[:, None], x, y)

    def match(self, shapes, window) -> dict:
        """Mức khớp giữa nhà trong cảnh và nhà trên ảnh, xem `_match`."""
        return _match(_seen(self, window), _mask(shapes, window))

    def read(self, polys) -> tuple[np.ndarray, np.ndarray]:
        """Với từng đa giác: tỉ lệ thấy có nhà, và chiều cao (NaN nếu ảnh không thấy nhà)."""
        if not len(polys):
            return np.zeros(0), np.zeros(0)
        x, y, ok = self.inside(polys)
        at = self.index(x, y)
        p, n = self.presence[at], np.maximum(ok.sum(1), 1)
        seen = np.where(ok, p, 0).sum(1) / n
        # Mép nhà bị nhòe vào sân và đường nên thấp hơn thật: lấy mức 75% thay vì trung bình.
        h = np.sort(np.where(ok & (p >= 0.4), self.height[at], np.inf), axis=1)
        m = np.isfinite(h).sum(1)
        top = h[np.arange(len(h)), np.maximum((m * 0.75).astype(int) - (m * 0.75 == m), 0)]
        return seen, np.where(m > 0, top, np.nan)


def offset(sat: Raster, polys, limit: int = 4000) -> tuple[float, float]:
    """Lưới phải dời (đông, bắc) bao nhiêu mét thì khớp với lớp dấu nhà này nhất."""
    polys = np.asarray(polys, dtype=object)
    if len(polys) < 50:
        return 0.0, 0.0
    x, y, ok = sat.inside(polys[:: max(1, len(polys) // limit)], 5)
    x, y = x[ok], y[ok]

    def best(around, reach, step):
        r = np.arange(-reach, reach + step / 2, step)
        return max((float(sat.see(x, y, around[0] + a, around[1] + b).mean()), around[0] + a, around[1] + b)
                   for a in r for b in r)[1:]

    dx, dy = best(best((0.0, 0.0), SHIFT, 1.0), 0.75, 0.25)
    return (round(float(dx), 2), round(float(dy), 2)) if max(abs(dx), abs(dy)) <= SHIFT else (0.0, 0.0)


# ---------- Gộp dấu nhà ----------

def parts(g):
    return [p for p in getattr(g, "geoms", [g]) if p.geom_type == "Polygon"]


def _fit(polys, taken: list, least: float, frame):
    """Bỏ phần đã có nhà khác đứng; nhà nào còn lại quá ít thì bỏ hẳn. Trả về [(thứ tự, đa giác)].

    Ngoài `frame` chỉ dựng khối đơn giản nên không cắt, chỉ bỏ nhà có tâm nằm trong nhà khác.
    """
    if not len(polys) or not taken:
        return list(enumerate(polys))
    tree = shapely.STRtree(taken)
    near = np.flatnonzero(shapely.intersects(polys, frame))
    inner, far = set(near.tolist()), set(tree.query(shapely.centroid(polys), predicate="within")[0].tolist())
    me, other = tree.query(polys[near], predicate="intersects")
    hits = np.unique(me)
    # Nới nhẹ dấu đang có để khỏi sinh những dải mỏng vài tấc giữa hai nguồn.
    wide = shapely.buffer(tree.geometries[other], 0.3, join_style="mitre")
    cuts = np.split(wide, np.flatnonzero(np.diff(me)) + 1) if len(me) else []
    rest = shapely.difference(polys[near[hits]], np.array([c[0] if len(c) == 1 else shapely.union_all(c) for c in cuts],
                                                           dtype=object))
    rest = shapely.buffer(shapely.buffer(rest, -0.8, join_style="mitre"), 0.8, join_style="mitre")
    cut = {int(near[h]): max(parts(q), key=lambda s: s.area, default=None) for h, q in zip(hits, rest)}
    out = []
    for i, p in enumerate(polys):
        if i in cut:
            q = cut[i]
            if q is not None and q.area >= max(12, least * p.area):
                out.append((i, q))
        elif i in inner or i not in far:
            out.append((i, p))
    return out


def _mask(shapes, window) -> np.ndarray:
    """Ô 1 m nào trong vùng có tâm nằm trong nhà; hàng đầu là phía nam."""
    x0, y0, x1, y1 = window
    out = np.zeros((int(y1 - y0), int(x1 - x0)), bool)
    b = shapely.bounds(shapes) if len(shapes) else np.zeros((0, 4))
    lo = np.maximum(np.floor(b[:, :2] - (x0, y0)), 0).astype(int)
    hi = np.minimum(np.ceil(b[:, 2:] - (x0, y0)), out.shape[::-1]).astype(int)
    shapely.prepare(shapes)
    for g, (i0, j0), (i1, j1) in zip(shapes, lo.tolist(), hi.tolist()):
        if i1 > i0 and j1 > j0:
            xs, ys = np.meshgrid(np.arange(i0, i1) + x0 + 0.5, np.arange(j0, j1) + y0 + 0.5)
            out[j0:j1, i0:i1] |= shapely.contains_xy(g, xs, ys)
    return out


def _seen(sat: Raster, window) -> np.ndarray:
    x0, y0, x1, y1 = window
    return sat.see(*np.meshgrid(np.arange(x0 + 0.5, x1), np.arange(y0 + 0.5, y1))) >= SEEN


def _grow(m, by: int = 1) -> np.ndarray:
    """Nới mặt nạ ra mỗi phía `by` ô."""
    p, out = np.pad(m, by), np.zeros_like(m)
    for dy in range(2 * by + 1):
        for dx in range(2 * by + 1):
            out |= p[dy:dy + m.shape[0], dx:dx + m.shape[1]]
    return out


def _gaps(missing, window, taken) -> list:
    """Chỗ ảnh thấy có nhà mà chưa nguồn nào vẽ: dựng khối theo hình dạng trên lưới."""
    x0, y0, *_ = window
    runs = []
    for j, row in enumerate(_grow(~_grow(~missing))):  # bỏ các khe hẹp hơn 3 m, lưới không đủ nét để tin
        d = np.flatnonzero(np.diff(np.concatenate(([0], row.view(np.int8), [0]))))
        runs += [(x0 + a, y0 + j, x0 + b, y0 + j + 1) for a, b in d.reshape(-1, 2).tolist()]
    if not runs:
        return []
    left = np.array(parts(shapely.union_all(shapely.box(*np.array(runs, float).T))), dtype=object)
    left = left[shapely.area(left) >= 20]
    open_ = shapely.buffer(shapely.buffer(left, -1.7, join_style="mitre"), 1.7, join_style="mitre")
    tree, out = shapely.STRtree(taken), []
    for p in (q for g in open_ for q in parts(g) if q.area >= 20):
        r = p.minimum_rotated_rectangle
        p = r if p.area > 0.75 * r.area else p.simplify(1.2)
        on = tree.query(p, predicate="intersects")
        rest = p.difference(shapely.union_all(tree.geometries[on])) if len(on) else p
        out += [q for q in parts(rest) if q.area >= 20]
    return out


def _match(real, mine, slack: int = 1) -> dict:
    """Mức khớp giữa nhà trên ảnh (`real`) và nhà trong cảnh (`mine`), đếm trên lưới 1 m.

    `covered`: phần nhà trên ảnh có nhà trong cảnh; `right`: phần nhà trong cảnh có nhà trên ảnh. `*_near` bỏ qua
    sai khác ở mép trong phạm vi `slack` mét, vì lưới không tách được khe hẹp giữa hai nhà.
    """
    def share(a, b):
        return round(int((a & b).sum()) / max(1, int(a.sum())), 3)
    return {"covered": share(real, mine), "right": share(mine, real),
            "covered_near": share(real, _grow(mine, slack)), "right_near": share(mine, _grow(real, slack))}


def merge(rows: dict[str, list[dict]], origin, k, window, reach: float, sat: Raster | None) -> tuple[list[dict], dict]:
    """Một lớp dấu nhà duy nhất từ mọi nguồn, đã về cùng một khung tọa độ. Trả về (các dòng, thống kê).

    Ưu tiên nhà do người vẽ trên OpenStreetMap, rồi dấu nhà của Google, rồi Microsoft ở chỗ còn trống, cuối cùng là
    phần ảnh thấy có nhà mà chưa ai vẽ. Ngoài `window` chỉ gộp ba lớp đầu.
    """
    kx, ky = k

    def local(layer):
        if not layer:
            return [], np.zeros(0, object)
        g = shapely.transform(shapely.from_wkb([r["geometry"] for r in layer]), lambda a: (a - origin) * (kx, ky))
        b = shapely.bounds(g)
        x0, y0, x1, y1 = window
        mid, size = (b[:, :2] + b[:, 2:]) / 2, shapely.area(g)
        near = (b[:, 2] > x0) & (b[:, 0] < x1) & (b[:, 3] > y0) & (b[:, 1] < y1)
        ok = (size >= 8) & (near | (np.abs(mid).max(1) < reach) & (size > 60))  # ngoài vùng dựng chỉ cần nhà lớn
        layer, g = [r for r, y in zip(layer, ok) if y], g[ok]
        g = [max(parts(s), key=lambda p: p.area, default=None) for s in shapely.buffer(g, 0)]
        ok = np.array([p is not None for p in g], bool)
        g = np.array(g, dtype=object)
        return [r for r, y in zip(layer, ok) if y], g[ok]

    homes = sorted(rows["building"], key=lambda r: r["id"])
    osm, osm_g = local([r for r in homes if r.get("dataset") == "OpenStreetMap"])
    ms, ms_g = local([r for r in homes if r.get("dataset") != "OpenStreetMap"
                      and not (rows.get("google") and r.get("dataset") == "Google Open Buildings")])
    goo, goo_g = local(sorted(rows.get("google") or [], key=lambda r: bytes(r["geometry"])))
    stats = {"year": YEAR if sat else None, "shift": [0, 0], "microsoft_shift": [0, 0], "ghost": 0}
    if sat:
        sat.shift = offset(sat, np.concatenate([goo_g, osm_g]))
        drift = offset(sat, ms_g)  # lưới lệch so với lớp Microsoft bao nhiêu thì lớp đó lệch ngược lại bấy nhiêu
        ms_g = shapely.transform(ms_g, lambda a: a - drift)
        stats |= {"shift": list(sat.shift), "microsoft_shift": [-drift[0] + 0.0, -drift[1] + 0.0]}

    taken, out, count = [], [], {}
    frame = shapely.box(*window)

    def put(r, p, source):
        taken.append(p)
        count[source] = count.get(source, 0) + 1
        out.append({**r, "shape": p, "source": source})

    def real(layer, polys, keep=lambda r: False):
        if not sat or not len(polys):
            return layer, polys
        ok = (sat.read(polys)[0] >= GHOST) | np.array([keep(r) for r in layer])
        stats["ghost"] += int((~ok).sum())
        return [r for r, y in zip(layer, ok) if y], polys[ok]

    def add(layer, polys, source, least):
        for i, p in _fit(polys, taken, least, frame):
            put(layer[i], p, source)

    # Nhà có tên hoặc có số tầng thì người vẽ biết chắc là có, kể cả khi xây sau mốc ảnh
    add(*real(osm, osm_g, lambda r: bool(r["height"] or r["num_floors"] or (r["names"] or {}).get("primary"))),
        "osm", 0.5)
    blank = {"names": None, "height": None, "num_floors": None}
    goo, goo_g = real(goo, goo_g)
    add([{**blank, "id": f"g{zlib.crc32(bytes(r['geometry'])):08x}"} for r in goo], goo_g, "google", 0.5)
    add(*real(ms, ms_g), "microsoft", 0.4)
    if sat:
        near = np.array(taken, dtype=object)
        near = near[shapely.intersects(near, frame)] if len(near) else near
        real, mine = _seen(sat, window), _mask(near, window)
        # Mặt nạ nhà trên ảnh, hàng đầu phía bắc, để web vẽ hình đối chiếu
        bits = zlib.compress(np.packbits(real[::-1], axis=1).tobytes(), 9)
        stats["seen"] = {"w": real.shape[1], "h": real.shape[0], "bits": base64.b64encode(bits).decode()}
        extra = np.array(_gaps(real & ~mine, window, near), dtype=object)
        for j, p in enumerate(extra):
            put({**blank, "id": f"r{j:05d}{int(p.area)}"}, p, "raster")  # mã bắt đầu bằng r, nguồn khác không có
    return out, stats | {"sources": count}


# ---------- Tải trên máy (trình duyệt có bản riêng trong satellite.ts) ----------

def _get(url: str) -> bytes:
    with urllib.request.urlopen(url, timeout=120) as r:
        return r.read()


def s2_cell(lat: float, lon: float) -> int:
    """Mã ô S2 nhỏ nhất (mức 30) chứa điểm này, không dấu."""
    a, b = math.radians(lat), math.radians(lon)
    p = (math.cos(a) * math.cos(b), math.cos(a) * math.sin(b), math.sin(a))
    axis = max(range(3), key=lambda i: abs(p[i]))
    face = axis + (3 if p[axis] < 0 else 0)
    x, y, z = p
    u, v = ((y / x, z / x), (-x / y, z / y), (-x / z, -y / z), (z / x, y / x), (z / y, -x / y), (-y / z, -x / z))[face]

    def ij(w):
        st = 0.5 * math.sqrt(1 + 3 * w) if w >= 0 else 1 - 0.5 * math.sqrt(1 - 3 * w)
        return min(2**30 - 1, max(0, int(st * 2**30)))

    i, j, turn, out = ij(u), ij(v), face & 1, face
    order = ((0, 1, 3, 2), (0, 3, 1, 2), (3, 2, 0, 1), (3, 1, 2, 0))  # thứ tự Hilbert theo hướng
    for s in range(29, -1, -1):
        at = order[turn][2 * (i >> s & 1) + (j >> s & 1)]
        out = out << 2 | at
        turn ^= (1, 0, 0, 3)[at]
    return out << 1 | 1


def around(origin, k, reach: float) -> tuple[float, float, float, float]:
    """Khung (tây, nam, đông, bắc) rộng `reach` mét mỗi phía quanh gốc."""
    return origin[0] - reach / k[0], origin[1] - reach / k[1], origin[0] + reach / k[0], origin[1] + reach / k[1]


def fetch_google(bbox) -> list[dict]:
    """Dấu nhà Google Open Buildings v3 trong vùng, từ bản gộp của VIDA."""
    import pyarrow.compute as pc
    import pyarrow.parquet as pq
    from fsspec.implementations.http import HTTPFileSystem

    keys, token = [], ""
    while True:
        more = f"&continuation-token={urllib.parse.quote(token)}" if token else ""
        page = _get(f"{VIDA}?list-type=2&prefix={VIDA_DIR}{more}").decode()
        keys += re.findall(r"<Key>([^<]+\.parquet)</Key>", page)
        found = re.search(r"<NextContinuationToken>([^<]+)<", page)
        if not found:
            break
        token = found[1]
    w, s, e, n = bbox
    spots = [s2_cell(a, b) for a in (s, (s + n) / 2, n) for b in (w, (w + e) / 2, e)]

    def holds(key):
        name = key.rsplit("/", 1)[1][:-8]
        if not re.fullmatch(r"-?\d+", name):
            return False
        cell = int(name) % 2**64
        return any(abs(p - cell) < (cell & -cell) for p in spots)

    out = []
    for key in filter(holds, keys):
        f = pq.ParquetFile(HTTPFileSystem().open(VIDA + urllib.parse.quote(key, safe="/"), block_size=2**20))
        cols = {f.metadata.row_group(0).column(i).path_in_schema: i for i in range(f.metadata.num_columns)}

        def edge(g, name, side, f=f, cols=cols):
            return getattr(f.metadata.row_group(g).column(cols[f"bbox.{name}"]).statistics, side)

        groups = [g for g in range(f.metadata.num_row_groups)
                  if edge(g, "xmin", "min") < e and edge(g, "xmax", "max") > w
                  and edge(g, "ymin", "min") < n and edge(g, "ymax", "max") > s]
        t = f.read_row_groups(groups, columns=["geometry", "bf_source", "bbox"])
        mine = pc.field("bbox", "xmin") < e, pc.field("bbox", "xmax") > w, pc.field("bbox", "ymin") < n, \
            pc.field("bbox", "ymax") > s
        t = t.filter((pc.field("bf_source") == "google") & mine[0] & mine[1] & mine[2] & mine[3])
        out += [{"geometry": g} for g in t["geometry"].to_pylist()]
    return out


def fetch_raster(origin, k, reach: float) -> dict | None:
    """Lưới có nhà và chiều cao quanh gốc cảnh, 1 m một ô. None nếu nơi này không có dữ liệu. Cần rasterio."""
    import rasterio
    from rasterio.windows import Window

    lon, lat = origin
    zone = int((lon + 180) // 6) + 1
    top = s2_cell(lat, lon) >> 56
    name = f"v1/manifests/{top:02x}_EPSG_{(32600 if lat >= 0 else 32700) + zone}_{YEAR}_06_30.json"
    try:
        man = json.loads(_get(f"{GCS}{urllib.parse.quote(name, safe='')}?alt=media"))
    except urllib.error.HTTPError as x:
        if x.code == 404:
            return None
        raise
    x0, y0 = (round(float(v)) for v in utm(lon, lat, zone))
    n = round(reach) * 2
    x0, y0 = x0 - n // 2, y0 + n // 2
    out = {b: np.zeros((n, n), np.uint8) for b in ("presence", "height")}
    hit = False
    for src in (s for t in man["tilesets"] for s in t["sources"]):
        a, d = src["affineTransform"], src["dimensions"]
        w, h = round(d["width"] * a["scaleX"]), round(-d["height"] * a["scaleY"])
        i0, i1 = max(x0, a["translateX"]), min(x0 + n, a["translateX"] + w)
        j0, j1 = min(y0, a["translateY"]), max(y0 - n, a["translateY"] - h)
        if i1 <= i0 or j0 <= j1:
            continue
        uri = (man["uriPrefix"] + src["uris"][0]).removeprefix("gs://")
        url = f"/vsicurl/https://storage.googleapis.com/{uri}"
        with rasterio.open(url) as f:
            half = f.overviews(1).index(2)  # bản thu nhỏ một nửa, 1 m một ô
        with rasterio.open(url, overview_level=half) as f:
            win = Window(int(i0 - a["translateX"]), int(a["translateY"] - j0), int(i1 - i0), int(j0 - j1))
            part = slice(int(y0 - j0), int(y0 - j1)), slice(int(i0 - x0), int(i1 - x0))
            for band, key, scale, most in ((3, "presence", 200, 200), (2, "height", 2, 255)):
                v = np.nan_to_num(f.read(band, window=win))
                got = np.clip(np.rint(np.where(v < 0, 0, v) * scale), 0, most).astype(np.uint8)
                out[key][part] = np.maximum(out[key][part], got)
        hit = True
    return {"w": n, "h": n, "x0": x0, "y0": y0, "step": 1, "zone": zone,
            **{b: v.tobytes() for b, v in out.items()}} if hit else None


TREE = 4  # thấp hơn thì là bụi cây, giàn leo hoặc nhiễu
CANOPY = "https://dataforgood-fb-data.s3.amazonaws.com/forests/v2/global/dinov3_global_chm_v2_ml3/chm/"


def fetch_crowns(origin, k, window) -> list[tuple[float, float, float, float]]:
    """Cây trong vùng: (x, y, cao, bán kính tán) mét, từ bản đồ chiều cao tán lá 1 m của Meta. Cần rasterio.

    Máy chủ này không cho trình duyệt đọc thẳng nên chỉ dùng khi dựng trên máy.
    """
    import rasterio
    from rasterio.vrt import WarpedVRT
    from rasterio.warp import Resampling

    lon, lat = origin
    n = 2**10
    col = int((lon + 180) / 360 * n)
    row = int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n)
    key = "".join(str((col >> b & 1) + 2 * (row >> b & 1)) for b in range(9, -1, -1))
    x0, y0, x1, y1 = window
    w, h = round(x1 - x0), round(y1 - y0)
    at = rasterio.Affine(1 / k[0], 0, lon + x0 / k[0], 0, -1 / k[1], lat + y1 / k[1])
    with rasterio.open(f"/vsicurl/{CANOPY}{key}.tif") as f, \
            WarpedVRT(f, crs="EPSG:4326", transform=at, width=w, height=h, resampling=Resampling.average) as v:
        top = v.read(1).astype(np.float32)
    top[top > 40] = 0  # 255 là không có số liệu
    # Mỗi cây là một đỉnh của mặt tán: lấy từ cao xuống thấp, đỉnh nào nằm trong tán đã lấy thì bỏ.
    free, out = top >= TREE, []
    for i in np.argsort(-top, axis=None, kind="stable"):
        j, c = divmod(int(i), w)
        height = float(top[j, c])
        if height < TREE:
            break
        if not free[j, c]:
            continue
        r = min(max(0.32 * height + 0.6, 1.6), 5.0)
        q = math.ceil(r * 1.5)
        part = slice(max(0, j - q), j + q + 1), slice(max(0, c - q), c + q + 1)
        if (top[part] >= 3).sum() < 5:  # vài ô lẻ thường là nhiễu
            continue
        dy, dx = np.ogrid[part[0].start - j:min(h, j + q + 1) - j, part[1].start - c:min(w, c + q + 1) - c]
        free[part] &= dx**2 + dy**2 > (1.5 * r)**2
        out.append((x0 + c + 0.5, y1 - j - 0.5, height, r))
    return out
