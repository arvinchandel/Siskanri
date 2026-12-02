-- =============================================================================
-- Siskanri Hostel Issue Management DBMS - MySQL 8+ 3NF Schema (schema.sql)
-- =============================================================================

CREATE DATABASE IF NOT EXISTS siskanri
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE siskanri;

CREATE TABLE IF NOT EXISTS hostels (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    code        VARCHAR(32)  NOT NULL UNIQUE,
    name        VARCHAR(120) NOT NULL,
    campus      VARCHAR(120) NOT NULL DEFAULT 'Main Campus',
    created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS blocks (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    hostel_id     INT         NOT NULL,
    name          VARCHAR(64) NOT NULL,
    total_floors  INT         NOT NULL DEFAULT 4,
    CONSTRAINT uq_blocks_hostel_name UNIQUE (hostel_id, name),
    CONSTRAINT fk_blocks_hostel FOREIGN KEY (hostel_id) REFERENCES hostels(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS categories (
    id               INT AUTO_INCREMENT PRIMARY KEY,
    name             VARCHAR(80) NOT NULL UNIQUE,
    description      TEXT        NULL,
    severity_weight  DOUBLE      NOT NULL DEFAULT 1.0,
    is_active        BOOLEAN     NOT NULL DEFAULT TRUE,
    updated_at       TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT ck_category_weight_pos CHECK (severity_weight > 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS users (
    id             INT AUTO_INCREMENT PRIMARY KEY,
    email          VARCHAR(255) NOT NULL UNIQUE,
    full_name      VARCHAR(120) NOT NULL,
    password_hash  VARCHAR(255) NOT NULL,
    role           ENUM('STUDENT', 'WARDEN', 'STAFF') NOT NULL DEFAULT 'STUDENT',
    hostel_id      INT          NULL,
    block_id       INT          NULL,
    room_number    VARCHAR(32)  NULL,
    is_active      BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_users_role (role),
    INDEX idx_users_hostel (hostel_id),
    CONSTRAINT fk_users_hostel FOREIGN KEY (hostel_id) REFERENCES hostels(id) ON DELETE SET NULL,
    CONSTRAINT fk_users_block  FOREIGN KEY (block_id)  REFERENCES blocks(id)  ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS scoring_configs (
    id                              INT AUTO_INCREMENT PRIMARY KEY,
    hostel_id                       INT       NULL UNIQUE,
    age_multiplier_per_hour         DOUBLE    NOT NULL DEFAULT 0.25,
    duplicate_similarity_threshold  DOUBLE    NOT NULL DEFAULT 0.35,
    updated_by_id                   INT       NULL,
    updated_at                      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT ck_age_multiplier_nonneg CHECK (age_multiplier_per_hour >= 0),
    CONSTRAINT ck_dup_threshold_range CHECK (
        duplicate_similarity_threshold >= 0 AND duplicate_similarity_threshold <= 1
    ),
    CONSTRAINT fk_scfg_hostel FOREIGN KEY (hostel_id)     REFERENCES hostels(id) ON DELETE CASCADE,
    CONSTRAINT fk_scfg_user   FOREIGN KEY (updated_by_id) REFERENCES users(id)   ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS issues (
    id                 INT AUTO_INCREMENT PRIMARY KEY,
    hostel_id          INT          NOT NULL,
    block_id           INT          NOT NULL,
    floor              INT          NOT NULL DEFAULT 1,
    room_or_location   VARCHAR(120) NOT NULL,
    category_id        INT          NOT NULL,
    reporter_id        INT          NOT NULL,
    assigned_staff_id  INT          NULL,
    title              VARCHAR(200) NOT NULL,
    description        TEXT         NOT NULL,
    status             ENUM(
        'OPEN',
        'IN_REVIEW',
        'ASSIGNED',
        'IN_PROGRESS',
        'AWAITING_VERIFICATION',
        'RESOLVED',
        'REOPENED'
    ) NOT NULL DEFAULT 'OPEN',
    merged_into_id     INT          NULL,
    impact_count       INT          NOT NULL DEFAULT 1,
    cached_score       DOUBLE       NOT NULL DEFAULT 1.0,
    reopen_count       INT          NOT NULL DEFAULT 0,
    created_at         TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at         TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    assigned_at        TIMESTAMP    NULL,
    resolved_at        TIMESTAMP    NULL,
    CONSTRAINT ck_issue_impact_count_pos CHECK (impact_count >= 1),
    CONSTRAINT ck_issue_reopen_count_nonneg CHECK (reopen_count >= 0),
    INDEX idx_issues_loc_cat_status (hostel_id, block_id, floor, category_id, status),
    INDEX idx_issues_status_score (status, cached_score),
    INDEX idx_issues_assigned_staff (assigned_staff_id),
    CONSTRAINT fk_issues_hostel   FOREIGN KEY (hostel_id)         REFERENCES hostels(id)    ON DELETE RESTRICT,
    CONSTRAINT fk_issues_block    FOREIGN KEY (block_id)          REFERENCES blocks(id)     ON DELETE RESTRICT,
    CONSTRAINT fk_issues_category FOREIGN KEY (category_id)       REFERENCES categories(id) ON DELETE RESTRICT,
    CONSTRAINT fk_issues_reporter FOREIGN KEY (reporter_id)       REFERENCES users(id)      ON DELETE RESTRICT,
    CONSTRAINT fk_issues_staff    FOREIGN KEY (assigned_staff_id) REFERENCES users(id)      ON DELETE SET NULL,
    CONSTRAINT fk_issues_merged   FOREIGN KEY (merged_into_id)    REFERENCES issues(id)     ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS issue_impacts (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    issue_id    INT       NOT NULL,
    user_id     INT       NOT NULL,
    created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_issue_impact_user UNIQUE (issue_id, user_id),
    CONSTRAINT fk_impacts_issue FOREIGN KEY (issue_id) REFERENCES issues(id) ON DELETE CASCADE,
    CONSTRAINT fk_impacts_user  FOREIGN KEY (user_id)  REFERENCES users(id)  ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS duplicate_suggestions (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    source_issue_id     INT       NOT NULL,
    suggested_issue_id  INT       NOT NULL,
    similarity_score    DOUBLE    NOT NULL,
    status              ENUM('PENDING', 'ACCEPTED', 'DISMISSED') NOT NULL DEFAULT 'PENDING',
    reviewed_by_id      INT       NULL,
    created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    reviewed_at         TIMESTAMP NULL,
    CONSTRAINT uq_duplicate_suggestion_pair UNIQUE (source_issue_id, suggested_issue_id),
    CONSTRAINT ck_sim_range CHECK (similarity_score >= 0 AND similarity_score <= 1),
    INDEX idx_dup_status (status),
    CONSTRAINT fk_dup_source FOREIGN KEY (source_issue_id)    REFERENCES issues(id) ON DELETE CASCADE,
    CONSTRAINT fk_dup_sugg   FOREIGN KEY (suggested_issue_id) REFERENCES issues(id) ON DELETE CASCADE,
    CONSTRAINT fk_dup_rev    FOREIGN KEY (reviewed_by_id)     REFERENCES users(id)  ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS issue_evidence (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    issue_id        INT          NOT NULL,
    uploaded_by_id  INT          NOT NULL,
    notes           TEXT         NOT NULL,
    file_path       VARCHAR(500) NULL,
    file_name       VARCHAR(255) NULL,
    mime_type       VARCHAR(120) NULL,
    file_size       INT          NULL,
    created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_ev_issue FOREIGN KEY (issue_id)       REFERENCES issues(id) ON DELETE CASCADE,
    CONSTRAINT fk_ev_user  FOREIGN KEY (uploaded_by_id) REFERENCES users(id)  ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS issue_verifications (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    issue_id      INT       NOT NULL,
    user_id       INT       NOT NULL,
    is_confirmed  BOOLEAN   NOT NULL,
    feedback      TEXT      NULL,
    created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_ver_issue FOREIGN KEY (issue_id) REFERENCES issues(id) ON DELETE CASCADE,
    CONSTRAINT fk_ver_user  FOREIGN KEY (user_id)  REFERENCES users(id)  ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS issue_status_history (
    id             INT AUTO_INCREMENT PRIMARY KEY,
    issue_id       INT       NOT NULL,
    from_status    ENUM(
        'OPEN',
        'IN_REVIEW',
        'ASSIGNED',
        'IN_PROGRESS',
        'AWAITING_VERIFICATION',
        'RESOLVED',
        'REOPENED'
    ) NULL,
    to_status      ENUM(
        'OPEN',
        'IN_REVIEW',
        'ASSIGNED',
        'IN_PROGRESS',
        'AWAITING_VERIFICATION',
        'RESOLVED',
        'REOPENED'
    ) NOT NULL,
    changed_by_id  INT       NOT NULL,
    note           TEXT      NULL,
    created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_hist_issue (issue_id),
    CONSTRAINT fk_hist_issue FOREIGN KEY (issue_id)      REFERENCES issues(id) ON DELETE CASCADE,
    CONSTRAINT fk_hist_user  FOREIGN KEY (changed_by_id) REFERENCES users(id)  ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS audit_logs (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    actor_id      INT          NULL,
    action        VARCHAR(100) NOT NULL,
    entity_type   VARCHAR(64)  NOT NULL,
    entity_id     VARCHAR(64)  NOT NULL,
    details_json  JSON         NULL,
    created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_audit_action (action),
    INDEX idx_audit_entity (entity_type),
    CONSTRAINT fk_audit_actor FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS notifications (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    user_id     INT          NOT NULL,
    issue_id    INT          NULL,
    event_type  VARCHAR(64)  NOT NULL,
    title       VARCHAR(160) NOT NULL,
    message     TEXT         NOT NULL,
    is_read     BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_notif_user_read (user_id, is_read),
    CONSTRAINT fk_notif_user  FOREIGN KEY (user_id)  REFERENCES users(id)  ON DELETE CASCADE,
    CONSTRAINT fk_notif_issue FOREIGN KEY (issue_id) REFERENCES issues(id) ON DELETE CASCADE
) ENGINE=InnoDB;
