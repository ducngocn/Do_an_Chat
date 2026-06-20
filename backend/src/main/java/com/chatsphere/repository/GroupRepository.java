package com.chatsphere.repository;

import com.chatsphere.model.ChatGroup;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;

public interface GroupRepository extends JpaRepository<ChatGroup, Long> {

    @Query("SELECT g FROM ChatGroup g JOIN GroupMember gm ON g.id = gm.id.groupId WHERE gm.id.userId = :userId AND gm.status = 'ACTIVE'")
    List<ChatGroup> findGroupsByUserId(Long userId);
}
