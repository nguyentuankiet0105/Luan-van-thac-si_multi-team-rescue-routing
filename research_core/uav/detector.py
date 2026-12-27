"""Adapter nhận diện: YOLOv8 với trọng số có sẵn, chỉ suy luận, không huấn luyện.

Mặc định dùng YOLOv8n-OBB, bản huấn luyện sẵn trên ảnh chụp từ trên cao (DOTA). Bản COCO vẫn dùng được
(`weights="yolov8n.pt"`) nhưng COCO là ảnh chụp ngang tầm mắt nên bỏ sót hầu hết xe nhìn từ trên xuống.
Không bản nào có lớp ngập lụt hay sạt lở.
"""
from __future__ import annotations

from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Protocol

VEHICLE_CLASSES = {"car", "truck", "bus", "motorcycle", "boat"}
PERSON = "person"
ALIAS = {"small vehicle": "car", "large vehicle": "truck"}  # tên lớp của DOTA


@dataclass(frozen=True)
class Detection:
    cls: str
    conf: float
    bbox: tuple[float, float, float, float]  # x1, y1, x2, y2 theo điểm ảnh

    @property
    def center(self) -> tuple[float, float]:
        x1, y1, x2, y2 = self.bbox
        return (x1 + x2) / 2, (y1 + y2) / 2

    def as_dict(self) -> dict:
        d = asdict(self)
        return d | {"conf": round(self.conf, 3), "bbox": [round(v, 1) for v in self.bbox]}


class Detector(Protocol):
    def detect(self, image: Path) -> tuple[list[Detection], tuple[int, int]]:
        """Trả về các phát hiện và kích thước ảnh (rộng, cao)."""


class YoloDetector:
    def __init__(self, weights: str = "yolov8n-obb.pt", conf: float = 0.4, imgsz: int = 1024):
        from ultralytics import YOLO

        self.model, self.conf, self.imgsz = YOLO(weights), conf, imgsz

    def detect(self, image: Path) -> tuple[list[Detection], tuple[int, int]]:
        r = self.model.predict(str(image), conf=self.conf, imgsz=self.imgsz, agnostic_nms=True, verbose=False)[0]
        found = r.obb if r.obb is not None else r.boxes
        keep = VEHICLE_CLASSES | {PERSON}
        out = []
        for box, conf, cls in zip(found.xyxy.tolist(), found.conf.tolist(), found.cls.tolist()):
            name = r.names[int(cls)]
            name = ALIAS.get(name, name)
            if name in keep:
                out.append(Detection(name, float(conf), tuple(map(float, box))))
        return out, (r.orig_shape[1], r.orig_shape[0])
