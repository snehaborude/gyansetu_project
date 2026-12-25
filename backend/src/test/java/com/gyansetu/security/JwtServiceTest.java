package com.gyansetu.security;

import com.gyansetu.entity.Role;
import com.gyansetu.entity.User;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import io.jsonwebtoken.security.SignatureException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import javax.crypto.SecretKey;
import java.time.Instant;
import java.util.Date;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class JwtServiceTest {

    // Base64-encoded 384-bit test-only key (never used in production).
    private static final String TEST_SECRET =
            "dGVzdC1vbmx5LWd5YW5zZXR1LWp3dC1zZWNyZXQta2V5LTI1Ni1iaXRzLTIwMjY=";
    private static final long EXPIRATION_MS = 3_600_000L; // 1 hour

    private JwtService jwtService;
    private CustomUserDetails donorUserDetails;

    @BeforeEach
    void setUp() {
        jwtService = new JwtService(TEST_SECRET, EXPIRATION_MS);
        User donor = User.builder()
                .id(1L)
                .fullName("Aarav Kulkarni")
                .email("donor@example.com")
                .passwordHash("$2a$10$dummyhash")
                .role(Role.DONOR)
                .active(true)
                .build();
        donorUserDetails = new CustomUserDetails(donor);
    }

    @Test
    void generateToken_includesSubjectAndRoleAndValidatesSuccessfully() {
        String token = jwtService.generateToken(donorUserDetails);

        assertNotNull(token);
        assertEquals("donor@example.com", jwtService.extractUsername(token));
        assertEquals("DONOR", jwtService.extractRole(token));
        assertEquals(3600L, jwtService.getExpirationSeconds());
        assertTrue(jwtService.isTokenValid(token, donorUserDetails));
    }

    @Test
    void isTokenValid_returnsFalseForDifferentUser() {
        String token = jwtService.generateToken(donorUserDetails);

        User otherUser = User.builder()
                .id(2L)
                .fullName("Other User")
                .email("other@example.com")
                .passwordHash("$2a$10$dummyhash")
                .role(Role.NGO)
                .active(true)
                .build();

        assertFalse(jwtService.isTokenValid(token, new CustomUserDetails(otherUser)));
    }

    @Test
    void extractUsername_throwsSignatureExceptionWhenTampered() {
        String token = jwtService.generateToken(donorUserDetails);
        String tamperedToken = token.substring(0, token.length() - 2) + "xx";

        assertThrows(SignatureException.class, () -> jwtService.extractUsername(tamperedToken));
        assertFalse(jwtService.isTokenValid(tamperedToken, donorUserDetails));
    }

    @Test
    void extractUsername_throwsExpiredJwtExceptionWhenExpired() {
        SecretKey key = Keys.hmacShaKeyFor(Decoders.BASE64.decode(TEST_SECRET));
        Instant past = Instant.now().minusSeconds(120);
        String expiredToken = Jwts.builder()
                .setSubject("donor@example.com")
                .setIssuedAt(Date.from(past.minusSeconds(60)))
                .setExpiration(Date.from(past))
                .signWith(key, SignatureAlgorithm.HS256)
                .compact();

        assertThrows(ExpiredJwtException.class, () -> jwtService.extractUsername(expiredToken));
        assertFalse(jwtService.isTokenValid(expiredToken, donorUserDetails));
    }

    @Test
    void constructor_rejectsBlankOrWeakSecret() {
        assertThrows(IllegalStateException.class, () -> new JwtService("", EXPIRATION_MS));
        assertThrows(IllegalStateException.class, () -> new JwtService("too-short-secret", EXPIRATION_MS));
    }
}
