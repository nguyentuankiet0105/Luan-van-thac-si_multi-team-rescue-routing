"""Tải mạng đường Quảng Trị (khu vực Đông Hà) và dựng ba đồ thị nhỏ / vừa / lớn.

Chạy: python scripts/build_graphs.py   (cần mạng, extra [data])
"""
from research_core.roadgraph.overture import TerrainTiles, fetch_segments, overture_graph

RELEASE = "2026-12-16.0"
MAIN = {"motorway", "trunk", "primary", "secondary", "tertiary"}
LOCAL = MAIN | {"unclassified", "residential", "living_street", "track"}
SPECS = {
    # id: (tây, nam, đông, bắc), lớp đường, ngưỡng bỏ ngõ cụt (m)
    "quangtri-small": ((107.085, 16.80, 107.115, 16.83), MAIN - {"motorway"}, 500),
    "quangtri-medium": ((107.075, 16.795, 107.115, 16.832), LOCAL, 200),
    "quangtri-large": ((107.05, 16.72, 107.20, 16.86), LOCAL, 200),
}

if __name__ == "__main__":
    rows = fetch_segments((107.03, 16.68, 107.25, 16.87), RELEASE)
    dem = TerrainTiles()
    for gid, (bbox, classes, prune) in SPECS.items():
        g = overture_graph(gid, bbox, RELEASE, classes, prune, rows, dem)
        elev = sorted(n[2] for n in g.nodes)
        print(gid, len(g.nodes), "nút", len(g.edges), "cạnh", f"{sum(e.length_m for e in g.edges)/1000:.0f} km",
              f"cầu={sum(e.bridge for e in g.edges)}", "độ cao p5/50/95",
              *[elev[int(len(elev) * q)] for q in (.05, .5, .95)], g.save())
