"""Đo mô hình trên tập test theo khu vực của RescueNet (xem split.py) và ghi artifacts/uav/evaluation.json.

Ba phép đo:
1. mAP theo từng lớp (hộp và mặt nạ), cách tính chuẩn của Ultralytics.
2. IoU theo điểm ảnh của mặt đường thông và mặt đường bị chặn.
3. Quyết định mà hệ thống thật sự dùng: ảnh này có đường bị chặn không (phần mặt đường bị chặn >= BLOCK), so với
   nhãn người gán. Ngưỡng tin cậy được chọn trên tập val, không đụng tới tập test.

    python scripts/rescuenet/evaluate.py --data data/rescuenet/area.yaml
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np
import yaml
from labels import CLASSES, remap
from PIL import Image
from ultralytics import YOLO

from research_core.uav.detector import IMGSZ, MIN_ROAD, WEIGHTS, road_view

ROOT = Path(__file__).resolve().parents[2]
BLOCK = 0.3  # mức đất đá thấp nhất khiến một loại xe (bán tải) không qua được
CLEAR, BLOCKED = CLASSES.index("road_clear") + 1, CLASSES.index("road_blocked") + 1
CONFS = (0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6)


def split_images(data: Path, part: str) -> list[Path]:
    """Ảnh của một tập trong file yaml: một thư mục, hoặc một file danh sách."""
    cfg = yaml.safe_load(data.read_text())
    src = Path(cfg["path"]) / cfg[part]
    return sorted(src.glob("*.jpg")) if src.is_dir() else sorted(map(Path, src.read_text().split()))


def predict(model: YOLO, images: list[Path]):
    """Mỗi ảnh: nhãn thật và các mặt nạ dự đoán, cùng ở độ phân giải của mô hình."""
    for path in images:
        r = model.predict(str(path), conf=min(CONFS), imgsz=IMGSZ, verbose=False)[0]
        mask = Image.open(path.parents[2] / "masks" / path.parent.name / f"{path.stem}.png")
        if r.masks is None:
            names, confs, masks = [], [], np.zeros((0, 480, 640), bool)
        else:
            names = [r.names[int(c)] for c in r.boxes.cls.tolist()]
            confs, masks = r.boxes.conf.tolist(), r.masks.data.numpy() > 0.5
        size = masks.shape[:0:-1]
        yield path.stem, remap(np.asarray(mask.resize(size, Image.NEAREST))), names, confs, masks


def truth_view(gt: np.ndarray) -> tuple[float, float]:
    road = np.isin(gt, (CLEAR, BLOCKED))
    return float(road.mean()), float((gt == BLOCKED).sum() / max(road.sum(), 1))


def decisions(model: YOLO, images: list[Path], confs) -> dict[float, dict]:
    out = {c: {"tp": 0, "fp": 0, "fn": 0, "tn": 0, "unseen": 0, "inter": [0, 0], "union": [0, 0]} for c in confs}
    for _, gt, names, scores, masks in predict(model, images):
        seen, share = truth_view(gt)
        for c, row in out.items():
            keep = [i for i, s in enumerate(scores) if s >= c]
            n = [names[i] for i in keep]
            view = road_view(n, [scores[i] for i in keep], masks[keep])
            for k, (cls, lab) in enumerate((("road_clear", CLEAR), ("road_blocked", BLOCKED))):
                got = [masks[i] for i in keep if names[i] == cls]
                pred = np.any(got, axis=0) if got else np.zeros(gt.shape, bool)
                row["inter"][k] += int((pred & (gt == lab)).sum())
                row["union"][k] += int((pred | (gt == lab)).sum())
            if seen < MIN_ROAD:
                continue
            real = share >= BLOCK
            if not view.usable:
                row["unseen"] += 1
                row["fn" if real else "tn"] += 1  # không thấy đường thì hệ thống coi như không có gì
                continue
            hit = view.blocked >= BLOCK
            row[("tp" if real else "fp") if hit else ("fn" if real else "tn")] += 1
    return out


def scores(r: dict) -> dict:
    p, q = r["tp"] / max(r["tp"] + r["fp"], 1), r["tp"] / max(r["tp"] + r["fn"], 1)
    n = r["tp"] + r["fp"] + r["fn"] + r["tn"]
    return {"images": n, **{k: r[k] for k in ("tp", "fp", "fn", "tn", "unseen")},
            "precision": round(p, 3), "recall": round(q, 3), "f1": round(2 * p * q / max(p + q, 1e-9), 3),
            "accuracy": round((r["tp"] + r["tn"]) / max(n, 1), 3),
            "iou_road_clear": round(r["inter"][0] / max(r["union"][0], 1), 3),
            "iou_road_blocked": round(r["inter"][1] / max(r["union"][1], 1), 3)}


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--data", type=Path, default=ROOT / "data" / "rescuenet" / "area.yaml")
    ap.add_argument("--weights", default=str(WEIGHTS))
    ap.add_argument("--out", type=Path, default=ROOT / "artifacts" / "uav" / "evaluation.json")
    a = ap.parse_args()
    model = YOLO(a.weights)
    m = model.val(data=str(a.data), split="test", imgsz=IMGSZ, batch=8, plots=False, verbose=False)
    per = {c: {"box50": round(float(m.box.ap50[i]), 3), "mask50": round(float(m.seg.ap50[i]), 3),
               "objects": int(m.nt_per_class[c])} for i, c in ((i, int(k)) for i, k in enumerate(m.box.ap_class_index))}
    images = {s: split_images(a.data, s) for s in ("train", "val", "test")}
    val = {c: scores(r) for c, r in decisions(model, images["val"], CONFS).items()}
    best = max(CONFS, key=lambda c: val[c]["f1"])
    test = scores(decisions(model, images["test"], (best,))[best])
    split = {s: len(v) for s, v in images.items()}
    out = {"dataset": "RescueNet", "split": split,
           "model": Path(a.weights).stem, "imgsz": IMGSZ, "conf": best, "block": BLOCK,
           "box": {"map50": round(float(m.box.map50), 3), "map": round(float(m.box.map), 3)},
           "mask": {"map50": round(float(m.seg.map50), 3), "map": round(float(m.seg.map), 3)},
           "classes": {CLASSES[c]: v for c, v in per.items()}, "road_test": test, "road_val": val[best],
           "val_f1_by_conf": {str(c): v["f1"] for c, v in val.items()}}
    a.out.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps(out, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
