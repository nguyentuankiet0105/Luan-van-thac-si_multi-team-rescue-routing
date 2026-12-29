"""Hình cho luận văn: ảnh UAV, nhãn người gán và kết quả YOLO đặt cạnh nhau → artifacts/uav/hinh-yolo.png.

Lấy ảnh trong artifacts/uav/images (rút ngẫu nhiên từ tập test): mọi ảnh có đường bị chặn, thêm ảnh đường thông cho đủ.

    python scripts/rescuenet/figure.py --data data/rescuenet
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import matplotlib
import numpy as np
from labels import CLASSES, remap
from matplotlib.patches import Patch
from PIL import Image, ImageDraw

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
UAV = ROOT / "artifacts" / "uav"
STYLE = {"water": ("Nước", "#2458ff"), "building": ("Nhà còn nguyên", "#38b6ff"),
         "building_damaged": ("Nhà hư hại", "#ff9f1a"), "building_destroyed": ("Nhà sập", "#c04bff"),
         "vehicle": ("Xe", "#ffe03a"), "road_clear": ("Đường thông", "#2fd46b"),
         "road_blocked": ("Đường bị chặn", "#ff3b30")}
ORDER = ("water", "road_clear", "road_blocked", "building", "building_damaged", "building_destroyed", "vehicle")


def tint(image: Image.Image, layers: list[tuple[str, Image.Image]]) -> Image.Image:
    for cls, mask in layers:
        image = Image.composite(Image.blend(image, Image.new("RGB", image.size, STYLE[cls][1]), .5), image, mask)
    return image


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--data", type=Path, default=ROOT / "data" / "rescuenet")
    ap.add_argument("--rows", type=int, default=6)
    a = ap.parse_args()
    obs = json.loads((UAV / "observations.json").read_text(encoding="utf-8"))["images"]
    obs.sort(key=lambda i: -i["truth"]["blocked"])
    fig, axes = plt.subplots(a.rows, 3, figsize=(10.5, 2.62 * a.rows), layout="constrained")
    for row, shot in zip(axes, obs):
        photo = Image.open(UAV / "images" / shot["file"]).convert("RGB")
        gt = remap(np.asarray(Image.open(next((a.data / "masks").glob(f"*/{Path(shot['file']).stem}.png")))))
        real = [(c, Image.fromarray(((gt == CLASSES.index(c) + 1) * 255).astype(np.uint8))) for c in ORDER]
        said = []
        for d in sorted(shot["detections"], key=lambda d: ORDER.index(d["cls"])):
            m = np.zeros(gt.shape, bool)  # các vòng chồng nhau tô theo luật chẵn lẻ
            for ring in d["outline"]:
                one = Image.new("1", photo.size)
                ImageDraw.Draw(one).polygon(ring, fill=1)
                m ^= np.asarray(one)
            said.append((d["cls"], Image.fromarray((m * 255).astype(np.uint8))))
        for ax, im in zip(row, (photo, tint(photo, real), tint(photo, said))):
            ax.imshow(im)
            ax.axis("off")
    for ax, title in zip(axes[0], ("Ảnh UAV", "Nhãn người gán", "YOLOv8n-seg")):
        ax.set_title(title, fontsize=12)
    fig.legend(handles=[Patch(color=c, label=n) for n, c in STYLE.values()], loc="outside lower center", ncols=4,
               frameon=False)
    fig.savefig(UAV / "hinh-yolo.png", dpi=130)


if __name__ == "__main__":
    main()
