# Kiến trúc và quyết định thiết kế

## Luồng dữ liệu

```mermaid
flowchart LR
    I["Ảnh UAV thật<br/>RescueNet"] --> Y["YOLOv8n-seg<br/>đường thông, đường bị chặn"]
    Y --> H["Dữ kiện nguy cơ<br/>trên từng cạnh"]
    K["Kịch bản có seed<br/>ngập, sạt lở, vật cản, cầu"] --> H
    H --> E["Hệ chuyên gia<br/>28 luật YAML"]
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
| `roadgraph` | Mạng đường thật (OSM), đồ thị tổng hợp cho kiểm thử, lớp khả thông; `survey.py` đo bề rộng và khoảng trống phía trên của từng lối đi; `motion.py` tính tăng giảm tốc, quay đầu, lên xuống xe |
| `hazard` | Sinh kịch bản có cấu trúc, có seed |
| `expert` | Suy diễn tiến trên luật YAML, có vết giải thích |
| `oracle` | Dijkstra, D\* Lite, cache ma trận chi phí theo cặp bẩn |
| `objectives` | Bài toán trên `G_task`, tập Pareto, hypervolume |
| `mmas` | `PheromoneStore`, mô hình ảnh hưởng γ, bộ giải MMAS |
| `baselines` | NSGA-II, thuật toán chính xác K = 1, Dijkstra chi phí gộp |
| `uav` | YOLO, quy đổi điểm ảnh sang tọa độ, đổi mặt đường bị chặn thành dữ kiện cho hệ chuyên gia; `width.py` đo bề rộng mặt đường; `coverage.py` chia đường bay cho nhiều UAV |
| `scripts/rescuenet` | Tải RescueNet, huấn luyện, đo và xuất mô hình |
| `experiments` | Runner, kiểm định, artifact, báo cáo, dòng lệnh |
| `scripts/area.py` | Dựng trọn một địa bàn bất kỳ (cảnh, mạng đường, kế hoạch); web chạy đúng file này bằng Pyodide |
| `apps/api`, `apps/web` | Đọc artifact. Riêng trang Địa bàn gọi `scripts/area.py` trong trình duyệt |

`lint-imports` kiểm tra bốn ràng buộc phụ thuộc giữa các module.

## Địa bàn do người dùng chọn

```mermaid
flowchart LR
    U["Người dùng chọn khu"] --> D["worker.ts<br/>đọc GeoParquet Overture trên S3"]
    D --> P["python.js<br/>Pyodide chạy scripts/area.py"]
    F["Ảnh UAV có GPS"] --> Y["YOLO trong trình duyệt"] --> P
    M["Người, trạm, đường<br/>do người dùng đặt"] --> P
    P --> S["Cảnh 3D, đồ thị, artifact<br/>lưu trong IndexedDB"]
    S --> N["Nhiệm vụ 3D"]
```

- Không có máy chủ, nên giữ được GitHub Pages miễn phí và ảnh của người dùng không rời khỏi máy. Mã thuật toán chỉ có một bản, không viết lại bằng JavaScript.
- Trình duyệt chỉ có thư viện chuẩn, numpy, shapely và pyyaml. Mã nằm trên đường chạy của `scripts/area.py` không được dùng thư viện khác.
- Ảnh không ghi GPS được đặt mô phỏng và ghi rõ như vậy; ảnh chụp ngoài khu thì bị loại, không tự dời vào.
- Điểm người dùng nhập được đưa về giao lộ gần nhất, vì bài toán định tuyến giữa các nút.

## Kiệt hẻm và đội UAV

Khu Hàm Nghi và mọi địa bàn tự chọn có thêm kiệt, ngõ, hẻm (lớp đường `service` và `path`). Ba đồ thị thực nghiệm `danang-small`, `medium`, `large` giữ nguyên, nên số liệu n = 30 không đổi.

| Thông số | Cách có | Độ tin cậy |
|---|---|---|
| Hẹp nhất giữa hai dãy nhà | Đo trên dấu nhà thật của Overture, dọc cả đoạn | Đo trên bản đồ, chưa đối chiếu ngoài thực địa |
| Lòng đường xe đi được | Bằng số trên trừ 0,3 m mỗi bên; khi chỗ hẹp nhất vẫn rộng hơn mức của cấp đường thì dùng mức của cấp đường | Ước lượng, hoặc giả định theo cấp đường |
| Khoảng trống phía trên (dây điện, mái hiên, cổng) | Sinh theo seed | **Giả định.** Chưa tìm được dữ liệu mở nào ghi lại |

- Luật R27 cấm xe cao hơn khoảng trống, R28 bắt đi chậm khi chỉ còn sát nút. Chiều cao xe (`Capability.height_m`) là giả định: hạng nặng 3,2 m, bán tải 2,2 m, xe máy 1,9 m.
- Ở Hàm Nghi có 326 đoạn cần bay thấp, dài 22,9 km. Khi không có sự cố, 189 đoạn cho mọi loại xe, 106 đoạn từ bán tải trở xuống, 30 đoạn từ xe máy trở xuống, 1 đoạn không xe nào vào được. Riêng bề rộng thì là 264, 32, 29 và 1: khoảng 75 đoạn cấm xe hạng nặng chỉ vì khoảng trống phía trên, tức vì một số giả định.
- Khoảng hở giữa hai dãy nhà sai 0,5 m thì 24 đến 44 đoạn đổi loại xe; sai 1 m thì 52 đến 96 đoạn. Trước khi cho xe lớn vào kiệt hẹp phải có người kiểm tra tại chỗ.
- `coverage.py` dựng một hành trình quét khu phố trên cao rồi bay dọc từng kiệt, sau đó chia cho 1 đến 6 UAV. Ở Hàm Nghi, thời gian bay thật ước tính là 101, 51, 37, 30, 22 và 19 phút, giả định bay cao 12 m/s, trong kiệt 7 m/s, mỗi viên pin 25 phút.
- **Số UAV chỉ làm đổi thời gian quét, không làm đổi tuyến cứu hộ.** Kế hoạch đã lưu dùng toàn bộ thông tin đường của mốc đó. Muốn đội xe chỉ biết điều UAV đã quét tới thì dùng diễn tập thực địa ở mục dưới.
- UAV phải bay dọc từng kiệt vì nhà che khuất: kiệt rộng w giữa hai dãy nhà cao h, bay ở độ cao H thì chỉ nhìn thấy mặt đường khi lệch khỏi tim đường không quá w·H/h.

## Đối chiếu cảnh 3D với ảnh vệ tinh

Mã: `scripts/satellite.py` (gộp và so khớp), `apps/web/lib/area/satellite.ts` (trình duyệt tự tải), `components/SatCheck.tsx` (hình so sánh).

**Vì sao không lấy dữ liệu từ Google Maps.** Điều khoản Google Maps Platform (mục 3.2.3) cấm vẽ lại đường, đường bao nhà hay dựng mô hình nhà từ ảnh của họ. Cảnh dùng hai bộ dữ liệu Google trích từ ảnh vệ tinh rồi mở công khai: Open Buildings v3 (dấu từng căn nhà) và Open Buildings 2.5D Temporal (chỗ nào có nhà, nhà cao bao nhiêu, mốc 2023). Web chỉ mở Google Maps ở tab khác để người xem tự so.

**Cách gộp.** Lưới vệ tinh và lớp nhà Microsoft lệch nhau vài mét, nên mỗi lớp được dò độ dời rồi đưa về khung của dấu nhà Google và OpenStreetMap. Thứ tự ưu tiên: OpenStreetMap, Google, Microsoft ở chỗ còn trống, cuối cùng là khối dựng theo lưới ở chỗ ảnh có nhà mà chưa ai vẽ. Dấu nhà mà ảnh không thấy thì bỏ, trừ nhà OpenStreetMap có tên hoặc số tầng, vì có thể xây sau 2023 (ví dụ AEON Mall Đà Nẵng).

| Khu Hàm Nghi, đo trên lưới 1 m | Trước 01/2027 | Sau, chưa lấp từ ảnh | Sau khi lấp |
|---|---|---|---|
| Nhà trên ảnh có trong cảnh, cho lệch mép 1 m | 67% | 92% | 95% |
| Nhà trong cảnh có trên ảnh, cho lệch mép 1 m | 88% | 93% | 93% |
| Nhà trên ảnh có trong cảnh, khớp từng mét | 48% | 71% | 76% |
| Nhà trong cảnh có trên ảnh, khớp từng mét | 78% | 83% | 84% |

Cột giữa là số độc lập: dấu nhà v3 và lưới 2.5D là hai bộ khác nhau, dù cùng do Google làm từ ảnh vệ tinh. Cột cuối không độc lập, vì phần lấp lấy từ chính lưới dùng để đo.

**Chiều cao.** Lấy mức 75% của lưới trong từng dấu nhà. Google công bố sai số trung bình 1,5 m, đo ở Mỹ, châu Âu và Nhật. So với 27 công trình quanh Hàm Nghi có ghi chiều cao hoặc số tầng (3,4 m một tầng), độ lệch trung vị là 5,5 m; phần lớn là nhà cao tầng, và tháp cao bị đo thấp 20 đến 25 m. Ba nhà lệch rất xa có thể do nhãn bản đồ sai. Với nhà thấp ở Đà Nẵng thì chưa có số đo nào để kiểm.

**Đường, cây, nước.** Phố có nhà hai bên được vẽ lòng đường bằng 0,6 lần khoảng hở đo được, là ước lượng. Cây ở Hàm Nghi lấy từ bản đồ chiều cao tán lá của Meta; địa bàn tự chọn vẫn dùng cây minh họa vì máy chủ đó không cho trình duyệt đọc. Mặt hồ giữ theo OpenStreetMap: so với ảnh Sentinel-2 ngày 27/03/2025 (10 m một điểm ảnh), 91% mặt nước trên ảnh nằm trong hồ của cảnh. Đồ thị dùng để tìm tuyến không đổi.

## Diễn tập thực địa và Phòng chỉ huy

Trang `/command` cho người dùng tự giao điểm cho từng đội, để đàn kiến làm cùng việc đó, rồi diễn tập cả hai trong một tình huống. `experiments/field.py` mô phỏng theo từng việc của từng đội với **hai lớp bản đồ**: lớp thật quyết định xe có qua được không, lớp đã biết là thứ duy nhất đàn kiến được nhìn.

| Lựa chọn | Mô phỏng gì | Giả định chính |
|---|---|---|
| Ai báo tình trạng đường | Biết hết ngay, UAV báo về khi quét tới (`uav/schedule.py`), hoặc xe tới nơi mới biết | UAV quét lại theo vòng; ảnh YOLO sót thì vật chắn vẫn chưa ai biết |
| Tìm người kẹt | Đã có tin báo, camera UAV nhìn thấy, hoặc dò thêm điện thoại | Camera thấy 60% nhóm người, 80% nhóm có máy còn bật, tầm dò 150 m |
| Ưu tiên người nguy cấp | Trục thứ ba đổi từ số điểm bỏ lại thành tổn thất: 2 × trọng số nếu bỏ lại, 1 × nếu trễ hạn | Trọng số 1, 2, 4; hạn 45 phút cho mức cần sớm, 25 phút cho mức nguy kịch |
| Chịu được bất ngờ | `robust.py` thử mỗi phương án trên nhiều diễn biến nước lên, chọn theo trung bình của 20% diễn biến tệ nhất | Diễn biến do bộ sinh tạo ra, không phải dự báo thủy văn |
| Tiếp tế | Một UAV riêng thả thuốc và nước cho nơi còn chờ lâu | Biết trước giờ đội tới, nên là mức tốt nhất có thể |
| Xin thêm phương tiện | Diễn tập lại với đội có thêm xe | Xe thêm xuất phát từ trạm chỉ huy |
| Lên chỗ cao | Nhà cao gần điểm kẹt mà đi bộ tới được | Chiều cao nhà đo từ ảnh vệ tinh 2023 hoặc ước lượng, có thể lệch vài mét, **không dùng để hướng dẫn người dân** |

- **Mọi lựa chọn mặc định tắt** và dùng luồng số ngẫu nhiên riêng, nên không ảnh hưởng tới bộ thực nghiệm n = 30.
- **Ưu tiên người nguy cấp đổi mục tiêu của bài toán**, nên cần giảng viên hướng dẫn đồng ý trước khi đưa vào luận văn.
- Đàn kiến chỉ lập lại khi một đoạn đang dùng bị chặn hoặc có lối mở cho nơi chưa ai nhận, và chỉ đổi khi phương án mới hơn rõ. Lập lại theo từng tin nhỏ làm các đội quay đầu liên tục và cứu được ít người hơn.
- Dò điện thoại chỉ là mô phỏng. Làm thật cần thiết bị chuyên dụng và phép của cơ quan quản lý.
- Đọc tin kêu cứu (`lib/area/messages.ts`) tách số người, địa chỉ và dấu hiệu nguy cấp theo từ khóa ngay trong trình duyệt. Trang chỉ gợi ý, người dùng phải xác nhận từng tin. Số điện thoại bị che và không được lưu.
- `experiments/replay.py` ghi một lần diễn tập thành artifact cùng khuôn, nên Nhiệm vụ 3D phát lại được.

## Xuồng, điểm tập kết và lối đi bộ

Từ 01/01/2027, xuồng không còn được khiêng qua đường khô như luật R09 cũ. Một đoạn đường phải ngập từ 0,35 m thì xuồng mới tự đi được.

- **Người trên xuồng chỉ đi trên nước** (`oracle/boats.py`), tới điểm tập kết gần nhất ở mép nước. Điểm tập kết có ít nhất một đường khô mà xe đường bộ từ trạm vào được, và không sát đám cháy, dây điện đứt hay nhà sập. Mỗi vùng nước có tối đa hai điểm.
- **Xuồng trống đi qua đường khô bằng xe kéo**, theo năng lực của bán tải. Hạ xuống nước hoặc đưa lên xe kéo mất 3 phút, ở bất kỳ chỗ mép nước nào có đường khô.
- **Xe đường bộ đón tiếp** (`experiments/relay.py`). Với đàn kiến, điểm tập kết đóng vai trò trạm của xuồng. Sau khi có phương án, bước thứ hai xếp việc đón người ở điểm tập kết vào lịch của các xe đường bộ theo một quy tắc cố định. Xe tới sớm thì chờ.
- **Mỗi nhóm chỉ được chỉ định một điểm tập kết** (`oracle/assembly.py`), giữ nguyên tên và vị trí qua các lần lập lại kế hoạch, trừ khi lối đi hoặc điểm đó hết an toàn. Nhóm đang đi mà đoạn phía trước hết an toàn thì quay lại.
- **Lối đi bộ chỉ gồm đoạn không có nguy cơ nào được ghi nhận**, không đi qua nút sát đám cháy, dây điện đứt hay nhà sập. Không có lối như vậy, hoặc phải đi quá 400 m, thì nhóm ở yên và đội cứu hộ tới tận nơi. Trong diễn tập thực địa, đoạn chưa ai xác nhận cũng coi là không an toàn.
- Xe đường bộ cũng quay đầu khi đoạn đang đi vừa bị chặn.

Các số 0,35 m, 3 phút, 60 m mỗi phút, 400 m và hai điểm mỗi vùng nước đều là giả định. Đây là mô phỏng, **không dùng để hướng dẫn người dân sơ tán thật**.

Bộ thực nghiệm n = 30 dùng cùng quy tắc đi lại của xuồng, nhưng không có phần đi bộ và không có bước đón tiếp. Ở đó, người đi xuồng được tính là đã phục vụ khi lên tới điểm tập kết. Trong diễn tập thực địa, xe đang ở giữa một đoạn vừa bị chặn vẫn đi hết đoạn đó.

## Xe lăn bánh trong cảnh 3D

Thuật toán chỉ cho biết giờ tới và giờ rời từng điểm dừng. `lib/scene3d/drive.ts` dựng phần ở giữa và luôn giữ đúng các giờ đó:

- **Tốc độ từng đoạn** tính lại đúng công thức của lõi: tốc độ cấp đường, tốc độ tối đa của xe, nhân hệ số của các luật kích hoạt. Kiểm thử đối chiếu thời gian từng chặng với artifact, hệ số với `rules.yaml` và khổ xe với `motion.py`.
- **Tăng tốc, phanh, vào cua** giới hạn theo gia tốc từng loại xe. Khi hình dạng đường thật buộc xe đi lâu hơn lịch, xe chạy tối đa 1,25 lần mức của đoạn, không vượt tốc độ tối đa của xe.
- **Quay đầu**: thử một nhịp, ba nhịp, rồi năm nhịp tiến lùi, chỉ nhận khi thân xe không chạm dấu nhà và bánh không rời đường quá 1,6 m. Không được thì tìm đường nhánh đủ rộng ở nút, không có nữa thì lùi tới chỗ gần nhất quay được. Xe máy và xuồng xoay được tại chỗ.
- **Người lên xuống** (`boarding.ts`): 14 giây cộng 5,5 giây mỗi người, đặt ở cuối thời gian cứu hộ. Artifact cũ không có thời gian ở trạm thì phần này lấn sang đầu chặng sau.

Mọi khổ xe, bán kính quay, gia tốc và thời gian lên xuống là giả định. Từ 02/01/2027 thuật toán tính sẵn các động tác này (mục dưới), nên cảnh 3D chỉ còn phải chiếu nhanh hơn ở vài chỗ dấu nhà thật chật hơn mức suy từ bề rộng đường. Ở kịch bản Hàm Nghi, đội thiếu giờ nhiều nhất là bán tải, khoảng 3 phút cộng cả ba mốc.

## Thời gian thao tác của xe trong thuật toán

Trước 02/01/2027, thời gian một chặng chỉ là chiều dài chia tốc độ. Nay có thêm ba phần (`roadgraph/motion.py`), dùng chung cho bộ n = 30, kịch bản trên web và diễn tập thực địa:

| Phần | Cách tính | Áp dụng ở đâu |
|---|---|---|
| Tăng tốc, phanh, vào cua | Hồ sơ vận tốc dọc các đoạn: đứng yên ở hai đầu chặng, tốc độ ở mỗi nút không quá mức của hai đoạn và của góc cua | `PassabilityLayer.path_metrics` |
| Quay đầu | Chỉ khi rời một nơi bằng đúng đoạn vừa đi tới. Quay tại chỗ 1 đến 9 nhịp nếu đủ rộng, không thì nhờ nhánh ngang ở ngã ba, không nữa thì lùi dọc tuyến tới nơi đầu tiên quay được | `CostMatrixCache.about`, `TaskInstance.turning` |
| Lên xuống xe | 14 giây cộng 5,5 giây mỗi người. Chuyến đầu lên xe trong lúc sơ cứu; các chuyến sau và lúc trả người ở trạm thì tính thêm | `TaskInstance.boarding` |

- **Chi phí phụ thuộc đoạn vừa đi tới**, nên trạng thái của một đội gồm vị trí, số người trên xe và đoạn đó. MMAS, NSGA-II, thuật toán tham lam và thuật toán chính xác dùng chung một quy tắc; thuật toán chính xác vẫn khớp vét cạn (`tests/test_motion.py`).
- **Oracle vẫn tìm đường theo thời gian chạy đều** rồi mới cộng phần tăng giảm tốc và quay đầu. Vì vậy một đường ít cua hơn có thể nhanh hơn mà không được chọn.
- **Chỗ quay xét theo bề rộng**: lòng đường cộng 2 m vỉa hè mỗi bên, không quá khoảng hở giữa hai dãy nhà nếu đã khảo sát. Bộ thực nghiệm không có dấu nhà.
- Nhiên liệu không tính thêm cho các động tác này. Xuồng giữ 3 phút để trả người và 3 phút để hạ hoặc kéo.
- Khi lập lại kế hoạch giữa đường, chặng mới được tính từ lúc xe đứng yên, nên dư vài giây nếu xe thật ra đang lăn bánh. Khi cắt ngang một chặng, vị trí xe vẫn nội suy đều theo quãng đường.
- Tắt cả ba phần thì mã mới cho lại đúng hypervolume của lần chạy 01/01/2027 (đã thử 5 kịch bản của bộ `budget-020-high`, bốn thuật toán).

## Phát biểu bài toán đang cài đặt

- Mỗi đội k có căn cứ, loại phương tiện, sức chứa `Q_k` (số người chở được mỗi chuyến), giới hạn thời gian `T_k` và nhiên liệu `B_k`. Các căn cứ cũng là trạm nhận người. Riêng xuồng trả người ở điểm tập kết sát mép nước.
- Mỗi điểm được giao cho nhiều nhất một đội; được phép bỏ lại điểm. Nghiệm là thứ tự điểm của từng đội.
- Các chuyến về trạm được suy ra từ thứ tự đó theo ba quy tắc cố định (`TaskInstance.extend`, `back`):
  1. Xe không đủ chỗ cho cả nhóm ở điểm kế tiếp thì ghé trạm gần nhất trả người trước.
  2. Nhóm đông hơn sức chứa thì đội chạy thêm chuyến đi về giữa điểm đó và trạm cho tới khi hết người.
  3. Xong điểm cuối thì về trạm gần nhất. Tuyến chỉ hợp lệ khi còn đủ thời gian và nhiên liệu cho cả chặng về này.
- Tối thiểu vector `(tổng phút của các đội, rủi ro tích lũy, số điểm bỏ lại)`. Phút gồm thời gian cứu hộ tại điểm, mọi chuyến về trạm, tăng giảm tốc, quay đầu và lên xuống xe.
- Sức chứa giả định: xe hạng nặng 16, bán tải 6, xuồng 6, xe máy 1 người. Trạm gần nhất tính theo thời gian của loại xe đó.
- Rủi ro trên một cạnh bằng mức rủi ro (0 đến 1) nhân chiều dài theo km, cộng dồn dọc tuyến.

## Quyết định đang dùng, cần giảng viên xác nhận

| Vấn đề | Lựa chọn | Phương án khác đã cài sẵn |
|---|---|---|
| Oracle với hai mục tiêu | Chỉ tối thiểu thời gian, rủi ro tính kèm | `risk_weight` trong `PassabilityLayer` |
| Cộng rủi ro dọc tuyến | Tổng | `risk_mode`: `max`, `neglog` |
| Thước đo γ | Thay đổi chi phí tương đối của cặp, bị chặn thì bằng 1 | `binary`, `eta`, `full`, `none` |
| Trục mục tiêu thứ ba | Số điểm bỏ lại | |
| Sức chứa và chuyến về | Quy tắc cố định, thuật toán chỉ chọn thứ tự điểm | Bỏ trống `people` trong `TaskInstance` thì thành bài toán không giới hạn chỗ |

## Giới hạn cần nêu trong luận văn

- Khổ xe, bán kính quay, gia tốc và thời gian lên xuống xe là giả định, chưa đo với đơn vị cứu hộ. Đường được chọn theo thời gian chạy đều, chưa tránh cua gắt hay chỗ khó quay đầu.
- **Đàn kiến chưa tối ưu việc đón tiếp.** Mục tiêu tính xong khi xuồng đưa người lên bờ. Việc chở tiếp về trạm do quy tắc cố định xếp sau, nên có thể còn người chờ ở điểm tập kết khi hết giờ.
- **Thực nghiệm và web dùng hai kiểu tái tối ưu khác nhau.** Trong bộ thực nghiệm, mỗi mốc lập lại kế hoạch từ căn cứ để mọi thuật toán gặp đúng cùng một chuỗi bài toán và so sánh ghép cặp có nghĩa. Trên web (`experiments/rolling.py`), các đội đi tiếp từ chỗ đang đứng: làm nốt việc dở, điểm đã xong không tính lại, thời gian và nhiên liệu trừ dần, người đang trên xe vẫn ở trên xe. Số liệu của luận văn lấy từ bộ thực nghiệm, không lấy từ web.
- **Phương án được thi hành trên web** là phương án cứu nhiều điểm nhất, rồi mới xét hàm vô hướng. Dùng hàm vô hướng một mình sẽ bỏ lại điểm vẫn tới được khi quỹ thời gian gần cạn.
- **Hệ số là giả định.** Năng lực phương tiện, hệ số luật và bề rộng đường theo cấp đường chưa được đơn vị cứu hộ hiệu chỉnh.
- **Quy tắc về trạm không phải là quyết định của thuật toán.** Đội không chủ động về sớm khi còn chỗ, không đón một phần nhóm rồi đi tiếp điểm khác, và một điểm không được chia cho hai đội trong cùng một kế hoạch. Thuật toán chính xác vì thế tối ưu trong phạm vi các quy tắc này. Khi kế hoạch bị ngắt giữa chừng trên web, những người còn lại ở điểm đón dở có thể được giao cho đội khác.
- **γ chỉ đo trên chặng đi thẳng giữa các điểm**, không đo thay đổi của chặng về trạm.
- **Mỗi chặng chỉ có một đường đi** (đường nhanh nhất). Thuật toán chính xác vì thế tối ưu trên `G_task`, không phải trên mọi đường đi của `G_road`.
- **DEM có độ phân giải khoảng 30 m**, đủ để phân biệt vùng trũng nhưng không đủ để mô phỏng thủy lực.
- **Chiếu lại quá trình tìm.** Artifact lưu từng vòng lặp của phương án đề xuất: hai nghiệm đang thử, nghiệm tốt nhất và các điểm mới vào tập Pareto. Web chỉ chiếu lại dữ liệu này, không chạy thuật toán. Việc ghi không dùng bộ sinh số ngẫu nhiên nên không đổi kết quả (có kiểm thử). Khi xe chạy, vị trí trong một chặng được nội suy theo quãng đường, coi tốc độ trong chặng là đều.
- **YOLO được tinh chỉnh, khác kế hoạch ban đầu.** Kế hoạch cũ chỉ dùng trọng số có sẵn, nhưng trọng số COCO và DOTA không có lớp nào về tình trạng đường. YOLOv8n-seg vì vậy được tinh chỉnh trên RescueNet, bộ ảnh UAV thật có nhãn mặt đường thông và bị chặn (theo tác giả: bị đất đá che hoặc bị ngập). Đây là phần áp dụng, không phải đóng góp khoa học; số đo ở [YOLO-UAV.md](YOLO-UAV.md).
- **Cách YOLO tác động tới tuyến.** Phần mặt đường bị chặn trên ảnh trở thành mức `debris` của đoạn đường được chụp, rồi luật R10, R11 kết luận từng loại xe. Coi tỉ lệ diện tích là mức độ khó đi là một giả định. Ảnh thấy dưới 2% mặt đường thì không kết luận. Các lớp nhà, xe, nước chỉ để hiển thị, không làm đổi tuyến.
- **Ảnh thật nhưng không phải ở Đà Nẵng.** Chưa tìm được bộ ảnh UAV sau thiên tai công khai của Đà Nẵng, nên ảnh Florida được đặt vào các đoạn đường khô của kịch bản theo seed. Đường phố, nhà cửa ở Florida khác Đà Nẵng, nên độ chính xác khi bay thật ở Đà Nẵng chưa biết và nhiều khả năng thấp hơn.
- **Số liệu so sánh thuật toán không dùng YOLO.** 30 kịch bản của bộ thực nghiệm vẫn do bộ sinh có seed tạo ra; chỉ tình huống Hàm Nghi trên web dùng kết quả YOLO.
- **D\* Lite quy về LPA\*** vì một lần tìm kiếm phục vụ mọi đích, nên heuristic bằng 0.
- **Đường coi là hai chiều**, không áp dụng quy định một chiều.
- **Địa bàn tự chọn phụ thuộc dữ liệu mở của nơi đó.** Nhiều nơi ở Việt Nam thiếu số tầng và kiệt hẻm trên bản đồ; chiều cao nhà lấy từ ảnh vệ tinh nếu nơi đó có dữ liệu, phần còn thiếu thì ước lượng. Kiệt nào không có trên bản đồ mở thì UAV mô phỏng cũng không quét tới. Kết quả ở địa bàn tự chọn không nằm trong số liệu thực nghiệm.
- **Nhiệm vụ 3D chiếu lại một artifact, không chạy thuật toán.** Tình trạng đường, quá trình tìm và lịch từng đội lấy từ `ham-nghi.json`, giống hệt bản 2D. Việc quét của UAV là phần trình diễn: người chơi quét nhanh hay chậm không làm đổi phương án, và khung trên hình camera UAV mô phỏng vẽ từ dữ liệu kịch bản. Ảnh UAV thật hiện bên cạnh mới là kết quả YOLO; đoạn đường YOLO báo bị chặn có đất đá trong cảnh. Vị trí nhà, đường, hồ là dữ liệu thật; chiều cao nhà gần như đều là ước lượng, dấu nhà rộng được chia thành từng căn, mặt tiền và cây là hình minh họa. Mặt nước nội suy từ mức ngập trên từng đoạn đường, không phải mô phỏng thủy lực.
- **Bảng cảnh báo khu vực (`lib/scene3d/report.ts`) chỉ đọc artifact.** Xe nào qua được và vì sao lấy từ trạng thái, luật đã kích hoạt của mốc hiện tại; mức "Nguy hiểm / Cần chú ý" và lời khuyên an toàn là quy ước trình bày, không phải kết quả của đề tài.
- **Sự cố đô thị (cây đổ, sập công trình, cháy, rò điện) chỉ có trong tình huống minh họa.** Bộ sinh kịch bản thêm chúng khi `--incidents` lớn hơn 0; mặc định là 0 nên kịch bản và số liệu của bộ thực nghiệm không đổi. Luật R19 đến R26 quyết định xe nào qua được: ví dụ đường vừa ngập vừa có dây điện đứt thì mọi xe phải tránh. Vị trí chọn ngẫu nhiên có seed, mức độ và hệ số là giả định, không phải dữ liệu thật. UAV không tự nhận diện các sự cố này, trang 3D chỉ hiện chúng khi vùng đó đã được quét.
- **Độ cao ở nội thành bị nhiễu.** Terrain Tiles khoảng 30 m có thể lẫn chiều cao nhà, nên độ dốc và vùng trũng ở trung tâm Đà Nẵng chỉ dùng để sinh kịch bản giả lập, không phản ánh nguy cơ ngập thật của từng đường.
