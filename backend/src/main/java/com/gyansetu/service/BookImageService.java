package com.gyansetu.service;

import com.gyansetu.dto.BookImageResponseDTO;
import com.gyansetu.entity.Book;
import com.gyansetu.entity.BookImage;
import com.gyansetu.entity.Role;
import com.gyansetu.exception.InvalidOperationException;
import com.gyansetu.exception.ResourceNotFoundException;
import com.gyansetu.repository.BookImageRepository;
import com.gyansetu.repository.BookRepository;
import com.gyansetu.security.CustomUserDetails;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * Handles secure local-disk upload, retrieval, and removal of book cover photos.
 *
 * Security protections:
 * - Strict MIME type and extension allow-list (JPG, PNG, WEBP only).
 * - File size cap (5 MB).
 * - UUID filenames prevent collisions and directory traversal attacks.
 * - Normalized path check ensures served files strictly reside within app.upload.dir.
 */
@Slf4j
@Service
public class BookImageService {

    private static final long MAX_FILE_BYTES = 5L * 1024L * 1024L;
    private static final int MAX_IMAGES_PER_BOOK = 5;
    private static final Set<String> ALLOWED_EXTENSIONS = Set.of("jpg", "jpeg", "png", "webp");
    private static final Map<String, String> CONTENT_TYPE_BY_EXT = Map.of(
            "jpg", "image/jpeg",
            "jpeg", "image/jpeg",
            "png", "image/png",
            "webp", "image/webp"
    );

    private final BookImageRepository bookImageRepository;
    private final BookRepository bookRepository;
    private final Path uploadDir;

    public BookImageService(
            BookImageRepository bookImageRepository,
            BookRepository bookRepository,
            @Value("${app.upload.dir:uploads/book-images}") String uploadDirProperty
    ) {
        this.bookImageRepository = bookImageRepository;
        this.bookRepository = bookRepository;
        this.uploadDir = Paths.get(uploadDirProperty).toAbsolutePath().normalize();
    }

    @Transactional
    public BookImageResponseDTO uploadBookImage(
            Long bookId,
            MultipartFile file,
            boolean makePrimary,
            CustomUserDetails currentUser
    ) {
        if (currentUser == null || currentUser.getRole() != Role.DONOR) {
            throw new AccessDeniedException("Only the owning DONOR can upload book images.");
        }

        Book book = bookRepository.findById(bookId)
                .orElseThrow(() -> new ResourceNotFoundException("Book not found with ID: " + bookId));

        if (!book.getDonor().getId().equals(currentUser.getId())) {
            throw new AccessDeniedException("You can only upload images for books that you donated.");
        }

        if (bookImageRepository.countByBookId(bookId) >= MAX_IMAGES_PER_BOOK) {
            throw new InvalidOperationException("You can upload at most " + MAX_IMAGES_PER_BOOK + " images per book.");
        }

        String extension = validateAndExtractExtension(file);
        String storageKey = UUID.randomUUID() + "." + extension;

        try {
            Files.createDirectories(uploadDir);
            Path targetPath = uploadDir.resolve(storageKey).normalize();
            if (!targetPath.startsWith(uploadDir)) {
                throw new InvalidOperationException("Invalid target file path.");
            }
            try (InputStream in = file.getInputStream()) {
                Files.copy(in, targetPath, StandardCopyOption.REPLACE_EXISTING);
            }
        } catch (IOException ex) {
            log.error("Failed to store book image for bookId={}", bookId, ex);
            throw new InvalidOperationException("Failed to store uploaded image on the server.");
        }

        List<BookImage> existing = bookImageRepository.findByBookIdOrderByPrimaryImageDescUploadedAtAsc(bookId);
        boolean shouldBePrimary = makePrimary || existing.isEmpty();

        if (shouldBePrimary && !existing.isEmpty()) {
            existing.forEach(img -> img.setPrimaryImage(false));
            bookImageRepository.saveAll(existing);
        }

        BookImage saved = bookImageRepository.saveAndFlush(
                BookImage.builder()
                        .book(book)
                        .storageKey(storageKey)
                        .imageUrl("/api/v1/public/images/" + storageKey)
                        .primaryImage(shouldBePrimary)
                        .build()
        );

        log.info("Uploaded book image: imageId={}, bookId={}, key={}", saved.getId(), bookId, storageKey);
        return BookImageResponseDTO.fromEntity(saved);
    }

    @Transactional(readOnly = true)
    public List<BookImageResponseDTO> getBookImages(Long bookId) {
        return bookImageRepository.findByBookIdOrderByPrimaryImageDescUploadedAtAsc(bookId).stream()
                .map(BookImageResponseDTO::fromEntity)
                .toList();
    }

    @Transactional
    public BookImageResponseDTO setPrimaryImage(Long bookId, Long imageId, CustomUserDetails currentUser) {
        if (currentUser == null || currentUser.getRole() != Role.DONOR) {
            throw new AccessDeniedException("Only the owning DONOR can change the primary book image.");
        }
        Book book = bookRepository.findById(bookId)
                .orElseThrow(() -> new ResourceNotFoundException("Book not found with ID: " + bookId));
        if (!book.getDonor().getId().equals(currentUser.getId())) {
            throw new AccessDeniedException("You can only modify images for books that you donated.");
        }

        List<BookImage> images = bookImageRepository.findByBookIdOrderByPrimaryImageDescUploadedAtAsc(bookId);
        BookImage target = images.stream()
                .filter(img -> img.getId().equals(imageId))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Image not found with ID: " + imageId));

        images.forEach(img -> img.setPrimaryImage(img.getId().equals(imageId)));
        bookImageRepository.saveAllAndFlush(images);
        return BookImageResponseDTO.fromEntity(target);
    }

    @Transactional
    public void deleteBookImage(Long bookId, Long imageId, CustomUserDetails currentUser) {
        if (currentUser == null || (currentUser.getRole() != Role.DONOR && currentUser.getRole() != Role.ADMIN)) {
            throw new AccessDeniedException("You do not have permission to delete this image.");
        }

        Book book = bookRepository.findById(bookId)
                .orElseThrow(() -> new ResourceNotFoundException("Book not found with ID: " + bookId));

        if (currentUser.getRole() == Role.DONOR && !book.getDonor().getId().equals(currentUser.getId())) {
            throw new AccessDeniedException("You can only delete images for books that you donated.");
        }

        BookImage image = bookImageRepository.findByIdAndBookId(imageId, bookId)
                .orElseThrow(() -> new ResourceNotFoundException("Image not found with ID: " + imageId));

        boolean wasPrimary = image.isPrimaryImage();
        String storageKey = image.getStorageKey();
        bookImageRepository.delete(image);
        bookImageRepository.flush();

        if (storageKey != null && !storageKey.isBlank()) {
            try {
                Path filePath = uploadDir.resolve(storageKey).normalize();
                if (filePath.startsWith(uploadDir)) {
                    Files.deleteIfExists(filePath);
                }
            } catch (IOException ex) {
                log.warn("Could not delete image file {} from disk", storageKey, ex);
            }
        }

        if (wasPrimary) {
            List<BookImage> remaining = bookImageRepository.findByBookIdOrderByPrimaryImageDescUploadedAtAsc(bookId);
            if (!remaining.isEmpty()) {
                remaining.get(0).setPrimaryImage(true);
                bookImageRepository.save(remaining.get(0));
            }
        }
    }

    public Resource loadImageResource(String filename) {
        if (filename == null || filename.isBlank() || filename.contains("..")
                || filename.contains("/") || filename.contains("\\")) {
            throw new ResourceNotFoundException("Image not found.");
        }

        Path resolved = uploadDir.resolve(filename).normalize();
        if (!resolved.startsWith(uploadDir) || !Files.exists(resolved) || !Files.isReadable(resolved)) {
            throw new ResourceNotFoundException("Image not found.");
        }

        try {
            return new UrlResource(resolved.toUri());
        } catch (MalformedURLException ex) {
            throw new ResourceNotFoundException("Image not found.");
        }
    }

    public String detectContentType(String filename) {
        if (filename == null) {
            return "application/octet-stream";
        }
        int dot = filename.lastIndexOf('.');
        String ext = dot >= 0 ? filename.substring(dot + 1).toLowerCase(Locale.ROOT) : "";
        return CONTENT_TYPE_BY_EXT.getOrDefault(ext, "application/octet-stream");
    }

    private String validateAndExtractExtension(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new InvalidOperationException("Please select an image file to upload.");
        }
        if (file.getSize() > MAX_FILE_BYTES) {
            throw new InvalidOperationException("Image file size must not exceed 5 MB.");
        }
        String contentType = file.getContentType() != null
                ? file.getContentType().toLowerCase(Locale.ROOT)
                : "";
        if (!CONTENT_TYPE_BY_EXT.containsValue(contentType)) {
            throw new InvalidOperationException("Only JPG, PNG, and WEBP image files are allowed.");
        }
        String original = file.getOriginalFilename() != null ? file.getOriginalFilename() : "";
        int dot = original.lastIndexOf('.');
        String ext = dot >= 0 ? original.substring(dot + 1).toLowerCase(Locale.ROOT) : "";
        if (!ALLOWED_EXTENSIONS.contains(ext)) {
            ext = switch (contentType) {
                case "image/png" -> "png";
                case "image/webp" -> "webp";
                default -> "jpg";
            };
        }
        return ext;
    }
}
