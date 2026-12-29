# Hệ thống hỗ trợ lập kế hoạch tuyến cứu hộ đa đội

Mã nguồn đề tài *"Hệ thống hỗ trợ lập kế hoạch tuyến cứu hộ đa đội dựa trên dữ liệu không gian UAV và thuật toán tối ưu đàn kiến đa mục tiêu có ràng buộc"*.

Sau thiên tai, nhiều đoạn đường bị chặn hoặc chỉ một số phương tiện đi được. Hệ thống phân công và định tuyến cho nhiều đội cứu hộ, trả về một tập phương án Pareto theo ba tiêu chí (thời gian, rủi ro, số điểm bỏ lại) và lập lại kế hoạch khi tình trạng đường thay đổi. Mỗi xe có sức chứa riêng: đầy thì về trạm trả người rồi đi tiếp, và mọi tuyến đều kết thúc ở trạm. Mạng đường là dữ liệu OpenStreetMap thật ở trung tâm Đà Nẵng, quanh đường Hàm Nghi.

![Các đội di chuyển trên bản đồ](docs/hinh/mo-phong.jpg)

## Bản web trực tuyến

<https://nguyentuankiet0105.github.io/Luan-van-thac-si_multi-team-rescue-routing/>

Đây là bản tĩnh trên GitHub Pages, tự cập nhật mỗi khi nhánh `main` đổi. Nó hiển thị các tình huống đã lưu trong `artifacts/runs`: chạy lệnh `plan`, commit kết quả rồi push là tình huống mới xuất hiện. Cần bật một lần tại Settings → Pages → Source: GitHub Actions.

## Chạy thử

Cần Python 3.11 trở lên và Node.js 22. Repo đã có sẵn đồ thị và bốn tình huống mẫu.

```bash
# Cửa sổ 1: API
python -m venv .venv
source .venv/bin/activate          # Windows PowerShell: .venv\Scripts\Activate.ps1
pip install -e ".[api,plot,dev]"
uvicorn apps.api.main:app --port 8000

# Cửa sổ 2: web
cd apps/web
npm ci
npm run build
npm start                          # mở http://localhost:3000
```

Hoặc dùng Docker: `docker compose up --build`.

| Màn hình | Nội dung |
|---|---|
| Mô phỏng | Trọn một chiến dịch: sự cố làm đường nào bị chặn, đàn kiến tìm phương án qua từng vòng lặp, rồi các xe đi tiếp từ chỗ đang đứng cho tới sự cố kế tiếp. Bấm vào đoạn đường để xem hệ chuyên gia kết luận thế nào; in được lịch trình các đội |
| Nhiệm vụ 3D | Khu đường Hàm Nghi dựng bằng Three.js, chơi như một trò chơi: lái UAV (hoặc để tự bay) quét khu phố, chỗ quét tới đâu hiện ra tới đó; bấm vào một điểm có người, sự cố, đoạn đường hoặc bản đồ nhỏ để camera bay lại gần và xem cảnh báo của nơi đó; xem đàn kiến tìm tuyến; đi theo từng đội cứu hộ từ trạm chỉ huy, đón người, hết chỗ thì đưa về trạm rồi đi tiếp, qua các đợt nước lên, cây đổ, nhà sập, cháy và rò điện |
| Ảnh UAV | Kết quả YOLO và đoạn đường có vật cản |
| Kết quả nghiên cứu | Kết luận chính, biểu đồ hồi phục; bảng số liệu và kiểm định Wilcoxon nằm trong phần mở rộng |

![UAV quét khu phố Hàm Nghi trong Nhiệm vụ 3D](docs/hinh/nhiem-vu-3d.jpg)

## Lập kế hoạch cho tình huống mới

```bash
python -m research_core.experiments.cli plan --graph danang-medium --seed 7 \
  --intensity high --vehicles heavy pickup motorbike boat --id tinh-huong-7 --title "Tình huống 7"
```

Thêm `--incidents 3` để có cây đổ, sập công trình, cháy và rò điện (mỗi loại 3 chỗ). Tải lại trang web để thấy lần chạy mới. Xem mọi tham số bằng `plan --help`. Với Docker, thư mục `artifacts` được gắn vào container nên cũng thấy ngay.

## Chạy lại thực nghiệm

```bash
python -m research_core.experiments.cli suite               # 19 bộ, khoảng 11 phút với 4 nhân
python -m research_core.experiments.cli studies             # oracle, nghiệm chính xác, độ nhạy, ba phương tiện
python -m research_core.experiments.cli wilcoxon --baseline mmas_plain --treatment mmas_warm
python -m research_core.experiments.cli report              # bảng và hình vào artifacts/report
```

Cùng seed cho cùng kết quả, trừ các cột thời gian (ms). Kết quả và cách đọc: [docs/THUC-NGHIEM.md](docs/THUC-NGHIEM.md).

## Tầng ảnh UAV

```bash
pip install -e ".[uav]"
python scripts/fetch_uav_images.py                          # 12 ảnh RescueNet, khoảng 60 MB
python -m research_core.experiments.cli uav --images artifacts/uav/images --seed 4
python -m research_core.experiments.cli plan --seed 4 --uav artifacts/uav/observations.json --id co-uav
```

## Kiểm thử

```bash
pytest -q
ruff check .
lint-imports
```

## Tài liệu

- [docs/KIEN-TRUC.md](docs/KIEN-TRUC.md): kiến trúc, phát biểu bài toán, quyết định thiết kế, giới hạn.
- [docs/THUC-NGHIEM.md](docs/THUC-NGHIEM.md): kết quả và kết luận rút ra được.
- [artifacts/report/TABLES.md](artifacts/report/TABLES.md): toàn bộ bảng số liệu.

## Nguồn dữ liệu và giấy phép

- Mạng đường: © OpenStreetMap contributors, qua Overture Maps bản 2026-12-16.0, giấy phép ODbL 1.0. Dựng lại bằng `pip install -e ".[data]"` rồi `python scripts/build_graphs.py`.
- Độ cao: AWS Terrain Tiles.
- Nhiệm vụ 3D: dấu nhà của OpenStreetMap, Microsoft, Google và tên cửa hàng của Meta, Microsoft, Foursquare, AllThePlaces qua Overture Maps cùng bản trên. Dựng lại bằng `python scripts/build_scene3d.py`. Kịch bản và lịch chạy lấy từ `artifacts/runs/ham-nghi.json.gz`.
- Ảnh UAV: RescueNet (Rahnemoonfar, Chowdhury, Murphy, 2023). Các nơi phát hành ghi giấy phép khác nhau nên repo và bản web trực tuyến không chứa ảnh.
- Ultralytics YOLOv8: AGPL-3.0, chỉ cần khi cài phần `[uav]`.

Hệ số của luật và năng lực phương tiện là giả định mô phỏng. Không dùng cho cứu hộ thật khi chưa hiệu chỉnh.
