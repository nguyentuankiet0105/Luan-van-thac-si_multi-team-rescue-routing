"""Tải mạng đường trung tâm Đà Nẵng quanh đường Hàm Nghi và dựng bốn đồ thị: nhỏ, vừa, lớn cho thực nghiệm,
và khu Hàm Nghi khớp với cảnh 3D. Riêng khu Hàm Nghi có thêm kiệt hẻm cùng bề rộng, khoảng trống phía trên của từng lối
đi; ba đồ thị thực nghiệm giữ nguyên như khi chạy số liệu của luận văn.

Chạy: python scripts/build_graphs.py [id ...]   (cần mạng, extra [data])
"""
import sys

from shapely import wkb

from research_core.roadgraph.overture import ALLEYS, TerrainTiles, fetch_rows, fetch_segments, overture_graph
from research_core.roadgraph.survey import survey

RELEASE = "2026-12-16.0"
MAIN = {"motorway", "trunk", "primary", "secondary", "tertiary"}
LOCAL = MAIN | {"unclassified", "residential", "living_street", "track"}
SPECS = {
    # id: (tây, nam, đông, bắc), lớp đường, ngưỡng bỏ ngõ cụt (m)
    "danang-hamnghi": ((108.2036, 16.0573, 108.2174, 16.0697), LOCAL | ALLEYS, 40),
    "danang-small": ((108.1985, 16.0535, 108.2225, 16.0735), MAIN, 300),
    "danang-medium": ((108.1920, 16.0465, 108.2290, 16.0800), LOCAL, 150),
    "danang-large": ((108.1700, 16.0250, 108.2520, 16.0980), LOCAL, 150),
}

SURVEYED = {"danang-hamnghi"}

if __name__ == "__main__":
    rows = fetch_segments((108.15, 16.00, 108.27, 16.12), RELEASE)
    dem = TerrainTiles()
    for gid, (bbox, classes, prune) in SPECS.items():
        if sys.argv[1:] and gid not in sys.argv[1:]:
            continue
        g = overture_graph(gid, bbox, RELEASE, classes, prune, rows, dem)
        if gid in SURVEYED:
            w, s, e, n = bbox
            around = (w - .001, s - .001, e + .001, n + .001)
            homes = fetch_rows("buildings/type=building", around, RELEASE, ["geometry"])
            g = survey(g, [wkb.loads(r["geometry"]) for r in homes])
        elev = sorted(n[2] for n in g.nodes)
        print(gid, len(g.nodes), "nút", len(g.edges), "cạnh", f"{sum(e.length_m for e in g.edges)/1000:.0f} km",
              f"cầu={sum(e.bridge for e in g.edges)}", "độ cao p5/50/95",
              *[elev[int(len(elev) * q)] for q in (.05, .5, .95)], g.save())
