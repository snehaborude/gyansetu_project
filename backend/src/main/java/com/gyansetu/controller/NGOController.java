package com.gyansetu.controller;

import com.gyansetu.dto.NGOProfileRequestDTO;
import com.gyansetu.dto.NGOProfileResponseDTO;
import com.gyansetu.security.CustomUserDetails;
import com.gyansetu.service.NGOService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/ngos")
public class NGOController {

    private final NGOService ngoService;

    public NGOController(NGOService ngoService) {
        this.ngoService = ngoService;
    }

    @PostMapping("/profile")
    @PreAuthorize("hasRole('NGO')")
    public ResponseEntity<NGOProfileResponseDTO> createProfile(
            @Valid @RequestBody NGOProfileRequestDTO request,
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        NGOProfileResponseDTO created = ngoService.createProfile(request, currentUser);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/profile/me")
    @PreAuthorize("hasRole('NGO')")
    public ResponseEntity<NGOProfileResponseDTO> getMyProfile(
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        return ResponseEntity.ok(ngoService.getMyProfile(currentUser));
    }

    @PutMapping("/profile/me")
    @PreAuthorize("hasRole('NGO')")
    public ResponseEntity<NGOProfileResponseDTO> updateMyProfile(
            @Valid @RequestBody NGOProfileRequestDTO request,
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        return ResponseEntity.ok(ngoService.updateMyProfile(request, currentUser));
    }

    @GetMapping("/profile/{id}")
    @PreAuthorize("hasAnyRole('NGO', 'ADMIN')")
    public ResponseEntity<NGOProfileResponseDTO> getProfileById(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        return ResponseEntity.ok(ngoService.getProfileById(id, currentUser));
    }
}
