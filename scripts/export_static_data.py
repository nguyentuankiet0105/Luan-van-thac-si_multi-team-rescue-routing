"""Chép artifact và đồ thị thành JSON thường vào apps/web/public/data cho bản web tĩnh."""
from __future__ import annotations

import gzip
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "apps" / "web" / "public" / "data"


def main() -> None:
    shutil.rmtree(OUT, ignore_errors=True)
    for src, sub in ((ROOT / "artifacts" / "runs", "runs"), (ROOT / "data" / "graphs", "graphs")):
        (OUT / sub).mkdir(parents=True)
        for p in sorted(src.glob("*.json.gz")):
            (OUT / sub / p.name.removesuffix(".gz")).write_bytes(gzip.decompress(p.read_bytes()))
    shutil.copy(ROOT / "artifacts" / "runs" / "index.json", OUT / "runs")
    shutil.copy(ROOT / "artifacts" / "report" / "report.json", OUT)
    shutil.copy(ROOT / "artifacts" / "uav" / "observations.json", OUT / "uav.json")
    images = ROOT / "artifacts" / "uav" / "images"
    if images.is_dir():  # giữ nguyên bản gốc, không sửa ảnh
        shutil.copytree(images, OUT / "uav" / "images")
    print(f"{sum(p.stat().st_size for p in OUT.rglob('*') if p.is_file()) / 1e6:.0f} MB → {OUT}")


if __name__ == "__main__":
    main()
