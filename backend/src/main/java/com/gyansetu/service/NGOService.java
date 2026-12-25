package com.gyansetu.service;

import com.gyansetu.dto.NGOProfileRequestDTO;
import com.gyansetu.dto.NGOProfileResponseDTO;
import com.gyansetu.dto.NGOVerificationRequestDTO;
import com.gyansetu.entity.NGOProfile;
import com.gyansetu.entity.Role;
import com.gyansetu.entity.User;
import com.gyansetu.entity.VerificationStatus;
import com.gyansetu.exception.DuplicateResourceException;
import com.gyansetu.exception.ResourceNotFoundException;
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
 * Business logic layer for NGO profile management and ADMIN verification workflow.
 *
 * Security & business rules enforced:
 * - Only users with Role.NGO can create or update an NGO profile.
 * - One NGO user can own at most one NGO profile (One-to-One).
 * - Ownership is derived strictly from the authenticated Spring Security principal (never request body userId).
 * - Newly created profiles always start with VerificationStatus.PENDING.
 * - NGOs cannot verify or reject themselves or change verificationStatus.
 * - One NGO cannot view another NGO's private profile.
 * - Only Role.ADMIN can view pending applications and verify/reject NGOs.
 */
@Slf4j
@Service
public class NGOService {

    private final NGOProfileRepository ngoProfileRepository;
    private final UserRepository userRepository;

    public NGOService(NGOProfileRepository ngoProfileRepository, UserRepository userRepository) {
        this.ngoProfileRepository = ngoProfileRepository;
        this.userRepository = userRepository;
    }

    /**
     * Creates a new NGO profile for the currently authenticated NGO user.
     */
    @Transactional
    public NGOProfileResponseDTO createProfile(
            NGOProfileRequestDTO request,
            CustomUserDetails currentUser
    ) {
        User owner = requireNgoUser(currentUser);

        if (ngoProfileRepository.existsByUserId(owner.getId())) {
            throw new DuplicateResourceException("An NGO profile already exists for this user account.");
        }

        String normalizedRegNumber = request.getRegistrationNumber().trim();
        if (ngoProfileRepository.existsByRegistrationNumberIgnoreCase(normalizedRegNumber)) {
            throw new DuplicateResourceException("An NGO profile with this registration number already exists.");
        }

        syncUserContactFields(owner, request);
        userRepository.save(owner);

        // Always force PENDING status on creation; ignore any unauthorized status expectations.
        NGOProfile profile = NGOProfile.builder()
                .user(owner)
                .organizationName(request.getOrganizationName().trim())
                .organizationType(request.getOrganizationType())
                .registrationNumber(normalizedRegNumber)
                .description(trimToNull(request.getDescription()))
                .websiteUrl(trimToNull(request.getWebsiteUrl()))
                .verificationDocUrl(trimToNull(request.getVerificationDocUrl()))
                .verificationStatus(VerificationStatus.PENDING)
                .rejectionReason(null)
                .verifiedBy(null)
                .verifiedAt(null)
                .build();

        NGOProfile saved = ngoProfileRepository.saveAndFlush(profile);
        log.info("NGO profile created: profileId={}, userId={}, status={}",
                saved.getId(), owner.getId(), saved.getVerificationStatus());

        return NGOProfileResponseDTO.fromEntity(saved);
    }

    /**
     * Returns the NGO profile belonging to the currently authenticated NGO user.
     */
    @Transactional(readOnly = true)
    public NGOProfileResponseDTO getMyProfile(CustomUserDetails currentUser) {
        requireNgoRole(currentUser);

        NGOProfile profile = ngoProfileRepository.findByUserId(currentUser.getId())
                .orElseThrow(() -> new ResourceNotFoundException("NGO profile not found for the logged-in user."));

        return NGOProfileResponseDTO.fromEntity(profile);
    }

    /**
     * Updates the currently authenticated NGO user's own profile.
     * Never alters verificationStatus, rejectionReason, verifiedBy, or verifiedAt.
     */
    @Transactional
    public NGOProfileResponseDTO updateMyProfile(
            NGOProfileRequestDTO request,
            CustomUserDetails currentUser
    ) {
        User owner = requireNgoUser(currentUser);

        NGOProfile profile = ngoProfileRepository.findByUserId(owner.getId())
                .orElseThrow(() -> new ResourceNotFoundException("NGO profile not found for the logged-in user."));

        String normalizedRegNumber = request.getRegistrationNumber().trim();
        if (ngoProfileRepository.existsByRegistrationNumberIgnoreCaseAndIdNot(normalizedRegNumber, profile.getId())) {
            throw new DuplicateResourceException("An NGO profile with this registration number already exists.");
        }

        syncUserContactFields(owner, request);
        userRepository.save(owner);

        profile.setOrganizationName(request.getOrganizationName().trim());
        profile.setOrganizationType(request.getOrganizationType());
        profile.setRegistrationNumber(normalizedRegNumber);
        profile.setDescription(trimToNull(request.getDescription()));
        profile.setWebsiteUrl(trimToNull(request.getWebsiteUrl()));
        profile.setVerificationDocUrl(trimToNull(request.getVerificationDocUrl()));

        NGOProfile updated = ngoProfileRepository.saveAndFlush(profile);
        log.info("NGO profile updated: profileId={}, userId={}", updated.getId(), owner.getId());

        return NGOProfileResponseDTO.fromEntity(updated);
    }

    /**
     * Fetches an NGO profile by ID when the caller is either an ADMIN or the owning NGO user.
     * Blocks one NGO from reading another NGO's private profile (HTTP 403).
     */
    @Transactional(readOnly = true)
    public NGOProfileResponseDTO getProfileById(Long profileId, CustomUserDetails currentUser) {
        if (currentUser == null) {
            throw new AccessDeniedException("Authentication is required.");
        }
        if (currentUser.getRole() != Role.ADMIN && currentUser.getRole() != Role.NGO) {
            throw new AccessDeniedException("You do not have permission to view NGO profiles.");
        }

        NGOProfile profile = ngoProfileRepository.findById(profileId)
                .orElseThrow(() -> new ResourceNotFoundException("NGO profile not found with ID: " + profileId));

        if (currentUser.getRole() != Role.ADMIN
                && !profile.getUser().getId().equals(currentUser.getId())) {
            throw new AccessDeniedException("You do not have permission to access another NGO's profile.");
        }

        return NGOProfileResponseDTO.fromEntity(profile);
    }

    /**
     * Returns all NGO applications currently in PENDING status for ADMIN review.
     */
    @Transactional(readOnly = true)
    public List<NGOProfileResponseDTO> getPendingApplications() {
        return ngoProfileRepository.findAllPendingApplications().stream()
                .map(NGOProfileResponseDTO::fromEntity)
                .toList();
    }

    /**
     * Returns all NGO applications (or filters by status if provided) for ADMIN review.
     */
    @Transactional(readOnly = true)
    public List<NGOProfileResponseDTO> getAllApplications(VerificationStatus status) {
        List<NGOProfile> profiles = (status != null)
                ? ngoProfileRepository.findByVerificationStatusOrderByCreatedAtDesc(status)
                : ngoProfileRepository.findAllByOrderByCreatedAtDesc();

        return profiles.stream()
                .map(NGOProfileResponseDTO::fromEntity)
                .toList();
    }

    /**
     * Approves an NGO application (ADMIN only). Only VERIFIED NGOs will be allowed to request books.
     */
    @Transactional
    public NGOProfileResponseDTO verifyNgo(Long profileId, CustomUserDetails adminUser) {
        User admin = requireAdminUser(adminUser);

        NGOProfile profile = ngoProfileRepository.findById(profileId)
                .orElseThrow(() -> new ResourceNotFoundException("NGO profile not found with ID: " + profileId));

        profile.setVerificationStatus(VerificationStatus.VERIFIED);
        profile.setRejectionReason(null);
        profile.setVerifiedBy(admin);
        profile.setVerifiedAt(Instant.now());

        NGOProfile saved = ngoProfileRepository.saveAndFlush(profile);
        log.info("NGO profile verified: profileId={}, adminUserId={}", saved.getId(), admin.getId());

        return NGOProfileResponseDTO.fromEntity(saved);
    }

    /**
     * Rejects an NGO application with a mandatory rejection reason (ADMIN only).
     */
    @Transactional
    public NGOProfileResponseDTO rejectNgo(
            Long profileId,
            NGOVerificationRequestDTO request,
            CustomUserDetails adminUser
    ) {
        User admin = requireAdminUser(adminUser);

        NGOProfile profile = ngoProfileRepository.findById(profileId)
                .orElseThrow(() -> new ResourceNotFoundException("NGO profile not found with ID: " + profileId));

        profile.setVerificationStatus(VerificationStatus.REJECTED);
        profile.setRejectionReason(request.getRejectionReason().trim());
        profile.setVerifiedBy(admin);
        profile.setVerifiedAt(Instant.now());

        NGOProfile saved = ngoProfileRepository.saveAndFlush(profile);
        log.info("NGO profile rejected: profileId={}, adminUserId={}", saved.getId(), admin.getId());

        return NGOProfileResponseDTO.fromEntity(saved);
    }

    private void requireNgoRole(CustomUserDetails currentUser) {
        if (currentUser == null || currentUser.getRole() != Role.NGO) {
            throw new AccessDeniedException("Only users with the NGO role can perform this operation.");
        }
    }

    private User requireNgoUser(CustomUserDetails currentUser) {
        requireNgoRole(currentUser);
        User user = userRepository.findById(currentUser.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user account not found."));
        if (user.getRole() != Role.NGO) {
            throw new AccessDeniedException("Only users with the NGO role can perform this operation.");
        }
        return user;
    }

    private User requireAdminUser(CustomUserDetails adminUser) {
        if (adminUser == null || adminUser.getRole() != Role.ADMIN) {
            throw new AccessDeniedException("Only ADMIN users can verify or reject NGO applications.");
        }
        User admin = userRepository.findById(adminUser.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated admin account not found."));
        if (admin.getRole() != Role.ADMIN) {
            throw new AccessDeniedException("Only ADMIN users can verify or reject NGO applications.");
        }
        return admin;
    }

    private void syncUserContactFields(User user, NGOProfileRequestDTO request) {
        if (request.getContactNumber() != null) {
            user.setPhone(trimToNull(request.getContactNumber()));
        }
        if (request.getAddress() != null) {
            user.setAddress(trimToNull(request.getAddress()));
        }
        if (request.getCity() != null) {
            user.setCity(trimToNull(request.getCity()));
        }
        if (request.getState() != null) {
            user.setState(trimToNull(request.getState()));
        }
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
