"""Dữ liệu phố 3D phải khớp với hệ chuyên gia; sửa luật thì phải chạy lại scripts/build_street3d.py."""
import json
import runpy
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def test_flood_table_matches_expert_system():
    mod = runpy.run_path(str(ROOT / "scripts" / "build_street3d.py"))
    saved = json.loads(mod["OUT"].read_text(encoding="utf-8"))
    assert saved["flood"] == mod["flood_table"]()
    assert len(saved["buildings"]) == saved["meta"]["buildings"]
