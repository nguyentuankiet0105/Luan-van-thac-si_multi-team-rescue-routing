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
| Nhiệm vụ 3D | Khu đường Hàm Nghi dựng bằng Three.js, chơi như một trò chơi: chọn 1 đến 6 UAV, lái một chiếc hoặc để cả đội tự bay quét khu phố rồi bay thấp dọc từng kiệt; mỗi đoạn kiệt quét xong có bề rộng, khoảng trống phía trên và loại xe vào được, tải về được dạng bảng CSV; bấm vào một điểm có người, sự cố, đoạn đường hoặc bản đồ nhỏ để camera bay lại gần và xem cảnh báo của nơi đó; xem đàn kiến tìm tuyến; xem "đường huyết mạch", tức đoạn mà nếu mất thêm thì có người không còn xe đường bộ nào tới được; xem ảnh UAV thật mà YOLO vừa đọc ở từng đoạn đường; đi theo từng đội cứu hộ từ trạm chỉ huy, đón người, hết chỗ thì đưa về trạm rồi đi tiếp, qua các đợt nước lên, cây đổ, nhà sập, cháy và rò điện |
| Địa bàn | Chọn một khu bất kỳ trên bản đồ, trang tải dữ liệu bản đồ mở, dựng phố 3D và tìm tuyến ngay trong trình duyệt. Thêm được ảnh UAV của bạn (đọc GPS trong ảnh, YOLO tìm đường bị chặn), tự đặt người cần cứu, trạm, đường có vấn đề và số đội xe; lưu thành file để mở ở máy khác |
| Ảnh UAV | Ảnh UAV thật sau bão, YOLO tìm mặt đường bị chặn và đối chiếu với nhãn người gán; bề rộng mặt đường đo từ mặt nạ YOLO; tự chạy YOLO trên ảnh của bạn ngay trong trình duyệt; bảng độ chính xác |
| Kết quả nghiên cứu | Kết luận chính, biểu đồ hồi phục; bảng số liệu và kiểm định Wilcoxon nằm trong phần mở rộng |

![UAV quét khu phố Hàm Nghi trong Nhiệm vụ 3D](docs/hinh/nhiem-vu-3d.jpg)

## Địa bàn và bộ dữ liệu khác

Trên web: mở mục **Địa bàn**, chọn khu rồi bấm *Dựng khu này* (tải 30 đến 80 MB, chừng một phút). Không cần máy chủ: trình duyệt chạy nguyên mã Python của `research_core` bằng [Pyodide](https://pyodide.org). Địa bàn nằm trong trình duyệt của người dùng, ảnh UAV không được gửi đi đâu.

Trên máy, dựng ra cùng loại file rồi mở bằng nút *Mở file*:

```bash
pip install -e ".[data]"
python scripts/area.py 16.4637 107.5905 --name "Bờ nam sông Hương, Huế" --out hue.json
```

## Phòng chỉ huy

Trang **Chỉ huy** cho bạn tự giao điểm cho từng đội rồi so với đàn kiến. Mở mục Tình huống để thử: đường chỉ biết khi UAV báo về, phải đi tìm người, ưu tiên người nguy cấp, UAV thả thuốc và nước, phương án chịu được bất ngờ, xin thêm xe. Xuồng chỉ chạy trên nước và trả người ở điểm tập kết để xe đường bộ đón tiếp; người chờ cứu chỉ đi bộ theo lối an toàn tới điểm được chỉ định. Diễn tập xong có thể phát lại trong 3D. Ở trang **Địa bàn**, mục Đọc tin kêu cứu biến tin nhắn thành điểm cần cứu sau khi bạn xác nhận.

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
python -m research_core.experiments.cli field               # diễn tập thực địa, tách riêng, khoảng một giờ với 4 nhân
```

Cùng seed cho cùng kết quả, trừ các cột thời gian (ms). Kết quả và cách đọc: [docs/THUC-NGHIEM.md](docs/THUC-NGHIEM.md).

## Tầng ảnh UAV

YOLOv8n-seg được tinh chỉnh trên [RescueNet](https://doi.org/10.1038/s41597-023-02799-4): 4.494 ảnh UAV chụp thật ở Florida sau bão Michael (10/2018), có nhãn đường thông và đường bị chặn. Trọng số đã huấn luyện nằm sẵn trong `models/`, 16 ảnh lấy ngẫu nhiên từ tập kiểm tra nằm trong `artifacts/uav/images`. Cách làm, số đo và giới hạn: [docs/YOLO-UAV.md](docs/YOLO-UAV.md).

```bash
pip install -e ".[uav]"
python -m research_core.experiments.cli uav                 # nhận diện, ghi artifacts/uav/observations.json
python -m research_core.experiments.cli plan --graph danang-hamnghi --seed 11 --sites 16 --events 2 --event-gap 15 \
  --vehicles heavy pickup motorbike motorbike boat \
  --time-budget 65 --incidents 3 --uav artifacts/uav/observations.json --id ham-nghi --title "Khu Hàm Nghi, ngập và nhiều sự cố"
```

Dùng ảnh khác: chép ảnh chụp thẳng từ trên xuống vào một thư mục rồi thêm `--images thu-muc`. Trang Ảnh UAV cũng nhận ảnh của bạn và chạy YOLO ngay trong trình duyệt.

Huấn luyện và đo lại từ đầu (tải khoảng 22 GB, giữ lại 2 GB; không có GPU thì mất khoảng 2 giờ trên 4 nhân):

```bash
pip install -e ".[train]"
python scripts/rescuenet/prepare.py                         # tải ảnh, đổi nhãn sang dạng YOLO
python scripts/rescuenet/split.py                           # chia lại theo khu vực, bỏ ảnh chụp chồng lên nhau
python scripts/rescuenet/train.py                           # tập train, chọn trọng số theo tập val
python scripts/rescuenet/export.py --weights runs/uav/rescuenet/weights/best.pt
python scripts/rescuenet/evaluate.py                        # đo trên những khu vực mô hình chưa thấy
python scripts/rescuenet/samples.py                         # rút ảnh test cho web
```

## Kiểm thử

```bash
pytest -q
npm --prefix apps/web test
ruff check .
lint-imports
```

## Tài liệu

- [docs/KIEN-TRUC.md](docs/KIEN-TRUC.md): kiến trúc, phát biểu bài toán, quyết định thiết kế, giới hạn.
- [docs/THUC-NGHIEM.md](docs/THUC-NGHIEM.md): kết quả và kết luận rút ra được.
- [docs/YOLO-UAV.md](docs/YOLO-UAV.md): dữ liệu, huấn luyện và độ chính xác của YOLO trên ảnh UAV.
- [artifacts/report/TABLES.md](artifacts/report/TABLES.md): toàn bộ bảng số liệu.

## Nguồn dữ liệu và giấy phép

- Mạng đường: © OpenStreetMap contributors, qua Overture Maps bản 2026-12-16.0, giấy phép ODbL 1.0. Dựng lại bằng `pip install -e ".[data]"` rồi `python scripts/build_graphs.py` (thêm tên đồ thị, ví dụ `danang-hamnghi`, để chỉ dựng một khu).
- Độ cao: AWS Terrain Tiles.
- Nhiệm vụ 3D: dấu nhà của OpenStreetMap, Microsoft, Google và tên cửa hàng của Meta, Microsoft, Foursquare, AllThePlaces qua Overture Maps cùng bản trên. Dựng lại bằng `python scripts/build_scene3d.py`. Kịch bản và lịch chạy lấy từ `artifacts/runs/ham-nghi.json.gz`.
- Nhà trong cảnh 3D được đối chiếu với [Google Open Buildings](https://sites.research.google/gr/open-buildings/) v3, lấy từ bản gộp của VIDA (ODbL 1.0), và Open Buildings 2.5D Temporal mốc 2023 (CC BY 4.0). Cây ở khu Hàm Nghi lấy từ Version 2 High Resolution Canopy Height Maps (CHMv2), Meta và World Resources Institute, 2026, [AWS Open Data](https://registry.opendata.aws/dataforgood-fb-forestsv2) (CC BY 4.0). Source imagery for CHM © 2016 Vantor. Không dùng dữ liệu Google Maps.
- Trang Địa bàn: đọc thẳng cùng các lớp Overture Maps nói trên từ S3 công khai, luôn lấy bản phát hành mới nhất; tìm địa danh bằng Nominatim của OpenStreetMap.
- Ảnh UAV và nhãn: RescueNet (Rahnemoonfar, Chowdhury, Murphy, 2023). Bản phát hành gốc của tác giả trên [figshare](https://doi.org/10.6084/m9.figshare.c.6647354) ghi CC0; bản đóng gói lại dùng để tải ghi CC BY 4.0. Ảnh trong repo đã được thu về 1280 × 960.
- Ultralytics YOLOv8: AGPL-3.0. Trọng số trong `models/` và `apps/web/public/yolo/` được tinh chỉnh từ trọng số của Ultralytics nên cũng theo AGPL-3.0.
- ONNX Runtime Web: MIT. Pyodide: MPL-2.0. NumPy: BSD-3-Clause. Shapely: BSD-3-Clause, kèm GEOS: LGPL-2.1. PyYAML: MIT. hyparquet, exifr: MIT.

Hệ số của luật và năng lực phương tiện là giả định mô phỏng. Không dùng cho cứu hộ thật khi chưa hiệu chỉnh.
