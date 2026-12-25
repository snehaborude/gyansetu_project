package com.gyansetu.exception;

/**
 * Thrown when a registration request violates a business rule
 * (for example, attempting public ADMIN registration or exceeding BCrypt's 72-byte password limit).
 * Mapped to HTTP 400 Bad Request by GlobalExceptionHandler.
 */
public class InvalidRegistrationException extends RuntimeException {

    public InvalidRegistrationException(String message) {
        super(message);
    }
}
