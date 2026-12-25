package com.gyansetu.exception;

/**
 * Thrown when a requested entity (such as an NGO profile) does not exist.
 * Mapped to HTTP 404 Not Found by GlobalExceptionHandler.
 */
public class ResourceNotFoundException extends RuntimeException {

    public ResourceNotFoundException(String message) {
        super(message);
    }
}
