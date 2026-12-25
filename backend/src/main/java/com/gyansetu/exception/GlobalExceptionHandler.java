package com.gyansetu.exception;

import com.fasterxml.jackson.databind.exc.InvalidFormatException;
import com.gyansetu.dto.ApiErrorResponse;
import com.gyansetu.entity.BookCondition;
import com.gyansetu.entity.OrganizationType;
import com.gyansetu.entity.Role;
import com.gyansetu.entity.VerificationStatus;
import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.validation.FieldError;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Centralized exception handler for all REST controllers.
 * Converts Java exceptions into clean, consistent JSON error responses
 * so clients never receive raw stack traces or sensitive database internals.
 */
@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    // Handles @Valid DTO validation failures (e.g., blank name, weak password, ADMIN role blocked by @AssertTrue).
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiErrorResponse> handleValidationErrors(
            MethodArgumentNotValidException ex,
            HttpServletRequest request
    ) {
        Map<String, String> fieldErrors = new LinkedHashMap<>();
        for (FieldError fieldError : ex.getBindingResult().getFieldErrors()) {
            // Map @AssertTrue method name "allowedPublicRole" to the JSON property "role" for clarity.
            String fieldName = "allowedPublicRole".equals(fieldError.getField())
                    ? "role"
                    : fieldError.getField();
            // Keep the first error per field to produce a predictable JSON map.
            fieldErrors.putIfAbsent(fieldName, fieldError.getDefaultMessage());
        }

        return buildErrorResponse(
                HttpStatus.BAD_REQUEST,
                "Validation failed. Please check the submitted fields.",
                request.getRequestURI(),
                fieldErrors
        );
    }

    // Handles duplicate email registration attempts detected in UserService.
    @ExceptionHandler(DuplicateEmailException.class)
    public ResponseEntity<ApiErrorResponse> handleDuplicateEmail(
            DuplicateEmailException ex,
            HttpServletRequest request
    ) {
        return buildErrorResponse(
                HttpStatus.CONFLICT,
                ex.getMessage(),
                request.getRequestURI(),
                null
        );
    }

    // Handles missing entities (such as NGO profile not found).
    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ApiErrorResponse> handleResourceNotFound(
            ResourceNotFoundException ex,
            HttpServletRequest request
    ) {
        return buildErrorResponse(
                HttpStatus.NOT_FOUND,
                ex.getMessage(),
                request.getRequestURI(),
                null
        );
    }

    // Handles duplicate resource creation attempts (e.g., duplicate NGO profile or registration number).
    @ExceptionHandler(DuplicateResourceException.class)
    public ResponseEntity<ApiErrorResponse> handleDuplicateResource(
            DuplicateResourceException ex,
            HttpServletRequest request
    ) {
        return buildErrorResponse(
                HttpStatus.CONFLICT,
                ex.getMessage(),
                request.getRequestURI(),
                null
        );
    }

    // Handles invalid state transitions and business operation errors.
    @ExceptionHandler(InvalidOperationException.class)
    public ResponseEntity<ApiErrorResponse> handleInvalidOperation(
            InvalidOperationException ex,
            HttpServletRequest request
    ) {
        return buildErrorResponse(
                HttpStatus.BAD_REQUEST,
                ex.getMessage(),
                request.getRequestURI(),
                null
        );
    }

    // Handles optimistic locking conflicts when two concurrent transactions update the same Book.
    @ExceptionHandler(OptimisticLockingFailureException.class)
    public ResponseEntity<ApiErrorResponse> handleOptimisticLockingFailure(
            OptimisticLockingFailureException ex,
            HttpServletRequest request
    ) {
        return buildErrorResponse(
                HttpStatus.CONFLICT,
                "This record was updated concurrently by another request. Please refresh and try again.",
                request.getRequestURI(),
                null
        );
    }

    // Handles invalid registration business rules detected in UserService (e.g., ADMIN role).
    @ExceptionHandler(InvalidRegistrationException.class)
    public ResponseEntity<ApiErrorResponse> handleInvalidRegistration(
            InvalidRegistrationException ex,
            HttpServletRequest request
    ) {
        return buildErrorResponse(
                HttpStatus.BAD_REQUEST,
                ex.getMessage(),
                request.getRequestURI(),
                null
        );
    }

    // Handles malformed JSON or invalid enum values (e.g., "role": "SUPERADMIN").
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiErrorResponse> handleUnreadableMessage(
            HttpMessageNotReadableException ex,
            HttpServletRequest request
    ) {
        String message = "Malformed JSON request body.";
        if (ex.getCause() instanceof InvalidFormatException invalidFormat) {
            if (invalidFormat.getTargetType() == Role.class) {
                message = "Invalid value for role. Allowed values for public registration are DONOR or NGO.";
            } else if (invalidFormat.getTargetType() == OrganizationType.class) {
                message = "Invalid organizationType. Allowed values are NGO, SCHOOL, LIBRARY, or TRUST.";
            } else if (invalidFormat.getTargetType() == VerificationStatus.class) {
                message = "Invalid verificationStatus. Allowed values are PENDING, VERIFIED, or REJECTED.";
            } else if (invalidFormat.getTargetType() == BookCondition.class) {
                message = "Invalid bookCondition. Allowed values are NEW, LIKE_NEW, GOOD, or FAIR.";
            }
        }

        return buildErrorResponse(
                HttpStatus.BAD_REQUEST,
                message,
                request.getRequestURI(),
                null
        );
    }

    // Guards against race conditions when two requests insert duplicate unique values simultaneously.
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiErrorResponse> handleDataIntegrityViolation(
            DataIntegrityViolationException ex,
            HttpServletRequest request
    ) {
        Throwable rootCause = ex.getMostSpecificCause();
        String details = rootCause != null && rootCause.getMessage() != null
                ? rootCause.getMessage().toLowerCase()
                : "";

        if (details.contains("uk_ngo_profiles_user_id")) {
            return buildErrorResponse(
                    HttpStatus.CONFLICT,
                    "An NGO profile already exists for this user account.",
                    request.getRequestURI(),
                    null
            );
        }

        if (details.contains("uk_ngo_profiles_registration_number")) {
            return buildErrorResponse(
                    HttpStatus.CONFLICT,
                    "An NGO profile with this registration number already exists.",
                    request.getRequestURI(),
                    null
            );
        }

        if (details.contains("uk_users_email") || details.contains("duplicate entry")) {
            return buildErrorResponse(
                    HttpStatus.CONFLICT,
                    "An account with this email address already exists.",
                    request.getRequestURI(),
                    null
            );
        }

        log.warn("Database integrity violation on {}: {}", request.getRequestURI(), details);
        return buildErrorResponse(
                HttpStatus.BAD_REQUEST,
                "Request data violates a database constraint.",
                request.getRequestURI(),
                null
        );
    }

    // Handles calling an endpoint with the wrong HTTP verb (e.g., GET instead of POST).
    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<ApiErrorResponse> handleMethodNotSupported(
            HttpRequestMethodNotSupportedException ex,
            HttpServletRequest request
    ) {
        return buildErrorResponse(
                HttpStatus.METHOD_NOT_ALLOWED,
                ex.getMessage(),
                request.getRequestURI(),
                null
        );
    }

    // Handles requests sent without Content-Type: application/json.
    @ExceptionHandler(HttpMediaTypeNotSupportedException.class)
    public ResponseEntity<ApiErrorResponse> handleUnsupportedMediaType(
            HttpMediaTypeNotSupportedException ex,
            HttpServletRequest request
    ) {
        return buildErrorResponse(
                HttpStatus.UNSUPPORTED_MEDIA_TYPE,
                "Unsupported content type. Please send JSON with Content-Type: application/json.",
                request.getRequestURI(),
                null
        );
    }

    // Handles invalid email or password during login without revealing which one failed.
    @ExceptionHandler(BadCredentialsException.class)
    public ResponseEntity<ApiErrorResponse> handleBadCredentials(
            BadCredentialsException ex,
            HttpServletRequest request
    ) {
        return buildErrorResponse(
                HttpStatus.UNAUTHORIZED,
                "Invalid email or password.",
                request.getRequestURI(),
                null
        );
    }

    // Handles login attempts for deactivated accounts (users.active = false).
    @ExceptionHandler(DisabledException.class)
    public ResponseEntity<ApiErrorResponse> handleDisabledAccount(
            DisabledException ex,
            HttpServletRequest request
    ) {
        return buildErrorResponse(
                HttpStatus.UNAUTHORIZED,
                "Account is disabled. Please contact support.",
                request.getRequestURI(),
                null
        );
    }

    // Handles any other Spring Security authentication failure safely.
    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ApiErrorResponse> handleAuthenticationException(
            AuthenticationException ex,
            HttpServletRequest request
    ) {
        return buildErrorResponse(
                HttpStatus.UNAUTHORIZED,
                "Authentication failed.",
                request.getRequestURI(),
                null
        );
    }

    // Handles @PreAuthorize / method-level authorization failures (authenticated user lacks required role).
    // Must be declared before handleUnexpectedException(Exception.class) so 403 is not turned into 500.
    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ApiErrorResponse> handleAccessDenied(
            AccessDeniedException ex,
            HttpServletRequest request
    ) {
        return buildErrorResponse(
                HttpStatus.FORBIDDEN,
                "You do not have permission to access this resource.",
                request.getRequestURI(),
                null
        );
    }

    // Fallback handler for unexpected server errors (logs details server-side only).
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiErrorResponse> handleUnexpectedException(
            Exception ex,
            HttpServletRequest request
    ) {
        log.error("Unexpected error while handling {}", request.getRequestURI(), ex);
        return buildErrorResponse(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "An unexpected error occurred. Please try again later.",
                request.getRequestURI(),
                null
        );
    }

    private ResponseEntity<ApiErrorResponse> buildErrorResponse(
            HttpStatus status,
            String message,
            String path,
            Map<String, String> fieldErrors
    ) {
        ApiErrorResponse body = ApiErrorResponse.builder()
                .timestamp(Instant.now())
                .status(status.value())
                .error(status.getReasonPhrase())
                .message(message)
                .path(path)
                .fieldErrors(fieldErrors)
                .build();

        return ResponseEntity.status(status).body(body);
    }
}
