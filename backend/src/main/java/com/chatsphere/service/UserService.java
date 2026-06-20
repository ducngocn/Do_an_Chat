package com.chatsphere.service;

import com.chatsphere.dto.UserResponse;
import com.chatsphere.model.User;
import com.chatsphere.repository.UserRepository;
import com.chatsphere.repository.MessageRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.*;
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

    /** Lấy tất cả users với trạng thái online/offline, hasUnread, lastMessageAt */
    public List<UserResponse> getAllUsers(Long currentUserId) {
        Set<String>        onlineIds        = redisTemplate.opsForSet().members(ONLINE_KEY);
        Set<Long>          unreadSenderIds  = messageRepository.findUnreadSenderIds(currentUserId);
        Map<Long, String>  lastMessageTimes = buildLastMessageMap(currentUserId);

        return userRepository.findAll().stream()
                .filter(u -> !u.getId().equals(currentUserId))
                .map(u -> toResponse(u, onlineIds, unreadSenderIds, lastMessageTimes))
                .sorted((a, b) -> {
                    // Chỉ sắp xếp theo thời gian tin nhắn gần nhất
                    boolean aHasMsg = a.getLastMessageAt() != null;
                    boolean bHasMsg = b.getLastMessageAt() != null;
                    if (aHasMsg && bHasMsg) {
                        return b.getLastMessageAt().compareTo(a.getLastMessageAt());
                    }
                    if (aHasMsg != bHasMsg) return Boolean.compare(bHasMsg, aHasMsg);
                    return 0; // Bằng nhau thì giữ nguyên thứ tự mặc định
                })
                .collect(Collectors.toList());
    }

    /** Build Map<partnerId, lastMessageAt ISO-8601> từ native query */
    private Map<Long, String> buildLastMessageMap(Long userId) {
        Map<Long, String> map = new HashMap<>();
        try {
            List<Object[]> rows = messageRepository.findLastMessageTimePerPartner(userId);
            for (Object[] row : rows) {
                Long partnerId = ((Number) row[0]).longValue();
                String timeStr = null;
                if (row[1] instanceof Timestamp) {
                    timeStr = ((Timestamp) row[1]).toLocalDateTime().toString();
                } else if (row[1] != null) {
                    timeStr = row[1].toString();
                }
                if (timeStr != null) map.put(partnerId, timeStr);
            }
        } catch (Exception e) {
            // In lỗi ra console để debug
            System.err.println("Lỗi khi lấy lastMessageAt: " + e.getMessage());
            e.printStackTrace();
        }
        return map;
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

    /** Dùng cho /me endpoint (không cần unread/lastMessage) */
    public UserResponse toResponse(User u, Set<String> onlineIds) {
        boolean online = onlineIds != null && onlineIds.contains(u.getId().toString());
        return UserResponse.builder()
                .id(u.getId())
                .username(u.getUsername())
                .fullName(u.getFullName())
                .avatarUrl(u.getAvatarUrl())
                .online(online)
                .hasUnread(false)
                .lastMessageAt(null)
                .build();
    }

    /** Dùng cho danh sách users với đầy đủ thông tin */
    public UserResponse toResponse(User u, Set<String> onlineIds,
                                   Set<Long> unreadSenderIds,
                                   Map<Long, String> lastMessageTimes) {
        boolean online    = onlineIds != null && onlineIds.contains(u.getId().toString());
        boolean hasUnread = unreadSenderIds != null && unreadSenderIds.contains(u.getId());
        String  lastMsg   = lastMessageTimes != null ? lastMessageTimes.get(u.getId()) : null;
        return UserResponse.builder()
                .id(u.getId())
                .username(u.getUsername())
                .fullName(u.getFullName())
                .avatarUrl(u.getAvatarUrl())
                .online(online)
                .hasUnread(hasUnread)
                .lastMessageAt(lastMsg)
                .build();
    }
}
