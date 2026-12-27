# Bảng số liệu thực nghiệm

File này do lệnh `report` sinh tự động từ `runs/`. Không sửa tay.

## beta-1.0

Đồ thị `quangtri-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,5500 ± 0,0310 | 0,1 ± 0,2 | 17,7 ± 17,6 | 1,11 ± 1,04 | 151 ± 7 |
| MMAS chuẩn | 0,5448 ± 0,0306 | 26,4 ± 7,3 | 56,5 ± 4,3 | 1,25 ± 1,01 | 152 ± 7 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,5507 ± 0,0306 | 0,1 ± 0,4 | 17,5 ± 15,6 | 1,13 ± 1,01 | 150 ± 8 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,5448 | 0,5500 | 26/0/4 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 26,4333 | 0,0500 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 56,5333 | 17,7417 | 28/1/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,2500 | 1,1083 | 11/16/3 | 0,020 | 0,120 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,5507 | 0,5500 | 12/0/18 | 0,360 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,1333 | 0,0500 | 3/25/2 | 0,336 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 17,5167 | 17,7417 | 14/4/12 | 0,919 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 1,1333 | 1,1083 | 6/21/3 | 0,587 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,5448 | 0,5507 | 28/0/2 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 26,4333 | 0,1333 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 56,5333 | 17,5167 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,2500 | 1,1333 | 6/23/1 | 0,034 | 0,168 |

## beta-2.0

Đồ thị `quangtri-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,5549 ± 0,0306 | 0,0 ± 0,1 | 13,5 ± 17,2 | 1,11 ± 1,01 | 172 ± 37 |
| MMAS chuẩn | 0,5522 ± 0,0310 | 10,2 ± 5,6 | 49,0 ± 8,5 | 1,12 ± 1,04 | 164 ± 29 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,5561 ± 0,0307 | 0,0 ± 0,1 | 10,7 ± 10,7 | 1,06 ± 1,02 | 160 ± 23 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,5522 | 0,5549 | 20/0/10 | 0,013 | 0,090 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 10,1667 | 0,0250 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 49,0417 | 13,5333 | 27/0/3 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,1167 | 1,1083 | 5/21/4 | 0,856 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,5561 | 0,5549 | 12/0/18 | 0,025 | 0,149 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,0250 | 0,0250 | 0/30/0 | 1,000 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 10,6750 | 13,5333 | 12/6/12 | 0,265 | 0,795 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 1,0583 | 1,1083 | 1/24/5 | 0,096 | 0,382 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,5522 | 0,5561 | 24/0/6 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 10,1667 | 0,0250 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 49,0417 | 10,6750 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,1167 | 1,0583 | 5/24/1 | 0,068 | 0,342 |

## beta-3.0

Đồ thị `quangtri-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,5563 ± 0,0303 | 0,0 ± 0,1 | 12,9 ± 16,1 | 1,18 ± 1,01 | 160 ± 8 |
| MMAS chuẩn | 0,5549 ± 0,0302 | 3,0 ± 1,6 | 40,7 ± 12,1 | 1,11 ± 1,01 | 166 ± 24 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,5578 ± 0,0308 | 0,0 ± 0,0 | 8,3 ± 13,0 | 1,08 ± 1,02 | 165 ± 19 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,5549 | 0,5563 | 20/0/10 | 0,052 | 0,261 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 2,9750 | 0,0167 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 40,6583 | 12,9250 | 26/0/4 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,1083 | 1,1750 | 3/21/6 | 0,142 | 0,426 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,5578 | 0,5563 | 8/0/22 | 0,005 | 0,033 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,0083 | 0,0167 | 0/29/1 | 0,317 | 0,635 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 8,3083 | 12,9250 | 6/10/14 | 0,065 | 0,261 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 1,0833 | 1,1750 | 0/22/8 | 0,008 | 0,050 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,5549 | 0,5578 | 25/0/5 | < 0,001 | 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 2,9750 | 0,0083 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 40,6583 | 8,3083 | 28/0/2 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,1083 | 1,0833 | 7/20/3 | 0,405 | 0,635 |

## beta-5.0

Đồ thị `quangtri-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,5577 ± 0,0299 | 0,0 ± 0,1 | 10,2 ± 16,0 | 1,13 ± 1,00 | 156 ± 6 |
| MMAS chuẩn | 0,5553 ± 0,0305 | 1,6 ± 1,2 | 34,5 ± 17,4 | 1,13 ± 1,02 | 159 ± 9 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,5586 ± 0,0303 | 0,0 ± 0,1 | 7,2 ± 10,8 | 1,11 ± 1,03 | 160 ± 8 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,5553 | 0,5577 | 21/0/9 | 0,005 | 0,033 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 1,6417 | 0,0167 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 34,5167 | 10,1583 | 23/0/7 | < 0,001 | 0,002 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,1333 | 1,1333 | 6/20/4 | 0,916 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,5586 | 0,5577 | 11/0/19 | 0,055 | 0,330 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,0167 | 0,0167 | 0/30/0 | 1,000 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 7,1500 | 10,1583 | 8/10/12 | 0,225 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 1,1083 | 1,1333 | 5/19/6 | 0,588 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,5553 | 0,5586 | 25/0/5 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 1,6417 | 0,0167 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 34,5167 | 7,1500 | 27/0/3 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,1333 | 1,1083 | 5/22/3 | 0,470 | 1,000 |

## budget-020-high

Đồ thị `quangtri-medium`, 24 điểm, 4 đội, cường độ high, 4 lần biến động, ngân sách 20 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,5114 ± 0,0534 | 0,5 ± 1,1 | 13,4 ± 5,8 | 3,20 ± 2,93 | 50 ± 5 |
| MMAS chuẩn | 0,5019 ± 0,0510 | 6,5 ± 5,1 | 20,2 ± 1,7 | 3,32 ± 2,85 | 49 ± 5 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,5058 ± 0,0515 | 0,8 ± 2,7 | 17,6 ± 5,7 | 3,27 ± 2,89 | 49 ± 5 |
| Giữ nguyên pheromone (γ = 0) | 0,5156 ± 0,0538 | 0,1 ± 0,3 | 5,1 ± 2,7 | 3,17 ± 2,93 | 50 ± 6 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,5019 | 0,5114 | 29/0/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 6,5500 | 0,4500 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 20,1833 | 13,4000 | 29/1/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 3,3167 | 3,2000 | 11/14/5 | 0,087 | 0,436 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,5058 | 0,5114 | 27/0/3 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,8167 | 0,4500 | 7/19/4 | 0,448 | 0,946 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 17,6167 | 13,4000 | 25/1/4 | < 0,001 | 0,002 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 3,2667 | 3,2000 | 9/16/5 | 0,315 | 0,946 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Hypervolume | 0,5156 | 0,5114 | 2/0/28 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 95% | 0,1500 | 0,4500 | 3/19/8 | 0,031 | 0,186 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 99% | 5,0583 | 13,4000 | 4/0/26 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Số điểm bỏ lại ít nhất | 3,1750 | 3,2000 | 3/22/5 | 0,470 | 0,946 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,5019 | 0,5058 | 26/0/4 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 6,5500 | 0,8167 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 20,1833 | 17,6167 | 15/14/1 | < 0,001 | 0,006 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 3,3167 | 3,2667 | 7/21/2 | 0,177 | 0,708 |

## budget-020-large

Đồ thị `quangtri-large`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 20 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,5339 ± 0,0510 | 0,5 ± 0,9 | 9,8 ± 5,5 | 3,73 ± 2,41 | 50 ± 5 |
| MMAS chuẩn | 0,5170 ± 0,0487 | 11,0 ± 6,3 | 20,5 ± 1,8 | 3,95 ± 2,36 | 49 ± 4 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,5229 ± 0,0493 | 3,3 ± 5,2 | 19,1 ± 4,2 | 3,88 ± 2,36 | 48 ± 4 |
| Giữ nguyên pheromone (γ = 0) | 0,5349 ± 0,0531 | 0,3 ± 0,5 | 7,1 ± 4,8 | 3,70 ± 2,45 | 49 ± 5 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,5170 | 0,5339 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 11,0000 | 0,5000 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 20,4667 | 9,7833 | 27/3/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 3,9500 | 3,7333 | 15/15/0 | < 0,001 | 0,004 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,5229 | 0,5339 | 28/0/2 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 3,3417 | 0,5000 | 16/10/4 | < 0,001 | 0,006 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 19,1500 | 9,7833 | 24/3/3 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 3,8750 | 3,7333 | 12/15/3 | 0,027 | 0,192 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Hypervolume | 0,5349 | 0,5339 | 13/0/17 | 0,309 | 0,617 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 95% | 0,3000 | 0,5000 | 4/16/10 | 0,060 | 0,241 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 99% | 7,1083 | 9,7833 | 10/0/20 | 0,066 | 0,241 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Số điểm bỏ lại ít nhất | 3,7000 | 3,7333 | 3/23/4 | 0,391 | 0,617 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,5170 | 0,5229 | 28/0/2 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 11,0000 | 3,3417 | 28/0/2 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 20,4667 | 19,1500 | 6/22/2 | 0,036 | 0,214 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 3,9500 | 3,8750 | 9/18/3 | 0,048 | 0,239 |

## budget-020

Đồ thị `quangtri-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 20 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,5453 ± 0,0319 | 0,2 ± 0,5 | 12,7 ± 7,0 | 1,30 ± 1,03 | 54 ± 2 |
| MMAS chuẩn | 0,5300 ± 0,0304 | 11,3 ± 5,0 | 20,9 ± 0,3 | 1,47 ± 1,06 | 53 ± 4 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,5351 ± 0,0307 | 2,2 ± 4,4 | 20,4 ± 1,5 | 1,40 ± 1,08 | 52 ± 2 |
| Giữ nguyên pheromone (γ = 0) | 0,5499 ± 0,0312 | 0,1 ± 0,2 | 4,9 ± 4,1 | 1,15 ± 1,03 | 54 ± 2 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,5300 | 0,5453 | 29/0/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 11,3000 | 0,1833 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 20,8917 | 12,6667 | 25/4/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,4667 | 1,3000 | 14/14/2 | 0,002 | 0,017 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,5351 | 0,5453 | 29/0/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 2,2000 | 0,1833 | 11/18/1 | 0,005 | 0,028 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 20,4000 | 12,6667 | 26/4/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 1,4000 | 1,3000 | 11/15/4 | 0,111 | 0,262 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Hypervolume | 0,5499 | 0,5453 | 6/0/24 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 95% | 0,0667 | 0,1833 | 0/26/4 | 0,066 | 0,262 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 99% | 4,9167 | 12,6667 | 7/0/23 | < 0,001 | 0,003 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Số điểm bỏ lại ít nhất | 1,1500 | 1,3000 | 1/19/10 | 0,006 | 0,029 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,5300 | 0,5351 | 26/0/4 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 11,3000 | 2,2000 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 20,8917 | 20,4000 | 5/22/3 | 0,206 | 0,262 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,4667 | 1,4000 | 8/18/4 | 0,087 | 0,262 |

## budget-040

Đồ thị `quangtri-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 40 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,5514 ± 0,0318 | 0,0 ± 0,1 | 13,2 ± 12,2 | 1,18 ± 1,02 | 107 ± 7 |
| MMAS chuẩn | 0,5439 ± 0,0312 | 15,7 ± 6,7 | 39,8 ± 1,8 | 1,27 ± 1,03 | 109 ± 7 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,5490 ± 0,0317 | 0,0 ± 0,1 | 27,2 ± 13,7 | 1,19 ± 1,04 | 105 ± 5 |
| Giữ nguyên pheromone (γ = 0) | 0,5524 ± 0,0319 | 0,0 ± 0,1 | 8,0 ± 10,0 | 1,18 ± 1,04 | 107 ± 6 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,5439 | 0,5514 | 28/0/2 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 15,6667 | 0,0333 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 39,7500 | 13,2083 | 29/1/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,2750 | 1,1833 | 7/20/3 | 0,089 | 0,613 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,5490 | 0,5514 | 22/0/8 | 0,002 | 0,018 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,0167 | 0,0333 | 0/28/2 | 0,157 | 0,786 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 27,1833 | 13,2083 | 22/1/7 | < 0,001 | 0,003 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 1,1917 | 1,1833 | 4/22/4 | 0,887 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Hypervolume | 0,5524 | 0,5514 | 14/0/16 | 0,237 | 0,947 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 95% | 0,0333 | 0,0333 | 1/28/1 | 1,000 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 99% | 7,9667 | 13,2083 | 6/5/19 | 0,035 | 0,277 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Số điểm bỏ lại ít nhất | 1,1833 | 1,1833 | 5/20/5 | 1,000 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,5439 | 0,5490 | 28/0/2 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 15,6667 | 0,0167 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 39,7500 | 27,1833 | 23/5/2 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,2750 | 1,1917 | 6/23/1 | 0,088 | 0,613 |

## budget-100

Đồ thị `quangtri-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 100 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,5539 ± 0,0331 | 0,0 ± 0,1 | 21,3 ± 29,5 | 1,12 ± 1,05 | 256 ± 11 |
| MMAS chuẩn | 0,5521 ± 0,0315 | 18,2 ± 6,8 | 70,4 ± 16,7 | 1,08 ± 1,03 | 262 ± 12 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,5546 ± 0,0333 | 0,0 ± 0,1 | 24,4 ± 27,8 | 1,07 ± 1,03 | 258 ± 12 |
| Giữ nguyên pheromone (γ = 0) | 0,5544 ± 0,0333 | 0,0 ± 0,1 | 17,9 ± 26,5 | 1,07 ± 1,03 | 257 ± 11 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,5521 | 0,5539 | 21/0/9 | 0,022 | 0,243 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 18,2083 | 0,0167 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 70,4417 | 21,2583 | 27/0/3 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,0833 | 1,1167 | 3/22/5 | 0,271 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,5546 | 0,5539 | 12/0/18 | 0,088 | 0,853 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,0167 | 0,0167 | 1/28/1 | 1,000 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 24,3500 | 21,2583 | 15/9/6 | 0,085 | 0,853 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 1,0667 | 1,1167 | 2/23/5 | 0,230 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Hypervolume | 0,5544 | 0,5539 | 13/0/17 | 0,360 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 95% | 0,0167 | 0,0167 | 0/30/0 | 1,000 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 99% | 17,8750 | 21,2583 | 10/10/10 | 0,641 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Số điểm bỏ lại ít nhất | 1,0667 | 1,1167 | 1/24/5 | 0,096 | 0,853 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,5521 | 0,5546 | 22/0/8 | 0,004 | 0,052 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 18,2083 | 0,0167 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 70,4417 | 24,3500 | 27/0/3 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,0833 | 1,0667 | 4/24/2 | 0,414 | 1,000 |

## budget-200

Đồ thị `quangtri-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 200 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,5557 ± 0,0329 | 0,0 ± 0,0 | 54,1 ± 67,1 | 1,03 ± 1,03 | 503 ± 36 |
| MMAS chuẩn | 0,5534 ± 0,0312 | 20,8 ± 7,0 | 131,8 ± 52,3 | 1,07 ± 1,03 | 514 ± 49 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,5564 ± 0,0333 | 0,0 ± 0,1 | 38,6 ± 55,2 | 1,01 ± 1,05 | 505 ± 32 |
| Giữ nguyên pheromone (γ = 0) | 0,5559 ± 0,0330 | 0,0 ± 0,1 | 54,5 ± 70,3 | 1,02 ± 1,03 | 508 ± 33 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,5534 | 0,5557 | 18/0/12 | 0,031 | 0,341 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 20,8000 | 0,0083 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 131,8000 | 54,0667 | 23/0/7 | < 0,001 | 0,011 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,0667 | 1,0333 | 4/24/2 | 0,234 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,5564 | 0,5557 | 18/0/12 | 0,685 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,0250 | 0,0083 | 1/29/0 | 0,317 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 38,6333 | 54,0667 | 10/9/11 | 0,424 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 1,0083 | 1,0333 | 1/26/3 | 0,257 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Hypervolume | 0,5559 | 0,5557 | 11/0/19 | 0,213 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 95% | 0,0167 | 0,0083 | 1/29/0 | 0,317 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 99% | 54,4667 | 54,0667 | 7/10/13 | 0,322 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Số điểm bỏ lại ít nhất | 1,0167 | 1,0333 | 0/29/1 | 0,317 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,5534 | 0,5564 | 21/0/9 | 0,010 | 0,119 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 20,8000 | 0,0250 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 131,8000 | 38,6333 | 24/0/6 | < 0,001 | 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,0667 | 1,0083 | 4/25/1 | 0,066 | 0,660 |

## intensity-high

Đồ thị `quangtri-medium`, 24 điểm, 4 đội, cường độ high, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,5206 ± 0,0546 | 0,1 ± 0,2 | 18,8 ± 12,3 | 3,11 ± 2,94 | 152 ± 15 |
| MMAS chuẩn | 0,5169 ± 0,0551 | 13,7 ± 7,1 | 51,1 ± 6,5 | 3,11 ± 2,96 | 154 ± 16 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,5211 ± 0,0546 | 0,1 ± 0,2 | 17,8 ± 11,6 | 3,07 ± 2,96 | 154 ± 18 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,5169 | 0,5206 | 24/0/6 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 13,7000 | 0,1500 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 51,0917 | 18,8417 | 29/0/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 3,1083 | 3,1083 | 6/20/4 | 0,782 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,5211 | 0,5206 | 14/0/16 | 0,114 | 0,457 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,1000 | 0,1500 | 0/26/4 | 0,059 | 0,353 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 17,8250 | 18,8417 | 12/0/18 | 0,607 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 3,0667 | 3,1083 | 2/23/5 | 0,160 | 0,479 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,5169 | 0,5211 | 26/0/4 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 13,7000 | 0,1000 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 51,0917 | 17,8250 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 3,1083 | 3,0667 | 6/23/1 | 0,059 | 0,353 |

## intensity-low

Đồ thị `quangtri-medium`, 24 điểm, 4 đội, cường độ low, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,5638 ± 0,0280 | 0,0 ± 0,0 | 10,6 ± 15,9 | 0,57 ± 0,75 | 160 ± 6 |
| MMAS chuẩn | 0,5608 ± 0,0281 | 21,6 ± 7,4 | 51,6 ± 4,8 | 0,63 ± 0,78 | 162 ± 8 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,5644 ± 0,0278 | 0,1 ± 0,3 | 10,4 ± 9,2 | 0,58 ± 0,75 | 159 ± 7 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,5608 | 0,5638 | 24/0/6 | < 0,001 | 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 21,5500 | 0,0083 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 51,6083 | 10,6333 | 29/0/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 0,6333 | 0,5667 | 7/21/2 | 0,070 | 0,352 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,5644 | 0,5638 | 13/0/17 | 0,641 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,0750 | 0,0083 | 3/27/0 | 0,102 | 0,410 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 10,3833 | 10,6333 | 14/10/6 | 0,502 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 0,5833 | 0,5667 | 2/26/2 | 0,705 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,5608 | 0,5644 | 26/0/4 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 21,5500 | 0,0750 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 51,6083 | 10,3833 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 0,6333 | 0,5833 | 6/24/0 | 0,014 | 0,086 |

## main

Đồ thị `quangtri-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,5534 ± 0,0331 | 0,0 ± 0,1 | 21,1 ± 18,8 | 1,09 ± 1,04 | 170 ± 16 |
| MMAS chuẩn | 0,5496 ± 0,0307 | 18,4 ± 5,9 | 54,4 ± 6,1 | 1,23 ± 1,05 | 176 ± 31 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,5545 ± 0,0322 | 0,0 ± 0,1 | 20,7 ± 17,8 | 1,07 ± 1,02 | 174 ± 20 |
| Giữ nguyên pheromone (γ = 0) | 0,5534 ± 0,0335 | 0,0 ± 0,0 | 18,8 ± 18,9 | 1,11 ± 1,03 | 170 ± 21 |
| η-strategy | 0,5541 ± 0,0327 | 0,0 ± 0,1 | 20,8 ± 17,5 | 1,12 ± 1,02 | 169 ± 18 |
| Reset nhị phân | 0,5531 ± 0,0336 | 0,3 ± 1,3 | 23,9 ± 20,6 | 1,12 ± 1,02 | 168 ± 19 |
| NSGA-II | 0,5273 ± 0,0290 | 37,8 ± 20,4 | 61,0 ± 0,0 | 2,64 ± 1,00 | 173 ± 14 |
| Dijkstra chi phí gộp | 0,5281 ± 0,0304 | – | – | 2,56 ± 1,42 | 2 ± 0 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,5496 | 0,5534 | 24/0/6 | < 0,001 | 0,005 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 18,3917 | 0,0167 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 54,3833 | 21,1083 | 28/0/2 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,2333 | 1,0917 | 10/19/1 | 0,031 | 0,532 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,5545 | 0,5534 | 11/0/19 | 0,158 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,0333 | 0,0167 | 1/29/0 | 0,317 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 20,7083 | 21,1083 | 13/5/12 | 0,809 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 1,0750 | 1,0917 | 4/22/4 | 0,774 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Hypervolume | 0,5534 | 0,5534 | 13/0/17 | 0,984 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 95% | 0,0083 | 0,0167 | 0/29/1 | 0,317 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Vòng lặp đạt 99% | 18,7750 | 21,1083 | 12/8/10 | 0,770 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nguyên pheromone (γ = 0) | Số điểm bỏ lại ít nhất | 1,1083 | 1,0917 | 4/24/2 | 0,589 | 1,000 |
| Khởi động ấm (đề xuất) so với η-strategy | Hypervolume | 0,5541 | 0,5534 | 10/0/20 | 0,105 | 1,000 |
| Khởi động ấm (đề xuất) so với η-strategy | Vòng lặp đạt 95% | 0,0250 | 0,0167 | 1/29/0 | 0,317 | 1,000 |
| Khởi động ấm (đề xuất) so với η-strategy | Vòng lặp đạt 99% | 20,8333 | 21,1083 | 11/5/14 | 0,628 | 1,000 |
| Khởi động ấm (đề xuất) so với η-strategy | Số điểm bỏ lại ít nhất | 1,1250 | 1,0917 | 5/23/2 | 0,340 | 1,000 |
| Khởi động ấm (đề xuất) so với Reset nhị phân | Hypervolume | 0,5531 | 0,5534 | 13/0/17 | 1,000 | 1,000 |
| Khởi động ấm (đề xuất) so với Reset nhị phân | Vòng lặp đạt 95% | 0,2917 | 0,0167 | 3/27/0 | 0,109 | 1,000 |
| Khởi động ấm (đề xuất) so với Reset nhị phân | Vòng lặp đạt 99% | 23,9250 | 21,1083 | 14/7/9 | 0,132 | 1,000 |
| Khởi động ấm (đề xuất) so với Reset nhị phân | Số điểm bỏ lại ít nhất | 1,1250 | 1,0917 | 4/24/2 | 0,317 | 1,000 |
| Khởi động ấm (đề xuất) so với NSGA-II | Hypervolume | 0,5273 | 0,5534 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với NSGA-II | Vòng lặp đạt 95% | 37,8250 | 0,0167 | 29/1/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với NSGA-II | Vòng lặp đạt 99% | 61,0000 | 21,1083 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với NSGA-II | Số điểm bỏ lại ít nhất | 2,6417 | 1,0917 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với Dijkstra chi phí gộp | Hypervolume | 0,5281 | 0,5534 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với Dijkstra chi phí gộp | Số điểm bỏ lại ít nhất | 2,5583 | 1,0917 | 28/2/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,5496 | 0,5545 | 26/0/4 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 18,3917 | 0,0333 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 54,3833 | 20,7083 | 28/1/1 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,2333 | 1,0750 | 11/19/0 | 0,003 | 0,052 |

## order

Đồ thị `quangtri-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,5534 ± 0,0331 | 0,0 ± 0,1 | 7,1 ± 9,3 | 1,09 ± 1,04 | 196 ± 37 |
| Trộn trước, affine sau | 0,5537 ± 0,0333 | 0,0 ± 0,1 | 6,7 ± 8,7 | 1,11 ± 1,03 | 192 ± 32 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với Trộn trước, affine sau | Hypervolume | 0,5537 | 0,5534 | 7/1/22 | 0,053 | 0,212 |
| Khởi động ấm (đề xuất) so với Trộn trước, affine sau | Vòng lặp đạt 95% | 0,0167 | 0,0167 | 0/30/0 | 1,000 | 1,000 |
| Khởi động ấm (đề xuất) so với Trộn trước, affine sau | Vòng lặp đạt 99% | 6,6917 | 7,0917 | 9/13/8 | 0,981 | 1,000 |
| Khởi động ấm (đề xuất) so với Trộn trước, affine sau | Số điểm bỏ lại ít nhất | 1,1083 | 1,0917 | 4/24/2 | 0,589 | 1,000 |

## reopen

Đồ thị `quangtri-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,5547 ± 0,0334 | 0,5 ± 2,8 | 15,8 ± 15,3 | 1,08 ± 1,00 | 158 ± 6 |
| MMAS chuẩn | 0,5506 ± 0,0313 | 18,0 ± 6,6 | 53,2 ± 6,7 | 1,04 ± 1,00 | 163 ± 6 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,5564 ± 0,0326 | 0,0 ± 0,1 | 15,2 ± 12,5 | 1,02 ± 1,01 | 160 ± 8 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,5506 | 0,5547 | 25/0/5 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 17,9917 | 0,5250 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 53,2250 | 15,8167 | 29/1/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,0417 | 1,0833 | 5/20/5 | 0,427 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,5564 | 0,5547 | 9/0/21 | 0,011 | 0,068 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,0250 | 0,5250 | 2/26/2 | 0,705 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 15,1917 | 15,8167 | 13/6/11 | 0,909 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 1,0167 | 1,0833 | 3/19/8 | 0,142 | 0,712 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,5506 | 0,5564 | 25/0/5 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 17,9917 | 0,0250 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 53,2250 | 15,1917 | 29/0/1 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,0417 | 1,0167 | 7/19/4 | 0,477 | 1,000 |

## risk-max

Đồ thị `quangtri-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,5758 ± 0,0299 | 1,5 ± 5,7 | 15,5 ± 17,7 | 1,22 ± 1,02 | 207 ± 73 |
| MMAS chuẩn | 0,5713 ± 0,0308 | 11,6 ± 6,7 | 54,7 ± 5,2 | 1,31 ± 1,02 | 191 ± 50 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,5756 ± 0,0302 | 0,1 ± 0,2 | 25,7 ± 18,0 | 1,16 ± 0,99 | 200 ± 58 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,5713 | 0,5758 | 26/0/4 | < 0,001 | 0,003 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 11,6333 | 1,5333 | 29/0/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 54,6583 | 15,5333 | 28/0/2 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,3083 | 1,2167 | 12/15/3 | 0,016 | 0,075 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,5756 | 0,5758 | 19/0/11 | 0,135 | 0,269 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,1417 | 1,5333 | 4/19/7 | 0,050 | 0,149 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 25,6833 | 15,5333 | 21/1/8 | 0,015 | 0,075 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 1,1583 | 1,2167 | 4/19/7 | 0,279 | 0,279 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,5713 | 0,5756 | 26/0/4 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 11,6333 | 0,1417 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 54,6583 | 25,6833 | 28/0/2 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,3083 | 1,1583 | 11/17/2 | 0,010 | 0,059 |

## risk-neglog

Đồ thị `quangtri-medium`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,5538 ± 0,0309 | 0,1 ± 0,2 | 15,3 ± 17,3 | 1,10 ± 1,06 | 207 ± 61 |
| MMAS chuẩn | 0,5506 ± 0,0302 | 16,8 ± 7,7 | 51,9 ± 5,6 | 1,15 ± 1,04 | 199 ± 60 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,5548 ± 0,0312 | 0,1 ± 0,4 | 11,6 ± 13,1 | 1,08 ± 1,02 | 195 ± 53 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,5506 | 0,5538 | 23/0/7 | < 0,001 | 0,002 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 16,8167 | 0,0583 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 51,9167 | 15,3333 | 29/0/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,1500 | 1,1000 | 5/23/2 | 0,161 | 0,642 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,5548 | 0,5538 | 12/0/18 | 0,080 | 0,482 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,1083 | 0,0583 | 2/27/1 | 0,414 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 11,6250 | 15,3333 | 10/9/11 | 0,434 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 1,0833 | 1,1000 | 2/23/5 | 0,483 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,5506 | 0,5548 | 28/0/2 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 16,8167 | 0,1083 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 51,9167 | 11,6250 | 29/0/1 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 1,1500 | 1,0833 | 7/20/3 | 0,101 | 0,503 |

## size-large

Đồ thị `quangtri-large`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,5407 ± 0,0547 | 0,1 ± 0,3 | 18,3 ± 15,3 | 3,64 ± 2,46 | 147 ± 14 |
| MMAS chuẩn | 0,5362 ± 0,0533 | 18,5 ± 8,9 | 53,2 ± 7,4 | 3,66 ± 2,41 | 147 ± 14 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,5417 ± 0,0546 | 0,2 ± 0,5 | 18,0 ± 15,1 | 3,66 ± 2,42 | 147 ± 14 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,5362 | 0,5407 | 25/0/5 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 18,4833 | 0,1500 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 53,1833 | 18,3417 | 29/0/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 3,6583 | 3,6417 | 5/21/4 | 0,564 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,5417 | 0,5407 | 10/0/20 | 0,096 | 0,577 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,2167 | 0,1500 | 6/20/4 | 0,223 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 17,9750 | 18,3417 | 14/2/14 | 0,690 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 3,6583 | 3,6417 | 3/24/3 | 0,516 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,5362 | 0,5417 | 29/0/1 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 18,4833 | 0,2167 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 53,1833 | 17,9750 | 28/0/2 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 3,6583 | 3,6583 | 2/25/3 | 1,000 | 1,000 |

## size-small

Đồ thị `quangtri-small`, 24 điểm, 4 đội, cường độ medium, 4 lần biến động, ngân sách 60 vòng lặp, 30 kịch bản.

| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |
|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) | 0,5342 ± 0,0464 | 0,1 ± 0,2 | 16,8 ± 15,2 | 2,83 ± 2,34 | 155 ± 12 |
| MMAS chuẩn | 0,5297 ± 0,0462 | 8,8 ± 9,0 | 51,0 ± 8,1 | 2,83 ± 2,30 | 154 ± 12 |
| Giữ nghiệm, xóa pheromone (γ = 1) | 0,5349 ± 0,0460 | 0,2 ± 0,4 | 17,3 ± 14,4 | 2,83 ± 2,32 | 155 ± 12 |

| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |
|---|---|---|---|---|---|---|
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Hypervolume | 0,5297 | 0,5342 | 25/0/5 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 95% | 8,8000 | 0,1417 | 30/0/0 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Vòng lặp đạt 99% | 51,0250 | 16,8250 | 29/0/1 | < 0,001 | < 0,001 |
| Khởi động ấm (đề xuất) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 2,8250 | 2,8250 | 2/25/3 | 0,891 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Hypervolume | 0,5349 | 0,5342 | 10/0/20 | 0,164 | 0,985 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 95% | 0,2000 | 0,1417 | 4/24/2 | 0,317 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Vòng lặp đạt 99% | 17,3333 | 16,8250 | 13/3/14 | 0,848 | 1,000 |
| Khởi động ấm (đề xuất) so với Giữ nghiệm, xóa pheromone (γ = 1) | Số điểm bỏ lại ít nhất | 2,8333 | 2,8250 | 2/26/2 | 0,705 | 1,000 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Hypervolume | 0,5297 | 0,5349 | 25/0/5 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 95% | 8,8000 | 0,2000 | 30/0/0 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Vòng lặp đạt 99% | 51,0250 | 17,3333 | 28/0/2 | < 0,001 | < 0,001 |
| Giữ nghiệm, xóa pheromone (γ = 1) so với MMAS chuẩn | Số điểm bỏ lại ít nhất | 2,8250 | 2,8333 | 3/24/3 | 0,739 | 1,000 |

## Oracle: Dijkstra và D* Lite

Chỉ tính phần cập nhật sau sự cố, cả hai đều chỉ tính lại cặp bẩn.

| Đồ thị | Nút | Cặp bẩn | Nút mở rộng: Dijkstra | D* Lite | Thời gian (ms): Dijkstra | D* Lite |
|---|---|---|---|---|---|---|
| quangtri-small | 151 | 23,5% | 29312 | 13462 | 43 | 71 |
| quangtri-medium | 1284 | 38,6% | 385079 | 173002 | 463 | 647 |
| quangtri-large | 5449 | 45,8% | 1443260 | 1068030 | 2167 | 3779 |

## K = 1: khoảng cách tới nghiệm tối ưu

| Số điểm | Kịch bản | Khoảng cách HV trung bình (%) | Lớn nhất (%) | Tìm được trên mặt Pareto thật (%) | Chính xác (ms) | MMAS (ms) |
|---|---|---|---|---|---|---|
| 6 | 30 | 1,598 | 6,885 | 54,9 | 0,5 | 31,3 |
| 8 | 30 | 2,355 | 6,103 | 44,4 | 3,4 | 37,5 |
| 10 | 30 | 2,890 | 6,122 | 32,7 | 24,6 | 44,5 |
| 12 | 30 | 2,709 | 9,516 | 31,7 | 138,6 | 48,8 |
| 14 | 30 | 2,858 | 6,336 | 27,5 | 566,3 | 52,1 |

## Độ nhạy của hệ số hệ chuyên gia (±30%)

| Trường hợp | Phút | Rủi ro | Bỏ lại | Trùng điểm phục vụ | Trùng đội phụ trách |
|---|---|---|---|---|---|
| base | 228,6 | 0,305 | 2,33 | 100,0% | 100,0% |
| seed khác | 230,1 | 0,321 | 2,23 | 98,3% | 49,0% |
| risk-30% | 228,0 | 0,280 | 2,40 | 97,5% | 53,0% |
| risk+30% | 228,2 | 0,331 | 2,40 | 97,9% | 48,9% |
| speed-30% | 216,6 | 0,254 | 3,20 | 94,5% | 52,0% |
| speed+30% | 230,7 | 0,347 | 2,10 | 97,1% | 42,6% |
| threshold-30% | 224,8 | 0,296 | 2,60 | 96,6% | 52,1% |
| threshold+30% | 226,8 | 0,309 | 2,33 | 96,9% | 49,6% |

## Đóng góp 1: ba phương tiện, ba tuyến

Trên 621 cặp (căn cứ, điểm) mà cả ba phương tiện đều tới được: 351 cặp chung một tuyến, 188 cặp có hai tuyến, 82 cặp có ba tuyến khác nhau.
