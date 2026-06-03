package com.chatsphere.dto;

import lombok.*;

@Data @Builder @AllArgsConstructor @NoArgsConstructor
public class AuthResponse {
    private String token;
    private Long   userId;
    private String username;
    private String fullName;
    private String avatarUrl;
}
