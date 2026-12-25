package com.gyansetu.dto;

import com.gyansetu.entity.NGOProfile;
import com.gyansetu.entity.OrganizationType;
import com.gyansetu.entity.User;
import com.gyansetu.entity.VerificationStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

/**
 * Outgoing DTO representing an NGO organization profile.
 * Never exposes User.passwordHash or internal security fields.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NGOProfileResponseDTO {

    private Long id;
    private Long userId;
    private String organizationName;
    private OrganizationType organizationType;
    private String registrationNumber;
    private String contactNumber;
    private String email;
    private String address;
    private String city;
    private String state;
    private String description;
    private String websiteUrl;
    private String verificationDocUrl;
    private VerificationStatus verificationStatus;
    private String rejectionReason;
    private Long verifiedByUserId;
    private Instant verifiedAt;
    private Instant createdAt;
    private Instant updatedAt;

    public static NGOProfileResponseDTO fromEntity(NGOProfile profile) {
        if (profile == null) {
            return null;
        }
        User owner = profile.getUser();
        User verifier = profile.getVerifiedBy();

        return NGOProfileResponseDTO.builder()
                .id(profile.getId())
                .userId(owner != null ? owner.getId() : null)
                .organizationName(profile.getOrganizationName())
                .organizationType(profile.getOrganizationType())
                .registrationNumber(profile.getRegistrationNumber())
                .contactNumber(owner != null ? owner.getPhone() : null)
                .email(owner != null ? owner.getEmail() : null)
                .address(owner != null ? owner.getAddress() : null)
                .city(owner != null ? owner.getCity() : null)
                .state(owner != null ? owner.getState() : null)
                .description(profile.getDescription())
                .websiteUrl(profile.getWebsiteUrl())
                .verificationDocUrl(profile.getVerificationDocUrl())
                .verificationStatus(profile.getVerificationStatus())
                .rejectionReason(profile.getRejectionReason())
                .verifiedByUserId(verifier != null ? verifier.getId() : null)
                .verifiedAt(profile.getVerifiedAt())
                .createdAt(profile.getCreatedAt())
                .updatedAt(profile.getUpdatedAt())
                .build();
    }
}
