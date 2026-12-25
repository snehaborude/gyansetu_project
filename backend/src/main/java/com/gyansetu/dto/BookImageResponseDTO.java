package com.gyansetu.dto;

import com.gyansetu.entity.BookImage;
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
public class BookImageResponseDTO {

    private Long id;
    private Long bookId;
    private String imageUrl;
    private boolean primaryImage;
    private Instant uploadedAt;

    public static BookImageResponseDTO fromEntity(BookImage image) {
        if (image == null) {
            return null;
        }
        return BookImageResponseDTO.builder()
                .id(image.getId())
                .bookId(image.getBook() != null ? image.getBook().getId() : null)
                .imageUrl(image.getImageUrl())
                .primaryImage(image.isPrimaryImage())
                .uploadedAt(image.getUploadedAt())
                .build();
    }
}
