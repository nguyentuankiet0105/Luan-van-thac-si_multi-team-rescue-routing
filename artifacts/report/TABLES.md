# Bảng số liệu thực nghiệm

File này do lệnh `report` sinh tự động từ `runs/`. Không sửa tay.

## beta-1.0

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4440 ± 0,0445 | 0,4 ± 1,1 | 22,5 ± 17,5 | 6,47 ± 2,13 | 358 ± 79 |
| MMAS chuẩn | 0,4403 ± 0,0427 | 17,6 ± 9,5 | 53,1 ± 7,4 | 6,58 ± 2,11 | 349 ± 80 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4448 ± 0,0435 | 0,4 ± 1,0 | 23,5 ± 13,4 | 6,48 ± 2,11 | 358 ± 74 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4403 | 0,4440 | 24/0/6 | < 0,001 | 0,002 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 17,6333 | 0,4167 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 53,0583 | 22,5167 | 28/0/2 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,5833 | 6,4667 | 11/13/6 | 0,048 | 0,285 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4448 | 0,4440 | 11/0/19 | 0,158 | 0,632 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,4000 | 0,4167 | 6/22/2 | 0,673 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 23,4667 | 22,5167 | 18/1/11 | 0,538 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 6,4833 | 6,4667 | 6/18/6 | 0,625 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4403 | 0,4448 | 25/0/5 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 17,6333 | 0,4000 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 53,0583 | 23,4667 | 29/0/1 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,5833 | 6,4833 | 12/14/4 | 0,049 | 0,285 |

## beta-2.0

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4468 ± 0,0454 | 0,5 ± 2,1 | 18,3 ± 16,6 | 6,51 ± 2,18 | 366 ± 56 |
| MMAS chuẩn | 0,4441 ± 0,0446 | 6,2 ± 5,6 | 45,0 ± 11,1 | 6,53 ± 2,14 | 362 ± 59 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4475 ± 0,0447 | 0,2 ± 0,7 | 16,0 ± 12,2 | 6,51 ± 2,12 | 353 ± 54 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4441 | 0,4468 | 20/0/10 | 0,003 | 0,018 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 6,2083 | 0,5083 | 29/0/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 45,0250 | 18,3000 | 23/0/7 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,5250 | 6,5083 | 6/19/5 | 0,776 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4475 | 0,4468 | 13/0/17 | 0,184 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,2250 | 0,5083 | 3/24/3 | 0,914 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 15,9917 | 18,3000 | 16/1/13 | 0,931 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 6,5083 | 6,5083 | 7/16/7 | 0,897 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4441 | 0,4475 | 23/0/7 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 6,2083 | 0,2250 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 45,0250 | 15,9917 | 28/0/2 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,5250 | 6,5083 | 8/15/7 | 0,672 | 1,000 |

## beta-3.0

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4468 ± 0,0441 | 0,2 ± 0,5 | 18,8 ± 16,8 | 6,53 ± 2,15 | 380 ± 70 |
| MMAS chuẩn | 0,4453 ± 0,0446 | 3,2 ± 5,4 | 40,2 ± 12,2 | 6,61 ± 2,16 | 380 ± 63 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4481 ± 0,0439 | 0,1 ± 0,3 | 11,5 ± 12,4 | 6,51 ± 2,18 | 378 ± 66 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4453 | 0,4468 | 20/0/10 | 0,061 | 0,231 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 3,2000 | 0,2167 | 29/0/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 40,2500 | 18,7500 | 25/0/5 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,6083 | 6,5250 | 11/15/4 | 0,049 | 0,231 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4481 | 0,4468 | 9/0/21 | 0,038 | 0,231 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,1083 | 0,2167 | 1/25/4 | 0,223 | 0,446 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 11,5333 | 18,7500 | 9/3/18 | 0,040 | 0,231 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 6,5083 | 6,5250 | 5/17/8 | 0,617 | 0,617 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4453 | 0,4481 | 24/0/6 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 3,2000 | 0,1083 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 40,2500 | 11,5333 | 28/0/2 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,6083 | 6,5083 | 13/13/4 | 0,022 | 0,152 |

## beta-5.0

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4461 ± 0,0451 | 0,1 ± 0,2 | 13,0 ± 15,3 | 6,72 ± 2,19 | 436 ± 150 |
| MMAS chuẩn | 0,4435 ± 0,0451 | 1,5 ± 0,9 | 35,7 ± 13,7 | 6,68 ± 2,14 | 392 ± 115 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4470 ± 0,0451 | 0,1 ± 0,1 | 8,1 ± 11,4 | 6,67 ± 2,17 | 368 ± 106 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4435 | 0,4461 | 20/0/10 | < 0,001 | 0,005 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 1,5083 | 0,0917 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 35,7167 | 12,9750 | 25/0/5 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,6833 | 6,7167 | 6/18/6 | 0,570 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4470 | 0,4461 | 10/0/20 | 0,050 | 0,298 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,0833 | 0,0917 | 1/27/2 | 0,564 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 8,0667 | 12,9750 | 9/5/16 | 0,122 | 0,609 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 6,6750 | 6,7167 | 5/19/6 | 0,436 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4435 | 0,4470 | 27/0/3 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 1,5083 | 0,0833 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 35,7167 | 8,0667 | 28/1/1 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,6833 | 6,6750 | 6/18/6 | 0,796 | 1,000 |

## budget-020-high

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ high, 4 lần biến động, ngân sách 20 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4226 ± 0,0538 | 0,5 ± 0,8 | 12,2 ± 6,9 | 7,52 ± 2,97 | 127 ± 33 |
| MMAS chuẩn | 0,4183 ± 0,0526 | 4,9 ± 3,1 | 18,6 ± 3,0 | 7,62 ± 2,98 | 123 ± 34 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4221 ± 0,0540 | 0,5 ± 1,1 | 13,0 ± 5,4 | 7,59 ± 3,03 | 126 ± 33 |
| Giữ nguyên pheromone (γ = 0) | 0,4249 ± 0,0544 | 0,3 ± 0,6 | 6,7 ± 4,0 | 7,48 ± 3,00 | 128 ± 30 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4183 | 0,4226 | 25/0/5 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 4,8583 | 0,4750 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 18,5667 | 12,1583 | 23/1/6 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 7,6167 | 7,5167 | 10/18/2 | 0,042 | 0,297 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4221 | 0,4226 | 17/0/13 | 0,556 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,4667 | 0,4750 | 4/17/9 | 0,550 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 12,9917 | 12,1583 | 14/1/15 | 0,503 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 7,5917 | 7,5167 | 11/14/5 | 0,068 | 0,411 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Hypervolume | 0,4249 | 0,4226 | 11/0/19 | 0,001 | 0,010 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 95% | 0,2750 | 0,4750 | 2/16/12 | 0,024 | 0,194 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 99% | 6,7417 | 12,1583 | 6/0/24 | < 0,001 | 0,004 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Số điểm bỏ lại ít nhất | 7,4833 | 7,5167 | 6/18/6 | 0,458 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4183 | 0,4221 | 27/0/3 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 4,8583 | 0,4667 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 18,5667 | 12,9917 | 26/0/4 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 7,6167 | 7,5917 | 8/17/5 | 0,499 | 1,000 |

## budget-020-large

Đồ thị `danang-large`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 20 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4622 ± 0,0651 | 0,5 ± 1,2 | 8,9 ± 6,6 | 6,24 ± 3,23 | 120 ± 33 |
| MMAS chuẩn | 0,4517 ± 0,0641 | 9,0 ± 5,2 | 19,2 ± 3,3 | 6,56 ± 3,19 | 112 ± 29 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4566 ± 0,0648 | 1,1 ± 2,8 | 16,9 ± 6,2 | 6,44 ± 3,21 | 114 ± 30 |
| Giữ nguyên pheromone (γ = 0) | 0,4641 ± 0,0654 | 0,2 ± 0,3 | 5,7 ± 3,2 | 6,18 ± 3,23 | 118 ± 30 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4517 | 0,4622 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 8,9750 | 0,5250 | 29/1/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 19,2083 | 8,8750 | 28/1/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,5583 | 6,2417 | 18/12/0 | < 0,001 | 0,002 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4566 | 0,4622 | 29/0/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 1,0667 | 0,5250 | 10/16/4 | 0,115 | 0,229 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 16,9167 | 8,8750 | 25/3/2 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 6,4417 | 6,2417 | 12/14/4 | 0,011 | 0,084 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Hypervolume | 0,4641 | 0,4622 | 9/0/21 | 0,019 | 0,130 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 95% | 0,1750 | 0,5250 | 2/21/7 | 0,036 | 0,182 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 99% | 5,7167 | 8,8750 | 10/1/19 | 0,039 | 0,182 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Số điểm bỏ lại ít nhất | 6,1833 | 6,2417 | 6/16/8 | 0,331 | 0,331 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4517 | 0,4566 | 27/0/3 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 8,9750 | 1,0667 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 19,2083 | 16,9167 | 13/9/8 | 0,046 | 0,182 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,5583 | 6,4417 | 10/19/1 | 0,023 | 0,140 |

## budget-020

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 20 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4397 ± 0,0427 | 0,5 ± 1,1 | 12,0 ± 6,5 | 6,63 ± 2,18 | 139 ± 23 |
| MMAS chuẩn | 0,4327 ± 0,0417 | 5,2 ± 3,2 | 19,4 ± 2,1 | 6,90 ± 2,10 | 133 ± 20 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4368 ± 0,0419 | 0,5 ± 1,2 | 17,5 ± 4,8 | 6,83 ± 2,05 | 136 ± 24 |
| Giữ nguyên pheromone (γ = 0) | 0,4427 ± 0,0433 | 0,1 ± 0,2 | 5,5 ± 4,4 | 6,59 ± 2,14 | 135 ± 25 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4327 | 0,4397 | 28/0/2 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 5,2083 | 0,4917 | 29/0/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 19,4500 | 12,0250 | 27/1/2 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,9000 | 6,6333 | 20/7/3 | < 0,001 | 0,006 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4368 | 0,4397 | 24/0/6 | 0,001 | 0,009 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,4917 | 0,4917 | 4/20/6 | 0,572 | 0,619 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 17,4667 | 12,0250 | 26/0/4 | < 0,001 | 0,004 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 6,8333 | 6,6333 | 13/14/3 | 0,004 | 0,025 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Hypervolume | 0,4427 | 0,4397 | 7/0/23 | < 0,001 | 0,006 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 95% | 0,1083 | 0,4917 | 0/21/9 | 0,007 | 0,034 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 99% | 5,4750 | 12,0250 | 7/0/23 | < 0,001 | 0,004 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Số điểm bỏ lại ít nhất | 6,5917 | 6,6333 | 4/16/10 | 0,310 | 0,619 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4327 | 0,4368 | 25/0/5 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 5,2083 | 0,4917 | 29/0/1 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 19,4500 | 17,4667 | 15/10/5 | 0,007 | 0,034 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,9000 | 6,8333 | 10/16/4 | 0,073 | 0,218 |

## budget-040

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 40 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4442 ± 0,0438 | 0,3 ± 0,7 | 16,8 ± 12,3 | 6,50 ± 2,17 | 226 ± 61 |
| MMAS chuẩn | 0,4394 ± 0,0430 | 8,8 ± 7,4 | 37,6 ± 4,2 | 6,67 ± 2,09 | 224 ± 62 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4433 ± 0,0427 | 0,3 ± 0,7 | 24,3 ± 12,1 | 6,56 ± 2,14 | 227 ± 65 |
| Giữ nguyên pheromone (γ = 0) | 0,4452 ± 0,0439 | 0,2 ± 0,4 | 11,7 ± 10,9 | 6,47 ± 2,17 | 223 ± 56 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4394 | 0,4442 | 23/0/7 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 8,7833 | 0,3500 | 29/0/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 37,5750 | 16,7667 | 27/1/2 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,6667 | 6,5000 | 15/11/4 | 0,011 | 0,102 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4433 | 0,4442 | 18/0/12 | 0,271 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,3083 | 0,3500 | 6/21/3 | 0,953 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 24,2750 | 16,7667 | 22/1/7 | 0,009 | 0,089 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 6,5583 | 6,5000 | 8/15/7 | 0,494 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Hypervolume | 0,4452 | 0,4442 | 11/0/19 | 0,171 | 0,900 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 95% | 0,1583 | 0,3500 | 2/23/5 | 0,150 | 0,900 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 99% | 11,6833 | 16,7667 | 9/0/21 | 0,104 | 0,729 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Số điểm bỏ lại ít nhất | 6,4750 | 6,5000 | 4/20/6 | 0,525 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4394 | 0,4433 | 24/0/6 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 8,7833 | 0,3083 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 37,5750 | 24,2750 | 26/3/1 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,6667 | 6,5583 | 12/15/3 | 0,032 | 0,252 |

## budget-100

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 100 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4469 ± 0,0444 | 0,5 ± 1,7 | 34,6 ± 30,3 | 6,43 ± 2,14 | 645 ± 124 |
| MMAS chuẩn | 0,4447 ± 0,0438 | 10,3 ± 6,5 | 76,5 ± 18,9 | 6,47 ± 2,15 | 629 ± 110 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4477 ± 0,0443 | 0,5 ± 1,4 | 30,5 ± 23,7 | 6,42 ± 2,15 | 625 ± 114 |
| Giữ nguyên pheromone (γ = 0) | 0,4467 ± 0,0444 | 0,2 ± 0,4 | 37,3 ± 33,7 | 6,36 ± 2,15 | 619 ± 111 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4447 | 0,4469 | 20/0/10 | 0,015 | 0,170 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 10,3500 | 0,5000 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 76,4750 | 34,6500 | 24/0/6 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,4750 | 6,4333 | 5/21/4 | 0,398 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4477 | 0,4469 | 14/0/16 | 0,146 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,4917 | 0,5000 | 3/23/4 | 0,865 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 30,4750 | 34,6500 | 15/2/13 | 0,847 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 6,4167 | 6,4333 | 5/20/5 | 0,589 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Hypervolume | 0,4467 | 0,4469 | 19/0/11 | 0,280 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 95% | 0,1750 | 0,5000 | 1/22/7 | 0,057 | 0,572 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 99% | 37,3417 | 34,6500 | 14/2/14 | 0,682 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Số điểm bỏ lại ít nhất | 6,3583 | 6,4333 | 3/20/7 | 0,075 | 0,678 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4447 | 0,4477 | 23/0/7 | < 0,001 | 0,003 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 10,3500 | 0,4917 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 76,4750 | 30,4750 | 27/0/3 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,4750 | 6,4167 | 6/20/4 | 0,223 | 1,000 |

## budget-200

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 200 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4483 ± 0,0444 | 0,5 ± 1,5 | 62,1 ± 53,7 | 6,34 ± 2,17 | 1122 ± 239 |
| MMAS chuẩn | 0,4462 ± 0,0439 | 11,6 ± 7,6 | 124,4 ± 52,2 | 6,41 ± 2,15 | 1044 ± 227 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4488 ± 0,0439 | 0,4 ± 1,3 | 50,4 ± 38,5 | 6,35 ± 2,18 | 1088 ± 218 |
| Giữ nguyên pheromone (γ = 0) | 0,4484 ± 0,0447 | 0,3 ± 0,6 | 67,1 ± 54,9 | 6,36 ± 2,17 | 1126 ± 249 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4462 | 0,4483 | 21/0/9 | 0,015 | 0,170 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 11,6250 | 0,4667 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 124,3920 | 62,0833 | 22/0/8 | < 0,001 | 0,004 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,4083 | 6,3417 | 8/20/2 | 0,046 | 0,456 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4488 | 0,4483 | 10/0/20 | 0,237 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,3917 | 0,4667 | 4/24/2 | 0,752 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 50,3917 | 62,0833 | 12/3/15 | 0,355 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 6,3500 | 6,3417 | 5/22/3 | 0,763 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Hypervolume | 0,4484 | 0,4483 | 14/0/16 | 0,700 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 95% | 0,2833 | 0,4667 | 5/23/2 | 0,866 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 99% | 67,0833 | 62,0833 | 12/2/16 | 0,716 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Số điểm bỏ lại ít nhất | 6,3583 | 6,3417 | 3/26/1 | 0,577 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4462 | 0,4488 | 22/0/8 | 0,002 | 0,024 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 11,6250 | 0,3917 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 124,3920 | 50,3917 | 25/0/5 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,4083 | 6,3500 | 6/21/3 | 0,142 | 1,000 |

## intensity-high

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ high, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4281 ± 0,0545 | 1,1 ± 2,9 | 25,9 ± 19,3 | 7,33 ± 3,03 | 403 ± 53 |
| MMAS chuẩn | 0,4258 ± 0,0541 | 7,8 ± 6,6 | 45,4 ± 12,2 | 7,36 ± 3,05 | 393 ± 51 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4294 ± 0,0551 | 0,7 ± 1,5 | 18,6 ± 15,1 | 7,36 ± 3,04 | 395 ± 64 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4258 | 0,4281 | 22/0/8 | 0,047 | 0,284 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 7,8250 | 1,1167 | 28/1/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 45,3833 | 25,9083 | 22/0/8 | < 0,001 | 0,006 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 7,3583 | 7,3250 | 7/20/3 | 0,467 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4294 | 0,4281 | 9/0/21 | 0,007 | 0,046 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,6583 | 1,1167 | 4/20/6 | 0,306 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 18,5833 | 25,9083 | 10/1/19 | 0,063 | 0,315 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 7,3583 | 7,3250 | 10/16/4 | 0,310 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4258 | 0,4294 | 23/0/7 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 7,8250 | 0,6583 | 29/0/1 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 45,3833 | 18,5833 | 28/0/2 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 7,3583 | 7,3583 | 4/22/4 | 1,000 | 1,000 |

## intensity-low

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ low, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4430 ± 0,0325 | 0,2 ± 0,4 | 10,6 ± 15,1 | 6,62 ± 1,55 | 355 ± 86 |
| MMAS chuẩn | 0,4392 ± 0,0320 | 12,7 ± 9,1 | 51,5 ± 6,8 | 6,72 ± 1,56 | 359 ± 85 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4430 ± 0,0324 | 0,1 ± 0,3 | 13,9 ± 13,7 | 6,62 ± 1,54 | 350 ± 81 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4392 | 0,4430 | 27/0/3 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 12,6750 | 0,1583 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 51,4750 | 10,6000 | 28/0/2 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,7250 | 6,6250 | 9/20/1 | 0,013 | 0,078 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4430 | 0,4430 | 13/0/17 | 0,824 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,1333 | 0,1583 | 2/25/3 | 0,680 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 13,9167 | 10,6000 | 17/5/8 | 0,139 | 0,555 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 6,6250 | 6,6250 | 2/26/2 | 1,000 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4392 | 0,4430 | 29/0/1 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 12,6750 | 0,1333 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 51,4750 | 13,9167 | 29/0/1 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,7250 | 6,6250 | 9/20/1 | 0,013 | 0,078 |

## main

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4447 ± 0,0438 | 1,1 ± 3,8 | 34,4 ± 19,8 | 6,51 ± 2,17 | 406 ± 74 |
| MMAS chuẩn | 0,4433 ± 0,0434 | 11,6 ± 8,6 | 50,7 ± 9,8 | 6,54 ± 2,14 | 417 ± 65 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4458 ± 0,0444 | 0,3 ± 0,9 | 33,8 ± 16,3 | 6,47 ± 2,21 | 407 ± 79 |
| Giữ nguyên pheromone (γ = 0) | 0,4451 ± 0,0445 | 0,8 ± 2,9 | 31,5 ± 22,6 | 6,47 ± 2,19 | 400 ± 86 |
| η-strategy | 0,4462 ± 0,0439 | 0,4 ± 1,0 | 30,9 ± 16,5 | 6,43 ± 2,18 | 429 ± 98 |
| Reset nhị phân | 0,4459 ± 0,0441 | 0,7 ± 2,2 | 29,6 ± 19,2 | 6,47 ± 2,20 | 438 ± 88 |
| NSGA-II | 0,4390 ± 0,0467 | 12,4 ± 17,4 | 48,3 ± 16,7 | 8,18 ± 2,04 | 386 ± 95 |
| Dijkstra chi phí gộp | 0,4235 ± 0,0434 | – | – | 7,66 ± 2,00 | 10 ± 2 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4433 | 0,4447 | 20/0/10 | 0,114 | 1,000 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 11,6000 | 1,1500 | 28/0/2 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 50,6583 | 34,3500 | 20/2/8 | 0,003 | 0,067 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,5417 | 6,5083 | 5/20/5 | 0,531 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4458 | 0,4447 | 7/0/23 | 0,033 | 0,556 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,3167 | 1,1500 | 3/20/7 | 0,219 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 33,7667 | 34,3500 | 13/1/16 | 0,697 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 6,4750 | 6,5083 | 5/16/9 | 0,335 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Hypervolume | 0,4451 | 0,4447 | 11/1/18 | 0,304 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 95% | 0,7833 | 1,1500 | 2/22/6 | 0,107 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 99% | 31,5000 | 34,3500 | 13/4/13 | 0,809 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Số điểm bỏ lại ít nhất | 6,4667 | 6,5083 | 4/17/9 | 0,260 | 1,000 |
| Khởi động ấm (đề xuất) so với η-strategy | Hypervolume | 0,4462 | 0,4447 | 8/1/21 | 0,011 | 0,221 |
| Khởi động ấm (đề xuất) so với η-strategy | Vòng lặp đạt 95% | 0,3583 | 1,1500 | 2/21/7 | 0,094 | 1,000 |
| Khởi động ấm (đề xuất) so với η-strategy | Vòng lặp đạt 99% | 30,8667 | 34,3500 | 10/2/18 | 0,165 | 1,000 |
| Khởi động ấm (đề xuất) so với η-strategy | Số điểm bỏ lại ít nhất | 6,4333 | 6,5083 | 3/18/9 | 0,104 | 1,000 |
| Khởi động ấm (đề xuất) so với Reset nhị phân | Hypervolume | 0,4459 | 0,4447 | 7/0/23 | 0,012 | 0,229 |
| Khởi động ấm (đề xuất) so với Reset nhị phân | Vòng lặp đạt 95% | 0,6833 | 1,1500 | 2/22/6 | 0,183 | 1,000 |
| Khởi động ấm (đề xuất) so với Reset nhị phân | Vòng lặp đạt 99% | 29,6500 | 34,3500 | 11/2/17 | 0,056 | 0,892 |
| Khởi động ấm (đề xuất) so với Reset nhị phân | Số điểm bỏ lại ít nhất | 6,4750 | 6,5083 | 4/19/7 | 0,377 | 1,000 |
| Khởi động ấm (đề xuất) so với NSGA-II | Hypervolume | 0,4390 | 0,4447 | 22/0/8 | 0,003 | 0,056 |
| Khởi động ấm (đề xuất) so với NSGA-II | Vòng lặp đạt 95% | 12,4167 | 1,1500 | 19/9/2 | < 0,001 | 0,019 |
| Khởi động ấm (đề xuất) so với NSGA-II | Vòng lặp đạt 99% | 48,3333 | 34,3500 | 20/1/9 | 0,015 | 0,278 |
| Khởi động ấm (đề xuất) so với NSGA-II | Số điểm bỏ lại ít nhất | 8,1750 | 6,5083 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với Dijkstra chi phí gộp | Hypervolume | 0,4235 | 0,4447 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với Dijkstra chi phí gộp | Số điểm bỏ lại ít nhất | 7,6583 | 6,5083 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4433 | 0,4458 | 22/0/8 | 0,002 | 0,040 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 11,6000 | 0,3167 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 50,6583 | 33,7667 | 23/2/5 | < 0,001 | 0,007 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,5417 | 6,4750 | 9/18/3 | 0,059 | 0,892 |

## order

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4447 ± 0,0438 | 0,5 ± 1,9 | 12,5 ± 12,1 | 6,51 ± 2,17 | 337 ± 88 |
| Trộn trước, affine sau | 0,4457 ± 0,0442 | 0,4 ± 1,4 | 9,6 ± 8,7 | 6,47 ± 2,15 | 335 ± 80 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với Trộn trước, affine sau | Hypervolume | 0,4457 | 0,4447 | 13/2/15 | 0,133 | 0,399 |
| Khởi động ấm (đề xuất) so với Trộn trước, affine sau | Vòng lặp đạt 95% | 0,3833 | 0,5417 | 2/24/4 | 0,458 | 0,496 |
| Khởi động ấm (đề xuất) so với Trộn trước, affine sau | Vòng lặp đạt 99% | 9,6083 | 12,5000 | 9/8/13 | 0,088 | 0,353 |
| Khởi động ấm (đề xuất) so với Trộn trước, affine sau | Số điểm bỏ lại ít nhất | 6,4750 | 6,5083 | 3/21/6 | 0,248 | 0,496 |

## reopen

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4479 ± 0,0432 | 0,9 ± 2,1 | 21,7 ± 14,2 | 6,44 ± 2,05 | 331 ± 83 |
| MMAS chuẩn | 0,4446 ± 0,0417 | 10,5 ± 6,7 | 49,8 ± 9,9 | 6,52 ± 2,02 | 340 ± 88 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4481 ± 0,0430 | 0,5 ± 1,2 | 26,2 ± 14,8 | 6,49 ± 2,09 | 345 ± 91 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4446 | 0,4479 | 23/0/7 | 0,002 | 0,017 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 10,4667 | 0,8833 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 49,7750 | 21,6917 | 28/0/2 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,5167 | 6,4417 | 7/22/1 | 0,035 | 0,209 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4481 | 0,4479 | 16/0/14 | 0,919 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,4917 | 0,8833 | 5/17/8 | 0,289 | 0,866 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 26,2500 | 21,6917 | 20/0/10 | 0,111 | 0,554 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 6,4917 | 6,4417 | 8/19/3 | 0,193 | 0,771 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4446 | 0,4481 | 23/0/7 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 10,4667 | 0,4917 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 49,7750 | 26,2500 | 29/0/1 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,5167 | 6,4917 | 7/18/5 | 0,571 | 1,000 |

## risk-max

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4504 ± 0,0436 | 8,3 ± 15,4 | 30,8 ± 19,0 | 6,43 ± 2,16 | 322 ± 80 |
| MMAS chuẩn | 0,4506 ± 0,0424 | 12,5 ± 11,3 | 49,0 ± 10,9 | 6,58 ± 2,06 | 317 ± 77 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4523 ± 0,0443 | 6,8 ± 12,3 | 28,1 ± 17,9 | 6,47 ± 2,19 | 327 ± 83 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4506 | 0,4504 | 17/0/13 | 0,626 | 1,000 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 12,5333 | 8,3333 | 23/1/6 | 0,013 | 0,129 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 48,9667 | 30,8333 | 23/0/7 | 0,001 | 0,013 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,5833 | 6,4333 | 13/14/3 | 0,018 | 0,159 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4523 | 0,4504 | 10/0/20 | 0,140 | 0,842 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 6,8333 | 8,3333 | 9/9/12 | 0,602 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 28,0667 | 30,8333 | 15/1/14 | 0,436 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 6,4750 | 6,4333 | 9/16/5 | 0,451 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4506 | 0,4523 | 19/0/11 | 0,140 | 0,842 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 12,5333 | 6,8333 | 22/0/8 | 0,053 | 0,425 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 48,9667 | 28,0667 | 24/0/6 | < 0,001 | 0,005 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,5833 | 6,4750 | 10/15/5 | 0,056 | 0,425 |

## risk-neglog

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4460 ± 0,0442 | 0,6 ± 1,4 | 24,1 ± 17,5 | 6,50 ± 2,17 | 393 ± 60 |
| MMAS chuẩn | 0,4443 ± 0,0436 | 10,0 ± 7,4 | 49,0 ± 9,6 | 6,52 ± 2,13 | 386 ± 51 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4474 ± 0,0442 | 0,0 ± 0,1 | 23,1 ± 12,2 | 6,48 ± 2,17 | 389 ± 56 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4443 | 0,4460 | 15/0/15 | 0,124 | 0,621 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 10,0167 | 0,6000 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 48,9750 | 24,0750 | 26/0/4 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,5167 | 6,5000 | 5/22/3 | 0,479 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4474 | 0,4460 | 10/0/20 | 0,067 | 0,400 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,0417 | 0,6000 | 0/23/7 | 0,018 | 0,123 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 23,1333 | 24,0750 | 14/0/16 | 0,537 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 6,4833 | 6,5000 | 5/21/4 | 0,539 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4443 | 0,4474 | 25/0/5 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 10,0167 | 0,0417 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 48,9750 | 23,1333 | 27/0/3 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,5167 | 6,4833 | 7/18/5 | 0,334 | 1,000 |

## size-large

Đồ thị `danang-large`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4677 ± 0,0677 | 0,6 ± 1,8 | 19,5 ± 17,0 | 6,09 ± 3,28 | 327 ± 85 |
| MMAS chuẩn | 0,4644 ± 0,0664 | 14,7 ± 9,1 | 48,6 ± 13,0 | 6,15 ± 3,30 | 340 ± 94 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4685 ± 0,0671 | 1,0 ± 2,7 | 20,3 ± 16,2 | 6,05 ± 3,31 | 344 ± 97 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4644 | 0,4677 | 23/0/7 | < 0,001 | 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 14,6667 | 0,6083 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 48,6083 | 19,5167 | 29/1/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,1500 | 6,0917 | 7/19/4 | 0,163 | 0,817 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4685 | 0,4677 | 11/0/19 | 0,213 | 0,817 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,9833 | 0,6083 | 4/22/4 | 0,523 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 20,3167 | 19,5167 | 10/5/15 | 0,757 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 6,0500 | 6,0917 | 3/21/6 | 0,190 | 0,817 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4644 | 0,4685 | 29/0/1 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 14,6667 | 0,9833 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 48,6083 | 20,3167 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,1500 | 6,0500 | 13/14/3 | 0,029 | 0,176 |

## size-small

Đồ thị `danang-small`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4417 ± 0,0715 | 1,2 ± 5,5 | 24,5 ± 19,6 | 7,69 ± 4,08 | 353 ± 96 |
| MMAS chuẩn | 0,4401 ± 0,0702 | 5,3 ± 5,7 | 41,4 ± 15,3 | 7,74 ± 4,02 | 352 ± 91 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4442 ± 0,0721 | 0,4 ± 1,4 | 10,5 ± 10,8 | 7,69 ± 4,04 | 345 ± 102 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4401 | 0,4417 | 24/0/6 | 0,008 | 0,038 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 5,3500 | 1,2500 | 29/0/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 41,3750 | 24,5333 | 23/3/4 | < 0,001 | 0,002 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 7,7417 | 7,6917 | 7/21/2 | 0,304 | 0,682 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4442 | 0,4417 | 9/1/20 | 0,001 | 0,010 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,4250 | 1,2500 | 3/21/6 | 0,227 | 0,682 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 10,5417 | 24,5333 | 7/4/19 | 0,002 | 0,010 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 7,6917 | 7,6917 | 3/24/3 | 1,000 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4401 | 0,4442 | 27/0/3 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 5,3500 | 0,4250 | 29/0/1 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 41,3750 | 10,5417 | 29/0/1 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 7,7417 | 7,6917 | 6/23/1 | 0,058 | 0,231 |

## Oracle: Dijkstra và D* Lite

Chỉ tính phần cập nhật sau sự cố, cả hai đều chỉ tính lại cặp bẩn.

| Đồ thị | Nút | Cặp bẩn | Nút mở rộng: Dijkstra | D* Lite | Thời gian (ms): Dijkstra | D* Lite |
|---|---|---|---|---|---|---|
| danang-small | 136 | 15,1% | 13255 | 8654 | 60 | 59 |
| danang-medium | 1039 | 26,2% | 240305 | 146312 | 443 | 602 |
| danang-large | 5802 | 24,8% | 1063090 | 719218 | 2740 | 3217 |

## K = 1: khoảng cách tới nghiệm tối ưu

| Số điểm | Kịch bản | Khoảng cách HV trung bình (%) | Lớn nhất (%) | Tìm được trên mặt Pareto thật (%) | Chính xác (ms) | MMAS (ms) |
|---|---|---|---|---|---|---|
| 6 | 30 | 1,218 | 5,775 | 73,9 | 2,0 | 53,7 |
| 8 | 30 | 1,287 | 9,130 | 62,1 | 16,5 | 69,9 |
| 10 | 30 | 1,462 | 3,770 | 55,1 | 103,1 | 71,9 |
| 12 | 30 | 1,360 | 6,434 | 56,4 | 679,7 | 110,5 |
| 14 | 30 | 1,528 | 3,721 | 47,2 | 2579,7 | 105,5 |

## Độ nhạy của hệ số hệ chuyên gia (±30%)

| Trường hợp | Phút | Rủi ro | Bỏ lại | Trùng điểm phục vụ | Trùng đội phụ trách |
|---|---|---|---|---|---|
| base | 215,5 | 0,483 | 7,43 | 100,0% | 100,0% |
| seed khác | 225,1 | 0,521 | 7,03 | 90,2% | 76,7% |
| risk-30% | 218,6 | 0,466 | 7,30 | 88,4% | 77,5% |
| risk+30% | 220,5 | 0,528 | 7,33 | 89,6% | 73,3% |
| speed-30% | 214,2 | 0,444 | 7,60 | 87,4% | 72,2% |
| speed+30% | 218,6 | 0,513 | 7,27 | 89,3% | 76,2% |
| threshold-30% | 214,1 | 0,472 | 7,50 | 87,7% | 73,4% |
| threshold+30% | 215,0 | 0,502 | 7,37 | 87,3% | 74,0% |

## Đóng góp 1: ba phương tiện, ba tuyến

Trên 547 cặp (căn cứ, điểm) mà cả ba phương tiện đều tới được: 264 cặp chung một tuyến, 217 cặp có hai tuyến, 66 cặp có ba tuyến khác nhau.
