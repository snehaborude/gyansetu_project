package com.gyansetu.exception;

/**
 * Thrown when creating or updating a resource conflicts with an existing unique record
 * (such as a duplicate NGO profile for a user or duplicate NGO registration number).
 * Mapped to HTTP 409 Conflict by GlobalExceptionHandler.
 */
public class DuplicateResourceException extends RuntimeException {

    public DuplicateResourceException(String message) {
        super(message);
    }
}
