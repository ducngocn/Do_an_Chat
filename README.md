<div align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=timeGradient&height=200&section=header&text=ChatSphere&fontSize=60&animation=fadeIn" width="100%" />
</div>

<h3 align="center">Real-time Messaging Platform 💬</h3>

<div align="center">
  <img src="https://img.shields.io/badge/Spring_Boot-3.2-6DB33F?style=for-the-badge&logo=spring-boot&logoColor=white" alt="Spring Boot" />
  <img src="https://img.shields.io/badge/Angular-17-DD0031?style=for-the-badge&logo=angular&logoColor=white" alt="Angular" />
  <img src="https://img.shields.io/badge/MySQL-8-4479A1?style=for-the-badge&logo=mysql&logoColor=white" alt="MySQL" />
  <img src="https://img.shields.io/badge/Redis-7-DC382D?style=for-the-badge&logo=redis&logoColor=white" alt="Redis" />
  <img src="https://img.shields.io/badge/MinIO-S3-C7202C?style=for-the-badge&logo=minio&logoColor=white" alt="MinIO" />
  <img src="https://img.shields.io/badge/WebSocket-STOMP-000000?style=for-the-badge" alt="WebSocket" />
</div>

<br/>

> **ChatSphere** is a high-performance, real-time messaging platform designed with modern architecture. It supports private messaging, group chats, real-time typing indicators, read receipts, and file sharing (up to 20MB) powered by MinIO object storage.

---

## 🚀 Môi trường & Yêu cầu hệ thống (VM)

Để chạy dự án mượt mà trên môi trường ảo hóa (VM) hoặc Local, bạn cần chuẩn bị:

| Phần mềm | Phiên bản | Vai trò |
| :--- | :---: | :--- |
| **Docker & Compose** | `v24+` | Containerize MySQL, Redis, và MinIO |
| **Java JDK** | `17+` | Môi trường chạy Backend Spring Boot |
| **Maven** | `3.9+` | Quản lý dependencies & Build |
| **Node.js & npm** | `18+` | Chạy và build Frontend Angular |

---

## 📂 Cấu trúc mã nguồn

Dự án được phân chia rõ ràng theo mô hình Client - Server:

<details>
<summary><b>📁 Mở rộng để xem cấu trúc chi tiết</b></summary>

```text
Do_An_chat/
├── docker-compose.yml        ← Hạ tầng dịch vụ: MySQL + Redis + MinIO
├── backend/                  ← Spring Boot Application
│   ├── pom.xml
│   └── src/main/java/com/chatsphere/
│       ├── config/           ← Cấu hình Security, WebSocket, Minio
│       ├── controller/       ← REST APIs
│       ├── dto/              ← Request/Response Objects
│       ├── model/            ← JPA Entities
│       ├── repository/       ← Spring Data JPA Interfaces
│       ├── security/         ← Bảo mật JWT, Filter, UserDetailsService
│       ├── service/          ← Business Logic Layer
│       └── websocket/        ← STOMP Handlers, Event Listeners
└── frontend/                 ← Angular 17 SPA
    └── src/app/
        ├── core/             ← AuthInterceptor, Guards
        ├── data/             ← Models, Services gọi API
        └── modules/
            ├── auth/         ← Trang Login, Register
            └── chat/         ← Giao diện chính: Sidebar, MessageList, ChatInput
```
</details>

---

## ⚡ Giao thức WebSocket (STOMP)

Hệ thống sử dụng STOMP qua WebSocket để đảm bảo độ trễ thấp nhất cho các sự kiện theo thời gian thực.

### Subscriptions & Destinations

| Chiều | Endpoint | Mô tả |
| :--- | :--- | :--- |
| **Client → Server** | `/app/chat.private` | Gửi tin nhắn 1-1 |
| **Client → Server** | `/app/chat.group` | Gửi tin nhắn vào nhóm |
| **Client → Server** | `/app/chat.typing` | Phát tín hiệu đang gõ chữ... |
| **Client → Server** | `/app/chat.read` | Phát tín hiệu đã xem tin nhắn |
| **Server → Client** | `/user/{id}/queue/messages` | Nhận tin nhắn cá nhân |
| **Server → Client** | `/topic/group.{id}` | Nhận tin nhắn từ nhóm |
| **Server → Client** | `/topic/presence` | Broadcast trạng thái Online/Offline |

---

## 🔌 RESTful API Reference

### 🔐 Authentication & Users
- `POST` `/api/auth/register` — Đăng ký tài khoản mới.
- `POST` `/api/auth/login` — Đăng nhập, trả về JWT Token (hạn 7 ngày).
- `GET` `/api/users/online` — Lấy danh sách users và trạng thái hoạt động.
- `GET` `/api/users/me` — Lấy thông tin user hiện tại.

### ✉️ Messaging & Groups
- `GET` `/api/messages/{partnerId}?before={id}` — Tải lịch sử chat 1-1 (Cursor-based pagination).
- `GET` `/api/messages/groups/{groupId}?before={id}` — Tải lịch sử chat nhóm.
- `POST` `/api/groups` — Khởi tạo nhóm chat mới.
- `POST` `/api/groups/{id}/members/{userId}` — Thêm thành viên vào nhóm.
- `DELETE` `/api/groups/{id}/members/{userId}` — Khai trừ thành viên (Chỉ dành cho Admin).

### 📁 File Management
- `POST` `/api/files/upload` — Tải file đính kèm lên server (Max 20MB).

---

## 🛡️ Tiêu chuẩn Bảo mật

1. **Authentication (Xác thực):** Tất cả API (ngoại trừ `/api/auth/*` và kết nối `/ws`) đều yêu cầu header xác thực:
   ```http
   Authorization: Bearer <YOUR_JWT_TOKEN>
   ```
2. **File Upload Restrictions:** Hệ thống chỉ chấp nhận kích thước tối đa **20MB** với các định dạng an toàn: `.jpg, .png, .gif, .pdf, .docx, .zip`.
3. **Data Privacy (Quyền riêng tư):** Thành viên mới được thêm vào nhóm chat sẽ chỉ xem được các tin nhắn phát sinh **sau** thời điểm họ gia nhập.

<div align="center">
  <i>Được xây dựng và phát triển bởi <a href="https://github.com/ducngocn">Nguyễn Ngọc Đức</a></i>
</div>