"""G_road: mạng đường thật. Đồ thị vô hướng (cứu hộ khẩn cấp không áp dụng đường một chiều)."""
from __future__ import annotations

import gzip
import json
import math
from dataclasses import dataclass, field
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parents[2] / "data" / "graphs"

# Bề rộng (m) và tốc độ (km/h) giả định theo cấp đường khi OSM không ghi.
CLASS_DEFAULTS: dict[str, tuple[float, float]] = {
    "motorway": (11.0, 80), "trunk": (11.0, 70), "primary": (9.0, 60), "secondary": (7.0, 50),
    "tertiary": (6.0, 45), "unclassified": (4.5, 35), "residential": (4.0, 30), "living_street": (3.5, 20),
    "service": (3.5, 20), "track": (2.6, 15), "path": (1.2, 8), "footway": (1.2, 6),
}
DEFAULT_CLASS = (3.6, 25)
SURVEY = ("wall_m", "clearance_m", "width_source", "clearance_source")


@dataclass(frozen=True)
class RoadEdge:
    u: int
    v: int
    length_m: float
    road_class: str
    width_m: float
    speed_kmh: float
    elev_min: float
    slope: float
    bridge: bool
    name: str = ""
    geometry: tuple[tuple[float, float], ...] = ()  # (lat, lon) từ u tới v
    # Khảo sát lối đi (roadgraph/survey.py). None: chưa khảo sát, hệ chuyên gia không xét tới.
    wall_m: float | None = None  # khoảng hở hẹp nhất giữa hai dãy nhà
    clearance_m: float | None = None  # khoảng trống phía trên mặt đường
    width_source: str = ""  # map: suy ra từ khoảng cách hai dãy nhà; class: theo cấp đường
    clearance_source: str = ""  # assumed: giả định; measured: đo ngoài thực địa


@dataclass
class RoadGraph:
    id: str
    nodes: list[tuple[float, float, float]]  # lat, lon, độ cao
    edges: list[RoadEdge]
    meta: dict = field(default_factory=dict)

    def __post_init__(self) -> None:
        self.adj: list[list[tuple[int, int]]] = [[] for _ in self.nodes]
        for eid, e in enumerate(self.edges):
            self.adj[e.u].append((e.v, eid))
            self.adj[e.v].append((e.u, eid))

    def midpoint(self, eid: int) -> tuple[float, float]:
        e = self.edges[eid]
        g = e.geometry
        if len(g) > 2:
            return g[len(g) // 2]
        a, b = self.nodes[e.u], self.nodes[e.v]
        return (a[0] + b[0]) / 2, (a[1] + b[1]) / 2

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "meta": self.meta,
            "nodes": [[round(a, 6), round(b, 6), round(c, 1)] for a, b, c in self.nodes],
            "edges": [
                {
                    "u": e.u, "v": e.v, "len": round(e.length_m, 1), "cls": e.road_class,
                    "width": e.width_m, "speed": e.speed_kmh, "elev": round(e.elev_min, 1),
                    "slope": round(e.slope, 4), "bridge": e.bridge, "name": e.name,
                    "geom": [[round(a, 6), round(b, 6)] for a, b in e.geometry],
                    **{k: x for k in SURVEY if (x := getattr(e, k)) not in (None, "")},
                }
                for e in self.edges
            ],
        }

    @classmethod
    def from_dict(cls, d: dict) -> RoadGraph:
        edges = [
            RoadEdge(e["u"], e["v"], e["len"], e["cls"], e["width"], e["speed"], e["elev"], e["slope"],
                     e["bridge"], e.get("name", ""), tuple(tuple(p) for p in e["geom"]),
                     **{k: e[k] for k in SURVEY if k in e})
            for e in d["edges"]
        ]
        return cls(d["id"], [tuple(n) for n in d["nodes"]], edges, d.get("meta", {}))

    def save(self, directory: Path = DATA_DIR) -> Path:
        directory.mkdir(parents=True, exist_ok=True)
        path = directory / f"{self.id}.json.gz"
        raw = json.dumps(self.to_dict(), ensure_ascii=False, separators=(",", ":")).encode()
        path.write_bytes(gzip.compress(raw, 9, mtime=0))
        return path


def load_graph(graph_id: str, directory: Path = DATA_DIR) -> RoadGraph:
    path = directory / f"{graph_id}.json.gz"
    if not path.exists():
        raise FileNotFoundError(f"Chưa có đồ thị '{graph_id}' tại {path}")
    return RoadGraph.from_dict(json.loads(gzip.decompress(path.read_bytes())))


def haversine_m(a: tuple[float, float], b: tuple[float, float]) -> float:
    la1, lo1, la2, lo2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 2 * 6371000 * math.asin(math.sqrt(h))
