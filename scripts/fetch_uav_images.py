"""Tải các ảnh UAV mẫu của bộ RescueNet (sau bão Michael, Florida, 2018) vào artifacts/uav/images.

Nguồn: Rahnemoonfar, Chowdhury, Murphy (2023), doi:10.1038/s41597-023-02799-4, bản đóng gói
isp-uv-es/rescuenet-taco trên Hugging Face. Ảnh không được đưa vào repo; hãy xem giấy phép của bộ dữ liệu
trước khi phân phối lại. Chỉ tải đúng các ảnh cần dùng (khoảng 5 MB mỗi ảnh) nhờ HTTP Range.
"""
from __future__ import annotations

import argparse
import io
import urllib.request
import zipfile
from pathlib import Path

URL = "https://huggingface.co/datasets/isp-uv-es/rescuenet-taco/resolve/main/rescuenet.0001.zip"
# 12 khung hình đầu tiên có cả phương tiện (> 0,08% điểm ảnh) và mặt đường (> 3%) theo nhãn của bộ dữ liệu.
FRAMES = (3, 9, 21, 26, 27, 28, 29, 30, 31, 34, 37, 38)
OUT = Path(__file__).resolve().parents[1] / "artifacts" / "uav" / "images"


class RemoteFile(io.RawIOBase):
    """File chỉ đọc qua HTTP Range, đủ cho zipfile."""

    def __init__(self, url: str):
        self.url, self.pos = url, 0
        with self._get(0, 0) as r:
            self.size = int(r.headers["Content-Range"].split("/")[1])

    def _get(self, a: int, b: int):
        req = urllib.request.Request(self.url, headers={"Range": f"bytes={a}-{b}"})
        return urllib.request.urlopen(req, timeout=120)

    def seekable(self) -> bool:
        return True

    def readable(self) -> bool:
        return True

    def seek(self, offset: int, whence: int = 0) -> int:
        self.pos = offset + (0, self.pos, self.size)[whence]
        return self.pos

    def tell(self) -> int:
        return self.pos

    def readinto(self, buf) -> int:
        if self.pos >= self.size:
            return 0
        with self._get(self.pos, min(self.pos + len(buf), self.size) - 1) as r:
            data = r.read()
        buf[: len(data)] = data
        self.pos += len(data)
        return len(data)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--out", type=Path, default=OUT)
    a = ap.parse_args()
    a.out.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(io.BufferedReader(RemoteFile(URL), 1 << 20)) as z:
        for k in FRAMES:
            path = a.out / f"rescuenet-{k:03}.jpg"
            if not path.exists():
                path.write_bytes(z.read(f"DATA/{k}/image.jpg"))
            print(path)
