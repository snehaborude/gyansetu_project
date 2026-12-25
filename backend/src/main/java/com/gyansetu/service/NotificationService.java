package com.gyansetu.service;

import com.gyansetu.dto.NotificationResponseDTO;
import com.gyansetu.entity.Notification;
import com.gyansetu.entity.NotificationType;
import com.gyansetu.entity.User;
import com.gyansetu.exception.ResourceNotFoundException;
import com.gyansetu.repository.NotificationRepository;
import com.gyansetu.security.CustomUserDetails;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Manages in-app notifications with duplicate prevention.
 */
@Service
public class NotificationService {

    public static final String REF_DONATION_REQUEST = "DONATION_REQUEST";

    private final NotificationRepository notificationRepository;

    public NotificationService(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    /**
     * Creates a notification only if an identical notification for the same user, type,
     * and reference does not already exist (prevents duplicates).
     */
    @Transactional
    public void sendUniqueNotification(
            User recipient,
            String title,
            String message,
            NotificationType type,
            String referenceType,
            Long referenceId
    ) {
        if (recipient == null || recipient.getId() == null) {
            return;
        }

        if (referenceType != null && referenceId != null
                && notificationRepository.existsByUserIdAndNotificationTypeAndReferenceTypeAndReferenceId(
                        recipient.getId(), type, referenceType, referenceId)) {
            return;
        }

        Notification notification = Notification.builder()
                .user(recipient)
                .title(title)
                .message(message)
                .notificationType(type)
                .read(false)
                .referenceType(referenceType)
                .referenceId(referenceId)
                .build();

        notificationRepository.save(notification);
    }

    @Transactional(readOnly = true)
    public List<NotificationResponseDTO> getMyNotifications(CustomUserDetails currentUser) {
        if (currentUser == null) {
            throw new AccessDeniedException("Authentication is required.");
        }
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(currentUser.getId()).stream()
                .map(NotificationResponseDTO::fromEntity)
                .toList();
    }

    @Transactional
    public NotificationResponseDTO markAsRead(Long notificationId, CustomUserDetails currentUser) {
        if (currentUser == null) {
            throw new AccessDeniedException("Authentication is required.");
        }
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found with ID: " + notificationId));

        if (!notification.getUser().getId().equals(currentUser.getId())) {
            throw new AccessDeniedException("You cannot modify another user's notification.");
        }

        notification.setRead(true);
        return NotificationResponseDTO.fromEntity(notificationRepository.save(notification));
    }
}
