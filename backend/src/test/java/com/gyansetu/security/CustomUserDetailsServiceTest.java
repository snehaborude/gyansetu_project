package com.gyansetu.security;

import com.gyansetu.entity.Role;
import com.gyansetu.entity.User;
import com.gyansetu.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UsernameNotFoundException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CustomUserDetailsServiceTest {

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private CustomUserDetailsService customUserDetailsService;

    @Test
    void loadUserByUsername_normalizesEmailAndMapsRoleAuthority() {
        User ngoUser = User.builder()
                .id(5L)
                .fullName("Vidya Setu Foundation")
                .email("ngo@vidyasetu.org")
                .passwordHash("$2a$10$hash")
                .role(Role.NGO)
                .active(true)
                .build();
        when(userRepository.findByEmail("ngo@vidyasetu.org")).thenReturn(Optional.of(ngoUser));

        UserDetails details = customUserDetailsService.loadUserByUsername("  NGO@VidyaSetu.org ");

        assertEquals("ngo@vidyasetu.org", details.getUsername());
        assertEquals("$2a$10$hash", details.getPassword());
        assertTrue(details.isEnabled());
        assertTrue(details.getAuthorities().stream()
                .anyMatch(a -> "ROLE_NGO".equals(a.getAuthority())));
    }

    @Test
    void loadUserByUsername_mapsInactiveFlagToIsEnabledFalse() {
        User inactive = User.builder()
                .id(6L)
                .fullName("Inactive")
                .email("inactive@example.com")
                .passwordHash("$2a$10$hash")
                .role(Role.DONOR)
                .active(false)
                .build();
        when(userRepository.findByEmail("inactive@example.com")).thenReturn(Optional.of(inactive));

        UserDetails details = customUserDetailsService.loadUserByUsername("inactive@example.com");
        assertFalse(details.isEnabled());
    }

    @Test
    void loadUserByUsername_throwsUsernameNotFoundExceptionWhenMissing() {
        when(userRepository.findByEmail("missing@example.com")).thenReturn(Optional.empty());

        assertThrows(UsernameNotFoundException.class,
                () -> customUserDetailsService.loadUserByUsername("missing@example.com"));
    }
}
