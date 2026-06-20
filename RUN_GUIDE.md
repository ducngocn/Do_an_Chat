# Hướng dẫn khởi động hệ thống ChatSphere

Dưới đây là các bước để khởi động toàn bộ hệ thống sau khi máy ảo được bật. Bạn nên mở **3 cửa sổ Terminal (SSH)** riêng biệt để chạy các lệnh này.

---

### 1. Khởi động Hạ tầng Cache & Storage (Docker)
Lệnh này bật các dịch vụ nền: Cache (Redis) và Object Storage (MinIO) trên máy `154`.
*(Lưu ý: Database chính PostgreSQL và giao diện pgAdmin4 đang được chạy độc lập trên máy chủ `150` nên không cần bật ở đây).*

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
npm install
npm install -D @types/sockjs-client
npx ng serve --host 0.0.0.0 --disable-host-check --proxy-config proxy.conf.json
```
> **Lưu ý:** Chờ đến khi thấy dòng chữ: `Compiled successfully`.

---

### 🚀 Truy cập ứng dụng
Sau khi cả 3 bước trên đã sẵn sàng, bạn mở trình duyệt trên máy Windows và truy cập:

- **Giao diện Chat**: [http://192.168.68.154:4200](http://192.168.68.154:4200)
- **Quản lý Database (pgAdmin4)**: [http://192.168.68.150:8080](http://192.168.68.150:8080) (User/Pass: `admin@chatsphere.com` / `admin`)
- **Quản lý MinIO (File)**: [http://192.168.68.154:9000](http://192.168.68.154:9000) (User/Pass: `admin` / `admin123`)
- **API Swagger (Nếu cần)**: [http://192.168.68.154:8080/swagger-ui.html](http://192.168.68.154:8080/swagger-ui.html)

---

### 🌐 Cách máy tính khác trong mạng LAN truy cập vào
Sau khi hệ thống trên máy `.154` đã chạy thành công, các máy tính/điện thoại khác trong cùng mạng nội bộ (cùng Wi-Fi/LAN) có thể sử dụng hệ thống như sau:

1. **Từ máy khách (ví dụ máy tính khác, điện thoại)**, mở trình duyệt web (Chrome, Safari, Edge...).
2. Truy cập thẳng vào địa chỉ IP của máy chủ kèm theo cổng `4200`:
   👉 **`http://192.168.68.154:4200`**
3. Bạn có thể mở ứng dụng trên nhiều thiết bị khác nhau, tạo nhiều tài khoản và nhắn tin qua lại với nhau một cách hoàn toàn bình thường.
