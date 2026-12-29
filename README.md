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
3. Chọn hàm `caiDat`, bấm **Chạy** và cấp quyền, gồm cả quyền gửi email.
4. Chọn **Triển khai > Tùy chọn triển khai mới > Ứng dụng web**. Thực thi bằng: **Tôi**. Người có quyền truy cập: **Bất kỳ ai**. Sao chép URL kết thúc bằng `/exec`.
5. Dán URL vào `assets/config.js`.

## Đăng nhập

Người dùng nhập email thuộc `TEN_MIEN` và có trong sheet **NGƯỜI DÙNG** (hàm `caiDat` tự tạo), nhận mã 6 số qua email rồi nhập mã. Mỗi máy giữ đăng nhập 30 ngày (`SO_NGAY`). Apps Script kiểm tra phiên đăng nhập ở mọi yêu cầu.

- Đăng xuất mọi máy: chạy hàm `dangXuatTatCa`.
- Xem ai đang đăng nhập: chạy hàm `xemDangNhap`.
- Cho một người vào: ghi email vào sheet **NGƯỜI DÙNG** và tích ô **ĐƯỢC VÀO**. Chặn: bỏ tích, có hiệu lực sau tối đa 1 phút.

Muốn ô checkbox tự hiện theo cột CT TỔNG HỢP: thêm tệp `apps-script/TuTaoO.gs` vào cùng dự án rồi chạy `caiTuTaoO` một lần.

Sau khi sửa `Code.gs`: **Triển khai > Quản lý các bản triển khai**, bấm bút chì, chọn **Phiên bản mới**, **Triển khai**. URL giữ nguyên.

## Hồ sơ và chat

Mỗi tài khoản tự đặt tên và ảnh đại diện (sheet **HỒ SƠ**). Chat có một phòng chung và tin riêng giữa hai người (sheet **TIN NHẮN**); hai sheet tự tạo khi dùng lần đầu. Web chỉ trả tin riêng cho hai người trong cuộc, nhưng ai mở được Google Sheet đều đọc được mọi tin.

Ảnh gửi trong chat được thu nhỏ rồi lưu ở một file Google Sheet riêng tên **Ảnh chat - Sổ thử nghiệm nước**, tự tạo trong Drive của chủ dự án khi có ảnh đầu tiên (ID nằm ở thuộc tính tập lệnh `FILE_ANH`). Đừng xoá file này.

## Cài như ứng dụng

Bấm **Cài ứng dụng** trên web (hoặc trong Safari trên iPhone, iPad: **Chia sẻ > Thêm vào MH chính**). `sw.js` luôn lấy bản mới khi có mạng và mở bản đã tải khi mất mạng. Thêm trang hoặc file mới thì ghi vào danh sách `VO` trong `sw.js`.

## Trang tổng quan

Số lượng mẫu theo ngày, tháng, năm; tình trạng 9 chỉ tiêu; kết quả tổng hợp từng mã mẫu. Ngày nhận lấy theo thứ tự: cột **NGÀY NHẬN MẪU** trong Sheet (nếu có), 6 số đầu của mã mẫu (năm, tháng, ngày), ngày nhận đã nhập trên web.

## Giờ làm việc, task và note

Lưu ở hai sheet **CHẤM CÔNG** và **TASK NOTE**, tự tạo khi ghi mục đầu tiên. Khi mất mạng, mục mới được giữ trên máy và tự gửi khi mở lại web. Đừng sửa cột **ID**. Ai đăng nhập được đều xem và sửa được các mục này.

## Kết quả lưu ở đâu

Mỗi chỉ tiêu có một sheet `KQ …` trong cùng file, tự tạo ở lần lưu đầu tiên. Số đang nhập dở nằm trong trình duyệt của máy đó.

## BBXLM và BCTN

Mỗi chỉ tiêu có thẻ **BBXLM** và **BCTN** dựng theo biểu mẫu của phòng thí nghiệm (`assets/bieu-mau.js`). Phenol chưa có biểu mẫu. Bấm **Xuất Excel** hoặc **Xuất PDF** để tải một file gồm cả hai phiếu.

**Lưu nháp** và phiếu của mẻ đã hoàn thành nằm ở thẻ **Đã lưu**, dùng chung cho mọi máy qua sheet `ĐÃ LƯU` (tự tạo ở lần lưu đầu tiên; đừng sửa tay sheet này). Mất mạng thì bản lưu nằm trên máy và tự gửi khi có mạng. Hai máy cùng sửa một bản thì web giữ cả hai.

## Sửa cấu hình

`assets/chitieu.js` chứa thể tích mặc định, MDL, LOQ, tiêu chí QC và đường chuẩn. `kiem-tra.html` đối chiếu công thức với số trong file BCTN; mở lại trang này sau mỗi lần sửa.
