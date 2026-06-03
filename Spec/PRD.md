# Product Requirement Document (PRD) - ChatSphere System

## 1. Thông tin dự án
*   **Tên dự án:** ChatSphere (Real-time Messaging Platform)
*   **Version:** 1.0.0
*   **Trạng thái:** Draft
*   **Product Manager:** Gemini AI & Nguyễn Ngọc Đức

## 2. Mục tiêu sản phẩm
Xây dựng một nền tảng trò chuyện trực tuyến thời gian thực, cho phép người dùng kết nối, gửi tin nhắn đa phương tiện và quản lý nhóm trò chuyện một cách mượt mà trên mọi thiết bị (Responsive).

## 3. Đối tượng người dùng
*   **Người dùng cá nhân:** Học sinh, sinh viên, nhân viên văn phòng có nhu cầu liên lạc nhanh.
*   **Quản trị viên nhóm:** Người điều phối các cuộc hội thoại tập thể.

## 4. Phạm vi tính năng
### 4.1. Tính năng tối thiểu (MVP)
*   **Xác thực:** Đăng ký, đăng nhập hệ thống bằng JWT.
*   **Trạng thái:** Xem danh sách người dùng đang online/offline.
*   **Chat đơn (P2P):** Gửi nhận tin nhắn văn bản, hình ảnh, file và emoji.
*   **Tương tác thời gian thực:** Hiển thị trạng thái "Đang gõ..." và "Đã xem".
*   **Lịch sử:** Lưu trữ hội thoại vĩnh viễn, tải dữ liệu theo kiểu Lazy Loading.

### 4.2. Tính năng nâng cao
*   **Danh sách bạn bè:** Ưu tiên hiển thị những người thường xuyên liên lạc (Cơ chế tự do).
*   **Nhóm chat:** 
    *   Tạo nhóm, thêm/xóa thành viên.
    *   Quyền Admin: Có quyền xóa thành viên khỏi nhóm.
    *   Bảo mật nội dung: Thành viên mới không được xem lịch sử tin nhắn trước thời điểm gia nhập.

## 5. Yêu cầu phi chức năng
*   **Tính đáp ứng (Responsive):** Hoạt động tốt trên Desktop, Tablet và Mobile.
*   **Tính thời gian thực:** Độ trễ tin nhắn dưới 500ms.
*   **Lưu trữ:** File và hình ảnh được quản lý tập trung qua Minio.