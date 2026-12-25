package com.gyansetu.dto;

import com.gyansetu.entity.Book;
import com.gyansetu.entity.BookStatus;
import com.gyansetu.entity.DonationRequest;
import com.gyansetu.entity.DonationRequestStatus;
import com.gyansetu.entity.NGOProfile;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

/**
 * Client-safe DTO representing a donation request and summary book/NGO details.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DonationRequestResponseDTO {

    private Long id;
    private Long bookId;
    private String bookTitle;
    private BookStatus bookStatus;
    private Long donorId;
    private String donorName;
    private Long ngoProfileId;
    private String ngoOrganizationName;
    private DonationRequestStatus status;
    private String requestMessage;
    private String donorResponseNote;
    private String rejectionReason;
    private String cancellationReason;
    private Instant acceptedAt;
    private Instant pickedUpAt;
    private Instant deliveredAt;
    private Instant cancelledAt;
    private Instant createdAt;
    private Instant updatedAt;

    public static DonationRequestResponseDTO fromEntity(DonationRequest request) {
        if (request == null) {
            return null;
        }
        Book book = request.getBook();
        NGOProfile ngo = request.getNgoProfile();

        return DonationRequestResponseDTO.builder()
                .id(request.getId())
                .bookId(book != null ? book.getId() : null)
                .bookTitle(book != null ? book.getTitle() : null)
                .bookStatus(book != null ? book.getStatus() : null)
                .donorId(book != null && book.getDonor() != null ? book.getDonor().getId() : null)
                .donorName(book != null && book.getDonor() != null ? book.getDonor().getFullName() : null)
                .ngoProfileId(ngo != null ? ngo.getId() : null)
                .ngoOrganizationName(ngo != null ? ngo.getOrganizationName() : null)
                .status(request.getStatus())
                .requestMessage(request.getRequestMessage())
                .donorResponseNote(request.getDonorResponseNote())
                .rejectionReason(request.getRejectionReason())
                .cancellationReason(request.getCancellationReason())
                .acceptedAt(request.getAcceptedAt())
                .pickedUpAt(request.getPickedUpAt())
                .deliveredAt(request.getDeliveredAt())
                .cancelledAt(request.getCancelledAt())
                .createdAt(request.getCreatedAt())
                .updatedAt(request.getUpdatedAt())
                .build();
    }
}
