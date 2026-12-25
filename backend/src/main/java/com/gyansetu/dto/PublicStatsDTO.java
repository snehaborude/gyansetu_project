package com.gyansetu.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Aggregated real-time platform statistics for public homepage and impact pages.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PublicStatsDTO {

    private long totalBooks;
    private long availableBooks;
    private long totalDonors;
    private long verifiedNgos;
    private long completedDonations;
    private long deliveredCopies;
    private long estimatedBeneficiaries;
    private long activeCategories;
}
