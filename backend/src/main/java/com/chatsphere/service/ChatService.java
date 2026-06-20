package com.chatsphere.service;

import com.chatsphere.dto.*;
import com.chatsphere.model.*;
import com.chatsphere.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ChatService {

    private static final int PAGE_SIZE = 20;

    private final MessageRepository messageRepository;
    private final UserRepository    userRepository;
    private final GroupMemberRepository groupMemberRepository;

    /** Lưu tin nhắn P2P hoặc nhóm và trả về response đầy đủ */
    public MessageResponse saveMessage(Long senderId, MessagePayload payload) {
        if (payload.getGroupId() != null && payload.getType() != com.chatsphere.model.MessageType.SYSTEM) {
            GroupMember member = groupMemberRepository.findByIdGroupIdAndIdUserId(payload.getGroupId(), senderId)
                    .orElseThrow(() -> new RuntimeException("Bạn không phải thành viên nhóm này"));
            if ("REMOVED".equals(member.getStatus())) {
                throw new RuntimeException("Bạn đã bị xóa khỏi nhóm, không thể gửi tin nhắn");
            }
        }
        Message msg = Message.builder()
                .senderId(senderId)
                .receiverId(payload.getReceiverId())
                .groupId(payload.getGroupId())
                .content(payload.getContent())
                .type(payload.getType())
                .fileUrl(payload.getFileUrl())
                .build();
        messageRepository.save(msg);
        return toResponse(msg, senderId);
    }

    /** Lịch sử P2P (cursor-based) */
    public List<MessageResponse> getPrivateHistory(Long userId, Long partnerId, Long beforeId) {
        List<Message> messages;
        PageRequest page = PageRequest.of(0, PAGE_SIZE);

        if (beforeId == null) {
            messages = messageRepository.findPrivateHistoryFirst(userId, partnerId, page);
        } else {
            messages = messageRepository.findPrivateHistory(userId, partnerId, beforeId, page);
        }

        // Đảo ngược để hiển thị theo thứ tự tăng dần
        Collections.reverse(messages);
        return messages.stream().map(m -> toResponse(m, userId)).collect(Collectors.toList());
    }

    /** Lịch sử nhóm (cursor-based + filter theo joinedAt) */
    public List<MessageResponse> getGroupHistory(Long userId, Long groupId, Long beforeId) {
        GroupMember member = groupMemberRepository.findByIdGroupIdAndIdUserId(groupId, userId)
                .orElseThrow(() -> new RuntimeException("Bạn không phải thành viên nhóm này"));

        LocalDateTime joinedAt = member.getJoinedAt();
        PageRequest page = PageRequest.of(0, PAGE_SIZE);

        List<Message> messages;
        if (beforeId == null) {
            messages = messageRepository.findGroupHistoryFirst(groupId, joinedAt, page);
        } else {
            messages = messageRepository.findGroupHistory(groupId, joinedAt, beforeId, page);
        }

        LocalDateTime removedAt = null;
        if ("REMOVED".equals(member.getStatus())) {
            removedAt = messageRepository.findRemovalTimestamp(groupId, "\"targetId\":" + userId);
        }
        final LocalDateTime finalRemovedAt = removedAt;

        List<MessageResponse> filtered = messages.stream()
                .filter(m -> {
                    // Loại bỏ tin nhắn gửi trước khi tham gia
                    if (m.getCreatedAt().isBefore(joinedAt)) return false;

                    // Loại bỏ tin nhắn gửi SAU KHI bị xóa (tin nhắn báo Xóa là mốc cuối cùng)
                    if (finalRemovedAt != null && m.getCreatedAt().isAfter(finalRemovedAt)) {
                        return false;
                    }
                    return true;
                })
                .map(m -> toResponse(m, userId))
                .collect(Collectors.toList());

        Collections.reverse(filtered);
        return filtered;
    }

    /** Đánh dấu đã đọc */
    public void markRead(Long senderId, Long receiverId) {
        messageRepository.markAsRead(senderId, receiverId);
    }

    private MessageResponse toResponse(Message m, Long currentUserId) {
        User sender = userRepository.findById(m.getSenderId()).orElse(null);
        return MessageResponse.builder()
                .id(m.getId())
                .senderId(m.getSenderId())
                .senderName(sender != null ? sender.getFullName() : "Unknown")
                .senderAvatar(sender != null ? sender.getAvatarUrl() : null)
                .receiverId(m.getReceiverId())
                .groupId(m.getGroupId())
                .content(m.getContent())
                .type(m.getType())
                .fileUrl(m.getFileUrl())
                .isRead(m.isRead())
                .createdAt(m.getCreatedAt())
                .build();
    }
}
