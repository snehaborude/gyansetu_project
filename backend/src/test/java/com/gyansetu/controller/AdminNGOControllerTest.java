package com.gyansetu.controller;

import com.gyansetu.config.SecurityConfig;
import com.gyansetu.dto.NGOProfileResponseDTO;
import com.gyansetu.dto.NGOVerificationRequestDTO;
import com.gyansetu.entity.OrganizationType;
import com.gyansetu.entity.Role;
import com.gyansetu.entity.User;
import com.gyansetu.entity.VerificationStatus;
import com.gyansetu.exception.GlobalExceptionHandler;
import com.gyansetu.security.CustomUserDetails;
import com.gyansetu.security.JwtAuthenticationFilter;
import com.gyansetu.security.JwtService;
import com.gyansetu.service.NGOService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AdminNGOController.class)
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
class AdminNGOControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private NGOService ngoService;

    @MockitoBean
    private UserDetailsService userDetailsService;

    private String adminToken;
    private String ngoToken;
    private String donorToken;

    @BeforeEach
    void setUp() {
        CustomUserDetails adminDetails = buildDetails(1L, "Admin", "admin@gyansetu.org", Role.ADMIN);
        CustomUserDetails ngoDetails = buildDetails(10L, "NGO", "ngo@vidyasetu.org", Role.NGO);
        CustomUserDetails donorDetails = buildDetails(20L, "Donor", "donor@example.com", Role.DONOR);

        when(userDetailsService.loadUserByUsername("admin@gyansetu.org")).thenReturn(adminDetails);
        when(userDetailsService.loadUserByUsername("ngo@vidyasetu.org")).thenReturn(ngoDetails);
        when(userDetailsService.loadUserByUsername("donor@example.com")).thenReturn(donorDetails);

        adminToken = jwtService.generateToken(adminDetails);
        ngoToken = jwtService.generateToken(ngoDetails);
        donorToken = jwtService.generateToken(donorDetails);
    }

    @Test
    void admin_canViewPendingAndAllApplications() throws Exception {
        NGOProfileResponseDTO pendingDto = NGOProfileResponseDTO.builder()
                .id(100L)
                .userId(10L)
                .organizationName("Vidya Setu Foundation")
                .organizationType(OrganizationType.NGO)
                .registrationNumber("MH/2026/NGO/101")
                .verificationStatus(VerificationStatus.PENDING)
                .build();

        when(ngoService.getPendingApplications()).thenReturn(List.of(pendingDto));
        when(ngoService.getAllApplications(null)).thenReturn(List.of(pendingDto));

        mockMvc.perform(get("/api/v1/admin/ngos/pending")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(100))
                .andExpect(jsonPath("$[0].verificationStatus").value("PENDING"));

        mockMvc.perform(get("/api/v1/admin/ngos")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].organizationName").value("Vidya Setu Foundation"));
    }

    @Test
    void admin_canVerifyAndRejectNgo() throws Exception {
        NGOProfileResponseDTO verifiedDto = NGOProfileResponseDTO.builder()
                .id(100L)
                .organizationName("Vidya Setu Foundation")
                .verificationStatus(VerificationStatus.VERIFIED)
                .verifiedByUserId(1L)
                .verifiedAt(Instant.now())
                .build();

        NGOProfileResponseDTO rejectedDto = NGOProfileResponseDTO.builder()
                .id(100L)
                .organizationName("Vidya Setu Foundation")
                .verificationStatus(VerificationStatus.REJECTED)
                .rejectionReason("Incomplete registration certificate")
                .verifiedByUserId(1L)
                .verifiedAt(Instant.now())
                .build();

        when(ngoService.verifyNgo(eq(100L), any(CustomUserDetails.class))).thenReturn(verifiedDto);
        when(ngoService.rejectNgo(eq(100L), any(NGOVerificationRequestDTO.class), any(CustomUserDetails.class)))
                .thenReturn(rejectedDto);

        mockMvc.perform(put("/api/v1/admin/ngos/100/verify")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verificationStatus").value("VERIFIED"));

        mockMvc.perform(put("/api/v1/admin/ngos/100/reject")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"rejectionReason\": \"Incomplete registration certificate\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verificationStatus").value("REJECTED"))
                .andExpect(jsonPath("$.rejectionReason").value("Incomplete registration certificate"));
    }

    @Test
    void adminEndpoints_return403ForNgoAndDonorUsers() throws Exception {
        mockMvc.perform(get("/api/v1/admin/ngos/pending")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ngoToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));

        mockMvc.perform(put("/api/v1/admin/ngos/100/verify")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ngoToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));

        mockMvc.perform(get("/api/v1/admin/ngos/pending")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + donorToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void adminEndpoints_return401WithoutToken() throws Exception {
        mockMvc.perform(get("/api/v1/admin/ngos/pending"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    private CustomUserDetails buildDetails(Long id, String name, String email, Role role) {
        return new CustomUserDetails(User.builder()
                .id(id)
                .fullName(name)
                .email(email)
                .passwordHash("$2a$10$hash")
                .role(role)
                .active(true)
                .build());
    }
}
