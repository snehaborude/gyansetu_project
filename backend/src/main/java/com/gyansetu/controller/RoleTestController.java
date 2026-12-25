package com.gyansetu.controller;

import com.gyansetu.security.CustomUserDetails;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/test")
public class RoleTestController {

    @GetMapping("/common")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Object>> commonEndpoint(
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        return ResponseEntity.ok(buildSafeResponse(
                "Common authenticated endpoint accessed successfully.",
                currentUser
        ));
    }

    @GetMapping("/donor")
    @PreAuthorize("hasRole('DONOR')")
    public ResponseEntity<Map<String, Object>> donorEndpoint(
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        return ResponseEntity.ok(buildSafeResponse(
                "DONOR endpoint accessed successfully.",
                currentUser
        ));
    }

    @GetMapping("/ngo")
    @PreAuthorize("hasRole('NGO')")
    public ResponseEntity<Map<String, Object>> ngoEndpoint(
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        return ResponseEntity.ok(buildSafeResponse(
                "NGO endpoint accessed successfully.",
                currentUser
        ));
    }

    @GetMapping("/admin")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> adminEndpoint(
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        return ResponseEntity.ok(buildSafeResponse(
                "ADMIN endpoint accessed successfully.",
                currentUser
        ));
    }

    private Map<String, Object> buildSafeResponse(String message, CustomUserDetails currentUser) {
        List<String> authorities = currentUser.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .toList();

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("message", message);
        body.put("userId", currentUser.getId());
        body.put("email", currentUser.getUsername());
        body.put("role", currentUser.getRole().name());
        body.put("authorities", authorities);
        return body;
    }
}
