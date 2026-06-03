package com.chatsphere.dto;

import lombok.*;

@Data @NoArgsConstructor @AllArgsConstructor
public class TypingPayload {
    private Long receiverId;
    private Long groupId;
}
