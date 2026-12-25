package com.gyansetu.controller;

import com.gyansetu.config.SecurityConfig;
import com.gyansetu.dto.DonationActionRequestDTO;
import com.gyansetu.dto.DonationRequestCreateDTO;
import com.gyansetu.dto.DonationRequestResponseDTO;
import com.gyansetu.dto.DonationStatusHistoryResponseDTO;
import com.gyansetu.entity.BookStatus;
import com.gyansetu.entity.DonationRequestStatus;
import com.gyansetu.entity.HistoryEntityType;
import com.gyansetu.entity.Role;
import com.gyansetu.entity.User;
import com.gyansetu.exception.GlobalExceptionHandler;
import com.gyansetu.exception.InvalidOperationException;
import com.gyansetu.security.CustomUserDetails;
import com.gyansetu.security.JwtAuthenticationFilter;
import com.gyansetu.security.JwtService;
import com.gyansetu.service.DonationRequestService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(DonationRequestController.class)
@Import({
        SecurityConfig.class,
        JwtAuthenticationFilter.class,
        JwtService.class,
        GlobalExceptionHandler.class
})
@TestPropertySource(properties = {
        "app.jwt.secret=dGVzdC1vbmx5LWd5YW5zZXR1LWp3dC1zZWNyZXQta2V5LTI1Ni1iaXRzLTIwMjY=",
        "app.jwt.expiration-ms=3600000"
})
class DonationRequestControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private DonationRequestService donationRequestService;

    @MockitoBean
    private UserDetailsService userDetailsService;

    private String ngoToken;
    private String donorToken;

    @BeforeEach
    void setUp() {
        CustomUserDetails ngoDetails = buildDetails(10L, "Vidya Setu", "ngo@vidyasetu.org", Role.NGO);
        CustomUserDetails donorDetails = buildDetails(1L, "Aarav Donor", "donor@example.com", Role.DONOR);

        when(userDetailsService.loadUserByUsername("ngo@vidyasetu.org")).thenReturn(ngoDetails);
        when(userDetailsService.loadUserByUsername("donor@example.com")).thenReturn(donorDetails);

        ngoToken = jwtService.generateToken(ngoDetails);
        donorToken = jwtService.generateToken(donorDetails);
    }

    @Test
    void createRequest_returns201ForNgoAnd403ForDonor() throws Exception {
        DonationRequestResponseDTO created = DonationRequestResponseDTO.builder()
                .id(500L)
                .bookId(50L)
                .bookTitle("Clean Code")
                .bookStatus(BookStatus.REQUESTED)
                .ngoProfileId(100L)
                .ngoOrganizationName("Vidya Setu")
                .status(DonationRequestStatus.PENDING)
                .build();

        when(donationRequestService.createRequest(any(DonationRequestCreateDTO.class), any(CustomUserDetails.class)))
                .thenReturn(created);

        String body = "{\"bookId\": 50, \"requestMessage\": \"Needed for library\"}";

        mockMvc.perform(post("/api/v1/requests")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ngoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(500))
                .andExpect(jsonPath("$.status").value("PENDING"));

        mockMvc.perform(post("/api/v1/requests")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + donorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void donorEndpoints_workForDonorAndBlockNgo() throws Exception {
        DonationRequestResponseDTO accepted = DonationRequestResponseDTO.builder()
                .id(500L).bookId(50L).bookStatus(BookStatus.ACCEPTED)
                .status(DonationRequestStatus.ACCEPTED).build();

        when(donationRequestService.getDonorRequests(any())).thenReturn(List.of(accepted));
        when(donationRequestService.acceptRequest(eq(500L), any(), any())).thenReturn(accepted);

        mockMvc.perform(get("/api/v1/donor/requests")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + donorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(500));

        mockMvc.perform(put("/api/v1/requests/500/accept")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + donorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACCEPTED"));

        mockMvc.perform(put("/api/v1/requests/500/accept")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ngoToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void pickupDeliveryAndHistory_enforceRolesAndTransitions() throws Exception {
        DonationRequestResponseDTO pickedUp = DonationRequestResponseDTO.builder()
                .id(500L).status(DonationRequestStatus.PICKED_UP).bookStatus(BookStatus.PICKED_UP).build();
        DonationRequestResponseDTO delivered = DonationRequestResponseDTO.builder()
                .id(500L).status(DonationRequestStatus.DELIVERED).bookStatus(BookStatus.DELIVERED).build();
        DonationStatusHistoryResponseDTO historyItem = DonationStatusHistoryResponseDTO.builder()
                .id(1L).bookId(50L).requestId(500L).entityType(HistoryEntityType.REQUEST)
                .previousStatus("PICKED_UP").newStatus("DELIVERED").changedAt(Instant.now()).build();

        when(donationRequestService.markPickedUp(eq(500L), any(), any())).thenReturn(pickedUp);
        when(donationRequestService.confirmDelivery(eq(500L), any(), any())).thenReturn(delivered);
        when(donationRequestService.getRequestHistory(eq(500L), any())).thenReturn(List.of(historyItem));

        mockMvc.perform(put("/api/v1/requests/500/pickup")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + donorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PICKED_UP"));

        mockMvc.perform(put("/api/v1/requests/500/delivery-confirmation")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ngoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"note\": \"Delivered cleanly\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("DELIVERED"));

        mockMvc.perform(get("/api/v1/requests/500/history")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ngoToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].newStatus").value("DELIVERED"));

        // Invalid transition mapped to 400
        when(donationRequestService.confirmDelivery(eq(501L), any(DonationActionRequestDTO.class), any()))
                .thenThrow(new InvalidOperationException("Delivery can only be confirmed after pickup."));
        mockMvc.perform(put("/api/v1/requests/501/delivery-confirmation")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ngoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"note\": \"Too early\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));

        // Unverified NGO blocked with 403
        when(donationRequestService.createRequest(any(), any()))
                .thenThrow(new AccessDeniedException("Only VERIFIED NGOs can request books."));
        mockMvc.perform(post("/api/v1/requests")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ngoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"bookId\": 50}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    private CustomUserDetails buildDetails(Long id, String name, String email, Role role) {
        return new CustomUserDetails(User.builder()
                .id(id).fullName(name).email(email).passwordHash("h").role(role).active(true).build());
    }
}
