"""Chọn ảnh của tập test theo khu vực (mô hình chưa từng thấy chỗ đó) để đưa vào sản phẩm.

Ghi artifacts/uav/images/*.jpg và truth.json.

Ảnh được rút ngẫu nhiên theo seed trong số ảnh có mặt đường theo nhãn người gán, không chọn theo kết quả của mô hình.

    python scripts/rescuenet/samples.py --data data/rescuenet
"""
from __future__ import annotations

import argparse
import json
import random
import shutil
from pathlib import Path

import numpy as np
from evaluate import BLOCK, split_images, truth_view
from labels import remap
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--data", type=Path, default=ROOT / "data" / "rescuenet")
    ap.add_argument("--count", type=int, default=16)
    ap.add_argument("--seed", type=int, default=11)
    ap.add_argument("--min-road", type=float, default=0.05)
    ap.add_argument("--out", type=Path, default=ROOT / "artifacts" / "uav" / "images")
    a = ap.parse_args()
    found = {}
    for p in split_images(a.data / "area.yaml", "test"):
        mask = p.parents[2] / "masks" / p.parent.name / f"{p.stem}.png"
        seen, share = truth_view(remap(np.asarray(Image.open(mask))))
        if seen >= a.min_road:
            found[p] = share
    names = random.Random(f"samples-{a.seed}").sample(sorted(found), a.count)
    shutil.rmtree(a.out, ignore_errors=True)
    a.out.mkdir(parents=True)
    truth = {}
    for n in names:
        shutil.copy(n, a.out)
        truth[n.name] = {"blocked": round(found[n], 2)}
    (a.out / "truth.json").write_text(json.dumps(truth, indent=1))
    print(f"{len(names)} ảnh, {sum(v['blocked'] >= BLOCK for v in truth.values())} ảnh có đường bị chặn theo nhãn, "
          f"rút từ {len(found)} ảnh test có mặt đường")


if __name__ == "__main__":
    main()
