package com.gyansetu.entity;

/**
 * Allowed notification categories in {@code notifications.notification_type}.
 * Matches SQL CHECK constraint in gyansetu_schema.sql.
 */
public enum NotificationType {
    NGO_VERIFIED,
    NGO_REJECTED,
    REQUEST_RECEIVED,
    REQUEST_ACCEPTED,
    REQUEST_REJECTED,
    REQUEST_CANCELLED,
    BOOK_PICKED_UP,
    BOOK_DELIVERED,
    BOOK_CANCELLED,
    SYSTEM
}
