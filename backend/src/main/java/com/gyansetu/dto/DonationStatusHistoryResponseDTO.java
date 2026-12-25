package com.gyansetu.dto;

import com.gyansetu.entity.DonationStatusHistory;
import com.gyansetu.entity.HistoryEntityType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

/**
 * Read-only DTO representing an entry in {@code donation_status_history}.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DonationStatusHistoryResponseDTO {

    private Long id;
    private Long bookId;
    private Long requestId;
    private HistoryEntityType entityType;
    private String previousStatus;
    private String newStatus;
    private Long changedByUserId;
    private String changedByName;
    private String remarks;
    private Instant changedAt;

    public static DonationStatusHistoryResponseDTO fromEntity(DonationStatusHistory history) {
        if (history == null) {
            return null;
        }
        return DonationStatusHistoryResponseDTO.builder()
                .id(history.getId())
                .bookId(history.getBook() != null ? history.getBook().getId() : null)
                .requestId(history.getDonationRequest() != null ? history.getDonationRequest().getId() : null)
                .entityType(history.getEntityType())
                .previousStatus(history.getPreviousStatus())
                .newStatus(history.getNewStatus())
                .changedByUserId(history.getChangedBy() != null ? history.getChangedBy().getId() : null)
                .changedByName(history.getChangedBy() != null ? history.getChangedBy().getFullName() : null)
                .remarks(history.getRemarks())
                .changedAt(history.getChangedAt())
                .build();
    }
}
