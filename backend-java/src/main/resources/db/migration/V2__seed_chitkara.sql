-- =============================================================================
-- Siskanri Chitkara University Dual-Campus Seed (Punjab Rajpura + HP Baddi)
-- =============================================================================

INSERT INTO campuses (code, name, short_name, location) VALUES
('chitkara-punjab', 'Chitkara University — Punjab Campus (Rajpura)', 'Punjab (Rajpura)', 'Rajpura, Punjab'),
('chitkara-hp', 'Chitkara University — Himachal Pradesh Campus (Baddi)', 'HP (Baddi)', 'Baddi, Himachal Pradesh');

-- Punjab Male Hostels (id 1..6)
INSERT INTO hostels (campus_id, code, name, gender)
SELECT c.id, t.code, t.name, t.gender
FROM campuses c
JOIN (
    SELECT 'chitkara-punjab' AS cc, 'CU-PB-MP' AS code, 'Marco Polo Hostel(Boys)' AS name, 'Male' AS gender
    UNION ALL SELECT 'chitkara-punjab', 'CU-PB-MG', 'Magellan Hostel', 'Male'
    UNION ALL SELECT 'chitkara-punjab', 'CU-PB-AR', 'Armstrong Hostel', 'Male'
    UNION ALL SELECT 'chitkara-punjab', 'CU-PB-FR', 'Franklin Hostel', 'Male'
    UNION ALL SELECT 'chitkara-punjab', 'CU-PB-AC', 'Archimedes Hostel', 'Male'
    UNION ALL SELECT 'chitkara-punjab', 'CU-PB-AN', 'Alfred Noble Hostel', 'Male'
    UNION ALL SELECT 'chitkara-punjab', 'CU-PB-NG', 'Nightingale Hostel', 'Female'
    UNION ALL SELECT 'chitkara-punjab', 'CU-PB-CB', 'Columbus Hostel', 'Female'
    UNION ALL SELECT 'chitkara-punjab', 'CU-PB-IB', 'IBN', 'Female'
    UNION ALL SELECT 'chitkara-punjab', 'CU-PB-PI', 'Pie Hostel', 'Female'
    UNION ALL SELECT 'chitkara-hp', 'CU-HP-AB', 'Aryabhatta Hostel', 'Male'
    UNION ALL SELECT 'chitkara-hp', 'CU-HP-BS', 'Bose Hostel', 'Male'
    UNION ALL SELECT 'chitkara-hp', 'CU-HP-SH', 'Shivalik Hostel', 'Male'
    UNION ALL SELECT 'chitkara-hp', 'CU-HP-KC', 'Kalpana Chawla Hostel', 'Female'
    UNION ALL SELECT 'chitkara-hp', 'CU-HP-GR', 'Gargi Hostel', 'Female'
    UNION ALL SELECT 'chitkara-hp', 'CU-HP-SB', 'Savitri Bai Phule Hostel', 'Female'
) t ON c.code = t.cc;

INSERT INTO blocks (hostel_id, name, total_floors)
SELECT id, 'Wing A', 5 FROM hostels WHERE code = 'CU-PB-MP'
UNION ALL SELECT id, 'Wing B', 5 FROM hostels WHERE code = 'CU-PB-MP'
UNION ALL SELECT id, 'Block M1', 5 FROM hostels WHERE code = 'CU-PB-MG'
UNION ALL SELECT id, 'Block AR1', 4 FROM hostels WHERE code = 'CU-PB-AR'
UNION ALL SELECT id, 'Block F1', 4 FROM hostels WHERE code = 'CU-PB-FR'
UNION ALL SELECT id, 'Block AC1', 4 FROM hostels WHERE code = 'CU-PB-AC'
UNION ALL SELECT id, 'Block AN1', 5 FROM hostels WHERE code = 'CU-PB-AN'
UNION ALL SELECT id, 'Wing N1', 5 FROM hostels WHERE code = 'CU-PB-NG'
UNION ALL SELECT id, 'Wing C1', 4 FROM hostels WHERE code = 'CU-PB-CB'
UNION ALL SELECT id, 'Block IBN', 5 FROM hostels WHERE code = 'CU-PB-IB'
UNION ALL SELECT id, 'Block Pie', 4 FROM hostels WHERE code = 'CU-PB-PI'
UNION ALL SELECT id, 'Block H1', 4 FROM hostels WHERE code = 'CU-HP-AB'
UNION ALL SELECT id, 'Block H2', 4 FROM hostels WHERE code = 'CU-HP-AB'
UNION ALL SELECT id, 'Block B1', 4 FROM hostels WHERE code = 'CU-HP-BS'
UNION ALL SELECT id, 'Block S1', 4 FROM hostels WHERE code = 'CU-HP-SH'
UNION ALL SELECT id, 'Block K1', 4 FROM hostels WHERE code = 'CU-HP-KC'
UNION ALL SELECT id, 'Block G1', 4 FROM hostels WHERE code = 'CU-HP-GR'
UNION ALL SELECT id, 'Block SB1', 4 FROM hostels WHERE code = 'CU-HP-SB';

-- Categories with SLA Targets
INSERT INTO categories (name, description, severity_weight, sla_hours) VALUES
('Electrical', 'MCB trips, sparking sockets, corridor lighting', 8.5, 6),
('Plumbing', 'Leaking pipes, bathroom taps, water supply failures', 7.5, 8),
('Network / Wi-Fi', 'Access point downtime, Ethernet ports, slow LAN', 6.0, 12),
('Sanitation', 'Restroom hygiene, clogged drains, waste bins', 8.0, 12),
('Carpentry / HVAC', 'Doors, locks, window latches, ceiling fans', 4.5, 48);

-- Demo Users (real BCrypt hashes matching Warden@123 / Student@123 / Staff@123)
INSERT INTO users (email, full_name, password_hash, role, gender, campus_id, hostel_id, block_id, room_number)
VALUES
(
    'warden@siskanri.edu',
    'Dr. Meera Nair (Chief Warden)',
    '$2a$10$m1S6EJ9yNaEV8x7jvu62xOwL5e4ZtwIFxIS4JwO0lM7ne9Nr6lAbS',
    'WARDEN',
    'Female',
    (SELECT id FROM campuses WHERE code = 'chitkara-punjab'),
    NULL,
    NULL,
    NULL
),
(
    'kaustubh@siskanri.edu',
    'Kaustubh Sharma',
    '$2a$10$vZBWWf.i/wlH3AO.97XJK.4cbj5S8fk3WncffRQ9hRRJRkpN8pID.',
    'STUDENT',
    'Male',
    (SELECT id FROM campuses WHERE code = 'chitkara-punjab'),
    (SELECT id FROM hostels WHERE code = 'CU-PB-MP'),
    (SELECT id FROM blocks WHERE name = 'Wing A' LIMIT 1),
    'A-204'
),
(
    'ananya@siskanri.edu',
    'Ananya Verma',
    '$2a$10$vZBWWf.i/wlH3AO.97XJK.4cbj5S8fk3WncffRQ9hRRJRkpN8pID.',
    'STUDENT',
    'Female',
    (SELECT id FROM campuses WHERE code = 'chitkara-punjab'),
    (SELECT id FROM hostels WHERE code = 'CU-PB-NG'),
    (SELECT id FROM blocks WHERE name = 'Wing N1' LIMIT 1),
    'N-112'
),
(
    'ramesh.staff@siskanri.edu',
    'Ramesh Kumar (Electrician)',
    '$2a$10$Tz80BXn8oQvM7M1cRirdsOBxzFNssFxkjna2lNzCDjGcKEiLVcdCu',
    'STAFF',
    'Male',
    (SELECT id FROM campuses WHERE code = 'chitkara-punjab'),
    (SELECT id FROM hostels WHERE code = 'CU-PB-MP'),
    NULL,
    NULL
),
(
    'suresh.staff@siskanri.edu',
    'Suresh Verma (Plumber)',
    '$2a$10$Tz80BXn8oQvM7M1cRirdsOBxzFNssFxkjna2lNzCDjGcKEiLVcdCu',
    'STAFF',
    'Male',
    (SELECT id FROM campuses WHERE code = 'chitkara-hp'),
    (SELECT id FROM hostels WHERE code = 'CU-HP-AB'),
    NULL,
    NULL
);

INSERT INTO scoring_configs (hostel_id, age_multiplier_per_hour, duplicate_similarity_threshold, updated_by_id)
VALUES (NULL, 0.25, 0.35, (SELECT id FROM users WHERE email = 'warden@siskanri.edu'));

-- Sample Issues (Rajpura & Baddi, including overdue SLA & warden-only privacy ticket)
INSERT INTO issues (
    campus_id, hostel_id, block_id, floor, room_or_location, category_id,
    reporter_id, assigned_staff_id, title, description, status,
    impact_count, cached_score, is_anonymous_to_staff, sla_due_at, is_sla_escalated, created_at
) VALUES
(
    (SELECT id FROM campuses WHERE code = 'chitkara-punjab'),
    (SELECT id FROM hostels WHERE code = 'CU-PB-MP'),
    (SELECT id FROM blocks WHERE name = 'Wing A' LIMIT 1),
    2,
    'Floor 2 Corridor & A-204',
    (SELECT id FROM categories WHERE name = 'Electrical'),
    (SELECT id FROM users WHERE email = 'kaustubh@siskanri.edu'),
    (SELECT id FROM users WHERE email = 'ramesh.staff@siskanri.edu'),
    'Floor 2 corridor MCB keeps tripping every evening',
    'Main circuit breaker near room A-204 sparks and trips whenever geysers run concurrently, cutting corridor lights in Marco Polo Hostel(Boys).',
    'ASSIGNED',
    3,
    29.10,
    FALSE,
    DATE_SUB(UTC_TIMESTAMP(6), INTERVAL 8 HOUR),
    TRUE,
    DATE_SUB(UTC_TIMESTAMP(6), INTERVAL 14 HOUR)
),
(
    (SELECT id FROM campuses WHERE code = 'chitkara-punjab'),
    (SELECT id FROM hostels WHERE code = 'CU-PB-NG'),
    (SELECT id FROM blocks WHERE name = 'Wing N1' LIMIT 1),
    1,
    'N-112 / West Washroom',
    (SELECT id FROM categories WHERE name = 'Plumbing'),
    (SELECT id FROM users WHERE email = 'ananya@siskanri.edu'),
    (SELECT id FROM users WHERE email = 'ramesh.staff@siskanri.edu'),
    'Cold water pipe leaking under sink bay 2',
    'PVC elbow joint drips continuously onto the washroom walkway in Nightingale Hostel, causing a slippery floor.',
    'AWAITING_VERIFICATION',
    2,
    17.25,
    TRUE,
    DATE_ADD(UTC_TIMESTAMP(6), INTERVAL 3 HOUR),
    FALSE,
    DATE_SUB(UTC_TIMESTAMP(6), INTERVAL 9 HOUR)
),
(
    (SELECT id FROM campuses WHERE code = 'chitkara-hp'),
    (SELECT id FROM hostels WHERE code = 'CU-HP-AB'),
    (SELECT id FROM blocks WHERE name = 'Block H1' LIMIT 1),
    3,
    'H1-310 Reading Lounge',
    (SELECT id FROM categories WHERE name = 'Network / Wi-Fi'),
    (SELECT id FROM users WHERE email = 'kaustubh@siskanri.edu'),
    (SELECT id FROM users WHERE email = 'suresh.staff@siskanri.edu'),
    'Access point AP-H1 blinking red, no Wi-Fi in Baddi Wing',
    'Students cannot connect laptops in Aryabhatta Hostel (Himachal Campus) 3rd floor reading lounge since midnight.',
    'IN_PROGRESS',
    2,
    14.75,
    FALSE,
    DATE_ADD(UTC_TIMESTAMP(6), INTERVAL 2 HOUR),
    FALSE,
    DATE_SUB(UTC_TIMESTAMP(6), INTERVAL 11 HOUR)
);

INSERT IGNORE INTO issue_impacts (issue_id, student_id)
SELECT i.id, u.id
FROM issues i
JOIN users u ON u.email = 'kaustubh@siskanri.edu';

INSERT IGNORE INTO issue_impacts (issue_id, student_id)
SELECT i.id, u.id
FROM issues i
JOIN users u ON u.email = 'ananya@siskanri.edu'
WHERE i.title LIKE '%MCB%' OR i.title LIKE '%pipe leaking%';
