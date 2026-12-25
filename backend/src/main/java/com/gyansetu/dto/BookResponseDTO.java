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

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BookResponseDTO {

    private Long id;
    private Long donorId;
    private String donorName;
    private Long categoryId;
    private String categoryName;
    private String title;
    private String author;
    private String isbn;
    private String language;
    private String edition;
    private String description;
    private Integer quantity;
    private BookCondition bookCondition;
    private BookStatus status;
    private String pickupAddress;
    private String pickupCity;
    private String pickupState;
    private String pickupPincode;
    private String primaryImageUrl;
    private Instant createdAt;
    private Instant updatedAt;

    public static BookResponseDTO fromEntity(Book book) {
        if (book == null) {
            return null;
        }
        return BookResponseDTO.builder()
                .id(book.getId())
                .donorId(book.getDonor() != null ? book.getDonor().getId() : null)
                .donorName(book.getDonor() != null ? book.getDonor().getFullName() : null)
                .categoryId(book.getCategory() != null ? book.getCategory().getId() : null)
                .categoryName(book.getCategory() != null ? book.getCategory().getName() : null)
                .title(book.getTitle())
                .author(book.getAuthor())
                .isbn(book.getIsbn())
                .language(book.getLanguage())
                .edition(book.getEdition())
                .description(book.getDescription())
                .quantity(book.getQuantity())
                .bookCondition(book.getBookCondition())
                .status(book.getStatus())
                .pickupAddress(book.getPickupAddress())
                .pickupCity(book.getPickupCity())
                .pickupState(book.getPickupState())
                .pickupPincode(book.getPickupPincode())
                .createdAt(book.getCreatedAt())
                .updatedAt(book.getUpdatedAt())
                .build();
    }
}
