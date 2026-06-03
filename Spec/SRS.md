# Software Requirement Specification (SRS) - ChatSphere

## 1. Luồng nghiệp vụ chính (User Flow)
1.  **Đăng ký/Đăng nhập:** Người dùng nhập thông tin -> Backend xác thực -> Trả về JWT Token.
2.  **Kết nối Real-time:** Client thiết lập kết nối WebSocket (Stomp) kèm JWT để xác thực.
3.  **Gửi tin nhắn:**
    *   Nếu là text: Gửi trực tiếp qua WebSocket.
    *   Nếu là File/Hình ảnh: Upload lên Minio qua REST API -> Lấy URL -> Gửi URL qua WebSocket.
4.  **Nhóm chat:** Admin gửi yêu cầu xóa -> Server cập nhật DB -> Gửi thông báo WebSocket tới thành viên bị xóa để ngắt kết nối khỏi kênh nhóm.

## 2. Chức năng chi tiết
### 2.1. Quản lý kết nối
*   Hệ thống phải theo dõi sự kiện `SessionConnectEvent` và `SessionDisconnectEvent` để cập nhật trạng thái Online/Offline vào Redis hoặc DB.

### 2.2. Xử lý tin nhắn (Messaging)
*   **Typing Indicator:** Gửi sự kiện nhỏ qua WebSocket khi user gõ phím, tự động biến mất sau 3 giây nếu không có input mới.
*   **Read Receipt:** Khi user mở cửa sổ chat, gửi event "READ" kèm ID tin nhắn cuối cùng về server.

### 2.3. Quản lý file (Minio Integration)
*   Hỗ trợ định dạng: .jpg, .png, .gif, .pdf, .docx, .zip.
*   Dung lượng tối đa: 20MB/file.

## 3. Ràng buộc hệ thống
*   **Bảo mật:** Mọi request (trừ login/register) phải kèm Header `Authorization: Bearer <JWT>`.
*   **Toàn vẹn dữ liệu:** Tin nhắn nhóm của người dùng mới phải được lọc theo `join_date`.