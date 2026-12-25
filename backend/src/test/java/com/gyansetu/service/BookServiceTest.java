package com.gyansetu.service;

import com.gyansetu.dto.BookRequestDTO;
import com.gyansetu.dto.BookResponseDTO;
import com.gyansetu.entity.Book;
import com.gyansetu.entity.BookCondition;
import com.gyansetu.entity.BookStatus;
import com.gyansetu.entity.Category;
import com.gyansetu.entity.DonationRequest;
import com.gyansetu.entity.DonationRequestStatus;
import com.gyansetu.entity.NGOProfile;
import com.gyansetu.entity.Role;
import com.gyansetu.entity.User;
import com.gyansetu.exception.InvalidOperationException;
import com.gyansetu.repository.BookRepository;
import com.gyansetu.repository.CategoryRepository;
import com.gyansetu.repository.DonationRequestRepository;
import com.gyansetu.repository.DonationStatusHistoryRepository;
import com.gyansetu.repository.UserRepository;
import com.gyansetu.security.CustomUserDetails;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BookServiceTest {

    @Mock
    private BookRepository bookRepository;
    @Mock
    private CategoryRepository categoryRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private DonationRequestRepository donationRequestRepository;
    @Mock
    private DonationStatusHistoryRepository historyRepository;
    @Mock
    private NotificationService notificationService;

    @InjectMocks
    private BookService bookService;

    private User donor1;
    private User donor2;
    private Category category;
    private Book book;
    private BookRequestDTO requestDTO;

    @BeforeEach
    void setUp() {
        donor1 = User.builder().id(1L).fullName("Donor One").email("d1@e.com").role(Role.DONOR).active(true).build();
        donor2 = User.builder().id(2L).fullName("Donor Two").email("d2@e.com").role(Role.DONOR).active(true).build();
        category = Category.builder().id(5L).name("Engineering").active(true).build();
        book = Book.builder().id(50L).donor(donor1).category(category).title("Old Title")
                .bookCondition(BookCondition.GOOD).status(BookStatus.AVAILABLE).quantity(1)
                .pickupAddress("FC Road").pickupCity("Pune").pickupState("MH").pickupPincode("411004").build();
        requestDTO = BookRequestDTO.builder()
                .categoryId(5L).title("Updated Clean Code").author("Robert Martin")
                .bookCondition(BookCondition.LIKE_NEW).quantity(2)
                .pickupAddress("JM Road").pickupCity("Pune").pickupState("Maharashtra").pickupPincode("411005")
                .build();
    }

    @Test
    void updateBook_succeedsForOwnerWhenAvailable() {
        when(bookRepository.findByIdForUpdate(50L)).thenReturn(Optional.of(book));
        when(categoryRepository.findById(5L)).thenReturn(Optional.of(category));
        when(bookRepository.saveAndFlush(any(Book.class))).thenAnswer(inv -> inv.getArgument(0));

        BookResponseDTO updated = bookService.updateBook(50L, requestDTO, new CustomUserDetails(donor1));

        assertEquals("Updated Clean Code", updated.getTitle());
        assertEquals(BookCondition.LIKE_NEW, updated.getBookCondition());
        assertEquals(2, updated.getQuantity());
    }

    @Test
    void updateBook_blocksOtherDonorAndAcceptedBook() {
        when(bookRepository.findByIdForUpdate(50L)).thenReturn(Optional.of(book));
        assertThrows(AccessDeniedException.class,
                () -> bookService.updateBook(50L, requestDTO, new CustomUserDetails(donor2)));

        book.setStatus(BookStatus.ACCEPTED);
        assertThrows(InvalidOperationException.class,
                () -> bookService.updateBook(50L, requestDTO, new CustomUserDetails(donor1)));
    }

    @Test
    void deactivateBook_cancelsBookAndPendingRequests() {
        book.setStatus(BookStatus.REQUESTED);
        User ngoUser = User.builder().id(10L).fullName("NGO").email("n@e.com").role(Role.NGO).build();
        NGOProfile ngo = NGOProfile.builder().id(100L).user(ngoUser).organizationName("Vidya Setu").build();
        DonationRequest pendingReq = DonationRequest.builder()
                .id(500L).book(book).ngoProfile(ngo).status(DonationRequestStatus.PENDING).build();

        when(bookRepository.findByIdForUpdate(50L)).thenReturn(Optional.of(book));
        when(userRepository.findById(1L)).thenReturn(Optional.of(donor1));
        when(bookRepository.saveAndFlush(any(Book.class))).thenAnswer(inv -> inv.getArgument(0));
        when(donationRequestRepository.findByBookIdOrderByCreatedAtDesc(50L)).thenReturn(List.of(pendingReq));

        BookResponseDTO result = bookService.deactivateBook(50L, new CustomUserDetails(donor1));

        assertEquals(BookStatus.CANCELLED, result.getStatus());
        assertEquals(DonationRequestStatus.CANCELLED, pendingReq.getStatus());
        verify(notificationService).sendUniqueNotification(any(), any(), any(), any(), any(), any());
    }
}
