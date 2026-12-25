package com.gyansetu.entity;

/**
 * Lifecycle status of a donated book in {@code books.status}.
 * Matches SQL CHECK constraint: ('AVAILABLE', 'REQUESTED', 'ACCEPTED', 'PICKED_UP', 'DELIVERED', 'CANCELLED').
 */
public enum BookStatus {
    AVAILABLE,
    REQUESTED,
    ACCEPTED,
    PICKED_UP,
    DELIVERED,
    CANCELLED
}
