# Sổ thử nghiệm nước

Web nhập số liệu cho 9 chỉ tiêu, nối với Google Sheet danh sách mẫu.

| Kiểu | Chỉ tiêu |
| --- | --- |
| Chuẩn độ | Cl⁻, Cl₂, độ cứng |
| Đo UV-VIS | S²⁻, SO₄²⁻, chất hoạt động bề mặt, phenol, F⁻ |
| Đếm ống MPN | Coliform |

Ô checkbox chưa tích: mẫu hiện trên web. Ô đã tích: mẫu không hiện nữa. Ô trống: không yêu cầu chỉ tiêu đó.

## Nối với Google Sheet (làm một lần)

1. Mở [script.google.com](https://script.google.com) bằng tài khoản sửa được Google Sheet, chọn **Dự án mới**. Không dán vào script có sẵn trong Sheet.
2. Xoá hàm mẫu, dán toàn bộ `apps-script/Code.gs`, điền `SHEET_ID` và `FOLDER_ID` rồi lưu.
3. Chọn hàm `caiDat`, bấm **Chạy** và cấp quyền. Mã truy cập hiện ở **Nhật ký thực thi**.
4. Chọn **Triển khai > Tùy chọn triển khai mới > Ứng dụng web**. Thực thi bằng: **Tôi**. Người có quyền truy cập: **Bất kỳ ai**. Sao chép URL kết thúc bằng `/exec`.
5. Trên web bấm **Kết nối**, dán URL và mã truy cập. Muốn mọi máy có sẵn URL thì dán vào `assets/config.js`; mỗi máy vẫn phải nhập mã.

Không ghi mã truy cập vào repo. Đổi mã bằng cách chạy hàm `doiMa`.

## Kết quả lưu ở đâu

Mỗi chỉ tiêu có một sheet `KQ …` trong cùng file, tự tạo ở lần lưu đầu tiên. Số đang nhập dở nằm trong trình duyệt của máy đó.

## BBXLM và BCTN

Mỗi chỉ tiêu có thẻ **BBXLM** và **BCTN** dựng theo biểu mẫu của phòng thí nghiệm (`assets/bieu-mau.js`). Phenol chưa có biểu mẫu. Bấm **Xuất Excel** hoặc **Xuất PDF** để tải một file gồm cả hai phiếu.

**Lưu nháp** và phiếu của mẻ đã hoàn thành nằm ở thẻ **Đã lưu**, chỉ trên trình duyệt đang dùng.

## Sửa cấu hình

`assets/chitieu.js` chứa thể tích mặc định, MDL, LOQ, tiêu chí QC và đường chuẩn. `kiem-tra.html` đối chiếu công thức với số trong file BCTN; mở lại trang này sau mỗi lần sửa.
