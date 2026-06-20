# Task List: Unread Message Indicator

## Backend
- [ ] 1.1. Thêm query `countUnreadSenders` vào [MessageRepository.java](file:///d:/github/Do_An_Chat/Do_an_Chat/backend/src/main/java/com/chatsphere/repository/MessageRepository.java)
- [ ] 1.2. Thêm field `hasUnread` vào [UserResponse.java](file:///d:/github/Do_An_Chat/Do_an_Chat/backend/src/main/java/com/chatsphere/dto/UserResponse.java)
- [ ] 1.3. Cập nhật `getAllUsers()` & sort logic trong [UserService.java](file:///d:/github/Do_An_Chat/Do_an_Chat/backend/src/main/java/com/chatsphere/service/UserService.java)
- [ ] 1.4. Thêm endpoint `POST /api/messages/{partnerId}/read` vào [ChatController.java](file:///d:/github/Do_An_Chat/Do_an_Chat/backend/src/main/java/com/chatsphere/controller/ChatController.java) & [ChatService.java](file:///d:/github/Do_An_Chat/Do_an_Chat/backend/src/main/java/com/chatsphere/service/ChatService.java)

## Frontend
- [ ] 2.1. Thêm field `hasUnread` vào [user.model.ts](file:///d:/github/Do_An_Chat/Do_an_Chat/frontend/src/app/data/models/user.model.ts)
- [ ] 2.2. Thêm hàm `markRead()` vào [chat.service.ts](file:///d:/github/Do_An_Chat/Do_an_Chat/frontend/src/app/data/services/chat.service.ts)
- [ ] 2.3. Cập nhật `onNewMessage()` và `openUserChat()` trong [chat.component.ts](file:///d:/github/Do_An_Chat/Do_an_Chat/frontend/src/app/modules/chat/chat.component.ts)
- [ ] 2.4. Thêm `hasUnread` Input vào [sidebar.component.ts](file:///d:/github/Do_An_Chat/Do_an_Chat/frontend/src/app/modules/chat/sidebar/sidebar.component.ts)
- [ ] 2.5. Thêm UI in đậm + chấm xanh vào [sidebar.component.html](file:///d:/github/Do_An_Chat/Do_an_Chat/frontend/src/app/modules/chat/sidebar/sidebar.component.html)
- [ ] 2.6. Thêm CSS cho trạng thái unread vào [sidebar.component.css](file:///d:/github/Do_An_Chat/Do_an_Chat/frontend/src/app/modules/chat/sidebar/sidebar.component.css)
