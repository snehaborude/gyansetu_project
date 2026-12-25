package com.gyansetu.service;

import com.gyansetu.entity.Notification;
import com.gyansetu.entity.NotificationType;
import com.gyansetu.entity.Role;
import com.gyansetu.entity.User;
import com.gyansetu.repository.NotificationRepository;
import com.gyansetu.security.CustomUserDetails;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class NotificationServiceTest {

    @Mock
    private NotificationRepository notificationRepository;

    @InjectMocks
    private NotificationService notificationService;

    @Test
    void sendUniqueNotification_skipsDuplicateForSameReference() {
        User donor = User.builder().id(1L).fullName("Donor").email("d@e.com").role(Role.DONOR).build();
        when(notificationRepository.existsByUserIdAndNotificationTypeAndReferenceTypeAndReferenceId(
                1L, NotificationType.REQUEST_RECEIVED, "DONATION_REQUEST", 50L))
                .thenReturn(true);

        notificationService.sendUniqueNotification(
                donor, "Title", "Message", NotificationType.REQUEST_RECEIVED, "DONATION_REQUEST", 50L);

        verify(notificationRepository, never()).save(any());
    }

    @Test
    void sendUniqueNotification_savesWhenNotDuplicate() {
        User donor = User.builder().id(1L).fullName("Donor").email("d@e.com").role(Role.DONOR).build();
        when(notificationRepository.existsByUserIdAndNotificationTypeAndReferenceTypeAndReferenceId(
                1L, NotificationType.REQUEST_RECEIVED, "DONATION_REQUEST", 50L))
                .thenReturn(false);

        notificationService.sendUniqueNotification(
                donor, "Title", "Message", NotificationType.REQUEST_RECEIVED, "DONATION_REQUEST", 50L);

        verify(notificationRepository).save(any(Notification.class));
    }

    @Test
    void markAsRead_blocksOtherUsers() {
        User owner = User.builder().id(1L).fullName("Owner").email("o@e.com").role(Role.DONOR).build();
        User intruder = User.builder().id(2L).fullName("Intruder").email("i@e.com").role(Role.NGO).build();
        Notification n = Notification.builder()
                .id(99L).user(owner).title("Hi").message("Msg").notificationType(NotificationType.SYSTEM).build();

        when(notificationRepository.findById(99L)).thenReturn(Optional.of(n));

        assertThrows(AccessDeniedException.class,
                () -> notificationService.markAsRead(99L, new CustomUserDetails(intruder)));
        assertTrue(!n.isRead());
    }
}
