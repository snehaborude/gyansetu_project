package com.gyansetu.controller;

import com.gyansetu.dto.DonationActionRequestDTO;
import com.gyansetu.dto.DonationRequestCreateDTO;
import com.gyansetu.dto.DonationRequestResponseDTO;
import com.gyansetu.dto.DonationStatusHistoryResponseDTO;
import com.gyansetu.security.CustomUserDetails;
import com.gyansetu.service.DonationRequestService;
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

import java.util.List;

@RestController
@RequestMapping("/api/v1")
public class DonationRequestController {

    private final DonationRequestService donationRequestService;

    public DonationRequestController(DonationRequestService donationRequestService) {
        this.donationRequestService = donationRequestService;
    }

    @PostMapping("/requests")
    @PreAuthorize("hasRole('NGO')")
    public ResponseEntity<DonationRequestResponseDTO> createRequest(
            @Valid @RequestBody DonationRequestCreateDTO request,
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(donationRequestService.createRequest(request, currentUser));
    }

    @GetMapping("/requests/my-requests")
    @PreAuthorize("hasRole('NGO')")
    public ResponseEntity<List<DonationRequestResponseDTO>> getMyRequests(
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        return ResponseEntity.ok(donationRequestService.getMyRequests(currentUser));
    }

    @GetMapping("/requests/{id}")
    @PreAuthorize("hasAnyRole('NGO', 'DONOR', 'ADMIN')")
    public ResponseEntity<DonationRequestResponseDTO> getRequestById(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        return ResponseEntity.ok(donationRequestService.getRequestById(id, currentUser));
    }

    @GetMapping("/requests/{id}/history")
    @PreAuthorize("hasAnyRole('NGO', 'DONOR', 'ADMIN')")
    public ResponseEntity<List<DonationStatusHistoryResponseDTO>> getRequestHistory(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        return ResponseEntity.ok(donationRequestService.getRequestHistory(id, currentUser));
    }

    @GetMapping("/donor/requests")
    @PreAuthorize("hasRole('DONOR')")
    public ResponseEntity<List<DonationRequestResponseDTO>> getDonorRequests(
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        return ResponseEntity.ok(donationRequestService.getDonorRequests(currentUser));
    }

    @PutMapping("/requests/{id}/accept")
    @PreAuthorize("hasRole('DONOR')")
    public ResponseEntity<DonationRequestResponseDTO> acceptRequest(
            @PathVariable Long id,
            @Valid @RequestBody(required = false) DonationActionRequestDTO actionDto,
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        return ResponseEntity.ok(donationRequestService.acceptRequest(id, actionDto, currentUser));
    }

    @PutMapping("/requests/{id}/reject")
    @PreAuthorize("hasRole('DONOR')")
    public ResponseEntity<DonationRequestResponseDTO> rejectRequest(
            @PathVariable Long id,
            @Valid @RequestBody(required = false) DonationActionRequestDTO actionDto,
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        return ResponseEntity.ok(donationRequestService.rejectRequest(id, actionDto, currentUser));
    }

    @PutMapping("/requests/{id}/pickup")
    @PreAuthorize("hasRole('DONOR')")
    public ResponseEntity<DonationRequestResponseDTO> markPickedUp(
            @PathVariable Long id,
            @Valid @RequestBody(required = false) DonationActionRequestDTO actionDto,
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        return ResponseEntity.ok(donationRequestService.markPickedUp(id, actionDto, currentUser));
    }

    @PutMapping("/requests/{id}/delivery-confirmation")
    @PreAuthorize("hasRole('NGO')")
    public ResponseEntity<DonationRequestResponseDTO> confirmDelivery(
            @PathVariable Long id,
            @Valid @RequestBody(required = false) DonationActionRequestDTO actionDto,
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        return ResponseEntity.ok(donationRequestService.confirmDelivery(id, actionDto, currentUser));
    }
}
