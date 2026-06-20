package com.chatsphere.service;

import com.chatsphere.dto.MemberResponse;
import com.chatsphere.model.*;
import com.chatsphere.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;
import com.chatsphere.dto.MessagePayload;
import com.chatsphere.dto.MessageResponse;
import com.chatsphere.service.ChatService;

@Service
@RequiredArgsConstructor
public class GroupService {

    private final GroupRepository       groupRepository;
    private final GroupMemberRepository groupMemberRepository;
    private final UserRepository        userRepository;
    private final ChatService           chatService;
    private final SimpMessagingTemplate messagingTemplate;

    @Transactional
    public ChatGroup createGroup(String groupName, Long adminId) {
        ChatGroup group = groupRepository.save(
                ChatGroup.builder().groupName(groupName).adminId(adminId).build());

        // Admin tự động là thành viên đầu tiên
        addMember(group.getId(), adminId);
        return group;
    }

    @Transactional
    public void addMember(Long groupId, Long userId) {
        if (!userRepository.existsById(userId)) throw new RuntimeException("User không tồn tại");
        if (groupMemberRepository.existsByIdGroupIdAndIdUserId(groupId, userId)) return;

        ChatGroup group = groupRepository.findById(groupId)
                .orElseThrow(() -> new RuntimeException("Nhóm không tồn tại"));
        com.chatsphere.model.User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User không tồn tại"));

        GroupMember member = new GroupMember();
        member.setId(new GroupMemberId(groupId, userId));
        member.setGroup(group);
        member.setUser(user);
        groupMemberRepository.save(member);
    }

    @Transactional
    public void removeMember(Long groupId, Long targetUserId, Long requesterId) {
        ChatGroup group = groupRepository.findById(groupId)
                .orElseThrow(() -> new RuntimeException("Nhóm không tồn tại"));
        if (!group.getAdminId().equals(requesterId) && !targetUserId.equals(requesterId)) {
            throw new RuntimeException("Chỉ Admin mới có quyền xóa thành viên");
        }
        
        com.chatsphere.model.User target = userRepository.findById(targetUserId).orElseThrow();
        com.chatsphere.model.User requester = userRepository.findById(requesterId).orElseThrow();

        GroupMember member = groupMemberRepository.findByIdGroupIdAndIdUserId(groupId, targetUserId)
                .orElseThrow(() -> new RuntimeException("Thành viên không tồn tại trong nhóm"));
        member.setStatus("REMOVED");
        groupMemberRepository.save(member);

        // Gửi thông báo hệ thống dạng JSON
        MessagePayload payload = new MessagePayload();
        payload.setGroupId(groupId);
        payload.setType(MessageType.SYSTEM);
        String text = targetUserId.equals(requesterId) 
                ? target.getFullName() + " đã rời khỏi nhóm." 
                : requester.getFullName() + " đã xóa " + target.getFullName() + " khỏi nhóm.";
        String jsonContent = String.format("{\"action\":\"REMOVE\", \"targetId\":%d, \"text\":\"%s\"}", targetUserId, text);
        payload.setContent(jsonContent);
        
        MessageResponse msg = chatService.saveMessage(requesterId, payload);
        messagingTemplate.convertAndSend("/topic/group." + groupId, msg);
    }

    public List<ChatGroup> getGroupsForUser(Long userId) {
        return groupRepository.findGroupsByUserId(userId);
    }

    public List<MemberResponse> getGroupMembers(Long groupId) {
        return groupMemberRepository.findByIdGroupId(groupId).stream()
                .map(m -> {
                    User u = m.getUser();
                    return new MemberResponse(u.getId(), u.getUsername(), u.getFullName(), u.getAvatarUrl());
                })
                .collect(Collectors.toList());
    }
}
