# Kế hoạch Hiện thực: Thông báo tin nhắn chưa đọc (Unread Message Indicator)

Tính năng này sẽ giúp hệ thống đánh dấu các cuộc trò chuyện có tin nhắn chưa đọc bằng cách **In đậm tên** và **Đẩy người gửi lên đầu danh sách**. Trạng thái này sẽ được lưu ở Backend để đảm bảo **khi F5 trang web vẫn giữ nguyên** cho đến khi người dùng chủ động bấm vào xem.

## ⛔ User Review Required

> [!WARNING]
> Vì yêu cầu giữ trạng thái kể cả khi F5, chúng ta bắt buộc phải sửa đổi cả tầng Backend (Java Spring Boot) và Database Query để tính toán số tin nhắn chưa đọc. Quá trình này sẽ bao gồm việc khởi động lại Backend sau khi sửa code. Bạn hãy xem xét và duyệt kế hoạch này nhé.

## 📝 Proposed Changes

---

### 1. Backend (Java Spring Boot)

*   **`MessageRepository.java`**:
    *   Thêm một `@Query` mới: Lấy danh sách các `sender_id` đã gửi tin nhắn cho `currentUserId` nhưng `is_read = false`.
*   **`UserResponse.java` (DTO)**:
    *   Thêm thuộc tính `private boolean hasUnread;`.
*   **`UserService.java`**:
    *   Cập nhật hàm `getAllUsers(Long currentUserId)`: Tích hợp logic gọi Repository để lấy danh sách Unread.
    *   Cập nhật logic sắp xếp (Sort): Người có `hasUnread = true` sẽ tự động được đẩy lên đầu danh sách, sau đó mới đến những người đang Online.

---

### 2. Frontend (Angular)

*   **`user.model.ts`**:
    *   Thêm thuộc tính `hasUnread?: boolean;`.
*   **`chat.component.ts`**:
    *   Trong `onNewMessage(msg)`: Nếu có tin nhắn mới đến từ người khác (không phải cuộc trò chuyện đang mở), đánh dấu `user.hasUnread = true` và sắp xếp (sort) lại danh sách `this.users` để đẩy người đó lên đầu.
    *   Trong `openUserChat(user)`: Đánh dấu `user.hasUnread = false` (vì người dùng đã bấm vào xem) và gọi `wsService.sendRead()` như hiện tại.
    *   Cập nhật hàm Polling `startUserPolling()` để đồng bộ trạng thái `hasUnread` do Backend trả về.
*   **`sidebar.component.html` & `sidebar.component.css`**:
    *   Thêm CSS class `unread-text` (font-weight: bold).
    *   Hiển thị chữ in đậm hoặc thêm dấu chấm đỏ (dot indicator) bên cạnh tên những user có `hasUnread == true`.

## 🧪 Verification Plan

1. Mở 2 trình duyệt với 2 tài khoản khác nhau.
2. Tài khoản A nhắn tin cho tài khoản B (trong lúc B đang không mở đoạn chat của A).
3. Kiểm tra Sidebar của B: Tên A phải được in đậm và nhảy lên vị trí số 1.
4. B bấm F5 tải lại trang: Tên A vẫn phải in đậm và đứng đầu.
5. B bấm vào tên A: Trạng thái in đậm biến mất, A trở lại vị trí bình thường (nếu có người khác unread).
