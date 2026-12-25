package com.gyansetu.service;

import com.gyansetu.dto.UserRegistrationRequest;
import com.gyansetu.dto.UserResponse;
import com.gyansetu.entity.Role;
import com.gyansetu.entity.User;
import com.gyansetu.exception.DuplicateEmailException;
import com.gyansetu.exception.InvalidRegistrationException;
import com.gyansetu.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Instant;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    private PasswordEncoder passwordEncoder;
    private UserService userService;

    @BeforeEach
    void setUp() {
        // Use a real BCryptPasswordEncoder so we verify actual hashing behavior.
        passwordEncoder = new BCryptPasswordEncoder();
        userService = new UserService(userRepository, passwordEncoder);
    }

    @Test
    void registerDonor_encodesPasswordAndNormalizesEmail() {
        UserRegistrationRequest request = UserRegistrationRequest.builder()
                .fullName("  Aarav Kulkarni  ")
                .email("Aarav.Donor@Example.com")
                .password("StrongPass@1")
                .phone("  +91 9876543210  ")
                .role(Role.DONOR)
                .city("  Pune  ")
                .state("  Maharashtra  ")
                .address("  FC Road  ")
                .build();

        when(userRepository.existsByEmail("aarav.donor@example.com")).thenReturn(false);
        when(userRepository.saveAndFlush(any(User.class))).thenAnswer(invocation -> {
            User saved = invocation.getArgument(0);
            saved.setId(1L);
            saved.setCreatedAt(Instant.parse("2026-12-21T15:30:00Z"));
            saved.setUpdatedAt(Instant.parse("2026-12-21T15:30:00Z"));
            return saved;
        });

        UserResponse response = userService.registerUser(request);

        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).saveAndFlush(userCaptor.capture());
        User savedEntity = userCaptor.getValue();

        assertEquals("Aarav Kulkarni", savedEntity.getFullName());
        assertEquals("aarav.donor@example.com", savedEntity.getEmail());
        assertEquals(Role.DONOR, savedEntity.getRole());
        assertTrue(savedEntity.isActive());
        assertEquals("+91 9876543210", savedEntity.getPhone());
        assertNotEquals("StrongPass@1", savedEntity.getPasswordHash());
        assertTrue(savedEntity.getPasswordHash().startsWith("$2"));
        assertTrue(passwordEncoder.matches("StrongPass@1", savedEntity.getPasswordHash()));

        assertEquals(1L, response.getId());
        assertEquals("aarav.donor@example.com", response.getEmail());
        assertEquals(Role.DONOR, response.getRole());
        assertTrue(response.isActive());
    }

    @Test
    void registerNgo_succeedsAndConvertsBlankOptionalFieldsToNull() {
        UserRegistrationRequest request = UserRegistrationRequest.builder()
                .fullName("Vidya Setu Foundation")
                .email("ngo@vidyasetu.org")
                .password("NgoSecure#2026")
                .role(Role.NGO)
                .city("   ")
                .state("")
                .address(null)
                .build();

        when(userRepository.existsByEmail("ngo@vidyasetu.org")).thenReturn(false);
        when(userRepository.saveAndFlush(any(User.class))).thenAnswer(invocation -> {
            User saved = invocation.getArgument(0);
            saved.setId(2L);
            return saved;
        });

        UserResponse response = userService.registerUser(request);

        assertEquals(2L, response.getId());
        assertEquals(Role.NGO, response.getRole());
        assertNull(response.getCity());
        assertNull(response.getState());
        assertNull(response.getAddress());
    }

    @Test
    void registerUser_throwsDuplicateEmailExceptionWhenEmailExists() {
        UserRegistrationRequest request = UserRegistrationRequest.builder()
                .fullName("Existing User")
                .email("Existing@Example.com")
                .password("StrongPass@1")
                .role(Role.DONOR)
                .build();

        when(userRepository.existsByEmail("existing@example.com")).thenReturn(true);

        assertThrows(DuplicateEmailException.class, () -> userService.registerUser(request));
        verify(userRepository, never()).saveAndFlush(any(User.class));
    }

    @Test
    void registerUser_blocksAdminRole() {
        UserRegistrationRequest request = UserRegistrationRequest.builder()
                .fullName("Blocked Admin")
                .email("admin@example.com")
                .password("StrongPass@1")
                .role(Role.ADMIN)
                .build();

        assertThrows(InvalidRegistrationException.class, () -> userService.registerUser(request));
        verify(userRepository, never()).existsByEmail(any());
        verify(userRepository, never()).saveAndFlush(any(User.class));
    }

    @Test
    void registerUser_rejectsPasswordOver72Utf8Bytes() {
        // 30 Devanagari characters require 90 UTF-8 bytes (> 72 byte BCrypt limit).
        String multiBytePassword = "अ".repeat(30);
        UserRegistrationRequest request = UserRegistrationRequest.builder()
                .fullName("Unicode Test")
                .email("unicode@example.com")
                .password(multiBytePassword)
                .role(Role.DONOR)
                .build();

        when(userRepository.existsByEmail("unicode@example.com")).thenReturn(false);

        assertThrows(InvalidRegistrationException.class, () -> userService.registerUser(request));
        verify(userRepository, never()).saveAndFlush(any(User.class));
    }
}
