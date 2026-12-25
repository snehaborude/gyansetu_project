package com.gyansetu.entity;

/**
 * Allowed organization categories in the {@code ngo_profiles.organization_type} column.
 * Matches SQL CHECK constraint: ('NGO', 'SCHOOL', 'LIBRARY', 'TRUST').
 */
public enum OrganizationType {
    NGO,
    SCHOOL,
    LIBRARY,
    TRUST
}
