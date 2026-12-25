package com.gyansetu.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DonationRequestCreateDTO {

    @NotNull(message = "Book ID is required")
    private Long bookId;

    @Size(max = 1000, message = "Request message must not exceed 1000 characters")
    private String requestMessage;
}
