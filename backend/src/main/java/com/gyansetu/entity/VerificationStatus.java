package com.gyansetu.entity;

/**
 * Verification lifecycle states for {@code ngo_profiles.verification_status}.
 * Matches SQL CHECK constraint: ('PENDING', 'VERIFIED', 'REJECTED').
 *
 * Business rules:
 * - New profiles always start as PENDING.
 * - Only ADMIN can transition to VERIFIED or REJECTED.
 * - Only VERIFIED NGOs may request books in future modules.
 */
public enum VerificationStatus {
    PENDING,
    VERIFIED,
    REJECTED
}
