package com.gyansetu.controller;

import com.gyansetu.config.SecurityConfig;
import com.gyansetu.dto.UserRegistrationRequest;
import com.gyansetu.dto.UserResponse;
import com.gyansetu.entity.Role;
import com.gyansetu.exception.DuplicateEmailException;
import com.gyansetu.exception.GlobalExceptionHandler;
import com.gyansetu.security.JwtAuthenticationFilter;
import com.gyansetu.security.JwtService;
import com.gyansetu.service.UserService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(UserController.class)
@Import({SecurityConfig.class, JwtAuthenticationFilter.class, GlobalExceptionHandler.class})
class UserControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private UserService userService;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private UserDetailsService userDetailsService;

    @Test
    void register_permitsPublicRequestAndReturns201WithoutPassword() throws Exception {
        UserResponse mockResponse = UserResponse.builder()
                .id(10L)
                .fullName("Aarav Kulkarni")
                .email("aarav@example.com")
                .phone("9876543210")
                .role(Role.DONOR)
                .active(true)
                .city("Pune")
                .state("Maharashtra")
                .address("FC Road")
                .createdAt(Instant.parse("2026-12-21T15:30:00Z"))
                .updatedAt(Instant.parse("2026-12-21T15:30:00Z"))
                .build();

        when(userService.registerUser(any(UserRegistrationRequest.class))).thenReturn(mockResponse);

        String requestJson = """
                {
                  "fullName": "Aarav Kulkarni",
                  "email": "aarav@example.com",
                  "password": "StrongPass@1",
                  "phone": "9876543210",
                  "role": "DONOR",
                  "city": "Pune",
                  "state": "Maharashtra",
                  "address": "FC Road"
                }
                """;

        mockMvc.perform(post("/api/v1/users/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestJson))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(10))
                .andExpect(jsonPath("$.email").value("aarav@example.com"))
                .andExpect(jsonPath("$.role").value("DONOR"))
                .andExpect(jsonPath("$.active").value(true))
                .andExpect(jsonPath("$.password").doesNotExist())
                .andExpect(jsonPath("$.passwordHash").doesNotExist());
    }

    @Test
    void register_returns400ForAdminRole() throws Exception {
        String requestJson = """
                {
                  "fullName": "Fake Admin",
                  "email": "admin@example.com",
                  "password": "StrongPass@1",
                  "role": "ADMIN"
                }
                """;

        mockMvc.perform(post("/api/v1/users/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestJson))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.fieldErrors.role").value("Public registration allows only DONOR or NGO role"));
    }

    @Test
    void register_returns400ForValidationErrors() throws Exception {
        String requestJson = """
                {
                  "fullName": "",
                  "email": "not-an-email",
                  "password": "weak",
                  "role": "DONOR"
                }
                """;

        mockMvc.perform(post("/api/v1/users/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestJson))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.fieldErrors.fullName").exists())
                .andExpect(jsonPath("$.fieldErrors.email").exists())
                .andExpect(jsonPath("$.fieldErrors.password").exists());
    }

    @Test
    void register_returns400ForInvalidEnumRole() throws Exception {
        String requestJson = """
                {
                  "fullName": "Bad Role",
                  "email": "badrole@example.com",
                  "password": "StrongPass@1",
                  "role": "SUPERADMIN"
                }
                """;

        mockMvc.perform(post("/api/v1/users/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestJson))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value("Invalid value for role. Allowed values for public registration are DONOR or NGO."));
    }

    @Test
    void register_returns409ForDuplicateEmail() throws Exception {
        when(userService.registerUser(any(UserRegistrationRequest.class)))
                .thenThrow(new DuplicateEmailException("An account with this email address already exists."));

        String requestJson = """
                {
                  "fullName": "Aarav Kulkarni",
                  "email": "aarav@example.com",
                  "password": "StrongPass@1",
                  "role": "DONOR"
                }
                """;

        mockMvc.perform(post("/api/v1/users/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestJson))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.message").value("An account with this email address already exists."));
    }

    @Test
    void otherEndpoints_requireAuthenticationAndReturn401Json() throws Exception {
        mockMvc.perform(get("/api/v1/users/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.error").value("Unauthorized"))
                .andExpect(jsonPath("$.message").value("Authentication is required to access this resource."));
    }
}
