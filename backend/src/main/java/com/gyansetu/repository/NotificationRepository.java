package com.gyansetu.repository;

import com.gyansetu.entity.Notification;
import com.gyansetu.entity.NotificationType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {

    List<Notification> findByUserIdOrderByCreatedAtDesc(Long userId);

    long countByUserIdAndReadFalse(Long userId);

    // Prevents generating duplicate notifications for the same event & reference.
    boolean existsByUserIdAndNotificationTypeAndReferenceTypeAndReferenceId(
            Long userId,
            NotificationType notificationType,
            String referenceType,
            Long referenceId
    );
}
