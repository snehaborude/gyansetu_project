package com.gyansetu.controller;

import com.gyansetu.config.SecurityConfig;
import com.gyansetu.entity.Role;
import com.gyansetu.entity.User;
import com.gyansetu.exception.GlobalExceptionHandler;
import com.gyansetu.security.CustomUserDetails;
import com.gyansetu.security.JwtAuthenticationFilter;
import com.gyansetu.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(RoleTestController.class)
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
class RoleTestControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private UserDetailsService userDetailsService;

    private String donorToken;
    private String ngoToken;
    private String adminToken;

    @BeforeEach
    void setUp() {
        CustomUserDetails donorDetails = buildDetails(1L, "Donor User", "donor@example.com", Role.DONOR);
        CustomUserDetails ngoDetails = buildDetails(2L, "NGO User", "ngo@example.com", Role.NGO);
        CustomUserDetails adminDetails = buildDetails(3L, "Admin User", "admin@example.com", Role.ADMIN);

        when(userDetailsService.loadUserByUsername("donor@example.com")).thenReturn(donorDetails);
        when(userDetailsService.loadUserByUsername("ngo@example.com")).thenReturn(ngoDetails);
        when(userDetailsService.loadUserByUsername("admin@example.com")).thenReturn(adminDetails);

        donorToken = jwtService.generateToken(donorDetails);
        ngoToken = jwtService.generateToken(ngoDetails);
        adminToken = jwtService.generateToken(adminDetails);
    }

    @Test
    void commonEndpoint_allowsDonorNgoAndAdmin() throws Exception {
        mockMvc.perform(get("/api/v1/test/common")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + donorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("DONOR"))
                .andExpect(jsonPath("$.authorities[0]").value("ROLE_DONOR"));

        mockMvc.perform(get("/api/v1/test/common")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ngoToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("NGO"))
                .andExpect(jsonPath("$.authorities[0]").value("ROLE_NGO"));

        mockMvc.perform(get("/api/v1/test/common")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("ADMIN"))
                .andExpect(jsonPath("$.authorities[0]").value("ROLE_ADMIN"));
    }

    @Test
    void donorEndpoint_allowsDonorAndReturns403ForNgoAndAdmin() throws Exception {
        mockMvc.perform(get("/api/v1/test/donor")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + donorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("DONOR"))
                .andExpect(jsonPath("$.authorities[0]").value("ROLE_DONOR"));

        mockMvc.perform(get("/api/v1/test/donor")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ngoToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403))
                .andExpect(jsonPath("$.error").value("Forbidden"))
                .andExpect(jsonPath("$.message").value("You do not have permission to access this resource."));

        mockMvc.perform(get("/api/v1/test/donor")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void ngoEndpoint_allowsNgoAndReturns403ForDonorAndAdmin() throws Exception {
        mockMvc.perform(get("/api/v1/test/ngo")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ngoToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("NGO"))
                .andExpect(jsonPath("$.authorities[0]").value("ROLE_NGO"));

        mockMvc.perform(get("/api/v1/test/ngo")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + donorToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403))
                .andExpect(jsonPath("$.error").value("Forbidden"))
                .andExpect(jsonPath("$.message").value("You do not have permission to access this resource."));

        mockMvc.perform(get("/api/v1/test/ngo")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void adminEndpoint_allowsAdminAndReturns403ForDonorAndNgo() throws Exception {
        mockMvc.perform(get("/api/v1/test/admin")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("ADMIN"))
                .andExpect(jsonPath("$.authorities[0]").value("ROLE_ADMIN"));

        mockMvc.perform(get("/api/v1/test/admin")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + donorToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403))
                .andExpect(jsonPath("$.error").value("Forbidden"))
                .andExpect(jsonPath("$.message").value("You do not have permission to access this resource."));

        mockMvc.perform(get("/api/v1/test/admin")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ngoToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void testEndpoints_return401WhenUnauthenticatedOrInvalidToken() throws Exception {
        mockMvc.perform(get("/api/v1/test/common"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));

        mockMvc.perform(get("/api/v1/test/donor"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));

        mockMvc.perform(get("/api/v1/test/ngo"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));

        mockMvc.perform(get("/api/v1/test/admin"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));

        mockMvc.perform(get("/api/v1/test/donor")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer invalid.token.value"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.message").value("Invalid or expired authentication token."));
    }

    private CustomUserDetails buildDetails(Long id, String name, String email, Role role) {
        User user = User.builder()
                .id(id)
                .fullName(name)
                .email(email)
                .passwordHash("$2a$10$encodedHash")
                .role(role)
                .active(true)
                .build();
        return new CustomUserDetails(user);
    }
}
