package com.gyansetu.service;

import com.gyansetu.dto.LoginRequestDTO;
import com.gyansetu.dto.LoginResponseDTO;
import com.gyansetu.dto.UserResponse;
import com.gyansetu.security.CustomUserDetails;
import com.gyansetu.security.JwtService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

import java.util.Locale;

/**
 * Business logic layer for authentication and current-user profile retrieval.
 * Delegates credential verification to Spring Security's {@link AuthenticationManager}
 * (which uses BCryptPasswordEncoder) and issues JWTs via {@link JwtService}.
 */
@Slf4j
@Service
public class AuthService {

    private static final String TOKEN_TYPE_BEARER = "Bearer";

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    public AuthService(AuthenticationManager authenticationManager, JwtService jwtService) {
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
    }

    /**
     * Authenticates a user by email and password, then issues a signed JWT.
     * Never compares raw passwords manually and never logs passwords or complete JWTs.
     */
    public LoginResponseDTO login(LoginRequestDTO request) {
        if (request == null || request.getEmail() == null || request.getPassword() == null) {
            throw new BadCredentialsException("Invalid email or password.");
        }

        String normalizedEmail = request.getEmail().trim().toLowerCase(Locale.ROOT);

        // Spring Security verifies password with BCryptPasswordEncoder and checks isEnabled().
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(normalizedEmail, request.getPassword())
        );

        CustomUserDetails userDetails = (CustomUserDetails) authentication.getPrincipal();
        String jwtToken = jwtService.generateToken(userDetails);

        log.info("User authenticated successfully: userId={}, role={}",
                userDetails.getId(), userDetails.getRole());

        return LoginResponseDTO.builder()
                .token(jwtToken)
                .tokenType(TOKEN_TYPE_BEARER)
                .expiresIn(jwtService.getExpirationSeconds())
                .user(UserResponse.fromEntity(userDetails.getUser()))
                .build();
    }

    /**
     * Maps the currently authenticated Spring Security principal into a safe UserResponse DTO.
     */
    public UserResponse getCurrentUser(CustomUserDetails currentUser) {
        if (currentUser == null) {
            throw new BadCredentialsException("Authentication is required to access this resource.");
        }
        return UserResponse.fromEntity(currentUser.getUser());
    }
}
