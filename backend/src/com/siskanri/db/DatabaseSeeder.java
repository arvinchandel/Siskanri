package com.siskanri.db;

import com.siskanri.security.PasswordUtil;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.temporal.ChronoUnit;

/**
 * Idempotent MySQL seeder creating sample hostels, blocks, categories, users, and issues.
 */
public final class DatabaseSeeder {
    private DatabaseSeeder() {}

    public static void seedIfEmpty() throws SQLException {
        try (Connection conn = DbManager.getConnection()) {
            try (PreparedStatement chk = conn.prepareStatement("SELECT id FROM hostels WHERE code = 'H1'");
                 ResultSet rs = chk.executeQuery()) {
                if (rs.next()) {
                    return;
                }
            }

            conn.setAutoCommit(false);
            try {
                int h1 = insertKey(conn, "INSERT INTO hostels (code, name, campus) VALUES ('H1', 'Himalaya Boys Hostel', 'UPES Bidholi')");
                int h2 = insertKey(conn, "INSERT INTO hostels (code, name, campus) VALUES ('H2', 'Nanda Devi Girls Hostel', 'UPES Bidholi')");

                int b1a = insertKey(conn, "INSERT INTO blocks (hostel_id, name, total_floors) VALUES (?, 'Block A', 4)", h1);
                int b1b = insertKey(conn, "INSERT INTO blocks (hostel_id, name, total_floors) VALUES (?, 'Block B', 4)", h1);
                insertKey(conn, "INSERT INTO blocks (hostel_id, name, total_floors) VALUES (?, 'Block C', 5)", h2);

                int cWater = insertKey(conn, "INSERT INTO categories (name, description, severity_weight) VALUES ('Water Leak', 'Pipe bursts, ceiling seepage, overhead tank leaks', 5.0)");
                insertKey(conn, "INSERT INTO categories (name, description, severity_weight) VALUES ('Electrical', 'Power outages, sparking sockets, corridor lighting', 4.5)");
                int cWifi = insertKey(conn, "INSERT INTO categories (name, description, severity_weight) VALUES ('WiFi Outage', 'Access point down, weak floor signal, LAN failure', 3.5)");
                insertKey(conn, "INSERT INTO categories (name, description, severity_weight) VALUES ('Plumbing', 'Blocked drains, broken taps, washroom fixtures', 3.0)");
                insertKey(conn, "INSERT INTO categories (name, description, severity_weight) VALUES ('General', 'Furniture, doors, locks, cleanliness', 1.5)");

                String wardenHash = PasswordUtil.hashPassword("Warden@123");
                String staffHash = PasswordUtil.hashPassword("Staff@123");
                String studentHash = PasswordUtil.hashPassword("Student@123");

                int wardenId = insertUser(conn, "warden@siskanri.edu", "Dr. Rajesh Verma (Warden)", wardenHash, "WARDEN", h1, null, null);
                int staffPlumb = insertUser(conn, "ramesh.staff@siskanri.edu", "Ramesh Kumar (Plumbing)", staffHash, "STAFF", h1, null, null);
                int staffNet = insertUser(conn, "suresh.staff@siskanri.edu", "Suresh Negi (IT & Electrical)", staffHash, "STAFF", h1, null, null);

                int s1 = insertUser(conn, "kaustubh@siskanri.edu", "Kaustubh Rai", studentHash, "STUDENT", h1, b1b, "B-204");
                int s2 = insertUser(conn, "anshita@siskanri.edu", "Anshita Gupta", studentHash, "STUDENT", h1, b1b, "B-208");
                int s3 = insertUser(conn, "aarav@siskanri.edu", "Aarav Sharma", studentHash, "STUDENT", h1, b1a, "A-302");

                try (PreparedStatement ps = conn.prepareStatement(
                        "INSERT INTO scoring_configs (hostel_id, age_multiplier_per_hour, duplicate_similarity_threshold, updated_by_id) VALUES (NULL, 0.25, 0.35, ?)")) {
                    ps.setInt(1, wardenId);
                    ps.executeUpdate();
                }

                Instant now = Instant.now();
                Timestamp tLeak = Timestamp.from(now.minus(14, ChronoUnit.HOURS));
                Timestamp tWifi = Timestamp.from(now.minus(8, ChronoUnit.HOURS));
                Timestamp tDup = Timestamp.from(now.minus(1, ChronoUnit.HOURS));

                int issLeak = insertIssue(conn, h1, b1b, 2, "Corridor Washroom Wing 2", cWater, s1, staffPlumb,
                        "Major water leak from main corridor pipe",
                        "Water pipe burst near Block B 2nd floor washroom flooding the corridor.",
                        "IN_PROGRESS", 3, 18.5, tLeak);

                int issWifi = insertIssue(conn, h1, b1a, 3, "Block A 3rd Floor Router Point", cWifi, s3, staffNet,
                        "WiFi outage on Block A 3rd floor",
                        "Router blinking red since morning, no internet access in rooms A-301 to A-315.",
                        "AWAITING_VERIFICATION", 2, 9.0, tWifi);

                int issDup = insertIssue(conn, h1, b1b, 2, "Near Room B-208", cWater, s2, null,
                        "Water leaking near washroom pipe Block B floor 2",
                        "Leaking pipe flooding Block B second floor washroom hallway.",
                        "OPEN", 1, 5.25, tDup);

                insertImpact(conn, issLeak, s1);
                insertImpact(conn, issLeak, s2);
                insertImpact(conn, issLeak, s3);
                insertImpact(conn, issWifi, s3);
                insertImpact(conn, issWifi, s1);
                insertImpact(conn, issDup, s2);

                try (PreparedStatement ps = conn.prepareStatement(
                        "INSERT INTO duplicate_suggestions (source_issue_id, suggested_issue_id, similarity_score, status) VALUES (?, ?, 0.78, 'PENDING')")) {
                    ps.setInt(1, issDup);
                    ps.setInt(2, issLeak);
                    ps.executeUpdate();
                }

                try (PreparedStatement ps = conn.prepareStatement(
                        "INSERT INTO issue_evidence (issue_id, uploaded_by_id, notes) VALUES (?, ?, ?)")) {
                    ps.setInt(1, issWifi);
                    ps.setInt(2, staffNet);
                    ps.setString(3, "Replaced faulty PoE injector and rebooted Block A Floor 3 AP.");
                    ps.executeUpdate();
                }

                insertHistory(conn, issLeak, null, "OPEN", s1, "Reported via Siskanri.");
                insertHistory(conn, issLeak, "OPEN", "IN_REVIEW", wardenId, "Reviewed high-impact leak.");
                insertHistory(conn, issLeak, "IN_REVIEW", "ASSIGNED", wardenId, "Assigned to Ramesh Kumar.");
                insertHistory(conn, issLeak, "ASSIGNED", "IN_PROGRESS", staffPlumb, "Valve shut off, replacing joint.");
                insertHistory(conn, issWifi, null, "OPEN", s3, "Reported WiFi outage.");
                insertHistory(conn, issWifi, "IN_PROGRESS", "AWAITING_VERIFICATION", staffNet, "Hardware replaced; awaiting student verification.");

                try (PreparedStatement ps = conn.prepareStatement(
                        "INSERT INTO notifications (user_id, issue_id, event_type, title, message) VALUES (?, ?, 'VERIFICATION_REQUESTED', ?, ?)")) {
                    ps.setInt(1, s3);
                    ps.setInt(2, issWifi);
                    ps.setString(3, "Please verify fix for Issue #" + issWifi);
                    ps.setString(4, "Suresh Negi marked 'WiFi outage on Block A 3rd floor' fixed.");
                    ps.executeUpdate();
                }

                conn.commit();
                System.out.println("Siskanri MySQL seed data inserted successfully.");
            } catch (SQLException e) {
                conn.rollback();
                throw e;
            }
        }
    }

    private static int insertKey(Connection conn, String sql, Object... params) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            for (int i = 0; i < params.length; i++) {
                ps.setObject(i + 1, params[i]);
            }
            ps.executeUpdate();
            try (ResultSet keys = ps.getGeneratedKeys()) {
                keys.next();
                return keys.getInt(1);
            }
        }
    }

    private static int insertUser(
            Connection conn, String email, String name, String hash, String role,
            Integer hostelId, Integer blockId, String room
    ) throws SQLException {
        return insertKey(conn,
                "INSERT INTO users (email, full_name, password_hash, role, hostel_id, block_id, room_number) VALUES (?, ?, ?, ?, ?, ?, ?)",
                email, name, hash, role, hostelId, blockId, room);
    }

    private static int insertIssue(
            Connection conn, int hostelId, int blockId, int floor, String room, int categoryId,
            int reporterId, Integer staffId, String title, String desc, String status,
            int impactCount, double cachedScore, Timestamp createdAt
    ) throws SQLException {
        return insertKey(conn,
                "INSERT INTO issues (hostel_id, block_id, floor, room_or_location, category_id, reporter_id, assigned_staff_id, " +
                "title, description, status, impact_count, cached_score, created_at, updated_at) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                hostelId, blockId, floor, room, categoryId, reporterId, staffId, title, desc, status,
                impactCount, cachedScore, createdAt, createdAt);
    }

    private static void insertImpact(Connection conn, int issueId, int userId) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement("INSERT INTO issue_impacts (issue_id, user_id) VALUES (?, ?)")) {
            ps.setInt(1, issueId);
            ps.setInt(2, userId);
            ps.executeUpdate();
        }
    }

    private static void insertHistory(
            Connection conn, int issueId, String fromStatus, String toStatus, int userId, String note
    ) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement(
                "INSERT INTO issue_status_history (issue_id, from_status, to_status, changed_by_id, note) VALUES (?, ?, ?, ?, ?)")) {
            ps.setObject(1, issueId);
            ps.setObject(2, fromStatus);
            ps.setString(3, toStatus);
            ps.setInt(4, userId);
            ps.setString(5, note);
            ps.executeUpdate();
        }
    }
}
