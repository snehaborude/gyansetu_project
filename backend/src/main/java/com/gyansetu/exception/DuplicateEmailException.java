package com.gyansetu.exception;

/**
 * Thrown when a user tries to register with an email address
 * that already exists in the {@code users} table.
 * Mapped to HTTP 409 Conflict by GlobalExceptionHandler.
 */
public class DuplicateEmailException extends RuntimeException {

    public DuplicateEmailException(String message) {
        super(message);
    }
}
