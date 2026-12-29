# Kết quả thực nghiệm và cách đọc

Mọi con số lấy từ [TABLES.md](../artifacts/report/TABLES.md), sinh tự động từ kết quả chạy ngày 29/12/2026 trên mạng đường trung tâm Đà Nẵng. Lần chạy trước (27/12/2026) dùng mạng đường Đông Hà, Quảng Trị; các kết luận chính ở mục 1 đến 3 giữ nguyên khi đổi địa bàn. Số liệu Đông Hà còn trong lịch sử git, commit `e4fe30b`. Không trộn số của hai địa bàn trong cùng một bảng.

## Cách làm

- 30 kịch bản có seed cho mỗi bộ, mỗi kịch bản có một mốc ban đầu và 4 lần biến động. Chỉ số tính trên các mốc sau sự cố, lấy trung bình trong từng kịch bản rồi mới kiểm định.
- Mọi thuật toán nhận cùng chuỗi bài toán. Các phương pháp lặp dùng cùng số lần đánh giá: 24 nghiệm mỗi vòng.
- Kiểm định Wilcoxon signed-rank ghép cặp, hiệu chỉnh Holm trong từng bộ. Phần dưới ghi p chưa hiệu chỉnh; cột Holm có trong TABLES.md.
- "Vòng lặp đạt 95%" là số vòng để hypervolume đạt 95% mức tốt nhất mà bất kỳ thuật toán nào trong bộ đạt được tại mốc đó. Bằng 0 nghĩa là đạt ngay khi khởi động.

## 1. Khởi động ấm so với MMAS chuẩn

Bộ `main`, đồ thị `danang-medium` (1.039 nút), 24 điểm, 4 đội, 60 vòng lặp:

| | MMAS chuẩn | Khởi động ấm | Thắng/Hòa/Thua | p |
|---|---|---|---|---|
| Vòng lặp đạt 95% | 14,5 | 0,2 | 30/0/0 | < 0,001 |
| Vòng lặp đạt 99% | 52,6 | 19,9 | 29/0/1 | < 0,001 |
| Hypervolume | 0,5631 | 0,5670 | 25/0/5 | < 0,001 |

Khởi động ấm hồi phục nhanh hơn ở mọi quy mô, cường độ và ngân sách đã thử. Lợi thế về hypervolume cuối lớn nhất ở 20 vòng lặp (0,5600 so với 0,5446) và nhỏ dần, nhưng vẫn có ý nghĩa ở 100 và 200 vòng lặp sau hiệu chỉnh Holm (0,5694 so với 0,5669 ở 200 vòng). Ngoại lệ: khi ngập nặng và chạy 60 vòng, chênh lệch hypervolume không có ý nghĩa (p = 0,10).

Hệ số β càng lớn thì lợi thế càng hẹp: ở β = 5, MMAS chuẩn chỉ cần trung bình 1,1 vòng để đạt 95%, vì heuristic đã dẫn đường gần như thay pheromone. Đây là điều kiện biên cần nêu trong luận văn.

![Hội tụ sau sự cố](../artifacts/report/hinh-hoi-tu.png)

## 2. Phần nào của khởi động ấm tạo ra lợi thế

Đây là kết quả quan trọng nhất đối với Đóng góp 2. Khởi động ấm gồm hai phần: kế thừa nghiệm cũ (sửa rồi định giá lại) và kế thừa pheromone có chọn lọc theo γ. Tách riêng hai phần cho thấy:

**Kế thừa nghiệm là nguồn lợi thế chính.** Biến thể giữ nghiệm nhưng xóa sạch pheromone (γ = 1) cũng đạt 95% gần như ngay lập tức. Ở 60 vòng lặp trở lên với β mặc định, nó không khác phương án đề xuất một cách có ý nghĩa; với β = 5 nó còn tốt hơn (26/30 kịch bản, p < 0,001).

**Kế thừa pheromone có ích khi ngân sách nhỏ.** So phương án đề xuất với γ = 1:

| Ngân sách | Hypervolume γ = 1 | Đề xuất | Thắng/Hòa/Thua | p |
|---|---|---|---|---|
| 20 | 0,5502 | 0,5600 | 29/0/1 | < 0,001 |
| 40 | 0,5634 | 0,5649 | 21/0/9 | 0,005 |
| 60 | 0,5676 | 0,5670 | 10/0/20 | 0,177 |

**Reset chọn lọc theo mức ảnh hưởng chưa hơn việc giữ nguyên toàn bộ pheromone (γ = 0).** Ở 20 vòng lặp, γ = 0 còn tốt hơn có ý nghĩa: thắng 25/30 kịch bản cường độ vừa, 25/30 kịch bản cường độ nặng và 23/30 kịch bản trên đồ thị lớn. Ở 40 vòng lặp, γ = 0 vẫn nhỉnh hơn (20/30, p = 0,033) nhưng không còn ý nghĩa sau hiệu chỉnh Holm. Từ 60 vòng lặp trở lên hai bên không khác nhau về hypervolume.

![Theo ngân sách](../artifacts/report/hinh-ngan-sach.png)

### Nên phát biểu Đóng góp 2 thế nào

Số liệu ủng hộ câu sau:

> Cơ chế khởi động ấm bảo toàn ràng buộc chặn, gồm sửa nghiệm tốt nhất, tái chuẩn hóa affine và kế thừa pheromone, giúp MMAS hồi phục nhanh hơn chạy lại từ đầu. Phần kế thừa pheromone chỉ có ích khi ngân sách tính toán nhỏ.

Số liệu **không** ủng hộ khẳng định rằng công thức γ theo mức ảnh hưởng tốt hơn các cách đơn giản. Thứ tự "affine trước, trộn sau" cũng không khác thứ tự ngược lại có ý nghĩa (p = 0,66 về hypervolume). Nên báo cáo hai điểm này là kết quả âm, và trao đổi với giảng viên trước khi viết chương kết quả.

## 3. So với các phương pháp khác

Ở bộ `main`, MMAS khởi động ấm hơn NSGA-II (0,5670 so với 0,5408) và Dijkstra chi phí gộp (0,5351) trên cả 30 kịch bản. Dijkstra chi phí gộp chỉ mất khoảng 2 ms phần phân công, chưa tính các lần dựng ma trận riêng cho từng trọng số, nên là lựa chọn hợp lý nếu chỉ cần một phương án nhanh. NSGA-II dùng cấu hình cơ bản, chưa tinh chỉnh.

## 4. D\* Lite và Dijkstra

![Oracle](../artifacts/report/hinh-oracle.png)

D\* Lite mở rộng ít nút hơn 38%, 42% và 35% trên ba quy mô, nhưng chậm hơn về thời gian 1,2 đến 1,4 lần trong bản cài đặt Python này. Phần cứng và ngôn ngữ ảnh hưởng tới con số thời gian, nên báo cáo cả hai. Hệ thống dùng Dijkstra làm mặc định.

## 5. K = 1: khoảng cách tới nghiệm tối ưu

![Chính xác](../artifacts/report/hinh-chinh-xac.png)

MMAS cách mặt Pareto thật trung bình 1,5% đến 3,1% hypervolume, lớn nhất 8,0%. Với 10 điểm trở xuống thuật toán chính xác vừa nhanh hơn vừa tối ưu, nên không có lý do dùng MMAS. Thời gian của thuật toán chính xác tăng từ 38 ms (10 điểm) lên 1.008 ms (14 điểm), còn MMAS giữ khoảng 50 đến 70 ms. MMAS chỉ tìm lại được 29% đến 55% số nghiệm trên mặt Pareto thật; phần còn lại là nghiệm xấp xỉ.

## 6. Độ nhạy của hệ chuyên gia

Đổi từng nhóm hệ số ±30%, tập điểm được phục vụ vẫn trùng từ 95,3% trở lên. Đội phụ trách từng điểm trùng 58% đến 69%, nhưng chỉ đổi seed của thuật toán mà không đổi hệ số cũng chỉ trùng 68%. Vì vậy phần lớn sự thay đổi phân công không thể quy cho hệ số luật; nó phản ánh việc có nhiều phương án gần tương đương. Giảm hệ số tốc độ 30% làm số điểm bỏ lại tăng rõ nhất, từ 2,23 lên 2,80.

## 7. Đóng góp 1: ba phương tiện, ba tuyến

![Ba phương tiện](../artifacts/report/hinh-ba-phuong-tien.png)

Trên 547 cặp (căn cứ, điểm nạn nhân) mà xe hạng nặng, bán tải và xe máy đều tới được, 283 cặp (52%) có ít nhất hai tuyến khác nhau, trong đó 66 cặp có ba tuyến khác nhau.

## Điều chưa làm

- Bộ thực nghiệm không gồm cây đổ, sập công trình, cháy và rò điện; các sự cố này chỉ có trong tình huống minh họa `ham-nghi`.
- Mỗi kịch bản mới chạy với một seed thuật toán.
- Thời gian (ms) của bộ `main` và một số bộ được đo khi máy còn chạy việc khác, nên chỉ so sánh tương đối trong cùng một bảng.
- Các tham số ρ, số kiến, ngưỡng bão hòa của γ chưa được quét.
- Đội chưa di chuyển giữa các mốc, xem phần giới hạn trong [KIEN-TRUC.md](KIEN-TRUC.md).
