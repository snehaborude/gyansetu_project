package com.gyansetu.controller;

import com.gyansetu.dto.NGOProfileResponseDTO;
import com.gyansetu.dto.NGOVerificationRequestDTO;
import com.gyansetu.entity.VerificationStatus;
import com.gyansetu.security.CustomUserDetails;
import com.gyansetu.service.NGOService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin/ngos")
@PreAuthorize("hasRole('ADMIN')")
public class AdminNGOController {

    private final NGOService ngoService;

    public AdminNGOController(NGOService ngoService) {
        this.ngoService = ngoService;
    }

    @GetMapping("/pending")
    public ResponseEntity<List<NGOProfileResponseDTO>> getPendingNgos() {
        return ResponseEntity.ok(ngoService.getPendingApplications());
    }

    @GetMapping
    public ResponseEntity<List<NGOProfileResponseDTO>> getAllNgos(
            @RequestParam(required = false) VerificationStatus status
    ) {
        return ResponseEntity.ok(ngoService.getAllApplications(status));
    }

    @PutMapping("/{id}/verify")
    public ResponseEntity<NGOProfileResponseDTO> verifyNgo(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails adminUser
    ) {
        return ResponseEntity.ok(ngoService.verifyNgo(id, adminUser));
    }

    @PutMapping("/{id}/reject")
    public ResponseEntity<NGOProfileResponseDTO> rejectNgo(
            @PathVariable Long id,
            @Valid @RequestBody NGOVerificationRequestDTO request,
            @AuthenticationPrincipal CustomUserDetails adminUser
    ) {
        return ResponseEntity.ok(ngoService.rejectNgo(id, request, adminUser));
    }
}
