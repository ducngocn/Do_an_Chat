# ChatSphere - Real-time Messaging Platform

**Stack:** Spring Boot 3.2 · Angular 17 · MySQL 8 · Redis 7 · MinIO · WebSocket (STOMP)

---

## Yêu cầu trên máy ảo (VM)

| Phần mềm | Phiên bản | Ghi chú |
|---|---|---|
| Docker + Docker Compose | v24+ | Chạy MySQL, Redis, MinIO |
| Java JDK | 17+ | Chạy backend |
| Maven | 3.9+ | Build backend |
| Node.js + npm | 18+ | Chạy frontend |

## Cấu trúc thư mục

```
Do_An_chat/
├── docker-compose.yml        ← Hạ tầng: MySQL + Redis + MinIO
├── backend/                  ← Spring Boot application
│   ├── pom.xml
│   └── src/main/java/com/chatsphere/
│       ├── config/           ← SecurityConfig, WebSocketConfig, MinioConfig
│       ├── controller/       ← REST APIs
│       ├── dto/              ← Request/Response objects
│       ├── model/            ← JPA Entities
│       ├── repository/       ← Spring Data JPA
│       ├── security/         ← JWT util, filter, UserDetailsService
│       ├── service/          ← Business logic
│       └── websocket/        ← STOMP handlers, event listeners
└── frontend/                 ← Angular 17 SPA
    └── src/app/
        ├── core/             ← AuthInterceptor, AuthGuard
        ├── data/             ← Models, Services
        └── modules/
            ├── auth/         ← Login, Register
            └── chat/         ← ChatLayout, Sidebar, MessageList, ChatInput
```

---

## WebSocket Topics

| Direction | Destination | Mô tả |
|---|---|---|
| Client → Server | `/app/chat.private` | Gửi tin nhắn riêng |
| Client → Server | `/app/chat.group` | Gửi tin nhắn nhóm |
| Client → Server | `/app/chat.typing` | Báo đang gõ |
| Client → Server | `/app/chat.read` | Báo đã đọc |
| Server → Client | `/user/{id}/queue/messages` | Nhận tin nhắn riêng |
| Server → Client | `/topic/group.{id}` | Nhận tin nhắn nhóm |
| Server → Client | `/topic/presence` | Online/Offline broadcast |

---

## REST API

| Method | Endpoint | Mô tả |
|---|---|---|
| POST | `/api/auth/register` | Đăng ký tài khoản |
| POST | `/api/auth/login` | Đăng nhập, nhận JWT (7 ngày) |
| GET | `/api/users/online` | Danh sách users + trạng thái |
| GET | `/api/users/me` | Thông tin user hiện tại |
| GET | `/api/messages/{partnerId}?before={id}` | Lịch sử P2P (cursor-based) |
| GET | `/api/messages/groups/{groupId}?before={id}` | Lịch sử nhóm |
| POST | `/api/files/upload` | Upload file (max 20MB) |
| POST | `/api/groups` | Tạo nhóm |
| POST | `/api/groups/{id}/members/{userId}` | Thêm thành viên |
| DELETE | `/api/groups/{id}/members/{userId}` | Xóa thành viên (Admin only) |

---

## Lưu ý bảo mật
- Mọi request (trừ `/api/auth/*` và `/ws`) phải có header: `Authorization: Bearer <JWT>`
- File upload giới hạn: 20MB, định dạng `.jpg .png .gif .pdf .docx .zip`
- Thành viên nhóm mới chỉ xem được tin nhắn **sau** ngày gia nhập
