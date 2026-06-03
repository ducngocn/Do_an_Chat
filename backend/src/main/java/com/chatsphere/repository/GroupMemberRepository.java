package com.chatsphere.repository;

import com.chatsphere.model.GroupMember;
import com.chatsphere.model.GroupMemberId;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface GroupMemberRepository extends JpaRepository<GroupMember, GroupMemberId> {

    List<GroupMember> findByIdGroupId(Long groupId);

    Optional<GroupMember> findByIdGroupIdAndIdUserId(Long groupId, Long userId);

    boolean existsByIdGroupIdAndIdUserId(Long groupId, Long userId);

    void deleteByIdGroupIdAndIdUserId(Long groupId, Long userId);
}
