package com.gyansetu.controller;

import com.gyansetu.config.SecurityConfig;
import com.gyansetu.dto.NGOProfileRequestDTO;
import com.gyansetu.dto.NGOProfileResponseDTO;
import com.gyansetu.entity.OrganizationType;
import com.gyansetu.entity.Role;
import com.gyansetu.entity.User;
import com.gyansetu.entity.VerificationStatus;
import com.gyansetu.exception.DuplicateResourceException;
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
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(NGOController.class)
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
class NGOControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private NGOService ngoService;

    @MockitoBean
    private UserDetailsService userDetailsService;

    private String ngoToken;
    private String donorToken;
    private NGOProfileResponseDTO sampleResponse;

    @BeforeEach
    void setUp() {
        CustomUserDetails ngoDetails = buildDetails(10L, "Vidya Setu", "ngo@vidyasetu.org", Role.NGO);
        CustomUserDetails donorDetails = buildDetails(20L, "Aarav Donor", "donor@example.com", Role.DONOR);

        when(userDetailsService.loadUserByUsername("ngo@vidyasetu.org")).thenReturn(ngoDetails);
        when(userDetailsService.loadUserByUsername("donor@example.com")).thenReturn(donorDetails);

        ngoToken = jwtService.generateToken(ngoDetails);
        donorToken = jwtService.generateToken(donorDetails);

        sampleResponse = NGOProfileResponseDTO.builder()
                .id(100L)
                .userId(10L)
                .organizationName("Vidya Setu Foundation")
                .organizationType(OrganizationType.NGO)
                .registrationNumber("MH/2026/NGO/101")
                .contactNumber("9876543210")
                .email("ngo@vidyasetu.org")
                .address("12 JM Road")
                .city("Pune")
                .state("Maharashtra")
                .description("Supporting rural school libraries")
                .verificationStatus(VerificationStatus.PENDING)
                .build();
    }

    @Test
    void createProfile_returns201ForNgoUser() throws Exception {
        when(ngoService.createProfile(any(NGOProfileRequestDTO.class), any(CustomUserDetails.class)))
                .thenReturn(sampleResponse);

        String requestJson = """
                {
                  "organizationName": "Vidya Setu Foundation",
                  "organizationType": "NGO",
                  "registrationNumber": "MH/2026/NGO/101",
                  "contactNumber": "9876543210",
                  "address": "12 JM Road",
                  "city": "Pune",
                  "state": "Maharashtra",
                  "description": "Supporting rural school libraries"
                }
                """;

        mockMvc.perform(post("/api/v1/ngos/profile")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ngoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestJson))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(100))
                .andExpect(jsonPath("$.organizationName").value("Vidya Setu Foundation"))
                .andExpect(jsonPath("$.verificationStatus").value("PENDING"));
    }

    @Test
    void createProfile_returns409ForDuplicateProfile() throws Exception {
        when(ngoService.createProfile(any(NGOProfileRequestDTO.class), any(CustomUserDetails.class)))
                .thenThrow(new DuplicateResourceException("An NGO profile already exists for this user account."));

        String requestJson = """
                {
                  "organizationName": "Vidya Setu Foundation",
                  "organizationType": "NGO",
                  "registrationNumber": "MH/2026/NGO/101"
                }
                """;

        mockMvc.perform(post("/api/v1/ngos/profile")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ngoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestJson))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));
    }

    @Test
    void createProfile_returns403ForDonorUser() throws Exception {
        String requestJson = """
                {
                  "organizationName": "Donor Fake NGO",
                  "organizationType": "NGO",
                  "registrationNumber": "MH/2026/NGO/999"
                }
                """;

        mockMvc.perform(post("/api/v1/ngos/profile")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + donorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestJson))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void getAndUpdateMyProfile_return200ForNgoUser() throws Exception {
        when(ngoService.getMyProfile(any(CustomUserDetails.class))).thenReturn(sampleResponse);
        when(ngoService.updateMyProfile(any(NGOProfileRequestDTO.class), any(CustomUserDetails.class)))
                .thenReturn(sampleResponse);

        mockMvc.perform(get("/api/v1/ngos/profile/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ngoToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(100))
                .andExpect(jsonPath("$.verificationStatus").value("PENDING"));

        String updateJson = """
                {
                  "organizationName": "Vidya Setu Foundation",
                  "organizationType": "NGO",
                  "registrationNumber": "MH/2026/NGO/101",
                  "description": "Updated description"
                }
                """;

        mockMvc.perform(put("/api/v1/ngos/profile/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ngoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(updateJson))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(100));
    }

    @Test
    void getProfileById_returns403WhenViewingAnotherNgosProfile() throws Exception {
        when(ngoService.getProfileById(eq(200L), any(CustomUserDetails.class)))
                .thenThrow(new AccessDeniedException("You do not have permission to access another NGO's profile."));

        mockMvc.perform(get("/api/v1/ngos/profile/200")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ngoToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void ngoEndpoints_return401WithoutToken() throws Exception {
        mockMvc.perform(get("/api/v1/ngos/profile/me"))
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
