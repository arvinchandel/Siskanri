-- =============================================================================
-- V3: Complete Student Experience (Urgent flags, Public Feed Privacy, 5+ Auto-Escalation, Photo URLs, Timeline Roles)
-- =============================================================================

ALTER TABLE issues
    ADD COLUMN is_urgent BOOLEAN NOT NULL DEFAULT FALSE AFTER is_anonymous_to_staff,
    ADD COLUMN is_anonymous_public BOOLEAN NOT NULL DEFAULT FALSE AFTER is_urgent,
    ADD COLUMN is_auto_escalated BOOLEAN NOT NULL DEFAULT FALSE AFTER is_anonymous_public,
    ADD COLUMN photo_url VARCHAR(500) NULL AFTER is_auto_escalated;

ALTER TABLE issue_status_history
    ADD COLUMN actor_role VARCHAR(20) NULL AFTER changed_by_id;

INSERT IGNORE INTO categories (name, description, severity_weight, sla_hours) VALUES
('Furniture', 'Beds, study desks, chairs, cupboards, hinges', 4.5, 48),
('Cleaning', 'Corridor sweeping, restroom sanitation, waste clearance', 6.5, 12),
('Security', 'Broken door locks, CCTV blindspots, gate access', 9.0, 4),
('Other', 'General hostel maintenance and miscellaneous requests', 3.5, 48);
