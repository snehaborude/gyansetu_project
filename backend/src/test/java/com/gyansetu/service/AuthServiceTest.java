package com.gyansetu.service;

import com.gyansetu.dto.LoginRequestDTO;
import com.gyansetu.dto.LoginResponseDTO;
import com.gyansetu.dto.UserResponse;
import com.gyansetu.entity.Role;
import com.gyansetu.entity.User;
import com.gyansetu.repository.UserRepository;
import com.gyansetu.security.CustomUserDetails;
import com.gyansetu.security.CustomUserDetailsService;
import com.gyansetu.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Instant;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    private static final String TEST_SECRET =
            "dGVzdC1vbmx5LWd5YW5zZXR1LWp3dC1zZWNyZXQta2V5LTI1Ni1iaXRzLTIwMjY=";

    @Mock
    private UserRepository userRepository;

    private PasswordEncoder passwordEncoder;
    private JwtService jwtService;
    private AuthService authService;
    private User activeDonor;

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder();
        jwtService = new JwtService(TEST_SECRET, 3_600_000L);

        CustomUserDetailsService userDetailsService = new CustomUserDetailsService(userRepository);
        DaoAuthenticationProvider authProvider = new DaoAuthenticationProvider(userDetailsService);
        authProvider.setPasswordEncoder(passwordEncoder);
        AuthenticationManager authenticationManager = new ProviderManager(authProvider);

        authService = new AuthService(authenticationManager, jwtService);

        activeDonor = User.builder()
                .id(1L)
                .fullName("Aarav Kulkarni")
                .email("donor@example.com")
                .passwordHash(passwordEncoder.encode("Donor@123"))
                .role(Role.DONOR)
                .active(true)
                .createdAt(Instant.parse("2026-12-21T15:30:00Z"))
                .updatedAt(Instant.parse("2026-12-21T15:30:00Z"))
                .build();
    }

    @Test
    void login_succeedsWithValidCredentialsUsingBCryptAndGeneratesJwt() {
        when(userRepository.findByEmail("donor@example.com")).thenReturn(Optional.of(activeDonor));

        LoginRequestDTO request = LoginRequestDTO.builder()
                .email("  Donor@Example.com  ")
                .password("Donor@123")
                .build();

        LoginResponseDTO response = authService.login(request);

        assertNotNull(response.getToken());
        assertEquals("Bearer", response.getTokenType());
        assertEquals(3600L, response.getExpiresIn());
        assertNotNull(response.getUser());
        assertEquals(1L, response.getUser().getId());
        assertEquals("donor@example.com", response.getUser().getEmail());
        assertEquals(Role.DONOR, response.getUser().getRole());
        assertTrue(jwtService.isTokenValid(response.getToken(), new CustomUserDetails(activeDonor)));
    }

    @Test
    void login_throwsBadCredentialsForIncorrectPassword() {
        when(userRepository.findByEmail("donor@example.com")).thenReturn(Optional.of(activeDonor));

        LoginRequestDTO request = LoginRequestDTO.builder()
                .email("donor@example.com")
                .password("WrongPass@999")
                .build();

        assertThrows(BadCredentialsException.class, () -> authService.login(request));
    }

    @Test
    void login_throwsBadCredentialsForUnknownEmail() {
        when(userRepository.findByEmail("unknown@example.com")).thenReturn(Optional.empty());

        LoginRequestDTO request = LoginRequestDTO.builder()
                .email("unknown@example.com")
                .password("Donor@123")
                .build();

        assertThrows(BadCredentialsException.class, () -> authService.login(request));
    }

    @Test
    void login_throwsDisabledExceptionForInactiveUser() {
        User inactiveUser = User.builder()
                .id(2L)
                .fullName("Inactive User")
                .email("inactive@example.com")
                .passwordHash(passwordEncoder.encode("Donor@123"))
                .role(Role.NGO)
                .active(false)
                .build();
        when(userRepository.findByEmail("inactive@example.com")).thenReturn(Optional.of(inactiveUser));

        LoginRequestDTO request = LoginRequestDTO.builder()
                .email("inactive@example.com")
                .password("Donor@123")
                .build();

        assertThrows(DisabledException.class, () -> authService.login(request));
    }

    @Test
    void getCurrentUser_returnsSafeUserResponse() {
        UserResponse response = authService.getCurrentUser(new CustomUserDetails(activeDonor));

        assertEquals(1L, response.getId());
        assertEquals("Aarav Kulkarni", response.getFullName());
        assertEquals("donor@example.com", response.getEmail());
        assertEquals(Role.DONOR, response.getRole());
    }
}
