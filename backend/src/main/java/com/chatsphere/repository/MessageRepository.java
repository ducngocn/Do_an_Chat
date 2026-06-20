package com.chatsphere.repository;

import com.chatsphere.model.Message;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

public interface MessageRepository extends JpaRepository<Message, Long> {

    /** Lấy danh sách sender_id có tin nhắn chưa đọc gửi đến receiverId */
    @Query("""
        SELECT DISTINCT m.senderId FROM Message m
        WHERE m.receiverId = :receiverId
          AND m.isRead = false
          AND m.groupId IS NULL
    """)
    Set<Long> findUnreadSenderIds(@Param("receiverId") Long receiverId);

    /** Lấy thời gian tin nhắn cuối cùng với từng người dùng (dùng để sắp xếp sidebar) */
    @Query(value = """
        SELECT partner_id, MAX(created_at) AS last_message_at
        FROM (
            SELECT receiver_id AS partner_id, created_at
            FROM messages
            WHERE sender_id = :userId AND group_id IS NULL
            UNION ALL
            SELECT sender_id AS partner_id, created_at
            FROM messages
            WHERE receiver_id = :userId AND group_id IS NULL
        ) t
        GROUP BY partner_id
    """, nativeQuery = true)
    List<Object[]> findLastMessageTimePerPartner(@Param("userId") Long userId);

    // Cursor-based: lấy tin nhắn P2P trước một messageId nhất định
    @Query("""
        SELECT m FROM Message m
        WHERE ((m.senderId = :userId AND m.receiverId = :partnerId)
            OR (m.senderId = :partnerId AND m.receiverId = :userId))
          AND m.id < :beforeId
        ORDER BY m.id DESC
    """)
    List<Message> findPrivateHistory(@Param("userId") Long userId,
                                     @Param("partnerId") Long partnerId,
                                     @Param("beforeId") Long beforeId,
                                     Pageable pageable);

    // Lần đầu load (không có beforeId)
    @Query("""
        SELECT m FROM Message m
        WHERE (m.senderId = :userId AND m.receiverId = :partnerId)
           OR (m.senderId = :partnerId AND m.receiverId = :userId)
        ORDER BY m.id DESC
    """)
    List<Message> findPrivateHistoryFirst(@Param("userId") Long userId,
                                          @Param("partnerId") Long partnerId,
                                          Pageable pageable);

    // Group chat: lọc theo joinedAt của thành viên (SRS yêu cầu)
    @Query("""
        SELECT m FROM Message m
        WHERE m.groupId = :groupId
          AND m.createdAt >= :joinedAt
          AND m.id < :beforeId
        ORDER BY m.id DESC
    """)
    List<Message> findGroupHistory(@Param("groupId") Long groupId,
                                   @Param("joinedAt") LocalDateTime joinedAt,
                                   @Param("beforeId") Long beforeId,
                                   Pageable pageable);

    @Query("""
        SELECT m FROM Message m
        WHERE m.groupId = :groupId
          AND m.createdAt >= :joinedAt
        ORDER BY m.id DESC
    """)
    List<Message> findGroupHistoryFirst(@Param("groupId") Long groupId,
                                        @Param("joinedAt") LocalDateTime joinedAt,
                                        Pageable pageable);

    // Đánh dấu đã đọc
    @Query("UPDATE Message m SET m.isRead = true WHERE m.senderId = :senderId AND m.receiverId = :receiverId AND m.isRead = false")
    @org.springframework.data.jpa.repository.Modifying
    @org.springframework.transaction.annotation.Transactional
    void markAsRead(@Param("senderId") Long senderId, @Param("receiverId") Long receiverId);

    // Lấy thời điểm bị xóa
    @Query("""
        SELECT MAX(m.createdAt) FROM Message m
        WHERE m.groupId = :groupId
          AND m.type = 'SYSTEM'
          AND m.content LIKE %:searchString%
    """)
    LocalDateTime findRemovalTimestamp(@Param("groupId") Long groupId, @Param("searchString") String searchString);
}
