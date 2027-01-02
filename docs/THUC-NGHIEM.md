# Kết quả thực nghiệm và cách đọc

Mọi con số lấy từ [TABLES.md](../artifacts/report/TABLES.md), sinh tự động từ kết quả chạy ngày 02/01/2027 trên mạng đường trung tâm Đà Nẵng, với bài toán có sức chứa xe, chuyến về trạm, xuồng chỉ đi trên nước và **thời gian thao tác của xe**. Bốn lần chạy trước còn trong lịch sử git: chưa tính thao tác của xe (commit `376d4e9`), xuồng còn được khiêng qua đường khô (commit `7676399`), xe không giới hạn chỗ (commit `a8d3894`) và Đông Hà (commit `e4fe30b`). Không trộn số của các lần chạy trong cùng một bảng.

## Đổi gì so với lần chạy trước

Trước đây thời gian một chặng chỉ là chiều dài chia tốc độ. Nay cộng thêm tăng tốc, phanh, vào cua, quay đầu (kể cả lùi ra khỏi chỗ hẹp) và lúc người lên xuống xe. Chi tiết ở [KIEN-TRUC.md](KIEN-TRUC.md). Kịch bản, seed và quỹ thời gian giữ nguyên, nên các đội làm được ít việc hơn trong cùng thời gian.

| Bộ `main` | Trước (`376d4e9`) | Nay |
|---|---|---|
| Vòng lặp đạt 95%: khởi động ấm / MMAS chuẩn | 0,4 / 10,0 | 1,2 / 11,6 |
| Hypervolume cuối: khởi động ấm so với MMAS chuẩn | Hơn, có ý nghĩa (p Holm = 0,022) | Thắng 20/30, **không còn ý nghĩa** (p = 0,114, p Holm = 1,000) |
| So với NSGA-II về hypervolume | Thắng 22/30, chưa có ý nghĩa (p Holm = 0,060) | Thắng 22/30, chưa có ý nghĩa (p Holm = 0,056) |
| γ theo mức ảnh hưởng so với γ = 0 | Không hơn | Không hơn |
| Số điểm bỏ lại ít nhất, trung bình trên 24 điểm | 5,0 | 6,5 |

Hypervolume của hai lần chạy không so trực tiếp được vì mốc chuẩn hóa khác nhau. Việc đổi mô hình là để thời gian sát thực tế hơn, không phải để có số đẹp hơn: kết luận về hypervolume cuối yếu đi.

## Cách làm

- 30 kịch bản có seed cho mỗi bộ, mỗi kịch bản có một mốc ban đầu và 4 lần biến động. Chỉ số tính trên các mốc sau sự cố, lấy trung bình trong từng kịch bản rồi mới kiểm định.
- Mọi thuật toán nhận cùng chuỗi bài toán. Các phương pháp lặp dùng cùng số lần đánh giá: 24 nghiệm mỗi vòng.
- Kiểm định Wilcoxon signed-rank ghép cặp, hiệu chỉnh Holm trong từng bộ. Phần dưới ghi p chưa hiệu chỉnh; cột Holm có trong TABLES.md.
- "Vòng lặp đạt 95%" là số vòng để hypervolume đạt 95% mức tốt nhất mà bất kỳ thuật toán nào trong bộ đạt được tại mốc đó. Bằng 0 nghĩa là đạt ngay khi khởi động.

## 1. Khởi động ấm so với MMAS chuẩn

Bộ `main`, đồ thị `danang-medium` (1.039 nút), 24 điểm, 4 đội, 60 vòng lặp:

| | MMAS chuẩn | Khởi động ấm | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|
| Vòng lặp đạt 95% | 11,6 | 1,2 | 28/0/2 | < 0,001 | < 0,001 |
| Vòng lặp đạt 99% | 50,7 | 34,4 | 20/2/8 | 0,003 | 0,067 |
| Hypervolume cuối | 0,4433 | 0,4447 | 20/0/10 | 0,114 | 1,000 |

Về số vòng đạt 95%, khởi động ấm hồi phục nhanh hơn, có ý nghĩa, ở mọi quy mô, cường độ và ngân sách đã thử. Ngoại lệ duy nhất là khi tính rủi ro theo đoạn nguy hiểm nhất (`risk-max`: 8,3 so với 12,5 vòng, p = 0,013, p Holm = 0,129). Đây là kết luận chắc nhất.

**Hypervolume cuối chỉ hơn rõ khi ngân sách nhỏ.** Sau hiệu chỉnh Holm:

| Ngân sách | MMAS chuẩn | Khởi động ấm | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|
| 20 vòng | 0,4327 | 0,4397 | 28/0/2 | < 0,001 | < 0,001 |
| 40 vòng | 0,4394 | 0,4442 | 23/0/7 | < 0,001 | < 0,001 |
| 60 vòng (`main`) | 0,4433 | 0,4447 | 20/0/10 | 0,114 | 1,000 |
| 100 vòng | 0,4447 | 0,4469 | 20/0/10 | 0,016 | 0,170 |
| 200 vòng | 0,4462 | 0,4483 | 21/0/9 | 0,016 | 0,170 |

Trung bình của khởi động ấm vẫn cao hơn ở cả năm mức, nhưng từ 60 vòng trở lên chênh lệch chưa đủ để kết luận. Ở 60 vòng, lợi thế có ý nghĩa trên mạng đường nhỏ (p Holm = 0,038), mạng đường lớn (0,001), khi ngập nhẹ (< 0,001) và khi có đường mở lại (0,017), nhưng không có khi ngập nặng (0,284). Vì vậy câu chắc nhất là khởi động ấm giúp *nhanh có phương án tốt*; chạy đủ lâu thì hai bên gần nhau.

Với các hệ số β khác ở 60 vòng, lợi thế hypervolume có ý nghĩa ở β = 1, 2 và 5 (p Holm = 0,002, 0,018 và 0,005) nhưng không ở β = 3 (0,231) và ở mức mặc định 1,5. Các kết quả này không theo một xu hướng đều, nên không nên diễn giải theo từng mức β. Khi cộng rủi ro theo `max` hay `neglog` cũng không có ý nghĩa.

![Hội tụ sau sự cố](../artifacts/report/hinh-hoi-tu.png)

## 2. Phần nào của khởi động ấm tạo ra lợi thế

Đây là kết quả quan trọng nhất đối với Đóng góp 2. Khởi động ấm gồm hai phần: kế thừa nghiệm cũ (sửa rồi định giá lại) và kế thừa pheromone có chọn lọc theo γ. Tách riêng hai phần cho thấy:

**Kế thừa nghiệm là nguồn lợi thế chính.** Biến thể giữ nghiệm nhưng xóa sạch pheromone (γ = 1) cũng đạt 95% gần như ngay lập tức. Ở bộ `main`, chính biến thể này mới hơn MMAS chuẩn có ý nghĩa về hypervolume cuối (0,4458 so với 0,4433, p Holm = 0,040).

**Kế thừa pheromone chỉ có ích ở ngân sách nhỏ nhất.** So phương án đề xuất với γ = 1 về hypervolume:

| Ngân sách | γ = 1 | Đề xuất | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|
| 20 | 0,4368 | 0,4397 | 24/0/6 | 0,001 | 0,009 |
| 20, mạng đường lớn | 0,4566 | 0,4622 | 29/0/1 | < 0,001 | < 0,001 |
| 20, ngập nặng | 0,4221 | 0,4226 | 17/0/13 | 0,556 | 1,000 |
| 40 | 0,4433 | 0,4442 | 18/0/12 | 0,271 | 1,000 |
| 60 | 0,4458 | 0,4447 | 7/0/23 | 0,033 | 0,556 |

**Ở một số điều kiện, xóa sạch pheromone còn tốt hơn.** Với 60 vòng, γ = 1 hơn phương án đề xuất có ý nghĩa về hypervolume khi ngập nặng (thắng 21/30, p Holm = 0,046) và trên mạng đường nhỏ (20/30, p Holm = 0,010). Ở β = 3, β = 5 và `neglog` nó vẫn thắng 20 đến 21/30 nhưng không còn qua ngưỡng như lần chạy trước.

**Reset chọn lọc theo mức ảnh hưởng chưa hơn việc giữ nguyên toàn bộ pheromone (γ = 0).** Ở 20 vòng lặp, γ = 0 còn tốt hơn có ý nghĩa ở cường độ vừa (thắng 23/30, p Holm = 0,006) và khi ngập nặng (19/30, p Holm = 0,010); trên mạng đường lớn nó thắng 21/30 nhưng chưa qua ngưỡng (p Holm = 0,130). Từ 40 vòng lặp trở lên hai bên không khác nhau.

![Theo ngân sách](../artifacts/report/hinh-ngan-sach.png)

### Nên phát biểu Đóng góp 2 thế nào

Số liệu ủng hộ câu sau:

> Cơ chế khởi động ấm bảo toàn ràng buộc chặn, gồm sửa nghiệm tốt nhất, tái chuẩn hóa affine và kế thừa pheromone, giúp MMAS hồi phục sau sự cố nhanh hơn nhiều so với chạy lại từ đầu, và cho phương án tốt hơn khi ngân sách tính toán nhỏ (20 đến 40 vòng lặp). Khi chạy lâu hơn, chất lượng phương án cuối của hai cách không khác nhau rõ. Lợi thế chủ yếu đến từ việc kế thừa nghiệm. Phần kế thừa pheromone chỉ góp thêm ở ngân sách nhỏ nhất đã thử, và có điều kiện làm kết quả kém đi.

Số liệu **không** ủng hộ khẳng định rằng công thức γ theo mức ảnh hưởng tốt hơn các cách đơn giản. Thứ tự "affine trước, trộn sau" cũng không khác thứ tự ngược lại có ý nghĩa (p = 0,133 về hypervolume, nghiêng về phía "trộn trước"). Nên báo cáo hai điểm này là kết quả âm, và trao đổi với giảng viên trước khi viết chương kết quả.

## 3. So với các phương pháp khác

Ở bộ `main`, MMAS khởi động ấm bỏ lại ít điểm hơn NSGA-II ở cả 30 kịch bản (trung bình 6,5 so với 8,2, p Holm < 0,001) và đạt 95% sau 1,2 vòng so với 12,4. **Về hypervolume thì chưa đủ cơ sở để nói hơn NSGA-II**: 0,4447 so với 0,4390, thắng 22/30, p = 0,003 nhưng p Holm = 0,056. So với Dijkstra chi phí gộp thì hơn rõ (0,4235, thắng 30/30). Dijkstra chi phí gộp chỉ mất vài mili giây cho phần phân công, chưa tính các lần dựng ma trận riêng cho từng trọng số, nên là lựa chọn hợp lý nếu chỉ cần một phương án nhanh. NSGA-II dùng cấu hình cơ bản, chưa tinh chỉnh.

## 4. D\* Lite và Dijkstra

![Oracle](../artifacts/report/hinh-oracle.png)

D\* Lite mở rộng ít nút hơn 35%, 39% và 32% trên ba quy mô, nhưng không nhanh hơn trong bản cài đặt Python này: ngang Dijkstra trên đồ thị nhỏ, chậm hơn 1,4 và 1,2 lần trên hai đồ thị lớn hơn. Phần cứng và ngôn ngữ ảnh hưởng tới con số thời gian, nên báo cáo cả hai. Hệ thống dùng Dijkstra làm mặc định.

## 5. K = 1: khoảng cách tới nghiệm tối ưu

![Chính xác](../artifacts/report/hinh-chinh-xac.png)

MMAS cách mặt Pareto thật trung bình 1,2% đến 1,5% hypervolume, lớn nhất 9,1% (một kịch bản 8 điểm). Với 8 điểm trở xuống thuật toán chính xác vừa nhanh hơn vừa tối ưu, nên không có lý do dùng MMAS. Thời gian của thuật toán chính xác tăng từ 103 ms (10 điểm) lên 2.580 ms (14 điểm), còn MMAS khoảng 54 đến 111 ms. MMAS tìm lại được 47% đến 74% số nghiệm trên mặt Pareto thật; phần còn lại là nghiệm xấp xỉ. "Tối ưu" ở đây là trong phạm vi quy tắc về trạm cố định, xem [KIEN-TRUC.md](KIEN-TRUC.md).

## 6. Độ nhạy của hệ chuyên gia

Đổi từng nhóm hệ số ±30%, tập điểm được phục vụ trùng 87% đến 90% và đội phụ trách trùng 72% đến 78%. Nhưng chỉ đổi seed của thuật toán mà không đổi hệ số cũng chỉ trùng 90% và 77%. Vì vậy phần lớn sự thay đổi không thể quy cho hệ số luật; nó phản ánh việc có nhiều phương án gần tương đương, nhất là khi không đủ thời gian để cứu hết và phải chọn bỏ lại điểm nào. Số điểm bỏ lại nằm trong khoảng 7,0 đến 7,6 ở mọi trường hợp.

## 7. Đóng góp 1: ba phương tiện, ba tuyến

![Ba phương tiện](../artifacts/report/hinh-ba-phuong-tien.png)

Trên 547 cặp (căn cứ, điểm nạn nhân) mà xe hạng nặng, bán tải và xe máy đều tới được, 283 cặp (52%) có ít nhất hai tuyến khác nhau, trong đó 66 cặp có ba tuyến khác nhau.

## 8. Diễn tập thực địa (tách riêng)

Phần này trả lời các câu hỏi vận hành của Phòng chỉ huy. Nó **không thuộc bộ n = 30** và không trộn số với các mục trên: địa bàn là khu Hàm Nghi có kiệt hẻm, các đội di chuyển liên tục, seed từ 1000. Mỗi câu hỏi chạy 60 kịch bản, trung bình 71,3 người và 5 đội (riêng 8.5 và 8.6 dùng 4 đội), mỗi kịch bản hai seed thuật toán rồi lấy trung bình. So sánh ghép cặp bằng Wilcoxon, hiệu chỉnh Holm trong từng thước đo; khoảng trong ngoặc là khoảng tin cậy 95% bằng bootstrap. Số đầy đủ: `artifacts/field/`.

Các số dưới đây chạy lại ngày 02/01/2027 với thời gian thao tác của xe. "Người được đón" tính cả người đã được xuồng đưa tới điểm tập kết; "về trạm" thì không. Ở mọi thí nghiệm số người được đón đều giảm (khoảng 4 đến 6 người ở mốc so sánh, riêng mục tìm người giảm 1,3), vì mỗi lần dừng và quay đầu nay tốn thời gian. So với lần chạy trước (commit `376d4e9`):

- **Từ 3 UAV trở lên nay đón thêm người có ý nghĩa** ngay cả khi đã có bản đồ ngập, xem 8.1.
- **Xe hạng nặng nhích lên trước bán tải** trong danh sách nên xin thêm, chưa đủ cơ sở để nói hơn hẳn, xem 8.5.
- Ưu tiên người nguy cấp nay tăng nhẹ tổng số người được đón, xem 8.4.
- Các kết luận khác giữ nguyên hướng.

### 8.1. Thêm UAV

Khi lúc đầu đã có bản đồ ngập, UAV giúp đội ít gặp đường chặn bất ngờ hơn rõ rệt. Từ 3 UAV trở lên, số người được đón cũng tăng có ý nghĩa, dù ít.

| | Người được đón | Chờ trung bình (phút) | Lần gặp đường chặn bất ngờ |
|---|---|---|---|
| Không có UAV | 56,9 | 31,3 | 15,3 |
| 1 UAV | 57,4 | 31,0 | 11,5* |
| 2 UAV | 57,1 | 31,0 | 12,0* |
| 3 UAV | 58,2* | 30,7 | 9,5* |
| 6 UAV | 59,5* | 30,0* | 5,1* |
| 3 UAV, YOLO chỉ thấy 45% vật chắn | 57,6 | 31,0 | 11,0* |
| 3 UAV, chờ quét xong mới đi | 24,4* | 62,4* | 4,1* |
| Biết hết ngay (mức trần) | 61,8* | 29,5* | 0,0* |

\* khác mốc "không có UAV" với p Holm < 0,05. Mức trần hơn không có UAV 4,9 người; 3 UAV lấy được 1,3 người (p = 0,016) và 6 UAV được 2,7 (p < 0,001). Nếu YOLO bỏ sót hơn nửa số vật chắn thì lợi ích của 3 UAV không còn có ý nghĩa. **Không nên bắt các đội chờ UAV quét xong**: số người được đón giảm hơn một nửa.

### 8.2. Lúc đầu chưa ai biết chỗ nào ngập

UAV có ích rõ rệt. So với không có UAV (51,3 người), 1 UAV đón thêm 2,9 người (1,4 đến 4,2), 3 UAV thêm 5,2 (3,7 đến 6,7) và 6 UAV thêm 7,5 (6,0 đến 9,1), đều p < 0,001. Số người về tới trạm cũng tăng tương ứng 2,0, 4,5 và 7,6. Mức tăng gần như lần chạy trước.

### 8.3. Phải đi tìm người kẹt

Biết vị trí người kẹt quan trọng hơn mọi yếu tố khác đã thử. Với 3 UAV: chỉ dùng camera đón được 37,1 người, thêm dò điện thoại 50,0 người, có sẵn tin báo 58,2 người (đều p < 0,001). Khoảng cách này phụ thuộc trực tiếp vào giả định camera thấy 60% nhóm người và 80% nhóm còn điện thoại bật, nên chỉ đọc theo hướng, không đọc theo độ lớn.

### 8.4. Ưu tiên người nguy cấp

Thay số điểm bỏ lại bằng tổn thất có trọng số: thời gian chờ của người nguy kịch giảm từ 29,9 còn 10,8 phút, số người cần gấp được đón kịp hạn tăng từ 22,1 lên 30,0 (hơn ở 56/60 kịch bản, không thua kịch bản nào). Tổng số người được đón tăng nhẹ (+1,4, từ 0,2 đến 2,6; p = 0,039). Đổi lại các đội chạy xe nhiều hơn 4,8 phút (p < 0,001). Cách này **đổi mục tiêu của bài toán**, cần giảng viên hướng dẫn đồng ý; trọng số và hạn là quy ước.

### 8.5. Chỉ xin thêm được một thứ thì nên xin gì

Mốc là bốn đội (xe hạng nặng, bán tải, xe máy, xuồng) và một UAV, đón được 52,1 người, 47,1 người về tới trạm.

| Xin thêm | Người được đón thêm (khoảng tin cậy 95%) | p Holm | Người về trạm thêm |
|---|---|---|---|
| 1 xe hạng nặng | +8,7 (7,2 đến 10,4) | < 0,001 | +7,5* |
| 1 bán tải | +7,3 (5,8 đến 8,8) | < 0,001 | +6,5* |
| 1 xe máy | +3,6 (2,1 đến 5,3) | < 0,001 | +3,1* |
| 1 xuồng | +1,0 (−0,3 đến 2,5) | 0,906 | +0,7 |
| 1 UAV | −0,4 (−1,2 đến 0,5) | 0,906 | −0,1 |

Nên xin xe đường bộ trước, và xe càng nhiều chỗ càng lợi. Lần chạy trước bán tải đứng ngang xe hạng nặng; nay mỗi chuyến về trạm tốn thêm thời gian lên xuống và quay đầu, hợp với việc xe chở được nhiều người nhích lên đầu. Tuy vậy khoảng tin cậy của hai loại chồng nhau và chưa so trực tiếp từng cặp. Khi đã có một xuồng, xuồng thứ hai không giúp đón thêm người một cách có ý nghĩa, dù thời gian chờ giảm 1,3 phút (p = 0,036). Kết luận này chỉ cho tình huống **đã có sẵn một xuồng** và trong khu Hàm Nghi.

### 8.6. Chọn phương án chịu được bất ngờ

Mỗi phương án được thử trên 12 diễn biến để chọn, rồi chấm trên 30 diễn biến khác chưa từng thấy. "Diễn biến xấu" là trung bình của 20% diễn biến tệ nhất.

| | Người được đón | Khi diễn biến xấu |
|---|---|---|
| Phương án thường, giữ nguyên phân công | 49,8 | 45,8 |
| Phương án chịu bất ngờ, giữ nguyên phân công | 53,8 | 50,2 |
| Phương án thường, lập lại khi có biến | 53,2 | 47,9 |
| Phương án chịu bất ngờ, lập lại khi có biến | 55,1 | 50,2 |

Khi các đội mất liên lạc và phải giữ nguyên phân công, phương án chịu bất ngờ đón thêm 4,1 người (2,7 đến 5,6; p < 0,001). Khi lập lại được kế hoạch, lợi ích nhỏ hơn nhưng vẫn có ý nghĩa: trung bình thêm 1,9 người (0,7 đến 3,2; p = 0,005), ở diễn biến xấu thêm 2,2 người (1,1 đến 3,5; p < 0,001). Ở 10/60 kịch bản, phương án thường cũng chính là phương án chịu bất ngờ nhất. Các diễn biến để chọn và để chấm do cùng một bộ sinh tạo ra, nên ngoài đời lợi ích có thể nhỏ hơn.

### 8.7. Một UAV chở thuốc và nước

Thời gian trung bình một người phải chờ mà chưa có gì giảm từ 29,5 còn 15,1 phút, và 30,9 người nhận được hàng trước khi đội tới. Đây là mức tốt nhất có thể, vì phép tính coi giờ các đội tới nơi là đã biết trước.

### Giới hạn của phần này

- Tốc độ bay, tầm dò, tỉ lệ nhìn thấy, hạn đón và diễn biến nước là giả định. Đổi giả định có thể đổi độ lớn, nên cần quét độ nhạy trước khi đưa vào luận văn.
- Chỉ một địa bàn và một cỡ bài toán.
- Trừ mục 8.6, các đội liên lạc được suốt thời gian diễn tập, chưa mô phỏng mất sóng.

## Điều chưa làm

- Khổ xe, gia tốc và thời gian lên xuống xe là giả định và chưa quét các mức khác.
- Sức chứa của xe là giả định và chưa quét các mức khác. Vì đa số nhóm đông hơn một người, xe máy gần như chỉ chạy qua lại cho một vài điểm; đổi số này có thể đổi cách phân công.
- Chưa cho thuật toán tự chọn lúc về trạm.
- Bộ thực nghiệm không gồm cây đổ, sập công trình, cháy và rò điện; các sự cố này chỉ có trong tình huống minh họa `ham-nghi`.
- Mỗi kịch bản mới chạy với một seed thuật toán.
- Thời gian (ms) của một số bộ được đo khi máy còn chạy việc khác, nên chỉ so sánh tương đối trong cùng một bảng.
- Các tham số ρ, số kiến, ngưỡng bão hòa của γ chưa được quét.
- Đội chưa di chuyển giữa các mốc, xem phần giới hạn trong [KIEN-TRUC.md](KIEN-TRUC.md).
