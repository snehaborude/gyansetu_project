package com.gyansetu.controller;

import com.gyansetu.dto.BookResponseDTO;
import com.gyansetu.dto.DonationRequestResponseDTO;
import com.gyansetu.dto.UserResponse;
import com.gyansetu.entity.BookStatus;
import com.gyansetu.entity.DonationRequestStatus;
import com.gyansetu.entity.User;
import com.gyansetu.entity.VerificationStatus;
import com.gyansetu.exception.InvalidOperationException;
import com.gyansetu.exception.ResourceNotFoundException;
import com.gyansetu.repository.BookRepository;
import com.gyansetu.repository.DonationRequestRepository;
import com.gyansetu.repository.NGOProfileRepository;
import com.gyansetu.repository.UserRepository;
import com.gyansetu.security.CustomUserDetails;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * ADMIN-only endpoints for viewing platform users, books, donation requests, and statistics.
 */
@RestController
@RequestMapping("/api/v1/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminManagementController {

    private final UserRepository userRepository;
    private final NGOProfileRepository ngoProfileRepository;
    private final BookRepository bookRepository;
    private final DonationRequestRepository donationRequestRepository;

    public AdminManagementController(
            UserRepository userRepository,
            NGOProfileRepository ngoProfileRepository,
            BookRepository bookRepository,
            DonationRequestRepository donationRequestRepository
    ) {
        this.userRepository = userRepository;
        this.ngoProfileRepository = ngoProfileRepository;
        this.bookRepository = bookRepository;
        this.donationRequestRepository = donationRequestRepository;
    }

    @GetMapping("/users")
    @Transactional(readOnly = true)
    public ResponseEntity<List<UserResponse>> getAllUsers() {
        List<UserResponse> users = userRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(UserResponse::fromEntity)
                .toList();
        return ResponseEntity.ok(users);
    }

    @PutMapping("/users/{id}/status")
    @Transactional
    public ResponseEntity<UserResponse> updateUserActiveStatus(
            @PathVariable Long id,
            @RequestParam boolean active,
            @AuthenticationPrincipal CustomUserDetails adminUser
    ) {
        if (adminUser != null && adminUser.getId().equals(id) && !active) {
            throw new InvalidOperationException("You cannot deactivate your own admin account.");
        }
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + id));
        user.setActive(active);
        return ResponseEntity.ok(UserResponse.fromEntity(userRepository.saveAndFlush(user)));
    }

    @GetMapping("/books")
    @Transactional(readOnly = true)
    public ResponseEntity<List<BookResponseDTO>> getAllBooks() {
        List<BookResponseDTO> books = bookRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(BookResponseDTO::fromEntity)
                .toList();
        return ResponseEntity.ok(books);
    }

    @GetMapping("/requests")
    @Transactional(readOnly = true)
    public ResponseEntity<List<DonationRequestResponseDTO>> getAllRequests() {
        List<DonationRequestResponseDTO> requests = donationRequestRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(DonationRequestResponseDTO::fromEntity)
                .toList();
        return ResponseEntity.ok(requests);
    }

    @GetMapping("/stats")
    @Transactional(readOnly = true)
    public ResponseEntity<Map<String, Long>> getDashboardStats() {
        Map<String, Long> stats = new LinkedHashMap<>();
        stats.put("totalUsers", userRepository.count());
        stats.put("totalNgos", ngoProfileRepository.count());
        stats.put("pendingNgos", ngoProfileRepository.countByVerificationStatus(VerificationStatus.PENDING));
        stats.put("verifiedNgos", ngoProfileRepository.countByVerificationStatus(VerificationStatus.VERIFIED));
        stats.put("totalBooks", bookRepository.count());
        stats.put("availableBooks", bookRepository.countByStatusIn(List.of(BookStatus.AVAILABLE, BookStatus.REQUESTED)));
        stats.put("totalRequests", donationRequestRepository.count());
        stats.put("pendingRequests", donationRequestRepository.countByStatus(DonationRequestStatus.PENDING));
        stats.put("deliveredRequests", donationRequestRepository.countByStatus(DonationRequestStatus.DELIVERED));
        return ResponseEntity.ok(stats);
    }
}
