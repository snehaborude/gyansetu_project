package com.gyansetu.dto;

import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Optional note/reason payload for accept, reject, pickup, delivery, or cancel actions.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DonationActionRequestDTO {

    @Size(max = 1000, message = "Note/reason must not exceed 1000 characters")
    private String note;
}
