package com.chatsphere.dto;

import com.chatsphere.model.MessageType;
import lombok.*;
import java.time.LocalDateTime;

/** Response trả về qua HTTP và WebSocket */
@Data @Builder @AllArgsConstructor @NoArgsConstructor
public class MessageResponse {
    private Long        id;
    private Long        senderId;
    private String      senderName;
    private String      senderAvatar;
    private Long        receiverId;
    private Long        groupId;
    private String      content;
    private MessageType type;
    private String      fileUrl;
    private boolean     isRead;
    private LocalDateTime createdAt;
}
