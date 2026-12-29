# Kết quả thực nghiệm và cách đọc

Mọi con số lấy từ [TABLES.md](../artifacts/report/TABLES.md), sinh tự động từ kết quả chạy ngày 29/12/2026 trên mạng đường trung tâm Đà Nẵng, với bài toán **có sức chứa xe và chuyến về trạm**. Hai lần chạy trước còn trong lịch sử git: Đà Nẵng, xe không giới hạn chỗ (commit `a8d3894`) và Đông Hà (commit `e4fe30b`). Không trộn số của các lần chạy trong cùng một bảng.

## Đổi gì so với bài toán không giới hạn chỗ

Mỗi xe chỉ chở được một số người mỗi chuyến (giả định: xe hạng nặng 16, bán tải 6, xuồng 6, xe máy 1), đầy thì về trạm rồi đi tiếp, và phải còn đủ thời gian, nhiên liệu để về trạm sau điểm cuối. Kịch bản, seed và quỹ thời gian giữ nguyên, nên khác biệt chỉ đến từ mô hình.

| Bộ `main` | Không giới hạn chỗ | Có sức chứa và chuyến về |
|---|---|---|
| Vòng lặp đạt 95%: khởi động ấm / MMAS chuẩn | 0,2 / 14,5 | 0,6 / 11,9 |
| Hypervolume cuối: khởi động ấm so với MMAS chuẩn | Hơn, có ý nghĩa | Chênh lệch không còn ý nghĩa sau hiệu chỉnh Holm |
| So với NSGA-II về hypervolume | Thắng 30/30 | Thắng 25/30 |
| γ theo mức ảnh hưởng so với γ = 0 | Không hơn | Không hơn |

Số điểm bỏ lại cũng tăng nhiều, trung bình 5,4 trên 24 điểm ở bộ `main`, vì xe phải tốn thời gian chạy về trạm. Hypervolume của hai lần chạy không so trực tiếp được vì mốc chuẩn hóa khác nhau.

## Cách làm

- 30 kịch bản có seed cho mỗi bộ, mỗi kịch bản có một mốc ban đầu và 4 lần biến động. Chỉ số tính trên các mốc sau sự cố, lấy trung bình trong từng kịch bản rồi mới kiểm định.
- Mọi thuật toán nhận cùng chuỗi bài toán. Các phương pháp lặp dùng cùng số lần đánh giá: 24 nghiệm mỗi vòng.
- Kiểm định Wilcoxon signed-rank ghép cặp, hiệu chỉnh Holm trong từng bộ. Phần dưới ghi p chưa hiệu chỉnh; cột Holm có trong TABLES.md.
- "Vòng lặp đạt 95%" là số vòng để hypervolume đạt 95% mức tốt nhất mà bất kỳ thuật toán nào trong bộ đạt được tại mốc đó. Bằng 0 nghĩa là đạt ngay khi khởi động.

## 1. Khởi động ấm so với MMAS chuẩn

Bộ `main`, đồ thị `danang-medium` (1.039 nút), 24 điểm, 4 đội, 60 vòng lặp:

| | MMAS chuẩn | Khởi động ấm | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|
| Vòng lặp đạt 95% | 11,9 | 0,6 | 30/0/0 | < 0,001 | < 0,001 |
| Vòng lặp đạt 99% | 53,4 | 30,8 | 24/0/6 | < 0,001 | < 0,001 |
| Hypervolume cuối | 0,4712 | 0,4737 | 20/0/10 | 0,013 | 0,218 |

Khởi động ấm hồi phục nhanh hơn, có ý nghĩa, ở mọi quy mô, cường độ và ngân sách đã thử. Đây là kết luận chắc nhất.

**Lợi thế về hypervolume cuối thì yếu hơn trước.** Sau hiệu chỉnh Holm, nó rõ ở 20 vòng (0,4670 so với 0,4601) và 40 vòng (0,4716 so với 0,4673), nhưng không còn ý nghĩa ở 60, 100 và 200 vòng với cấu hình mặc định (p Holm lần lượt 0,218, 0,192 và 0,051). Vẫn có ý nghĩa ở mạng đường lớn, khi ngập nhẹ và khi ngập nặng. Vì vậy nên nói khởi động ấm giúp *nhanh có phương án tốt*, không nên nói nó luôn cho phương án cuối tốt hơn.

Hệ số β càng lớn thì lợi thế càng hẹp: ở β = 5, MMAS chuẩn chỉ cần trung bình 1,4 vòng để đạt 95%, và chênh lệch hypervolume không có ý nghĩa (p = 0,152), vì heuristic đã dẫn đường gần như thay pheromone. Đây là điều kiện biên cần nêu trong luận văn.

![Hội tụ sau sự cố](../artifacts/report/hinh-hoi-tu.png)

## 2. Phần nào của khởi động ấm tạo ra lợi thế

Đây là kết quả quan trọng nhất đối với Đóng góp 2. Khởi động ấm gồm hai phần: kế thừa nghiệm cũ (sửa rồi định giá lại) và kế thừa pheromone có chọn lọc theo γ. Tách riêng hai phần cho thấy:

**Kế thừa nghiệm là nguồn lợi thế chính.** Biến thể giữ nghiệm nhưng xóa sạch pheromone (γ = 1) cũng đạt 95% gần như ngay lập tức. Từ 40 vòng lặp trở lên, nó không khác phương án đề xuất một cách có ý nghĩa.

**Kế thừa pheromone chỉ có ích ở ngân sách nhỏ nhất.** So phương án đề xuất với γ = 1 về hypervolume:

| Ngân sách | γ = 1 | Đề xuất | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|
| 20 | 0,4642 | 0,4670 | 21/0/9 | 0,005 | 0,035 |
| 20, mạng đường lớn | 0,4505 | 0,4568 | 25/1/4 | < 0,001 | < 0,001 |
| 20, ngập nặng | 0,4439 | 0,4449 | 18/0/12 | 0,184 | 0,920 |
| 40 | 0,4710 | 0,4716 | 15/0/15 | 0,777 | 1,000 |
| 60 | 0,4745 | 0,4737 | 11/0/19 | 0,360 | 1,000 |

**Reset chọn lọc theo mức ảnh hưởng chưa hơn việc giữ nguyên toàn bộ pheromone (γ = 0).** Ở 20 vòng lặp, γ = 0 còn tốt hơn có ý nghĩa về hypervolume: thắng 26/30 kịch bản cường độ vừa (0,4706 so với 0,4670) và 21/30 kịch bản trên mạng đường lớn. Khi ngập nặng, γ = 0 đạt 99% sớm hơn (6,3 so với 12,6 vòng) nhưng chênh lệch hypervolume không còn ý nghĩa sau hiệu chỉnh. Từ 40 vòng lặp trở lên hai bên không khác nhau.

![Theo ngân sách](../artifacts/report/hinh-ngan-sach.png)

### Nên phát biểu Đóng góp 2 thế nào

Số liệu ủng hộ câu sau:

> Cơ chế khởi động ấm bảo toàn ràng buộc chặn, gồm sửa nghiệm tốt nhất, tái chuẩn hóa affine và kế thừa pheromone, giúp MMAS hồi phục sau sự cố nhanh hơn nhiều so với chạy lại từ đầu. Khi ngân sách tính toán nhỏ, phương án cuối cũng tốt hơn. Phần kế thừa pheromone chỉ góp thêm ở ngân sách nhỏ nhất đã thử.

Số liệu **không** ủng hộ khẳng định rằng công thức γ theo mức ảnh hưởng tốt hơn các cách đơn giản. Thứ tự "affine trước, trộn sau" cũng không khác thứ tự ngược lại có ý nghĩa (p = 0,080 về hypervolume, nghiêng về phía "trộn trước"). Nên báo cáo hai điểm này là kết quả âm, và trao đổi với giảng viên trước khi viết chương kết quả.

## 3. So với các phương pháp khác

Ở bộ `main`, MMAS khởi động ấm hơn NSGA-II (0,4737 so với 0,4675, thắng 25/30 kịch bản, p Holm = 0,010) và Dijkstra chi phí gộp (0,4458, thắng 30/30). Khoảng cách với NSGA-II hẹp hơn hẳn so với bài toán không giới hạn chỗ. Phương án cứu nhiều nhất của khởi động ấm bỏ lại trung bình 5,4 điểm, của NSGA-II là 7,1. Dijkstra chi phí gộp chỉ mất khoảng 4 ms phần phân công, chưa tính các lần dựng ma trận riêng cho từng trọng số, nên là lựa chọn hợp lý nếu chỉ cần một phương án nhanh. NSGA-II dùng cấu hình cơ bản, chưa tinh chỉnh.

## 4. D\* Lite và Dijkstra

![Oracle](../artifacts/report/hinh-oracle.png)

D\* Lite mở rộng ít nút hơn 42%, 44% và 37% trên ba quy mô, nhưng chậm hơn về thời gian 1,1 đến 1,6 lần trong bản cài đặt Python này. Phần cứng và ngôn ngữ ảnh hưởng tới con số thời gian, nên báo cáo cả hai. Hệ thống dùng Dijkstra làm mặc định.

## 5. K = 1: khoảng cách tới nghiệm tối ưu

![Chính xác](../artifacts/report/hinh-chinh-xac.png)

MMAS cách mặt Pareto thật trung bình 1,5% đến 1,7% hypervolume, lớn nhất 11,5% (một kịch bản 6 điểm). Với 8 điểm trở xuống thuật toán chính xác vừa nhanh hơn vừa tối ưu, nên không có lý do dùng MMAS. Thời gian của thuật toán chính xác tăng từ 94 ms (10 điểm) lên 2.459 ms (14 điểm), tăng nhanh hơn lần chạy trước vì phải theo dõi thêm số người trên xe, còn MMAS giữ khoảng 56 đến 87 ms. MMAS tìm lại được 50% đến 71% số nghiệm trên mặt Pareto thật; phần còn lại là nghiệm xấp xỉ. "Tối ưu" ở đây là trong phạm vi quy tắc về trạm cố định, xem [KIEN-TRUC.md](KIEN-TRUC.md).

## 6. Độ nhạy của hệ chuyên gia

Đổi từng nhóm hệ số ±30%, tập điểm được phục vụ trùng 83% đến 87% và đội phụ trách trùng 64% đến 74%. Nhưng chỉ đổi seed của thuật toán mà không đổi hệ số cũng chỉ trùng 88% và 70%. Vì vậy phần lớn sự thay đổi không thể quy cho hệ số luật; nó phản ánh việc có nhiều phương án gần tương đương, nhất là khi không đủ thời gian để cứu hết và phải chọn bỏ lại điểm nào. Giảm hệ số tốc độ 30% làm số điểm bỏ lại tăng rõ nhất, từ 7,40 lên 8,27.

## 7. Đóng góp 1: ba phương tiện, ba tuyến

![Ba phương tiện](../artifacts/report/hinh-ba-phuong-tien.png)

Trên 547 cặp (căn cứ, điểm nạn nhân) mà xe hạng nặng, bán tải và xe máy đều tới được, 283 cặp (52%) có ít nhất hai tuyến khác nhau, trong đó 66 cặp có ba tuyến khác nhau.

## Điều chưa làm

- Sức chứa của xe là giả định và chưa quét các mức khác. Vì đa số nhóm đông hơn một người, xe máy gần như chỉ chạy qua lại cho một vài điểm; đổi số này có thể đổi cách phân công.
- Chưa tính thời gian cho người xuống xe ở trạm, và chưa cho thuật toán tự chọn lúc về trạm.
- Bộ thực nghiệm không gồm cây đổ, sập công trình, cháy và rò điện; các sự cố này chỉ có trong tình huống minh họa `ham-nghi`.
- Mỗi kịch bản mới chạy với một seed thuật toán.
- Thời gian (ms) của một số bộ được đo khi máy còn chạy việc khác, nên chỉ so sánh tương đối trong cùng một bảng.
- Các tham số ρ, số kiến, ngưỡng bão hòa của γ chưa được quét.
- Đội chưa di chuyển giữa các mốc, xem phần giới hạn trong [KIEN-TRUC.md](KIEN-TRUC.md).
