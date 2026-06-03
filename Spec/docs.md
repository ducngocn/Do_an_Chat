# Đề bài

## Table of Contents
- [I. Các đề tài xây dựng ứng dụng đa nền tảng](#i-các-đề-tài-xây-dựng-ứng-dụng-đa-nền-tảng)
  - [1. Chat](#1-chat)
- [Deadline](#deadline)
- [Phần bổ sung (deadline 12h trưa mai)](#phần-bổ-sung-deadline-12h-trưa-mai)
- [Figma](#figma)
- [Chức năng triển khai](#triển-khai)
  - [1. Tài khoản](#1-tài-khoản)
  - [2. Hồ sơ cá nhân](#2-hồ-sơ-cá-nhân)
  - [3. Bạn bè](#3-bạn-bè)
  - [4. Chat cá nhân](#4-chat-cá-nhân)
  - [5. Nhóm chat](#5-nhóm-chat)
  - [6. Trạng thái hoạt động](#6-trạng-thái-hoạt-động)
  - [7. Thông báo](#7-thông-báo)
  - [8. Tìm kiếm](#8-tìm-kiếm)
- [UI](#ui)
  - [1. Màn hình xác thực](#1-màn-hình-xác-thực-2-3-ui)
  - [2. Màn hình chính](#2-màn-hình-chính-home--chat-list)
  - [3. Màn hình chat](#3-màn-hình-chat)
  - [4. Bạn bè](#4-bạn-bè)
  - [5. Nhóm](#5-nhóm)
  - [6. Tìm kiếm](#6-tìm-kiếm)
  - [7. Hồ sơ cá nhân](#7-hồ-sơ-cá-nhân)
  - [8. Thông báo](#8-thông-báo-optional)

- [UseCase](#UC)
---

## I. Các đề tài xây dựng ứng dụng đa nền tảng

### 1. Chat

Xây dựng web chat dạng client-server cho phép nhắn tin giao tiếp giữa người dùng 1-1, hoặc nhóm.

#### Tối thiểu
- Đăng nhập
- Đăng ký
- Lấy danh sách user đang online
- Gửi và nhận tin nhắn với một user khác

#### Nâng cao
- Danh sách bạn bè
- Chat nhóm

#### Công nghệ sử dụng
- `Client`: Angular
- `Server`: JPA, WebSocket, MySQL, Spring Boot

---

## Deadline
- Nam, Đức, Lâm: 12h đêm thứ 2 hoàn thiện giao diện

### Phân công
- Đức: Phần 2  
- Nam: Phần 1, 6 → 8  
- Lâm: Phần 3 → 5  

---

## Phần bổ sung (deadline 12h trưa mai)

### Phần 1: Bin
- Đăng xuất
- Xem thông tin cá nhân của người khác
- Cập nhật thông tin cá nhân

### Phần 7: Bin
- Giao diện sửa profile

### Phần 3: Nam
- Giao diện khi chưa nhắn gì (chưa kết bạn)
- Giao diện khi chưa nhắn gì (đã kết bạn)

### Phần 4: Lâm
- Danh sách lời mời kết bạn
- Danh sách người chưa kết bạn
- Thêm logic xử lý

### Phần 5: Đức
- Giao diện thêm / xoá thành viên
- Xem danh sách thành viên nhóm

> Lưu ý:  
> Các phần này thuộc UI, mỗi phần có số lượng màn hình khác nhau (1–2 UI)

---

## Figma
https://www.figma.com/design/UqTLVctJhLO8ICESf5tSAv/Untitled?node-id=0-1&p=f&t=vHilGsjvffhYoJxH-0

---

# Chức năng triển khai

## 1. Tài khoản
- Đăng ký tài khoản
- Đăng nhập
- Đăng xuất

## 2. Hồ sơ cá nhân
- Xem thông tin cá nhân
- Cập nhật thông tin

## 3. Bạn bè
- Tìm kiếm người dùng
- Gửi lời mời kết bạn
- Chấp nhận / từ chối
- Xem danh sách bạn bè
- Xoá bạn bè

## 4. Chat cá nhân
- Gửi tin nhắn
- Nhận tin nhắn
- Xem lịch sử tin nhắn
- Xoá cuộc trò chuyện
- Trạng thái tin nhắn

## 5. Nhóm chat
- Tạo nhóm
- Gửi tin nhắn
- Thêm / xoá thành viên
- Rời nhóm
- Xem danh sách thành viên

## 6. Trạng thái hoạt động
- Xem user online
- Trạng thái online/offline

## 7. Thông báo
- Tin nhắn mới
- Lời mời kết bạn
- Thêm vào nhóm

## 8. Tìm kiếm
- Tìm user
- Tìm cuộc trò chuyện

---

# UI

## 1. Màn hình xác thực (2–3 UI)
- Đăng nhập
- Đăng ký
- Quên mật khẩu

---

## 2. Màn hình chính (Home / Chat list)
- Danh sách chat
- Hiển thị user / nhóm
- Search

---

## 3. Màn hình chat
- Chat 1-1
- Chat nhóm
- Trạng thái chưa có tin nhắn

---

## 4. Bạn bè
- Danh sách bạn bè
- Danh sách nhóm
- Lời mời kết bạn

---

## 5. Nhóm
- Tạo nhóm
- Quản lý thành viên

---

## 6. Tìm kiếm
- Tìm user
- Tìm chat

---

## 7. Hồ sơ cá nhân
- Xem / sửa profile

---

## 8. Thông báo (optional)
- Danh sách thông báo

# UC

