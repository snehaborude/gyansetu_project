package com.gyansetu.controller;

import com.gyansetu.dto.LoginRequestDTO;
import com.gyansetu.dto.LoginResponseDTO;
import com.gyansetu.dto.UserResponse;
import com.gyansetu.security.CustomUserDetails;
import com.gyansetu.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST controller for authentication endpoints under /api/v1/auth.
 * Keeps controller thin and delegates credential verification and token generation to AuthService.
 */
@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    /**
     * Public login endpoint.
     * Endpoint: POST /api/v1/auth/login
     * Returns HTTP 200 OK with JWT token, Bearer tokenType, expiration, and safe user details.
     */
    @PostMapping("/login")
    public ResponseEntity<LoginResponseDTO> login(@Valid @RequestBody LoginRequestDTO request) {
        return ResponseEntity.ok(authService.login(request));
    }

    /**
     * Protected current-user profile endpoint.
     * Endpoint: GET /api/v1/auth/me
     * Requires a valid Bearer JWT and returns safe user information (never passwordHash).
     */
    @GetMapping("/me")
    public ResponseEntity<UserResponse> getCurrentUser(
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        return ResponseEntity.ok(authService.getCurrentUser(currentUser));
    }
}
