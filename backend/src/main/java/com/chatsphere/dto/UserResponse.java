package com.chatsphere.dto;

import lombok.*;

@Data @Builder @AllArgsConstructor @NoArgsConstructor
public class UserResponse {
    private Long   id;
    private String username;
    private String fullName;
    private String avatarUrl;
    private boolean online;
    private boolean hasUnread;
    private String lastMessageAt; // ISO-8601, null nếu chưa có tin nhắn
}
