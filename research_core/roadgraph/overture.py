"""Nạp mạng đường OpenStreetMap thật qua Overture Maps (S3 công khai, giấy phép ODbL).

Overture phát hành lại dữ liệu đường của OSM dạng GeoParquet, chia sẵn tại các giao lộ, nên chỉ cần
đọc đúng vùng quan tâm và không phụ thuộc máy chủ Overpass. Độ cao lấy từ AWS Terrain Tiles.
"""
from __future__ import annotations

import io
import math
import os
import struct
import urllib.request

from .build import RawSegment, build_graph
from .graph import RoadGraph, haversine_m

DRIVABLE = {"motorway", "trunk", "primary", "secondary", "tertiary", "unclassified", "residential",
            "living_street", "service", "track", "path", "footway", "unknown"}
ALLEYS = {"service", "path"}  # kiệt, ngõ, hẻm; "footway" ở Đà Nẵng chủ yếu là vạch sang đường nên không lấy


def _wkb_line(b: bytes) -> list[tuple[float, float]]:
    order = "<" if b[0] == 1 else ">"
    kind, n = struct.unpack(order + "II", b[1:9])
    if kind % 1000 != 2:
        raise ValueError(f"WKB không phải LineString: {kind}")
    c = struct.unpack(f"{order}{2 * n}d", b[9:9 + 16 * n])
    return [(c[i + 1], c[i]) for i in range(0, 2 * n, 2)]


def fetch_rows(kind: str, bbox: tuple[float, float, float, float], release: str,
               columns: list[str] | None = None) -> list[dict]:
    """Đọc một lớp Overture trong vùng bbox = (tây, nam, đông, bắc). kind ví dụ "buildings/type=building"."""
    import pyarrow.compute as pc
    import pyarrow.dataset as ds
    from pyarrow import fs

    os.environ.setdefault("AWS_EC2_METADATA_DISABLED", "true")
    opts = {"anonymous": True, "region": "us-west-2"}
    if os.environ.get("HTTPS_PROXY"):
        opts["proxy_options"] = os.environ["HTTPS_PROXY"]
    if os.environ.get("SSL_CERT_FILE"):
        opts["tls_ca_file_path"] = os.environ["SSL_CERT_FILE"]
    d = ds.dataset(f"overturemaps-us-west-2/release/{release}/theme={kind}/",
                   filesystem=fs.S3FileSystem(**opts), format="parquet")
    w, s, e, n = bbox
    flt = ((pc.field("bbox", "xmin") < e) & (pc.field("bbox", "xmax") > w) & (pc.field("bbox", "ymin") < n)
           & (pc.field("bbox", "ymax") > s))
    return d.to_table(filter=flt, columns=columns).to_pylist()


def fetch_segments(bbox: tuple[float, float, float, float], release: str) -> list[dict]:
    """bbox = (tây, nam, đông, bắc)."""
    rows = fetch_rows("transportation/type=segment", bbox, release,
                      ["id", "geometry", "connectors", "class", "road_flags", "names", "subtype"])
    return [r for r in rows if r["subtype"] == "road"]


def to_raw(rows: list[dict], bbox: tuple[float, float, float, float], classes: set[str]) -> list[RawSegment]:
    w, s, e, n = bbox
    out: list[RawSegment] = []
    for r in sorted(rows, key=lambda r: r["id"]):
        if r["class"] not in classes:
            continue
        pts = _wkb_line(r["geometry"])
        cum = [0.0]
        for p, q in zip(pts, pts[1:]):
            cum.append(cum[-1] + haversine_m(p, q))
        total = cum[-1] or 1.0
        conns = sorted(r["connectors"], key=lambda c: c["at"])
        flags = r["road_flags"] or []
        name = ((r["names"] or {}).get("primary")) or ""
        for c1, c2 in zip(conns, conns[1:]):
            a, b = c1["at"], c2["at"]
            if b - a < 1e-9:
                continue
            part = [_at(pts, cum, a * total)]
            part += [p for p, d in zip(pts, cum) if a * total + 0.5 < d < b * total - 0.5]
            part.append(_at(pts, cum, b * total))
            if not all(s <= la <= n and w <= lo <= e for la, lo in (part[0], part[-1])):
                continue
            mid = (a + b) / 2
            bridge = any("is_bridge" in (f["values"] or []) and
                         (f["between"] is None or f["between"][0] <= mid <= f["between"][1]) for f in flags)
            out.append(RawSegment(c1["connector_id"], c2["connector_id"], part, r["class"], bridge, name))
    return out


def _at(pts, cum, d):
    for i in range(1, len(pts)):
        if cum[i] >= d - 1e-9:
            span = cum[i] - cum[i - 1]
            f = (d - cum[i - 1]) / span if span else 0
            p, q = pts[i - 1], pts[i]
            return p[0] + f * (q[0] - p[0]), p[1] + f * (q[1] - p[1])
    return pts[-1]


class TerrainTiles:
    """DEM từ AWS Terrain Tiles (định dạng terrarium)."""

    URL = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"

    def __init__(self, zoom: int = 13):
        self.z = zoom
        self.cache: dict = {}

    def __call__(self, lat: float, lon: float) -> float:
        n = 2 ** self.z
        x = (lon + 180) / 360 * n
        y = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n
        key = int(x), int(y)
        if key not in self.cache:
            self.cache[key] = self.load(*key)
        r, g, b = self.cache[key](min(int((x - key[0]) * 256), 255), min(int((y - key[1]) * 256), 255))
        return max(r * 256 + g + b / 256 - 32768, 0.0)

    def load(self, x: int, y: int):
        """Hàm trả về màu (r, g, b) của từng điểm ảnh trong mảnh bản đồ này."""
        from PIL import Image

        with urllib.request.urlopen(self.URL.format(z=self.z, x=x, y=y), timeout=60) as r:
            img = Image.open(io.BytesIO(r.read())).convert("RGB")
        return lambda i, j: img.getpixel((i, j))


def overture_graph(graph_id: str, bbox, release: str, classes: set[str] = DRIVABLE, prune_m: float = 0.0,
                   rows: list[dict] | None = None, elevation=None) -> RoadGraph:
    rows = rows if rows is not None else fetch_segments(bbox, release)
    meta = {"source": f"OpenStreetMap qua Overture Maps {release}", "license": "ODbL-1.0",
            "attribution": "© OpenStreetMap contributors, Overture Maps Foundation",
            "elevation": "AWS Terrain Tiles (terrarium)", "bbox": list(bbox)}
    return build_graph(graph_id, to_raw(rows, bbox, classes), elevation or TerrainTiles(), meta, prune_m)
