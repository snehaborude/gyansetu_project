package com.gyansetu.dto;

import com.gyansetu.entity.Book;
import com.gyansetu.entity.DonationRequest;
import com.gyansetu.entity.NGOProfile;
import com.gyansetu.entity.OrganizationType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

/**
 * Public summary of a completed (DELIVERED) donation request for Impact Stories.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PublicStoryDTO {

    private Long requestId;
    private String bookTitle;
    private String categoryName;
    private Integer quantity;
    private String donorName;
    private String ngoOrganizationName;
    private OrganizationType ngoType;
    private String city;
    private String state;
    private Instant deliveredAt;
    private String note;

    public static PublicStoryDTO fromEntity(DonationRequest request) {
        if (request == null) {
            return null;
        }
        Book book = request.getBook();
        NGOProfile ngo = request.getNgoProfile();
        return PublicStoryDTO.builder()
                .requestId(request.getId())
                .bookTitle(book != null ? book.getTitle() : null)
                .categoryName(book != null && book.getCategory() != null ? book.getCategory().getName() : null)
                .quantity(book != null ? book.getQuantity() : 1)
                .donorName(book != null && book.getDonor() != null ? book.getDonor().getFullName() : null)
                .ngoOrganizationName(ngo != null ? ngo.getOrganizationName() : null)
                .ngoType(ngo != null ? ngo.getOrganizationType() : null)
                .city(book != null ? book.getPickupCity() : null)
                .state(book != null ? book.getPickupState() : null)
                .deliveredAt(request.getDeliveredAt() != null ? request.getDeliveredAt() : request.getUpdatedAt())
                .note(request.getRequestMessage())
                .build();
    }
}
