# Kết quả thực nghiệm và cách đọc

Mọi con số lấy từ [TABLES.md](../artifacts/report/TABLES.md), sinh tự động từ kết quả chạy ngày 27/12/2026.

## Cách làm

- 30 kịch bản có seed cho mỗi bộ, mỗi kịch bản có một mốc ban đầu và 4 lần biến động. Chỉ số tính trên các mốc sau sự cố, lấy trung bình trong từng kịch bản rồi mới kiểm định.
- Mọi thuật toán nhận cùng chuỗi bài toán. Các phương pháp lặp dùng cùng số lần đánh giá: 24 nghiệm mỗi vòng.
- Kiểm định Wilcoxon signed-rank ghép cặp, hiệu chỉnh Holm trong từng bộ. Phần dưới ghi p chưa hiệu chỉnh; cột Holm có trong TABLES.md.
- "Vòng lặp đạt 95%" là số vòng để hypervolume đạt 95% mức tốt nhất mà bất kỳ thuật toán nào trong bộ đạt được tại mốc đó. Bằng 0 nghĩa là đạt ngay khi khởi động.

## 1. Khởi động ấm so với MMAS chuẩn

Bộ `main`, 1.284 nút, 24 điểm, 4 đội, 60 vòng lặp:

| | MMAS chuẩn | Khởi động ấm | Thắng/Hòa/Thua | p |
|---|---|---|---|---|
| Vòng lặp đạt 95% | 18,4 | 0,0 | 30/0/0 | < 0,001 |
| Vòng lặp đạt 99% | 54,4 | 21,1 | 28/0/2 | < 0,001 |
| Hypervolume | 0,5496 | 0,5534 | 24/0/6 | < 0,001 |

Khởi động ấm hồi phục nhanh hơn ở mọi quy mô, cường độ và ngân sách đã thử. Lợi thế về hypervolume cuối lớn ở 20 vòng lặp (0,5300 so với 0,5453) và nhỏ dần; ở 100 và 200 vòng lặp không còn ý nghĩa sau hiệu chỉnh Holm.

Hệ số β càng lớn thì lợi thế càng hẹp: ở β = 5, MMAS chuẩn chỉ cần trung bình 1,6 vòng để đạt 95%, vì heuristic đã dẫn đường gần như thay pheromone. Đây là điều kiện biên cần nêu trong luận văn.

![Hội tụ sau sự cố](../artifacts/report/hinh-hoi-tu.png)

## 2. Phần nào của khởi động ấm tạo ra lợi thế

Đây là kết quả quan trọng nhất đối với Đóng góp 2. Khởi động ấm gồm hai phần: kế thừa nghiệm cũ (sửa rồi định giá lại) và kế thừa pheromone có chọn lọc theo γ. Tách riêng hai phần cho thấy:

**Kế thừa nghiệm là nguồn lợi thế chính.** Biến thể giữ nghiệm nhưng xóa sạch pheromone (γ = 1) cũng đạt 95% gần như ngay lập tức. Ở 60 vòng lặp trở lên, nó không khác phương án đề xuất một cách có ý nghĩa.

**Kế thừa pheromone có ích khi ngân sách nhỏ.** So phương án đề xuất với γ = 1:

| Ngân sách | Hypervolume γ = 1 | Đề xuất | Thắng/Hòa/Thua | p |
|---|---|---|---|---|
| 20 | 0,5351 | 0,5453 | 29/0/1 | < 0,001 |
| 40 | 0,5490 | 0,5514 | 22/0/8 | 0,002 |
| 60 | 0,5545 | 0,5534 | 11/0/19 | 0,158 |

**Reset chọn lọc theo mức ảnh hưởng chưa hơn việc giữ nguyên toàn bộ pheromone (γ = 0).** Ở 20 vòng lặp, γ = 0 còn tốt hơn có ý nghĩa: thắng 24/30 kịch bản cường độ vừa và 28/30 kịch bản cường độ nặng; trên đồ thị lớn thì không khác nhau (p = 0,31). Từ 40 vòng lặp trở lên hai bên không khác nhau về hypervolume.

![Theo ngân sách](../artifacts/report/hinh-ngan-sach.png)

### Nên phát biểu Đóng góp 2 thế nào

Số liệu ủng hộ câu sau:

> Cơ chế khởi động ấm bảo toàn ràng buộc chặn, gồm sửa nghiệm tốt nhất, tái chuẩn hóa affine và kế thừa pheromone, giúp MMAS hồi phục nhanh hơn chạy lại từ đầu. Phần kế thừa pheromone chỉ có ích khi ngân sách tính toán nhỏ.

Số liệu **không** ủng hộ khẳng định rằng công thức γ theo mức ảnh hưởng tốt hơn các cách đơn giản. Thứ tự "affine trước, trộn sau" cũng không khác thứ tự ngược lại có ý nghĩa (p = 0,053 về hypervolume, và chiều nghiêng về thứ tự ngược lại). Nên báo cáo hai điểm này là kết quả âm, và trao đổi với giảng viên trước khi viết chương kết quả.

## 3. So với các phương pháp khác

Ở bộ `main`, MMAS khởi động ấm hơn NSGA-II (0,5534 so với 0,5273) và Dijkstra chi phí gộp (0,5281) trên cả 30 kịch bản. Dijkstra chi phí gộp chỉ mất khoảng 2 ms phần phân công, chưa tính các lần dựng ma trận riêng cho từng trọng số, nên là lựa chọn hợp lý nếu chỉ cần một phương án nhanh. NSGA-II dùng cấu hình cơ bản, chưa tinh chỉnh.

## 4. D\* Lite và Dijkstra

![Oracle](../artifacts/report/hinh-oracle.png)

D\* Lite mở rộng ít nút hơn 54%, 55% và 26% trên ba quy mô, nhưng chậm hơn về thời gian 1,4 đến 1,7 lần trong bản cài đặt Python này. Phần cứng và ngôn ngữ ảnh hưởng tới con số thời gian, nên báo cáo cả hai. Hệ thống dùng Dijkstra làm mặc định.

## 5. K = 1: khoảng cách tới nghiệm tối ưu

![Chính xác](../artifacts/report/hinh-chinh-xac.png)

MMAS cách mặt Pareto thật trung bình 1,6% đến 2,9% hypervolume, lớn nhất 9,5%. Với 10 điểm trở xuống thuật toán chính xác vừa nhanh hơn vừa tối ưu, nên không có lý do dùng MMAS. Thời gian của thuật toán chính xác tăng từ 25 ms (10 điểm) lên 566 ms (14 điểm), còn MMAS giữ quanh 50 ms. MMAS chỉ tìm lại được 27% đến 55% số nghiệm trên mặt Pareto thật; phần còn lại là nghiệm xấp xỉ.

## 6. Độ nhạy của hệ chuyên gia

Đổi từng nhóm hệ số ±30%, tập điểm được phục vụ vẫn trùng từ 94,5% trở lên. Đội phụ trách từng điểm chỉ trùng khoảng một nửa, nhưng chỉ đổi seed của thuật toán mà không đổi hệ số cũng cho mức trùng 49%. Vì vậy không thể quy sự thay đổi phân công cho hệ số luật; nó phản ánh việc có nhiều phương án gần tương đương. Giảm hệ số tốc độ 30% làm số điểm bỏ lại tăng rõ nhất, từ 2,33 lên 3,20.

## 7. Đóng góp 1: ba phương tiện, ba tuyến

![Ba phương tiện](../artifacts/report/hinh-ba-phuong-tien.png)

Trên 621 cặp (căn cứ, điểm nạn nhân) mà xe hạng nặng, bán tải và xe máy đều tới được, 270 cặp (43%) có ít nhất hai tuyến khác nhau, trong đó 82 cặp có ba tuyến khác nhau.

## Điều chưa làm

- Mỗi kịch bản mới chạy với một seed thuật toán.
- Các tham số ρ, số kiến, ngưỡng bão hòa của γ chưa được quét.
- Đội chưa di chuyển giữa các mốc, xem phần giới hạn trong [KIEN-TRUC.md](KIEN-TRUC.md).
