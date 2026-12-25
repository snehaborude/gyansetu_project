package com.gyansetu.entity;

/**
 * Defines the allowed user roles in GyanSetu.
 * Matches the CHECK constraint on users.role: ('DONOR', 'NGO', 'ADMIN').
 *
 * Security rule:
 * - Public registration may assign only DONOR or NGO.
 * - ADMIN accounts are seeded securely and never created via public registration.
 */
public enum Role {
    DONOR,
    NGO,
    ADMIN
}
