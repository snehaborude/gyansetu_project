package com.gyansetu.controller;

import com.gyansetu.dto.BookRequestDTO;
import com.gyansetu.dto.BookResponseDTO;
import com.gyansetu.entity.BookImage;
import com.gyansetu.repository.BookImageRepository;
import com.gyansetu.security.CustomUserDetails;
import com.gyansetu.service.BookService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/books")
public class BookController {

    private final BookService bookService;
    private BookImageRepository bookImageRepository;

    public BookController(BookService bookService) {
        this.bookService = bookService;
    }

    @Autowired(required = false)
    public void setBookImageRepository(BookImageRepository bookImageRepository) {
        this.bookImageRepository = bookImageRepository;
    }

    @PostMapping
    @PreAuthorize("hasRole('DONOR')")
    public ResponseEntity<BookResponseDTO> donateBook(
            @Valid @RequestBody BookRequestDTO request,
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(bookService.donateBook(request, currentUser));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('DONOR')")
    public ResponseEntity<BookResponseDTO> updateBook(
            @PathVariable Long id,
            @Valid @RequestBody BookRequestDTO request,
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        return ResponseEntity.ok(bookService.updateBook(id, request, currentUser));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('DONOR')")
    public ResponseEntity<BookResponseDTO> deactivateBook(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        return ResponseEntity.ok(bookService.deactivateBook(id, currentUser));
    }

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<BookResponseDTO>> getBrowseableBooks(
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String search
    ) {
        List<BookResponseDTO> books = bookService.getBrowseableBooks(categoryId, city, search);
        attachPrimaryImages(books);
        return ResponseEntity.ok(books);
    }

    @GetMapping("/my-books")
    @PreAuthorize("hasRole('DONOR')")
    public ResponseEntity<List<BookResponseDTO>> getMyBooks(
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        List<BookResponseDTO> books = bookService.getMyBooks(currentUser);
        attachPrimaryImages(books);
        return ResponseEntity.ok(books);
    }

    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<BookResponseDTO> getBookById(@PathVariable Long id) {
        BookResponseDTO book = bookService.getBookById(id);
        attachPrimaryImages(List.of(book));
        return ResponseEntity.ok(book);
    }

    private void attachPrimaryImages(List<BookResponseDTO> books) {
        if (bookImageRepository == null || books == null || books.isEmpty()) {
            return;
        }
        List<Long> ids = books.stream().map(BookResponseDTO::getId).toList();
        Map<Long, String> primaryUrls = new HashMap<>();
        for (BookImage img : bookImageRepository.findByBookIdInOrderByPrimaryImageDescUploadedAtAsc(ids)) {
            if (img.getBook() != null) {
                primaryUrls.putIfAbsent(img.getBook().getId(), img.getImageUrl());
            }
        }
        books.forEach(dto -> dto.setPrimaryImageUrl(primaryUrls.get(dto.getId())));
    }
}
