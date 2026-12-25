package com.gyansetu.service;

import com.gyansetu.dto.BookRequestDTO;
import com.gyansetu.dto.BookResponseDTO;
import com.gyansetu.entity.Book;
import com.gyansetu.entity.BookStatus;
import com.gyansetu.entity.Category;
import com.gyansetu.entity.DonationRequest;
import com.gyansetu.entity.DonationRequestStatus;
import com.gyansetu.entity.DonationStatusHistory;
import com.gyansetu.entity.HistoryEntityType;
import com.gyansetu.entity.NotificationType;
import com.gyansetu.entity.Role;
import com.gyansetu.entity.User;
import com.gyansetu.exception.InvalidOperationException;
import com.gyansetu.exception.ResourceNotFoundException;
import com.gyansetu.repository.BookRepository;
import com.gyansetu.repository.CategoryRepository;
import com.gyansetu.repository.DonationRequestRepository;
import com.gyansetu.repository.DonationStatusHistoryRepository;
import com.gyansetu.repository.UserRepository;
import com.gyansetu.security.CustomUserDetails;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
public class BookService {

    private final BookRepository bookRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final DonationRequestRepository donationRequestRepository;
    private final DonationStatusHistoryRepository historyRepository;
    private final NotificationService notificationService;

    public BookService(
            BookRepository bookRepository,
            CategoryRepository categoryRepository,
            UserRepository userRepository,
            DonationRequestRepository donationRequestRepository,
            DonationStatusHistoryRepository historyRepository,
            NotificationService notificationService
    ) {
        this.bookRepository = bookRepository;
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
        this.donationRequestRepository = donationRequestRepository;
        this.historyRepository = historyRepository;
        this.notificationService = notificationService;
    }

    @Transactional
    public BookResponseDTO donateBook(BookRequestDTO request, CustomUserDetails currentUser) {
        if (currentUser == null || currentUser.getRole() != Role.DONOR) {
            throw new AccessDeniedException("Only DONOR users can list books for donation.");
        }

        User donor = userRepository.findById(currentUser.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated donor account not found."));

        Category category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category not found with ID: " + request.getCategoryId()));
        if (!category.isActive()) {
            throw new InvalidOperationException("Selected category is inactive.");
        }

        Book book = Book.builder()
                .donor(donor)
                .category(category)
                .title(request.getTitle().trim())
                .author(trimToNull(request.getAuthor()))
                .isbn(trimToNull(request.getIsbn()))
                .language(request.getLanguage() != null && !request.getLanguage().isBlank()
                        ? request.getLanguage().trim()
                        : "English")
                .edition(trimToNull(request.getEdition()))
                .description(trimToNull(request.getDescription()))
                .quantity(request.getQuantity() != null ? request.getQuantity() : 1)
                .bookCondition(request.getBookCondition())
                .status(BookStatus.AVAILABLE)
                .pickupAddress(request.getPickupAddress().trim())
                .pickupCity(request.getPickupCity().trim())
                .pickupState(request.getPickupState().trim())
                .pickupPincode(request.getPickupPincode().trim())
                .build();

        return BookResponseDTO.fromEntity(bookRepository.saveAndFlush(book));
    }

    @Transactional
    public BookResponseDTO updateBook(Long bookId, BookRequestDTO request, CustomUserDetails currentUser) {
        if (currentUser == null || currentUser.getRole() != Role.DONOR) {
            throw new AccessDeniedException("Only DONOR users can update their donated books.");
        }

        Book book = bookRepository.findByIdForUpdate(bookId)
                .orElseThrow(() -> new ResourceNotFoundException("Book not found with ID: " + bookId));

        if (!book.getDonor().getId().equals(currentUser.getId())) {
            throw new AccessDeniedException("You can only edit books that you donated.");
        }

        if (book.getStatus() != BookStatus.AVAILABLE && book.getStatus() != BookStatus.REQUESTED) {
            throw new InvalidOperationException(
                    "Books can only be edited while AVAILABLE or REQUESTED. Current status: " + book.getStatus());
        }

        Category category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category not found with ID: " + request.getCategoryId()));
        if (!category.isActive()) {
            throw new InvalidOperationException("Selected category is inactive.");
        }

        book.setCategory(category);
        book.setTitle(request.getTitle().trim());
        book.setAuthor(trimToNull(request.getAuthor()));
        book.setIsbn(trimToNull(request.getIsbn()));
        book.setLanguage(request.getLanguage() != null && !request.getLanguage().isBlank()
                ? request.getLanguage().trim()
                : "English");
        book.setEdition(trimToNull(request.getEdition()));
        book.setDescription(trimToNull(request.getDescription()));
        book.setQuantity(request.getQuantity() != null ? request.getQuantity() : 1);
        book.setBookCondition(request.getBookCondition());
        book.setPickupAddress(request.getPickupAddress().trim());
        book.setPickupCity(request.getPickupCity().trim());
        book.setPickupState(request.getPickupState().trim());
        book.setPickupPincode(request.getPickupPincode().trim());

        return BookResponseDTO.fromEntity(bookRepository.saveAndFlush(book));
    }

    /**
     * Soft-deactivates (cancels) an owned book that has not yet been accepted/picked up/delivered.
     * Cancels any PENDING requests and preserves referential integrity with history rows.
     */
    @Transactional
    public BookResponseDTO deactivateBook(Long bookId, CustomUserDetails currentUser) {
        if (currentUser == null || currentUser.getRole() != Role.DONOR) {
            throw new AccessDeniedException("Only DONOR users can deactivate their donated books.");
        }

        Book book = bookRepository.findByIdForUpdate(bookId)
                .orElseThrow(() -> new ResourceNotFoundException("Book not found with ID: " + bookId));

        if (!book.getDonor().getId().equals(currentUser.getId())) {
            throw new AccessDeniedException("You can only deactivate books that you donated.");
        }

        if (book.getStatus() != BookStatus.AVAILABLE && book.getStatus() != BookStatus.REQUESTED) {
            throw new InvalidOperationException(
                    "Only AVAILABLE or REQUESTED books can be deactivated. Current status: " + book.getStatus());
        }

        User actor = userRepository.findById(currentUser.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated donor account not found."));

        BookStatus previousBookStatus = book.getStatus();
        book.setStatus(BookStatus.CANCELLED);
        Book savedBook = bookRepository.saveAndFlush(book);

        List<DonationRequest> pendingRequests = donationRequestRepository.findByBookIdOrderByCreatedAtDesc(bookId)
                .stream()
                .filter(req -> req.getStatus() == DonationRequestStatus.PENDING)
                .toList();

        Instant now = Instant.now();
        for (DonationRequest pending : pendingRequests) {
            pending.setStatus(DonationRequestStatus.CANCELLED);
            pending.setCancellationReason("Book listing was withdrawn by the donor.");
            pending.setCancelledAt(now);
            donationRequestRepository.save(pending);

            historyRepository.save(DonationStatusHistory.builder()
                    .book(savedBook)
                    .donationRequest(pending)
                    .entityType(HistoryEntityType.REQUEST)
                    .previousStatus(DonationRequestStatus.PENDING.name())
                    .newStatus(DonationRequestStatus.CANCELLED.name())
                    .changedBy(actor)
                    .remarks("Book deactivated by donor.")
                    .build());

            notificationService.sendUniqueNotification(
                    pending.getNgoProfile().getUser(),
                    "Book Listing Withdrawn",
                    "The donor withdrew \"" + savedBook.getTitle() + "\" before accepting requests.",
                    NotificationType.BOOK_CANCELLED,
                    NotificationService.REF_DONATION_REQUEST,
                    pending.getId()
            );
        }

        historyRepository.save(DonationStatusHistory.builder()
                .book(savedBook)
                .entityType(HistoryEntityType.BOOK)
                .previousStatus(previousBookStatus.name())
                .newStatus(BookStatus.CANCELLED.name())
                .changedBy(actor)
                .remarks("Book listing deactivated by donor.")
                .build());

        return BookResponseDTO.fromEntity(savedBook);
    }

    @Transactional(readOnly = true)
    public List<BookResponseDTO> getBrowseableBooks(Long categoryId, String city, String search) {
        List<BookStatus> browseable = List.of(BookStatus.AVAILABLE, BookStatus.REQUESTED);
        String cleanCity = trimToNull(city);
        String cleanSearch = trimToNull(search);

        List<Book> books = (categoryId == null && cleanCity == null && cleanSearch == null)
                ? bookRepository.findByStatusInOrderByCreatedAtDesc(browseable)
                : bookRepository.searchBrowseableBooks(browseable, categoryId, cleanCity, cleanSearch);

        return books.stream()
                .map(BookResponseDTO::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<BookResponseDTO> getMyBooks(CustomUserDetails currentUser) {
        if (currentUser == null || currentUser.getRole() != Role.DONOR) {
            throw new AccessDeniedException("Only DONOR users can view their donated books.");
        }
        return bookRepository.findByDonorIdOrderByCreatedAtDesc(currentUser.getId()).stream()
                .map(BookResponseDTO::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public BookResponseDTO getBookById(Long bookId) {
        Book book = bookRepository.findById(bookId)
                .orElseThrow(() -> new ResourceNotFoundException("Book not found with ID: " + bookId));
        return BookResponseDTO.fromEntity(book);
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
