package com.chatsphere.websocket;

import com.chatsphere.model.User;
import com.chatsphere.service.UserService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.event.*;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.*;

import java.security.Principal;
import java.util.Map;

@Component
@RequiredArgsConstructor
@Slf4j
public class WebSocketEventListener {

    private final UserService           userService;
    private final SimpMessagingTemplate messagingTemplate;

    @EventListener
    public void onConnect(SessionConnectedEvent event) {
        StompHeaderAccessor accessor = StompHeaderAccessor.wrap(event.getMessage());
        Principal principal = accessor.getUser();
        if (principal != null) {
            User user = userService.getByUsername(principal.getName());
            userService.userConnected(user.getId());
            log.info("User connected: {}", user.getUsername());

            // Broadcast trạng thái online cho tất cả
            messagingTemplate.convertAndSend("/topic/presence",
                    Map.of("userId", user.getId(), "online", true));
        }
    }

    @EventListener
    public void onDisconnect(SessionDisconnectEvent event) {
        StompHeaderAccessor accessor = StompHeaderAccessor.wrap(event.getMessage());
        Principal principal = accessor.getUser();
        if (principal != null) {
            User user = userService.getByUsername(principal.getName());
            userService.userDisconnected(user.getId());
            log.info("User disconnected: {}", user.getUsername());

            // Broadcast trạng thái offline
            messagingTemplate.convertAndSend("/topic/presence",
                    Map.of("userId", user.getId(), "online", false));
        }
    }
}
