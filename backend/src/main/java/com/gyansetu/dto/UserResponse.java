package com.gyansetu.dto;

import com.gyansetu.entity.Role;
import com.gyansetu.entity.User;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

/**
 * Outgoing Data Transfer Object (DTO) returned to clients after reading or creating a user.
 *
 * Security rule:
 * - Never include password or passwordHash in API responses.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserResponse {

    private Long id;
    private String fullName;
    private String email;
    private String phone;
    private Role role;
    private boolean active;
    private String city;
    private String state;
    private String address;
    private Instant createdAt;
    private Instant updatedAt;

    // Safely maps a User entity into a client-safe UserResponse DTO.
    public static UserResponse fromEntity(User user) {
        if (user == null) {
            return null;
        }
        return UserResponse.builder()
            .id(user.getId())
            .fullName(user.getFullName())
            .email(user.getEmail())
            .phone(user.getPhone())
            .role(user.getRole())
            .active(user.isActive())
            .city(user.getCity())
            .state(user.getState())
            .address(user.getAddress())
            .createdAt(user.getCreatedAt())
            .updatedAt(user.getUpdatedAt())
            .build();
    }
}
