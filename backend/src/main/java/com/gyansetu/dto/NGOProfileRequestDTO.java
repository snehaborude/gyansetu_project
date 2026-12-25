package com.gyansetu.dto;

import com.gyansetu.entity.OrganizationType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Incoming DTO for creating or updating an NGO organization profile.
 *
 * Schema mapping notes:
 * - Organization fields map to {@code ngo_profiles}.
 * - Optional contactNumber, address, city, and state update the owning {@code users} record
 *   without altering the existing database schema.
 * - Verification status fields are intentionally excluded so NGOs cannot self-verify.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NGOProfileRequestDTO {

    @NotBlank(message = "Organization name is required")
    @Size(min = 2, max = 200, message = "Organization name must be between 2 and 200 characters")
    private String organizationName;

    @NotNull(message = "Organization type is required (NGO, SCHOOL, LIBRARY, or TRUST)")
    private OrganizationType organizationType;

    @NotBlank(message = "Registration number is required")
    @Size(min = 2, max = 100, message = "Registration number must be between 2 and 100 characters")
    private String registrationNumber;

    // Stored on the linked User.phone column (users.phone VARCHAR(20))
    @Size(max = 20, message = "Contact number must not exceed 20 characters")
    @Pattern(
        regexp = "^[0-9+\\-()\\s]{7,20}$",
        message = "Please provide a valid contact number"
    )
    private String contactNumber;

    // Stored on the linked User location columns (users.address, city, state)
    @Size(max = 255, message = "Address must not exceed 255 characters")
    private String address;

    @Size(max = 100, message = "City must not exceed 100 characters")
    private String city;

    @Size(max = 100, message = "State must not exceed 100 characters")
    private String state;

    @Size(max = 2000, message = "Description must not exceed 2000 characters")
    private String description;

    @Size(max = 255, message = "Website URL must not exceed 255 characters")
    @Pattern(
        regexp = "^$|^(https?://).+$",
        message = "Website URL must start with http:// or https://"
    )
    private String websiteUrl;

    @Size(max = 500, message = "Verification document URL must not exceed 500 characters")
    @Pattern(
        regexp = "^$|^(https?://).+$",
        message = "Verification document URL must start with http:// or https://"
    )
    private String verificationDocUrl;
}
