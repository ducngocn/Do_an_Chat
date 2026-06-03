package com.chatsphere.controller;

import com.chatsphere.dto.MessageResponse;
import com.chatsphere.model.User;
import com.chatsphere.service.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/messages")
@RequiredArgsConstructor
public class ChatController {

    private final ChatService chatService;
    private final UserService userService;

    /** GET /api/messages/{partnerId}?before=<messageId> */
    @GetMapping("/{partnerId}")
    public ResponseEntity<List<MessageResponse>> getPrivateHistory(
            @PathVariable Long partnerId,
            @RequestParam(required = false) Long before,
            @AuthenticationPrincipal UserDetails userDetails) {

        User me = userService.getByUsername(userDetails.getUsername());
        return ResponseEntity.ok(chatService.getPrivateHistory(me.getId(), partnerId, before));
    }

    /** GET /api/groups/{groupId}/messages?before=<messageId> */
    @GetMapping("/groups/{groupId}")
    public ResponseEntity<List<MessageResponse>> getGroupHistory(
            @PathVariable Long groupId,
            @RequestParam(required = false) Long before,
            @AuthenticationPrincipal UserDetails userDetails) {

        User me = userService.getByUsername(userDetails.getUsername());
        return ResponseEntity.ok(chatService.getGroupHistory(me.getId(), groupId, before));
    }
}
