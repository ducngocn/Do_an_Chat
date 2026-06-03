package com.chatsphere.dto;

import lombok.*;

@Data @NoArgsConstructor @AllArgsConstructor
public class ReadReceiptPayload {
    private Long partnerId;     // P2P: ID người gửi
    private Long lastMessageId;
}
