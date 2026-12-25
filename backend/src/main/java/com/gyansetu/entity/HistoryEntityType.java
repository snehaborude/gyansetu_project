package com.gyansetu.entity;

/**
 * Discriminator for {@code donation_status_history.entity_type}.
 * Matches SQL CHECK constraint: ('BOOK', 'REQUEST').
 */
public enum HistoryEntityType {
    BOOK,
    REQUEST
}
