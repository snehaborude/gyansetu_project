package com.gyansetu.service;

import com.gyansetu.dto.NGOProfileRequestDTO;
import com.gyansetu.dto.NGOProfileResponseDTO;
import com.gyansetu.dto.NGOVerificationRequestDTO;
import com.gyansetu.entity.NGOProfile;
import com.gyansetu.entity.OrganizationType;
import com.gyansetu.entity.Role;
import com.gyansetu.entity.User;
import com.gyansetu.entity.VerificationStatus;
import com.gyansetu.exception.DuplicateResourceException;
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

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class NGOServiceTest {

    @Mock
    private NGOProfileRepository ngoProfileRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private NGOService ngoService;

    private User ngoUser1;
    private User ngoUser2;
    private User donorUser;
    private User adminUser;
    private NGOProfileRequestDTO sampleRequest;

    @BeforeEach
    void setUp() {
        ngoUser1 = User.builder()
                .id(10L)
                .fullName("Vidya Setu Trust")
                .email("ngo1@vidyasetu.org")
                .passwordHash("$2a$10$hash")
                .role(Role.NGO)
                .active(true)
                .build();

        ngoUser2 = User.builder()
                .id(11L)
                .fullName("Gyan Deep School")
                .email("ngo2@gyandeep.org")
                .passwordHash("$2a$10$hash")
                .role(Role.NGO)
                .active(true)
                .build();

        donorUser = User.builder()
                .id(20L)
                .fullName("Aarav Donor")
                .email("donor@example.com")
                .passwordHash("$2a$10$hash")
                .role(Role.DONOR)
                .active(true)
                .build();

        adminUser = User.builder()
                .id(1L)
                .fullName("Platform Admin")
                .email("admin@gyansetu.org")
                .passwordHash("$2a$10$hash")
                .role(Role.ADMIN)
                .active(true)
                .build();

        sampleRequest = NGOProfileRequestDTO.builder()
                .organizationName("  Vidya Setu Foundation  ")
                .organizationType(OrganizationType.NGO)
                .registrationNumber("  MH/2026/NGO/101  ")
                .contactNumber("+91 9876543210")
                .address("12 JM Road")
                .city("Pune")
                .state("Maharashtra")
                .description("Supporting rural school libraries")
                .websiteUrl("https://vidyasetu.org")
                .verificationDocUrl("https://vidyasetu.org/docs/reg.pdf")
                .build();
    }

    @Test
    void createProfile_succeedsForNgoUserWithPendingStatus() {
        when(userRepository.findById(10L)).thenReturn(Optional.of(ngoUser1));
        when(ngoProfileRepository.existsByUserId(10L)).thenReturn(false);
        when(ngoProfileRepository.existsByRegistrationNumberIgnoreCase("MH/2026/NGO/101")).thenReturn(false);
        when(userRepository.save(any(User.class))).thenReturn(ngoUser1);
        when(ngoProfileRepository.saveAndFlush(any(NGOProfile.class))).thenAnswer(inv -> {
            NGOProfile saved = inv.getArgument(0);
            saved.setId(100L);
            saved.setCreatedAt(Instant.now());
            saved.setUpdatedAt(Instant.now());
            return saved;
        });

        NGOProfileResponseDTO response = ngoService.createProfile(sampleRequest, new CustomUserDetails(ngoUser1));

        assertEquals(100L, response.getId());
        assertEquals(10L, response.getUserId());
        assertEquals("Vidya Setu Foundation", response.getOrganizationName());
        assertEquals("MH/2026/NGO/101", response.getRegistrationNumber());
        assertEquals(VerificationStatus.PENDING, response.getVerificationStatus());
        assertEquals("+91 9876543210", response.getContactNumber());
        assertEquals("12 JM Road", response.getAddress());
    }

    @Test
    void createProfile_rejectsDuplicateProfileForSameUser() {
        when(userRepository.findById(10L)).thenReturn(Optional.of(ngoUser1));
        when(ngoProfileRepository.existsByUserId(10L)).thenReturn(true);

        assertThrows(DuplicateResourceException.class,
                () -> ngoService.createProfile(sampleRequest, new CustomUserDetails(ngoUser1)));
        verify(ngoProfileRepository, never()).saveAndFlush(any());
    }

    @Test
    void createProfile_rejectsDonorUser() {
        assertThrows(AccessDeniedException.class,
                () -> ngoService.createProfile(sampleRequest, new CustomUserDetails(donorUser)));
        verify(ngoProfileRepository, never()).saveAndFlush(any());
    }

    @Test
    void updateMyProfile_updatesFieldsWithoutChangingVerificationStatus() {
        NGOProfile existing = NGOProfile.builder()
                .id(100L)
                .user(ngoUser1)
                .organizationName("Old Name")
                .organizationType(OrganizationType.NGO)
                .registrationNumber("MH/2026/NGO/101")
                .verificationStatus(VerificationStatus.PENDING)
                .build();

        when(userRepository.findById(10L)).thenReturn(Optional.of(ngoUser1));
        when(ngoProfileRepository.findByUserId(10L)).thenReturn(Optional.of(existing));
        when(ngoProfileRepository.existsByRegistrationNumberIgnoreCaseAndIdNot("MH/2026/NGO/101", 100L))
                .thenReturn(false);
        when(userRepository.save(any(User.class))).thenReturn(ngoUser1);
        when(ngoProfileRepository.saveAndFlush(any(NGOProfile.class))).thenAnswer(inv -> inv.getArgument(0));

        NGOProfileResponseDTO updated = ngoService.updateMyProfile(sampleRequest, new CustomUserDetails(ngoUser1));

        assertEquals("Vidya Setu Foundation", updated.getOrganizationName());
        assertEquals(VerificationStatus.PENDING, updated.getVerificationStatus());
    }

    @Test
    void getProfileById_blocksOneNgoFromViewingAnotherNgosProfile() {
        NGOProfile ngo2Profile = NGOProfile.builder()
                .id(200L)
                .user(ngoUser2)
                .organizationName("Gyan Deep School")
                .organizationType(OrganizationType.SCHOOL)
                .registrationNumber("MH/2026/SCH/202")
                .verificationStatus(VerificationStatus.PENDING)
                .build();

        when(ngoProfileRepository.findById(200L)).thenReturn(Optional.of(ngo2Profile));

        assertThrows(AccessDeniedException.class,
                () -> ngoService.getProfileById(200L, new CustomUserDetails(ngoUser1)));
    }

    @Test
    void verifyAndRejectNgo_workForAdminOnly() {
        NGOProfile pending = NGOProfile.builder()
                .id(100L)
                .user(ngoUser1)
                .organizationName("Vidya Setu Foundation")
                .organizationType(OrganizationType.NGO)
                .registrationNumber("MH/2026/NGO/101")
                .verificationStatus(VerificationStatus.PENDING)
                .build();

        when(userRepository.findById(1L)).thenReturn(Optional.of(adminUser));
        when(ngoProfileRepository.findById(100L)).thenReturn(Optional.of(pending));
        when(ngoProfileRepository.saveAndFlush(any(NGOProfile.class))).thenAnswer(inv -> inv.getArgument(0));

        NGOProfileResponseDTO verified = ngoService.verifyNgo(100L, new CustomUserDetails(adminUser));
        assertEquals(VerificationStatus.VERIFIED, verified.getVerificationStatus());
        assertEquals(1L, verified.getVerifiedByUserId());
        assertNotNull(verified.getVerifiedAt());
        assertNull(verified.getRejectionReason());

        NGOVerificationRequestDTO rejectReq = new NGOVerificationRequestDTO("Registration document unreadable");
        NGOProfileResponseDTO rejected = ngoService.rejectNgo(100L, rejectReq, new CustomUserDetails(adminUser));
        assertEquals(VerificationStatus.REJECTED, rejected.getVerificationStatus());
        assertEquals("Registration document unreadable", rejected.getRejectionReason());
    }

    @Test
    void getPendingApplications_returnsOnlyPendingProfiles() {
        NGOProfile pending = NGOProfile.builder()
                .id(100L)
                .user(ngoUser1)
                .organizationName("Vidya Setu Foundation")
                .organizationType(OrganizationType.NGO)
                .registrationNumber("MH/2026/NGO/101")
                .verificationStatus(VerificationStatus.PENDING)
                .build();

        when(ngoProfileRepository.findAllPendingApplications()).thenReturn(List.of(pending));

        List<NGOProfileResponseDTO> result = ngoService.getPendingApplications();
        assertEquals(1, result.size());
        assertEquals(VerificationStatus.PENDING, result.get(0).getVerificationStatus());

        ArgumentCaptor<Long> unused = ArgumentCaptor.forClass(Long.class);
        verify(ngoProfileRepository, never()).deleteById(unused.capture());
    }
}
