"""Tinh chỉnh YOLOv8n-seg trên RescueNet, chọn trọng số theo tập val.

Mặc định dùng cách chia theo khu vực (`split.py`). Có GPU thì dùng GPU. Không có thì chạy CPU với bfloat16, nhanh gấp
đôi trên CPU có AMX hoặc AVX512-BF16.

    python scripts/rescuenet/train.py --data data/rescuenet/area.yaml
"""
from __future__ import annotations

import argparse

import torch
from ultralytics import YOLO
from ultralytics.engine import trainer as engine
from ultralytics.models.yolo.segment import SegmentationTrainer


class CpuTrainer(SegmentationTrainer):
    def _setup_train(self):
        super()._setup_train()
        self.amp = True
        self.model = self.model.to(memory_format=torch.channels_last)

    def preprocess_batch(self, batch):
        batch = super().preprocess_batch(batch)
        batch["img"] = batch["img"].to(memory_format=torch.channels_last)
        return batch


def sparse_val(trainer) -> None:
    """Chấm trên tập val ba epoch một lần và ở ba epoch cuối; chấm mọi epoch thì tốn gấp đôi thời gian trên CPU."""
    done = trainer.epoch + 1
    trainer.args.val = done % 3 == 0 or done > trainer.epochs - 3


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--data", default="data/rescuenet/area.yaml")
    ap.add_argument("--weights", default="yolov8n-seg.pt")
    ap.add_argument("--epochs", type=int, default=14)
    ap.add_argument("--imgsz", type=int, default=640)
    ap.add_argument("--batch", type=int, default=16)
    ap.add_argument("--project", default="runs/uav")
    ap.add_argument("--name", default="rescuenet")
    ap.add_argument("--fraction", type=float, default=1.0)
    ap.add_argument("--resume", action="store_true")
    a = ap.parse_args()
    gpu, extra = torch.cuda.is_available(), {}
    if not gpu:
        engine.autocast = lambda enabled, device="cpu": torch.autocast("cpu", torch.bfloat16, enabled=enabled)
        extra = {"trainer": CpuTrainer}
    weights = f"{a.project}/{a.name}/weights/last.pt" if a.resume else a.weights
    model = YOLO(weights)
    model.add_callback("on_train_epoch_start", sparse_val)
    model.train(
        data=a.data, epochs=a.epochs, imgsz=a.imgsz, batch=a.batch,
        device=0 if gpu else "cpu", workers=2, project=a.project, name=a.name, exist_ok=True, resume=a.resume,
        seed=0, deterministic=False, optimizer="AdamW", lr0=0.001, lrf=0.05,
        warmup_epochs=0.5, cos_lr=True, mosaic=0.5, close_mosaic=4,
        degrees=0, flipud=0.5, fliplr=0.5, scale=0.4, overlap_mask=True, fraction=a.fraction, plots=False,
        cache="ram", **extra)


if __name__ == "__main__":
    main()
