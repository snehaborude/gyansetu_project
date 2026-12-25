package com.gyansetu.dto;

import com.gyansetu.entity.NGOProfile;
import com.gyansetu.entity.OrganizationType;
import com.gyansetu.entity.User;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

/**
 * Privacy-safe public directory view of a VERIFIED NGO, school, library, or trust.
 * Intentionally omits account email, phone, street address, registration number, and verification documents.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PublicNgoDTO {

    private Long id;
    private String organizationName;
    private OrganizationType organizationType;
    private String city;
    private String state;
    private String description;
    private String websiteUrl;
    private Instant verifiedAt;

    public static PublicNgoDTO fromEntity(NGOProfile profile) {
        if (profile == null) {
            return null;
        }
        User owner = profile.getUser();
        return PublicNgoDTO.builder()
                .id(profile.getId())
                .organizationName(profile.getOrganizationName())
                .organizationType(profile.getOrganizationType())
                .city(owner != null ? owner.getCity() : null)
                .state(owner != null ? owner.getState() : null)
                .description(profile.getDescription())
                .websiteUrl(profile.getWebsiteUrl())
                .verifiedAt(profile.getVerifiedAt())
                .build();
    }
}
