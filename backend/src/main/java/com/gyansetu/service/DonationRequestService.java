package com.gyansetu.service;

import com.gyansetu.dto.DonationActionRequestDTO;
import com.gyansetu.dto.DonationRequestCreateDTO;
import com.gyansetu.dto.DonationRequestResponseDTO;
import com.gyansetu.dto.DonationStatusHistoryResponseDTO;
import com.gyansetu.entity.Book;
import com.gyansetu.entity.BookStatus;
import com.gyansetu.entity.DonationRequest;
import com.gyansetu.entity.DonationRequestStatus;
import com.gyansetu.entity.DonationStatusHistory;
import com.gyansetu.entity.HistoryEntityType;
import com.gyansetu.entity.NGOProfile;
import com.gyansetu.entity.NotificationType;
import com.gyansetu.entity.Role;
import com.gyansetu.entity.User;
import com.gyansetu.entity.VerificationStatus;
import com.gyansetu.exception.DuplicateResourceException;
import com.gyansetu.exception.InvalidOperationException;
import com.gyansetu.exception.ResourceNotFoundException;
import com.gyansetu.repository.BookRepository;
import com.gyansetu.repository.DonationRequestRepository;
import com.gyansetu.repository.DonationStatusHistoryRepository;
import com.gyansetu.repository.NGOProfileRepository;
import com.gyansetu.repository.UserRepository;
import com.gyansetu.security.CustomUserDetails;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

/**
 * Manages donation requests, donor accept/reject decisions, and pickup/delivery tracking.
 * Uses pessimistic locking on the Book row so concurrent accepts can't double-assign a book.
 */
@Slf4j
@Service
public class DonationRequestService {

    private static final List<DonationRequestStatus> ACTIVE_NGO_REQUEST_STATUSES = List.of(
            DonationRequestStatus.PENDING,
            DonationRequestStatus.ACCEPTED,
            DonationRequestStatus.PICKED_UP
    );

    private static final List<DonationRequestStatus> COMMITTED_REQUEST_STATUSES = List.of(
            DonationRequestStatus.ACCEPTED,
            DonationRequestStatus.PICKED_UP,
            DonationRequestStatus.DELIVERED
    );

    private final DonationRequestRepository donationRequestRepository;
    private final BookRepository bookRepository;
    private final NGOProfileRepository ngoProfileRepository;
    private final UserRepository userRepository;
    private final DonationStatusHistoryRepository historyRepository;
    private final NotificationService notificationService;

    public DonationRequestService(
            DonationRequestRepository donationRequestRepository,
            BookRepository bookRepository,
            NGOProfileRepository ngoProfileRepository,
            UserRepository userRepository,
            DonationStatusHistoryRepository historyRepository,
            NotificationService notificationService
    ) {
        this.donationRequestRepository = donationRequestRepository;
        this.bookRepository = bookRepository;
        this.ngoProfileRepository = ngoProfileRepository;
        this.userRepository = userRepository;
        this.historyRepository = historyRepository;
        this.notificationService = notificationService;
    }

    @Transactional
    public DonationRequestResponseDTO createRequest(
            DonationRequestCreateDTO requestDto,
            CustomUserDetails currentUser
    ) {
        if (currentUser == null || currentUser.getRole() != Role.NGO) {
            throw new AccessDeniedException("Only NGO users can request donated books.");
        }

        NGOProfile ngoProfile = ngoProfileRepository.findByUserId(currentUser.getId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Please complete your NGO profile before requesting books."));

        if (ngoProfile.getVerificationStatus() != VerificationStatus.VERIFIED) {
            throw new AccessDeniedException("Only VERIFIED NGOs can request books.");
        }

        Book book = bookRepository.findByIdForUpdate(requestDto.getBookId())
                .orElseThrow(() -> new ResourceNotFoundException("Book not found with ID: " + requestDto.getBookId()));

        if (book.getStatus() != BookStatus.AVAILABLE && book.getStatus() != BookStatus.REQUESTED) {
            throw new InvalidOperationException("This book is no longer available for requests.");
        }

        if (donationRequestRepository.existsByBookIdAndNgoProfileIdAndStatusIn(
                book.getId(), ngoProfile.getId(), ACTIVE_NGO_REQUEST_STATUSES)) {
            throw new DuplicateResourceException("Your NGO already has an active request for this book.");
        }

        User actor = loadActor(currentUser.getId());

        DonationRequest donationRequest = DonationRequest.builder()
                .book(book)
                .ngoProfile(ngoProfile)
                .status(DonationRequestStatus.PENDING)
                .requestMessage(trimToNull(requestDto.getRequestMessage()))
                .build();

        DonationRequest savedRequest = donationRequestRepository.saveAndFlush(donationRequest);

        // Transition book from AVAILABLE -> REQUESTED on the first pending request.
        if (book.getStatus() == BookStatus.AVAILABLE) {
            BookStatus previousBookStatus = book.getStatus();
            book.setStatus(BookStatus.REQUESTED);
            bookRepository.saveAndFlush(book);
            saveHistory(book, savedRequest, HistoryEntityType.BOOK,
                    previousBookStatus.name(), BookStatus.REQUESTED.name(),
                    actor, "Book received a donation request.");
        }

        saveHistory(book, savedRequest, HistoryEntityType.REQUEST,
                null, DonationRequestStatus.PENDING.name(),
                actor, savedRequest.getRequestMessage());

        notificationService.sendUniqueNotification(
                book.getDonor(),
                "New Book Donation Request",
                ngoProfile.getOrganizationName() + " requested your book \"" + book.getTitle() + "\".",
                NotificationType.REQUEST_RECEIVED,
                NotificationService.REF_DONATION_REQUEST,
                savedRequest.getId()
        );

        log.info("Donation request created: requestId={}, bookId={}, ngoProfileId={}",
                savedRequest.getId(), book.getId(), ngoProfile.getId());

        return DonationRequestResponseDTO.fromEntity(savedRequest);
    }

    @Transactional(readOnly = true)
    public List<DonationRequestResponseDTO> getMyRequests(CustomUserDetails currentUser) {
        if (currentUser == null || currentUser.getRole() != Role.NGO) {
            throw new AccessDeniedException("Only NGO users can view their submitted requests.");
        }
        NGOProfile ngoProfile = ngoProfileRepository.findByUserId(currentUser.getId())
                .orElseThrow(() -> new ResourceNotFoundException("NGO profile not found for the logged-in user."));

        return donationRequestRepository.findByNgoProfileIdOrderByCreatedAtDesc(ngoProfile.getId()).stream()
                .map(DonationRequestResponseDTO::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<DonationRequestResponseDTO> getDonorRequests(CustomUserDetails currentUser) {
        if (currentUser == null || currentUser.getRole() != Role.DONOR) {
            throw new AccessDeniedException("Only DONOR users can view incoming book requests.");
        }
        return donationRequestRepository.findByBookDonorIdOrderByCreatedAtDesc(currentUser.getId()).stream()
                .map(DonationRequestResponseDTO::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public DonationRequestResponseDTO getRequestById(Long requestId, CustomUserDetails currentUser) {
        DonationRequest request = loadAuthorizedRequestForView(requestId, currentUser);
        return DonationRequestResponseDTO.fromEntity(request);
    }

    @Transactional(readOnly = true)
    public List<DonationStatusHistoryResponseDTO> getRequestHistory(Long requestId, CustomUserDetails currentUser) {
        DonationRequest request = loadAuthorizedRequestForView(requestId, currentUser);
        return historyRepository.findByDonationRequestIdOrderByChangedAtAsc(request.getId()).stream()
                .map(DonationStatusHistoryResponseDTO::fromEntity)
                .toList();
    }

    @Transactional
    public DonationRequestResponseDTO acceptRequest(
            Long requestId,
            DonationActionRequestDTO actionDto,
            CustomUserDetails currentUser
    ) {
        if (currentUser == null || currentUser.getRole() != Role.DONOR) {
            throw new AccessDeniedException("Only DONOR users can accept donation requests.");
        }

        DonationRequest request = donationRequestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Donation request not found with ID: " + requestId));

        // Lock the Book row to guarantee only ONE concurrent accept succeeds for this book.
        Book book = bookRepository.findByIdForUpdate(request.getBook().getId())
                .orElseThrow(() -> new ResourceNotFoundException("Book not found."));

        if (!book.getDonor().getId().equals(currentUser.getId())) {
            throw new AccessDeniedException("You can only accept requests for books you donated.");
        }

        if (request.getStatus() != DonationRequestStatus.PENDING) {
            throw new InvalidOperationException(
                    "Only PENDING requests can be accepted. Current status: " + request.getStatus());
        }

        if (book.getStatus() != BookStatus.AVAILABLE && book.getStatus() != BookStatus.REQUESTED) {
            throw new InvalidOperationException(
                    "Book is already committed (" + book.getStatus() + ") and cannot accept another request.");
        }

        if (donationRequestRepository.existsByBookIdAndStatusIn(book.getId(), COMMITTED_REQUEST_STATUSES)) {
            throw new InvalidOperationException("Another request for this book has already been accepted.");
        }

        User actor = loadActor(currentUser.getId());
        Instant now = Instant.now();
        String note = actionDto != null ? trimToNull(actionDto.getNote()) : null;

        request.setStatus(DonationRequestStatus.ACCEPTED);
        request.setAcceptedAt(now);
        request.setDonorResponseNote(note);
        DonationRequest accepted = donationRequestRepository.saveAndFlush(request);

        saveHistory(book, accepted, HistoryEntityType.REQUEST,
                DonationRequestStatus.PENDING.name(), DonationRequestStatus.ACCEPTED.name(),
                actor, note != null ? note : "Request accepted by donor.");

        notificationService.sendUniqueNotification(
                accepted.getNgoProfile().getUser(),
                "Donation Request Accepted",
                "Your request for \"" + book.getTitle() + "\" was accepted by the donor.",
                NotificationType.REQUEST_ACCEPTED,
                NotificationService.REF_DONATION_REQUEST,
                accepted.getId()
        );

        // Atomically auto-reject all other PENDING requests for this book.
        List<DonationRequest> competingRequests = donationRequestRepository.findByBookIdAndStatusAndIdNot(
                book.getId(), DonationRequestStatus.PENDING, accepted.getId());
        for (DonationRequest competing : competingRequests) {
            competing.setStatus(DonationRequestStatus.REJECTED);
            competing.setRejectionReason("Another request for this book was accepted by the donor.");
            donationRequestRepository.save(competing);

            saveHistory(book, competing, HistoryEntityType.REQUEST,
                    DonationRequestStatus.PENDING.name(), DonationRequestStatus.REJECTED.name(),
                    actor, "Auto-rejected because another request was accepted.");

            notificationService.sendUniqueNotification(
                    competing.getNgoProfile().getUser(),
                    "Donation Request Not Selected",
                    "Your request for \"" + book.getTitle() + "\" was closed because another NGO request was accepted.",
                    NotificationType.REQUEST_REJECTED,
                    NotificationService.REF_DONATION_REQUEST,
                    competing.getId()
            );
        }

        BookStatus previousBookStatus = book.getStatus();
        book.setStatus(BookStatus.ACCEPTED);
        bookRepository.saveAndFlush(book);
        saveHistory(book, accepted, HistoryEntityType.BOOK,
                previousBookStatus.name(), BookStatus.ACCEPTED.name(),
                actor, "Book reserved for accepted NGO request #" + accepted.getId());

        log.info("Donation request accepted: requestId={}, bookId={}, autoRejected={}",
                accepted.getId(), book.getId(), competingRequests.size());

        return DonationRequestResponseDTO.fromEntity(accepted);
    }

    @Transactional
    public DonationRequestResponseDTO rejectRequest(
            Long requestId,
            DonationActionRequestDTO actionDto,
            CustomUserDetails currentUser
    ) {
        if (currentUser == null || currentUser.getRole() != Role.DONOR) {
            throw new AccessDeniedException("Only DONOR users can reject donation requests.");
        }

        DonationRequest request = donationRequestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Donation request not found with ID: " + requestId));

        Book book = bookRepository.findByIdForUpdate(request.getBook().getId())
                .orElseThrow(() -> new ResourceNotFoundException("Book not found."));

        if (!book.getDonor().getId().equals(currentUser.getId())) {
            throw new AccessDeniedException("You can only reject requests for books you donated.");
        }

        if (request.getStatus() != DonationRequestStatus.PENDING) {
            throw new InvalidOperationException(
                    "Only PENDING requests can be rejected. Current status: " + request.getStatus());
        }

        User actor = loadActor(currentUser.getId());
        String reason = actionDto != null && trimToNull(actionDto.getNote()) != null
                ? trimToNull(actionDto.getNote())
                : "Request declined by donor.";

        request.setStatus(DonationRequestStatus.REJECTED);
        request.setRejectionReason(reason);
        DonationRequest rejected = donationRequestRepository.saveAndFlush(request);

        saveHistory(book, rejected, HistoryEntityType.REQUEST,
                DonationRequestStatus.PENDING.name(), DonationRequestStatus.REJECTED.name(),
                actor, reason);

        notificationService.sendUniqueNotification(
                rejected.getNgoProfile().getUser(),
                "Donation Request Rejected",
                "Your request for \"" + book.getTitle() + "\" was rejected. Reason: " + reason,
                NotificationType.REQUEST_REJECTED,
                NotificationService.REF_DONATION_REQUEST,
                rejected.getId()
        );

        // If no more PENDING requests remain for this book, revert book status from REQUESTED -> AVAILABLE.
        if (book.getStatus() == BookStatus.REQUESTED
                && !donationRequestRepository.existsByBookIdAndStatusIn(
                        book.getId(), List.of(DonationRequestStatus.PENDING))) {
            book.setStatus(BookStatus.AVAILABLE);
            bookRepository.saveAndFlush(book);
            saveHistory(book, rejected, HistoryEntityType.BOOK,
                    BookStatus.REQUESTED.name(), BookStatus.AVAILABLE.name(),
                    actor, "No pending requests remain; book returned to AVAILABLE.");
        }

        log.info("Donation request rejected: requestId={}, bookId={}", rejected.getId(), book.getId());
        return DonationRequestResponseDTO.fromEntity(rejected);
    }

    @Transactional
    public DonationRequestResponseDTO markPickedUp(
            Long requestId,
            DonationActionRequestDTO actionDto,
            CustomUserDetails currentUser
    ) {
        if (currentUser == null || currentUser.getRole() != Role.DONOR) {
            throw new AccessDeniedException("Only DONOR users can mark book pickup.");
        }

        DonationRequest request = donationRequestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Donation request not found with ID: " + requestId));

        Book book = bookRepository.findByIdForUpdate(request.getBook().getId())
                .orElseThrow(() -> new ResourceNotFoundException("Book not found."));

        if (!book.getDonor().getId().equals(currentUser.getId())) {
            throw new AccessDeniedException("You can only mark pickup for books you donated.");
        }

        if (request.getStatus() != DonationRequestStatus.ACCEPTED) {
            throw new InvalidOperationException(
                    "Only ACCEPTED requests can be marked as PICKED_UP. Current status: " + request.getStatus());
        }

        User actor = loadActor(currentUser.getId());
        String remarks = actionDto != null && trimToNull(actionDto.getNote()) != null
                ? trimToNull(actionDto.getNote())
                : "Book handed over for pickup.";

        request.setStatus(DonationRequestStatus.PICKED_UP);
        request.setPickedUpAt(Instant.now());
        DonationRequest pickedUp = donationRequestRepository.saveAndFlush(request);

        BookStatus previousBookStatus = book.getStatus();
        book.setStatus(BookStatus.PICKED_UP);
        bookRepository.saveAndFlush(book);

        saveHistory(book, pickedUp, HistoryEntityType.REQUEST,
                DonationRequestStatus.ACCEPTED.name(), DonationRequestStatus.PICKED_UP.name(),
                actor, remarks);
        saveHistory(book, pickedUp, HistoryEntityType.BOOK,
                previousBookStatus.name(), BookStatus.PICKED_UP.name(),
                actor, remarks);

        notificationService.sendUniqueNotification(
                pickedUp.getNgoProfile().getUser(),
                "Book Marked as Picked Up",
                "The donor marked \"" + book.getTitle() + "\" as picked up. Please confirm delivery once received.",
                NotificationType.BOOK_PICKED_UP,
                NotificationService.REF_DONATION_REQUEST,
                pickedUp.getId()
        );

        log.info("Donation request marked PICKED_UP: requestId={}, bookId={}", pickedUp.getId(), book.getId());
        return DonationRequestResponseDTO.fromEntity(pickedUp);
    }

    @Transactional
    public DonationRequestResponseDTO confirmDelivery(
            Long requestId,
            DonationActionRequestDTO actionDto,
            CustomUserDetails currentUser
    ) {
        if (currentUser == null || currentUser.getRole() != Role.NGO) {
            throw new AccessDeniedException("Only the requesting NGO can confirm book delivery.");
        }

        DonationRequest request = donationRequestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Donation request not found with ID: " + requestId));

        if (!request.getNgoProfile().getUser().getId().equals(currentUser.getId())) {
            throw new AccessDeniedException("Only the NGO that submitted this request can confirm delivery.");
        }

        if (request.getStatus() != DonationRequestStatus.PICKED_UP) {
            throw new InvalidOperationException(
                    "Delivery can only be confirmed after pickup (PICKED_UP). Current status: " + request.getStatus());
        }

        Book book = bookRepository.findByIdForUpdate(request.getBook().getId())
                .orElseThrow(() -> new ResourceNotFoundException("Book not found."));

        User actor = loadActor(currentUser.getId());
        String remarks = actionDto != null && trimToNull(actionDto.getNote()) != null
                ? trimToNull(actionDto.getNote())
                : "Book delivery confirmed by NGO.";

        request.setStatus(DonationRequestStatus.DELIVERED);
        request.setDeliveredAt(Instant.now());
        DonationRequest delivered = donationRequestRepository.saveAndFlush(request);

        BookStatus previousBookStatus = book.getStatus();
        book.setStatus(BookStatus.DELIVERED);
        bookRepository.saveAndFlush(book);

        saveHistory(book, delivered, HistoryEntityType.REQUEST,
                DonationRequestStatus.PICKED_UP.name(), DonationRequestStatus.DELIVERED.name(),
                actor, remarks);
        saveHistory(book, delivered, HistoryEntityType.BOOK,
                previousBookStatus.name(), BookStatus.DELIVERED.name(),
                actor, remarks);

        notificationService.sendUniqueNotification(
                book.getDonor(),
                "Book Delivery Confirmed",
                delivered.getNgoProfile().getOrganizationName()
                        + " confirmed delivery of \"" + book.getTitle() + "\". Thank you for donating!",
                NotificationType.BOOK_DELIVERED,
                NotificationService.REF_DONATION_REQUEST,
                delivered.getId()
        );

        log.info("Donation request marked DELIVERED: requestId={}, bookId={}", delivered.getId(), book.getId());
        return DonationRequestResponseDTO.fromEntity(delivered);
    }

    private DonationRequest loadAuthorizedRequestForView(Long requestId, CustomUserDetails currentUser) {
        if (currentUser == null) {
            throw new AccessDeniedException("Authentication is required.");
        }
        DonationRequest request = donationRequestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Donation request not found with ID: " + requestId));

        boolean isAdmin = currentUser.getRole() == Role.ADMIN;
        boolean isOwningDonor = request.getBook().getDonor().getId().equals(currentUser.getId());
        boolean isRequestingNgo = request.getNgoProfile().getUser().getId().equals(currentUser.getId());

        if (!isAdmin && !isOwningDonor && !isRequestingNgo) {
            throw new AccessDeniedException("You do not have permission to view this donation request.");
        }
        return request;
    }

    private User loadActor(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found."));
    }

    private void saveHistory(
            Book book,
            DonationRequest request,
            HistoryEntityType entityType,
            String previousStatus,
            String newStatus,
            User changedBy,
            String remarks
    ) {
        DonationStatusHistory history = DonationStatusHistory.builder()
                .book(book)
                .donationRequest(request)
                .entityType(entityType)
                .previousStatus(previousStatus)
                .newStatus(newStatus)
                .changedBy(changedBy)
                .remarks(remarks)
                .build();
        historyRepository.save(history);
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
