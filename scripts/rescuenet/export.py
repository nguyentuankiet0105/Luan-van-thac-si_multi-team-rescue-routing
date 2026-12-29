"""Đưa trọng số đã huấn luyện vào sản phẩm: models/*.pt cho Python và model.onnx cho trình duyệt.

    python scripts/rescuenet/export.py --weights runs/uav/rescuenet/weights/best.pt
"""
from __future__ import annotations

import argparse
import shutil
from pathlib import Path

from ultralytics import YOLO

from research_core.uav.detector import IMGSZ, WEIGHTS

WEB = Path(__file__).resolve().parents[2] / "apps" / "web" / "public" / "yolo" / "model.onnx"


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--weights", type=Path, required=True)
    a = ap.parse_args()
    WEIGHTS.parent.mkdir(exist_ok=True)
    shutil.copy(a.weights, WEIGHTS)
    made = YOLO(str(WEIGHTS)).export(format="onnx", imgsz=IMGSZ, dynamic=True, simplify=True, opset=17, device="cpu")
    shutil.move(made, WEB)
    for p in (WEIGHTS, WEB):
        print(f"{p}: {p.stat().st_size / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
