package com.gyansetu.controller;

import com.gyansetu.dto.CategoryResponseDTO;
import com.gyansetu.dto.PublicBookDTO;
import com.gyansetu.dto.PublicNgoDTO;
import com.gyansetu.dto.PublicStatsDTO;
import com.gyansetu.dto.PublicStoryDTO;
import com.gyansetu.entity.Book;
import com.gyansetu.entity.BookImage;
import com.gyansetu.entity.BookStatus;
import com.gyansetu.entity.DonationRequest;
import com.gyansetu.entity.DonationRequestStatus;
import com.gyansetu.entity.NGOProfile;
import com.gyansetu.entity.OrganizationType;
import com.gyansetu.entity.Role;
import com.gyansetu.entity.VerificationStatus;
import com.gyansetu.exception.ResourceNotFoundException;
import com.gyansetu.repository.BookImageRepository;
import com.gyansetu.repository.BookRepository;
import com.gyansetu.repository.CategoryRepository;
import com.gyansetu.repository.DonationRequestRepository;
import com.gyansetu.repository.NGOProfileRepository;
import com.gyansetu.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Privacy-safe, read-only public API endpoints for unauthenticated discovery pages
 * (Homepage, Explore Books, Find NGOs, Impact Stories).
 *
 * Strictly omits private donor street addresses, emails, phones, registration numbers,
 * and verification documents.
 */
@RestController
@RequestMapping("/api/v1/public")
@Transactional(readOnly = true)
public class PublicCatalogController {

    private static final List<BookStatus> BROWSEABLE_STATUSES =
            List.of(BookStatus.AVAILABLE, BookStatus.REQUESTED);

    private final BookRepository bookRepository;
    private final CategoryRepository categoryRepository;
    private final NGOProfileRepository ngoProfileRepository;
    private final DonationRequestRepository donationRequestRepository;
    private final UserRepository userRepository;
    private BookImageRepository bookImageRepository;

    @Autowired(required = false)
    public void setBookImageRepository(BookImageRepository bookImageRepository) {
        this.bookImageRepository = bookImageRepository;
    }

    public PublicCatalogController(
            BookRepository bookRepository,
            CategoryRepository categoryRepository,
            NGOProfileRepository ngoProfileRepository,
            DonationRequestRepository donationRequestRepository,
            UserRepository userRepository
    ) {
        this.bookRepository = bookRepository;
        this.categoryRepository = categoryRepository;
        this.ngoProfileRepository = ngoProfileRepository;
        this.donationRequestRepository = donationRequestRepository;
        this.userRepository = userRepository;
    }

    @GetMapping("/stats")
    public ResponseEntity<PublicStatsDTO> getPublicStats() {
        List<DonationRequest> delivered =
                donationRequestRepository.findByStatusOrderByCreatedAtDesc(DonationRequestStatus.DELIVERED);
        long deliveredCopies = delivered.stream()
                .map(DonationRequest::getBook)
                .filter(b -> b != null && b.getQuantity() != null)
                .mapToLong(Book::getQuantity)
                .sum();

        PublicStatsDTO stats = PublicStatsDTO.builder()
                .totalBooks(bookRepository.count())
                .availableBooks(bookRepository.countByStatusIn(BROWSEABLE_STATUSES))
                .totalDonors(userRepository.countByRole(Role.DONOR))
                .verifiedNgos(ngoProfileRepository.countByVerificationStatus(VerificationStatus.VERIFIED))
                .completedDonations(delivered.size())
                .deliveredCopies(deliveredCopies)
                .estimatedBeneficiaries(deliveredCopies * 3)
                .activeCategories(categoryRepository.findByActiveTrueOrderByNameAsc().size())
                .build();

        return ResponseEntity.ok(stats);
    }

    @GetMapping("/categories")
    public ResponseEntity<List<CategoryResponseDTO>> getActiveCategories() {
        List<CategoryResponseDTO> categories = categoryRepository.findByActiveTrueOrderByNameAsc().stream()
                .map(CategoryResponseDTO::fromEntity)
                .toList();
        return ResponseEntity.ok(categories);
    }

    @GetMapping("/books")
    public ResponseEntity<List<PublicBookDTO>> getPublicBooks(
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String search,
            @RequestParam(required = false, defaultValue = "recent") String sort
    ) {
        String cleanCity = trimToNull(city);
        String cleanSearch = trimToNull(search);

        List<Book> books = (categoryId == null && cleanCity == null && cleanSearch == null)
                ? bookRepository.findByStatusInOrderByCreatedAtDesc(BROWSEABLE_STATUSES)
                : bookRepository.searchBrowseableBooks(BROWSEABLE_STATUSES, categoryId, cleanCity, cleanSearch);

        Comparator<Book> comparator = switch (sort == null ? "recent" : sort.toLowerCase()) {
            case "title" -> Comparator.comparing(
                    b -> b.getTitle() == null ? "" : b.getTitle().toLowerCase());
            case "quantity" -> Comparator.comparing(
                    (Book b) -> b.getQuantity() == null ? 0 : b.getQuantity()).reversed();
            default -> Comparator.comparing(
                    Book::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder()));
        };

        List<PublicBookDTO> result = books.stream()
                .sorted(comparator)
                .map(PublicBookDTO::fromEntity)
                .toList();
        attachPrimaryImages(result);

        return ResponseEntity.ok(result);
    }

    @GetMapping("/books/{id}")
    public ResponseEntity<PublicBookDTO> getPublicBookById(@PathVariable Long id) {
        Book book = bookRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Book not found with ID: " + id));
        if (book.getStatus() == BookStatus.CANCELLED) {
            throw new ResourceNotFoundException("Book listing is no longer available.");
        }
        PublicBookDTO dto = PublicBookDTO.fromEntity(book);
        attachPrimaryImages(List.of(dto));
        return ResponseEntity.ok(dto);
    }

    private void attachPrimaryImages(List<PublicBookDTO> books) {
        if (bookImageRepository == null || books == null || books.isEmpty()) {
            return;
        }
        List<Long> ids = books.stream().map(PublicBookDTO::getId).toList();
        Map<Long, String> primaryUrls = new HashMap<>();
        for (BookImage img : bookImageRepository.findByBookIdInOrderByPrimaryImageDescUploadedAtAsc(ids)) {
            if (img.getBook() != null) {
                primaryUrls.putIfAbsent(img.getBook().getId(), img.getImageUrl());
            }
        }
        books.forEach(dto -> dto.setPrimaryImageUrl(primaryUrls.get(dto.getId())));
    }

    @GetMapping("/ngos")
    public ResponseEntity<List<PublicNgoDTO>> getVerifiedNgos(
            @RequestParam(required = false) String city,
            @RequestParam(required = false) OrganizationType type,
            @RequestParam(required = false) String search
    ) {
        String cleanCity = trimToNull(city);
        String cleanSearch = trimToNull(search);

        List<NGOProfile> verified =
                ngoProfileRepository.findByVerificationStatusOrderByCreatedAtDesc(VerificationStatus.VERIFIED);

        List<PublicNgoDTO> result = verified.stream()
                .filter(ngo -> type == null || ngo.getOrganizationType() == type)
                .filter(ngo -> cleanCity == null || (ngo.getUser() != null
                        && ngo.getUser().getCity() != null
                        && ngo.getUser().getCity().toLowerCase().contains(cleanCity.toLowerCase())))
                .filter(ngo -> {
                    if (cleanSearch == null) return true;
                    String q = cleanSearch.toLowerCase();
                    boolean matchName = ngo.getOrganizationName() != null
                            && ngo.getOrganizationName().toLowerCase().contains(q);
                    boolean matchDesc = ngo.getDescription() != null
                            && ngo.getDescription().toLowerCase().contains(q);
                    boolean matchCity = ngo.getUser() != null
                            && ngo.getUser().getCity() != null
                            && ngo.getUser().getCity().toLowerCase().contains(q);
                    return matchName || matchDesc || matchCity;
                })
                .map(PublicNgoDTO::fromEntity)
                .toList();

        return ResponseEntity.ok(result);
    }

    @GetMapping("/stories")
    public ResponseEntity<List<PublicStoryDTO>> getImpactStories(
            @RequestParam(required = false, defaultValue = "12") int limit
    ) {
        int safeLimit = Math.max(1, Math.min(limit, 50));
        List<PublicStoryDTO> stories = donationRequestRepository
                .findByStatusOrderByCreatedAtDesc(DonationRequestStatus.DELIVERED).stream()
                .limit(safeLimit)
                .map(PublicStoryDTO::fromEntity)
                .toList();
        return ResponseEntity.ok(stories);
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
