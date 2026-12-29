"""Tải RescueNet (ảnh UAV thật sau bão Michael, Florida, 10/2018) và dựng tập dữ liệu YOLO-seg.

Nguồn gốc: Rahnemoonfar, Chowdhury, Murphy (2023), doi:10.1038/s41597-023-02799-4; bản phát hành của tác giả trên
figshare (bộ sưu tập 6647354) ghi CC0. Ở đây đọc bản đóng gói lại isp-uv-es/rescuenet-taco (CC BY 4.0) vì cho phép
tải từng ảnh qua HTTP Range. Ảnh gốc 12 Mpx (khoảng 22 GB) được thu về 1280 x 960 ngay khi tải, còn khoảng 2 GB.

    pip install -e ".[train]"
    python scripts/rescuenet/prepare.py --out data/rescuenet
"""
from __future__ import annotations

import argparse
import io
import time
import urllib.request
from functools import partial
from multiprocessing import Pool
from pathlib import Path

import numpy as np
import pyarrow.parquet as pq
import tifffile
from labels import CLASSES, remap, yolo_lines
from PIL import Image

HUB = "https://huggingface.co/datasets/isp-uv-es/rescuenet-taco/resolve/main/"
SIZE = (1280, 960)
SPLIT = {"train": "train", "validation": "val", "test": "test"}


def _get(url: str, span: tuple[int, int] | None = None) -> bytes:
    head = {"Range": f"bytes={span[0]}-{span[1] - 1}"} if span else {}
    for tries in range(5):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=head), timeout=90).read()
        except OSError:
            if tries == 4:
                raise
            time.sleep(2 + 3 * tries)
    raise AssertionError


def catalogue() -> list[dict]:
    """Danh sách khung hình kèm vị trí byte của ảnh và nhãn trong file zip."""
    rows = pq.read_table(io.BytesIO(_get(HUB + ".tacocat/sample.parquet"))).to_pylist()
    parts = pq.read_table(io.BytesIO(_get(HUB + ".tacocat/children.parquet"))).to_pylist()
    at = {(p["internal:source_file"], p["internal:relative_path"]): (p["internal:offset"], p["internal:size"])
          for p in parts}
    return [{"name": f"rescuenet-{r['ml:image_id']}", "split": SPLIT[r["ml:split"]], "zip": r["internal:source_file"],
             **{k: at[r["internal:source_file"], f"{r['internal:relative_path']}/{k}"]
                for k in ("image.jpg", "label.tif")}} for r in rows]


def fetch(row: dict, out: Path) -> None:
    image, mask, label = (out / d / row["split"] / (row["name"] + e)
                          for d, e in (("images", ".jpg"), ("masks", ".png"), ("labels", ".txt")))
    if label.exists():
        return
    spans = [row["image.jpg"], row["label.tif"]]
    lo = min(o for o, _ in spans)
    blob = _get(HUB + row["zip"], (lo, max(o + n for o, n in spans)))
    jpg, tif = (blob[o - lo: o - lo + n] for o, n in spans)
    im = Image.open(io.BytesIO(jpg))
    full = im.size
    im.draft("RGB", SIZE)
    im.convert("RGB").resize(SIZE, Image.BILINEAR, reducing_gap=2).save(image, quality=88)
    m = tifffile.imread(io.BytesIO(tif)).squeeze()
    if (m.shape[1], m.shape[0]) != full or m.max() > 10:
        raise ValueError(f"Nhãn không khớp ảnh: {row['name']}")
    small = np.asarray(Image.fromarray(m.astype(np.uint8)).resize(SIZE, Image.NEAREST))
    Image.fromarray(small).save(mask)
    label.write_text("\n".join(yolo_lines(remap(small))))


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--out", type=Path, default=Path("data/rescuenet"))
    ap.add_argument("--splits", nargs="*", default=["train", "val", "test"])
    ap.add_argument("--workers", type=int, default=10)
    a = ap.parse_args()
    out = a.out.resolve()
    rows = [r for r in catalogue() if r["split"] in a.splits]
    for d in ("images", "masks", "labels"):
        for s in a.splits:
            (out / d / s).mkdir(parents=True, exist_ok=True)
    with Pool(a.workers) as pool:
        for i, _ in enumerate(pool.imap_unordered(partial(fetch, out=out), rows, 4), 1):
            if i % 500 == 0 or i == len(rows):
                print(f"{i}/{len(rows)} ảnh", flush=True)
    names = "\n".join(f"  {i}: {c}" for i, c in enumerate(CLASSES))
    (out / "data.yaml").write_text(
        f"path: {out}\ntrain: images/train\nval: images/val\ntest: images/test\nnames:\n{names}\n")


if __name__ == "__main__":
    main()
