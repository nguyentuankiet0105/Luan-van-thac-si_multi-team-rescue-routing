"""Nạp đồ thị trực tiếp bằng OSMnx (cần truy cập Overpass). Kết quả lưu lại dạng cache của dự án."""
from __future__ import annotations

from .build import RawSegment, build_graph
from .graph import RoadGraph


def osmnx_graph(graph_id: str, bbox, elevation) -> RoadGraph:
    """bbox = (tây, nam, đông, bắc)."""
    import osmnx as ox

    g = ox.graph_from_bbox(bbox, network_type="all", simplify=True)
    segs, seen = [], set()
    for u, v, d in g.edges(data=True):
        if (v, u) in seen or (u, v) in seen:
            continue
        seen.add((u, v))
        if "geometry" in d:
            pts = [(la, lo) for lo, la in d["geometry"].coords]
        else:
            pts = [(g.nodes[x]["y"], g.nodes[x]["x"]) for x in (u, v)]
        first = lambda x: x[0] if isinstance(x, list) else x  # noqa: E731
        segs.append(RawSegment(str(u), str(v), pts, str(first(d.get("highway", "unknown"))).replace("_link", ""),
                               "bridge" in d, str(first(d.get("name", "")) or "")))
    return build_graph(graph_id, segs, elevation, {"source": "OSMnx", "license": "ODbL-1.0", "bbox": list(bbox)})
