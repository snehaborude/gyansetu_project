package com.gyansetu.controller;

import com.gyansetu.dto.BookImageResponseDTO;
import com.gyansetu.security.CustomUserDetails;
import com.gyansetu.service.BookImageService;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.concurrent.TimeUnit;

@RestController
@RequestMapping("/api/v1")
public class BookImageController {

    private final BookImageService bookImageService;

    public BookImageController(BookImageService bookImageService) {
        this.bookImageService = bookImageService;
    }

    @PostMapping(value = "/books/{bookId}/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('DONOR')")
    public ResponseEntity<BookImageResponseDTO> uploadImage(
            @PathVariable Long bookId,
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "primary", defaultValue = "false") boolean primary,
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        BookImageResponseDTO saved = bookImageService.uploadBookImage(bookId, file, primary, currentUser);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @GetMapping("/public/books/{bookId}/images")
    public ResponseEntity<List<BookImageResponseDTO>> getPublicBookImages(@PathVariable Long bookId) {
        return ResponseEntity.ok(bookImageService.getBookImages(bookId));
    }

    @GetMapping("/books/{bookId}/images")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<BookImageResponseDTO>> getBookImages(@PathVariable Long bookId) {
        return ResponseEntity.ok(bookImageService.getBookImages(bookId));
    }

    @PutMapping("/books/{bookId}/images/{imageId}/primary")
    @PreAuthorize("hasRole('DONOR')")
    public ResponseEntity<BookImageResponseDTO> setPrimaryImage(
            @PathVariable Long bookId,
            @PathVariable Long imageId,
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        return ResponseEntity.ok(bookImageService.setPrimaryImage(bookId, imageId, currentUser));
    }

    @DeleteMapping("/books/{bookId}/images/{imageId}")
    @PreAuthorize("hasAnyRole('DONOR', 'ADMIN')")
    public ResponseEntity<Void> deleteImage(
            @PathVariable Long bookId,
            @PathVariable Long imageId,
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        bookImageService.deleteBookImage(bookId, imageId, currentUser);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/public/images/{filename:.+}")
    public ResponseEntity<Resource> serveImage(@PathVariable String filename) {
        Resource resource = bookImageService.loadImageResource(filename);
        MediaType mediaType = MediaType.parseMediaType(bookImageService.detectContentType(filename));
        return ResponseEntity.ok()
                .contentType(mediaType)
                .cacheControl(CacheControl.maxAge(7, TimeUnit.DAYS).cachePublic())
                .body(resource);
    }
}
