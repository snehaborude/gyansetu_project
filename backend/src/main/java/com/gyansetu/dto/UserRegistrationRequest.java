package com.gyansetu.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.gyansetu.entity.Role;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.ToString;

/**
 * Incoming Data Transfer Object (DTO) for public user registration.
 *
 * Security notes:
 * - Only safe registration fields are accepted (no id, active, or timestamps).
 * - Public registration accepts ONLY DONOR or NGO — never ADMIN.
 * - The raw password arrives here over HTTPS and MUST be encoded with BCrypt
 *   in the Service layer before saving into User.passwordHash.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@ToString
public class UserRegistrationRequest {

    @NotBlank(message = "Full name is required")
    @Size(min = 2, max = 120, message = "Full name must be between 2 and 120 characters")
    private String fullName;

    @NotBlank(message = "Email is required")
    @Email(message = "Please provide a valid email address")
    @Size(max = 191, message = "Email must not exceed 191 characters")
    private String email;

    // Max 72 characters because BCrypt processes only the first 72 bytes of a password.
    // WRITE_ONLY prevents the raw password from ever being serialized into JSON responses.
    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    @ToString.Exclude
    @NotBlank(message = "Password is required")
    @Size(min = 8, max = 72, message = "Password must be between 8 and 72 characters")
    @Pattern(
        regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z\\d\\s])\\S{8,72}$",
        message = "Password must contain uppercase, lowercase, a digit, a special character, and no spaces"
    )
    private String password;

    // Optional field (NULL allowed in users.phone)
    @Size(max = 20, message = "Phone number must not exceed 20 characters")
    @Pattern(
        regexp = "^[0-9+\\-()\\s]{7,20}$",
        message = "Please provide a valid phone number"
    )
    private String phone;

    // Required role; ADMIN is blocked below and must also be blocked in the Service layer.
    @NotNull(message = "Role is required (DONOR or NGO)")
    private Role role;

    // Optional location fields matching users.city, users.state, and users.address
    @Size(max = 100, message = "City must not exceed 100 characters")
    private String city;

    @Size(max = 100, message = "State must not exceed 100 characters")
    private String state;

    @Size(max = 255, message = "Address must not exceed 255 characters")
    private String address;

    // Enforces that public registration only accepts DONOR or NGO (blocks ADMIN).
    // Returns true when role is null so @NotNull reports the missing-role error cleanly.
    @AssertTrue(message = "Public registration allows only DONOR or NGO role")
    public boolean isAllowedPublicRole() {
        return role == null || role == Role.DONOR || role == Role.NGO;
    }
}
