package com.gyansetu.repository;

import com.gyansetu.entity.NGOProfile;
import com.gyansetu.entity.VerificationStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Repository interface for accessing the {@code ngo_profiles} table.
 * Uses @EntityGraph on read queries so associated User/verifiedBy references load cleanly
 * with spring.jpa.open-in-view=false.
 */
@Repository
public interface NGOProfileRepository extends JpaRepository<NGOProfile, Long> {

    @Override
    @EntityGraph(attributePaths = {"user", "verifiedBy"})
    Optional<NGOProfile> findById(Long id);

    @EntityGraph(attributePaths = {"user", "verifiedBy"})
    Optional<NGOProfile> findByUserId(Long userId);

    boolean existsByUserId(Long userId);

    boolean existsByRegistrationNumberIgnoreCase(String registrationNumber);

    boolean existsByRegistrationNumberIgnoreCaseAndIdNot(String registrationNumber, Long id);

    @EntityGraph(attributePaths = {"user", "verifiedBy"})
    List<NGOProfile> findByVerificationStatusOrderByCreatedAtDesc(VerificationStatus verificationStatus);

    @EntityGraph(attributePaths = {"user", "verifiedBy"})
    List<NGOProfile> findAllByOrderByCreatedAtDesc();

    long countByVerificationStatus(VerificationStatus verificationStatus);

    /**
     * Convenience helper returning all NGO applications waiting for ADMIN verification.
     */
    default List<NGOProfile> findAllPendingApplications() {
        return findByVerificationStatusOrderByCreatedAtDesc(VerificationStatus.PENDING);
    }
}
