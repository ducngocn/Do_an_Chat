# Hướng dẫn khởi động hệ thống ChatSphere

Dưới đây là các bước để khởi động toàn bộ hệ thống sau khi máy ảo được bật. Bạn nên mở **3 cửa sổ Terminal (SSH)** riêng biệt để chạy các lệnh này.

---

### 1. Khởi động Hạ tầng (Docker)
Lệnh này bật các dịch vụ nền: Database (MySQL), Cache (Redis) và Object Storage (MinIO).

```bash
cd ~/Do_An_chat
docker compose up -d
```
> **Lưu ý:** Chờ khoảng 10-20 giây để các container ở trạng thái `healthy`.

---

### 2. Khởi động Backend (Spring Boot)
Lệnh này chạy logic nghiệp vụ và các cổng kết nối WebSocket/API.

```bash
cd ~/Do_An_chat/backend
mvn spring-boot:run
```
> **Lưu ý:** Chờ đến khi thấy dòng chữ: `Started ChatSphereApplication in ... seconds`.

---

### 3. Khởi động Frontend (Angular)
Lệnh này chạy giao diện người dùng và cấu hình Proxy để gọi lên Backend.

```bash
cd ~/Do_An_chat/frontend
npx ng serve --host 0.0.0.0 --proxy-config proxy.conf.json
```
> **Lưu ý:** Chờ đến khi thấy dòng chữ: `Compiled successfully`.

---

### 🚀 Truy cập ứng dụng
Sau khi cả 3 bước trên đã sẵn sàng, bạn mở trình duyệt trên máy Windows và truy cập:

- **Giao diện Chat**: [http://192.168.68.154:4200](http://192.168.68.154:4200)
- **Quản lý MinIO (File)**: [http://192.168.68.154:9001](http://192.168.68.154:9001) (User/Pass: `minioadmin` / `minioadmin`)
- **API Swagger (Nếu cần)**: [http://192.168.68.154:8080/swagger-ui.html](http://192.168.68.154:8080/swagger-ui.html)
