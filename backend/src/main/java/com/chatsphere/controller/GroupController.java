package com.chatsphere.controller;

import com.chatsphere.dto.CreateGroupRequest;
import com.chatsphere.model.*;
import com.chatsphere.service.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/groups")
@RequiredArgsConstructor
public class GroupController {

    private final GroupService groupService;
    private final UserService  userService;

    @PostMapping
    public ResponseEntity<ChatGroup> createGroup(
            @Valid @RequestBody CreateGroupRequest req,
            @AuthenticationPrincipal UserDetails userDetails) {
        User me = userService.getByUsername(userDetails.getUsername());
        return ResponseEntity.ok(groupService.createGroup(req.getGroupName(), me.getId()));
    }

    @GetMapping
    public ResponseEntity<List<ChatGroup>> myGroups(
            @AuthenticationPrincipal UserDetails userDetails) {
        User me = userService.getByUsername(userDetails.getUsername());
        return ResponseEntity.ok(groupService.getGroupsForUser(me.getId()));
    }

    @PostMapping("/{groupId}/members/{userId}")
    public ResponseEntity<?> addMember(@PathVariable Long groupId, @PathVariable Long userId,
                                        @AuthenticationPrincipal UserDetails userDetails) {
        User me = userService.getByUsername(userDetails.getUsername());
        groupService.addMember(groupId, userId, me.getId());
        return ResponseEntity.ok(Map.of("message", "Đã thêm thành viên"));
    }

    @DeleteMapping("/{groupId}/members/{userId}")
    public ResponseEntity<?> removeMember(@PathVariable Long groupId, @PathVariable Long userId,
                                           @AuthenticationPrincipal UserDetails userDetails) {
        User me = userService.getByUsername(userDetails.getUsername());
        groupService.removeMember(groupId, userId, me.getId());
        return ResponseEntity.ok(Map.of("message", "Đã xóa thành viên"));
    }

    @GetMapping("/{groupId}/members")
    public ResponseEntity<List<?>> getMembers(@PathVariable Long groupId) {
        return ResponseEntity.ok(groupService.getGroupMembers(groupId));
    }
}
