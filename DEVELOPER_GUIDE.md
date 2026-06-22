# 💬 ChatSphere - Hướng Dẫn Chạy & Cài Đặt (Local Environment)

Tài liệu này được tạo ra **dành riêng cho các bạn clone code về máy tính cá nhân (Windows, Mac, v.v...)** và muốn chạy thử dự án một cách nhanh chóng nhất mà không cần cài đặt mạng, đổi IP, hay động chạm vào cấu hình Server gốc (Production).

---

## 🛠️ Yêu cầu hệ thống (Prerequisites)
Trước khi bắt đầu, hãy đảm bảo máy tính của bạn đã cài đặt:
1. **[Git](https://git-scm.com/)**: Để tải mã nguồn.
2. **[Docker Desktop](https://www.docker.com/)**: Bắt buộc phải có để chạy tự động các dịch vụ ngầm (Database, Cache, Storage) mà không cần cài rườm rà.
3. **[Java JDK 17+](https://www.oracle.com/java/technologies/javase/jdk17-archive-downloads.html)** & **[Maven](https://maven.apache.org/)**: Để chạy Backend.
4. **[Node.js (v18+)](https://nodejs.org/)**: Để chạy giao diện Frontend.

---

## 🚀 Hướng dẫn Cài đặt & Chạy (3 Bước)

Hệ thống cung cấp sẵn các file cấu hình `local` chuyên biệt để chạy thử mà không ảnh hưởng tới code Server gốc (`.150` và `.154`).

### Bước 1: Khởi động Hạ tầng (Database & Storage)
Mở Terminal (hoặc PowerShell) tại thư mục gốc của dự án (`Do_An_Chat`) và chạy lệnh sau để sử dụng file cấu hình dành riêng cho máy tính cá nhân:
```bash
docker compose -f docker-compose.local.yml up -d
```
> **Lưu ý:** Lệnh này sẽ tự động tải và khởi chạy **PostgreSQL, pgAdmin4, Redis và MinIO** trên cổng `localhost`. Vui lòng chờ 10-20 giây để các container khởi động xong.

### Bước 2: Khởi động Backend (Spring Boot)
Mở cửa sổ Terminal thứ 2, di chuyển vào thư mục `backend` và chạy lệnh sau (chèn tham số `-Dspring.profiles.active=local` để ép Backend chọc vào `localhost`):
```bash
cd backend
mvn spring-boot:run -Dspring-boot.run.profiles=local
```
> Khi thấy dòng chữ `Started ChatSphereApplication`, nghĩa là Backend đã kết nối thành công vào Database cục bộ.

### Bước 3: Khởi động Frontend (Angular)
Mở cửa sổ Terminal thứ 3, di chuyển vào thư mục `frontend` và chạy lệnh tải thư viện + khởi động:
```bash
cd frontend
npm install
npx ng serve --host 0.0.0.0

```

---

## 🚀 Truy cập Hệ thống
Sau khi làm xong 3 bước trên, bạn có thể trải nghiệm toàn bộ hệ thống ngay trên máy tính của mình:

- **Giao diện Nhắn tin (Trang chính):** [http://localhost:4200](http://localhost:4200)
- **Quản lý Database (pgAdmin4):** [http://localhost:8081](http://localhost:8081)
  - Đăng nhập với tài khoản: `admin@chatsphere.com` / `admin`
  - *Để xem dữ liệu: Add New Server -> Connection Host: `chatsphere-postgres-local`, Username: `admin`, Password: `admin`.*
- **Quản lý File/Ảnh (MinIO):** [http://localhost:9001](http://localhost:9001)
  - Đăng nhập với tài khoản: `admin` / `admin123`
