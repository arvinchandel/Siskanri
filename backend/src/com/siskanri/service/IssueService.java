package com.siskanri.service;

import com.siskanri.db.DbManager;
import com.siskanri.model.IssueStatus;
import com.siskanri.model.UserRole;
import com.siskanri.security.AuthContext;
import com.siskanri.util.JsonUtil;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Timestamp;
import java.sql.Types;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * ACID JDBC service managing Siskanri's 8-step lifecycle, impact scoring, duplicate merges,
 * evidence-gated repairs, student verification, audit logs, and notifications.
 */
public final class IssueService {
    private IssueService() {}

    public static Map<String, Object> checkDuplicates(AuthContext viewer, Map<String, Object> body) throws SQLException {
        int hostelId = reqInt(body, "hostel_id");
        int blockId = reqInt(body, "block_id");
        int floor = reqInt(body, "floor");
        int categoryId = reqInt(body, "category_id");
        String title = JsonUtil.str(body, "title");
        String description = reqStr(body, "description", 5);

        try (Connection conn = DbManager.getConnection()) {
            return SimilarityService.findDuplicateCandidates(
                    conn, hostelId, blockId, floor, categoryId, title, description, null
            );
        }
    }

    @SuppressWarnings("unchecked")
    public static Map<String, Object> createIssue(AuthContext student, Map<String, Object> body) throws SQLException {
        if (student.role() != UserRole.STUDENT) {
            throw new ApiException(403, "Only students can submit issue reports.");
        }
        int hostelId = reqInt(body, "hostel_id");
        int blockId = reqInt(body, "block_id");
        int floor = reqInt(body, "floor");
        String roomOrLocation = reqStr(body, "room_or_location", 1);
        int categoryId = reqInt(body, "category_id");
        String title = reqStr(body, "title", 3);
        String description = reqStr(body, "description", 10);

        try (Connection conn = DbManager.getConnection()) {
            if (!exists(conn, "SELECT 1 FROM hostels WHERE id = ?", hostelId)) {
                throw new ApiException(404, "Hostel not found.");
            }
            Integer totalFloors = null;
            try (PreparedStatement ps = conn.prepareStatement("SELECT hostel_id, total_floors FROM blocks WHERE id = ?")) {
                ps.setInt(1, blockId);
                try (ResultSet rs = ps.executeQuery()) {
                    if (!rs.next() || rs.getInt("hostel_id") != hostelId) {
                        throw new ApiException(400, "Block does not belong to selected hostel.");
                    }
                    totalFloors = rs.getInt("total_floors");
                }
            }
            if (floor < 0 || floor > totalFloors) {
                throw new ApiException(400, "Floor " + floor + " exceeds block max floors (" + totalFloors + ").");
            }

            Double severityWeight;
            String categoryName;
            try (PreparedStatement ps = conn.prepareStatement(
                    "SELECT name, severity_weight FROM categories WHERE id = ? AND is_active = TRUE")) {
                ps.setInt(1, categoryId);
                try (ResultSet rs = ps.executeQuery()) {
                    if (!rs.next()) {
                        throw new ApiException(404, "Active category not found.");
                    }
                    categoryName = rs.getString("name");
                    severityWeight = rs.getDouble("severity_weight");
                }
            }

            String blockName;
            try (PreparedStatement ps = conn.prepareStatement("SELECT name FROM blocks WHERE id = ?")) {
                ps.setInt(1, blockId);
                try (ResultSet rs = ps.executeQuery()) {
                    rs.next();
                    blockName = rs.getString("name");
                }
            }

            Map<String, Object> dupResult = SimilarityService.findDuplicateCandidates(
                    conn, hostelId, blockId, floor, categoryId, title, description, null
            );
            List<Map<String, Object>> suggestions = (List<Map<String, Object>>) dupResult.get("suggestions");

            ScoringService.EffectiveConfig cfg = ScoringService.getEffectiveConfig(conn, hostelId);
            Instant now = Instant.now();
            double initialScore = ((Number) ScoringService.computeScoreBreakdown(
                    1, severityWeight, now, cfg.ageMultiplierPerHour(), now).get("total_score")).doubleValue();

            conn.setAutoCommit(false);
            int issueId;
            try {
                try (PreparedStatement ins = conn.prepareStatement(
                        "INSERT INTO issues (hostel_id, block_id, floor, room_or_location, category_id, reporter_id, " +
                        "title, description, status, impact_count, cached_score, created_at, updated_at) " +
                        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'OPEN', 1, ?, ?, ?)",
                        Statement.RETURN_GENERATED_KEYS)) {
                    Timestamp ts = Timestamp.from(now);
                    ins.setInt(1, hostelId);
                    ins.setInt(2, blockId);
                    ins.setInt(3, floor);
                    ins.setString(4, roomOrLocation.trim());
                    ins.setInt(5, categoryId);
                    ins.setInt(6, student.userId());
                    ins.setString(7, title.trim());
                    ins.setString(8, description.trim());
                    ins.setDouble(9, initialScore);
                    ins.setTimestamp(10, ts);
                    ins.setTimestamp(11, ts);
                    ins.executeUpdate();
                    try (ResultSet keys = ins.getGeneratedKeys()) {
                        keys.next();
                        issueId = keys.getInt(1);
                    }
                }

                try (PreparedStatement ps = conn.prepareStatement("INSERT INTO issue_impacts (issue_id, user_id) VALUES (?, ?)")) {
                    ps.setInt(1, issueId);
                    ps.setInt(2, student.userId());
                    ps.executeUpdate();
                }

                insertHistory(conn, issueId, null, IssueStatus.OPEN.name(), student.userId(), "Issue reported by student.");

                for (Map<String, Object> cand : suggestions) {
                    try (PreparedStatement ps = conn.prepareStatement(
                            "INSERT INTO duplicate_suggestions (source_issue_id, suggested_issue_id, similarity_score, status) " +
                            "VALUES (?, ?, ?, 'PENDING')")) {
                        ps.setInt(1, issueId);
                        ps.setInt(2, ((Number) cand.get("issue_id")).intValue());
                        ps.setDouble(3, ((Number) cand.get("similarity_score")).doubleValue());
                        ps.executeUpdate();
                    }
                }

                insertAudit(conn, student.userId(), "ISSUE_CREATED", "issue", String.valueOf(issueId),
                        Map.of("suggestions_found", suggestions.size()));

                notifyHostelWardens(conn, hostelId, issueId, "ISSUE_CREATED",
                        "New issue: " + title.trim(),
                        blockName + ", Floor " + floor + " (" + categoryName + ") reported.");

                conn.commit();
            } catch (Exception e) {
                conn.rollback();
                throw e;
            } finally {
                conn.setAutoCommit(true);
            }

            Map<String, Object> detail = fetchIssueDetail(conn, issueId, student);
            Map<String, Object> resp = new LinkedHashMap<>();
            resp.put("issue", detail);
            resp.put("duplicate_suggestions", suggestions);
            return resp;
        }
    }

    public static List<Map<String, Object>> listNearbyIssues(
            AuthContext viewer, Integer hostelIdParam, Integer blockIdParam, boolean includeResolved
    ) throws SQLException {
        try (Connection conn = DbManager.getConnection()) {
            Integer targetHostelId = hostelIdParam;
            if (targetHostelId == null) {
                Map<String, Object> user = AuthService.fetchUserById(conn, viewer.userId());
                Object hObj = user.get("hostel_id");
                if (hObj != null) targetHostelId = ((Number) hObj).intValue();
            }

            StringBuilder sql = new StringBuilder(baseIssueSelect() + " WHERE i.merged_into_id IS NULL ");
            List<Object> params = new ArrayList<>();
            if (targetHostelId != null) {
                sql.append("AND i.hostel_id = ? ");
                params.add(targetHostelId);
            }
            if (blockIdParam != null) {
                sql.append("AND i.block_id = ? ");
                params.add(blockIdParam);
            }
            if (!includeResolved) {
                sql.append("AND i.status <> 'RESOLVED' ");
            }
            sql.append("ORDER BY i.cached_score DESC, i.created_at DESC");

            return queryIssueSummaries(conn, sql.toString(), params, viewer);
        }
    }

    public static List<Map<String, Object>> listMyIssues(AuthContext student) throws SQLException {
        if (student.role() != UserRole.STUDENT) {
            throw new ApiException(403, "Only students can view personal reported/confirmed issues.");
        }
        try (Connection conn = DbManager.getConnection()) {
            String sql = baseIssueSelect() +
                    " WHERE i.reporter_id = ? OR i.id IN (SELECT issue_id FROM issue_impacts WHERE user_id = ?) " +
                    "ORDER BY i.updated_at DESC";
            return queryIssueSummaries(conn, sql, List.of(student.userId(), student.userId()), student);
        }
    }

    public static Map<String, Object> getIssueDetail(int issueId, AuthContext viewer) throws SQLException {
        try (Connection conn = DbManager.getConnection()) {
            Map<String, Object> detail = fetchIssueDetail(conn, issueId, viewer);
            if (viewer.role() == UserRole.STAFF) {
                Object staffId = detail.get("assigned_staff_id");
                if (staffId == null || ((Number) staffId).intValue() != viewer.userId()) {
                    throw new ApiException(403, "Maintenance staff can only inspect issues assigned to them.");
                }
            }
            return detail;
        }
    }

    public static Map<String, Object> confirmImpact(int issueId, AuthContext student) throws SQLException {
        if (student.role() != UserRole.STUDENT) {
            throw new ApiException(403, "Only students can confirm shared impact.");
        }
        try (Connection conn = DbManager.getConnection()) {
            Map<String, Object> issue = fetchIssueRowOr404(conn, issueId);
            if ("RESOLVED".equals(issue.get("status")) || issue.get("merged_into_id") != null) {
                throw new ApiException(409, "Cannot confirm impact on a resolved or merged issue.");
            }

            boolean alreadyConfirmed = exists(conn,
                    "SELECT 1 FROM issue_impacts WHERE issue_id = ? AND user_id = ?", issueId, student.userId());

            int impactCount = ((Number) issue.get("impact_count")).intValue();
            int hostelId = ((Number) issue.get("hostel_id")).intValue();
            double severityWeight = ((Number) issue.get("severity_weight")).doubleValue();
            Timestamp createdAt = (Timestamp) issue.get("created_at");
            ScoringService.EffectiveConfig cfg = ScoringService.getEffectiveConfig(conn, hostelId);

            if (!alreadyConfirmed) {
                conn.setAutoCommit(false);
                try {
                    try (PreparedStatement ps = conn.prepareStatement(
                            "INSERT INTO issue_impacts (issue_id, user_id) VALUES (?, ?)")) {
                        ps.setInt(1, issueId);
                        ps.setInt(2, student.userId());
                        ps.executeUpdate();
                    }
                    impactCount += 1;
                    Map<String, Object> score = ScoringService.computeScoreBreakdown(
                            impactCount, severityWeight, createdAt.toInstant(), cfg.ageMultiplierPerHour(), Instant.now());
                    double newCached = ((Number) score.get("total_score")).doubleValue();

                    try (PreparedStatement upd = conn.prepareStatement(
                            "UPDATE issues SET impact_count = ?, cached_score = ? WHERE id = ?")) {
                        upd.setInt(1, impactCount);
                        upd.setDouble(2, newCached);
                        upd.setInt(3, issueId);
                        upd.executeUpdate();
                    }
                    insertAudit(conn, student.userId(), "IMPACT_CONFIRMED", "issue", String.valueOf(issueId),
                            Map.of("new_impact_count", impactCount));
                    conn.commit();

                    Map<String, Object> resp = new LinkedHashMap<>();
                    resp.put("issue_id", issueId);
                    resp.put("impact_count", impactCount);
                    resp.put("already_confirmed", false);
                    resp.put("score", score);
                    return resp;
                } catch (SQLException e) {
                    conn.rollback();
                    throw e;
                } finally {
                    conn.setAutoCommit(true);
                }
            }

            Map<String, Object> score = ScoringService.computeScoreBreakdown(
                    impactCount, severityWeight, createdAt.toInstant(), cfg.ageMultiplierPerHour(), Instant.now());
            Map<String, Object> resp = new LinkedHashMap<>();
            resp.put("issue_id", issueId);
            resp.put("impact_count", impactCount);
            resp.put("already_confirmed", true);
            resp.put("score", score);
            return resp;
        }
    }

    public static Map<String, Object> getPriorityQueue(
            AuthContext warden, Integer hostelId, String statusFilter
    ) throws SQLException {
        requireRole(warden, UserRole.WARDEN);
        try (Connection conn = DbManager.getConnection()) {
            StringBuilder sql = new StringBuilder(baseIssueSelect() + " WHERE i.merged_into_id IS NULL ");
            List<Object> params = new ArrayList<>();
            if (hostelId != null) {
                sql.append("AND i.hostel_id = ? ");
                params.add(hostelId);
            }
            if (statusFilter != null && !statusFilter.isBlank()) {
                IssueStatus st = IssueStatus.fromString(statusFilter);
                sql.append("AND i.status = ? ");
                params.add(st.name());
            } else {
                sql.append("AND i.status <> 'RESOLVED' ");
            }
            List<Map<String, Object>> items = queryIssueSummaries(conn, sql.toString(), params, warden);
            items.sort(Comparator.<Map<String, Object>>comparingDouble(m -> {
                @SuppressWarnings("unchecked")
                Map<String, Object> sc = (Map<String, Object>) m.get("score");
                return ((Number) sc.get("total_score")).doubleValue();
            }).reversed());

            Map<String, Object> resp = new LinkedHashMap<>();
            resp.put("total", items.size());
            resp.put("items", items);
            return resp;
        }
    }

    public static List<Map<String, Object>> listDuplicateSuggestions(AuthContext warden, String statusFilter) throws SQLException {
        requireRole(warden, UserRole.WARDEN);
        String st = (statusFilter == null || statusFilter.isBlank()) ? "PENDING" : statusFilter.trim().toUpperCase();
        try (Connection conn = DbManager.getConnection();
             PreparedStatement ps = conn.prepareStatement(
                     "SELECT ds.id, ds.source_issue_id, s.title AS source_title, s.description AS source_description, " +
                     "ds.suggested_issue_id, t.title AS suggested_title, t.description AS suggested_description, " +
                     "ds.similarity_score, ds.status, ds.created_at " +
                     "FROM duplicate_suggestions ds " +
                     "JOIN issues s ON s.id = ds.source_issue_id " +
                     "JOIN issues t ON t.id = ds.suggested_issue_id " +
                     "WHERE ds.status = ? ORDER BY ds.similarity_score DESC, ds.created_at DESC")) {
            ps.setString(1, st);
            List<Map<String, Object>> out = new ArrayList<>();
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", rs.getInt("id"));
                    m.put("source_issue_id", rs.getInt("source_issue_id"));
                    m.put("source_title", rs.getString("source_title"));
                    m.put("source_description", rs.getString("source_description"));
                    m.put("suggested_issue_id", rs.getInt("suggested_issue_id"));
                    m.put("suggested_title", rs.getString("suggested_title"));
                    m.put("suggested_description", rs.getString("suggested_description"));
                    m.put("similarity_score", rs.getDouble("similarity_score"));
                    m.put("status", rs.getString("status"));
                    m.put("created_at", rs.getTimestamp("created_at"));
                    out.add(m);
                }
            }
            return out;
        }
    }

    public static Map<String, Object> mergeDuplicate(
            int suggestionId, AuthContext warden, Integer targetIssueId, String note
    ) throws SQLException {
        requireRole(warden, UserRole.WARDEN);
        try (Connection conn = DbManager.getConnection()) {
            int sourceId;
            int suggestedId;
            String sugStatus;
            try (PreparedStatement ps = conn.prepareStatement(
                    "SELECT source_issue_id, suggested_issue_id, status FROM duplicate_suggestions WHERE id = ?")) {
                ps.setInt(1, suggestionId);
                try (ResultSet rs = ps.executeQuery()) {
                    if (!rs.next()) {
                        throw new ApiException(404, "Duplicate suggestion not found.");
                    }
                    sourceId = rs.getInt("source_issue_id");
                    suggestedId = rs.getInt("suggested_issue_id");
                    sugStatus = rs.getString("status");
                }
            }
            if (!"PENDING".equals(sugStatus)) {
                throw new ApiException(409, "Duplicate suggestion already " + sugStatus + ".");
            }

            int parentId = targetIssueId != null ? targetIssueId : suggestedId;
            if (parentId != sourceId && parentId != suggestedId) {
                throw new ApiException(400, "target_issue_id must match one of the two issues in this suggestion.");
            }
            int dupId = (parentId == suggestedId) ? sourceId : suggestedId;

            Map<String, Object> parent = fetchIssueRowOr404(conn, parentId);
            Map<String, Object> duplicate = fetchIssueRowOr404(conn, dupId);
            if (duplicate.get("merged_into_id") != null) {
                throw new ApiException(409, "Duplicate issue has already been merged.");
            }

            conn.setAutoCommit(false);
            try {
                Set<Integer> parentUsers = new HashSet<>();
                try (PreparedStatement ps = conn.prepareStatement("SELECT user_id FROM issue_impacts WHERE issue_id = ?")) {
                    ps.setInt(1, parentId);
                    try (ResultSet rs = ps.executeQuery()) {
                        while (rs.next()) parentUsers.add(rs.getInt(1));
                    }
                }

                int transferred = 0;
                try (PreparedStatement ps = conn.prepareStatement("SELECT user_id FROM issue_impacts WHERE issue_id = ?")) {
                    ps.setInt(1, dupId);
                    try (ResultSet rs = ps.executeQuery()) {
                        while (rs.next()) {
                            int uid = rs.getInt(1);
                            if (!parentUsers.contains(uid)) {
                                try (PreparedStatement ins = conn.prepareStatement(
                                        "INSERT INTO issue_impacts (issue_id, user_id) VALUES (?, ?)")) {
                                    ins.setInt(1, parentId);
                                    ins.setInt(2, uid);
                                    ins.executeUpdate();
                                }
                                parentUsers.add(uid);
                                transferred++;
                            }
                        }
                    }
                }

                int newImpact = parentUsers.size();
                int hostelId = ((Number) parent.get("hostel_id")).intValue();
                double sev = ((Number) parent.get("severity_weight")).doubleValue();
                Timestamp createdAt = (Timestamp) parent.get("created_at");
                ScoringService.EffectiveConfig cfg = ScoringService.getEffectiveConfig(conn, hostelId);
                double newScore = ((Number) ScoringService.computeScoreBreakdown(
                        newImpact, sev, createdAt.toInstant(), cfg.ageMultiplierPerHour(), Instant.now()).get("total_score")).doubleValue();

                try (PreparedStatement updParent = conn.prepareStatement(
                        "UPDATE issues SET impact_count = ?, cached_score = ? WHERE id = ?")) {
                    updParent.setInt(1, newImpact);
                    updParent.setDouble(2, newScore);
                    updParent.setInt(3, parentId);
                    updParent.executeUpdate();
                }

                String prevDupStatus = String.valueOf(duplicate.get("status"));
                try (PreparedStatement updDup = conn.prepareStatement(
                        "UPDATE issues SET merged_into_id = ?, status = 'RESOLVED', resolved_at = CURRENT_TIMESTAMP WHERE id = ?")) {
                    updDup.setInt(1, parentId);
                    updDup.setInt(2, dupId);
                    updDup.executeUpdate();
                }

                try (PreparedStatement updSug = conn.prepareStatement(
                        "UPDATE duplicate_suggestions SET status = 'ACCEPTED', reviewed_by_id = ?, reviewed_at = CURRENT_TIMESTAMP WHERE id = ?")) {
                    updSug.setInt(1, warden.userId());
                    updSug.setInt(2, suggestionId);
                    updSug.executeUpdate();
                }

                String mergeNote = (note != null && !note.isBlank())
                        ? note
                        : "Merged as duplicate into Issue #" + parentId + " (+" + transferred + " impact).";
                insertHistory(conn, dupId, prevDupStatus, "RESOLVED", warden.userId(), mergeNote);
                insertAudit(conn, warden.userId(), "DUPLICATE_MERGED", "issue", String.valueOf(dupId),
                        Map.of("merged_into_id", parentId, "transferred_impacts", transferred));
                insertNotification(conn, ((Number) duplicate.get("reporter_id")).intValue(), parentId,
                        "ISSUE_MERGED",
                        "Issue #" + dupId + " merged into #" + parentId,
                        "Your report was consolidated with Issue #" + parentId + " ('" + parent.get("title") + "').");

                conn.commit();
            } catch (Exception e) {
                conn.rollback();
                throw e;
            } finally {
                conn.setAutoCommit(true);
            }

            return fetchIssueDetail(conn, parentId, warden);
        }
    }

    public static Map<String, Object> dismissDuplicate(int suggestionId, AuthContext warden) throws SQLException {
        requireRole(warden, UserRole.WARDEN);
        try (Connection conn = DbManager.getConnection()) {
            try (PreparedStatement ps = conn.prepareStatement("SELECT status FROM duplicate_suggestions WHERE id = ?")) {
                ps.setInt(1, suggestionId);
                try (ResultSet rs = ps.executeQuery()) {
                    if (!rs.next()) throw new ApiException(404, "Duplicate suggestion not found.");
                    if (!"PENDING".equals(rs.getString(1))) {
                        throw new ApiException(409, "Duplicate suggestion already " + rs.getString(1) + ".");
                    }
                }
            }
            try (PreparedStatement upd = conn.prepareStatement(
                    "UPDATE duplicate_suggestions SET status = 'DISMISSED', reviewed_by_id = ?, reviewed_at = CURRENT_TIMESTAMP WHERE id = ?")) {
                upd.setInt(1, warden.userId());
                upd.setInt(2, suggestionId);
                upd.executeUpdate();
            }
            insertAudit(conn, warden.userId(), "DUPLICATE_DISMISSED", "duplicate_suggestion", String.valueOf(suggestionId), null);
            return Map.of("id", suggestionId, "status", "DISMISSED");
        }
    }

    public static Map<String, Object> moveToReview(int issueId, AuthContext warden, String note) throws SQLException {
        requireRole(warden, UserRole.WARDEN);
        try (Connection conn = DbManager.getConnection()) {
            Map<String, Object> issue = fetchIssueRowOr404(conn, issueId);
            IssueStatus current = IssueStatus.fromString(String.valueOf(issue.get("status")));
            assertTransition(current, IssueStatus.IN_REVIEW);

            conn.setAutoCommit(false);
            try {
                try (PreparedStatement upd = conn.prepareStatement("UPDATE issues SET status = 'IN_REVIEW' WHERE id = ?")) {
                    upd.setInt(1, issueId);
                    upd.executeUpdate();
                }
                insertHistory(conn, issueId, current.name(), "IN_REVIEW", warden.userId(),
                        note != null && !note.isBlank() ? note : "Warden moved issue into triage review.");
                insertAudit(conn, warden.userId(), "ISSUE_IN_REVIEW", "issue", String.valueOf(issueId), null);
                conn.commit();
            } catch (Exception e) {
                conn.rollback();
                throw e;
            } finally {
                conn.setAutoCommit(true);
            }
            return fetchIssueDetail(conn, issueId, warden);
        }
    }

    public static Map<String, Object> assignStaff(int issueId, int staffId, AuthContext warden, String note) throws SQLException {
        requireRole(warden, UserRole.WARDEN);
        try (Connection conn = DbManager.getConnection()) {
            Map<String, Object> issue = fetchIssueRowOr404(conn, issueId);
            IssueStatus current = IssueStatus.fromString(String.valueOf(issue.get("status")));
            assertTransition(current, IssueStatus.ASSIGNED);

            String staffName;
            try (PreparedStatement ps = conn.prepareStatement(
                    "SELECT full_name FROM users WHERE id = ? AND role = 'STAFF' AND is_active = TRUE")) {
                ps.setInt(1, staffId);
                try (ResultSet rs = ps.executeQuery()) {
                    if (!rs.next()) {
                        throw new ApiException(400, "Assigned user must be an active maintenance staff member.");
                    }
                    staffName = rs.getString("full_name");
                }
            }

            conn.setAutoCommit(false);
            try {
                try (PreparedStatement upd = conn.prepareStatement(
                        "UPDATE issues SET assigned_staff_id = ?, assigned_at = CURRENT_TIMESTAMP, status = 'ASSIGNED' WHERE id = ?")) {
                    upd.setInt(1, staffId);
                    upd.setInt(2, issueId);
                    upd.executeUpdate();
                }
                insertHistory(conn, issueId, current.name(), "ASSIGNED", warden.userId(),
                        note != null && !note.isBlank() ? note : "Assigned to " + staffName + ".");
                insertAudit(conn, warden.userId(), "ISSUE_ASSIGNED", "issue", String.valueOf(issueId),
                        Map.of("staff_id", staffId));
                insertNotification(conn, staffId, issueId, "ISSUE_ASSIGNED",
                        "Assigned Ticket #" + issueId,
                        issue.get("block_name") + " Floor " + issue.get("floor") +
                                " (" + issue.get("room_or_location") + "): " + issue.get("title"));
                conn.commit();
            } catch (Exception e) {
                conn.rollback();
                throw e;
            } finally {
                conn.setAutoCommit(true);
            }
            return fetchIssueDetail(conn, issueId, warden);
        }
    }

    public static List<Map<String, Object>> listAssignedTickets(AuthContext staff) throws SQLException {
        requireRole(staff, UserRole.STAFF);
        try (Connection conn = DbManager.getConnection()) {
            String sql = baseIssueSelect() +
                    " WHERE i.assigned_staff_id = ? AND i.merged_into_id IS NULL " +
                    "ORDER BY i.cached_score DESC, i.assigned_at DESC";
            return queryIssueSummaries(conn, sql, List.of(staff.userId()), staff);
        }
    }

    public static Map<String, Object> startWork(int issueId, AuthContext staff, String note) throws SQLException {
        requireRole(staff, UserRole.STAFF);
        try (Connection conn = DbManager.getConnection()) {
            Map<String, Object> issue = fetchIssueRowOr404(conn, issueId);
            assertAssignedStaff(issue, staff);
            IssueStatus current = IssueStatus.fromString(String.valueOf(issue.get("status")));
            assertTransition(current, IssueStatus.IN_PROGRESS);

            conn.setAutoCommit(false);
            try {
                try (PreparedStatement upd = conn.prepareStatement("UPDATE issues SET status = 'IN_PROGRESS' WHERE id = ?")) {
                    upd.setInt(1, issueId);
                    upd.executeUpdate();
                }
                insertHistory(conn, issueId, current.name(), "IN_PROGRESS", staff.userId(),
                        note != null && !note.isBlank() ? note : "Maintenance staff started on-site repair.");
                insertAudit(conn, staff.userId(), "REPAIR_STARTED", "issue", String.valueOf(issueId), null);
                insertNotification(conn, ((Number) issue.get("reporter_id")).intValue(), issueId,
                        "REPAIR_STARTED",
                        "Repair started on Issue #" + issueId,
                        "Maintenance team is now working on '" + issue.get("title") + "'.");
                conn.commit();
            } catch (Exception e) {
                conn.rollback();
                throw e;
            } finally {
                conn.setAutoCommit(true);
            }
            return fetchIssueDetail(conn, issueId, staff);
        }
    }

    public static Map<String, Object> uploadEvidence(
            int issueId, AuthContext staff, String notes,
            String fileName, String mimeType, byte[] fileBytes
    ) throws SQLException {
        requireRole(staff, UserRole.STAFF);
        if (notes == null || notes.trim().length() < 3) {
            throw new ApiException(400, "Repair notes (at least 3 characters) are required.");
        }
        try (Connection conn = DbManager.getConnection()) {
            Map<String, Object> issue = fetchIssueRowOr404(conn, issueId);
            assertAssignedStaff(issue, staff);
            String st = String.valueOf(issue.get("status"));
            if (!"ASSIGNED".equals(st) && !"IN_PROGRESS".equals(st)) {
                throw new ApiException(409, "Evidence can only be added while issue is ASSIGNED or IN_PROGRESS.");
            }

            StorageService.StoredFile stored = (fileBytes != null && fileBytes.length > 0)
                    ? StorageService.backend().save(issueId, fileName, mimeType, fileBytes)
                    : null;

            int evidenceId;
            try (PreparedStatement ins = conn.prepareStatement(
                    "INSERT INTO issue_evidence (issue_id, uploaded_by_id, notes, file_path, file_name, mime_type, file_size) " +
                    "VALUES (?, ?, ?, ?, ?, ?, ?)",
                    Statement.RETURN_GENERATED_KEYS)) {
                ins.setInt(1, issueId);
                ins.setInt(2, staff.userId());
                ins.setString(3, notes.trim());
                if (stored != null) {
                    ins.setString(4, stored.storageKey());
                    ins.setString(5, stored.fileName());
                    ins.setString(6, stored.mimeType());
                    ins.setInt(7, stored.fileSize());
                } else {
                    ins.setNull(4, Types.VARCHAR);
                    ins.setNull(5, Types.VARCHAR);
                    ins.setNull(6, Types.VARCHAR);
                    ins.setNull(7, Types.INTEGER);
                }
                ins.executeUpdate();
                try (ResultSet keys = ins.getGeneratedKeys()) {
                    keys.next();
                    evidenceId = keys.getInt(1);
                }
            }

            insertAudit(conn, staff.userId(), "EVIDENCE_UPLOADED", "issue", String.valueOf(issueId),
                    Map.of("has_file", stored != null));

            try (PreparedStatement ps = conn.prepareStatement(
                    "SELECT id, issue_id, uploaded_by_id, notes, file_name, mime_type, file_size, created_at " +
                    "FROM issue_evidence WHERE id = ?")) {
                ps.setInt(1, evidenceId);
                try (ResultSet rs = ps.executeQuery()) {
                    rs.next();
                    return mapEvidenceRow(rs);
                }
            }
        }
    }

    public static Map<String, Object> completeForVerification(int issueId, AuthContext staff, String note) throws SQLException {
        requireRole(staff, UserRole.STAFF);
        try (Connection conn = DbManager.getConnection()) {
            Map<String, Object> issue = fetchIssueRowOr404(conn, issueId);
            assertAssignedStaff(issue, staff);
            IssueStatus current = IssueStatus.fromString(String.valueOf(issue.get("status")));
            assertTransition(current, IssueStatus.AWAITING_VERIFICATION);

            if (!exists(conn, "SELECT 1 FROM issue_evidence WHERE issue_id = ?", issueId)) {
                throw new ApiException(400,
                        "Repair evidence (notes and/or photo/document) must be attached before requesting student verification.");
            }

            conn.setAutoCommit(false);
            try {
                try (PreparedStatement upd = conn.prepareStatement(
                        "UPDATE issues SET status = 'AWAITING_VERIFICATION' WHERE id = ?")) {
                    upd.setInt(1, issueId);
                    upd.executeUpdate();
                }
                insertHistory(conn, issueId, current.name(), "AWAITING_VERIFICATION", staff.userId(),
                        note != null && !note.isBlank() ? note : "Repair completed; awaiting student verification.");
                insertAudit(conn, staff.userId(), "VERIFICATION_REQUESTED", "issue", String.valueOf(issueId), null);

                try (PreparedStatement ps = conn.prepareStatement("SELECT user_id FROM issue_impacts WHERE issue_id = ?")) {
                    ps.setInt(1, issueId);
                    try (ResultSet rs = ps.executeQuery()) {
                        while (rs.next()) {
                            insertNotification(conn, rs.getInt(1), issueId, "VERIFICATION_REQUESTED",
                                    "Please verify fix for Issue #" + issueId,
                                    "Maintenance marked '" + issue.get("title") + "' fixed. Confirm or reopen.");
                        }
                    }
                }
                conn.commit();
            } catch (Exception e) {
                conn.rollback();
                throw e;
            } finally {
                conn.setAutoCommit(true);
            }
            return fetchIssueDetail(conn, issueId, staff);
        }
    }

    public static Map<String, Object> verifyOrReopen(
            int issueId, AuthContext student, boolean isConfirmed, String feedback
    ) throws SQLException {
        requireRole(student, UserRole.STUDENT);
        try (Connection conn = DbManager.getConnection()) {
            Map<String, Object> issue = fetchIssueRowOr404(conn, issueId);
            if (!"AWAITING_VERIFICATION".equals(issue.get("status"))) {
                throw new ApiException(409, "Issue is not currently awaiting student verification.");
            }
            int reporterId = ((Number) issue.get("reporter_id")).intValue();
            boolean isParticipant = reporterId == student.userId()
                    || exists(conn, "SELECT 1 FROM issue_impacts WHERE issue_id = ? AND user_id = ?", issueId, student.userId());
            if (!isParticipant) {
                throw new ApiException(403, "Only the reporter or an affected student can verify this fix.");
            }
            if (!isConfirmed && (feedback == null || feedback.trim().length() < 5)) {
                throw new ApiException(400, "Feedback (at least 5 characters) is required when flagging an incomplete fix.");
            }

            String target = isConfirmed ? "RESOLVED" : "REOPENED";
            conn.setAutoCommit(false);
            try {
                try (PreparedStatement ins = conn.prepareStatement(
                        "INSERT INTO issue_verifications (issue_id, user_id, is_confirmed, feedback) VALUES (?, ?, ?, ?)")) {
                    ins.setInt(1, issueId);
                    ins.setInt(2, student.userId());
                    ins.setBoolean(3, isConfirmed);
                    if (feedback != null && !feedback.isBlank()) ins.setString(4, feedback.trim());
                    else ins.setNull(4, Types.VARCHAR);
                    ins.executeUpdate();
                }

                if (isConfirmed) {
                    try (PreparedStatement upd = conn.prepareStatement(
                            "UPDATE issues SET status = 'RESOLVED', resolved_at = CURRENT_TIMESTAMP WHERE id = ?")) {
                        upd.setInt(1, issueId);
                        upd.executeUpdate();
                    }
                } else {
                    try (PreparedStatement upd = conn.prepareStatement(
                            "UPDATE issues SET status = 'REOPENED', reopen_count = reopen_count + 1, resolved_at = NULL WHERE id = ?")) {
                        upd.setInt(1, issueId);
                        upd.executeUpdate();
                    }
                }

                String note = (feedback != null && !feedback.isBlank())
                        ? feedback.trim()
                        : (isConfirmed ? "Student confirmed fix." : "Student flagged incomplete.");
                insertHistory(conn, issueId, "AWAITING_VERIFICATION", target, student.userId(), note);
                insertAudit(conn, student.userId(), isConfirmed ? "ISSUE_RESOLVED" : "ISSUE_REOPENED",
                        "issue", String.valueOf(issueId), Map.of("is_confirmed", isConfirmed));

                if (!isConfirmed) {
                    notifyHostelWardens(conn, ((Number) issue.get("hostel_id")).intValue(), issueId,
                            "ISSUE_REOPENED",
                            "Issue #" + issueId + " Reopened",
                            "Student flagged '" + issue.get("title") + "' as incomplete: " + note);
                } else if (issue.get("assigned_staff_id") != null) {
                    insertNotification(conn, ((Number) issue.get("assigned_staff_id")).intValue(), issueId,
                            "ISSUE_RESOLVED",
                            "Issue #" + issueId + " Verified & Closed",
                            "Student confirmed repair for '" + issue.get("title") + "'.");
                }
                conn.commit();
            } catch (Exception e) {
                conn.rollback();
                throw e;
            } finally {
                conn.setAutoCommit(true);
            }
            return fetchIssueDetail(conn, issueId, student);
        }
    }

    public static Map<String, Object> updateCategoryWeight(int categoryId, AuthContext warden, Map<String, Object> body) throws SQLException {
        requireRole(warden, UserRole.WARDEN);
        Double weight = JsonUtil.dbl(body, "severity_weight");
        if (weight == null || weight <= 0 || weight > 100) {
            throw new ApiException(400, "severity_weight must be between 0 (exclusive) and 100.");
        }
        String description = JsonUtil.str(body, "description");
        Boolean isActive = JsonUtil.bool(body, "is_active");

        try (Connection conn = DbManager.getConnection()) {
            if (!exists(conn, "SELECT 1 FROM categories WHERE id = ?", categoryId)) {
                throw new ApiException(404, "Category not found.");
            }
            conn.setAutoCommit(false);
            try {
                try (PreparedStatement upd = conn.prepareStatement(
                        "UPDATE categories SET severity_weight = ?, description = COALESCE(?, description), " +
                        "is_active = COALESCE(?, is_active) WHERE id = ?")) {
                    upd.setDouble(1, weight);
                    if (description != null) upd.setString(2, description); else upd.setNull(2, Types.VARCHAR);
                    if (isActive != null) upd.setBoolean(3, isActive); else upd.setNull(3, Types.BOOLEAN);
                    upd.setInt(4, categoryId);
                    upd.executeUpdate();
                }

                // Refresh cached_score for active issues in this category
                try (PreparedStatement sel = conn.prepareStatement(
                        "SELECT id, hostel_id, impact_count, created_at FROM issues " +
                        "WHERE category_id = ? AND status <> 'RESOLVED' AND merged_into_id IS NULL")) {
                    sel.setInt(1, categoryId);
                    try (ResultSet rs = sel.executeQuery()) {
                        while (rs.next()) {
                            int iid = rs.getInt("id");
                            int hid = rs.getInt("hostel_id");
                            int imp = rs.getInt("impact_count");
                            Timestamp cr = rs.getTimestamp("created_at");
                            double mult = ScoringService.getEffectiveConfig(conn, hid).ageMultiplierPerHour();
                            double sc = ((Number) ScoringService.computeScoreBreakdown(
                                    imp, weight, cr.toInstant(), mult, Instant.now()).get("total_score")).doubleValue();
                            try (PreparedStatement up = conn.prepareStatement("UPDATE issues SET cached_score = ? WHERE id = ?")) {
                                up.setDouble(1, sc);
                                up.setInt(2, iid);
                                up.executeUpdate();
                            }
                        }
                    }
                }

                insertAudit(conn, warden.userId(), "CATEGORY_WEIGHT_UPDATED", "category", String.valueOf(categoryId),
                        Map.of("severity_weight", weight));
                conn.commit();
            } catch (Exception e) {
                conn.rollback();
                throw e;
            } finally {
                conn.setAutoCommit(true);
            }
            return MetaService.getCategoryById(conn, categoryId);
        }
    }

    public static Map<String, Object> getScoringConfig(AuthContext warden, Integer hostelId) throws SQLException {
        requireRole(warden, UserRole.WARDEN);
        try (Connection conn = DbManager.getConnection()) {
            ScoringService.EffectiveConfig cfg = ScoringService.getEffectiveConfig(conn, hostelId);
            Map<String, Object> out = new LinkedHashMap<>();
            out.put("hostel_id", hostelId);
            out.put("age_multiplier_per_hour", cfg.ageMultiplierPerHour());
            out.put("duplicate_similarity_threshold", cfg.duplicateSimilarityThreshold());
            return out;
        }
    }

    public static Map<String, Object> updateScoringConfig(AuthContext warden, Map<String, Object> body) throws SQLException {
        requireRole(warden, UserRole.WARDEN);
        Integer hostelId = JsonUtil.integer(body, "hostel_id");
        Double ageMult = JsonUtil.dbl(body, "age_multiplier_per_hour");
        Double dupThresh = JsonUtil.dbl(body, "duplicate_similarity_threshold");
        if (ageMult != null && (ageMult < 0 || ageMult > 50)) {
            throw new ApiException(400, "age_multiplier_per_hour must be in [0, 50].");
        }
        if (dupThresh != null && (dupThresh < 0.05 || dupThresh > 0.95)) {
            throw new ApiException(400, "duplicate_similarity_threshold must be in [0.05, 0.95].");
        }

        try (Connection conn = DbManager.getConnection()) {
            Integer existingId = null;
            String findSql = hostelId != null
                    ? "SELECT id FROM scoring_configs WHERE hostel_id = ?"
                    : "SELECT id FROM scoring_configs WHERE hostel_id IS NULL";
            try (PreparedStatement ps = conn.prepareStatement(findSql)) {
                if (hostelId != null) ps.setInt(1, hostelId);
                try (ResultSet rs = ps.executeQuery()) {
                    if (rs.next()) existingId = rs.getInt(1);
                }
            }
            if (existingId == null) {
                try (PreparedStatement ins = conn.prepareStatement(
                        "INSERT INTO scoring_configs (hostel_id, age_multiplier_per_hour, duplicate_similarity_threshold, updated_by_id) " +
                        "VALUES (?, ?, ?, ?)")) {
                    if (hostelId != null) ins.setInt(1, hostelId); else ins.setNull(1, Types.INTEGER);
                    ins.setDouble(2, ageMult != null ? ageMult : ScoringService.DEFAULT_AGE_MULTIPLIER);
                    ins.setDouble(3, dupThresh != null ? dupThresh : ScoringService.DEFAULT_DUPLICATE_THRESHOLD);
                    ins.setInt(4, warden.userId());
                    ins.executeUpdate();
                }
            } else {
                try (PreparedStatement upd = conn.prepareStatement(
                        "UPDATE scoring_configs SET age_multiplier_per_hour = COALESCE(?, age_multiplier_per_hour), " +
                        "duplicate_similarity_threshold = COALESCE(?, duplicate_similarity_threshold), updated_by_id = ? WHERE id = ?")) {
                    if (ageMult != null) upd.setDouble(1, ageMult); else upd.setNull(1, Types.DOUBLE);
                    if (dupThresh != null) upd.setDouble(2, dupThresh); else upd.setNull(2, Types.DOUBLE);
                    upd.setInt(3, warden.userId());
                    upd.setInt(4, existingId);
                    upd.executeUpdate();
                }
            }
            return getScoringConfig(warden, hostelId);
        }
    }

    public static Map<String, Object> downloadEvidence(int evidenceId) throws SQLException {
        try (Connection conn = DbManager.getConnection();
             PreparedStatement ps = conn.prepareStatement(
                     "SELECT file_path, file_name, mime_type FROM issue_evidence WHERE id = ?")) {
            ps.setInt(1, evidenceId);
            try (ResultSet rs = ps.executeQuery()) {
                if (!rs.next() || rs.getString("file_path") == null) {
                    throw new ApiException(404, "Evidence file not found.");
                }
                byte[] bytes = StorageService.backend().read(rs.getString("file_path"));
                Map<String, Object> out = new LinkedHashMap<>();
                out.put("file_name", rs.getString("file_name"));
                out.put("mime_type", rs.getString("mime_type"));
                out.put("bytes", bytes);
                return out;
            }
        }
    }

    public static List<Map<String, Object>> listNotifications(AuthContext user) throws SQLException {
        try (Connection conn = DbManager.getConnection();
             PreparedStatement ps = conn.prepareStatement(
                     "SELECT id, issue_id, event_type, title, message, is_read, created_at " +
                     "FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50")) {
            ps.setInt(1, user.userId());
            List<Map<String, Object>> out = new ArrayList<>();
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Map<String, Object> n = new LinkedHashMap<>();
                    n.put("id", rs.getInt("id"));
                    n.put("issue_id", rs.getObject("issue_id") != null ? rs.getInt("issue_id") : null);
                    n.put("event_type", rs.getString("event_type"));
                    n.put("title", rs.getString("title"));
                    n.put("message", rs.getString("message"));
                    n.put("is_read", rs.getBoolean("is_read"));
                    n.put("created_at", rs.getTimestamp("created_at"));
                    out.add(n);
                }
            }
            return out;
        }
    }

    public static Map<String, Object> markNotificationRead(int notifId, AuthContext user) throws SQLException {
        try (Connection conn = DbManager.getConnection()) {
            try (PreparedStatement upd = conn.prepareStatement(
                    "UPDATE notifications SET is_read = TRUE WHERE id = ? AND user_id = ?")) {
                upd.setInt(1, notifId);
                upd.setInt(2, user.userId());
                if (upd.executeUpdate() == 0) {
                    throw new ApiException(404, "Notification not found.");
                }
            }
            try (PreparedStatement ps = conn.prepareStatement(
                    "SELECT id, issue_id, event_type, title, message, is_read, created_at FROM notifications WHERE id = ?")) {
                ps.setInt(1, notifId);
                try (ResultSet rs = ps.executeQuery()) {
                    rs.next();
                    Map<String, Object> n = new LinkedHashMap<>();
                    n.put("id", rs.getInt("id"));
                    n.put("issue_id", rs.getObject("issue_id") != null ? rs.getInt("issue_id") : null);
                    n.put("event_type", rs.getString("event_type"));
                    n.put("title", rs.getString("title"));
                    n.put("message", rs.getString("message"));
                    n.put("is_read", rs.getBoolean("is_read"));
                    n.put("created_at", rs.getTimestamp("created_at"));
                    return n;
                }
            }
        }
    }

    // --- Helpers ---

    private static String baseIssueSelect() {
        return "SELECT i.*, h.name AS hostel_name, b.name AS block_name, c.name AS category_name, " +
                "c.severity_weight, rep.full_name AS reporter_full_name, stf.full_name AS staff_full_name " +
                "FROM issues i " +
                "JOIN hostels h ON h.id = i.hostel_id " +
                "JOIN blocks b ON b.id = i.block_id " +
                "JOIN categories c ON c.id = i.category_id " +
                "JOIN users rep ON rep.id = i.reporter_id " +
                "LEFT JOIN users stf ON stf.id = i.assigned_staff_id ";
    }

    private static List<Map<String, Object>> queryIssueSummaries(
            Connection conn, String sql, List<Object> params, AuthContext viewer
    ) throws SQLException {
        List<Map<String, Object>> out = new ArrayList<>();
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            for (int i = 0; i < params.size(); i++) {
                ps.setObject(i + 1, params.get(i));
            }
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    out.add(serializeSummaryRow(conn, rs, viewer));
                }
            }
        }
        return out;
    }

    private static Map<String, Object> fetchIssueRowOr404(Connection conn, int issueId) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement(baseIssueSelect() + " WHERE i.id = ?")) {
            ps.setInt(1, issueId);
            try (ResultSet rs = ps.executeQuery()) {
                if (!rs.next()) {
                    throw new ApiException(404, "Issue not found.");
                }
                Map<String, Object> row = new LinkedHashMap<>();
                row.put("id", rs.getInt("id"));
                row.put("hostel_id", rs.getInt("hostel_id"));
                row.put("hostel_name", rs.getString("hostel_name"));
                row.put("block_id", rs.getInt("block_id"));
                row.put("block_name", rs.getString("block_name"));
                row.put("floor", rs.getInt("floor"));
                row.put("room_or_location", rs.getString("room_or_location"));
                row.put("category_id", rs.getInt("category_id"));
                row.put("category_name", rs.getString("category_name"));
                row.put("severity_weight", rs.getDouble("severity_weight"));
                row.put("reporter_id", rs.getInt("reporter_id"));
                row.put("reporter_full_name", rs.getString("reporter_full_name"));
                row.put("assigned_staff_id", rs.getObject("assigned_staff_id") != null ? rs.getInt("assigned_staff_id") : null);
                row.put("staff_full_name", rs.getString("staff_full_name"));
                row.put("title", rs.getString("title"));
                row.put("description", rs.getString("description"));
                row.put("status", rs.getString("status"));
                row.put("merged_into_id", rs.getObject("merged_into_id") != null ? rs.getInt("merged_into_id") : null);
                row.put("impact_count", rs.getInt("impact_count"));
                row.put("reopen_count", rs.getInt("reopen_count"));
                row.put("created_at", rs.getTimestamp("created_at"));
                row.put("updated_at", rs.getTimestamp("updated_at"));
                row.put("resolved_at", rs.getTimestamp("resolved_at"));
                return row;
            }
        }
    }

    private static Map<String, Object> serializeSummaryRow(Connection conn, ResultSet rs, AuthContext viewer) throws SQLException {
        int issueId = rs.getInt("id");
        int hostelId = rs.getInt("hostel_id");
        int reporterId = rs.getInt("reporter_id");
        int impactCount = rs.getInt("impact_count");
        double severityWeight = rs.getDouble("severity_weight");
        Timestamp createdAt = rs.getTimestamp("created_at");

        double ageMult = ScoringService.getEffectiveConfig(conn, hostelId).ageMultiplierPerHour();
        Map<String, Object> score = ScoringService.computeScoreBreakdown(
                impactCount, severityWeight, createdAt.toInstant(), ageMult, Instant.now());

        boolean isOwn = reporterId == viewer.userId();
        boolean hasImpact = exists(conn, "SELECT 1 FROM issue_impacts WHERE issue_id = ? AND user_id = ?", issueId, viewer.userId());
        String reporterName = (viewer.role() == UserRole.WARDEN || viewer.role() == UserRole.STAFF || isOwn)
                ? rs.getString("reporter_full_name")
                : null;

        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", issueId);
        m.put("hostel_id", hostelId);
        m.put("hostel_name", rs.getString("hostel_name"));
        m.put("block_id", rs.getInt("block_id"));
        m.put("block_name", rs.getString("block_name"));
        m.put("floor", rs.getInt("floor"));
        m.put("room_or_location", rs.getString("room_or_location"));
        m.put("category_id", rs.getInt("category_id"));
        m.put("category_name", rs.getString("category_name"));
        m.put("title", rs.getString("title"));
        m.put("description", rs.getString("description"));
        m.put("status", rs.getString("status"));
        m.put("impact_count", impactCount);
        m.put("score", score);
        m.put("reopen_count", rs.getInt("reopen_count"));
        m.put("assigned_staff_id", rs.getObject("assigned_staff_id") != null ? rs.getInt("assigned_staff_id") : null);
        m.put("assigned_staff_name", rs.getString("staff_full_name"));
        m.put("has_user_impact", hasImpact);
        m.put("is_own_report", isOwn);
        m.put("reporter_name", reporterName);
        m.put("created_at", createdAt);
        m.put("updated_at", rs.getTimestamp("updated_at"));
        m.put("resolved_at", rs.getTimestamp("resolved_at"));
        return m;
    }

    private static Map<String, Object> fetchIssueDetail(Connection conn, int issueId, AuthContext viewer) throws SQLException {
        Map<String, Object> summary;
        Object mergedIntoId;
        try (PreparedStatement ps = conn.prepareStatement(baseIssueSelect() + " WHERE i.id = ?")) {
            ps.setInt(1, issueId);
            try (ResultSet rs = ps.executeQuery()) {
                if (!rs.next()) {
                    throw new ApiException(404, "Issue not found.");
                }
                summary = serializeSummaryRow(conn, rs, viewer);
                mergedIntoId = rs.getObject("merged_into_id") != null ? rs.getInt("merged_into_id") : null;
            }
        }
        summary.put("merged_into_id", mergedIntoId);

        List<Map<String, Object>> evidenceItems = new ArrayList<>();
        try (PreparedStatement ps = conn.prepareStatement(
                "SELECT id, issue_id, uploaded_by_id, notes, file_name, mime_type, file_size, created_at " +
                "FROM issue_evidence WHERE issue_id = ? ORDER BY created_at ASC")) {
            ps.setInt(1, issueId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) evidenceItems.add(mapEvidenceRow(rs));
            }
        }
        summary.put("evidence_items", evidenceItems);

        List<Map<String, Object>> verifications = new ArrayList<>();
        try (PreparedStatement ps = conn.prepareStatement(
                "SELECT id, issue_id, user_id, is_confirmed, feedback, created_at " +
                "FROM issue_verifications WHERE issue_id = ? ORDER BY created_at ASC")) {
            ps.setInt(1, issueId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Map<String, Object> v = new LinkedHashMap<>();
                    v.put("id", rs.getInt("id"));
                    v.put("issue_id", rs.getInt("issue_id"));
                    v.put("user_id", rs.getInt("user_id"));
                    v.put("is_confirmed", rs.getBoolean("is_confirmed"));
                    v.put("feedback", rs.getString("feedback"));
                    v.put("created_at", rs.getTimestamp("created_at"));
                    verifications.add(v);
                }
            }
        }
        summary.put("verifications", verifications);

        List<Map<String, Object>> history = new ArrayList<>();
        try (PreparedStatement ps = conn.prepareStatement(
                "SELECT id, from_status, to_status, changed_by_id, note, created_at " +
                "FROM issue_status_history WHERE issue_id = ? ORDER BY created_at ASC")) {
            ps.setInt(1, issueId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Map<String, Object> h = new LinkedHashMap<>();
                    h.put("id", rs.getInt("id"));
                    h.put("from_status", rs.getString("from_status"));
                    h.put("to_status", rs.getString("to_status"));
                    h.put("changed_by_id", rs.getInt("changed_by_id"));
                    h.put("note", rs.getString("note"));
                    h.put("created_at", rs.getTimestamp("created_at"));
                    history.add(h);
                }
            }
        }
        summary.put("status_history", history);
        return summary;
    }

    private static Map<String, Object> mapEvidenceRow(ResultSet rs) throws SQLException {
        Map<String, Object> e = new LinkedHashMap<>();
        e.put("id", rs.getInt("id"));
        e.put("issue_id", rs.getInt("issue_id"));
        e.put("uploaded_by_id", rs.getInt("uploaded_by_id"));
        e.put("notes", rs.getString("notes"));
        e.put("file_name", rs.getString("file_name"));
        e.put("mime_type", rs.getString("mime_type"));
        e.put("file_size", rs.getObject("file_size") != null ? rs.getInt("file_size") : null);
        e.put("created_at", rs.getTimestamp("created_at"));
        return e;
    }

    private static void assertTransition(IssueStatus from, IssueStatus to) {
        if (!from.canTransitionTo(to)) {
            throw new ApiException(409, "Invalid lifecycle transition from " + from.name() + " to " + to.name() + ".");
        }
    }

    private static void assertAssignedStaff(Map<String, Object> issue, AuthContext staff) {
        Object assigned = issue.get("assigned_staff_id");
        if (assigned == null || ((Number) assigned).intValue() != staff.userId()) {
            throw new ApiException(403, "Only the assigned maintenance staff member can modify this repair.");
        }
    }

    private static void requireRole(AuthContext user, UserRole role) {
        if (user.role() != role) {
            throw new ApiException(403, "Access denied. Required role: " + role.name() + ".");
        }
    }

    private static boolean exists(Connection conn, String sql, Object... params) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            for (int i = 0; i < params.length; i++) ps.setObject(i + 1, params[i]);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next();
            }
        }
    }

    private static void insertHistory(
            Connection conn, int issueId, String fromStatus, String toStatus, int changedById, String note
    ) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement(
                "INSERT INTO issue_status_history (issue_id, from_status, to_status, changed_by_id, note) VALUES (?, ?, ?, ?, ?)")) {
            ps.setInt(1, issueId);
            if (fromStatus != null) ps.setString(2, fromStatus); else ps.setNull(2, Types.VARCHAR);
            ps.setString(3, toStatus);
            ps.setInt(4, changedById);
            if (note != null) ps.setString(5, note); else ps.setNull(5, Types.VARCHAR);
            ps.executeUpdate();
        }
    }

    private static void insertAudit(
            Connection conn, Integer actorId, String action, String entityType, String entityId, Map<String, Object> details
    ) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement(
                "INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, details_json) VALUES (?, ?, ?, ?, ?)")) {
            if (actorId != null) ps.setInt(1, actorId); else ps.setNull(1, Types.INTEGER);
            ps.setString(2, action);
            ps.setString(3, entityType);
            ps.setString(4, entityId);
            if (details != null) ps.setString(5, JsonUtil.toJson(details)); else ps.setNull(5, Types.VARCHAR);
            ps.executeUpdate();
        }
    }

    private static void insertNotification(
            Connection conn, int userId, Integer issueId, String eventType, String title, String message
    ) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement(
                "INSERT INTO notifications (user_id, issue_id, event_type, title, message) VALUES (?, ?, ?, ?, ?)")) {
            ps.setInt(1, userId);
            if (issueId != null) ps.setInt(2, issueId); else ps.setNull(2, Types.INTEGER);
            ps.setString(3, eventType);
            ps.setString(4, title);
            ps.setString(5, message);
            ps.executeUpdate();
        }
    }

    private static void notifyHostelWardens(
            Connection conn, int hostelId, int issueId, String eventType, String title, String message
    ) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement(
                "SELECT id FROM users WHERE role = 'WARDEN' AND is_active = TRUE AND (hostel_id = ? OR hostel_id IS NULL)")) {
            ps.setInt(1, hostelId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    insertNotification(conn, rs.getInt(1), issueId, eventType, title, message);
                }
            }
        }
    }

    private static int reqInt(Map<String, Object> body, String key) {
        Integer val = JsonUtil.integer(body, key);
        if (val == null) throw new ApiException(400, "Missing required integer field: " + key);
        return val;
    }

    private static String reqStr(Map<String, Object> body, String key, int minLen) {
        String val = JsonUtil.str(body, key);
        if (val == null || val.trim().length() < minLen) {
            throw new ApiException(400, "Field '" + key + "' must be at least " + minLen + " characters.");
        }
        return val;
    }
}
