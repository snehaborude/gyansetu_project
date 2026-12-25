package com.gyansetu.service;

import com.gyansetu.dto.UserRegistrationRequest;
import com.gyansetu.dto.UserResponse;
import com.gyansetu.entity.Role;
import com.gyansetu.entity.User;
import com.gyansetu.exception.DuplicateEmailException;
import com.gyansetu.exception.InvalidRegistrationException;
import com.gyansetu.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.util.Locale;

@Service
public class UserService {

    // BCrypt only processes the first 72 UTF-8 bytes
    private static final int MAX_BCRYPT_BYTES = 72;

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public UserResponse registerUser(UserRegistrationRequest request) {
        if (request == null) {
            throw new InvalidRegistrationException("Registration request body is required.");
        }

        Role role = request.getRole();
        if (role != Role.DONOR && role != Role.NGO) {
            throw new InvalidRegistrationException("Public registration allows only DONOR or NGO role.");
        }

        String normalizedEmail = request.getEmail().trim().toLowerCase(Locale.ROOT);
        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new DuplicateEmailException("An account with this email address already exists.");
        }

        String rawPassword = request.getPassword();
        if (rawPassword.getBytes(StandardCharsets.UTF_8).length > MAX_BCRYPT_BYTES) {
            throw new InvalidRegistrationException("Password must not exceed 72 bytes in UTF-8 encoding.");
        }

        User user = User.builder()
                .fullName(request.getFullName().trim())
                .email(normalizedEmail)
                .passwordHash(passwordEncoder.encode(rawPassword))
                .phone(trimToNull(request.getPhone()))
                .role(role)
                .active(true)
                .city(trimToNull(request.getCity()))
                .state(trimToNull(request.getState()))
                .address(trimToNull(request.getAddress()))
                .build();

        return UserResponse.fromEntity(userRepository.saveAndFlush(user));
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
