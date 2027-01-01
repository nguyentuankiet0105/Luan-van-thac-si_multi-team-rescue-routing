# Bảng số liệu thực nghiệm

File này do lệnh `report` sinh tự động từ `runs/`. Không sửa tay.

## beta-1.0

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4807 ± 0,0445 | 0,3 ± 0,8 | 18,3 ± 15,2 | 4,96 ± 2,23 | 158 ± 15 |
| MMAS chuẩn | 0,4767 ± 0,0442 | 13,4 ± 9,1 | 53,1 ± 7,9 | 5,00 ± 2,20 | 158 ± 14 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4803 ± 0,0442 | 0,2 ± 0,7 | 27,3 ± 16,5 | 5,00 ± 2,20 | 158 ± 14 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4767 | 0,4807 | 27/0/3 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 13,3833 | 0,2583 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 53,1000 | 18,2667 | 28/0/2 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,0000 | 4,9583 | 8/15/7 | 0,512 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4803 | 0,4807 | 15/0/15 | 0,641 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,2000 | 0,2583 | 5/21/4 | 0,589 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 27,3000 | 18,2667 | 22/0/8 | 0,024 | 0,146 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 5,0000 | 4,9583 | 5/21/4 | 0,509 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4767 | 0,4803 | 26/0/4 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 13,3833 | 0,2000 | 29/1/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 53,1000 | 27,3000 | 27/1/2 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,0000 | 5,0000 | 6/18/6 | 1,000 | 1,000 |

## beta-2.0

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4826 ± 0,0447 | 0,1 ± 0,3 | 14,3 ± 13,0 | 5,03 ± 2,17 | 157 ± 14 |
| MMAS chuẩn | 0,4797 ± 0,0456 | 3,5 ± 2,2 | 45,0 ± 10,2 | 5,10 ± 2,20 | 155 ± 14 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4833 ± 0,0446 | 0,2 ± 0,5 | 13,2 ± 11,3 | 5,02 ± 2,19 | 158 ± 15 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4797 | 0,4826 | 23/0/7 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 3,4500 | 0,1167 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 45,0000 | 14,3000 | 28/0/2 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,1000 | 5,0333 | 7/19/4 | 0,119 | 0,524 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4833 | 0,4826 | 11/0/19 | 0,105 | 0,524 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,1583 | 0,1167 | 2/26/2 | 0,854 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 13,2500 | 14,3000 | 15/2/13 | 0,900 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 5,0167 | 5,0333 | 3/23/4 | 0,726 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4797 | 0,4833 | 27/0/3 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 3,4500 | 0,1583 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 45,0000 | 13,2500 | 29/0/1 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,1000 | 5,0167 | 7/22/1 | 0,026 | 0,156 |

## beta-3.0

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4831 ± 0,0456 | 0,1 ± 0,1 | 14,7 ± 16,8 | 5,03 ± 2,21 | 169 ± 14 |
| MMAS chuẩn | 0,4809 ± 0,0456 | 1,8 ± 1,0 | 39,0 ± 15,5 | 5,17 ± 2,19 | 168 ± 14 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4846 ± 0,0462 | 0,1 ± 0,2 | 6,6 ± 7,8 | 5,03 ± 2,21 | 170 ± 14 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4809 | 0,4831 | 21/0/9 | 0,005 | 0,030 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 1,8000 | 0,0750 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 39,0083 | 14,6667 | 26/0/4 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,1750 | 5,0333 | 12/16/2 | 0,012 | 0,037 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4846 | 0,4831 | 7/0/23 | 0,005 | 0,030 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,0917 | 0,0750 | 2/27/1 | 0,414 | 0,828 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 6,6417 | 14,6667 | 6/7/17 | 0,008 | 0,033 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 5,0333 | 5,0333 | 3/23/4 | 0,861 | 0,861 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4809 | 0,4846 | 27/0/3 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 1,8000 | 0,0917 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 39,0083 | 6,6417 | 28/0/2 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,1750 | 5,0333 | 11/19/0 | 0,003 | 0,019 |

## beta-5.0

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4813 ± 0,0457 | 0,1 ± 0,1 | 16,3 ± 16,5 | 5,26 ± 2,23 | 166 ± 14 |
| MMAS chuẩn | 0,4802 ± 0,0464 | 1,2 ± 0,6 | 29,6 ± 14,6 | 5,23 ± 2,22 | 165 ± 13 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4826 ± 0,0459 | 0,1 ± 0,1 | 8,4 ± 11,6 | 5,23 ± 2,20 | 167 ± 13 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4802 | 0,4813 | 18/0/12 | 0,064 | 0,318 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 1,2500 | 0,0500 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 29,5917 | 16,2667 | 22/0/8 | 0,006 | 0,045 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,2333 | 5,2583 | 4/20/6 | 0,405 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4826 | 0,4813 | 6/0/24 | < 0,001 | 0,003 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,0667 | 0,0500 | 2/28/0 | 0,157 | 0,629 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 8,4417 | 16,2667 | 10/3/17 | 0,025 | 0,148 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 5,2333 | 5,2583 | 2/23/5 | 0,429 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4802 | 0,4826 | 23/0/7 | < 0,001 | 0,005 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 1,2500 | 0,0667 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 29,5917 | 8,4417 | 25/1/4 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,2333 | 5,2333 | 3/24/3 | 1,000 | 1,000 |

## budget-020-high

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ high, 4 lần biến động, ngân sách 20 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4558 ± 0,0578 | 0,7 ± 1,3 | 12,1 ± 6,2 | 6,26 ± 3,22 | 59 ± 7 |
| MMAS chuẩn | 0,4513 ± 0,0554 | 4,4 ± 3,5 | 18,3 ± 2,7 | 6,34 ± 3,14 | 56 ± 6 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4548 ± 0,0561 | 0,4 ± 0,6 | 13,8 ± 6,7 | 6,31 ± 3,09 | 58 ± 7 |
| Giữ nguyên pheromone (γ = 0) | 0,4586 ± 0,0575 | 0,4 ± 1,1 | 5,8 ± 4,0 | 6,17 ± 3,18 | 59 ± 7 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4513 | 0,4558 | 25/0/5 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 4,4083 | 0,6833 | 29/0/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 18,3250 | 12,0750 | 25/1/4 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,3417 | 6,2583 | 10/16/4 | 0,148 | 0,674 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4548 | 0,4558 | 19/0/11 | 0,135 | 0,674 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,3750 | 0,6833 | 5/15/10 | 0,103 | 0,618 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 13,7917 | 12,0750 | 17/2/11 | 0,284 | 0,745 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 6,3083 | 6,2583 | 9/15/6 | 0,311 | 0,745 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Hypervolume | 0,4586 | 0,4558 | 9/0/21 | < 0,001 | 0,010 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 95% | 0,4250 | 0,6833 | 4/15/11 | 0,042 | 0,336 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 99% | 5,8083 | 12,0750 | 5/1/24 | < 0,001 | 0,002 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Số điểm bỏ lại ít nhất | 6,1667 | 6,2583 | 5/13/12 | 0,075 | 0,526 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4513 | 0,4548 | 25/0/5 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 4,4083 | 0,3750 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 18,3250 | 13,7917 | 20/3/7 | 0,001 | 0,013 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,3417 | 6,3083 | 8/18/4 | 0,248 | 0,745 |

## budget-020-large

Đồ thị `danang-large`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 20 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4922 ± 0,0732 | 0,7 ± 2,0 | 10,2 ± 6,8 | 5,38 ± 3,46 | 59 ± 8 |
| MMAS chuẩn | 0,4813 ± 0,0736 | 9,4 ± 5,2 | 19,6 ± 2,5 | 5,66 ± 3,46 | 57 ± 7 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4877 ± 0,0735 | 1,7 ± 4,0 | 16,4 ± 6,6 | 5,61 ± 3,45 | 58 ± 7 |
| Giữ nguyên pheromone (γ = 0) | 0,4953 ± 0,0730 | 0,1 ± 0,2 | 6,2 ± 4,7 | 5,29 ± 3,46 | 59 ± 8 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4813 | 0,4922 | 28/0/2 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 9,3583 | 0,7250 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 19,6500 | 10,2500 | 25/4/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,6583 | 5,3833 | 21/9/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4877 | 0,4922 | 24/0/6 | < 0,001 | 0,002 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 1,7417 | 0,7250 | 9/18/3 | 0,041 | 0,123 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 16,3500 | 10,2500 | 22/4/4 | < 0,001 | 0,003 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 5,6083 | 5,3833 | 16/13/1 | < 0,001 | 0,005 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Hypervolume | 0,4953 | 0,4922 | 8/1/21 | 0,005 | 0,032 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 95% | 0,1417 | 0,7250 | 0/21/9 | 0,007 | 0,036 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 99% | 6,1917 | 10,2500 | 8/4/18 | 0,009 | 0,037 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Số điểm bỏ lại ít nhất | 5,2917 | 5,3833 | 2/19/9 | 0,056 | 0,123 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4813 | 0,4877 | 26/0/4 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 9,3583 | 1,7417 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 19,6500 | 16,3500 | 14/11/5 | 0,005 | 0,032 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,6583 | 5,6083 | 9/16/5 | 0,175 | 0,175 |

## budget-020

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 20 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4762 ± 0,0436 | 0,2 ± 0,4 | 10,2 ± 6,5 | 5,17 ± 2,18 | 72 ± 20 |
| MMAS chuẩn | 0,4688 ± 0,0433 | 4,4 ± 3,0 | 19,2 ± 2,4 | 5,25 ± 2,17 | 67 ± 16 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4737 ± 0,0438 | 0,3 ± 0,7 | 15,2 ± 5,4 | 5,27 ± 2,20 | 70 ± 15 |
| Giữ nguyên pheromone (γ = 0) | 0,4784 ± 0,0442 | 0,1 ± 0,2 | 5,6 ± 4,3 | 5,14 ± 2,19 | 72 ± 17 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4688 | 0,4762 | 29/0/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 4,3917 | 0,1750 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 19,1833 | 10,2083 | 26/1/3 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,2500 | 5,1750 | 9/18/3 | 0,090 | 0,358 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4737 | 0,4762 | 22/0/8 | 0,003 | 0,035 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,3000 | 0,1750 | 7/21/2 | 0,058 | 0,289 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 15,2250 | 10,2083 | 21/3/6 | 0,004 | 0,035 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 5,2667 | 5,1750 | 10/17/3 | 0,033 | 0,195 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Hypervolume | 0,4784 | 0,4762 | 9/0/21 | 0,008 | 0,053 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 95% | 0,1000 | 0,1750 | 1/26/3 | 0,257 | 0,745 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 99% | 5,6000 | 10,2083 | 9/1/20 | 0,004 | 0,035 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Số điểm bỏ lại ít nhất | 5,1417 | 5,1750 | 4/18/8 | 0,248 | 0,745 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4688 | 0,4737 | 27/0/3 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 4,3917 | 0,3000 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 19,1833 | 15,2250 | 22/4/4 | < 0,001 | 0,009 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,2500 | 5,2667 | 6/17/7 | 0,793 | 0,793 |

## budget-040

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 40 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4804 ± 0,0442 | 0,2 ± 0,5 | 14,8 ± 11,9 | 5,03 ± 2,25 | 208 ± 66 |
| MMAS chuẩn | 0,4761 ± 0,0442 | 6,0 ± 3,6 | 36,3 ± 5,3 | 5,12 ± 2,19 | 210 ± 61 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4805 ± 0,0440 | 0,2 ± 0,5 | 18,1 ± 12,2 | 5,07 ± 2,18 | 199 ± 47 |
| Giữ nguyên pheromone (γ = 0) | 0,4807 ± 0,0439 | 0,1 ± 0,3 | 12,7 ± 10,6 | 5,03 ± 2,22 | 214 ± 70 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4761 | 0,4804 | 24/0/6 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 5,9583 | 0,1750 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 36,2750 | 14,8500 | 28/1/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,1250 | 5,0250 | 12/13/5 | 0,071 | 0,714 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4805 | 0,4804 | 14/0/16 | 0,777 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,2000 | 0,1750 | 3/25/2 | 0,588 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 18,1167 | 14,8500 | 18/2/10 | 0,190 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 5,0667 | 5,0250 | 10/15/5 | 0,498 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Hypervolume | 0,4807 | 0,4804 | 14/0/16 | 0,556 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 95% | 0,1167 | 0,1750 | 1/27/2 | 0,593 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 99% | 12,6583 | 14,8500 | 12/1/17 | 0,627 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Số điểm bỏ lại ít nhất | 5,0333 | 5,0250 | 7/17/6 | 0,971 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4761 | 0,4805 | 28/0/2 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 5,9583 | 0,2000 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 36,2750 | 18,1167 | 26/1/3 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,1250 | 5,0667 | 6/21/3 | 0,142 | 1,000 |

## budget-100

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 100 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4834 ± 0,0444 | 0,6 ± 1,8 | 28,8 ± 20,5 | 4,92 ± 2,21 | 330 ± 66 |
| MMAS chuẩn | 0,4805 ± 0,0448 | 8,1 ± 6,0 | 73,5 ± 19,3 | 4,99 ± 2,22 | 308 ± 54 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4835 ± 0,0442 | 0,1 ± 0,2 | 28,3 ± 20,1 | 4,91 ± 2,24 | 319 ± 49 |
| Giữ nguyên pheromone (γ = 0) | 0,4833 ± 0,0443 | 0,1 ± 0,3 | 23,1 ± 23,1 | 4,92 ± 2,19 | 330 ± 57 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4805 | 0,4834 | 21/0/9 | < 0,001 | 0,009 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 8,1000 | 0,5917 | 29/0/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 73,5417 | 28,8417 | 29/0/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 4,9917 | 4,9167 | 11/15/4 | 0,143 | 0,855 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4835 | 0,4834 | 12/0/18 | 0,598 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,1417 | 0,5917 | 1/22/7 | 0,057 | 0,457 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 28,3083 | 28,8417 | 11/2/17 | 0,608 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 4,9083 | 4,9167 | 3/23/4 | 0,931 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Hypervolume | 0,4833 | 0,4834 | 14/0/16 | 0,984 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 95% | 0,1500 | 0,5917 | 0/23/7 | 0,016 | 0,160 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 99% | 23,0750 | 28,8417 | 9/2/19 | 0,065 | 0,457 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Số điểm bỏ lại ít nhất | 4,9167 | 4,9167 | 4/21/5 | 1,000 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4805 | 0,4835 | 24/0/6 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 8,1000 | 0,1417 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 73,5417 | 28,3083 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 4,9917 | 4,9083 | 10/17/3 | 0,032 | 0,291 |

## budget-200

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 200 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4848 ± 0,0445 | 0,3 ± 0,7 | 65,6 ± 59,7 | 4,83 ± 2,25 | 656 ± 188 |
| MMAS chuẩn | 0,4827 ± 0,0455 | 10,1 ± 6,3 | 138,5 ± 46,3 | 4,93 ± 2,19 | 624 ± 145 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4855 ± 0,0448 | 0,5 ± 1,4 | 50,4 ± 54,4 | 4,87 ± 2,26 | 585 ± 65 |
| Giữ nguyên pheromone (γ = 0) | 0,4852 ± 0,0452 | 0,1 ± 0,3 | 57,1 ± 54,8 | 4,83 ± 2,25 | 620 ± 115 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4827 | 0,4848 | 21/0/9 | 0,007 | 0,073 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 10,1000 | 0,3167 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 138,5420 | 65,6000 | 23/1/6 | < 0,001 | 0,004 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 4,9333 | 4,8250 | 11/17/2 | 0,011 | 0,110 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4855 | 0,4848 | 13/0/17 | 0,416 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,4667 | 0,3167 | 3/25/2 | 0,498 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 50,4333 | 65,6000 | 12/2/16 | 0,284 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 4,8667 | 4,8250 | 5/23/2 | 0,160 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Hypervolume | 0,4852 | 0,4848 | 14/0/16 | 0,452 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 95% | 0,1250 | 0,3167 | 3/23/4 | 0,175 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 99% | 57,1500 | 65,6000 | 11/3/16 | 0,280 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Số điểm bỏ lại ít nhất | 4,8250 | 4,8250 | 3/23/4 | 0,730 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4827 | 0,4855 | 23/0/7 | 0,001 | 0,017 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 10,1000 | 0,4667 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 138,5420 | 50,4333 | 27/0/3 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 4,9333 | 4,8667 | 8/18/4 | 0,118 | 1,000 |

## intensity-high

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ high, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4607 ± 0,0568 | 0,9 ± 1,8 | 24,6 ± 14,0 | 6,09 ± 3,17 | 171 ± 21 |
| MMAS chuẩn | 0,4592 ± 0,0564 | 6,5 ± 5,0 | 43,3 ± 11,8 | 6,17 ± 3,15 | 168 ± 21 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4622 ± 0,0574 | 0,5 ± 1,0 | 19,8 ± 11,0 | 6,06 ± 3,20 | 171 ± 22 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4592 | 0,4607 | 23/0/7 | 0,003 | 0,019 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 6,4917 | 0,8833 | 29/0/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 43,2750 | 24,6000 | 27/0/3 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,1667 | 6,0917 | 11/16/3 | 0,067 | 0,269 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4622 | 0,4607 | 7/0/23 | 0,001 | 0,009 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,4583 | 0,8833 | 6/16/8 | 0,070 | 0,269 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 19,7583 | 24,6000 | 12/1/17 | 0,094 | 0,269 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 6,0583 | 6,0917 | 5/17/8 | 0,396 | 0,396 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4592 | 0,4622 | 28/0/2 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 6,4917 | 0,4583 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 43,2750 | 19,7583 | 28/0/2 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,1667 | 6,0583 | 10/19/1 | 0,008 | 0,041 |

## intensity-low

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ low, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4786 ± 0,0347 | 0,1 ± 0,1 | 14,9 ± 15,5 | 5,12 ± 1,58 | 173 ± 11 |
| MMAS chuẩn | 0,4754 ± 0,0339 | 8,9 ± 8,0 | 47,8 ± 8,0 | 5,19 ± 1,59 | 171 ± 11 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4782 ± 0,0344 | 0,1 ± 0,2 | 17,4 ± 15,2 | 5,12 ± 1,59 | 173 ± 12 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4754 | 0,4786 | 23/0/7 | < 0,001 | 0,007 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 8,9417 | 0,0583 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 47,8333 | 14,8667 | 25/0/5 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,1917 | 5,1167 | 9/17/4 | 0,164 | 0,818 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4782 | 0,4786 | 17/1/12 | 0,284 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,0750 | 0,0583 | 2/27/1 | 0,414 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 17,3917 | 14,8667 | 13/7/10 | 0,274 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 5,1250 | 5,1167 | 4/22/4 | 0,887 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4754 | 0,4782 | 24/0/6 | < 0,001 | 0,003 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 8,9417 | 0,0750 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 47,8333 | 17,3917 | 28/0/2 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,1917 | 5,1250 | 9/19/2 | 0,085 | 0,511 |

## main

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4817 ± 0,0445 | 0,4 ± 1,4 | 30,8 ± 17,8 | 5,00 ± 2,22 | 377 ± 153 |
| MMAS chuẩn | 0,4787 ± 0,0453 | 10,0 ± 8,1 | 54,4 ± 7,4 | 5,08 ± 2,21 | 366 ± 148 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4827 ± 0,0442 | 0,4 ± 1,1 | 29,9 ± 19,3 | 4,96 ± 2,20 | 354 ± 152 |
| Giữ nguyên pheromone (γ = 0) | 0,4819 ± 0,0442 | 0,3 ± 1,3 | 27,4 ± 16,5 | 5,02 ± 2,14 | 330 ± 130 |
| η-strategy | 0,4826 ± 0,0444 | 0,3 ± 0,6 | 29,5 ± 18,3 | 4,98 ± 2,20 | 347 ± 134 |
| Reset nhị phân | 0,4820 ± 0,0448 | 0,5 ± 1,1 | 30,6 ± 15,9 | 4,98 ± 2,18 | 332 ± 139 |
| NSGA-II | 0,4744 ± 0,0474 | 15,3 ± 19,9 | 47,5 ± 17,7 | 7,12 ± 2,13 | 324 ± 151 |
| Dijkstra chi phí gộp | 0,4566 ± 0,0441 | – | – | 6,45 ± 2,07 | 7 ± 4 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4787 | 0,4817 | 22/0/8 | 0,001 | 0,022 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 10,0417 | 0,4417 | 29/0/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 54,3667 | 30,7917 | 27/1/2 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,0750 | 5,0000 | 8/15/7 | 0,311 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4827 | 0,4817 | 10/0/20 | 0,055 | 0,934 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,4083 | 0,4417 | 2/24/4 | 0,752 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 29,8583 | 30,7917 | 11/3/16 | 0,605 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 4,9583 | 5,0000 | 6/19/5 | 0,496 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Hypervolume | 0,4819 | 0,4817 | 15/0/15 | 0,808 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 95% | 0,3417 | 0,4417 | 2/24/4 | 0,400 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 99% | 27,4333 | 30,7917 | 8/4/18 | 0,242 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Số điểm bỏ lại ít nhất | 5,0167 | 5,0000 | 6/20/4 | 0,641 | 1,000 |
| Khởi động ấm (đề xuất) so với η-strategy | Hypervolume | 0,4826 | 0,4817 | 9/0/21 | 0,058 | 0,934 |
| Khởi động ấm (đề xuất) so với η-strategy | Vòng lặp đạt 95% | 0,2917 | 0,4417 | 3/23/4 | 0,865 | 1,000 |
| Khởi động ấm (đề xuất) so với η-strategy | Vòng lặp đạt 99% | 29,4667 | 30,7917 | 13/1/16 | 0,905 | 1,000 |
| Khởi động ấm (đề xuất) so với η-strategy | Số điểm bỏ lại ít nhất | 4,9833 | 5,0000 | 7/17/6 | 0,886 | 1,000 |
| Khởi động ấm (đề xuất) so với Reset nhị phân | Hypervolume | 0,4820 | 0,4817 | 15/0/15 | 0,903 | 1,000 |
| Khởi động ấm (đề xuất) so với Reset nhị phân | Vòng lặp đạt 95% | 0,4667 | 0,4417 | 3/25/2 | 0,686 | 1,000 |
| Khởi động ấm (đề xuất) so với Reset nhị phân | Vòng lặp đạt 99% | 30,5917 | 30,7917 | 16/3/11 | 0,746 | 1,000 |
| Khởi động ấm (đề xuất) so với Reset nhị phân | Số điểm bỏ lại ít nhất | 4,9833 | 5,0000 | 6/18/6 | 0,935 | 1,000 |
| Khởi động ấm (đề xuất) so với NSGA-II | Hypervolume | 0,4744 | 0,4817 | 22/0/8 | 0,003 | 0,060 |
| Khởi động ấm (đề xuất) so với NSGA-II | Vòng lặp đạt 95% | 15,2667 | 0,4417 | 21/7/2 | < 0,001 | 0,001 |
| Khởi động ấm (đề xuất) so với NSGA-II | Vòng lặp đạt 99% | 47,5167 | 30,7917 | 21/0/9 | 0,008 | 0,161 |
| Khởi động ấm (đề xuất) so với NSGA-II | Số điểm bỏ lại ít nhất | 7,1250 | 5,0000 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với Dijkstra chi phí gộp | Hypervolume | 0,4566 | 0,4817 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với Dijkstra chi phí gộp | Số điểm bỏ lại ít nhất | 6,4500 | 5,0000 | 29/1/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4787 | 0,4827 | 26/0/4 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 10,0417 | 0,4083 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 54,3667 | 29,8583 | 27/0/3 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,0750 | 4,9583 | 9/17/4 | 0,035 | 0,638 |

## order

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4817 ± 0,0445 | 0,1 ± 0,3 | 10,2 ± 10,3 | 5,00 ± 2,22 | 171 ± 13 |
| Trộn trước, affine sau | 0,4821 ± 0,0445 | 0,1 ± 0,2 | 7,9 ± 7,2 | 5,01 ± 2,19 | 171 ± 13 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với Trộn trước, affine sau | Hypervolume | 0,4821 | 0,4817 | 11/2/17 | 0,133 | 0,487 |
| Khởi động ấm (đề xuất) so với Trộn trước, affine sau | Vòng lặp đạt 95% | 0,0833 | 0,1250 | 2/26/2 | 0,705 | 1,000 |
| Khởi động ấm (đề xuất) so với Trộn trước, affine sau | Vòng lặp đạt 99% | 7,8583 | 10,2167 | 8/5/17 | 0,122 | 0,487 |
| Khởi động ấm (đề xuất) so với Trộn trước, affine sau | Số điểm bỏ lại ít nhất | 5,0083 | 5,0000 | 7/18/5 | 0,936 | 1,000 |

## reopen

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4835 ± 0,0424 | 0,5 ± 1,2 | 21,1 ± 14,8 | 5,00 ± 2,07 | 175 ± 14 |
| MMAS chuẩn | 0,4807 ± 0,0427 | 8,3 ± 7,5 | 49,7 ± 7,4 | 5,06 ± 2,07 | 173 ± 13 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4843 ± 0,0424 | 0,5 ± 1,3 | 21,6 ± 16,4 | 5,00 ± 2,06 | 176 ± 14 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4807 | 0,4835 | 22/0/8 | 0,005 | 0,033 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 8,3167 | 0,4833 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 49,6833 | 21,0667 | 29/0/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,0583 | 5,0000 | 8/17/5 | 0,185 | 0,832 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4843 | 0,4835 | 9/0/21 | 0,023 | 0,140 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,4500 | 0,4833 | 4/21/5 | 0,858 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 21,6167 | 21,0667 | 12/1/17 | 0,779 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 5,0000 | 5,0000 | 5/22/3 | 0,763 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4807 | 0,4843 | 25/0/5 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 8,3167 | 0,4500 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 49,6833 | 21,6167 | 27/0/3 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,0583 | 5,0000 | 9/17/4 | 0,166 | 0,832 |

## risk-max

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4898 ± 0,0493 | 5,0 ± 10,2 | 26,5 ± 17,3 | 5,00 ± 2,23 | 169 ± 14 |
| MMAS chuẩn | 0,4877 ± 0,0463 | 12,6 ± 11,8 | 49,1 ± 9,9 | 5,06 ± 2,18 | 168 ± 14 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4912 ± 0,0473 | 2,7 ± 6,4 | 31,1 ± 16,4 | 5,09 ± 2,19 | 169 ± 14 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4877 | 0,4898 | 24/0/6 | 0,009 | 0,065 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 12,5583 | 4,9750 | 26/0/4 | 0,002 | 0,014 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 49,0667 | 26,5333 | 25/0/5 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,0583 | 5,0000 | 7/21/2 | 0,185 | 0,923 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4912 | 0,4898 | 16/0/14 | 0,871 | 0,970 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 2,6750 | 4,9750 | 11/5/14 | 0,200 | 0,923 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 31,1167 | 26,5333 | 16/0/14 | 0,323 | 0,970 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 5,0917 | 5,0000 | 8/18/4 | 0,110 | 0,662 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4877 | 0,4912 | 26/0/4 | < 0,001 | 0,005 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 12,5583 | 2,6750 | 26/0/4 | < 0,001 | 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 49,0667 | 31,1167 | 26/0/4 | < 0,001 | 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,0583 | 5,0917 | 4/20/6 | 0,405 | 0,970 |

## risk-neglog

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4826 ± 0,0450 | 0,6 ± 1,8 | 20,1 ± 17,7 | 4,99 ± 2,22 | 172 ± 14 |
| MMAS chuẩn | 0,4794 ± 0,0447 | 7,2 ± 5,6 | 50,1 ± 10,9 | 5,07 ± 2,18 | 170 ± 13 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4845 ± 0,0450 | 0,2 ± 0,5 | 16,4 ± 10,9 | 4,96 ± 2,23 | 172 ± 13 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4794 | 0,4826 | 24/0/6 | < 0,001 | 0,003 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 7,2417 | 0,5500 | 28/1/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 50,1500 | 20,1167 | 27/0/3 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,0667 | 4,9917 | 11/16/3 | 0,073 | 0,290 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4845 | 0,4826 | 9/0/21 | 0,002 | 0,010 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,1917 | 0,5500 | 3/21/6 | 0,341 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 16,4333 | 20,1167 | 16/1/13 | 0,746 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 4,9583 | 4,9917 | 6/18/6 | 0,614 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4794 | 0,4845 | 27/0/3 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 7,2417 | 0,1917 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 50,1500 | 16,4333 | 28/0/2 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,0667 | 4,9583 | 10/19/1 | 0,008 | 0,038 |

## size-large

Đồ thị `danang-large`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4993 ± 0,0747 | 0,3 ± 0,7 | 17,4 ± 15,8 | 5,22 ± 3,54 | 172 ± 22 |
| MMAS chuẩn | 0,4954 ± 0,0734 | 14,3 ± 9,0 | 47,5 ± 14,1 | 5,31 ± 3,48 | 171 ± 21 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4997 ± 0,0748 | 0,5 ± 1,4 | 20,5 ± 17,4 | 5,22 ± 3,51 | 173 ± 22 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4954 | 0,4993 | 24/0/6 | < 0,001 | 0,003 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 14,2750 | 0,3333 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 47,4667 | 17,4000 | 28/0/2 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,3083 | 5,2250 | 10/16/4 | 0,148 | 0,740 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4997 | 0,4993 | 13/0/17 | 0,393 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,4917 | 0,3333 | 5/20/5 | 0,607 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 20,5417 | 17,4000 | 15/7/8 | 0,362 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 5,2250 | 5,2250 | 5/20/5 | 1,000 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4954 | 0,4997 | 24/0/6 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 14,2750 | 0,4917 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 47,4667 | 20,5417 | 26/1/3 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 5,3083 | 5,2250 | 10/16/4 | 0,058 | 0,348 |

## size-small

Đồ thị `danang-small`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,4729 ± 0,0787 | 0,2 ± 0,2 | 12,6 ± 13,8 | 6,67 ± 4,31 | 163 ± 27 |
| MMAS chuẩn | 0,4695 ± 0,0775 | 4,0 ± 4,2 | 40,8 ± 16,6 | 6,71 ± 4,29 | 160 ± 26 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,4732 ± 0,0784 | 0,3 ± 0,4 | 13,2 ± 12,3 | 6,71 ± 4,30 | 162 ± 27 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,4695 | 0,4729 | 24/0/6 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 4,0167 | 0,1667 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 40,7750 | 12,6000 | 27/0/3 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,7083 | 6,6750 | 6/20/4 | 0,305 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,4732 | 0,4729 | 14/1/15 | 0,456 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,3083 | 0,1667 | 9/19/2 | 0,022 | 0,133 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 13,2083 | 12,6000 | 13/3/14 | 0,885 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 6,7083 | 6,6750 | 6/21/3 | 0,248 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,4695 | 0,4732 | 25/0/5 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 4,0167 | 0,3083 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 40,7750 | 13,2083 | 29/0/1 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 6,7083 | 6,7083 | 4/21/5 | 1,000 | 1,000 |

## Oracle: Dijkstra và D* Lite

Chỉ tính phần cập nhật sau sự cố, cả hai đều chỉ tính lại cặp bẩn.

| Đồ thị | Nút | Cặp bẩn | Nút mở rộng: Dijkstra | D* Lite | Thời gian (ms): Dijkstra | D* Lite |
|---|---|---|---|---|---|---|
| danang-small | 136 | 15,1% | 13255 | 8654 | 29 | 41 |
| danang-medium | 1039 | 26,2% | 240305 | 146312 | 295 | 427 |
| danang-large | 5802 | 24,8% | 1063090 | 719218 | 1804 | 2345 |

## K = 1: khoảng cách tới nghiệm tối ưu

| Số điểm | Kịch bản | Khoảng cách HV trung bình (%) | Lớn nhất (%) | Tìm được trên mặt Pareto thật (%) | Chính xác (ms) | MMAS (ms) |
|---|---|---|---|---|---|---|
| 6 | 30 | 1,535 | 11,509 | 71,4 | 1,2 | 37,3 |
| 8 | 30 | 1,604 | 9,023 | 60,8 | 9,8 | 44,6 |
| 10 | 30 | 1,590 | 3,906 | 57,8 | 65,6 | 50,4 |
| 12 | 30 | 1,593 | 6,802 | 53,5 | 348,5 | 54,0 |
| 14 | 30 | 1,675 | 3,205 | 50,0 | 1589,5 | 57,7 |

## Độ nhạy của hệ số hệ chuyên gia (±30%)

| Trường hợp | Phút | Rủi ro | Bỏ lại | Trùng điểm phục vụ | Trùng đội phụ trách |
|---|---|---|---|---|---|
| base | 219,4 | 0,565 | 5,80 | 100,0% | 100,0% |
| seed khác | 222,9 | 0,591 | 5,60 | 93,0% | 73,6% |
| risk-30% | 221,8 | 0,534 | 5,70 | 89,9% | 75,1% |
| risk+30% | 224,0 | 0,628 | 5,63 | 92,6% | 74,9% |
| speed-30% | 219,0 | 0,543 | 5,93 | 91,3% | 76,2% |
| speed+30% | 223,1 | 0,611 | 5,63 | 91,1% | 77,7% |
| threshold-30% | 218,4 | 0,557 | 5,90 | 89,4% | 72,2% |
| threshold+30% | 220,2 | 0,601 | 5,67 | 90,5% | 73,8% |

## Đóng góp 1: ba phương tiện, ba tuyến

Trên 547 cặp (căn cứ, điểm) mà cả ba phương tiện đều tới được: 264 cặp chung một tuyến, 217 cặp có hai tuyến, 66 cặp có ba tuyến khác nhau.
