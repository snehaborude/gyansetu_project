package com.gyansetu.exception;

/**
 * Thrown when a requested state transition or business operation is invalid
 * (for example, confirming delivery before pickup or accepting an already rejected request).
 * Mapped to HTTP 400 Bad Request by GlobalExceptionHandler.
 */
public class InvalidOperationException extends RuntimeException {

    public InvalidOperationException(String message) {
        super(message);
    }
}
