package com.gyansetu.entity;

/**
 * Physical condition of a donated book.
 * Matches SQL CHECK constraint on books.book_condition: ('NEW', 'LIKE_NEW', 'GOOD', 'FAIR').
 */
public enum BookCondition {
    NEW,
    LIKE_NEW,
    GOOD,
    FAIR
}
