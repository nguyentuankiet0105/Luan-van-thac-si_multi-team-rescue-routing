# YOLO trên ảnh UAV thật

YOLOv8n-seg được tinh chỉnh trên ảnh UAV chụp thật sau bão, dùng để tìm đoạn đường bị chặn. Kết quả đi vào hệ chuyên gia và làm đổi tuyến cứu hộ trong tình huống Hàm Nghi. Đây là phần áp dụng, không phải đóng góp khoa học của đề tài.

![Ảnh UAV, nhãn người gán và kết quả YOLO](../artifacts/uav/hinh-yolo.png)

## Kết quả chính

Đo trên 539 ảnh chụp ở những khu vực mô hình chưa từng thấy. Trong đó 342 ảnh nhìn thấy đủ mặt đường, và câu hỏi hệ thống cần trả lời là "đường trong ảnh này có bị chặn không":

| | Nhãn: bị chặn | Nhãn: thông |
|---|---|---|
| YOLO: bị chặn | 35 | 21 |
| YOLO: thông hoặc không thấy đường | 43 | 243 |

Độ chính xác khi báo chặn (precision) 0,625; tỉ lệ tìm ra (recall) 0,449; F1 0,522.

**Mô hình tìm ra 35 trong 78 ảnh có đường bị chặn, tức bỏ sót hơn một nửa.** Kết quả chỉ nên dùng để gợi ý, người chỉ huy vẫn phải xác nhận. Con số "đúng 81% số ảnh" không nên dùng để quảng bá: nếu luôn trả lời "đường thông" thì đã đúng 77%.

| Lớp | Số đối tượng | AP50 hộp | AP50 mặt nạ |
|---|---|---|---|
| Nhà còn nguyên hoặc hư nhẹ | 906 | 0,843 | 0,839 |
| Xe | 533 | 0,802 | 0,790 |
| Nước | 298 | 0,740 | 0,739 |
| Đường thông | 369 | 0,695 | 0,667 |
| Nhà sập | 310 | 0,574 | 0,543 |
| Nhà hư hại nặng | 140 | 0,368 | 0,368 |
| Đường bị chặn | 102 | 0,121 | 0,172 |
| **Trung bình (mAP50)** | | **0,592** | **0,588** |

IoU theo điểm ảnh: đường thông 0,624, đường bị chặn 0,205. Số đầy đủ ở [evaluation.json](../artifacts/uav/evaluation.json).

## Dữ liệu

[RescueNet](https://doi.org/10.1038/s41597-023-02799-4) (Rahnemoonfar, Chowdhury, Murphy, 2023) gồm 4.494 ảnh do DJI Mavic Pro chụp tại Mexico Beach, Florida, ngày 11 đến 14/10/2018, sau bão Michael. Mỗi điểm ảnh được gán nhãn tay. Lớp "đường bị chặn" gồm đường bị đất đá, đổ nát che hoặc bị ngập.

Bản gốc của tác giả trên [figshare](https://doi.org/10.6084/m9.figshare.c.6647354) ghi giấy phép CC0. `prepare.py` tải bản đóng gói lại trên Hugging Face (ghi CC BY 4.0), thu ảnh về 1280 × 960 và đổi nhãn thành đa giác cho YOLO với bảy lớp ở bảng trên.

Chưa tìm được bộ ảnh UAV sau thiên tai nào công khai của Đà Nẵng hay Việt Nam.

## Vì sao phải chia lại dữ liệu

Tác giả chia ngẫu nhiên trong khi ảnh được chụp liên tiếp. Thử ngẫu nhiên 60 ảnh test thì 59 ảnh chụp chồng lên một ảnh train, nên số đo theo cách chia đó phản ánh một phần việc nhớ lại cảnh đã học.

`split.py` vì vậy giao từng khối 60 ảnh liên tiếp cho một tập, rồi so khớp điểm đặc trưng (ORB và phép biến đổi phẳng) trên 24.306 cặp ảnh và bỏ 327 ảnh còn chụp chồng nhau giữa các tập. Còn lại 3.236 ảnh học, 392 ảnh chọn mô hình, 539 ảnh kiểm tra. Cách so khớp này có thể sót vài cặp ở cảnh ít chi tiết.

Cùng công thức huấn luyện, hai cách chia cho kết quả khác hẳn:

| | Chia của tác giả | Chia theo khu vực |
|---|---|---|
| mAP50 hộp | 0,721 | 0,592 |
| mAP50 mặt nạ | 0,718 | 0,588 |
| AP50 hộp, đường bị chặn | 0,294 | 0,121 |
| Tìm ra đường bị chặn (recall) | 0,627 | 0,449 |
| Báo chặn đúng (precision) | 0,661 | 0,625 |
| F1 | 0,643 | 0,522 |

Hai cột dùng hai tập test khác nhau, nên phần chênh lệch gồm cả độ khó của từng tập. Đề tài dùng số của cột phải. Mô hình trong repo cũng là mô hình của cột phải.

## Huấn luyện

- Xuất phát từ trọng số COCO `yolov8n-seg.pt`, 14 epoch, ảnh 640, batch 16, AdamW 0,001 giảm theo cosin.
- Khoảng 1,3 giờ trên CPU 4 nhân. Giữ epoch có điểm cao nhất trên tập val.
- Ngưỡng tin cậy của hai lớp đường là 0,1, cho F1 cao nhất trên tập val trong các mức từ 0,1 đến 0,6. Đây là mức thấp nhất đã thử. Nhà, xe, nước dùng 0,25 vì chỉ để hiển thị.
- Đã thử học thêm với tần suất ảnh có đường bị chặn cao hơn (trên cách chia của tác giả): tìm ra nhiều hơn nhưng báo nhầm cũng nhiều hơn, F1 không đổi, nên không dùng.

## Từ ảnh tới tuyến cứu hộ

1. YOLO tô phần đường thông và phần đường bị chặn trong ảnh.
2. Tỉ lệ bị chặn trên tổng mặt đường nhìn thấy trở thành mức `debris` của đoạn đường được chụp. Ảnh thấy dưới 2% mặt đường thì không kết luận.
3. Luật R10, R11 của hệ chuyên gia quyết định từng loại xe có qua được không.
4. Thuật toán đàn kiến tìm tuyến trên mạng đường đã cập nhật.

Trong tình huống Hàm Nghi, 16 ảnh được rút ngẫu nhiên từ tập kiểm tra. YOLO báo 3 đoạn đường có vật cản. Theo nhãn thì 3 ảnh có đường bị chặn: YOLO tìm ra 2 và bỏ sót 1. Đoạn thứ ba YOLO báo ở mức 0,2 là báo nhầm. Trang web giữ nguyên các lỗi này.

Trang Ảnh UAV chạy chính mô hình đó trong trình duyệt bằng ONNX Runtime Web. Ảnh người dùng chọn không rời khỏi máy.

## Đo bề rộng mặt đường

Từ mặt nạ đường (thông, bị chặn và xe đỗ trên đường), `research_core/uav/width.py` lấy các điểm trên trục giữa, tính bề ngang tại đó rồi lấy trung vị có trọng số. Số điểm ảnh đổi ra mét theo độ cao bay và góc nhìn của máy ảnh.

- Trên 16 ảnh mẫu, đường dân cư đo được 4,3 đến 5,9 m, đường lớn hoặc bãi đỗ khoảng 16,4 m. RescueNet không ghi bề rộng thật nên **chưa biết sai số**.
- Độ cao 55 m của các ảnh mẫu là ước lượng. Độ cao sai 10% thì bề rộng cũng sai 10%.
- Với ảnh của người dùng ở trang Địa bàn, bề rộng chỉ được tính khi ảnh ghi độ cao bay và chụp gần thẳng xuống. Ở trang Ảnh UAV, người dùng tự nhập độ cao và góc nhìn.
- Số đo này chỉ để hiển thị, chưa thay bề rộng dùng khi tìm tuyến.
- Ảnh chụp thẳng xuống không cho biết khoảng trống phía trên đường. Muốn đo thật cần LiDAR hoặc ảnh chụp xiên dựng lại thành mô hình 3D.

## Giới hạn

- Ảnh chụp ở Florida, không phải Đà Nẵng. Nhà, đường và cây khác nhau, nên độ chính xác khi bay ở Đà Nẵng chưa biết và nhiều khả năng thấp hơn.
- Ảnh thật nhưng vị trí trên bản đồ Hàm Nghi là mô phỏng.
- Coi tỉ lệ diện tích bị chặn là mức khó đi là một giả định, chưa được kiểm chứng.
- Số liệu so sánh thuật toán trong [THUC-NGHIEM.md](THUC-NGHIEM.md) không dùng YOLO.

Để tăng độ chính xác, hướng đáng làm nhất là chụp và gán nhãn ảnh UAV ở Việt Nam, rồi huấn luyện mô hình lớn hơn trên GPU.
