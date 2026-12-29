"""Chia lại RescueNet theo khu vực: ảnh kiểm tra không chụp chồng lên bất kỳ ảnh nào dùng để học.

Cách chia của tác giả là ngẫu nhiên trên các ảnh chụp liên tiếp, nên gần như ảnh test nào cũng có ảnh train chụp chồng
lên cùng chỗ và số đo cao hơn thực tế. Ở đây:
1. Cắt dãy ảnh thành các khối BLOCK số liên tiếp, giao cả khối cho train, val hoặc test.
2. Với mỗi ảnh test và val, tìm các ảnh giống nhất ở tập khác (đặc trưng của YOLO, và các số lân cận), so khớp điểm đặc
   trưng ORB và phép biến đổi phẳng để biết có chụp chồng nhau không.
3. Bỏ khỏi train mọi ảnh chồng với test hoặc val, bỏ khỏi val mọi ảnh chồng với test.

    python scripts/rescuenet/split.py --data data/rescuenet      # ghi area.yaml, area-{train,val,test}.txt
"""
from __future__ import annotations

import argparse
import json
import random
from multiprocessing import Pool
from pathlib import Path

import cv2
import numpy as np
import yaml
from labels import CLASSES

BLOCK = 60
SHARE = {"test": 0.12, "val": 0.08}
NEAREST, AROUND = 25, 6  # số ảnh giống nhất và số ảnh trước/sau được đem so khớp
INLIERS = 25
TAG = f"{CLASSES.index('road_blocked')} "


def number(p: Path) -> int:
    return int(p.stem.split("-")[1])


def assign(images: list[Path], blocked: dict[Path, bool], seed: int) -> dict[Path, str]:
    """Giao khối ngẫu nhiên cho tới khi mỗi tập đủ số ảnh có đường bị chặn (lớp hiếm nhất)."""
    blocks: dict[int, list[Path]] = {}
    for p in images:
        blocks.setdefault(number(p) // BLOCK, []).append(p)
    order = list(blocks)
    random.Random(f"area-{seed}").shuffle(order)
    total, out = sum(blocked.values()), {p: "train" for p in images}
    for part, share in SHARE.items():
        got = 0
        while got < share * total:
            for p in blocks[order.pop()]:
                out[p] = part
                got += blocked[p]
    return out


def features(p: Path):
    cv2.setNumThreads(1)
    k, d = cv2.ORB_create(1200).detectAndCompute(cv2.resize(cv2.imread(str(p), 0), (640, 480)), None)
    return (np.float32([x.pt for x in k]), d) if d is not None else (np.zeros((0, 2), np.float32), None)


def overlaps(job) -> bool:
    (ka, da), (kb, db) = (ORB[j] for j in job)
    if da is None or db is None or len(db) < 2:
        return False
    m = [q[0] for q in cv2.BFMatcher(cv2.NORM_HAMMING).knnMatch(da, db, k=2)
         if len(q) == 2 and q[0].distance < 0.75 * q[1].distance]
    if len(m) < INLIERS:
        return False
    _, ok = cv2.findHomography(ka[[x.queryIdx for x in m]], kb[[x.trainIdx for x in m]], cv2.RANSAC, 4)
    return ok is not None and int(ok.sum()) >= INLIERS


ORB: dict[Path, tuple] = {}


def main() -> None:
    from ultralytics import YOLO

    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--data", type=Path, default=Path("data/rescuenet"))
    ap.add_argument("--seed", type=int, default=0)
    ap.add_argument("--workers", type=int, default=4)
    a = ap.parse_args()
    root = a.data.resolve()
    images = sorted((root / "images").glob("*/*.jpg"), key=number)
    blocked = {p: any(x.startswith(TAG) for x in (root / "labels" / p.parent.name / f"{p.stem}.txt")
                      .read_text().splitlines()) for p in images}
    part = assign(images, blocked, a.seed)
    model = YOLO("yolov8n.pt")
    vec = np.stack([v.numpy() for i in range(0, len(images), 32)
                    for v in model.embed([str(p) for p in images[i:i + 32]], imgsz=320, verbose=False)])
    vec /= np.linalg.norm(vec, axis=1, keepdims=True)
    rank = {"test": 2, "val": 1, "train": 0}
    level = np.array([rank[part[p]] for p in images])
    nums = np.array([number(p) for p in images])
    with Pool(a.workers) as pool:
        ORB.update(zip(images, pool.imap(features, images, 32)))
    jobs = []
    for i, p in enumerate(images):
        lower = np.flatnonzero(level < level[i])
        if len(lower):
            near = lower[np.argsort(-(vec[lower] @ vec[i]))[:NEAREST]]
            side = lower[np.abs(nums[lower] - nums[i]) <= AROUND]
            jobs += [(p, images[j]) for j in {*near.tolist(), *side.tolist()}]
    with Pool(a.workers) as pool:  # các tiến trình con thừa hưởng ORB đã tính
        hits = pool.map(overlaps, jobs, 64)
    drop = {b for (_, b), h in zip(jobs, hits) if h}
    info = {"seed": a.seed, "pairs": len(jobs), "dropped": len(drop)}
    for s in ("train", "val", "test"):
        keep = [p for p in images if part[p] == s and p not in drop]
        (root / f"area-{s}.txt").write_text("\n".join(map(str, keep)))
        info[s] = {"images": len(keep), "road_blocked": sum(blocked[p] for p in keep)}
    cfg = yaml.safe_load((root / "data.yaml").read_text())
    (root / "area.yaml").write_text(yaml.safe_dump(
        cfg | {s: f"area-{s}.txt" for s in ("train", "val", "test")}, sort_keys=False))
    (root / "area.json").write_text(json.dumps(info, indent=1))
    print(json.dumps(info))


if __name__ == "__main__":
    main()
