# Kịch Bản & Tài Liệu Thông Đồ Án ChatSphere (Toàn Diện)

Tài liệu này là "bí kíp" toàn diện nhất để bạn đi thông đồ án. Nó bao gồm 2 phần chính: **Phần 1** giải thích tổng quan về kiến trúc hệ thống, công nghệ, và cách các thành phần lưu trữ/kết nối với nhau. **Phần 2** đi sâu vào trích dẫn từng đoạn code của 9 tính năng cốt lõi.

---

## PHẦN 1: KIẾN TRÚC TỔNG QUAN & CÔNG NGHỆ BỀ NỀN

### 1.1. Công Nghệ Sử Dụng (Tech Stack)
Hệ thống được thiết kế theo mô hình **Client-Server Decoupled** (Tách biệt hoàn toàn giao diện và xử lý logic):
*   **Frontend (Giao diện):** Sử dụng framework **Angular**. Quản lý luồng dữ liệu bất đồng bộ (Asynchronous) và State bằng thư viện **RxJS**.
*   **Backend (Xử lý Logic):** Sử dụng **Spring Boot (Java)**. Cung cấp **RESTful API** cho các tác vụ thông thường (như tải lịch sử tin nhắn, đăng nhập) và **Spring WebSockets (STOMP over SockJS)** cho tính năng chat Real-time (thời gian thực).
*   **Database Chính (Lưu dữ liệu có cấu trúc):** Hệ quản trị CSDL **PostgreSQL**. Dùng để lưu trữ toàn bộ text: danh sách Users, Groups, và nội dung Messages. Backend giao tiếp với DB thông qua ORM **Spring Data JPA**.
*   **Storage (Lưu trữ File/Ảnh nhị phân):** Sử dụng **MinIO** (Hệ thống Object Storage tương thích Amazon S3) chạy độc lập. Giúp lưu trữ toàn bộ ảnh đại diện, file đính kèm để giảm tải cho database chính.

### 1.2. Cách Các Thành Phần Kết Nối & Lưu Trữ Với Nhau
Nếu giáo viên hỏi: **"Hệ thống của em lưu DB như thế nào, luồng đi từ đâu đến đâu?"** bạn hãy bám theo mạch này:

1. **Luồng giao tiếp Client - Server:**
   - Dữ liệu đi từ Angular (Frontend) qua HTTP/REST cho các tác vụ lấy dữ liệu tĩnh, hoặc bay qua đường ống **WebSocket** (đã được xác thực bằng JWT) đối với tin nhắn gửi nhận liên tục.
   
2. **Luồng lưu Database (JPA):**
   - Khi Backend nhận được 1 gói tin (ví dụ tin nhắn mới), Controller sẽ chuyển xuống Service. 
   - Lớp Service tạo ra một Entity (ví dụ đối tượng `Message.java`), gọi lệnh `repository.save()`. 
   - Ngay lập tức, Spring Data JPA ngầm dịch đối tượng Java đó thành câu lệnh `INSERT INTO messages...` của SQL và đẩy vào **PostgreSQL**.

3. **Luồng lưu File (Sự kết hợp giữa MinIO & PostgreSQL) qua Backend Proxy:**
   - Khi User gửi ảnh, tấm ảnh (nhị phân) không chui vào PostgreSQL. Nó được đẩy lên Server **MinIO** thông qua Backend.
   - Để bảo mật và tránh lộ địa chỉ IP mạng nội bộ, Backend sẽ giấu MinIO đi và chỉ tạo ra 1 đường link tương đối (ví dụ: `/api/files/anh-123.jpg`).
   - Sau đó Backend lấy link nội bộ đó lưu vào cột `file_url` trong bảng `messages` trên **PostgreSQL**. 
   - Khi người dùng muốn xem ảnh, trình duyệt gọi vào Backend, Backend sẽ tự động lấy luồng dữ liệu (Stream) từ MinIO và trả về. Nhờ vậy kiến trúc được bảo mật tuyệt đối.

### 1.3. Thiết Kế Cơ Sở Dữ Liệu (Database Schema) & Ràng Buộc
Hệ thống sử dụng PostgreSQL với **5 bảng chính**. Dưới đây là chi tiết các trường (cột), Khóa chính (Primary Key - PK) và Khóa ngoại (Foreign Key - FK) cùng cách chúng liên kết với nhau.

#### Chi tiết cấu trúc 5 bảng:

**1. Bảng `users` (Lưu thông tin người dùng)**
- `id` (PK): Khóa chính, ID người dùng (kiểu số tự tăng BIGSERIAL).
- `username`: Tên đăng nhập (Ràng buộc UNIQUE - không được phép trùng).
- `password`: Mật khẩu (đã bị băm mã hóa).
- `full_name`: Tên hiển thị trên giao diện.
- `avatar_url`: Link ảnh đại diện (lấy từ kho MinIO).
- `last_online`: Lưu thời điểm online cuối cùng để hiển thị trạng thái hoạt động.

**2. Bảng `groups` (Lưu thông tin nhóm chat)**
- `id` (PK): Khóa chính, ID của nhóm chat.
- `group_name`: Tên nhóm chat.
- `admin_id` (FK): Khóa ngoại trỏ tới bảng `users(id)` (Dùng để phân quyền ai là Trưởng nhóm).
- `created_at`: Ngày tạo nhóm.

**3. Bảng `group_members` (Bảng trung gian: Ai đang ở trong Nhóm nào)**
Bảng này dùng để giải quyết quan hệ Nhiều-Nhiều (1 User tham gia nhiều Group, 1 Group có nhiều User).
- Khóa chính là **Khóa kép (Composite Key)** kết hợp giữa `group_id` và `user_id`.
- `group_id` (FK): Trỏ tới bảng `groups(id)`. Có ràng buộc `ON DELETE CASCADE` (Nếu 1 nhóm bị xóa, toàn bộ bản ghi thành viên thuộc nhóm đó trong bảng này tự động biến mất).
- `user_id` (FK): Trỏ tới bảng `users(id)`. 
- `joined_at`: Ngày tham gia nhóm.

**4. Bảng `friends` (Bảng trung gian: Quản lý bạn bè)**
- Khóa chính là **Khóa kép** kết hợp giữa `user_id` và `friend_id`.
- `user_id` (FK): Trỏ tới `users(id)` (Người gửi yêu cầu).
- `friend_id` (FK): Trỏ tới `users(id)` (Người nhận yêu cầu).
- `status`: Trạng thái bạn bè (ví dụ: ACTIVE). Có sử dụng `ON DELETE CASCADE`.

**5. Bảng `messages` (Lõi lưu trữ tin nhắn)**
Đây là bảng quan trọng nhất. Nó được thiết kế thông minh để gộp chung cả Chat Nhóm và Chat Cá Nhân vào 1 bảng duy nhất.
- `id` (PK): Khóa chính của tin nhắn.
- `sender_id` (FK): Trỏ tới `users(id)` (Ai là người gửi).
- `receiver_id` (FK): Trỏ tới `users(id)` (Người nhận tin nhắn riêng). *Nếu là chat nhóm thì cột này sẽ mang giá trị NULL.*
- `group_id` (FK): Trỏ tới `groups(id)` (Nhóm nhận tin nhắn). *Nếu là chat cá nhân thì cột này sẽ mang giá trị NULL.*
- `content`: Nội dung tin nhắn chữ (TEXT).
- `type`: Phân loại tin nhắn ('TEXT', 'FILE', 'IMAGE', 'SYSTEM').
- `file_url`: Nếu gửi file/ảnh, cột này sẽ chứa link nội bộ của Backend (Proxy).
- `is_read`: Đánh dấu "Đã xem" (TRUE/FALSE).
- *Lưu ý về Index*: Bảng này được đánh Index (Chỉ mục) cực mạnh cho cặp `(sender_id, receiver_id)` và `(group_id)` để tăng tốc độ truy xuất dữ liệu khi người dùng cuộn lịch sử chat lên trên (Lazy Loading).

---

🗣️ **Học thuộc lòng (Cách giải thích Database với thầy cô nếu bị hỏi lược đồ ERD/Schema):**
> *"Dạ thưa thầy cô, CSDL của em gồm 5 bảng được chuẩn hóa. Bảng `users` và `groups` là 2 bảng lõi. Để giải quyết bài toán Nhiều người - Nhiều nhóm, em tạo bảng trung gian là `group_members` nối bằng 2 Khóa ngoại. Ở bảng này em cài đặt sẵn ràng buộc `ON DELETE CASCADE` trực tiếp dưới Database, tức là nếu Xóa một nhóm thì DB sẽ tự động dọn sạch rác các dòng thành viên của nhóm đó đi luôn.*
> 
> *Đặc biệt nhất là bảng `messages`. Thay vì rườm rà tạo 2 bảng chat riêng và chat nhóm, em gộp chung vào một bảng và sử dụng linh hoạt 3 khóa ngoại là `sender_id`, `receiver_id` và `group_id`. Khi chat riêng (1-1) thì cột `group_id` bị bỏ trống (NULL), ngược lại khi chat nhóm thì cột `receiver_id` bị bỏ trống. Để tốc độ truy vấn vẫn giữ được ở mức siêu nhanh thì em đã đánh sẵn Index trên các khóa ngoại này rồi ạ."*

---

## PHẦN 2: TRÍCH DẪN CODE 9 TÍNH NĂNG CỐT LÕI (KÈM GIẢI THÍCH HỌC VẸT)

Dưới đây là **toàn bộ các tính năng** (Features) đã được lập trình trong hệ thống. Mỗi tính năng đều đi kèm với đoạn mã nguồn cốt lõi và phần **"Học thuộc lòng"**. Nếu thầy cô chỉ vào đoạn code nào bắt giải thích, bạn cứ đọc y hệt phần đó là đỗ.

---

## 🌟 1. Đăng ký & Đăng nhập (Mã hóa mật khẩu & Sinh JWT)
Hệ thống không lưu mật khẩu thô mà băm (hash) bằng **BCrypt**. Khi đăng nhập đúng, trả về **JWT Token** để Client dùng cho các thao tác sau.
> 👉 **Chỉ code ở:** `backend/src/main/java/com/chatsphere/service/AuthService.java`

```java
public AuthResponse login(LoginRequest req) {
    // 1. Xác thực username/password bằng AuthenticationManager của Spring Security
    authManager.authenticate(new UsernamePasswordAuthenticationToken(req.getUsername(), req.getPassword()));

    // 2. Tìm User trong Database
    User user = userRepository.findByUsername(req.getUsername()).orElseThrow();

    // 3. Sinh ra chuỗi Token (JWT) đại diện cho phiên đăng nhập này
    String token = jwtUtil.generateToken(user.getUsername());
    return buildResponse(user, token); // Trả về Token cho Frontend
}
```

🗣️ **Học thuộc lòng (Cách giải thích với thầy cô):**
> *"Dạ thưa thầy cô, đoạn code này dùng để xử lý đăng nhập. Bước 1, nó nhờ thư viện Spring Security kiểm tra tài khoản mật khẩu xem có đúng không. Bước 2, nó tìm user đó trong Database. Bước 3, nếu đúng hết thì nó đẻ ra một cái 'vé' gọi là JWT Token rồi ném cái vé đó về cho trình duyệt của người dùng cất giữ ạ."*

---

## 🌟 2. Chặn quyền kết nối WebSocket bằng JWT
Không phải ai cũng được phép mở cổng Real-time. Frontend phải gửi Token vào lúc khởi tạo (Handshake).
> 👉 **Chỉ code ở:** `backend/src/main/java/com/chatsphere/websocket/WebSocketAuthInterceptor.java`

```java
@Override
public Message<?> preSend(Message<?> message, MessageChannel channel) {
    StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
    // Bắt lệnh CONNECT từ Client
    if (accessor != null && StompCommand.CONNECT.equals(accessor.getCommand())) {
        String token = accessor.getFirstNativeHeader("Authorization"); // Rút JWT từ Header
        
        if (token != null && token.startsWith("Bearer ")) {
            token = token.substring(7);
            if (jwtUtil.isValid(token)) {
                // Giải mã Token lấy tên người dùng, cho phép kết nối
                return message;
            }
        }
        // Nếu token sai ném lỗi ngay lập tức
        throw new IllegalArgumentException("WebSocket CONNECT bị từ chối: JWT không hợp lệ");
    }
    return message;
}
```

🗣️ **Học thuộc lòng (Cách giải thích với thầy cô):**
> *"Dạ đoạn này là 'người gác cổng' bảo vệ đường ống chat của em. Khi có người muốn mở ống chat, nó sẽ tóm lấy cái 'vé' Token mà Frontend gửi lên. Đoạn lệnh `if` này kiểm tra xem vé có đúng chuẩn không, nếu giải mã vé hợp lệ thì mới cho chat, còn vé lậu là nó quăng lỗi đuổi ra ngoài ngay lập tức ạ."*

---

## 🌟 3. Theo dõi trạng thái Online / Offline tự động
Sử dụng EventListener tích hợp sẵn của Spring WebSocket để bắt sự kiện kết nối/ngắt kết nối mà không cần Frontend phải gọi API riêng.
> 👉 **Chỉ code ở:** `backend/src/main/java/com/chatsphere/websocket/WebSocketEventListener.java`

```java
@EventListener
public void onConnect(SessionConnectedEvent event) {
    // Khi User vừa kết nối thành công WebSocket -> Đánh dấu Online
    Principal principal = StompHeaderAccessor.wrap(event.getMessage()).getUser();
    User user = userService.getByUsername(principal.getName());
    userService.userConnected(user.getId()); // Update DB trạng thái Online

    // Bắn thông báo cho mọi người biết User này vừa Online
    messagingTemplate.convertAndSend("/topic/presence", Map.of("userId", user.getId(), "online", true));
}

@EventListener
public void onDisconnect(SessionDisconnectEvent event) {
    // Khi User tắt tab trình duyệt, rớt mạng -> Tự động đánh dấu Offline
    Principal principal = StompHeaderAccessor.wrap(event.getMessage()).getUser();
    User user = userService.getByUsername(principal.getName());
    userService.userDisconnected(user.getId()); // Lưu thời gian Last_Online vào DB

    // Bắn thông báo Offline
    messagingTemplate.convertAndSend("/topic/presence", Map.of("userId", user.getId(), "online", false));
}
```

🗣️ **Học thuộc lòng (Cách giải thích với thầy cô):**
> *"Dạ đoạn code này tự động canh me xem ai đang onl ai đang off. Hàm `onConnect` là lúc người dùng vừa vào web, nó sẽ ghi nhận vào Database là 'Online' rồi loan tin cho cả làng biết. Còn hàm `onDisconnect` là lúc họ tắt trình duyệt hoặc rớt mạng, nó tự đánh dấu là 'Offline' và cũng báo cho mọi người để màn hình tự chuyển sang chấm xám ạ."*

---

## 🌟 4. Gửi / Bắn tin nhắn Real-time (Chat Group & Cá nhân)
Trung tâm của hệ thống Chat. Bắt gói tin và phân phối trực tiếp.
> 👉 **Chỉ code ở:** `backend/src/main/java/com/chatsphere/websocket/ChatSocketController.java`

```java
// Bắt gói tin nhắn gửi vào Nhóm Chat (Tương tự với Chat riêng /chat.private)
@MessageMapping("/chat.group")
public void sendGroup(@Payload MessagePayload payload, Principal principal) {
    User sender = userService.getByUsername(principal.getName());
    
    // Lưu tin nhắn xuống Database PostgreSQL
    MessageResponse response = chatService.saveMessage(sender.getId(), payload);

    // Phát (Broadcast) tin nhắn này tới tất cả các thành viên đang theo dõi Group đó
    messagingTemplate.convertAndSend("/topic/group." + payload.getGroupId(), response);
}
```

🗣️ **Học thuộc lòng (Cách giải thích với thầy cô):**
> *"Dạ đây là trái tim của hệ thống chat. Khi một người gửi tin nhắn bay vào, bước 1 em dùng hàm `saveMessage` để cất cái dòng chữ đó vào Database cho khỏi mất. Bước 2 em dùng hàm `convertAndSend` để vứt tin nhắn đó sang máy của người nhận ngay lập tức, mà bên kia không cần phải tải lại trang F5 ạ."*

---


## 🌟 6. Read Receipt (Đánh dấu "Đã xem")
Khi Frontend nhận thấy tin nhắn hiện trên màn hình, nó sẽ gọi hàm báo "Đã xem".
> 👉 **Chỉ code ở:** `backend/src/main/java/com/chatsphere/controller/ChatController.java`

```java
// Khi click vào khung chat, gọi REST API để đánh dấu tất cả tin nhắn từ bạn chat là đã đọc
@PostMapping("/{partnerId}/read")
public ResponseEntity<Void> markRead(@PathVariable Long partnerId, @AuthenticationPrincipal UserDetails userDetails) {
    User me = userService.getByUsername(userDetails.getUsername());
    chatService.markRead(partnerId, me.getId()); // UPDATE messages SET is_read = true trong DB
    return ResponseEntity.ok().build();
}
```

🗣️ **Học thuộc lòng (Cách giải thích với thầy cô):**
> *"Dạ đoạn này dùng để hiện chữ 'Đã xem'. Cứ khi nào Frontend phát hiện người dùng đã click chuột vào khung chat thì nó gọi cái API này. API này sẽ chui xuống Database để sửa lại trạng thái `is_read` của những tin nhắn đó thành True (tức là đã đọc) ạ."*

---



## 🌟 8. Hệ thống Upload Ảnh/File qua Backend Proxy (Bảo mật MinIO)
Tách biệt nơi lưu trữ File để tăng tốc độ. Để bảo mật hệ thống MinIO, Backend đóng vai trò làm Proxy trung gian, giấu kín đường dẫn MinIO và chỉ trả về link API nội bộ.
> 👉 **Chỉ code ở:** `backend/src/main/java/com/chatsphere/service/FileService.java`

```java
public String upload(MultipartFile file) {
    String objectName = UUID.randomUUID() + getExtension(file.getOriginalFilename()); // Sinh tên ảo ngẫu nhiên

    // Đẩy stream nhị phân (BLOB) trực tiếp lên server MinIO
    minioClient.putObject(PutObjectArgs.builder()
            .bucket(bucketName)
            .object(objectName)
            .stream(file.getInputStream(), file.getSize(), -1)
            .contentType(file.getContentType())
            .build());

    // Trả về URL nội bộ qua Backend Proxy (Bảo mật MinIO)
    return "/api/files/" + objectName;
}
```

🗣️ **Học thuộc lòng (Cách giải thích với thầy cô - Rất dễ ăn điểm cộng):**
> *"Dạ đoạn này dùng để gửi ảnh. Thay vì lưu trực tiếp ảnh vào Database làm nặng hệ thống, em đẩy ảnh sang một máy chủ lưu trữ chuyên dụng là MinIO. Đặc biệt, để **bảo mật**, em thiết kế mô hình **Backend Proxy**. Tức là hệ thống sẽ giấu kín địa chỉ của MinIO, chỉ lưu vào Database một đường link ảo của Backend (`/api/files/...`). Khi người dùng ấn xem ảnh, Backend sẽ đứng ra làm trung gian kéo ảnh từ MinIO về. Cách này giúp chặn đứng mọi sự truy cập trái phép trực tiếp vào kho lưu trữ ạ!"*

---

## 🌟 9. Cấp quyền và Thông báo Xóa Thành Viên Nhóm Chat
Check bảo mật quyền Admin. Nếu xóa thành công, gửi bản tin hệ thống dạng Fake Message để UI mọi người tự tải lại.
> 👉 **Chỉ code ở:** `backend/src/main/java/com/chatsphere/service/GroupService.java`

```java
@Transactional
public void removeMember(Long groupId, Long targetUserId, Long requesterId) {
    ChatGroup group = groupRepository.findById(groupId)...
    
    // KIỂM TRA QUYỀN ADMIN: Nếu người gửi lệnh không phải Admin của nhóm -> Quăng lỗi
    if (!group.getAdminId().equals(requesterId) && !targetUserId.equals(requesterId)) {
        throw new RuntimeException("Chỉ Admin mới có quyền xóa thành viên");
    }
    // ... Cập nhật Database chuyển status thành "REMOVED"
    
    // TẠO THÔNG BÁO HỆ THỐNG
    MessagePayload payload = new MessagePayload();
    payload.setType(MessageType.SYSTEM); 
    String jsonContent = String.format("{\"action\":\"REMOVE\", \"targetId\":%d, \"text\":\"%s\"}", ...);
    payload.setContent(jsonContent);
    
    // Bắn tin nhắn hệ thống (VD: "Admin đã xóa UserA ra khỏi phòng") vào WebSocket
    MessageResponse msg = chatService.saveMessage(requesterId, payload);
    messagingTemplate.convertAndSend("/topic/group." + groupId, msg);
}
```

🗣️ **Học thuộc lòng (Cách giải thích với thầy cô):**
> *"Dạ đây là hàm đuổi người khỏi nhóm. Đầu tiên em phải dùng lệnh `if` kiểm tra xem người đang đòi kick người khác có phải là Admin thật không. Nếu đúng Admin thì em cập nhật trạng thái trong Database là 'đã xóa'. Sau đó em chế ra một cái tin nhắn hệ thống (VD: 'Admin đã xóa A khỏi nhóm') và bắn trực tiếp cho cả nhóm để màn hình mọi người tự cập nhật mà không cần tải lại trang ạ."*

---

## PHẦN 3: KỊCH BẢN THUYẾT TRÌNH CHI TIẾT (TỪ A-Z)

*(Dưới đây là một kịch bản nói chi tiết, bao quát mọi khía cạnh của đồ án. Bạn có thể bớt/thêm tùy theo thời gian hội đồng cho phép).*

**1. Lời Mở Đầu & Lý Do Chọn Đề Tài**
> "Kính thưa các thầy/cô, hội đồng đánh giá. Em tên là [Tên của bạn]. Hôm nay em xin phép được trình bày về Đồ án: **Hệ thống Chat Mạng Xã Hội Trực Tuyến - ChatSphere**.
> 
> Về lý do chọn đề tài: Trong thời đại hiện nay, giao tiếp trực tuyến là nhu cầu thiết yếu. Dù có nhiều ứng dụng lớn, nhưng em muốn tự mình xây dựng một hệ thống nhắn tin Real-time từ con số 0 để thực sự hiểu rõ cách luồng dữ liệu thời gian thực hoạt động, cách quản lý nhiều người dùng đồng thời và giải quyết bài toán lưu trữ các tệp tin đa phương tiện."

**2. Trình bày về Kiến trúc & Công nghệ (Tech Stack)**
> "Hệ thống của em được thiết kế theo kiến trúc **Client-Server Decoupled** (tách biệt hoàn toàn). 
> - **Frontend:** Em sử dụng **Angular** kết hợp với thư viện **RxJS** để quản lý trạng thái luồng dữ liệu bất đồng bộ trên giao diện.
> - **Backend:** Em xây dựng bằng **Spring Boot (Java)**. Backend chia làm 2 phần: cung cấp REST API cho các tác vụ thông thường (đăng nhập, tải lịch sử) và thiết lập kênh **Spring WebSockets** để xử lý nhắn tin tức thời.
> - **Cơ sở dữ liệu:** Em chia làm hai kho lưu trữ độc lập để tối ưu hiệu năng. Kho thứ nhất là PostgreSQL dùng để chứa toàn bộ dữ liệu chữ (với 5 bảng chuẩn hóa liên kết với nhau bằng khóa ngoại như: users, groups, messages...). Kho thứ hai là hệ thống MinIO Object Storage chuyên biệt chỉ dùng để cất giữ các file nặng và hình ảnh."

**3. Giải thích Cơ chế hoạt động cốt lõi**
> "Điểm mấu chốt của ứng dụng là luồng bảo mật và thời gian thực:
> Khi người dùng đăng nhập thành công, hệ thống cấp một **JWT Token**. Để có thể nhắn tin, Frontend mang Token này khởi tạo kết nối WebSocket. Em đã viết một lớp *Interceptor* chặn ngay tại cổng kết nối, giải mã Token để đảm bảo chỉ user hợp lệ mới được cấp đường ống chat.
>
> Khi tin nhắn gửi đi, lớp *Controller* sẽ lưu text vào PostgreSQL, sau đó dùng *SimpMessagingTemplate* để lập tức 'bắn' (Broadcast) tin nhắn đó sang máy người nhận.
> Riêng với file và ảnh, Frontend sẽ đẩy trực tiếp lên máy chủ **MinIO** qua API, lấy về đường link công khai, và chỉ gửi cái link đó qua WebSocket để làm nhẹ hệ thống."

**4. Dẫn dắt vào Demo (Nói trong lúc thao tác chuột)**
> "Sau đây em xin phép **Demo trực tiếp** sản phẩm:
> *(Bạn mở 2 trình duyệt hoặc 2 cửa sổ ẩn danh cạnh nhau)*
> - Đầu tiên là chức năng Đăng ký/Đăng nhập có mã hóa mật khẩu.
> - Khi em đăng nhập ở Tab 1, các thầy cô thấy ở Tab 2 lập tức hiển thị chấm xanh (tính năng bắt trạng thái Online/Offline tự động).
> - Bây giờ em thử nhắn 1 tin từ Tab 1 sang Tab 2. *(Gõ chữ)* -> Ở Tab 2 sẽ hiện hiệu ứng 'Đang gõ phím...' (Typing Indicator).
> - Nhấn Gửi -> Tin nhắn nảy sang Tab 2 ngay lập tức mà không cần F5. Đồng thời, khi em click xem tin ở Tab 2, Tab 1 sẽ cập nhật chữ 'Đã xem' (Read Receipt).
> - *(Tạo nhóm)*: Em xin demo tính năng Nhóm. Người tạo nhóm tự động là Admin. Khi em click xóa 1 thành viên, hệ thống lập tức thông báo tin nhắn hệ thống tới tất cả mọi người trong nhóm để họ tự làm mới giao diện.
> - *(Gửi ảnh)*: Em gửi một bức ảnh, bức ảnh này lập tức được đẩy thẳng lên MinIO và trả về giao diện cho 2 bên cực kỳ mượt mà."

**5. Khó Khăn Gặp Phải & Hướng Giải Quyết**
> "Trong quá trình làm, em gặp một khó khăn lớn nhất là: **Làm sao để bảo mật đường truyền WebSocket?** Vì giao thức WebSocket không gửi header Authorization đơn giản như REST API thông thường.
> 
> *Cách giải quyết của em:* Em đã phải nghiên cứu tài liệu Spring Boot và tự viết một lớp `ChannelInterceptor` để can thiệp vào gói tin STOMP ngay từ bước Handshake đầu tiên. Ở đó em trích xuất Token, kiểm tra tính hợp lệ rồi mới cho phép hệ thống cấp Session cho người dùng."

**6. Kết Luận & Hướng Phát Triển Tương Lai**
> "Hệ thống ChatSphere của em đã hoàn thiện được lõi Real-time và giải quyết được bài toán chia tách lưu trữ (MinIO và Postgres). Tuy nhiên dự án vẫn còn ở mức MVP (Sản phẩm khả dụng tối thiểu). Trong tương lai, em dự định phát triển thêm:
> 1. Tính năng gọi Video/Voice Call bằng giao thức WebRTC.
> 2. Tính năng mã hóa End-to-End (E2EE) ở phía Client để đảm bảo tuyệt đối sự riêng tư.
> 
> Em xin kết thúc phần trình bày. Rất mong nhận được sự góp ý và các câu hỏi phản biện từ thầy cô ạ."

---
*Lưu ý khi vấn đáp: Nếu giáo viên hỏi vặn vào tiểu tiết code, bạn cứ bình tĩnh mở phần [Phần 2] ra và đọc phần "Học thuộc lòng". Nó là chìa khóa để bạn nói trơn tru nhất kể cả khi quên code!*
