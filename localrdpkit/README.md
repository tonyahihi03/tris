# LocalRDPKit

Cho phép nhiều tài khoản Windows chạy cùng lúc trên **một máy**, mỗi tài khoản trong một cửa sổ Remote Desktop riêng.

Đây là bản sửa từ [RDPWrapKit](https://github.com/cpdx4/RDPWrapKit) (mã nguồn mở, Apache 2.0). Phần tự thêm chứng chỉ "trusted" và các phần làm yếu bảo mật Windows đã được bỏ. Danh sách đầy đủ ở [CHANGES.md](CHANGES.md).

## Cách cài

1. Mở `LocalRDPKit-Setup.exe`. Windows sẽ hỏi quyền quản trị. File không có chữ ký số nên SmartScreen có thể cảnh báo.
2. Giữ nguyên lựa chọn có sẵn, bấm **Next**.
3. Đặt tên và mật khẩu (từ 8 ký tự) cho tài khoản mới, bấm **Next** tới hết.
4. Mở biểu tượng mới trên Desktop để vào tài khoản đó. Nếu Windows cảnh báo, kiểm tra địa chỉ là `127.0.0.2` (chính máy bạn) rồi tiếp tục.

## Cách gỡ

Gỡ trong **Settings > Apps**, hoặc mở lại file cài và chọn **Uninstall**. Cài đặt Windows cũ sẽ được trả lại. Tài khoản đã tạo vẫn còn; muốn xóa thì mở file cài và chọn **Remove user accounts** trước khi gỡ.

## Cần biết trước

- TermWrap thay đổi dịch vụ Remote Desktop trong bộ nhớ để mở nhiều phiên. Việc này có thể trái điều khoản sử dụng của Microsoft, và vài phần mềm diệt virus có thể báo động.
- Bản cập nhật Windows có thể làm TermWrap ngừng chạy cho tới khi có bản TermWrap mới.
- Máy khác trong mạng không kết nối được vào. Đây là cố ý.

## Đã kiểm tra gì

Mỗi lần mã nguồn thay đổi, GitHub tự build rồi cài, kiểm tra và gỡ trên Windows Server 2022 và 2025 (xem `tests/windows-test.ps1`). Chưa kiểm tra trên Windows 10/11 Home hoặc Pro thật.

## Tự build

Cần Windows và Inno Setup 6.5.2 trở lên. Chạy `build.bat`, file cài nằm trong thư mục `output`.
