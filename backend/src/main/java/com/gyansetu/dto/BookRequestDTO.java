package com.gyansetu.dto;

import com.gyansetu.entity.BookCondition;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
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
public class BookRequestDTO {

    @NotNull(message = "Category ID is required")
    private Long categoryId;

    @NotBlank(message = "Book title is required")
    @Size(min = 2, max = 200, message = "Title must be between 2 and 200 characters")
    private String title;

    @Size(max = 150, message = "Author must not exceed 150 characters")
    private String author;

    @Size(max = 20, message = "ISBN must not exceed 20 characters")
    private String isbn;

    @Size(max = 60, message = "Language must not exceed 60 characters")
    private String language;

    @Size(max = 60, message = "Edition must not exceed 60 characters")
    private String edition;

    @Size(max = 2000, message = "Description must not exceed 2000 characters")
    private String description;

    @Min(value = 1, message = "Quantity must be at least 1")
    private Integer quantity;

    @NotNull(message = "Book condition is required (NEW, LIKE_NEW, GOOD, or FAIR)")
    private BookCondition bookCondition;

    @NotBlank(message = "Pickup address is required")
    @Size(max = 255, message = "Pickup address must not exceed 255 characters")
    private String pickupAddress;

    @NotBlank(message = "Pickup city is required")
    @Size(max = 100, message = "Pickup city must not exceed 100 characters")
    private String pickupCity;

    @NotBlank(message = "Pickup state is required")
    @Size(max = 100, message = "Pickup state must not exceed 100 characters")
    private String pickupState;

    @NotBlank(message = "Pickup pincode is required")
    @Size(max = 15, message = "Pickup pincode must not exceed 15 characters")
    private String pickupPincode;
}
