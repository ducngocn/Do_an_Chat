# Changelog: Chuyển đổi Kiến trúc Hệ thống Database sang PostgreSQL Độc Lập

**Ngày thực hiện:** 19/06/2026
**Mục tiêu:** Tách biệt Database ra khỏi App Server (192.168.68.154), chuyển Database lên một Server ảo hóa riêng biệt (192.168.68.150) và thay thế MySQL bằng PostgreSQL để tối ưu và sử dụng giao diện quản lý tốt hơn.

---

## 1. Thay đổi Kiến trúc Hạ tầng (Infrastructure)

*   **Tách biệt Database Server:** Thay vì chạy DB chung với App Server trên máy ảo `.154`, Database đã được cài đặt độc lập trên máy ảo Ubuntu `.150`. Mô hình chuyển sang dạng Microservices tách biệt hoàn toàn.
*   **Chuyển đổi Engine:** Loại bỏ hoàn toàn MySQL và Adminer. Thay thế bằng hệ quản trị CSDL **PostgreSQL 14/16** mạnh mẽ hơn.
*   **Giao diện Quản lý (UI):** Triển khai **pgAdmin4** bằng Docker trên Server `.150` để thay thế cho giao diện Adminer cũ.
    *   **Truy cập:** `http://192.168.68.150:8080`
    *   **Tài khoản UI:** `admin@chatsphere.com` / `admin`
    *   **Tài khoản DB (PostgreSQL):** `admin` / `admin` (Host: 192.168.68.150, Port: 5432)
*   **Mạng lưới (Network):** Mở port `5432` (cho PostgreSQL) và port `8080` (cho giao diện pgAdmin4) thông qua UFW firewall trên máy `150`.

## 2. Thay đổi Mã nguồn Backend (Spring Boot)

Mã nguồn tại thư mục `backend` đã được tinh chỉnh lại 100% để tương thích với PostgreSQL:

*   **`pom.xml`**: 
    *   Xóa bỏ thư viện `mysql-connector-j`.
    *   Thêm mới thư viện `org.postgresql:postgresql`.
*   **`application.yml`**:
    *   Sửa `spring.datasource.url` trỏ về IP của máy ảo Database: `jdbc:postgresql://192.168.68.150:5432/chatsphere`.
    *   Cập nhật `username`/`password` thành `admin`/`admin`.
    *   Cập nhật `driver-class-name` thành `org.postgresql.Driver`.
    *   Cập nhật `spring.jpa.properties.hibernate.dialect` thành `org.hibernate.dialect.PostgreSQLDialect`.
*   **`schema.sql`**:
    *   Chuyển đổi cú pháp MySQL đặc thù sang chuẩn PostgreSQL.
    *   Thay đổi toàn bộ định nghĩa khóa chính từ `BIGINT AUTO_INCREMENT` thành `BIGSERIAL`.
    *   Sửa cú pháp tên bảng trùng từ khóa từ dấu backtick (`groups`) thành dấu nháy kép (`"groups"`).

## 3. Quy trình Deploy (Dành cho Dev)

1.  Dữ liệu hiện tại sẽ bắt đầu lại từ đầu (Clean Slate). Khi ứng dụng Backend khởi động lần đầu, Spring Boot sẽ kết nối sang máy `150` và tự động tạo lại cấu trúc các bảng (`users`, `messages`, `friends`, `groups`,...).
2.  Sau khi sửa code trên máy Windows cục bộ, sử dụng lệnh `scp` để đẩy toàn bộ code sang máy App Server (`154`):
    ```bash
    scp -r * ducnn@192.168.68.154:~/Do_An_chat/
    ```
3.  Truy cập máy `154`, di chuyển vào thư mục `backend` và khởi động dịch vụ:
    ```bash
    mvn clean spring-boot:run
    ```
