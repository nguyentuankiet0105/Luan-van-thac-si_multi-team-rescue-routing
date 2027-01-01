# Kết quả thực nghiệm và cách đọc

Mọi con số lấy từ [TABLES.md](../artifacts/report/TABLES.md), sinh tự động từ kết quả chạy ngày 01/01/2027 trên mạng đường trung tâm Đà Nẵng, với bài toán có sức chứa xe, chuyến về trạm và **xuồng chỉ đi trên nước**. Ba lần chạy trước còn trong lịch sử git: xuồng còn được khiêng qua đường khô (commit `7676399`), xe không giới hạn chỗ (commit `a8d3894`) và Đông Hà (commit `e4fe30b`). Không trộn số của các lần chạy trong cùng một bảng.

## Đổi gì so với lần chạy trước

Trước đây luật R09 cho xuồng đi chậm trên đường khô và chở người về tận trạm. Nay xuồng chỉ tự đi khi nước sâu từ 0,35 m, trả người ở điểm tập kết sát mép nước, và khi trống thì được xe kéo qua đường khô (mất 3 phút để hạ hoặc kéo). Chi tiết ở [KIEN-TRUC.md](KIEN-TRUC.md). Kịch bản, seed và quỹ thời gian giữ nguyên.

| Bộ `main` | Trước (`7676399`) | Nay |
|---|---|---|
| Vòng lặp đạt 95%: khởi động ấm / MMAS chuẩn | 0,6 / 11,9 | 0,4 / 10,0 |
| Hypervolume cuối: khởi động ấm so với MMAS chuẩn | Không có ý nghĩa (p Holm = 0,218) | Hơn, có ý nghĩa (p Holm = 0,022) |
| So với NSGA-II về hypervolume | Thắng 25/30, có ý nghĩa (p Holm = 0,010) | Thắng 22/30, **không còn ý nghĩa** (p Holm = 0,060) |
| γ theo mức ảnh hưởng so với γ = 0 | Không hơn | Không hơn |
| Số điểm bỏ lại ít nhất, trung bình trên 24 điểm | 5,4 | 5,0 |

Ba điều cần nhớ khi đọc bảng trên:

- **Số điểm bỏ lại không so trực tiếp được.** Nay một nhóm đi xuồng được tính là đã phục vụ khi lên tới điểm tập kết, chưa tính chặng xe đường bộ chở tiếp về trạm. Hypervolume của hai lần chạy cũng không so trực tiếp được vì mốc chuẩn hóa khác nhau.
- Phần so với thuật toán chính xác (mục 5) và phần ba phương tiện (mục 7) không dùng xuồng nên kết quả giữ nguyên, trừ cột thời gian.
- Việc sửa luật xuất phát từ lỗi mô hình, không phải để có số đẹp hơn: có kết luận mạnh lên và có kết luận yếu đi.

## Cách làm

- 30 kịch bản có seed cho mỗi bộ, mỗi kịch bản có một mốc ban đầu và 4 lần biến động. Chỉ số tính trên các mốc sau sự cố, lấy trung bình trong từng kịch bản rồi mới kiểm định.
- Mọi thuật toán nhận cùng chuỗi bài toán. Các phương pháp lặp dùng cùng số lần đánh giá: 24 nghiệm mỗi vòng.
- Kiểm định Wilcoxon signed-rank ghép cặp, hiệu chỉnh Holm trong từng bộ. Phần dưới ghi p chưa hiệu chỉnh; cột Holm có trong TABLES.md.
- "Vòng lặp đạt 95%" là số vòng để hypervolume đạt 95% mức tốt nhất mà bất kỳ thuật toán nào trong bộ đạt được tại mốc đó. Bằng 0 nghĩa là đạt ngay khi khởi động.

## 1. Khởi động ấm so với MMAS chuẩn

Bộ `main`, đồ thị `danang-medium` (1.039 nút), 24 điểm, 4 đội, 60 vòng lặp:

| | MMAS chuẩn | Khởi động ấm | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|
| Vòng lặp đạt 95% | 10,0 | 0,4 | 29/0/1 | < 0,001 | < 0,001 |
| Vòng lặp đạt 99% | 54,4 | 30,8 | 27/1/2 | < 0,001 | < 0,001 |
| Hypervolume cuối | 0,4787 | 0,4817 | 22/0/8 | 0,001 | 0,022 |

Khởi động ấm hồi phục nhanh hơn, có ý nghĩa, ở mọi quy mô, cường độ và ngân sách đã thử. Đây là kết luận chắc nhất.

**Hypervolume cuối cũng cao hơn, nhưng chênh lệch nhỏ.** Sau hiệu chỉnh Holm, lợi thế có ý nghĩa ở 20 vòng (0,4762 so với 0,4688), 40 vòng (0,4804 so với 0,4761), 60 vòng (p Holm = 0,022) và 100 vòng (p Holm = 0,009), nhưng không còn ở 200 vòng (p Holm = 0,073). Lợi thế cũng có ý nghĩa ở cả ba cỡ mạng đường và cả ba mức ngập. Vì vậy câu chắc nhất vẫn là khởi động ấm giúp *nhanh có phương án tốt*; chạy đủ lâu thì hai bên gần nhau.

Hệ số β càng lớn thì lợi thế càng hẹp: ở β = 5, MMAS chuẩn chỉ cần trung bình 1,2 vòng để đạt 95%, và chênh lệch hypervolume không có ý nghĩa (p = 0,064, p Holm = 0,318), vì heuristic đã dẫn đường gần như thay pheromone. Khi tính rủi ro theo đoạn nguy hiểm nhất (`risk-max`), chênh lệch hypervolume cũng chưa đủ ý nghĩa (p Holm = 0,065). Đây là điều kiện biên cần nêu trong luận văn.

![Hội tụ sau sự cố](../artifacts/report/hinh-hoi-tu.png)

## 2. Phần nào của khởi động ấm tạo ra lợi thế

Đây là kết quả quan trọng nhất đối với Đóng góp 2. Khởi động ấm gồm hai phần: kế thừa nghiệm cũ (sửa rồi định giá lại) và kế thừa pheromone có chọn lọc theo γ. Tách riêng hai phần cho thấy:

**Kế thừa nghiệm là nguồn lợi thế chính.** Biến thể giữ nghiệm nhưng xóa sạch pheromone (γ = 1) cũng đạt 95% gần như ngay lập tức. Ở cấu hình mặc định, từ 40 vòng lặp trở lên nó không khác phương án đề xuất một cách có ý nghĩa.

**Kế thừa pheromone chỉ có ích ở ngân sách nhỏ nhất.** So phương án đề xuất với γ = 1 về hypervolume:

| Ngân sách | γ = 1 | Đề xuất | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|
| 20 | 0,4737 | 0,4762 | 22/0/8 | 0,003 | 0,035 |
| 20, mạng đường lớn | 0,4877 | 0,4922 | 24/0/6 | < 0,001 | 0,002 |
| 20, ngập nặng | 0,4548 | 0,4558 | 19/0/11 | 0,135 | 0,674 |
| 40 | 0,4805 | 0,4804 | 14/0/16 | 0,777 | 1,000 |
| 60 | 0,4827 | 0,4817 | 10/0/20 | 0,055 | 0,934 |

**Ở một số điều kiện, xóa sạch pheromone còn tốt hơn.** Đây là điểm mới so với lần chạy trước. Với 60 vòng, γ = 1 hơn phương án đề xuất có ý nghĩa về hypervolume khi β = 3 (thắng 23/30, p Holm = 0,030), β = 5 (24/30, p Holm = 0,003), ngập nặng (23/30, p Holm = 0,009) và khi cộng rủi ro theo `neglog` (21/30, p Holm = 0,010).

**Reset chọn lọc theo mức ảnh hưởng chưa hơn việc giữ nguyên toàn bộ pheromone (γ = 0).** Ở 20 vòng lặp, γ = 0 còn tốt hơn có ý nghĩa khi ngập nặng (thắng 21/30, p Holm = 0,010) và trên mạng đường lớn (21/30, p Holm = 0,032); ở cường độ vừa nó thắng 21/30 nhưng chưa qua ngưỡng (p Holm = 0,053). Từ 40 vòng lặp trở lên hai bên không khác nhau.

![Theo ngân sách](../artifacts/report/hinh-ngan-sach.png)

### Nên phát biểu Đóng góp 2 thế nào

Số liệu ủng hộ câu sau:

> Cơ chế khởi động ấm bảo toàn ràng buộc chặn, gồm sửa nghiệm tốt nhất, tái chuẩn hóa affine và kế thừa pheromone, giúp MMAS hồi phục sau sự cố nhanh hơn nhiều so với chạy lại từ đầu, và cho phương án cuối tốt hơn một chút khi ngân sách tính toán không lớn. Lợi thế chủ yếu đến từ việc kế thừa nghiệm. Phần kế thừa pheromone chỉ góp thêm ở ngân sách nhỏ nhất đã thử, và có điều kiện làm kết quả kém đi.

Số liệu **không** ủng hộ khẳng định rằng công thức γ theo mức ảnh hưởng tốt hơn các cách đơn giản. Thứ tự "affine trước, trộn sau" cũng không khác thứ tự ngược lại có ý nghĩa (p = 0,133 về hypervolume, nghiêng về phía "trộn trước"). Nên báo cáo hai điểm này là kết quả âm, và trao đổi với giảng viên trước khi viết chương kết quả.

## 3. So với các phương pháp khác

Ở bộ `main`, MMAS khởi động ấm bỏ lại ít điểm hơn NSGA-II ở cả 30 kịch bản (trung bình 5,0 so với 7,1, p Holm < 0,001) và đạt 95% sau 0,4 vòng so với 15,3. **Về hypervolume thì chưa đủ cơ sở để nói hơn NSGA-II**: 0,4817 so với 0,4744, thắng 22/30, p = 0,003 nhưng p Holm = 0,060. So với Dijkstra chi phí gộp thì hơn rõ (0,4566, thắng 30/30). Dijkstra chi phí gộp chỉ mất vài mili giây cho phần phân công, chưa tính các lần dựng ma trận riêng cho từng trọng số, nên là lựa chọn hợp lý nếu chỉ cần một phương án nhanh. NSGA-II dùng cấu hình cơ bản, chưa tinh chỉnh.

## 4. D\* Lite và Dijkstra

![Oracle](../artifacts/report/hinh-oracle.png)

D\* Lite mở rộng ít nút hơn 35%, 39% và 32% trên ba quy mô, nhưng chậm hơn về thời gian 1,3 đến 1,4 lần trong bản cài đặt Python này. Phần cứng và ngôn ngữ ảnh hưởng tới con số thời gian, nên báo cáo cả hai. Hệ thống dùng Dijkstra làm mặc định.

## 5. K = 1: khoảng cách tới nghiệm tối ưu

![Chính xác](../artifacts/report/hinh-chinh-xac.png)

MMAS cách mặt Pareto thật trung bình 1,5% đến 1,7% hypervolume, lớn nhất 11,5% (một kịch bản 6 điểm). Với 8 điểm trở xuống thuật toán chính xác vừa nhanh hơn vừa tối ưu, nên không có lý do dùng MMAS. Thời gian của thuật toán chính xác tăng từ 66 ms (10 điểm) lên 1.590 ms (14 điểm), còn MMAS giữ khoảng 37 đến 58 ms. MMAS tìm lại được 50% đến 71% số nghiệm trên mặt Pareto thật; phần còn lại là nghiệm xấp xỉ. "Tối ưu" ở đây là trong phạm vi quy tắc về trạm cố định, xem [KIEN-TRUC.md](KIEN-TRUC.md).

## 6. Độ nhạy của hệ chuyên gia

Đổi từng nhóm hệ số ±30%, tập điểm được phục vụ trùng 89% đến 93% và đội phụ trách trùng 72% đến 78%. Nhưng chỉ đổi seed của thuật toán mà không đổi hệ số cũng chỉ trùng 93% và 74%. Vì vậy phần lớn sự thay đổi không thể quy cho hệ số luật; nó phản ánh việc có nhiều phương án gần tương đương, nhất là khi không đủ thời gian để cứu hết và phải chọn bỏ lại điểm nào. Số điểm bỏ lại nằm trong khoảng 5,6 đến 5,9 ở mọi trường hợp, nên kết quả ít phụ thuộc vào hệ số hơn lần chạy trước (6,8 đến 8,3). Một phần có thể là vì hệ số tốc độ không còn quyết định việc xuồng có đi được trên đường khô hay không.

## 7. Đóng góp 1: ba phương tiện, ba tuyến

![Ba phương tiện](../artifacts/report/hinh-ba-phuong-tien.png)

Trên 547 cặp (căn cứ, điểm nạn nhân) mà xe hạng nặng, bán tải và xe máy đều tới được, 283 cặp (52%) có ít nhất hai tuyến khác nhau, trong đó 66 cặp có ba tuyến khác nhau.

## 8. Diễn tập thực địa (tách riêng)

Phần này trả lời các câu hỏi vận hành của Phòng chỉ huy. Nó **không thuộc bộ n = 30** và không trộn số với các mục trên: địa bàn là khu Hàm Nghi có kiệt hẻm, các đội di chuyển liên tục, seed từ 1000. Mỗi câu hỏi chạy 60 kịch bản, trung bình 71,3 người và 5 đội (riêng 8.5 và 8.6 dùng 4 đội), mỗi kịch bản hai seed thuật toán rồi lấy trung bình. So sánh ghép cặp bằng Wilcoxon, hiệu chỉnh Holm trong từng thước đo; khoảng trong ngoặc là khoảng tin cậy 95% bằng bootstrap. Số đầy đủ: `artifacts/field/`.

Các số dưới đây chạy lại ngày 01/01/2027 với xuồng chỉ đi trên nước. "Người được đón" tính cả người đã được xuồng đưa tới điểm tập kết; "về trạm" thì không. So với lần chạy trước (commit `7676399`), có bốn điểm đổi:

- **Xin thêm một xuồng không còn đáng như trước**: từ +4,3 người (có ý nghĩa) còn +1,3 (chưa có ý nghĩa), xem 8.5.
- **UAV có ích hơn hẳn khi chưa ai biết chỗ nào ngập**: 3 UAV đón thêm 5,0 người thay vì 1,6, xem 8.2.
- Ưu tiên người nguy cấp vẫn không làm giảm số người được đón, nhưng cũng không còn tăng có ý nghĩa, xem 8.4.
- Mục "Xuồng trả người ở mép nước" của bản trước đã bỏ, vì đó không còn là lựa chọn mà là cách xuồng hoạt động.

### 8.1. Thêm UAV

Khi lúc đầu đã có bản đồ ngập, UAV giúp đội ít gặp đường chặn bất ngờ hơn rõ rệt, nhưng số người được đón gần như không đổi.

| | Người được đón | Chờ trung bình (phút) | Lần gặp đường chặn bất ngờ |
|---|---|---|---|
| Không có UAV | 62,2 | 26,7 | 15,6 |
| 1 UAV | 62,2 | 26,5 | 11,7* |
| 3 UAV | 62,5 | 26,5 | 9,8* |
| 6 UAV | 63,4 | 26,1 | 6,4* |
| 3 UAV, YOLO chỉ thấy 45% vật chắn | 62,9 | 26,5 | 11,2* |
| 3 UAV, chờ quét xong mới đi | 30,7* | 60,6* | 4,2* |
| Biết hết ngay (mức trần) | 65,6* | 25,8 | 0,0* |

\* khác mốc "không có UAV" với p Holm < 0,05. Mức trần hơn không có UAV 3,4 người (2,2 đến 4,7), nhưng 1 đến 6 UAV chưa lấy được phần lợi đó một cách có ý nghĩa. **Không nên bắt các đội chờ UAV quét xong**: số người được đón giảm một nửa.

### 8.2. Lúc đầu chưa ai biết chỗ nào ngập

UAV có ích rõ rệt. So với không có UAV (56,3 người), 1 UAV đón thêm 3,1 người (2,0 đến 4,3), 3 UAV thêm 5,0 (3,8 đến 6,2) và 6 UAV thêm 7,0 (5,4 đến 8,6), đều p < 0,001. Số người về tới trạm cũng tăng tương ứng 2,7, 5,1 và 7,2. Lợi ích lớn hơn lần chạy trước, hợp với việc xuồng nay phải biết chỗ nào có nước mới đi được.

### 8.3. Phải đi tìm người kẹt

Biết vị trí người kẹt quan trọng hơn mọi yếu tố khác đã thử. Với 3 UAV: chỉ dùng camera đón được 38,4 người, thêm dò điện thoại 55,4 người, có sẵn tin báo 62,5 người (đều p < 0,001). Khoảng cách này phụ thuộc trực tiếp vào giả định camera thấy 60% nhóm người và 80% nhóm còn điện thoại bật, nên chỉ đọc theo hướng, không đọc theo độ lớn.

### 8.4. Ưu tiên người nguy cấp

Thay số điểm bỏ lại bằng tổn thất có trọng số: thời gian chờ của người nguy kịch giảm từ 25,5 còn 10,1 phút, số người cần gấp được đón kịp hạn tăng từ 23,7 lên 30,6 trong 32,8 (hơn ở 50/60 kịch bản, thua ở 2). Tổng số người được đón không giảm (+0,6, từ −0,2 đến 1,4; p = 0,165). Cách này **đổi mục tiêu của bài toán**, cần giảng viên hướng dẫn đồng ý; trọng số và hạn là quy ước.

### 8.5. Chỉ xin thêm được một thứ thì nên xin gì

Mốc là bốn đội (xe hạng nặng, bán tải, xe máy, xuồng) và một UAV, đón được 56,5 người, 51,1 người về tới trạm.

| Xin thêm | Người được đón thêm (khoảng tin cậy 95%) | p Holm | Người về trạm thêm |
|---|---|---|---|
| 1 bán tải | +6,8 (5,3 đến 8,5) | < 0,001 | +6,8* |
| 1 xe hạng nặng | +6,5 (5,0 đến 8,2) | < 0,001 | +5,8* |
| 1 xe máy | +3,8 (2,6 đến 5,1) | < 0,001 | +4,8* |
| 1 xuồng | +1,3 (0,1 đến 2,6) | 0,120 | +0,6 |
| 1 UAV | −0,5 (−1,4 đến 0,3) | 0,338 | −0,3 |

Nên xin xe đường bộ trước. Khi đã có một xuồng, xuồng thứ hai không giúp đón thêm người một cách có ý nghĩa, dù thời gian chờ giảm 1,5 phút (p = 0,012). Lần chạy trước cho xuồng +4,3 người vì xuồng khi đó chạy được cả trên đường khô. Kết luận này chỉ cho tình huống **đã có sẵn một xuồng** và trong khu Hàm Nghi. Hai loại xe đứng đầu có khoảng tin cậy chồng nhau, và chưa so trực tiếp từng cặp.

### 8.6. Chọn phương án chịu được bất ngờ

Mỗi phương án được thử trên 12 diễn biến để chọn, rồi chấm trên 30 diễn biến khác chưa từng thấy. "Diễn biến xấu" là trung bình của 20% diễn biến tệ nhất.

| | Người được đón | Khi diễn biến xấu |
|---|---|---|
| Phương án thường, giữ nguyên phân công | 55,5 | 51,5 |
| Phương án chịu bất ngờ, giữ nguyên phân công | 58,8 | 55,2 |
| Phương án thường, lập lại khi có biến | 59,3 | 54,6 |
| Phương án chịu bất ngờ, lập lại khi có biến | 60,5 | 55,9 |

Khi các đội mất liên lạc và phải giữ nguyên phân công, phương án chịu bất ngờ đón thêm 3,3 người (2,2 đến 4,5; p < 0,001). Khi lập lại được kế hoạch, lợi ích còn nhỏ nhưng nay đã có ý nghĩa: trung bình thêm 1,3 người (0,3 đến 2,4; p = 0,015), ở diễn biến xấu cũng thêm 1,3 người (0,3 đến 2,5; p = 0,009). Lần chạy trước, mức tăng trung bình chưa có ý nghĩa. Ở 11/60 kịch bản, phương án thường cũng chính là phương án chịu bất ngờ nhất. Các diễn biến để chọn và để chấm do cùng một bộ sinh tạo ra, nên ngoài đời lợi ích có thể nhỏ hơn.

### 8.7. Một UAV chở thuốc và nước

Thời gian trung bình một người phải chờ mà chưa có gì giảm từ 25,7 còn 14,2 phút, và 27,7 người nhận được hàng trước khi đội tới. Đây là mức tốt nhất có thể, vì phép tính coi giờ các đội tới nơi là đã biết trước.

### Giới hạn của phần này

- Tốc độ bay, tầm dò, tỉ lệ nhìn thấy, hạn đón và diễn biến nước là giả định. Đổi giả định có thể đổi độ lớn, nên cần quét độ nhạy trước khi đưa vào luận văn.
- Chỉ một địa bàn và một cỡ bài toán.
- Trừ mục 8.6, các đội liên lạc được suốt thời gian diễn tập, chưa mô phỏng mất sóng.

## Điều chưa làm

- Sức chứa của xe là giả định và chưa quét các mức khác. Vì đa số nhóm đông hơn một người, xe máy gần như chỉ chạy qua lại cho một vài điểm; đổi số này có thể đổi cách phân công.
- Chưa tính thời gian cho người xuống xe ở trạm, và chưa cho thuật toán tự chọn lúc về trạm.
- Bộ thực nghiệm không gồm cây đổ, sập công trình, cháy và rò điện; các sự cố này chỉ có trong tình huống minh họa `ham-nghi`.
- Mỗi kịch bản mới chạy với một seed thuật toán.
- Thời gian (ms) của một số bộ được đo khi máy còn chạy việc khác, nên chỉ so sánh tương đối trong cùng một bảng.
- Các tham số ρ, số kiến, ngưỡng bão hòa của γ chưa được quét.
- Đội chưa di chuyển giữa các mốc, xem phần giới hạn trong [KIEN-TRUC.md](KIEN-TRUC.md).
