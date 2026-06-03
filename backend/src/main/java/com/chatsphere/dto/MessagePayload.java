package com.chatsphere.dto;

import com.chatsphere.model.MessageType;
import lombok.*;

/** Payload client gửi lên qua WebSocket */
@Data @NoArgsConstructor @AllArgsConstructor
public class MessagePayload {
    private Long        receiverId;  // P2P
    private Long        groupId;     // Group chat
    private String      content;
    private MessageType type = MessageType.TEXT;
    private String      fileUrl;
}
