package com.gyansetu.controller;

import com.gyansetu.config.SecurityConfig;
import com.gyansetu.dto.LoginRequestDTO;
import com.gyansetu.dto.LoginResponseDTO;
import com.gyansetu.dto.UserResponse;
import com.gyansetu.entity.Role;
import com.gyansetu.entity.User;
import com.gyansetu.exception.GlobalExceptionHandler;
import com.gyansetu.security.CustomUserDetails;
import com.gyansetu.security.JwtAuthenticationFilter;
import com.gyansetu.security.JwtService;
import com.gyansetu.service.AuthService;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import javax.crypto.SecretKey;
import java.time.Instant;
import java.util.Date;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AuthController.class)
@Import({
        SecurityConfig.class,
        JwtAuthenticationFilter.class,
        JwtService.class,
        GlobalExceptionHandler.class
})
@TestPropertySource(properties = {
        "app.jwt.secret=dGVzdC1vbmx5LWd5YW5zZXR1LWp3dC1zZWNyZXQta2V5LTI1Ni1iaXRzLTIwMjY=",
        "app.jwt.expiration-ms=3600000",
        "app.cors.allowed-origins=http://localhost:5173"
})
class AuthControllerTest {

    private static final String TEST_SECRET =
            "dGVzdC1vbmx5LWd5YW5zZXR1LWp3dC1zZWNyZXQta2V5LTI1Ni1iaXRzLTIwMjY=";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private AuthService authService;

    @MockitoBean
    private UserDetailsService userDetailsService;

    private User donorUser;
    private CustomUserDetails donorDetails;
    private UserResponse donorResponse;

    @BeforeEach
    void setUp() {
        donorUser = User.builder()
                .id(10L)
                .fullName("Aarav Kulkarni")
                .email("donor@example.com")
                .passwordHash("$2a$10$encodedHashNeverExposed")
                .role(Role.DONOR)
                .active(true)
                .city("Pune")
                .state("Maharashtra")
                .createdAt(Instant.parse("2026-12-21T15:30:00Z"))
                .updatedAt(Instant.parse("2026-12-21T15:30:00Z"))
                .build();
        donorDetails = new CustomUserDetails(donorUser);
        donorResponse = UserResponse.fromEntity(donorUser);
    }

    @Test
    void login_returns200WithJwtAndSafeUserDetails() throws Exception {
        String validToken = jwtService.generateToken(donorDetails);
        LoginResponseDTO mockLoginResponse = LoginResponseDTO.builder()
                .token(validToken)
                .tokenType("Bearer")
                .expiresIn(3600L)
                .user(donorResponse)
                .build();

        when(authService.login(any(LoginRequestDTO.class))).thenReturn(mockLoginResponse);

        String requestJson = """
                {
                  "email": "donor@example.com",
                  "password": "Donor@123"
                }
                """;

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestJson))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").value(validToken))
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.expiresIn").value(3600))
                .andExpect(jsonPath("$.user.id").value(10))
                .andExpect(jsonPath("$.user.fullName").value("Aarav Kulkarni"))
                .andExpect(jsonPath("$.user.email").value("donor@example.com"))
                .andExpect(jsonPath("$.user.role").value("DONOR"))
                .andExpect(jsonPath("$.user.password").doesNotExist())
                .andExpect(jsonPath("$.user.passwordHash").doesNotExist());
    }

    @Test
    void login_returns401ForInvalidPasswordOrUnknownEmail() throws Exception {
        when(authService.login(any(LoginRequestDTO.class)))
                .thenThrow(new BadCredentialsException("Invalid email or password."));

        String requestJson = """
                {
                  "email": "donor@example.com",
                  "password": "WrongPassword"
                }
                """;

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestJson))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.error").value("Unauthorized"))
                .andExpect(jsonPath("$.message").value("Invalid email or password."))
                .andExpect(jsonPath("$.path").value("/api/v1/auth/login"));
    }

    @Test
    void login_returns400ForMissingEmailOrPassword() throws Exception {
        String requestJson = """
                {
                  "email": "not-an-email",
                  "password": ""
                }
                """;

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestJson))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.fieldErrors.email").exists())
                .andExpect(jsonPath("$.fieldErrors.password").exists());
    }

    @Test
    void me_returns200WithAuthenticatedUserWhenJwtIsValid() throws Exception {
        String validToken = jwtService.generateToken(donorDetails);
        when(userDetailsService.loadUserByUsername("donor@example.com")).thenReturn(donorDetails);
        when(authService.getCurrentUser(any(CustomUserDetails.class))).thenReturn(donorResponse);

        mockMvc.perform(get("/api/v1/auth/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + validToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(10))
                .andExpect(jsonPath("$.fullName").value("Aarav Kulkarni"))
                .andExpect(jsonPath("$.email").value("donor@example.com"))
                .andExpect(jsonPath("$.role").value("DONOR"))
                .andExpect(jsonPath("$.password").doesNotExist())
                .andExpect(jsonPath("$.passwordHash").doesNotExist());
    }

    @Test
    void me_returns401WithoutToken() throws Exception {
        mockMvc.perform(get("/api/v1/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.error").value("Unauthorized"))
                .andExpect(jsonPath("$.message").value("Authentication is required to access this resource."));
    }

    @Test
    void me_returns401WithInvalidToken() throws Exception {
        mockMvc.perform(get("/api/v1/auth/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer invalid.jwt.token"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.message").value("Invalid or expired authentication token."));
    }

    @Test
    void me_returns401WithExpiredToken() throws Exception {
        SecretKey key = Keys.hmacShaKeyFor(Decoders.BASE64.decode(TEST_SECRET));
        Instant past = Instant.now().minusSeconds(300);
        String expiredToken = Jwts.builder()
                .setSubject("donor@example.com")
                .setIssuedAt(Date.from(past.minusSeconds(60)))
                .setExpiration(Date.from(past))
                .signWith(key, SignatureAlgorithm.HS256)
                .compact();

        mockMvc.perform(get("/api/v1/auth/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + expiredToken))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.message").value("Invalid or expired authentication token."));
    }

    @Test
    void corsPreflight_allowsReactDevelopmentOrigin() throws Exception {
        mockMvc.perform(options("/api/v1/auth/login")
                        .header(HttpHeaders.ORIGIN, "http://localhost:5173")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS, "Authorization,Content-Type"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, "http://localhost:5173"));
    }
}
