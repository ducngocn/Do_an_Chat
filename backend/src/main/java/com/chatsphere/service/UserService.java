package com.chatsphere.service;

import com.chatsphere.dto.UserResponse;
import com.chatsphere.model.User;
import com.chatsphere.repository.UserRepository;
import com.chatsphere.repository.MessageRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class UserService {

    private static final String ONLINE_KEY = "online:users";

    private final UserRepository userRepository;
    private final StringRedisTemplate redisTemplate;
    private final MessageRepository messageRepository;

    /** Gọi khi WebSocket CONNECT */
    public void userConnected(Long userId) {
        redisTemplate.opsForSet().add(ONLINE_KEY, userId.toString());
    }

    /** Gọi khi WebSocket DISCONNECT */
    public void userDisconnected(Long userId) {
        redisTemplate.opsForSet().remove(ONLINE_KEY, userId.toString());
    }

    public boolean isOnline(Long userId) {
        return Boolean.TRUE.equals(redisTemplate.opsForSet().isMember(ONLINE_KEY, userId.toString()));
    }

    /** Lấy tất cả users với trạng thái online/offline và hasUnread */
    public List<UserResponse> getAllUsers(Long currentUserId) {
        Set<String> onlineIds = redisTemplate.opsForSet().members(ONLINE_KEY);
        Set<Long> unreadSenderIds = messageRepository.findUnreadSenderIds(currentUserId);

        return userRepository.findAll().stream()
                .filter(u -> !u.getId().equals(currentUserId))
                .map(u -> toResponse(u, onlineIds, unreadSenderIds))
                .sorted((a, b) -> {
                    // 1. Unread lên đầu tiên
                    if (a.isHasUnread() != b.isHasUnread()) return Boolean.compare(b.isHasUnread(), a.isHasUnread());
                    // 2. Online tiếp theo
                    return Boolean.compare(b.isOnline(), a.isOnline());
                })
                .collect(Collectors.toList());
    }

    public User getByUsername(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found: " + username));
    }

    /** Lấy username string theo ID - dùng cho WebSocket routing */
    public String getUsernameById(Long id) {
        return userRepository.findById(id)
                .map(User::getUsername)
                .orElseThrow(() -> new RuntimeException("User not found: " + id));
    }

    public UserResponse toResponse(User u, Set<String> onlineIds) {
        boolean online = onlineIds != null && onlineIds.contains(u.getId().toString());
        return UserResponse.builder()
                .id(u.getId())
                .username(u.getUsername())
                .fullName(u.getFullName())
                .avatarUrl(u.getAvatarUrl())
                .online(online)
                .hasUnread(false)
                .build();
    }

    public UserResponse toResponse(User u, Set<String> onlineIds, Set<Long> unreadSenderIds) {
        boolean online = onlineIds != null && onlineIds.contains(u.getId().toString());
        boolean hasUnread = unreadSenderIds != null && unreadSenderIds.contains(u.getId());
        return UserResponse.builder()
                .id(u.getId())
                .username(u.getUsername())
                .fullName(u.getFullName())
                .avatarUrl(u.getAvatarUrl())
                .online(online)
                .hasUnread(hasUnread)
                .build();
    }
}
