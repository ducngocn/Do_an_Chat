package com.chatsphere.dto;

import lombok.Data;
import jakarta.validation.constraints.*;

@Data
public class CreateGroupRequest {
    @NotBlank @Size(max = 100) private String groupName;
}
