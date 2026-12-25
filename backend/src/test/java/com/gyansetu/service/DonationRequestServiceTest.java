package com.gyansetu.service;

import com.gyansetu.dto.DonationActionRequestDTO;
import com.gyansetu.dto.DonationRequestCreateDTO;
import com.gyansetu.dto.DonationRequestResponseDTO;
import com.gyansetu.entity.Book;
import com.gyansetu.entity.BookCondition;
import com.gyansetu.entity.BookStatus;
import com.gyansetu.entity.Category;
import com.gyansetu.entity.DonationRequest;
import com.gyansetu.entity.DonationRequestStatus;
import com.gyansetu.entity.DonationStatusHistory;
import com.gyansetu.entity.HistoryEntityType;
import com.gyansetu.entity.NGOProfile;
import com.gyansetu.entity.NotificationType;
import com.gyansetu.entity.OrganizationType;
import com.gyansetu.entity.Role;
import com.gyansetu.entity.User;
import com.gyansetu.entity.VerificationStatus;
import com.gyansetu.exception.DuplicateResourceException;
import com.gyansetu.exception.InvalidOperationException;
import com.gyansetu.repository.BookRepository;
import com.gyansetu.repository.DonationRequestRepository;
import com.gyansetu.repository.DonationStatusHistoryRepository;
import com.gyansetu.repository.NGOProfileRepository;
import com.gyansetu.repository.UserRepository;
import com.gyansetu.security.CustomUserDetails;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DonationRequestServiceTest {

    @Mock
    private DonationRequestRepository donationRequestRepository;
    @Mock
    private BookRepository bookRepository;
    @Mock
    private NGOProfileRepository ngoProfileRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private DonationStatusHistoryRepository historyRepository;
    @Mock
    private NotificationService notificationService;

    @InjectMocks
    private DonationRequestService donationRequestService;

    private User donor1;
    private User otherDonor;
    private User ngoUser1;
    private User ngoUser2;
    private NGOProfile verifiedNgo1;
    private NGOProfile verifiedNgo2;
    private NGOProfile pendingNgo;
    private Book availableBook;

    @BeforeEach
    void setUp() {
        donor1 = User.builder().id(1L).fullName("Aarav Donor").email("donor1@example.com")
                .passwordHash("h").role(Role.DONOR).active(true).build();
        otherDonor = User.builder().id(2L).fullName("Other Donor").email("donor2@example.com")
                .passwordHash("h").role(Role.DONOR).active(true).build();
        ngoUser1 = User.builder().id(10L).fullName("NGO One").email("ngo1@org.in")
                .passwordHash("h").role(Role.NGO).active(true).build();
        ngoUser2 = User.builder().id(11L).fullName("NGO Two").email("ngo2@org.in")
                .passwordHash("h").role(Role.NGO).active(true).build();

        verifiedNgo1 = NGOProfile.builder().id(100L).user(ngoUser1).organizationName("Vidya Setu")
                .organizationType(OrganizationType.NGO).registrationNumber("REG-1")
                .verificationStatus(VerificationStatus.VERIFIED).build();
        verifiedNgo2 = NGOProfile.builder().id(101L).user(ngoUser2).organizationName("Gyan Deep")
                .organizationType(OrganizationType.SCHOOL).registrationNumber("REG-2")
                .verificationStatus(VerificationStatus.VERIFIED).build();
        pendingNgo = NGOProfile.builder().id(102L).user(ngoUser2).organizationName("Pending Trust")
                .organizationType(OrganizationType.TRUST).registrationNumber("REG-3")
                .verificationStatus(VerificationStatus.PENDING).build();

        Category cat = Category.builder().id(5L).name("Engineering").active(true).build();
        availableBook = Book.builder().id(50L).donor(donor1).category(cat).title("Clean Code")
                .bookCondition(BookCondition.GOOD).status(BookStatus.AVAILABLE)
                .pickupAddress("FC Road").pickupCity("Pune").pickupState("MH").pickupPincode("411004")
                .version(0L).build();
    }

    @Test
    void createRequest_succeedsForVerifiedNgoAndRecordsHistoryAndNotification() {
        when(ngoProfileRepository.findByUserId(10L)).thenReturn(Optional.of(verifiedNgo1));
        when(bookRepository.findByIdForUpdate(50L)).thenReturn(Optional.of(availableBook));
        when(donationRequestRepository.existsByBookIdAndNgoProfileIdAndStatusIn(
                eq(50L), eq(100L), any())).thenReturn(false);
        when(userRepository.findById(10L)).thenReturn(Optional.of(ngoUser1));
        when(donationRequestRepository.saveAndFlush(any(DonationRequest.class))).thenAnswer(inv -> {
            DonationRequest r = inv.getArgument(0);
            r.setId(500L);
            return r;
        });
        when(bookRepository.saveAndFlush(any(Book.class))).thenAnswer(inv -> inv.getArgument(0));

        DonationRequestCreateDTO dto = new DonationRequestCreateDTO(50L, "Needed for rural library");
        DonationRequestResponseDTO response =
                donationRequestService.createRequest(dto, new CustomUserDetails(ngoUser1));

        assertEquals(500L, response.getId());
        assertEquals(DonationRequestStatus.PENDING, response.getStatus());
        assertEquals(BookStatus.REQUESTED, availableBook.getStatus());

        ArgumentCaptor<DonationStatusHistory> historyCaptor = ArgumentCaptor.forClass(DonationStatusHistory.class);
        verify(historyRepository, atLeastOnce()).save(historyCaptor.capture());
        List<DonationStatusHistory> savedHistories = historyCaptor.getAllValues();
        assertEquals(2, savedHistories.size());
        assertEquals(HistoryEntityType.BOOK, savedHistories.get(0).getEntityType());
        assertEquals("AVAILABLE", savedHistories.get(0).getPreviousStatus());
        assertEquals("REQUESTED", savedHistories.get(0).getNewStatus());
        assertEquals(HistoryEntityType.REQUEST, savedHistories.get(1).getEntityType());
        assertEquals("PENDING", savedHistories.get(1).getNewStatus());

        verify(notificationService).sendUniqueNotification(
                eq(donor1), anyString(), anyString(),
                eq(NotificationType.REQUEST_RECEIVED), eq(NotificationService.REF_DONATION_REQUEST), eq(500L));
    }

    @Test
    void createRequest_rejectsUnverifiedNgo() {
        when(ngoProfileRepository.findByUserId(11L)).thenReturn(Optional.of(pendingNgo));

        DonationRequestCreateDTO dto = new DonationRequestCreateDTO(50L, "Need book");
        assertThrows(AccessDeniedException.class,
                () -> donationRequestService.createRequest(dto, new CustomUserDetails(ngoUser2)));
        verify(donationRequestRepository, never()).saveAndFlush(any());
    }

    @Test
    void createRequest_rejectsDuplicateActiveRequestBySameNgo() {
        availableBook.setStatus(BookStatus.REQUESTED);
        when(ngoProfileRepository.findByUserId(10L)).thenReturn(Optional.of(verifiedNgo1));
        when(bookRepository.findByIdForUpdate(50L)).thenReturn(Optional.of(availableBook));
        when(donationRequestRepository.existsByBookIdAndNgoProfileIdAndStatusIn(
                eq(50L), eq(100L), any())).thenReturn(true);

        DonationRequestCreateDTO dto = new DonationRequestCreateDTO(50L, "Duplicate");
        assertThrows(DuplicateResourceException.class,
                () -> donationRequestService.createRequest(dto, new CustomUserDetails(ngoUser1)));
    }

    @Test
    void acceptRequest_acceptsOneAndAutoRejectsCompetingPendingRequests() {
        availableBook.setStatus(BookStatus.REQUESTED);
        DonationRequest req1 = DonationRequest.builder().id(500L).book(availableBook)
                .ngoProfile(verifiedNgo1).status(DonationRequestStatus.PENDING).build();
        DonationRequest req2 = DonationRequest.builder().id(501L).book(availableBook)
                .ngoProfile(verifiedNgo2).status(DonationRequestStatus.PENDING).build();

        when(donationRequestRepository.findById(500L)).thenReturn(Optional.of(req1));
        when(bookRepository.findByIdForUpdate(50L)).thenReturn(Optional.of(availableBook));
        when(donationRequestRepository.existsByBookIdAndStatusIn(eq(50L), any())).thenReturn(false);
        when(userRepository.findById(1L)).thenReturn(Optional.of(donor1));
        when(donationRequestRepository.saveAndFlush(any(DonationRequest.class))).thenAnswer(inv -> inv.getArgument(0));
        when(donationRequestRepository.findByBookIdAndStatusAndIdNot(50L, DonationRequestStatus.PENDING, 500L))
                .thenReturn(List.of(req2));
        when(bookRepository.saveAndFlush(any(Book.class))).thenAnswer(inv -> inv.getArgument(0));

        DonationRequestResponseDTO accepted = donationRequestService.acceptRequest(
                500L, new DonationActionRequestDTO("Please pick up tomorrow"), new CustomUserDetails(donor1));

        assertEquals(DonationRequestStatus.ACCEPTED, accepted.getStatus());
        assertNotNull(accepted.getAcceptedAt());
        assertEquals(DonationRequestStatus.REJECTED, req2.getStatus());
        assertEquals(BookStatus.ACCEPTED, availableBook.getStatus());

        verify(notificationService).sendUniqueNotification(
                eq(ngoUser1), anyString(), anyString(),
                eq(NotificationType.REQUEST_ACCEPTED), eq(NotificationService.REF_DONATION_REQUEST), eq(500L));
        verify(notificationService).sendUniqueNotification(
                eq(ngoUser2), anyString(), anyString(),
                eq(NotificationType.REQUEST_REJECTED), eq(NotificationService.REF_DONATION_REQUEST), eq(501L));
    }

    @Test
    void acceptRequest_blocksWrongDonorAndNonPendingRequest() {
        DonationRequest req = DonationRequest.builder().id(500L).book(availableBook)
                .ngoProfile(verifiedNgo1).status(DonationRequestStatus.REJECTED).build();

        when(donationRequestRepository.findById(500L)).thenReturn(Optional.of(req));
        when(bookRepository.findByIdForUpdate(50L)).thenReturn(Optional.of(availableBook));

        assertThrows(AccessDeniedException.class,
                () -> donationRequestService.acceptRequest(500L, null, new CustomUserDetails(otherDonor)));

        assertThrows(InvalidOperationException.class,
                () -> donationRequestService.acceptRequest(500L, null, new CustomUserDetails(donor1)));
    }

    @Test
    void rejectRequest_revertsBookToAvailableWhenNoPendingRequestsRemain() {
        availableBook.setStatus(BookStatus.REQUESTED);
        DonationRequest req = DonationRequest.builder().id(500L).book(availableBook)
                .ngoProfile(verifiedNgo1).status(DonationRequestStatus.PENDING).build();

        when(donationRequestRepository.findById(500L)).thenReturn(Optional.of(req));
        when(bookRepository.findByIdForUpdate(50L)).thenReturn(Optional.of(availableBook));
        when(userRepository.findById(1L)).thenReturn(Optional.of(donor1));
        when(donationRequestRepository.saveAndFlush(any(DonationRequest.class))).thenAnswer(inv -> inv.getArgument(0));
        when(donationRequestRepository.existsByBookIdAndStatusIn(50L, List.of(DonationRequestStatus.PENDING)))
                .thenReturn(false);
        when(bookRepository.saveAndFlush(any(Book.class))).thenAnswer(inv -> inv.getArgument(0));

        DonationRequestResponseDTO rejected = donationRequestService.rejectRequest(
                500L, new DonationActionRequestDTO("Book damaged"), new CustomUserDetails(donor1));

        assertEquals(DonationRequestStatus.REJECTED, rejected.getStatus());
        assertEquals("Book damaged", rejected.getRejectionReason());
        assertEquals(BookStatus.AVAILABLE, availableBook.getStatus());
    }

    @Test
    void pickupAndDeliveryConfirmation_enforceStrictOrderAndOwnership() {
        availableBook.setStatus(BookStatus.ACCEPTED);
        DonationRequest req = DonationRequest.builder().id(500L).book(availableBook)
                .ngoProfile(verifiedNgo1).status(DonationRequestStatus.ACCEPTED).build();

        // Cannot confirm delivery before pickup.
        when(donationRequestRepository.findById(500L)).thenReturn(Optional.of(req));
        assertThrows(InvalidOperationException.class,
                () -> donationRequestService.confirmDelivery(500L, null, new CustomUserDetails(ngoUser1)));

        // Donor marks pickup.
        when(bookRepository.findByIdForUpdate(50L)).thenReturn(Optional.of(availableBook));
        when(userRepository.findById(1L)).thenReturn(Optional.of(donor1));
        when(donationRequestRepository.saveAndFlush(any(DonationRequest.class))).thenAnswer(inv -> inv.getArgument(0));
        when(bookRepository.saveAndFlush(any(Book.class))).thenAnswer(inv -> inv.getArgument(0));

        DonationRequestResponseDTO pickedUp = donationRequestService.markPickedUp(
                500L, new DonationActionRequestDTO("Handed over"), new CustomUserDetails(donor1));
        assertEquals(DonationRequestStatus.PICKED_UP, pickedUp.getStatus());
        assertEquals(BookStatus.PICKED_UP, availableBook.getStatus());
        verify(notificationService).sendUniqueNotification(
                eq(ngoUser1), anyString(), anyString(),
                eq(NotificationType.BOOK_PICKED_UP), eq(NotificationService.REF_DONATION_REQUEST), eq(500L));

        // Wrong NGO cannot confirm delivery.
        assertThrows(AccessDeniedException.class,
                () -> donationRequestService.confirmDelivery(500L, null, new CustomUserDetails(ngoUser2)));

        // Correct NGO confirms delivery.
        when(userRepository.findById(10L)).thenReturn(Optional.of(ngoUser1));
        DonationRequestResponseDTO delivered = donationRequestService.confirmDelivery(
                500L, new DonationActionRequestDTO("Received safely"), new CustomUserDetails(ngoUser1));
        assertEquals(DonationRequestStatus.DELIVERED, delivered.getStatus());
        assertEquals(BookStatus.DELIVERED, availableBook.getStatus());
        verify(notificationService).sendUniqueNotification(
                eq(donor1), anyString(), anyString(),
                eq(NotificationType.BOOK_DELIVERED), eq(NotificationService.REF_DONATION_REQUEST), eq(500L));
    }

    @Test
    void getRequestById_blocksUnauthorizedUsers() {
        DonationRequest req = DonationRequest.builder().id(500L).book(availableBook)
                .ngoProfile(verifiedNgo1).status(DonationRequestStatus.PENDING).build();
        when(donationRequestRepository.findById(500L)).thenReturn(Optional.of(req));

        assertThrows(AccessDeniedException.class,
                () -> donationRequestService.getRequestById(500L, new CustomUserDetails(ngoUser2)));
        assertThrows(AccessDeniedException.class,
                () -> donationRequestService.getRequestById(500L, new CustomUserDetails(otherDonor)));
    }
}
