package com.chatsphere.model;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "friends")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Friend {

    @EmbeddedId
    private FriendId id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private FriendStatus status = FriendStatus.ACTIVE;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("userId")
    @JoinColumn(name = "user_id")
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("friendId")
    @JoinColumn(name = "friend_id")
    private User friend;
}
