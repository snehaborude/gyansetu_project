-- ============================================================================
-- GyanSetu - Book Donation and Management System
-- Database Schema Script (MySQL 8.0+)
-- File: docs/database/gyansetu_schema.sql
--
-- SAFETY NOTE:
--   - This script is NON-DESTRUCTIVE (no DROP DATABASE or DROP TABLE commands).
--   - It uses IF NOT EXISTS so you can run it safely without wiping data.
--   - All timestamps use UTC (DATETIME(6) + session time_zone = '+00:00').
--   - Engine is InnoDB for Foreign Keys and ACID transactions.
--   - Charset is utf8mb4 so English, Marathi (Devanagari), and symbols work.
-- ============================================================================

-- Set this SQL session to UTC time zone
SET time_zone = '+00:00';

-- Create the database if it does not already exist
CREATE DATABASE IF NOT EXISTS gyansetu_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

-- Select gyansetu_db so all tables below are created inside it
USE gyansetu_db;

-- ============================================================================
-- 1. USERS TABLE
-- Purpose: Stores login accounts and basic contact details for all users.
--          Every user has exactly ONE role: DONOR, NGO, or ADMIN.
--          (Passwords are stored as BCrypt hashes, NEVER plain text.)
-- ============================================================================
CREATE TABLE IF NOT EXISTS users (
    id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    full_name     VARCHAR(120)    NOT NULL,
    email         VARCHAR(191)    NOT NULL,
    password_hash VARCHAR(255)    NOT NULL,
    phone         VARCHAR(20)     NULL,
    role          VARCHAR(20)     NOT NULL,
    active        BOOLEAN         NOT NULL DEFAULT TRUE,
    city          VARCHAR(100)    NULL,
    state         VARCHAR(100)    NULL,
    address       VARCHAR(255)    NULL,
    created_at    DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at    DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
                                           ON UPDATE CURRENT_TIMESTAMP(6),

    CONSTRAINT pk_users PRIMARY KEY (id),
    CONSTRAINT uk_users_email UNIQUE (email),
    CONSTRAINT chk_users_role CHECK (role IN ('DONOR', 'NGO', 'ADMIN')),

    INDEX idx_users_role_active (role, active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 2. NGO_PROFILES TABLE
-- Purpose: Stores organization-specific details for users whose role is NGO
--          (NGO, school, library, or trust).
--          One-to-One with users via UNIQUE(user_id).
--          An NGO MUST have verification_status = 'VERIFIED' before it can
--          request books (enforced by backend service logic).
-- ============================================================================
CREATE TABLE IF NOT EXISTS ngo_profiles (
    id                   BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id              BIGINT UNSIGNED NOT NULL,
    organization_name    VARCHAR(200)    NOT NULL,
    organization_type    VARCHAR(20)     NOT NULL,
    registration_number  VARCHAR(100)    NOT NULL,
    description          TEXT            NULL,
    website_url          VARCHAR(255)    NULL,
    verification_doc_url VARCHAR(500)    NULL,
    verification_status  VARCHAR(20)     NOT NULL DEFAULT 'PENDING',
    rejection_reason     TEXT            NULL,
    verified_by          BIGINT UNSIGNED NULL,
    verified_at          DATETIME(6)     NULL,
    created_at           DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at           DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
                                                  ON UPDATE CURRENT_TIMESTAMP(6),

    CONSTRAINT pk_ngo_profiles PRIMARY KEY (id),
    CONSTRAINT uk_ngo_profiles_user_id UNIQUE (user_id),
    CONSTRAINT uk_ngo_profiles_registration_number UNIQUE (registration_number),
    CONSTRAINT fk_ngo_profiles_user
        FOREIGN KEY (user_id) REFERENCES users (id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_ngo_profiles_verified_by
        FOREIGN KEY (verified_by) REFERENCES users (id)
        ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT chk_ngo_org_type
        CHECK (organization_type IN ('NGO', 'SCHOOL', 'LIBRARY', 'TRUST')),
    CONSTRAINT chk_ngo_verification_status
        CHECK (verification_status IN ('PENDING', 'VERIFIED', 'REJECTED')),

    INDEX idx_ngo_profiles_verification_status (verification_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 3. CATEGORIES TABLE
-- Purpose: Master lookup table for book categories (e.g., School Textbooks,
--          Engineering, Competitive Exams, Story Books).
--          Admins can add or deactivate categories without changing code.
-- ============================================================================
CREATE TABLE IF NOT EXISTS categories (
    id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    name        VARCHAR(100)    NOT NULL,
    description VARCHAR(255)    NULL,
    active      BOOLEAN         NOT NULL DEFAULT TRUE,
    created_at  DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at  DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
                                         ON UPDATE CURRENT_TIMESTAMP(6),

    CONSTRAINT pk_categories PRIMARY KEY (id),
    CONSTRAINT uk_categories_name UNIQUE (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 4. BOOKS TABLE
-- Purpose: Stores every book (or book bundle) listed for donation by a donor.
--          Keeps book status SEPARATE from donation request status so a book
--          can return to AVAILABLE if a pending request is rejected/cancelled.
--          Includes a 'version' column for JPA optimistic locking (@Version)
--          to prevent race conditions during concurrent updates.
-- ============================================================================
CREATE TABLE IF NOT EXISTS books (
    id             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    donor_id       BIGINT UNSIGNED NOT NULL,
    category_id    BIGINT UNSIGNED NOT NULL,
    title          VARCHAR(200)    NOT NULL,
    author         VARCHAR(150)    NULL,
    isbn           VARCHAR(20)     NULL,
    language       VARCHAR(60)     NOT NULL DEFAULT 'English',
    edition        VARCHAR(60)     NULL,
    description    TEXT            NULL,
    quantity       INT UNSIGNED    NOT NULL DEFAULT 1,
    book_condition VARCHAR(20)     NOT NULL,
    status         VARCHAR(20)     NOT NULL DEFAULT 'AVAILABLE',
    pickup_address VARCHAR(255)    NOT NULL,
    pickup_city    VARCHAR(100)    NOT NULL,
    pickup_state   VARCHAR(100)    NOT NULL,
    pickup_pincode VARCHAR(15)     NOT NULL,
    version        BIGINT          NOT NULL DEFAULT 0,
    created_at     DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at     DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
                                            ON UPDATE CURRENT_TIMESTAMP(6),

    CONSTRAINT pk_books PRIMARY KEY (id),
    CONSTRAINT fk_books_donor
        FOREIGN KEY (donor_id) REFERENCES users (id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_books_category
        FOREIGN KEY (category_id) REFERENCES categories (id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT chk_books_quantity CHECK (quantity >= 1),
    CONSTRAINT chk_books_condition
        CHECK (book_condition IN ('NEW', 'LIKE_NEW', 'GOOD', 'FAIR')),
    CONSTRAINT chk_books_status
        CHECK (status IN ('AVAILABLE', 'REQUESTED', 'ACCEPTED', 'PICKED_UP', 'DELIVERED', 'CANCELLED')),

    INDEX idx_books_browse (status, pickup_city, category_id),
    INDEX idx_books_donor_status (donor_id, status),
    INDEX idx_books_category_id (category_id),
    INDEX idx_books_title (title)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 5. BOOK_IMAGES TABLE
-- Purpose: Stores one or more uploaded photo references per book.
--          Only metadata/URLs live in MySQL; actual image files live on disk
--          (local dev) or cloud storage like Cloudinary/S3 (production).
-- ============================================================================
CREATE TABLE IF NOT EXISTS book_images (
    id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    book_id     BIGINT UNSIGNED NOT NULL,
    image_url   VARCHAR(500)    NOT NULL,
    storage_key VARCHAR(255)    NULL,
    is_primary  BOOLEAN         NOT NULL DEFAULT FALSE,
    uploaded_at DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),

    CONSTRAINT pk_book_images PRIMARY KEY (id),
    CONSTRAINT fk_book_images_book
        FOREIGN KEY (book_id) REFERENCES books (id)
        ON DELETE CASCADE ON UPDATE CASCADE,

    INDEX idx_book_images_book_primary (book_id, is_primary)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 6. DONATION_REQUESTS TABLE
-- Purpose: Tracks requests made by verified NGOs/schools for specific books.
--          One book can receive MULTIPLE PENDING requests from different NGOs.
--          When the donor accepts ONE request (in an atomic transaction),
--          the service layer marks all other PENDING requests for that book
--          as REJECTED.
--          NOTE: We intentionally do NOT add UNIQUE(book_id, ngo_profile_id)
--          so an NGO can re-request later if a previous request was cancelled
--          or rejected (service logic blocks duplicate ACTIVE requests).
-- ============================================================================
CREATE TABLE IF NOT EXISTS donation_requests (
    id                  BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    book_id             BIGINT UNSIGNED NOT NULL,
    ngo_profile_id      BIGINT UNSIGNED NOT NULL,
    status              VARCHAR(20)     NOT NULL DEFAULT 'PENDING',
    request_message     TEXT            NULL,
    donor_response_note TEXT            NULL,
    rejection_reason    TEXT            NULL,
    cancellation_reason TEXT            NULL,
    accepted_at         DATETIME(6)     NULL,
    picked_up_at        DATETIME(6)     NULL,
    delivered_at        DATETIME(6)     NULL,
    cancelled_at        DATETIME(6)     NULL,
    created_at          DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at          DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
                                                 ON UPDATE CURRENT_TIMESTAMP(6),

    CONSTRAINT pk_donation_requests PRIMARY KEY (id),
    CONSTRAINT fk_donation_requests_book
        FOREIGN KEY (book_id) REFERENCES books (id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_donation_requests_ngo
        FOREIGN KEY (ngo_profile_id) REFERENCES ngo_profiles (id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT chk_donation_requests_status
        CHECK (status IN ('PENDING', 'ACCEPTED', 'REJECTED', 'PICKED_UP', 'DELIVERED', 'CANCELLED')),

    INDEX idx_requests_book_status (book_id, status),
    INDEX idx_requests_ngo_status (ngo_profile_id, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 7. DONATION_STATUS_HISTORY TABLE
-- Purpose: Append-only timeline recording EVERY status change for books and
--          donation requests (who changed it, from what, to what, and when).
--          Powers the UI tracking stepper and provides complete auditability.
-- ============================================================================
CREATE TABLE IF NOT EXISTS donation_status_history (
    id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    book_id         BIGINT UNSIGNED NOT NULL,
    request_id      BIGINT UNSIGNED NULL,
    entity_type     VARCHAR(20)     NOT NULL,
    previous_status VARCHAR(20)     NULL,
    new_status      VARCHAR(20)     NOT NULL,
    changed_by      BIGINT UNSIGNED NOT NULL,
    remarks         TEXT            NULL,
    changed_at      DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),

    CONSTRAINT pk_donation_status_history PRIMARY KEY (id),
    CONSTRAINT fk_history_book
        FOREIGN KEY (book_id) REFERENCES books (id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_history_request
        FOREIGN KEY (request_id) REFERENCES donation_requests (id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_history_changed_by
        FOREIGN KEY (changed_by) REFERENCES users (id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT chk_history_entity_type
        CHECK (entity_type IN ('BOOK', 'REQUEST')),

    INDEX idx_history_book_time (book_id, changed_at),
    INDEX idx_history_request_time (request_id, changed_at),
    INDEX idx_history_changed_by (changed_by)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 8. NOTIFICATIONS TABLE
-- Purpose: Stores in-app alerts for users (e.g., NGO verified, new request
--          received, request accepted/rejected, book picked up/delivered).
-- ============================================================================
CREATE TABLE IF NOT EXISTS notifications (
    id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id           BIGINT UNSIGNED NOT NULL,
    title             VARCHAR(150)    NOT NULL,
    message           TEXT            NOT NULL,
    notification_type VARCHAR(40)     NOT NULL,
    is_read           BOOLEAN         NOT NULL DEFAULT FALSE,
    reference_type    VARCHAR(30)     NULL,
    reference_id      BIGINT UNSIGNED NULL,
    created_at        DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),

    CONSTRAINT pk_notifications PRIMARY KEY (id),
    CONSTRAINT fk_notifications_user
        FOREIGN KEY (user_id) REFERENCES users (id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT chk_notifications_type
        CHECK (notification_type IN (
            'NGO_VERIFIED',
            'NGO_REJECTED',
            'REQUEST_RECEIVED',
            'REQUEST_ACCEPTED',
            'REQUEST_REJECTED',
            'REQUEST_CANCELLED',
            'BOOK_PICKED_UP',
            'BOOK_DELIVERED',
            'BOOK_CANCELLED',
            'SYSTEM'
        )),

    INDEX idx_notifications_user_read_time (user_id, is_read, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 9. ADMIN_AUDIT_LOGS TABLE
-- Purpose: Accountability log tracking every important administrative action
--          (verifying/rejecting NGOs, disabling users, overriding statuses).
-- ============================================================================
CREATE TABLE IF NOT EXISTS admin_audit_logs (
    id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    admin_id    BIGINT UNSIGNED NOT NULL,
    action      VARCHAR(80)     NOT NULL,
    target_type VARCHAR(40)     NOT NULL,
    target_id   BIGINT UNSIGNED NOT NULL,
    details     TEXT            NULL,
    created_at  DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),

    CONSTRAINT pk_admin_audit_logs PRIMARY KEY (id),
    CONSTRAINT fk_audit_logs_admin
        FOREIGN KEY (admin_id) REFERENCES users (id)
        ON DELETE RESTRICT ON UPDATE CASCADE,

    INDEX idx_audit_admin_time (admin_id, created_at),
    INDEX idx_audit_target (target_type, target_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
