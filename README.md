# C&B Tool

Ứng dụng web tính lương, bảo hiểm và thuế TNCN cho người làm C&B. Dùng được trên điện thoại, máy tính bảng và máy tính.

> Kho mã này đang công khai. Không đưa file lương hay bản sao lưu lên đây. `.gitignore` đã chặn sẵn `.xlsx`, `.csv` và `sao-luu-*.json`.

## Làm được gì

- Nhập bảng công, bảng lương từ Excel với tên cột bất kỳ, soát ô sai và gợi ý giá trị đúng.
- Tính bảo hiểm, thuế, thực nhận, chi phí công ty theo mức của từng kỳ.
- Cảnh báo dòng bất thường so với tháng trước, xác nhận rồi mới chốt được. Kỳ đã chốt bị khóa số liệu.
- Xuất bảng lương Excel, in phiếu lương hoặc lưu PDF, đánh dấu phiếu đã gửi.
- Đổi Gross và Net bằng cách gõ `30tr 1pt` hoặc `25tr net`.
- Tạo kỳ mới từ danh sách tháng trước, sao lưu và khôi phục.

## Chạy trên máy

Cần Node.js 22 trở lên.

```bash
npm install
```

```bash
npm run dev
```

| Lệnh | Việc |
|---|---|
| `npm test` | Kiểm thử cách tính và đọc Excel |
| `npm run build` | Dựng bản web tĩnh vào `dist/`, đặt lên máy chủ nào cũng được |
| `npm run build:trang` | Gộp thành một file `dist-trang/index.html` để mở trên claude.ai |

## Đưa lên GitHub Pages

Mỗi lần nhánh `main` thay đổi, `.github/workflows/deploy.yml` tự kiểm thử, dựng và đưa lên https://vumanhtoan08.github.io/C-B-Tool/

Cần bật một lần: vào Settings, Pages, mục Source chọn **GitHub Actions**. Trang này ai có link cũng mở được, nhưng không chứa dữ liệu lương: dữ liệu nằm trong trình duyệt của từng người.

## Dữ liệu nằm ở đâu

- **Mở trên claude.ai:** trong vùng riêng của tài khoản, tự đồng bộ giữa các máy đăng nhập cùng tài khoản.
- **Tự đặt ở nơi khác:** trong trình duyệt của từng máy, không gửi đi đâu và không tự đồng bộ. Chuyển máy bằng Cài đặt, Tải bản sao lưu.

File Excel luôn được đọc ngay trong trình duyệt.

## Mã nguồn

| Nơi | Nội dung |
|---|---|
| `src/loi/luat.ts` | Các mức pháp luật theo ngày hiệu lực. Có quy định mới thì thêm mốc, không sửa mốc cũ |
| `src/loi/tinh.ts` | Cách tính lương, cảnh báo, đổi Gross và Net |
| `src/loi/excel.ts` | Đọc, soát, xuất Excel |
| `src/kho.ts` | Lưu dữ liệu |
| `src/giao-dien/` | Màn hình |

## Các mức đang dùng

Tính từ kỳ 1/2026. Các mức được tra chéo qua công cụ tìm kiếm ngày 25/12/2026, **chưa đọc trực tiếp văn bản gốc**. Người phụ trách cần đối chiếu trước lần chốt lương đầu tiên.

| Mức | Giá trị | Căn cứ |
|---|---|---|
| Biểu thuế tháng | 5% đến 10tr, 10% đến 30tr, 20% đến 60tr, 30% đến 100tr, 35% phần còn lại | Điều 9 Luật 109/2025/QH15 |
| Giảm trừ | 15,5tr bản thân, 6,2tr mỗi người phụ thuộc | Luật 109/2025/QH15 |
| Nhân viên đóng | BHXH 8%, BHYT 1,5%, BHTN 1% | Tỷ lệ chung năm 2026 |
| Công ty đóng | 21,5% bảo hiểm, 2% kinh phí công đoàn (tắt được) | Tỷ lệ chung năm 2026 |
| Trần BHXH, BHYT | 46,8tr đến hết 6/2026, 50,6tr từ 7/2026 | 20 lần mức tham chiếu, Nghị định 161/2026/NĐ-CP |
| Trần BHTN | 20 lần lương tối thiểu vùng | Điều 34 Luật Việc làm 74/2025/QH15 |
| Lương tối thiểu vùng I đến IV | 5,31 / 4,73 / 4,14 / 3,70tr; từ 1/2027 là 5,70 / 5,08 / 4,45 / 4,04tr | Nghị định 293/2025, 399/2026/NĐ-CP |
| Hợp đồng dưới 3 tháng | Khấu trừ 10% khi chi trả từ 5tr (trước 7/2026 là 2tr) | Điều 50 Nghị định 253/2026/NĐ-CP |
| Nghỉ không lương từ 14 ngày | Tháng đó không đóng bảo hiểm | Luật BHXH 2024, Luật Việc làm 2025 |

Các nguồn chưa thống nhất ngưỡng 5 triệu áp dụng từ 1/1 hay 1/7/2026. Ứng dụng đang dùng mốc 1/7/2026.

## Chưa có

- Tự tính tiền làm thêm giờ. Hiện nhập số tiền vào cột phụ cấp miễn thuế, phần vượt mức luật cho phép nhập vào cột chịu thuế.
- Quyết toán thuế năm, người nước ngoài, cá nhân không cư trú, người hưởng lương hưu.
- Nhiều người cùng làm trên một bảng lương.
- Gửi phiếu lương tự động qua email hoặc Zalo.
