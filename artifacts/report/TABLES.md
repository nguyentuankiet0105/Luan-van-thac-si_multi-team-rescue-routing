# Bảng số liệu thực nghiệm

File này do lệnh `report` sinh tự động từ `runs/`. Không sửa tay.

## beta-1.0

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,5637 ± 0,0424 | 0,3 ± 1,0 | 16,6 ± 15,3 | 1,13 ± 1,44 | 149 ± 28 |
| MMAS chuẩn | 0,5586 ± 0,0412 | 23,9 ± 7,7 | 55,9 ± 4,3 | 1,18 ± 1,44 | 151 ± 28 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,5633 ± 0,0425 | 0,8 ± 2,5 | 21,7 ± 17,2 | 1,17 ± 1,44 | 147 ± 28 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,5586 | 0,5637 | 24/0/6 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 23,9000 | 0,3083 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 55,8833 | 16,5500 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,1833 | 1,1333 | 6/22/2 | 0,107 | 0,418 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,5633 | 0,5637 | 14/0/16 | 0,761 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,8083 | 0,3083 | 5/23/2 | 0,062 | 0,369 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 21,6917 | 16,5500 | 19/3/8 | 0,084 | 0,418 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 1,1667 | 1,1333 | 5/24/1 | 0,102 | 0,418 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,5586 | 0,5633 | 26/0/4 | < 0,001 | 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 23,9000 | 0,8083 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 55,8833 | 21,6917 | 28/0/2 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,1833 | 1,1667 | 5/21/4 | 0,623 | 1,000 |

## beta-2.0

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,5685 ± 0,0428 | 0,1 ± 0,5 | 7,9 ± 11,1 | 1,14 ± 1,47 | 165 ± 25 |
| MMAS chuẩn | 0,5657 ± 0,0429 | 8,2 ± 5,5 | 45,2 ± 8,7 | 1,13 ± 1,46 | 168 ± 20 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,5694 ± 0,0433 | 0,2 ± 0,6 | 6,6 ± 8,3 | 1,15 ± 1,45 | 164 ± 25 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,5657 | 0,5685 | 26/0/4 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 8,2333 | 0,1417 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 45,1833 | 7,8583 | 28/0/2 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,1333 | 1,1417 | 1/27/2 | 0,564 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,5694 | 0,5685 | 10/0/20 | 0,029 | 0,176 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,1750 | 0,1417 | 4/26/0 | 0,046 | 0,228 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 6,5750 | 7,8583 | 9/9/12 | 0,590 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 1,1500 | 1,1417 | 2/27/1 | 0,564 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,5657 | 0,5694 | 29/0/1 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 8,2333 | 0,1750 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 45,1833 | 6,5750 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,1333 | 1,1500 | 1/26/3 | 0,317 | 1,000 |

## beta-3.0

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,5703 ± 0,0437 | 0,1 ± 0,5 | 5,2 ± 7,9 | 1,14 ± 1,48 | 166 ± 26 |
| MMAS chuẩn | 0,5680 ± 0,0433 | 2,7 ± 2,3 | 36,6 ± 10,2 | 1,15 ± 1,47 | 168 ± 26 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,5710 ± 0,0437 | 0,1 ± 0,5 | 5,7 ± 7,8 | 1,12 ± 1,45 | 161 ± 29 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,5680 | 0,5703 | 25/0/5 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 2,7000 | 0,1250 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 36,6083 | 5,2333 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,1500 | 1,1417 | 2/27/1 | 0,564 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,5710 | 0,5703 | 8/0/22 | 0,004 | 0,022 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,1167 | 0,1250 | 1/27/2 | 0,564 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 5,6833 | 5,2333 | 12/10/8 | 0,601 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 1,1167 | 1,1417 | 0/27/3 | 0,083 | 0,333 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,5680 | 0,5710 | 28/0/2 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 2,7000 | 0,1167 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 36,6083 | 5,6833 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,1500 | 1,1167 | 4/26/0 | 0,046 | 0,228 |

## beta-5.0

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,5693 ± 0,0439 | 0,1 ± 0,3 | 7,7 ± 12,4 | 1,21 ± 1,53 | 165 ± 25 |
| MMAS chuẩn | 0,5678 ± 0,0436 | 1,1 ± 0,2 | 28,5 ± 12,9 | 1,19 ± 1,54 | 168 ± 28 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,5704 ± 0,0438 | 0,1 ± 0,1 | 3,4 ± 6,6 | 1,21 ± 1,52 | 163 ± 28 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,5678 | 0,5693 | 19/0/11 | 0,008 | 0,041 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 1,1500 | 0,1000 | 29/0/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 28,5333 | 7,6667 | 27/0/3 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,1917 | 1,2083 | 2/24/4 | 0,414 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,5704 | 0,5693 | 4/0/26 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,0667 | 0,1000 | 0/29/1 | 0,317 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 3,3750 | 7,6667 | 4/12/14 | 0,003 | 0,020 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 1,2083 | 1,2083 | 3/23/4 | 1,000 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,5678 | 0,5704 | 25/0/5 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 1,1500 | 0,0667 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 28,5333 | 3,3750 | 29/0/1 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,1917 | 1,2083 | 1/26/3 | 0,317 | 1,000 |

## budget-020-high

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ high, 4 lần biến động, ngân sách 20 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,5258 ± 0,0550 | 1,3 ± 2,6 | 14,0 ± 6,2 | 3,27 ± 3,23 | 54 ± 13 |
| MMAS chuẩn | 0,5171 ± 0,0535 | 6,9 ± 4,5 | 20,2 ± 1,9 | 3,32 ± 3,16 | 52 ± 12 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,5212 ± 0,0544 | 0,7 ± 1,1 | 18,9 ± 3,9 | 3,28 ± 3,20 | 52 ± 12 |
| Giữ nguyên pheromone (γ = 0) | 0,5311 ± 0,0562 | 0,3 ± 0,5 | 5,3 ± 3,3 | 3,18 ± 3,18 | 54 ± 13 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,5171 | 0,5258 | 26/0/4 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 6,9417 | 1,3167 | 28/0/2 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 20,1833 | 14,0000 | 21/7/2 | < 0,001 | 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 3,3167 | 3,2667 | 8/16/6 | 0,347 | 0,695 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,5212 | 0,5258 | 24/0/6 | < 0,001 | 0,004 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,7083 | 1,3167 | 6/15/9 | 0,172 | 0,686 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 18,8583 | 14,0000 | 19/5/6 | 0,001 | 0,010 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 3,2833 | 3,2667 | 6/18/6 | 0,685 | 0,695 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Hypervolume | 0,5311 | 0,5258 | 5/0/25 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 95% | 0,2667 | 1,3167 | 2/18/10 | 0,007 | 0,052 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 99% | 5,2583 | 14,0000 | 1/1/28 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Số điểm bỏ lại ít nhất | 3,1833 | 3,2667 | 1/21/8 | 0,020 | 0,098 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,5171 | 0,5212 | 25/0/5 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 6,9417 | 0,7083 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 20,1833 | 18,8583 | 10/17/3 | 0,013 | 0,077 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 3,3167 | 3,2833 | 5/23/2 | 0,206 | 0,686 |

## budget-020-large

Đồ thị `danang-large`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 20 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,5871 ± 0,0789 | 0,5 ± 0,9 | 12,9 ± 7,1 | 2,31 ± 3,50 | 52 ± 11 |
| MMAS chuẩn | 0,5736 ± 0,0755 | 9,0 ± 5,3 | 19,9 ± 3,7 | 2,31 ± 3,50 | 51 ± 11 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,5766 ± 0,0752 | 1,9 ± 3,9 | 19,1 ± 5,2 | 2,30 ± 3,50 | 50 ± 11 |
| Giữ nguyên pheromone (γ = 0) | 0,5917 ± 0,0806 | 0,2 ± 0,5 | 5,8 ± 4,0 | 2,31 ± 3,50 | 50 ± 11 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,5736 | 0,5871 | 28/0/2 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 9,0417 | 0,5167 | 29/1/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 19,9000 | 12,8917 | 22/6/2 | < 0,001 | 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 2,3083 | 2,3083 | 0/30/0 | 1,000 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,5766 | 0,5871 | 27/0/3 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 1,9333 | 0,5167 | 11/17/2 | 0,027 | 0,163 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 19,0917 | 12,8917 | 20/6/4 | < 0,001 | 0,003 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 2,3000 | 2,3083 | 0/29/1 | 0,317 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Hypervolume | 0,5917 | 0,5871 | 7/0/23 | < 0,001 | 0,003 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 95% | 0,2167 | 0,5167 | 2/19/9 | 0,015 | 0,107 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 99% | 5,8417 | 12,8917 | 4/0/26 | < 0,001 | 0,002 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Số điểm bỏ lại ít nhất | 2,3083 | 2,3083 | 1/28/1 | 1,000 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,5736 | 0,5766 | 23/0/7 | < 0,001 | 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 9,0417 | 1,9333 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 19,9000 | 19,0917 | 4/23/3 | 0,204 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 2,3083 | 2,3000 | 1/29/0 | 0,317 | 1,000 |

## budget-020

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 20 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,5600 ± 0,0416 | 0,2 ± 0,5 | 12,5 ± 5,3 | 1,21 ± 1,48 | 54 ± 10 |
| MMAS chuẩn | 0,5446 ± 0,0402 | 9,8 ± 5,2 | 20,9 ± 0,6 | 1,42 ± 1,51 | 51 ± 10 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,5502 ± 0,0413 | 0,8 ± 1,3 | 20,7 ± 0,5 | 1,32 ± 1,54 | 52 ± 10 |
| Giữ nguyên pheromone (γ = 0) | 0,5638 ± 0,0426 | 0,1 ± 0,2 | 5,0 ± 2,9 | 1,24 ± 1,47 | 55 ± 12 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,5446 | 0,5600 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 9,8000 | 0,2333 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 20,8667 | 12,5333 | 28/1/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,4167 | 1,2083 | 16/13/1 | < 0,001 | 0,004 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,5502 | 0,5600 | 29/0/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,7917 | 0,2333 | 12/17/1 | 0,008 | 0,046 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 20,7417 | 12,5333 | 28/1/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 1,3250 | 1,2083 | 8/20/2 | 0,032 | 0,162 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Hypervolume | 0,5638 | 0,5600 | 5/0/25 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 95% | 0,1000 | 0,2333 | 0/26/4 | 0,066 | 0,242 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 99% | 4,9583 | 12,5333 | 3/0/27 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Số điểm bỏ lại ít nhất | 1,2417 | 1,2083 | 5/22/3 | 0,271 | 0,306 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,5446 | 0,5502 | 27/0/3 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 9,8000 | 0,7917 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 20,8667 | 20,7417 | 8/20/2 | 0,153 | 0,306 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,4167 | 1,3250 | 9/19/2 | 0,060 | 0,242 |

## budget-040

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 40 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,5649 ± 0,0426 | 0,1 ± 0,3 | 10,3 ± 9,7 | 1,18 ± 1,48 | 116 ± 21 |
| MMAS chuẩn | 0,5584 ± 0,0411 | 13,1 ± 7,7 | 39,0 ± 2,3 | 1,23 ± 1,48 | 110 ± 19 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,5634 ± 0,0419 | 0,3 ± 0,8 | 22,3 ± 12,8 | 1,20 ± 1,51 | 111 ± 17 |
| Giữ nguyên pheromone (γ = 0) | 0,5658 ± 0,0419 | 0,1 ± 0,2 | 6,3 ± 7,7 | 1,16 ± 1,46 | 115 ± 20 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,5584 | 0,5649 | 28/0/2 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 13,0833 | 0,1250 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 39,0000 | 10,3083 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,2250 | 1,1833 | 7/20/3 | 0,166 | 0,993 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,5634 | 0,5649 | 21/0/9 | 0,005 | 0,045 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,2667 | 0,1250 | 3/25/2 | 0,221 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 22,3333 | 10,3083 | 22/2/6 | < 0,001 | 0,001 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 1,2000 | 1,1833 | 4/24/2 | 0,589 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Hypervolume | 0,5658 | 0,5649 | 10/0/20 | 0,033 | 0,229 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 95% | 0,0833 | 0,1250 | 1/27/2 | 0,414 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 99% | 6,2667 | 10,3083 | 7/3/20 | 0,010 | 0,081 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Số điểm bỏ lại ít nhất | 1,1583 | 1,1833 | 3/22/5 | 0,366 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,5584 | 0,5634 | 29/0/1 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 13,0833 | 0,2667 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 39,0000 | 22,3333 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,2250 | 1,2000 | 6/21/3 | 0,317 | 1,000 |

## budget-100

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 100 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,5679 ± 0,0428 | 0,2 ± 0,9 | 24,0 ± 24,0 | 1,10 ± 1,46 | 245 ± 43 |
| MMAS chuẩn | 0,5654 ± 0,0419 | 15,3 ± 7,4 | 71,3 ± 15,9 | 1,12 ± 1,42 | 255 ± 49 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,5685 ± 0,0425 | 0,2 ± 0,6 | 21,6 ± 18,5 | 1,12 ± 1,44 | 259 ± 47 |
| Giữ nguyên pheromone (γ = 0) | 0,5685 ± 0,0430 | 0,1 ± 0,1 | 16,8 ± 22,4 | 1,11 ± 1,44 | 245 ± 49 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,5654 | 0,5679 | 25/0/5 | < 0,001 | 0,002 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 15,3250 | 0,2167 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 71,3000 | 24,0083 | 27/0/3 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,1250 | 1,1000 | 5/23/2 | 0,257 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,5685 | 0,5679 | 14/0/16 | 0,349 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,1917 | 0,2167 | 1/28/1 | 0,655 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 21,6000 | 24,0083 | 11/7/12 | 0,891 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 1,1250 | 1,1000 | 4/25/1 | 0,180 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Hypervolume | 0,5685 | 0,5679 | 12/0/18 | 0,237 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 95% | 0,0750 | 0,2167 | 2/26/2 | 0,705 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 99% | 16,8083 | 24,0083 | 10/5/15 | 0,128 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Số điểm bỏ lại ít nhất | 1,1083 | 1,1000 | 2/27/1 | 0,564 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,5654 | 0,5685 | 24/0/6 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 15,3250 | 0,1917 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 71,3000 | 21,6000 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,1250 | 1,1250 | 2/26/2 | 1,000 | 1,000 |

## budget-200

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 200 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,5694 ± 0,0425 | 0,2 ± 0,9 | 39,7 ± 42,2 | 1,08 ± 1,41 | 513 ± 111 |
| MMAS chuẩn | 0,5669 ± 0,0428 | 16,8 ± 7,0 | 115,3 ± 51,7 | 1,12 ± 1,44 | 516 ± 126 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,5701 ± 0,0425 | 0,5 ± 1,4 | 28,1 ± 28,8 | 1,08 ± 1,40 | 516 ± 117 |
| Giữ nguyên pheromone (γ = 0) | 0,5696 ± 0,0425 | 0,1 ± 0,2 | 30,5 ± 35,1 | 1,10 ± 1,42 | 541 ± 112 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,5669 | 0,5694 | 24/0/6 | < 0,001 | 0,002 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 16,8000 | 0,2500 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 115,2670 | 39,7250 | 27/0/3 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,1167 | 1,0833 | 3/27/0 | 0,102 | 0,922 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,5701 | 0,5694 | 14/0/16 | 0,289 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,5083 | 0,2500 | 6/24/0 | 0,027 | 0,273 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 28,1250 | 39,7250 | 9/6/15 | 0,214 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 1,0833 | 1,0833 | 2/26/2 | 1,000 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Hypervolume | 0,5696 | 0,5694 | 17/0/13 | 0,968 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 95% | 0,0833 | 0,2500 | 2/24/4 | 0,236 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 99% | 30,5000 | 39,7250 | 10/7/13 | 0,242 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Số điểm bỏ lại ít nhất | 1,1000 | 1,0833 | 2/28/0 | 0,157 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,5669 | 0,5701 | 25/0/5 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 16,8000 | 0,5083 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 115,2670 | 28,1250 | 28/0/2 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,1167 | 1,0833 | 3/26/1 | 0,194 | 1,000 |

## intensity-high

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ high, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,5332 ± 0,0559 | 0,9 ± 2,5 | 18,9 ± 14,6 | 3,15 ± 3,16 | 137 ± 32 |
| MMAS chuẩn | 0,5318 ± 0,0552 | 10,7 ± 7,9 | 46,7 ± 9,6 | 3,15 ± 3,15 | 136 ± 28 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,5344 ± 0,0561 | 0,6 ± 1,4 | 15,7 ± 11,5 | 3,12 ± 3,17 | 139 ± 27 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,5318 | 0,5332 | 18/0/12 | 0,100 | 0,602 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 10,6917 | 0,9250 | 28/0/2 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 46,7417 | 18,9500 | 28/0/2 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 3,1500 | 3,1500 | 4/20/6 | 0,916 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,5344 | 0,5332 | 9/0/21 | 0,073 | 0,513 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,6167 | 0,9250 | 7/16/7 | 0,750 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 15,6583 | 18,9500 | 12/2/16 | 0,316 | 0,949 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 3,1167 | 3,1500 | 1/25/4 | 0,157 | 0,786 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,5318 | 0,5344 | 22/0/8 | 0,001 | 0,009 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 10,6917 | 0,6167 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 46,7417 | 15,6583 | 29/0/1 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 3,1500 | 3,1167 | 4/24/2 | 0,234 | 0,937 |

## intensity-low

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ low, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,5590 ± 0,0313 | 0,1 ± 0,1 | 11,8 ± 14,9 | 0,59 ± 0,79 | 187 ± 13 |
| MMAS chuẩn | 0,5544 ± 0,0309 | 17,5 ± 8,2 | 52,5 ± 7,4 | 0,73 ± 0,85 | 188 ± 13 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,5591 ± 0,0322 | 0,2 ± 1,1 | 11,9 ± 13,8 | 0,62 ± 0,77 | 182 ± 20 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,5544 | 0,5590 | 23/0/7 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 17,5083 | 0,0500 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 52,5083 | 11,7833 | 29/0/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 0,7333 | 0,5917 | 8/22/0 | 0,011 | 0,063 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,5591 | 0,5590 | 16/0/14 | 0,824 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,2500 | 0,0500 | 2/26/2 | 0,461 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 11,8917 | 11,7833 | 13/8/9 | 0,884 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 0,6167 | 0,5917 | 2/27/1 | 0,276 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,5544 | 0,5591 | 24/0/6 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 17,5083 | 0,2500 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 52,5083 | 11,8917 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 0,7333 | 0,6167 | 8/22/0 | 0,011 | 0,063 |

## main

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,5670 ± 0,0427 | 0,2 ± 0,6 | 19,9 ± 17,3 | 1,13 ± 1,44 | 209 ± 81 |
| MMAS chuẩn | 0,5631 ± 0,0418 | 14,5 ± 7,4 | 52,6 ± 7,3 | 1,16 ± 1,44 | 202 ± 65 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,5676 ± 0,0428 | 0,4 ± 1,5 | 17,4 ± 15,7 | 1,12 ± 1,43 | 211 ± 74 |
| Giữ nguyên pheromone (γ = 0) | 0,5670 ± 0,0430 | 0,1 ± 0,1 | 14,9 ± 17,0 | 1,13 ± 1,45 | 208 ± 69 |
| η-strategy | 0,5679 ± 0,0428 | 0,3 ± 1,3 | 17,1 ± 15,0 | 1,16 ± 1,48 | 197 ± 63 |
| Reset nhị phân | 0,5666 ± 0,0432 | 0,4 ± 1,6 | 22,0 ± 20,6 | 1,17 ± 1,44 | 201 ± 84 |
| NSGA-II | 0,5408 ± 0,0415 | 38,5 ± 18,1 | 60,8 ± 1,0 | 2,57 ± 1,56 | 198 ± 69 |
| Dijkstra chi phí gộp | 0,5351 ± 0,0442 | – | – | 2,38 ± 1,96 | 2 ± 1 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,5631 | 0,5670 | 25/0/5 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 14,5333 | 0,1583 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 52,5750 | 19,9250 | 29/0/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,1583 | 1,1333 | 4/25/1 | 0,408 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,5676 | 0,5670 | 10/0/20 | 0,177 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,3667 | 0,1583 | 5/24/1 | 0,072 | 0,971 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 17,3917 | 19,9250 | 10/5/15 | 0,346 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 1,1167 | 1,1333 | 2/25/3 | 0,479 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Hypervolume | 0,5670 | 0,5670 | 14/0/16 | 0,700 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 95% | 0,0583 | 0,1583 | 1/28/1 | 0,655 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 99% | 14,9000 | 19,9250 | 8/5/17 | 0,069 | 0,971 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Số điểm bỏ lại ít nhất | 1,1333 | 1,1333 | 2/27/1 | 1,000 | 1,000 |
| Khởi động ấm (đề xuất) so với η-strategy | Hypervolume | 0,5679 | 0,5670 | 11/0/19 | 0,135 | 1,000 |
| Khởi động ấm (đề xuất) so với η-strategy | Vòng lặp đạt 95% | 0,3167 | 0,1583 | 5/25/0 | 0,039 | 0,669 |
| Khởi động ấm (đề xuất) so với η-strategy | Vòng lặp đạt 99% | 17,0750 | 19,9250 | 9/5/16 | 0,389 | 1,000 |
| Khởi động ấm (đề xuất) so với η-strategy | Số điểm bỏ lại ít nhất | 1,1583 | 1,1333 | 3/26/1 | 0,257 | 1,000 |
| Khởi động ấm (đề xuất) so với Reset nhị phân | Hypervolume | 0,5666 | 0,5670 | 19/0/11 | 0,309 | 1,000 |
| Khởi động ấm (đề xuất) so với Reset nhị phân | Vòng lặp đạt 95% | 0,4167 | 0,1583 | 5/25/0 | 0,042 | 0,675 |
| Khởi động ấm (đề xuất) so với Reset nhị phân | Vòng lặp đạt 99% | 22,0000 | 19,9250 | 14/4/12 | 0,354 | 1,000 |
| Khởi động ấm (đề xuất) so với Reset nhị phân | Số điểm bỏ lại ít nhất | 1,1667 | 1,1333 | 4/26/0 | 0,046 | 0,683 |
| Khởi động ấm (đề xuất) so với NSGA-II | Hypervolume | 0,5408 | 0,5670 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với NSGA-II | Vòng lặp đạt 95% | 38,4500 | 0,1583 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với NSGA-II | Vòng lặp đạt 99% | 60,8250 | 19,9250 | 29/0/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với NSGA-II | Số điểm bỏ lại ít nhất | 2,5667 | 1,1333 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với Dijkstra chi phí gộp | Hypervolume | 0,5351 | 0,5670 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với Dijkstra chi phí gộp | Số điểm bỏ lại ít nhất | 2,3750 | 1,1333 | 25/5/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,5631 | 0,5676 | 27/0/3 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 14,5333 | 0,3667 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 52,5750 | 17,3917 | 29/0/1 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,1583 | 1,1167 | 5/25/0 | 0,025 | 0,456 |

## order

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,5670 ± 0,0427 | 0,2 ± 0,6 | 10,7 ± 17,1 | 1,13 ± 1,44 | 180 ± 53 |
| Trộn trước, affine sau | 0,5672 ± 0,0432 | 0,3 ± 1,5 | 8,8 ± 12,7 | 1,12 ± 1,41 | 170 ± 43 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với Trộn trước, affine sau | Hypervolume | 0,5672 | 0,5670 | 17/0/13 | 0,655 | 1,000 |
| Khởi động ấm (đề xuất) so với Trộn trước, affine sau | Vòng lặp đạt 95% | 0,3333 | 0,1750 | 1/28/1 | 0,655 | 1,000 |
| Khởi động ấm (đề xuất) so với Trộn trước, affine sau | Vòng lặp đạt 99% | 8,7667 | 10,6500 | 10/10/10 | 0,911 | 1,000 |
| Khởi động ấm (đề xuất) so với Trộn trước, affine sau | Số điểm bỏ lại ít nhất | 1,1167 | 1,1333 | 1/26/3 | 0,577 | 1,000 |

## reopen

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,5695 ± 0,0413 | 0,3 ± 0,8 | 17,0 ± 16,4 | 1,02 ± 1,37 | 134 ± 24 |
| MMAS chuẩn | 0,5661 ± 0,0395 | 15,0 ± 7,7 | 50,9 ± 7,1 | 1,01 ± 1,37 | 134 ± 23 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,5703 ± 0,0414 | 0,4 ± 1,1 | 18,9 ± 16,2 | 1,02 ± 1,38 | 132 ± 21 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,5661 | 0,5695 | 26/0/4 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 15,0417 | 0,3417 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 50,8500 | 17,0167 | 28/0/2 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,0083 | 1,0167 | 3/24/3 | 0,739 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,5703 | 0,5695 | 10/0/20 | 0,084 | 0,504 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,4167 | 0,3417 | 5/22/3 | 0,726 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 18,9417 | 17,0167 | 14/5/11 | 0,536 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 1,0167 | 1,0167 | 1/28/1 | 1,000 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,5661 | 0,5703 | 27/0/3 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 15,0417 | 0,4167 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 50,8500 | 18,9417 | 29/0/1 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,0083 | 1,0167 | 3/24/3 | 0,739 | 1,000 |

## risk-max

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,5787 ± 0,0425 | 2,9 ± 6,5 | 18,0 ± 13,9 | 1,15 ± 1,42 | 145 ± 32 |
| MMAS chuẩn | 0,5757 ± 0,0426 | 9,6 ± 8,1 | 51,7 ± 6,4 | 1,24 ± 1,51 | 144 ± 30 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,5790 ± 0,0420 | 1,3 ± 3,7 | 23,3 ± 16,2 | 1,14 ± 1,42 | 147 ± 33 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,5757 | 0,5787 | 23/0/7 | 0,007 | 0,050 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 9,6167 | 2,8667 | 25/0/5 | 0,001 | 0,010 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 51,6667 | 18,0083 | 29/0/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,2417 | 1,1500 | 7/21/2 | 0,046 | 0,229 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,5790 | 0,5787 | 17/0/13 | 0,761 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 1,2917 | 2,8667 | 6/12/12 | 0,205 | 0,616 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 23,2833 | 18,0083 | 19/2/9 | 0,067 | 0,267 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 1,1417 | 1,1500 | 5/20/5 | 0,917 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,5757 | 0,5790 | 24/0/6 | < 0,001 | 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 9,6167 | 1,2917 | 28/0/2 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 51,6667 | 23,2833 | 28/1/1 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,2417 | 1,1417 | 7/21/2 | 0,035 | 0,209 |

## risk-neglog

Đồ thị `danang-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,5685 ± 0,0424 | 0,2 ± 0,7 | 11,7 ± 14,6 | 1,12 ± 1,42 | 157 ± 37 |
| MMAS chuẩn | 0,5641 ± 0,0424 | 13,6 ± 7,0 | 52,5 ± 5,9 | 1,18 ± 1,47 | 157 ± 37 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,5687 ± 0,0430 | 0,0 ± 0,1 | 13,1 ± 14,4 | 1,12 ± 1,45 | 157 ± 37 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,5641 | 0,5685 | 28/0/2 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 13,5667 | 0,1667 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 52,4750 | 11,7417 | 29/0/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,1833 | 1,1250 | 5/25/0 | 0,038 | 0,201 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,5687 | 0,5685 | 15/0/15 | 0,746 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,0333 | 0,1667 | 1/27/2 | 0,414 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 13,0917 | 11,7417 | 12/8/10 | 0,871 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 1,1167 | 1,1250 | 2/25/3 | 0,655 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,5641 | 0,5687 | 26/0/4 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 13,5667 | 0,0333 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 52,4750 | 13,0917 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,1833 | 1,1167 | 7/22/1 | 0,033 | 0,201 |

## size-large

Đồ thị `danang-large`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,5939 ± 0,0810 | 0,3 ± 0,6 | 10,0 ± 12,4 | 2,29 ± 3,50 | 139 ± 33 |
| MMAS chuẩn | 0,5906 ± 0,0801 | 11,6 ± 6,5 | 46,6 ± 12,8 | 2,29 ± 3,50 | 139 ± 30 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,5937 ± 0,0807 | 0,2 ± 0,4 | 14,2 ± 14,3 | 2,29 ± 3,50 | 142 ± 33 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,5906 | 0,5939 | 22/0/8 | 0,001 | 0,009 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 11,5500 | 0,2750 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 46,6167 | 9,9667 | 29/0/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 2,2917 | 2,2917 | 0/30/0 | 1,000 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,5937 | 0,5939 | 14/0/16 | 0,919 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,1583 | 0,2750 | 1/22/7 | 0,119 | 0,594 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 14,2167 | 9,9667 | 15/6/9 | 0,084 | 0,503 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 2,2917 | 2,2917 | 0/30/0 | 1,000 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,5906 | 0,5937 | 23/0/7 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 11,5500 | 0,1583 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 46,6167 | 14,2167 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 2,2917 | 2,2917 | 0/30/0 | 1,000 | 1,000 |

## size-small

Đồ thị `danang-small`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,5428 ± 0,0618 | 0,2 ± 0,4 | 16,5 ± 18,3 | 3,75 ± 3,14 | 156 ± 36 |
| MMAS chuẩn | 0,5390 ± 0,0612 | 6,2 ± 6,1 | 47,1 ± 10,2 | 3,75 ± 3,12 | 156 ± 35 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,5446 ± 0,0606 | 0,2 ± 0,2 | 10,3 ± 12,0 | 3,72 ± 3,10 | 154 ± 36 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,5390 | 0,5428 | 24/0/6 | < 0,001 | 0,002 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 6,2333 | 0,2250 | 29/1/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 47,0917 | 16,5000 | 26/0/4 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 3,7500 | 3,7500 | 1/28/1 | 1,000 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,5446 | 0,5428 | 12/0/18 | 0,033 | 0,196 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,1750 | 0,2250 | 5/22/3 | 0,942 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 10,2917 | 16,5000 | 9/3/18 | 0,077 | 0,387 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 3,7167 | 3,7500 | 0/28/2 | 0,180 | 0,539 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,5390 | 0,5446 | 28/0/2 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 6,2333 | 0,1750 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 47,0917 | 10,2917 | 29/0/1 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 3,7500 | 3,7167 | 3/27/0 | 0,102 | 0,410 |

## Oracle: Dijkstra và D* Lite

Chỉ tính phần cập nhật sau sự cố, cả hai đều chỉ tính lại cặp bẩn.

| Đồ thị | Nút | Cặp bẩn | Nút mở rộng: Dijkstra | D* Lite | Thời gian (ms): Dijkstra | D* Lite |
|---|---|---|---|---|---|---|
| danang-small | 136 | 26,8% | 20964 | 12936 | 49 | 72 |
| danang-medium | 1039 | 44,7% | 315925 | 184669 | 437 | 610 |
| danang-large | 5802 | 43,2% | 1513840 | 989179 | 2607 | 3087 |

## K = 1: khoảng cách tới nghiệm tối ưu

| Số điểm | Kịch bản | Khoảng cách HV trung bình (%) | Lớn nhất (%) | Tìm được trên mặt Pareto thật (%) | Chính xác (ms) | MMAS (ms) |
|---|---|---|---|---|---|---|
| 6 | 30 | 1,488 | 4,125 | 54,6 | 1,1 | 52,1 |
| 8 | 30 | 2,468 | 5,478 | 42,6 | 6,6 | 61,4 |
| 10 | 30 | 2,629 | 5,940 | 34,9 | 37,6 | 67,1 |
| 12 | 30 | 3,131 | 6,569 | 30,5 | 239,6 | 64,4 |
| 14 | 30 | 2,780 | 8,006 | 29,0 | 1008,4 | 53,8 |

## Độ nhạy của hệ số hệ chuyên gia (±30%)

| Trường hợp | Phút | Rủi ro | Bỏ lại | Trùng điểm phục vụ | Trùng đội phụ trách |
|---|---|---|---|---|---|
| base | 226,1 | 0,332 | 2,23 | 100,0% | 100,0% |
| seed khác | 225,9 | 0,331 | 2,23 | 97,9% | 68,3% |
| risk-30% | 226,9 | 0,290 | 2,17 | 97,8% | 69,3% |
| risk+30% | 223,7 | 0,368 | 2,40 | 97,4% | 64,7% |
| speed-30% | 221,7 | 0,293 | 2,80 | 96,7% | 59,6% |
| speed+30% | 230,2 | 0,369 | 1,67 | 95,3% | 59,2% |
| threshold-30% | 224,8 | 0,319 | 2,37 | 98,2% | 63,2% |
| threshold+30% | 228,4 | 0,351 | 1,97 | 97,5% | 58,0% |

## Đóng góp 1: ba phương tiện, ba tuyến

Trên 547 cặp (căn cứ, điểm) mà cả ba phương tiện đều tới được: 264 cặp chung một tuyến, 217 cặp có hai tuyến, 66 cặp có ba tuyến khác nhau.
