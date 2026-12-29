# Kiến trúc và quyết định thiết kế

## Luồng dữ liệu

```mermaid
flowchart LR
    I["Ảnh UAV"] --> Y["YOLOv8n-OBB<br/>phương tiện"]
    Y --> H["Dữ kiện nguy cơ<br/>trên từng cạnh"]
    K["Kịch bản có seed<br/>ngập, sạt lở, vật cản, cầu"] --> H
    H --> E["Hệ chuyên gia<br/>26 luật YAML"]
    E --> R["G_road<br/>vector khả thông"]
    R --> O["Oracle<br/>Dijkstra / D* Lite"]
    O --> T["G_task<br/>ma trận chi phí"]
    T --> M["MMAS đa mục tiêu"]
    M --> A["Tập Pareto<br/>artifact JSON"]
    A --> W["API chỉ đọc và web"]
```

## Các module

| Module | Trách nhiệm |
|---|---|
| `domain` | Khái niệm của bài toán; không import module nào khác |
| `roadgraph` | Mạng đường thật (OSM), đồ thị tổng hợp cho kiểm thử, lớp khả thông |
| `hazard` | Sinh kịch bản có cấu trúc, có seed |
| `expert` | Suy diễn tiến trên luật YAML, có vết giải thích |
| `oracle` | Dijkstra, D\* Lite, cache ma trận chi phí theo cặp bẩn |
| `objectives` | Bài toán trên `G_task`, tập Pareto, hypervolume |
| `mmas` | `PheromoneStore`, mô hình ảnh hưởng γ, bộ giải MMAS |
| `baselines` | NSGA-II, thuật toán chính xác K = 1, Dijkstra chi phí gộp |
| `uav` | YOLO, quy đổi điểm ảnh sang tọa độ, gắn phát hiện vào mạng đường |
| `experiments` | Runner, kiểm định, artifact, báo cáo, dòng lệnh |
| `apps/api`, `apps/web` | Chỉ đọc artifact, không gọi thuật toán |

`lint-imports` kiểm tra bốn ràng buộc phụ thuộc giữa các module.

## Phát biểu bài toán đang cài đặt

- Mỗi đội k có căn cứ, loại phương tiện, giới hạn thời gian `T_k` và nhiên liệu `B_k`.
- Mỗi điểm được phục vụ nhiều nhất một lần; được phép bỏ lại điểm.
- Tối thiểu vector `(tổng phút của các đội, rủi ro tích lũy, số điểm bỏ lại)`. Phút gồm cả thời gian cứu hộ tại điểm.
- Đội kết thúc tại điểm cuối cùng, không tính đường về căn cứ. Chưa giới hạn số người mỗi xe chở được.
- Riêng web chiếu thêm chặng về: trường `home` ở mốc cuối của artifact là đường nhanh nhất từ điểm cuối tới căn cứ gần nhất. Chặng này không nằm trong mục tiêu, quỹ thời gian hay số liệu thực nghiệm.
- Rủi ro trên một cạnh bằng mức rủi ro (0 đến 1) nhân chiều dài theo km, cộng dồn dọc tuyến.

## Quyết định đang dùng, cần giảng viên xác nhận

| Vấn đề | Lựa chọn | Phương án khác đã cài sẵn |
|---|---|---|
| Oracle với hai mục tiêu | Chỉ tối thiểu thời gian, rủi ro tính kèm | `risk_weight` trong `PassabilityLayer` |
| Cộng rủi ro dọc tuyến | Tổng | `risk_mode`: `max`, `neglog` |
| Thước đo γ | Thay đổi chi phí tương đối của cặp, bị chặn thì bằng 1 | `binary`, `eta`, `full`, `none` |
| Trục mục tiêu thứ ba | Số điểm bỏ lại | |

## Giới hạn cần nêu trong luận văn

- **Thực nghiệm và web dùng hai kiểu tái tối ưu khác nhau.** Trong bộ thực nghiệm, mỗi mốc lập lại kế hoạch từ căn cứ để mọi thuật toán gặp đúng cùng một chuỗi bài toán và so sánh ghép cặp có nghĩa. Trên web (`experiments/rolling.py`), các đội đi tiếp từ chỗ đang đứng: làm nốt việc dở, điểm đã xong không tính lại, thời gian và nhiên liệu trừ dần. Số liệu của luận văn lấy từ bộ thực nghiệm, không lấy từ web.
- **Phương án được thi hành trên web** là phương án cứu nhiều điểm nhất, rồi mới xét hàm vô hướng. Dùng hàm vô hướng một mình sẽ bỏ lại điểm vẫn tới được khi quỹ thời gian gần cạn.
- **Hệ số là giả định.** Năng lực phương tiện, hệ số luật và bề rộng đường theo cấp đường chưa được đơn vị cứu hộ hiệu chỉnh.
- **Mỗi chặng chỉ có một đường đi** (đường nhanh nhất). Thuật toán chính xác vì thế tối ưu trên `G_task`, không phải trên mọi đường đi của `G_road`.
- **DEM có độ phân giải khoảng 30 m**, đủ để phân biệt vùng trũng nhưng không đủ để mô phỏng thủy lực.
- **Chiếu lại quá trình tìm.** Artifact lưu từng vòng lặp của phương án đề xuất: hai nghiệm đang thử, nghiệm tốt nhất và các điểm mới vào tập Pareto. Web chỉ chiếu lại dữ liệu này, không chạy thuật toán. Việc ghi không dùng bộ sinh số ngẫu nhiên nên không đổi kết quả (có kiểm thử). Khi xe chạy, vị trí trong một chặng được nội suy theo quãng đường, coi tốc độ trong chặng là đều.
- **Trọng số YOLO.** Kế hoạch ban đầu dùng trọng số COCO. Khi chạy thử trên 12 ảnh RescueNet chụp thẳng đứng, bản COCO bỏ sót hầu hết ô tô và báo nhầm "người" trên đống đổ nát. Vì vậy mặc định chuyển sang YOLOv8n-OBB, cũng là trọng số có sẵn và chỉ suy luận, nhưng huấn luyện trên ảnh từ trên cao (DOTA). Bản này báo đúng hơn nhưng vẫn sót nhiều xe, và không có lớp "người". Đây là quan sát bằng mắt, không phải phép đo mAP.
- **YOLO không nhận diện ngập lụt hay sạt lở.** Vị trí ảnh UAV trong bản minh họa là mô phỏng vì bộ ảnh không công bố tọa độ.
- **D\* Lite quy về LPA\*** vì một lần tìm kiếm phục vụ mọi đích, nên heuristic bằng 0.
- **Đường coi là hai chiều**, không áp dụng quy định một chiều.
- **Nhiệm vụ 3D chiếu lại một artifact, không chạy thuật toán.** Tình trạng đường, quá trình tìm và lịch từng đội lấy từ `ham-nghi.json`, giống hệt bản 2D. Việc quét của UAV là phần trình diễn: người chơi quét nhanh hay chậm không làm đổi phương án, và khung nhận diện trên camera UAV vẽ từ dữ liệu kịch bản, không phải YOLO. Vị trí nhà, đường, hồ là dữ liệu thật; chiều cao nhà gần như đều là ước lượng, dấu nhà rộng được chia thành từng căn, mặt tiền và cây là hình minh họa. Mặt nước nội suy từ mức ngập trên từng đoạn đường, không phải mô phỏng thủy lực.
- **Bảng cảnh báo khu vực (`lib/scene3d/report.ts`) chỉ đọc artifact.** Xe nào qua được và vì sao lấy từ trạng thái, luật đã kích hoạt của mốc hiện tại; mức "Nguy hiểm / Cần chú ý" và lời khuyên an toàn là quy ước trình bày, không phải kết quả của đề tài.
- **Sự cố đô thị (cây đổ, sập công trình, cháy, rò điện) chỉ có trong tình huống minh họa.** Bộ sinh kịch bản thêm chúng khi `--incidents` lớn hơn 0; mặc định là 0 nên kịch bản và số liệu của bộ thực nghiệm không đổi. Luật R19 đến R26 quyết định xe nào qua được: ví dụ đường vừa ngập vừa có dây điện đứt thì mọi xe phải tránh. Vị trí chọn ngẫu nhiên có seed, mức độ và hệ số là giả định, không phải dữ liệu thật. UAV không tự nhận diện các sự cố này, trang 3D chỉ hiện chúng khi vùng đó đã được quét.
- **Độ cao ở nội thành bị nhiễu.** Terrain Tiles khoảng 30 m có thể lẫn chiều cao nhà, nên độ dốc và vùng trũng ở trung tâm Đà Nẵng chỉ dùng để sinh kịch bản giả lập, không phản ánh nguy cơ ngập thật của từng đường.
