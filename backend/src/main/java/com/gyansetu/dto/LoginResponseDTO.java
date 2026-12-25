package com.gyansetu.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Outgoing Data Transfer Object (DTO) returned after successful authentication.
 *
 * Security notes:
 * - Returns the signed JWT, token type ("Bearer"), expiration in seconds,
 *   and client-safe UserResponse (never password or passwordHash).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LoginResponseDTO {

    private String token;

    @Builder.Default
    private String tokenType = "Bearer";

    // Token lifetime in seconds (derived from configured JWT expiration in milliseconds).
    private long expiresIn;

    // Safe user profile (reuses existing UserResponse DTO without passwordHash).
    private UserResponse user;
}
