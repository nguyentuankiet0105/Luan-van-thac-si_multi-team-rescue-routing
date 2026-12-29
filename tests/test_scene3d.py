"""Cảnh 3D phải khớp với đồ thị và tình huống mà nó chiếu lại."""
import gzip
import json
from pathlib import Path

from research_core.roadgraph.graph import load_graph

ROOT = Path(__file__).resolve().parents[1]


def test_scene_covers_graph_and_run():
    scene = json.loads((ROOT / "apps/web/public/scene3d/ham-nghi.json").read_text(encoding="utf-8"))
    run = json.loads(gzip.decompress((ROOT / "artifacts/runs/ham-nghi.json.gz").read_bytes()))
    graph = load_graph(run["graph"])
    (ox, oy), (kx, ky), (w, s, e, n) = (scene["meta"][k] for k in ("origin", "k", "window"))
    assert all(w <= (lon - ox) * kx <= e and s <= (lat - oy) * ky <= n for lat, lon, _ in graph.nodes)
    assert any(x.name == scene["meta"]["street"] for x in graph.edges)
    assert run["epochs"][0]["algorithms"][run["algorithms"][0]]["trace"]  # cần để chiếu lại đàn kiến


def test_scene_indices():
    scene = json.loads((ROOT / "apps/web/public/scene3d/ham-nghi.json").read_text(encoding="utf-8"))
    assert len(scene["buildings"]) == scene["meta"]["buildings"]
    for height, _, name, front, rank, ring in scene["buildings"]:
        assert height > 0 and name <= len(scene["names"]) and front < len(ring) // 2 and rank in (0, 1, 2)
    assert all(b < len(scene["buildings"]) and text for b, text in scene["signs"])
