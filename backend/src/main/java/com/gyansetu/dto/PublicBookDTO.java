package com.gyansetu.dto;

import com.gyansetu.entity.Book;
import com.gyansetu.entity.BookCondition;
import com.gyansetu.entity.BookStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

/**
 * Privacy-safe public representation of a book listing.
 * Intentionally omits private donor contact details and exact pickup street address.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PublicBookDTO {

    private Long id;
    private Long categoryId;
    private String categoryName;
    private String title;
    private String author;
    private String language;
    private String edition;
    private String description;
    private Integer quantity;
    private BookCondition bookCondition;
    private BookStatus status;
    private String pickupCity;
    private String pickupState;
    private String pickupPincode;
    private String donorName;
    private String primaryImageUrl;
    private Instant createdAt;

    public static PublicBookDTO fromEntity(Book book) {
        if (book == null) {
            return null;
        }
        return PublicBookDTO.builder()
                .id(book.getId())
                .categoryId(book.getCategory() != null ? book.getCategory().getId() : null)
                .categoryName(book.getCategory() != null ? book.getCategory().getName() : null)
                .title(book.getTitle())
                .author(book.getAuthor())
                .language(book.getLanguage())
                .edition(book.getEdition())
                .description(book.getDescription())
                .quantity(book.getQuantity())
                .bookCondition(book.getBookCondition())
                .status(book.getStatus())
                .pickupCity(book.getPickupCity())
                .pickupState(book.getPickupState())
                .pickupPincode(book.getPickupPincode())
                .donorName(book.getDonor() != null ? book.getDonor().getFullName() : null)
                .createdAt(book.getCreatedAt())
                .build();
    }
}
