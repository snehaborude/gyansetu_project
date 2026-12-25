package com.gyansetu.repository;

import com.gyansetu.entity.DonationRequest;
import com.gyansetu.entity.DonationRequestStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

/**
 * Repository for {@code donation_requests}.
 */
@Repository
public interface DonationRequestRepository extends JpaRepository<DonationRequest, Long> {

    @Override
    @EntityGraph(attributePaths = {"book", "book.donor", "book.category", "ngoProfile", "ngoProfile.user"})
    Optional<DonationRequest> findById(Long id);

    // Find requests submitted by a specific NGO profile.
    @EntityGraph(attributePaths = {"book", "book.donor", "book.category", "ngoProfile", "ngoProfile.user"})
    List<DonationRequest> findByNgoProfileIdOrderByCreatedAtDesc(Long ngoProfileId);

    // Find incoming requests for books owned by a specific donor.
    @EntityGraph(attributePaths = {"book", "book.donor", "book.category", "ngoProfile", "ngoProfile.user"})
    List<DonationRequest> findByBookDonorIdOrderByCreatedAtDesc(Long donorId);

    // Find all requests targeting a specific book.
    @EntityGraph(attributePaths = {"book", "book.donor", "book.category", "ngoProfile", "ngoProfile.user"})
    List<DonationRequest> findByBookIdOrderByCreatedAtDesc(Long bookId);

    // Find requests by status.
    @EntityGraph(attributePaths = {"book", "book.donor", "book.category", "ngoProfile", "ngoProfile.user"})
    List<DonationRequest> findByStatusOrderByCreatedAtDesc(DonationRequestStatus status);

    // Find requests for a specific book in a specific status (excluding one request ID when auto-rejecting).
    @EntityGraph(attributePaths = {"book", "book.donor", "ngoProfile", "ngoProfile.user"})
    List<DonationRequest> findByBookIdAndStatusAndIdNot(
            Long bookId,
            DonationRequestStatus status,
            Long excludedRequestId
    );

    // Check if an NGO already has an active request (e.g., PENDING/ACCEPTED/PICKED_UP) for a book.
    boolean existsByBookIdAndNgoProfileIdAndStatusIn(
            Long bookId,
            Long ngoProfileId,
            Collection<DonationRequestStatus> statuses
    );

    // Check if any request for this book currently has one of the given statuses.
    boolean existsByBookIdAndStatusIn(
            Long bookId,
            Collection<DonationRequestStatus> statuses
    );

    @EntityGraph(attributePaths = {"book", "book.donor", "book.category", "ngoProfile", "ngoProfile.user"})
    List<DonationRequest> findAllByOrderByCreatedAtDesc();

    long countByStatus(DonationRequestStatus status);
}
