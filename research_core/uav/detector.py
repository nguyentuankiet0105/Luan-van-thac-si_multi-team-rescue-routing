"""Adapter nhận diện: YOLOv8n-seg đã tinh chỉnh trên RescueNet (ảnh UAV thật sau bão).

Trọng số `models/rescuenet-yolov8n-seg.pt` do `scripts/rescuenet/train.py` tạo. Mô hình phân biệt được mặt đường
thông với mặt đường bị chặn (đất đá, cây đổ hoặc nước phủ lên), nên hệ chuyên gia nhận dữ kiện trực tiếp từ ảnh.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path
from typing import Protocol

import numpy as np

from .width import road_width_px

ROAD_CLEAR, ROAD_BLOCKED = "road_clear", "road_blocked"
WEIGHTS = Path(__file__).resolve().parents[2] / "models" / "rescuenet-yolov8n-seg.pt"
IMGSZ = 640
CONF = 0.25  # nhà, xe, nước: chỉ để hiển thị
ROAD_CONF = 0.1  # đường: ngưỡng cho F1 cao nhất trên tập val, do scripts/rescuenet/evaluate.py chọn
MIN_ROAD = 0.02  # mặt đường chiếm ít hơn mức này của ảnh thì không kết luận gì về đường


@dataclass(frozen=True)
class Detection:
    cls: str
    conf: float
    bbox: tuple[float, float, float, float]  # x1, y1, x2, y2 theo điểm ảnh
    outline: tuple[tuple[tuple[float, float], ...], ...] = ()  # các vòng của mặt nạ, tô theo luật chẵn lẻ

    @property
    def center(self) -> tuple[float, float]:
        x1, y1, x2, y2 = self.bbox
        return (x1 + x2) / 2, (y1 + y2) / 2

    def as_dict(self) -> dict:
        return {"cls": self.cls, "conf": round(self.conf, 3), "bbox": [round(v) for v in self.bbox],
                "outline": [[round(v) for p in ring for v in p] for ring in self.outline]}


@dataclass(frozen=True)
class RoadView:
    """Mặt đường nhìn thấy trên một ảnh."""

    seen: float  # phần ảnh là mặt đường
    blocked: float  # phần mặt đường bị chặn, 0..1

    @property
    def usable(self) -> bool:
        return self.seen >= MIN_ROAD


@dataclass(frozen=True)
class Frame:
    width: int
    height: int
    detections: list[Detection] = field(default_factory=list)
    road: RoadView = RoadView(0.0, 0.0)
    road_px: float | None = None  # bề rộng mặt đường, điểm ảnh của ảnh gốc


class Detector(Protocol):
    def detect(self, image: Path) -> Frame: ...


def road_view(names: list[str], confs: list[float], masks: np.ndarray) -> RoadView:
    """Gộp các mặt nạ (n x cao x rộng) thành tỉ lệ mặt đường. Chỗ hai lớp chồng nhau thì lớp chắc chắn hơn thắng."""
    if not names:
        return RoadView(0.0, 0.0)
    best = {c: np.zeros(masks.shape[1:]) for c in (ROAD_CLEAR, ROAD_BLOCKED)}
    for name, conf, m in zip(names, confs, masks):
        if name in best:
            best[name] = np.maximum(best[name], np.asarray(m, bool) * conf)
    blocked = best[ROAD_BLOCKED] > best[ROAD_CLEAR]
    road = (best[ROAD_CLEAR] > 0) | blocked
    n = int(road.sum())
    return RoadView(n / road.size, int(blocked.sum()) / n if n else 0.0)


def _outline(mask: np.ndarray) -> tuple[tuple[tuple[float, float], ...], ...]:
    """Đường viền các mảng và lỗ đủ lớn của một mặt nạ, đã bớt điểm."""
    import cv2

    rings, _ = cv2.findContours(mask.astype(np.uint8), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_SIMPLE)
    slim = [cv2.approxPolyDP(r, mask.shape[1] / 500, True)[:, 0] for r in rings
            if cv2.contourArea(r) >= mask.size * 1e-4]
    return tuple(tuple((float(x), float(y)) for x, y in r) for r in slim if len(r) >= 3)


def _width(names: list[str], masks: np.ndarray, width: int) -> float | None:
    """Xe nằm trên đường che mất mặt đường, nên tính cả phần mặt nạ của xe."""
    if not any(n in (ROAD_CLEAR, ROAD_BLOCKED) for n in names):
        return None
    step = max(1, round(masks.shape[2] / IMGSZ))
    keep = [np.asarray(m, bool)[::step, ::step] for n, m in zip(names, masks)
            if n in (ROAD_CLEAR, ROAD_BLOCKED, "vehicle")]
    px = road_width_px(np.logical_or.reduce(keep))
    return px and px * step * width / masks.shape[2]


class YoloDetector:
    def __init__(self, weights: str | Path = WEIGHTS, road_conf: float = ROAD_CONF, conf: float = CONF,
                 imgsz: int = IMGSZ):
        from ultralytics import YOLO

        self.model, self.road_conf, self.conf, self.imgsz = YOLO(str(weights)), road_conf, conf, imgsz

    def detect(self, image: Path) -> Frame:
        r = self.model.predict(str(image), conf=min(self.conf, self.road_conf), imgsz=self.imgsz,
                               retina_masks=True, verbose=False)[0]
        h, w = r.orig_shape
        if r.masks is None or not len(r.boxes):
            return Frame(w, h)
        def enough(cls: int, conf: float) -> bool:
            return conf >= (self.road_conf if r.names[cls] in (ROAD_CLEAR, ROAD_BLOCKED) else self.conf)

        r = r[[i for i, (c, s) in enumerate(zip(r.boxes.cls.int().tolist(), r.boxes.conf.tolist())) if enough(c, s)]]
        if not len(r.boxes):
            return Frame(w, h)
        names = [r.names[int(c)] for c in r.boxes.cls.tolist()]
        confs = r.boxes.conf.tolist()
        masks = r.masks.data.cpu().numpy() > 0.5
        dets = [Detection(n, c, tuple(b), _outline(m))
                for n, c, b, m in zip(names, confs, r.boxes.xyxy.tolist(), masks)]
        return Frame(w, h, dets, road_view(names, confs, masks), _width(names, masks, w))
