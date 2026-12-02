-- =============================================================================
-- Siskanri MySQL 8+ 3NF Schema, Constraints, Indexes, Trigger, Proc & View
-- =============================================================================

CREATE TABLE IF NOT EXISTS campuses (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    code        VARCHAR(32)  NOT NULL UNIQUE,
    name        VARCHAR(160) NOT NULL,
    short_name  VARCHAR(64)  NOT NULL,
    location    VARCHAR(120) NOT NULL,
    created_at  DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS hostels (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    campus_id   BIGINT       NOT NULL,
    code        VARCHAR(32)  NOT NULL UNIQUE,
    name        VARCHAR(120) NOT NULL,
    gender      ENUM('Male', 'Female') NOT NULL,
    created_at  DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_hostels_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE RESTRICT,
    INDEX idx_hostels_campus_gender (campus_id, gender)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS blocks (
    id            BIGINT AUTO_INCREMENT PRIMARY KEY,
    hostel_id     BIGINT      NOT NULL,
    name          VARCHAR(64) NOT NULL,
    total_floors  INT         NOT NULL DEFAULT 4,
    CONSTRAINT uq_blocks_hostel_name UNIQUE (hostel_id, name),
    CONSTRAINT fk_blocks_hostel FOREIGN KEY (hostel_id) REFERENCES hostels(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS categories (
    id               BIGINT AUTO_INCREMENT PRIMARY KEY,
    name             VARCHAR(80)  NOT NULL UNIQUE,
    description      TEXT         NULL,
    severity_weight  DOUBLE       NOT NULL DEFAULT 1.0,
    sla_hours        INT          NOT NULL DEFAULT 12,
    is_active        BOOLEAN      NOT NULL DEFAULT TRUE,
    updated_at       DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT ck_category_weight_pos CHECK (severity_weight > 0),
    CONSTRAINT ck_category_sla_pos CHECK (sla_hours > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS users (
    id             BIGINT AUTO_INCREMENT PRIMARY KEY,
    email          VARCHAR(255) NOT NULL UNIQUE,
    full_name      VARCHAR(120) NOT NULL,
    password_hash  VARCHAR(255) NOT NULL,
    role           ENUM('STUDENT', 'WARDEN', 'STAFF') NOT NULL DEFAULT 'STUDENT',
    gender         ENUM('Male', 'Female') NULL,
    campus_id      BIGINT       NULL,
    hostel_id      BIGINT       NULL,
    block_id       BIGINT       NULL,
    room_number    VARCHAR(32)  NULL,
    is_active      BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at     DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_users_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE SET NULL,
    CONSTRAINT fk_users_hostel FOREIGN KEY (hostel_id) REFERENCES hostels(id) ON DELETE SET NULL,
    CONSTRAINT fk_users_block  FOREIGN KEY (block_id)  REFERENCES blocks(id)   ON DELETE SET NULL,
    INDEX idx_users_role (role),
    INDEX idx_users_campus (campus_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS scoring_configs (
    id                              BIGINT AUTO_INCREMENT PRIMARY KEY,
    hostel_id                       BIGINT  NULL UNIQUE,
    age_multiplier_per_hour         DOUBLE  NOT NULL DEFAULT 0.25,
    duplicate_similarity_threshold  DOUBLE  NOT NULL DEFAULT 0.35,
    updated_by_id                   BIGINT  NULL,
    updated_at                      DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_sc_hostel FOREIGN KEY (hostel_id) REFERENCES hostels(id) ON DELETE CASCADE,
    CONSTRAINT fk_sc_user   FOREIGN KEY (updated_by_id) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT ck_sc_age_nonneg CHECK (age_multiplier_per_hour >= 0),
    CONSTRAINT ck_sc_thresh_range CHECK (duplicate_similarity_threshold >= 0 AND duplicate_similarity_threshold <= 1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS issues (
    id                    BIGINT AUTO_INCREMENT PRIMARY KEY,
    campus_id             BIGINT       NOT NULL,
    hostel_id             BIGINT       NOT NULL,
    block_id              BIGINT       NOT NULL,
    floor                 INT          NOT NULL DEFAULT 1,
    room_or_location      VARCHAR(120) NOT NULL,
    category_id           BIGINT       NOT NULL,
    reporter_id           BIGINT       NOT NULL,
    assigned_staff_id     BIGINT       NULL,
    title                 VARCHAR(200) NOT NULL,
    description           TEXT         NOT NULL,
    status                ENUM('OPEN','IN_REVIEW','ASSIGNED','IN_PROGRESS','AWAITING_VERIFICATION','RESOLVED','REOPENED','MERGED') NOT NULL DEFAULT 'OPEN',
    impact_count          INT          NOT NULL DEFAULT 1,
    cached_score          DOUBLE       NOT NULL DEFAULT 1.0,
    reopen_count          INT          NOT NULL DEFAULT 0,
    is_anonymous_to_staff BOOLEAN      NOT NULL DEFAULT FALSE,
    sla_due_at            DATETIME(6)  NOT NULL,
    is_sla_escalated      BOOLEAN      NOT NULL DEFAULT FALSE,
    merged_into_id        BIGINT       NULL,
    version               BIGINT       NOT NULL DEFAULT 0,
    created_at            DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at            DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    assigned_at           DATETIME(6)  NULL,
    resolved_at           DATETIME(6)  NULL,
    CONSTRAINT fk_issues_campus   FOREIGN KEY (campus_id)         REFERENCES campuses(id)   ON DELETE RESTRICT,
    CONSTRAINT fk_issues_hostel   FOREIGN KEY (hostel_id)         REFERENCES hostels(id)    ON DELETE RESTRICT,
    CONSTRAINT fk_issues_block    FOREIGN KEY (block_id)          REFERENCES blocks(id)     ON DELETE RESTRICT,
    CONSTRAINT fk_issues_category FOREIGN KEY (category_id)       REFERENCES categories(id) ON DELETE RESTRICT,
    CONSTRAINT fk_issues_reporter FOREIGN KEY (reporter_id)       REFERENCES users(id)      ON DELETE RESTRICT,
    CONSTRAINT fk_issues_staff    FOREIGN KEY (assigned_staff_id) REFERENCES users(id)      ON DELETE SET NULL,
    CONSTRAINT fk_issues_merged   FOREIGN KEY (merged_into_id)    REFERENCES issues(id)     ON DELETE SET NULL,
    INDEX idx_issues_campus_hostel_status (campus_id, hostel_id, status),
    INDEX idx_issues_staff_status (assigned_staff_id, status),
    FULLTEXT INDEX idx_issue_text (title, description)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS issue_impacts (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    issue_id    BIGINT      NOT NULL,
    student_id  BIGINT      NOT NULL,
    created_at  DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT uq_issue_impact_student UNIQUE (issue_id, student_id),
    CONSTRAINT fk_impacts_issue   FOREIGN KEY (issue_id)   REFERENCES issues(id) ON DELETE CASCADE,
    CONSTRAINT fk_impacts_student FOREIGN KEY (student_id) REFERENCES users(id)  ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS duplicate_suggestions (
    id                  BIGINT AUTO_INCREMENT PRIMARY KEY,
    source_issue_id     BIGINT      NOT NULL,
    suggested_issue_id  BIGINT      NOT NULL,
    similarity_score    DOUBLE      NOT NULL,
    status              ENUM('PENDING', 'ACCEPTED', 'DISMISSED') NOT NULL DEFAULT 'PENDING',
    reviewed_by_id      BIGINT      NULL,
    reviewed_at         DATETIME(6) NULL,
    created_at          DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_dup_source    FOREIGN KEY (source_issue_id)    REFERENCES issues(id) ON DELETE CASCADE,
    CONSTRAINT fk_dup_suggested FOREIGN KEY (suggested_issue_id) REFERENCES issues(id) ON DELETE CASCADE,
    CONSTRAINT fk_dup_reviewer  FOREIGN KEY (reviewed_by_id)     REFERENCES users(id)  ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS issue_evidence (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    issue_id        BIGINT       NOT NULL,
    uploaded_by_id  BIGINT       NOT NULL,
    notes           TEXT         NOT NULL,
    file_path       VARCHAR(255) NULL,
    file_name       VARCHAR(255) NULL,
    mime_type       VARCHAR(120) NULL,
    file_size       BIGINT       NULL,
    created_at      DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_ev_issue FOREIGN KEY (issue_id)       REFERENCES issues(id) ON DELETE CASCADE,
    CONSTRAINT fk_ev_user  FOREIGN KEY (uploaded_by_id) REFERENCES users(id)  ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS issue_verifications (
    id            BIGINT AUTO_INCREMENT PRIMARY KEY,
    issue_id      BIGINT      NOT NULL,
    student_id    BIGINT      NOT NULL,
    is_confirmed  BOOLEAN     NOT NULL,
    feedback      TEXT        NULL,
    created_at    DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_ver_issue   FOREIGN KEY (issue_id)   REFERENCES issues(id) ON DELETE CASCADE,
    CONSTRAINT fk_ver_student FOREIGN KEY (student_id) REFERENCES users(id)  ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS issue_status_history (
    id             BIGINT AUTO_INCREMENT PRIMARY KEY,
    issue_id       BIGINT      NOT NULL,
    from_status    VARCHAR(32) NULL,
    to_status      VARCHAR(32) NOT NULL,
    changed_by_id  BIGINT      NOT NULL,
    note           TEXT        NULL,
    created_at     DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_hist_issue FOREIGN KEY (issue_id)      REFERENCES issues(id) ON DELETE CASCADE,
    CONSTRAINT fk_hist_user  FOREIGN KEY (changed_by_id) REFERENCES users(id)  ON DELETE RESTRICT,
    INDEX idx_hist_issue (issue_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS notifications (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id     BIGINT       NOT NULL,
    issue_id    BIGINT       NULL,
    event_type  VARCHAR(40)  NOT NULL,
    title       VARCHAR(200) NOT NULL,
    message     TEXT         NOT NULL,
    is_read     BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at  DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_notif_user  FOREIGN KEY (user_id)  REFERENCES users(id)  ON DELETE CASCADE,
    CONSTRAINT fk_notif_issue FOREIGN KEY (issue_id) REFERENCES issues(id) ON DELETE CASCADE,
    INDEX idx_notif_user_read (user_id, is_read)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS audit_logs (
    id           BIGINT AUTO_INCREMENT PRIMARY KEY,
    actor_id     BIGINT       NULL,
    action       VARCHAR(64)  NOT NULL,
    entity_type  VARCHAR(64)  NOT NULL,
    entity_id    VARCHAR(64)  NOT NULL,
    details_json JSON         NULL,
    created_at   DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_audit_actor FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Audit Trail Trigger: logs status transitions automatically whenever status changes
-- -----------------------------------------------------------------------------
DROP TRIGGER IF EXISTS trg_issue_status_audit;
DELIMITER //
CREATE TRIGGER trg_issue_status_audit
AFTER UPDATE ON issues
FOR EACH ROW
BEGIN
    IF NOT (OLD.status <=> NEW.status) THEN
        INSERT INTO issue_status_history (issue_id, from_status, to_status, changed_by_id, note)
        VALUES (
            NEW.id,
            OLD.status,
            NEW.status,
            COALESCE(@siskanri_actor_id, NEW.assigned_staff_id, NEW.reporter_id),
            CONCAT('Status transitioned via DB audit trigger: ', OLD.status, ' -> ', NEW.status)
        );
    END IF;
END//
DELIMITER ;

-- -----------------------------------------------------------------------------
-- Atomic Stored Procedure: merges source issue impacts into target in one transaction
-- -----------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS merge_duplicate_issues;
DELIMITER //
CREATE PROCEDURE merge_duplicate_issues(IN p_source_id BIGINT, IN p_target_id BIGINT)
BEGIN
    DECLARE v_impact_count INT DEFAULT 1;
    DECLARE v_severity DOUBLE DEFAULT 1.0;
    DECLARE v_age_mult DOUBLE DEFAULT 0.25;
    DECLARE v_age_hours DOUBLE DEFAULT 0.0;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    IF p_source_id = p_target_id THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Cannot merge an issue into itself.';
    END IF;

    START TRANSACTION;

    INSERT IGNORE INTO issue_impacts (issue_id, student_id)
    SELECT p_target_id, student_id
    FROM issue_impacts
    WHERE issue_id = p_source_id;

    UPDATE issues
    SET status = 'MERGED',
        merged_into_id = p_target_id,
        version = version + 1
    WHERE id = p_source_id;

    SELECT COUNT(*) INTO v_impact_count
    FROM issue_impacts
    WHERE issue_id = p_target_id;

    IF v_impact_count < 1 THEN
        SET v_impact_count = 1;
    END IF;

    SELECT c.severity_weight,
           COALESCE(sc_h.age_multiplier_per_hour, sc_g.age_multiplier_per_hour, 0.25),
           GREATEST(0.0, TIMESTAMPDIFF(SECOND, i.created_at, UTC_TIMESTAMP(6)) / 3600.0)
    INTO v_severity, v_age_mult, v_age_hours
    FROM issues i
    JOIN categories c ON c.id = i.category_id
    LEFT JOIN scoring_configs sc_h ON sc_h.hostel_id = i.hostel_id
    LEFT JOIN scoring_configs sc_g ON sc_g.hostel_id IS NULL
    WHERE i.id = p_target_id
    LIMIT 1;

    UPDATE issues
    SET impact_count = v_impact_count,
        cached_score = ROUND((v_impact_count * v_severity) + (v_age_hours * v_age_mult), 2),
        version = version + 1
    WHERE id = p_target_id;

    UPDATE duplicate_suggestions
    SET status = 'ACCEPTED',
        reviewed_at = UTC_TIMESTAMP(6)
    WHERE (source_issue_id = p_source_id AND suggested_issue_id = p_target_id)
       OR (source_issue_id = p_target_id AND suggested_issue_id = p_source_id);

    COMMIT;
END//
DELIMITER ;

-- -----------------------------------------------------------------------------
-- Warden Priority Queue SQL View computing (I * S) + A and SLA status in MySQL
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_warden_priority_queue AS
SELECT
    i.id,
    i.campus_id,
    cp.short_name AS campus_short_name,
    cp.name       AS campus_name,
    i.hostel_id,
    h.name        AS hostel_name,
    i.block_id,
    b.name        AS block_name,
    i.floor,
    i.room_or_location,
    i.category_id,
    c.name        AS category_name,
    c.severity_weight,
    c.sla_hours,
    i.reporter_id,
    rep.full_name AS reporter_name,
    i.assigned_staff_id,
    stf.full_name AS assigned_staff_name,
    i.title,
    i.description,
    i.status,
    GREATEST(1, COUNT(DISTINCT ii.id)) AS impact_count,
    COALESCE(sc_h.age_multiplier_per_hour, sc_g.age_multiplier_per_hour, 0.25) AS age_multiplier_per_hour,
    ROUND(GREATEST(0.0, TIMESTAMPDIFF(SECOND, i.created_at, UTC_TIMESTAMP(6)) / 3600.0), 2) AS age_hours,
    ROUND(
        (GREATEST(1, COUNT(DISTINCT ii.id)) * c.severity_weight)
        + (GREATEST(0.0, TIMESTAMPDIFF(SECOND, i.created_at, UTC_TIMESTAMP(6)) / 3600.0)
           * COALESCE(sc_h.age_multiplier_per_hour, sc_g.age_multiplier_per_hour, 0.25)),
        2
    ) AS total_score,
    i.reopen_count,
    i.is_anonymous_to_staff,
    i.sla_due_at,
    i.is_sla_escalated,
    ROUND(TIMESTAMPDIFF(MINUTE, UTC_TIMESTAMP(6), i.sla_due_at) / 60.0, 1) AS sla_remaining_hours,
    CASE
        WHEN i.status NOT IN ('RESOLVED', 'MERGED') AND UTC_TIMESTAMP(6) > i.sla_due_at THEN 1
        ELSE 0
    END AS is_overdue,
    i.version,
    i.created_at,
    i.updated_at,
    i.resolved_at
FROM issues i
JOIN campuses cp    ON cp.id = i.campus_id
JOIN hostels h      ON h.id  = i.hostel_id
JOIN blocks b       ON b.id  = i.block_id
JOIN categories c   ON c.id  = i.category_id
JOIN users rep      ON rep.id = i.reporter_id
LEFT JOIN users stf ON stf.id = i.assigned_staff_id
LEFT JOIN issue_impacts ii ON ii.issue_id = i.id
LEFT JOIN scoring_configs sc_h ON sc_h.hostel_id = i.hostel_id
LEFT JOIN scoring_configs sc_g ON sc_g.hostel_id IS NULL
WHERE i.merged_into_id IS NULL
  AND i.status <> 'MERGED'
GROUP BY
    i.id, i.campus_id, cp.short_name, cp.name, i.hostel_id, h.name,
    i.block_id, b.name, i.floor, i.room_or_location, i.category_id,
    c.name, c.severity_weight, c.sla_hours, i.reporter_id, rep.full_name,
    i.assigned_staff_id, stf.full_name, i.title, i.description, i.status,
    sc_h.age_multiplier_per_hour, sc_g.age_multiplier_per_hour,
    i.reopen_count, i.is_anonymous_to_staff, i.sla_due_at, i.is_sla_escalated,
    i.version, i.created_at, i.updated_at, i.resolved_at;
