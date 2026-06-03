package com.chatsphere.repository;

import com.chatsphere.model.Friend;
import com.chatsphere.model.FriendId;
import com.chatsphere.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;

public interface FriendRepository extends JpaRepository<Friend, FriendId> {

    @Query("SELECT f.friend FROM Friend f WHERE f.id.userId = :userId AND f.status = 'ACTIVE'")
    List<User> findActiveFriends(Long userId);
}
