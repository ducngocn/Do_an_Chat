package com.chatsphere.websocket;

import com.chatsphere.dto.*;
import com.chatsphere.model.User;
import com.chatsphere.service.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.handler.annotation.*;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

import java.security.Principal;
import java.util.Map;

@Controller
@RequiredArgsConstructor
@Slf4j
public class ChatSocketController {

    private final SimpMessagingTemplate messagingTemplate;
    private final ChatService           chatService;
    private final UserService           userService;

    /** Client gửi tin nhắn P2P: /app/chat.private */
    @MessageMapping("/chat.private")
    public void sendPrivate(@Payload MessagePayload payload, Principal principal) {
        User sender = userService.getByUsername(principal.getName());
        MessageResponse response = chatService.saveMessage(sender.getId(), payload);

        // Gửi tới người nhận (dùng username vì Spring route theo Principal.name)
        String receiverUsername = userService.getUsernameById(payload.getReceiverId());
        messagingTemplate.convertAndSendToUser(
                receiverUsername, "/queue/messages", response);
        // Echo lại cho người gửi để đồng bộ (hiển thị tin của chính mình)
        messagingTemplate.convertAndSendToUser(
                sender.getUsername(), "/queue/messages", response);

        log.debug("P2P: {} -> {}", sender.getUsername(), receiverUsername);
    }

    /** Client gửi tin nhắn nhóm: /app/chat.group */
    @MessageMapping("/chat.group")
    public void sendGroup(@Payload MessagePayload payload, Principal principal) {
        User sender = userService.getByUsername(principal.getName());
        MessageResponse response = chatService.saveMessage(sender.getId(), payload);

        // Broadcast tới tất cả thành viên nhóm
        messagingTemplate.convertAndSend("/topic/group." + payload.getGroupId(), response);
        log.debug("Group {}: message from {}", payload.getGroupId(), sender.getUsername());
    }

    /** Typing indicator: /app/chat.typing (không lưu DB) */
    @MessageMapping("/chat.typing")
    public void typing(@Payload TypingPayload payload, Principal principal) {
        User sender = userService.getByUsername(principal.getName());
        Map<String, Object> event = Map.of(
                "senderId", sender.getId(),
                "senderName", sender.getFullName()
        );

        if (payload.getReceiverId() != null) {
            String receiverUsername = userService.getUsernameById(payload.getReceiverId());
            messagingTemplate.convertAndSendToUser(receiverUsername, "/queue/typing", event);
        } else if (payload.getGroupId() != null) {
            messagingTemplate.convertAndSend("/topic/group." + payload.getGroupId() + ".typing", event);
        }
    }

    /** Read receipt: /app/chat.read */
    @MessageMapping("/chat.read")
    public void readReceipt(@Payload ReadReceiptPayload payload, Principal principal) {
        User reader = userService.getByUsername(principal.getName());
        chatService.markRead(payload.getPartnerId(), reader.getId());

        String partnerUsername = userService.getUsernameById(payload.getPartnerId());
        Map<String, Object> event = Map.of("readerId", reader.getId(), "readBy", reader.getFullName());
        messagingTemplate.convertAndSendToUser(partnerUsername, "/queue/read", event);
    }
}
