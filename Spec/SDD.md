# Software Design Document (SDD) - ChatSphere Architecture

## 1. Kiến trúc hệ thống
Hệ thống theo mô hình **Client-Server Decoupled**:
*   **Frontend:** Angular (SPA) - Quản lý State bằng RxJS.
*   **Backend:** Spring Boot (Stateless REST API + Stateful WebSocket).
*   **Storage:** MySQL (Dữ liệu quan hệ), Minio (Dữ liệu khối - Object Storage).

## 2. Thiết kế Cơ sở dữ liệu (ERD)
### Bảng `users`
*   `id` (PK), `username`, `password` (hashed), `full_name`, `avatar_url`, `last_online`.

### Bảng `friends`
*   `user_id`, `friend_id`, `status` (ACTIVE/BLOCK).

### Bảng `groups`
*   `id` (PK), `group_name`, `admin_id` (FK to users), `created_at`.

### Bảng `group_members`
*   `group_id`, `user_id`, `joined_at`.

### Bảng `messages`
*   `id` (PK), `sender_id`, `receiver_id` (nullable), `group_id` (nullable), `content`, `type` (TEXT/FILE/IMAGE), `file_url`, `is_read`, `created_at`.

## 3. Danh sách API (Cơ bản)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| POST | `/api/auth/login` | Trả về JWT |
| GET | `/api/users/online` | Lấy danh sách user online |
| GET | `/api/messages/{partnerId}` | Lấy lịch sử chat (Pageable) |
| POST | `/api/files/upload` | Upload file lên Minio |

## 4. Cấu trúc thư mục (Backend)
```text
com.chatsphere
├── config (Security, WebSocket, MinioConfig)
├── controller (RestControllers)
├── dto (Request/Response Objects)
├── model (JPA Entities)
├── repository (Spring Data JPA)
├── service (Business Logic)
└── websocket (Handlers & Interceptors)

## 5. Cấu trúc thư mục (Frontend)
```text
src/app
├── core (Interceptors, Guards, Authentication)
├── data (Models, Services)
├── modules
│   ├── auth (Login/Register)
│   ├── chat (ChatWindow, Sidebar, MessageList)
└── shared (Components, Pipes, Directives)
```

## 6. Danh sách API (Cơ bản)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| POST | `/api/auth/login` | Trả về JWT |
| GET | `/api/users/online` | Lấy danh sách user online |
| GET | `/api/messages/{partnerId}` | Lấy lịch sử chat (Pageable) |
| POST | `/api/files/upload` | Upload file lên Minio |