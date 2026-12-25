package com.gyansetu.controller;

import com.gyansetu.dto.UserRegistrationRequest;
import com.gyansetu.dto.UserResponse;
import com.gyansetu.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST controller for user endpoints under /api/v1/users.
 * Kept intentionally thin: validation happens via @Valid, and all business logic lives in UserService.
 */
@RestController
@RequestMapping("/api/v1/users")
public class UserController {

    private final UserService userService;

    // Constructor injection of UserService.
    public UserController(UserService userService) {
        this.userService = userService;
    }

    /**
     * Public registration endpoint for DONOR and NGO accounts.
     * Endpoint: POST /api/v1/users/register
     * Returns HTTP 201 Created with the safe UserResponse DTO (never password or passwordHash).
     */
    @PostMapping("/register")
    public ResponseEntity<UserResponse> register(@Valid @RequestBody UserRegistrationRequest request) {
        UserResponse createdUser = userService.registerUser(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(createdUser);
    }
}
