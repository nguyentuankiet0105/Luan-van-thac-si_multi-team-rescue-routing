# Bảng số liệu thực nghiệm

File này do lệnh `report` sinh tự động từ `runs/`. Không sửa tay.

## beta-1.0

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4726 ± 0,0400 | 0,7 ± 1,7 | 16,9 ± 14,1 | 5,43 ± 1,83 | 242 ± 20 |
| MMAS chuẩn | 0,4683 ± 0,0391 | 16,0 ± 9,9 | 54,7 ± 5,9 | 5,55 ± 1,76 | 244 ± 16 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4717 ± 0,0396 | 1,4 ± 3,6 | 25,6 ± 19,7 | 5,50 ± 1,76 | 238 ± 21 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4683 | 0,4726 | 27/0/3 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 15,9917 | 0,7417 | 29/0/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 54,7167 | 16,8917 | 29/0/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,5500 | 5,4333 | 11/13/6 | 0,048 | 0,238 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4717 | 0,4726 | 17/0/13 | 0,360 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 1,3583 | 0,7417 | 7/19/4 | 0,533 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 25,6250 | 16,8917 | 15/6/9 | 0,024 | 0,144 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 5,5000 | 5,4333 | 10/13/7 | 0,358 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4683 | 0,4717 | 26/0/4 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 15,9917 | 1,3583 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 54,7167 | 25,6250 | 26/1/3 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,5500 | 5,5000 | 10/12/8 | 0,315 | 1,000 |

## beta-2.0

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4758 ± 0,0413 | 0,3 ± 0,6 | 17,0 ± 15,7 | 5,52 ± 1,84 | 219 ± 35 |
| MMAS chuẩn | 0,4729 ± 0,0409 | 6,2 ± 6,3 | 47,4 ± 10,4 | 5,61 ± 1,82 | 215 ± 34 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4761 ± 0,0412 | 0,6 ± 1,4 | 18,3 ± 16,7 | 5,49 ± 1,79 | 213 ± 34 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4729 | 0,4758 | 25/0/5 | < 0,001 | 0,003 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 6,1583 | 0,2667 | 29/1/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 47,4167 | 17,0250 | 28/0/2 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,6083 | 5,5167 | 9/17/4 | 0,083 | 0,416 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4761 | 0,4758 | 14/0/16 | 0,808 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,5583 | 0,2667 | 8/20/2 | 0,100 | 0,416 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 18,2750 | 17,0250 | 13/4/13 | 0,829 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 5,4917 | 5,5167 | 4/21/5 | 0,582 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4729 | 0,4761 | 25/0/5 | < 0,001 | 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 6,1583 | 0,5583 | 29/0/1 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 47,4167 | 18,2750 | 27/0/3 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,6083 | 5,4917 | 11/15/4 | 0,025 | 0,152 |

## beta-3.0

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4765 ± 0,0432 | 0,2 ± 0,3 | 15,5 ± 15,9 | 5,59 ± 1,91 | 259 ± 21 |
| MMAS chuẩn | 0,4744 ± 0,0422 | 2,6 ± 1,6 | 41,5 ± 13,2 | 5,71 ± 1,79 | 259 ± 22 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4766 ± 0,0428 | 0,2 ± 0,4 | 14,1 ± 13,1 | 5,62 ± 1,86 | 265 ± 18 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4744 | 0,4765 | 22/0/8 | 0,001 | 0,008 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 2,5750 | 0,1750 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 41,5500 | 15,5250 | 27/0/3 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,7083 | 5,5917 | 11/14/5 | 0,070 | 0,422 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4766 | 0,4765 | 16/0/14 | 0,792 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,1583 | 0,1750 | 3/22/5 | 0,479 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 14,1167 | 15,5250 | 13/3/14 | 0,801 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 5,6167 | 5,5917 | 5/21/4 | 0,465 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4744 | 0,4766 | 24/0/6 | < 0,001 | 0,004 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 2,5750 | 0,1583 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 41,5500 | 14,1167 | 27/0/3 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,7083 | 5,6167 | 8/18/4 | 0,138 | 0,688 |

## beta-5.0

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4753 ± 0,0429 | 0,1 ± 0,2 | 15,4 ± 15,2 | 5,85 ± 1,92 | 238 ± 44 |
| MMAS chuẩn | 0,4743 ± 0,0437 | 1,4 ± 0,8 | 36,3 ± 13,4 | 5,78 ± 1,87 | 246 ± 35 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4765 ± 0,0431 | 0,1 ± 0,3 | 10,5 ± 10,3 | 5,76 ± 1,88 | 237 ± 37 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4743 | 0,4753 | 19/0/11 | 0,152 | 0,456 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 1,4333 | 0,1083 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 36,3167 | 15,3750 | 25/0/5 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,7750 | 5,8500 | 5/12/13 | 0,084 | 0,335 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4765 | 0,4753 | 10/0/20 | 0,013 | 0,090 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,1167 | 0,1083 | 1/27/2 | 1,000 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 10,4833 | 15,3750 | 9/4/17 | 0,048 | 0,285 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 5,7583 | 5,8500 | 3/16/11 | 0,057 | 0,286 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4743 | 0,4765 | 24/0/6 | < 0,001 | 0,003 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 1,4333 | 0,1167 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 36,3167 | 10,4833 | 28/0/2 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,7750 | 5,7583 | 8/17/5 | 0,617 | 1,000 |

## budget-020-high

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ high, 4 lần biến động, ngân sách 20 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4449 ± 0,0505 | 0,7 ± 1,7 | 12,6 ± 5,7 | 7,10 ± 2,67 | 77 ± 14 |
| MMAS chuẩn | 0,4405 ± 0,0493 | 4,1 ± 3,4 | 18,0 ± 3,4 | 7,22 ± 2,59 | 75 ± 13 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4439 ± 0,0501 | 0,7 ± 1,4 | 12,2 ± 6,3 | 7,13 ± 2,62 | 77 ± 14 |
| Giữ nguyên pheromone (γ = 0) | 0,4469 ± 0,0502 | 0,3 ± 1,2 | 6,3 ± 4,3 | 7,08 ± 2,63 | 75 ± 17 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4405 | 0,4449 | 23/0/7 | < 0,001 | 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 4,0667 | 0,6750 | 28/0/2 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 17,9583 | 12,6250 | 23/1/6 | < 0,001 | 0,002 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 7,2167 | 7,1000 | 11/14/5 | 0,103 | 0,621 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4439 | 0,4449 | 18/0/12 | 0,184 | 0,920 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,6833 | 0,6750 | 7/16/7 | 0,975 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 12,1750 | 12,6250 | 12/1/17 | 0,574 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 7,1333 | 7,1000 | 10/12/8 | 0,805 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Hypervolume | 0,4469 | 0,4449 | 12/0/18 | 0,019 | 0,148 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 95% | 0,3500 | 0,6750 | 2/16/12 | 0,004 | 0,035 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 99% | 6,2833 | 12,6250 | 6/1/23 | < 0,001 | 0,002 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Số điểm bỏ lại ít nhất | 7,0750 | 7,1000 | 7/15/8 | 0,659 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4405 | 0,4439 | 24/0/6 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 4,0667 | 0,6833 | 29/0/1 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 17,9583 | 12,1750 | 26/2/2 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 7,2167 | 7,1333 | 10/16/4 | 0,045 | 0,316 |

## budget-020-large

Đồ thị `danang-large`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 20 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4568 ± 0,0796 | 0,7 ± 1,3 | 12,7 ± 6,3 | 7,47 ± 3,70 | 69 ± 13 |
| MMAS chuẩn | 0,4468 ± 0,0765 | 10,0 ± 5,7 | 18,9 ± 4,6 | 7,78 ± 3,55 | 67 ± 11 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4505 ± 0,0785 | 1,9 ± 3,9 | 17,5 ± 6,1 | 7,62 ± 3,66 | 68 ± 12 |
| Giữ nguyên pheromone (γ = 0) | 0,4602 ± 0,0807 | 0,3 ± 0,6 | 6,3 ± 4,2 | 7,38 ± 3,73 | 68 ± 13 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4468 | 0,4568 | 26/0/4 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 10,0250 | 0,6750 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 18,8917 | 12,6833 | 28/1/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 7,7833 | 7,4750 | 19/10/1 | < 0,001 | 0,001 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4505 | 0,4568 | 25/1/4 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 1,8667 | 0,6750 | 9/18/3 | 0,060 | 0,119 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 17,5417 | 12,6833 | 26/2/2 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 7,6167 | 7,4750 | 12/15/3 | 0,026 | 0,119 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Hypervolume | 0,4602 | 0,4568 | 7/2/21 | 0,002 | 0,016 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 95% | 0,2750 | 0,6750 | 1/19/10 | 0,026 | 0,119 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 99% | 6,3250 | 12,6833 | 3/3/24 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Số điểm bỏ lại ít nhất | 7,3750 | 7,4750 | 6/13/11 | 0,166 | 0,166 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4468 | 0,4505 | 21/0/9 | < 0,001 | 0,002 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 10,0250 | 1,8667 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 18,8917 | 17,5417 | 10/16/4 | 0,022 | 0,119 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 7,7833 | 7,6167 | 13/13/4 | 0,020 | 0,119 |

## budget-020

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 20 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4670 ± 0,0404 | 0,2 ± 0,4 | 11,6 ± 5,8 | 5,68 ± 1,76 | 83 ± 15 |
| MMAS chuẩn | 0,4601 ± 0,0399 | 5,6 ± 5,0 | 19,6 ± 2,3 | 5,88 ± 1,72 | 81 ± 13 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4642 ± 0,0407 | 0,2 ± 0,5 | 16,1 ± 6,3 | 5,75 ± 1,79 | 83 ± 14 |
| Giữ nguyên pheromone (γ = 0) | 0,4706 ± 0,0413 | 0,1 ± 0,3 | 4,8 ± 2,8 | 5,64 ± 1,87 | 83 ± 14 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4601 | 0,4670 | 27/0/3 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 5,5667 | 0,1917 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 19,5500 | 11,6083 | 27/2/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,8750 | 5,6833 | 17/10/3 | 0,003 | 0,025 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4642 | 0,4670 | 21/0/9 | 0,005 | 0,035 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,2250 | 0,1917 | 6/20/4 | 0,499 | 0,738 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 16,0583 | 11,6083 | 20/4/6 | 0,003 | 0,025 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 5,7500 | 5,6833 | 10/16/4 | 0,231 | 0,692 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Hypervolume | 0,4706 | 0,4670 | 4/0/26 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 95% | 0,1333 | 0,1917 | 1/23/6 | 0,058 | 0,231 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 99% | 4,8333 | 11,6083 | 3/2/25 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Số điểm bỏ lại ít nhất | 5,6417 | 5,6833 | 6/14/10 | 0,369 | 0,738 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4601 | 0,4642 | 24/0/6 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 5,5667 | 0,2250 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 19,5500 | 16,0583 | 14/9/7 | 0,009 | 0,055 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,8750 | 5,7500 | 13/13/4 | 0,013 | 0,063 |

## budget-040

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 40 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4716 ± 0,0412 | 0,5 ± 1,4 | 18,2 ± 12,8 | 5,53 ± 1,82 | 171 ± 46 |
| MMAS chuẩn | 0,4673 ± 0,0398 | 7,0 ± 4,8 | 37,0 ± 4,0 | 5,70 ± 1,82 | 171 ± 52 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4710 ± 0,0404 | 0,6 ± 1,6 | 22,4 ± 11,8 | 5,59 ± 1,74 | 169 ± 46 |
| Giữ nguyên pheromone (γ = 0) | 0,4722 ± 0,0423 | 0,2 ± 0,4 | 14,4 ± 13,3 | 5,50 ± 1,84 | 174 ± 42 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4673 | 0,4716 | 25/0/5 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 6,9917 | 0,5000 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 36,9917 | 18,1583 | 27/2/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,7000 | 5,5250 | 17/10/3 | 0,001 | 0,014 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4710 | 0,4716 | 15/0/15 | 0,777 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,6333 | 0,5000 | 4/21/5 | 0,673 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 22,4083 | 18,1583 | 15/2/13 | 0,223 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 5,5917 | 5,5250 | 10/15/5 | 0,171 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Hypervolume | 0,4722 | 0,4716 | 11/0/19 | 0,213 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 95% | 0,1667 | 0,5000 | 0/22/8 | 0,011 | 0,101 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 99% | 14,4500 | 18,1583 | 9/1/20 | 0,043 | 0,302 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Số điểm bỏ lại ít nhất | 5,5000 | 5,5250 | 4/20/6 | 0,490 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4673 | 0,4710 | 29/0/1 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 6,9917 | 0,6333 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 36,9917 | 22,4083 | 27/2/1 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,7000 | 5,5917 | 14/12/4 | 0,027 | 0,214 |

## budget-100

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 100 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4755 ± 0,0416 | 0,6 ± 1,4 | 37,3 ± 29,1 | 5,37 ± 1,89 | 523 ± 128 |
| MMAS chuẩn | 0,4737 ± 0,0413 | 10,4 ± 6,5 | 74,5 ± 15,7 | 5,47 ± 1,81 | 525 ± 184 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4764 ± 0,0412 | 0,4 ± 1,0 | 32,0 ± 23,6 | 5,39 ± 1,82 | 513 ± 191 |
| Giữ nguyên pheromone (γ = 0) | 0,4756 ± 0,0410 | 0,3 ± 0,8 | 30,8 ± 26,9 | 5,33 ± 1,81 | 488 ± 194 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4737 | 0,4755 | 22/0/8 | 0,017 | 0,192 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 10,4250 | 0,5750 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 74,5417 | 37,3250 | 25/0/5 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,4667 | 5,3667 | 10/17/3 | 0,088 | 0,703 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4764 | 0,4755 | 10/0/20 | 0,088 | 0,703 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,4250 | 0,5750 | 3/19/8 | 0,247 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 32,0167 | 37,3250 | 13/3/14 | 0,374 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 5,3917 | 5,3667 | 7/18/5 | 0,655 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Hypervolume | 0,4756 | 0,4755 | 11/0/19 | 0,700 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 95% | 0,2833 | 0,5750 | 1/22/7 | 0,049 | 0,445 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 99% | 30,8167 | 37,3250 | 10/4/16 | 0,099 | 0,703 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Số điểm bỏ lại ít nhất | 5,3250 | 5,3667 | 4/18/8 | 0,273 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4737 | 0,4764 | 23/0/7 | 0,002 | 0,022 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 10,4250 | 0,4250 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 74,5417 | 32,0167 | 26/0/4 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,4667 | 5,3917 | 9/19/2 | 0,029 | 0,293 |

## budget-200

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 200 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4775 ± 0,0409 | 0,9 ± 2,2 | 51,0 ± 43,3 | 5,34 ± 1,81 | 828 ± 156 |
| MMAS chuẩn | 0,4751 ± 0,0406 | 12,7 ± 8,9 | 123,0 ± 48,3 | 5,43 ± 1,86 | 852 ± 190 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4778 ± 0,0409 | 0,8 ± 2,0 | 57,2 ± 49,8 | 5,29 ± 1,81 | 849 ± 148 |
| Giữ nguyên pheromone (γ = 0) | 0,4774 ± 0,0407 | 1,0 ± 3,9 | 52,9 ± 50,1 | 5,29 ± 1,81 | 814 ± 120 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4751 | 0,4775 | 20/0/10 | 0,005 | 0,051 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 12,7333 | 0,9250 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 123,0500 | 51,0500 | 25/0/5 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,4333 | 5,3417 | 10/16/4 | 0,046 | 0,410 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4778 | 0,4775 | 10/0/20 | 0,119 | 0,834 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,7917 | 0,9250 | 4/21/5 | 0,766 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 57,2333 | 51,0500 | 18/2/10 | 0,495 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 5,2917 | 5,3417 | 5/20/5 | 0,427 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Hypervolume | 0,4774 | 0,4775 | 18/0/12 | 0,777 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 95% | 1,0250 | 0,9250 | 3/22/5 | 0,623 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 99% | 52,9167 | 51,0500 | 11/2/17 | 0,577 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Số điểm bỏ lại ít nhất | 5,2917 | 5,3417 | 1/24/5 | 0,084 | 0,669 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4751 | 0,4778 | 24/0/6 | < 0,001 | 0,004 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 12,7333 | 0,7917 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 123,0500 | 57,2333 | 24/0/6 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,4333 | 5,2917 | 12/13/5 | 0,030 | 0,298 |

## intensity-high

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ high, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4511 ± 0,0508 | 0,7 ± 2,0 | 24,3 ± 16,7 | 6,85 ± 2,72 | 254 ± 27 |
| MMAS chuẩn | 0,4492 ± 0,0503 | 7,1 ± 4,8 | 46,3 ± 10,0 | 6,97 ± 2,61 | 246 ± 27 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4519 ± 0,0516 | 0,4 ± 0,8 | 25,6 ± 17,1 | 6,90 ± 2,64 | 243 ± 29 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4492 | 0,4511 | 23/0/7 | 0,007 | 0,043 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 7,0750 | 0,7333 | 28/0/2 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 46,2833 | 24,2833 | 25/0/5 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,9667 | 6,8500 | 13/15/2 | 0,005 | 0,033 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4519 | 0,4511 | 13/0/17 | 0,237 | 0,716 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,3917 | 0,7333 | 3/21/6 | 0,312 | 0,716 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 25,6083 | 24,2833 | 14/0/16 | 1,000 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 6,9000 | 6,8500 | 7/18/5 | 0,179 | 0,716 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4492 | 0,4519 | 25/0/5 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 7,0750 | 0,3917 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 46,2833 | 25,6083 | 28/0/2 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,9667 | 6,9000 | 10/16/4 | 0,073 | 0,363 |

## intensity-low

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ low, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4673 ± 0,0363 | 0,0 ± 0,1 | 16,7 ± 15,1 | 5,40 ± 1,78 | 268 ± 24 |
| MMAS chuẩn | 0,4639 ± 0,0347 | 11,1 ± 7,9 | 52,4 ± 6,4 | 5,57 ± 1,83 | 268 ± 17 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4670 ± 0,0357 | 0,1 ± 0,6 | 21,1 ± 16,2 | 5,48 ± 1,77 | 263 ± 27 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4639 | 0,4673 | 23/0/7 | < 0,001 | 0,003 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 11,0917 | 0,0333 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 52,4083 | 16,6750 | 29/0/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,5667 | 5,4000 | 10/19/1 | 0,006 | 0,036 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4670 | 0,4673 | 16/0/14 | 0,871 | 0,871 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,1500 | 0,0333 | 2/28/0 | 0,180 | 0,603 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 21,1083 | 16,6750 | 16/4/10 | 0,209 | 0,603 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 5,4833 | 5,4000 | 6/21/3 | 0,151 | 0,603 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4639 | 0,4670 | 21/0/9 | < 0,001 | 0,006 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 11,0917 | 0,1500 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 52,4083 | 21,1083 | 28/0/2 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,5667 | 5,4833 | 7/22/1 | 0,031 | 0,155 |

## main

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4737 ± 0,0406 | 0,6 ± 1,1 | 30,8 ± 21,1 | 5,42 ± 1,81 | 232 ± 49 |
| MMAS chuẩn | 0,4712 ± 0,0402 | 11,9 ± 6,6 | 53,4 ± 8,4 | 5,59 ± 1,79 | 238 ± 46 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4745 ± 0,0408 | 0,5 ± 1,3 | 33,5 ± 19,5 | 5,44 ± 1,81 | 238 ± 45 |
| Giữ nguyên pheromone (γ = 0) | 0,4740 ± 0,0405 | 0,2 ± 0,7 | 29,7 ± 19,5 | 5,36 ± 1,89 | 240 ± 48 |
| η-strategy | 0,4747 ± 0,0416 | 0,6 ± 1,7 | 31,7 ± 20,3 | 5,44 ± 1,84 | 235 ± 49 |
| Reset nhị phân | 0,4739 ± 0,0406 | 1,1 ± 2,5 | 34,4 ± 17,8 | 5,45 ± 1,82 | 231 ± 51 |
| NSGA-II | 0,4675 ± 0,0424 | 12,6 ± 14,3 | 50,1 ± 15,9 | 7,08 ± 1,74 | 213 ± 56 |
| Dijkstra chi phí gộp | 0,4458 ± 0,0406 | – | – | 7,22 ± 1,83 | 4 ± 1 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4712 | 0,4737 | 20/0/10 | 0,013 | 0,218 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 11,9333 | 0,5667 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 53,4083 | 30,8250 | 24/0/6 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,5917 | 5,4250 | 16/12/2 | 0,001 | 0,023 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4745 | 0,4737 | 11/0/19 | 0,360 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,4500 | 0,5667 | 3/21/6 | 0,440 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 33,4833 | 30,8250 | 19/0/11 | 0,191 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 5,4417 | 5,4250 | 5/22/3 | 0,608 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Hypervolume | 0,4740 | 0,4737 | 16/0/14 | 0,952 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 95% | 0,2417 | 0,5667 | 1/20/9 | 0,059 | 0,947 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 99% | 29,7333 | 30,8250 | 13/3/14 | 0,755 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Số điểm bỏ lại ít nhất | 5,3583 | 5,4250 | 3/20/7 | 0,101 | 1,000 |
| Khởi động ấm (đề xuất) so với η-strategy | Hypervolume | 0,4747 | 0,4737 | 16/0/14 | 0,404 | 1,000 |
| Khởi động ấm (đề xuất) so với η-strategy | Vòng lặp đạt 95% | 0,6417 | 0,5667 | 3/21/6 | 0,953 | 1,000 |
| Khởi động ấm (đề xuất) so với η-strategy | Vòng lặp đạt 99% | 31,7083 | 30,8250 | 16/3/11 | 0,810 | 1,000 |
| Khởi động ấm (đề xuất) so với η-strategy | Số điểm bỏ lại ít nhất | 5,4417 | 5,4250 | 5/23/2 | 0,732 | 1,000 |
| Khởi động ấm (đề xuất) so với Reset nhị phân | Hypervolume | 0,4739 | 0,4737 | 15/0/15 | 0,761 | 1,000 |
| Khởi động ấm (đề xuất) so với Reset nhị phân | Vòng lặp đạt 95% | 1,0750 | 0,5667 | 6/20/4 | 0,357 | 1,000 |
| Khởi động ấm (đề xuất) so với Reset nhị phân | Vòng lặp đạt 99% | 34,4167 | 30,8250 | 16/3/11 | 0,259 | 1,000 |
| Khởi động ấm (đề xuất) so với Reset nhị phân | Số điểm bỏ lại ít nhất | 5,4500 | 5,4250 | 5/22/3 | 0,558 | 1,000 |
| Khởi động ấm (đề xuất) so với NSGA-II | Hypervolume | 0,4675 | 0,4737 | 25/0/5 | < 0,001 | 0,010 |
| Khởi động ấm (đề xuất) so với NSGA-II | Vòng lặp đạt 95% | 12,5917 | 0,5667 | 25/5/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với NSGA-II | Vòng lặp đạt 99% | 50,1083 | 30,8250 | 24/1/5 | 0,001 | 0,025 |
| Khởi động ấm (đề xuất) so với NSGA-II | Số điểm bỏ lại ít nhất | 7,0833 | 5,4250 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với Dijkstra chi phí gộp | Hypervolume | 0,4458 | 0,4737 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với Dijkstra chi phí gộp | Số điểm bỏ lại ít nhất | 7,2250 | 5,4250 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4712 | 0,4745 | 24/0/6 | < 0,001 | 0,017 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 11,9333 | 0,4500 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 53,4083 | 33,4833 | 24/2/4 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,5917 | 5,4417 | 15/14/1 | 0,003 | 0,055 |

## order

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4737 ± 0,0406 | 0,4 ± 0,7 | 19,0 ± 17,9 | 5,42 ± 1,81 | 199 ± 37 |
| Trộn trước, affine sau | 0,4746 ± 0,0414 | 0,3 ± 1,0 | 13,8 ± 13,5 | 5,45 ± 1,84 | 200 ± 36 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với Trộn trước, affine sau | Hypervolume | 0,4746 | 0,4737 | 10/2/18 | 0,080 | 0,301 |
| Khởi động ấm (đề xuất) so với Trộn trước, affine sau | Vòng lặp đạt 95% | 0,3500 | 0,3750 | 3/21/6 | 0,550 | 0,907 |
| Khởi động ấm (đề xuất) so với Trộn trước, affine sau | Vòng lặp đạt 99% | 13,7833 | 18,9750 | 9/7/14 | 0,075 | 0,301 |
| Khởi động ấm (đề xuất) so với Trộn trước, affine sau | Số điểm bỏ lại ít nhất | 5,4500 | 5,4250 | 6/21/3 | 0,454 | 0,907 |

## reopen

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4767 ± 0,0395 | 0,5 ± 1,0 | 24,2 ± 19,0 | 5,33 ± 1,83 | 221 ± 54 |
| MMAS chuẩn | 0,4743 ± 0,0394 | 9,5 ± 6,3 | 49,7 ± 8,7 | 5,49 ± 1,76 | 222 ± 47 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4769 ± 0,0402 | 0,6 ± 1,6 | 28,8 ± 15,4 | 5,42 ± 1,76 | 219 ± 45 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4743 | 0,4767 | 20/0/10 | 0,026 | 0,184 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 9,5417 | 0,4833 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 49,6750 | 24,1667 | 25/0/5 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,4917 | 5,3333 | 15/12/3 | 0,028 | 0,184 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4769 | 0,4767 | 16/0/14 | 0,919 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,5583 | 0,4833 | 5/21/4 | 0,812 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 28,8417 | 24,1667 | 18/2/10 | 0,108 | 0,434 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 5,4167 | 5,3333 | 11/15/4 | 0,141 | 0,434 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4743 | 0,4769 | 25/0/5 | < 0,001 | 0,002 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 9,5417 | 0,5583 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 49,6750 | 28,8417 | 28/0/2 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,4917 | 5,4167 | 8/20/2 | 0,038 | 0,192 |

## risk-max

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4854 ± 0,0434 | 4,0 ± 6,1 | 25,1 ± 15,9 | 5,44 ± 1,87 | 247 ± 43 |
| MMAS chuẩn | 0,4817 ± 0,0415 | 12,0 ± 8,1 | 52,7 ± 7,7 | 5,55 ± 1,75 | 248 ± 41 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4855 ± 0,0419 | 1,7 ± 3,0 | 31,2 ± 18,5 | 5,52 ± 1,78 | 251 ± 32 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4817 | 0,4854 | 20/0/10 | 0,011 | 0,079 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 12,0333 | 4,0167 | 27/0/3 | < 0,001 | 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 52,6750 | 25,0917 | 25/0/5 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,5500 | 5,4417 | 12/12/6 | 0,095 | 0,380 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4855 | 0,4854 | 17/0/13 | 0,777 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 1,7333 | 4,0167 | 4/11/15 | 0,022 | 0,130 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 31,1917 | 25,0917 | 21/0/9 | 0,070 | 0,351 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 5,5167 | 5,4417 | 9/16/5 | 0,238 | 0,713 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4817 | 0,4855 | 22/0/8 | 0,003 | 0,028 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 12,0333 | 1,7333 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 52,6750 | 31,1917 | 22/1/7 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,5500 | 5,5167 | 6/19/5 | 0,609 | 1,000 |

## risk-neglog

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4734 ± 0,0407 | 0,6 ± 1,5 | 26,9 ± 22,1 | 5,52 ± 1,84 | 274 ± 20 |
| MMAS chuẩn | 0,4727 ± 0,0411 | 8,9 ± 5,6 | 48,4 ± 9,2 | 5,60 ± 1,82 | 267 ± 24 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4745 ± 0,0409 | 0,4 ± 1,2 | 26,3 ± 14,8 | 5,46 ± 1,80 | 271 ± 17 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4727 | 0,4734 | 16/0/14 | 0,516 | 1,000 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 8,8583 | 0,5917 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 48,4417 | 26,8750 | 22/0/8 | < 0,001 | 0,008 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,6000 | 5,5167 | 7/20/3 | 0,075 | 0,452 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4745 | 0,4734 | 12/0/18 | 0,416 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,4000 | 0,5917 | 4/20/6 | 0,259 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 26,2917 | 26,8750 | 17/0/13 | 0,951 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 5,4583 | 5,5167 | 2/21/7 | 0,159 | 0,796 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4727 | 0,4745 | 20/0/10 | 0,040 | 0,283 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 8,8583 | 0,4000 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 48,4417 | 26,2917 | 27/0/3 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,6000 | 5,4583 | 11/19/0 | 0,003 | 0,020 |

## size-large

Đồ thị `danang-large`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4644 ± 0,0821 | 0,9 ± 2,5 | 17,0 ± 14,6 | 7,30 ± 3,73 | 232 ± 52 |
| MMAS chuẩn | 0,4618 ± 0,0816 | 16,4 ± 8,9 | 46,7 ± 16,3 | 7,34 ± 3,75 | 225 ± 41 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4645 ± 0,0824 | 0,6 ± 1,6 | 17,9 ± 14,6 | 7,35 ± 3,75 | 227 ± 41 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4618 | 0,4644 | 21/0/9 | 0,001 | 0,009 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 16,4250 | 0,9500 | 29/0/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 46,6917 | 16,9750 | 28/0/2 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 7,3417 | 7,3000 | 6/17/7 | 0,606 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4645 | 0,4644 | 16/1/13 | 0,854 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,6000 | 0,9500 | 4/20/6 | 0,411 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 17,9000 | 16,9750 | 11/8/11 | 0,858 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 7,3500 | 7,3000 | 7/18/5 | 0,249 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4618 | 0,4645 | 24/0/6 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 16,4250 | 0,6000 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 46,6917 | 17,9000 | 29/0/1 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 7,3417 | 7,3500 | 5/19/6 | 0,813 | 1,000 |

## size-small

Đồ thị `danang-small`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4726 ± 0,0601 | 0,6 ± 1,2 | 21,2 ± 19,6 | 6,44 ± 3,28 | 239 ± 52 |
| MMAS chuẩn | 0,4709 ± 0,0594 | 6,8 ± 8,4 | 41,3 ± 13,7 | 6,53 ± 3,17 | 240 ± 49 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4745 ± 0,0610 | 0,3 ± 0,5 | 16,3 ± 15,3 | 6,46 ± 3,25 | 242 ± 46 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4709 | 0,4726 | 18/0/12 | 0,064 | 0,318 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 6,7667 | 0,6333 | 29/0/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 41,2667 | 21,2333 | 24/0/6 | < 0,001 | 0,002 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,5250 | 6,4417 | 8/20/2 | 0,039 | 0,233 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4745 | 0,4726 | 10/0/20 | 0,028 | 0,194 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,3417 | 0,6333 | 4/17/9 | 0,209 | 0,535 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 16,3167 | 21,2333 | 10/3/17 | 0,178 | 0,535 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 6,4583 | 6,4417 | 3/24/3 | 0,739 | 0,739 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4709 | 0,4745 | 23/0/7 | < 0,001 | 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 6,7667 | 0,3417 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 41,2667 | 16,3167 | 27/0/3 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,5250 | 6,4583 | 9/19/2 | 0,094 | 0,378 |

## Oracle: Dijkstra và D* Lite

Chỉ tính phần cập nhật sau sự cố, cả hai đều chỉ tính lại cặp bẩn.

| Đồ thị | Nút | Cặp bẩn | Nút mở rộng: Dijkstra | D* Lite | Thời gian (ms): Dijkstra | D* Lite |
|---|---|---|---|---|---|---|
| danang-small | 136 | 26,5% | 22905 | 13294 | 79 | 126 |
| danang-medium | 1039 | 44,6% | 344466 | 192048 | 825 | 1117 |
| danang-large | 5802 | 43,0% | 1643950 | 1031610 | 3732 | 4095 |

## K = 1: khoảng cách tới nghiệm tối ưu

| Số điểm | Kịch bản | Khoảng cách HV trung bình (%) | Lớn nhất (%) | Tìm được trên mặt Pareto thật (%) | Chính xác (ms) | MMAS (ms) |
|---|---|---|---|---|---|---|
| 6 | 30 | 1,535 | 11,509 | 71,4 | 1,6 | 55,9 |
| 8 | 30 | 1,604 | 9,023 | 60,8 | 12,2 | 59,5 |
| 10 | 30 | 1,590 | 3,906 | 57,8 | 94,2 | 72,7 |
| 12 | 30 | 1,593 | 6,802 | 53,5 | 492,8 | 75,5 |
| 14 | 30 | 1,675 | 3,205 | 50,0 | 2458,7 | 87,0 |

## Độ nhạy của hệ số hệ chuyên gia (±30%)

| Trường hợp | Phút | Rủi ro | Bỏ lại | Trùng điểm phục vụ | Trùng đội phụ trách |
|---|---|---|---|---|---|
| base | 198,5 | 0,538 | 7,40 | 100,0% | 100,0% |
| seed khác | 194,9 | 0,519 | 7,60 | 88,3% | 69,5% |
| risk-30% | 200,5 | 0,535 | 7,23 | 86,2% | 69,3% |
| risk+30% | 197,3 | 0,567 | 7,57 | 85,9% | 68,9% |
| speed-30% | 183,0 | 0,456 | 8,27 | 83,4% | 64,1% |
| speed+30% | 208,4 | 0,629 | 6,83 | 84,9% | 67,7% |
| threshold-30% | 189,3 | 0,489 | 7,80 | 86,6% | 73,6% |
| threshold+30% | 197,3 | 0,568 | 7,43 | 84,8% | 72,9% |

## Đóng góp 1: ba phương tiện, ba tuyến

Trên 547 cặp (căn cứ, điểm) mà cả ba phương tiện đều tới được: 264 cặp chung một tuyến, 217 cặp có hai tuyến, 66 cặp có ba tuyến khác nhau.
