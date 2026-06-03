package com.chatsphere.dto;

import lombok.Data;
import jakarta.validation.constraints.*;

@Data
public class RegisterRequest {
    @NotBlank @Size(min = 3, max = 50) private String username;
    @NotBlank @Size(min = 6)           private String password;
    @NotBlank @Size(max = 100)         private String fullName;
}
