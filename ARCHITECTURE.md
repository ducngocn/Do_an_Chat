# Tài liệu Kiến trúc Hệ thống ChatSphere

Tài liệu này giải thích cách các thành phần trong hệ thống kết nối và vận hành các chức năng cốt lõi.

## 1. Tổng quan Công nghệ (Tech Stack)
- **Frontend**: Angular 17 (Giao diện người dùng, xử lý logic phía client).
- **Backend**: Spring Boot 3 (Xử lý logic nghiệp vụ, quản lý kết nối).
- **Database**: MySQL (Lưu trữ lâu dài người dùng, tin nhắn).
- **Cache/Real-time**: Redis (Xử lý trạng thái Online/Offline nhanh).
- **Storage**: MinIO (Lưu trữ file, hình ảnh - Object Storage).
- **Giao thức**: 
    - **REST API**: Dùng cho Đăng nhập, Đăng ký, Tải lịch sử chat.
    - **WebSocket (STOMP)**: Dùng cho nhắn tin Real-time, báo Online/Offline, báo đang soạn thảo (Typing).

---

## 2. Luồng xử lý Tin nhắn Real-time (P2P & Group)
Đây là "linh hồn" của ứng dụng, hoạt động theo mô hình **Pub/Sub (Publish/Subscribe)**:

1. **Gửi**: Khi bạn nhấn gửi, Frontend không gọi API mà đẩy một "Message Frame" qua ống dẫn WebSocket tới Backend (`/app/chat.private`).
2. **Xử lý & Lưu**: Backend nhận được, ngay lập tức dùng `ChatService` để lưu vào MySQL. Việc lưu vào DB trước khi gửi giúp đảm bảo tin nhắn không bao giờ bị mất.
3. **Phát tán (Broadcast)**: 
    - Backend xác định người nhận đang ở đâu (Session nào).
    - Dùng `messagingTemplate.convertAndSendToUser` để đẩy tin nhắn xuống đúng "inbox" của người nhận qua WebSocket.
    - **Echo**: Backend cũng gửi ngược lại một bản sao cho người gửi để Frontend tự cập nhật màn hình mà không cần reload.

---

## 3. Quản lý trạng thái Online/Offline (Presence)
Chức năng này được xử lý tự động dựa trên kết nối vật lý của người dùng:

- **Khi kết nối (Connect)**: Backend có một `WebSocketEventListener`. Khi thấy một Session WebSocket mới được thiết lập, nó sẽ lấy Username từ JWT, cập nhật trạng thái `online = true` vào DB (hoặc Redis) và gửi một thông báo tới toàn bộ hệ thống qua topic `/topic/presence`.
- **Khi ngắt kết nối (Disconnect)**: Khi người dùng tắt trình duyệt hoặc mất mạng, Session WebSocket sẽ đứt. Backend bắt được sự kiện này, cập nhật `online = false` và tiếp tục thông báo cho mọi người biết người đó đã Offline.
- **Frontend**: Luôn lắng nghe ở topic `/topic/presence`. Chỉ cần thấy có thông báo "User A vừa Online", nó sẽ cập nhật cái chấm xanh trên giao diện ngay lập tức.

---

## 4. Lưu trữ Dữ liệu (Database & Storage)

### MySQL (Dữ liệu quan hệ)
- **Bảng `users`**: Lưu thông tin cá nhân, mật khẩu (đã mã hóa) và trạng thái online.
- **Bảng `messages`**: Lưu nội dung chat, ID người gửi/nhận, thời gian và link ảnh (nếu có).
- **Bảng `groups` & `group_members`**: Quản lý các nhóm và thành viên trong nhóm.

### MinIO (Dữ liệu file)
- Thay vì lưu ảnh trực tiếp vào DB (làm DB nặng và chậm), hệ thống chỉ lưu **đường dẫn (URL)** vào DB.
- File vật lý được đẩy lên MinIO. Khi Frontend cần hiển thị, nó chỉ việc dùng URL đó để tải ảnh từ MinIO về.

---

## 5. Bảo mật (Security)
- **JWT (JSON Web Token)**: Khi đăng nhập xong, bạn nhận được một chuỗi mã hóa.
- Mỗi khi gọi API hoặc kết nối WebSocket, Frontend đều phải gửi kèm chuỗi này ở Header (`Authorization: Bearer ...`).
- Backend có một bộ lọc (Interceptor) để kiểm tra: "Token này có đúng không? Có bị sửa đổi không?". Nếu hợp lệ mới cho phép nhắn tin.

---

## 6. Tại sao tin nhắn hiện lên ngay mà không cần Reload?
Đó là nhờ sự kết hợp giữa **WebSocket** và **Angular Zone**:
- WebSocket giữ cho đường ống luôn mở.
- Khi có tin nhắn chạy qua ống, Angular bắt lấy và đưa vào mảng `messages`.
- Nhờ `NgZone` và `ChangeDetectorRef`, Angular biết được dữ liệu đã thay đổi và vẽ lại giao diện chỉ trong vài mili giây.
