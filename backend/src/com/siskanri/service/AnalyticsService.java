package com.siskanri.service;

import com.siskanri.db.DbManager;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Warden analytics and pilot KPI queries over MySQL.
 */
public final class AnalyticsService {
    private AnalyticsService() {}

    public static Map<String, Object> getOverview(Integer hostelId) throws SQLException {
        try (Connection conn = DbManager.getConnection()) {
            String hostelFilter = hostelId != null ? " AND hostel_id = ? " : "";

            int totalIssues = 0;
            int openQueue = 0;
            int awaitingVerification = 0;
            int resolved = 0;
            int reopened = 0;

            String countsSql =
                    "SELECT COUNT(*) AS total, " +
                    "SUM(CASE WHEN status <> 'RESOLVED' THEN 1 ELSE 0 END) AS open_q, " +
                    "SUM(CASE WHEN status = 'AWAITING_VERIFICATION' THEN 1 ELSE 0 END) AS awaiting_v, " +
                    "SUM(CASE WHEN status = 'RESOLVED' THEN 1 ELSE 0 END) AS resolved_c, " +
                    "SUM(CASE WHEN status = 'REOPENED' OR reopen_count > 0 THEN 1 ELSE 0 END) AS reopened_c, " +
                    "AVG(CASE WHEN status = 'RESOLVED' AND resolved_at IS NOT NULL " +
                    "    THEN TIMESTAMPDIFF(SECOND, created_at, resolved_at) / 3600.0 END) AS mttr_h " +
                    "FROM issues WHERE merged_into_id IS NULL" + hostelFilter;

            Double mttrHours = null;
            try (PreparedStatement ps = conn.prepareStatement(countsSql)) {
                if (hostelId != null) ps.setInt(1, hostelId);
                try (ResultSet rs = ps.executeQuery()) {
                    if (rs.next()) {
                        totalIssues = rs.getInt("total");
                        openQueue = rs.getInt("open_q");
                        awaitingVerification = rs.getInt("awaiting_v");
                        resolved = rs.getInt("resolved_c");
                        reopened = rs.getInt("reopened_c");
                        Object mttrObj = rs.getObject("mttr_h");
                        if (mttrObj != null) {
                            mttrHours = Math.round(((Number) mttrObj).doubleValue() * 100.0) / 100.0;
                        }
                    }
                }
            }

            int dupTotal = 0;
            int dupAccepted = 0;
            try (PreparedStatement ps = conn.prepareStatement(
                    "SELECT COUNT(*) AS total, " +
                    "SUM(CASE WHEN status = 'ACCEPTED' THEN 1 ELSE 0 END) AS acc " +
                    "FROM duplicate_suggestions");
                 ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    dupTotal = rs.getInt("total");
                    dupAccepted = rs.getInt("acc");
                }
            }
            double dupRate = dupTotal > 0 ? Math.round(((double) dupAccepted / dupTotal) * 10000.0) / 10000.0 : 0.0;

            int verConfirmed = 0;
            int verRejected = 0;
            try (PreparedStatement ps = conn.prepareStatement(
                    "SELECT SUM(CASE WHEN is_confirmed = TRUE THEN 1 ELSE 0 END) AS conf, " +
                    "SUM(CASE WHEN is_confirmed = FALSE THEN 1 ELSE 0 END) AS rej " +
                    "FROM issue_verifications");
                 ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    verConfirmed = rs.getInt("conf");
                    verRejected = rs.getInt("rej");
                }
            }
            int verTotal = verConfirmed + verRejected;
            double verRate = verTotal > 0 ? Math.round(((double) verConfirmed / verTotal) * 10000.0) / 10000.0 : 0.0;

            List<Map<String, Object>> catBreakdown = new ArrayList<>();
            String catSql =
                    "SELECT c.id, c.name, " +
                    "COUNT(i.id) AS total_issues, " +
                    "SUM(CASE WHEN i.id IS NOT NULL AND i.status <> 'RESOLVED' THEN 1 ELSE 0 END) AS open_issues, " +
                    "SUM(CASE WHEN i.id IS NOT NULL AND i.status = 'RESOLVED' THEN 1 ELSE 0 END) AS resolved_issues " +
                    "FROM categories c " +
                    "LEFT JOIN issues i ON i.category_id = c.id AND i.merged_into_id IS NULL " +
                    (hostelId != null ? "AND i.hostel_id = ? " : "") +
                    "GROUP BY c.id, c.name ORDER BY c.name ASC";

            try (PreparedStatement ps = conn.prepareStatement(catSql)) {
                if (hostelId != null) ps.setInt(1, hostelId);
                try (ResultSet rs = ps.executeQuery()) {
                    while (rs.next()) {
                        Map<String, Object> item = new LinkedHashMap<>();
                        item.put("category_id", rs.getInt("id"));
                        item.put("category_name", rs.getString("name"));
                        item.put("total_issues", rs.getInt("total_issues"));
                        item.put("open_issues", rs.getInt("open_issues"));
                        item.put("resolved_issues", rs.getInt("resolved_issues"));
                        catBreakdown.add(item);
                    }
                }
            }

            Map<String, Object> out = new LinkedHashMap<>();
            out.put("total_issues", totalIssues);
            out.put("open_queue_count", openQueue);
            out.put("awaiting_verification_count", awaitingVerification);
            out.put("resolved_count", resolved);
            out.put("reopened_count", reopened);
            out.put("mean_time_to_resolution_hours", mttrHours);
            out.put("duplicate_suggestions_total", dupTotal);
            out.put("duplicate_accepted_count", dupAccepted);
            out.put("duplicate_acceptance_rate", dupRate);
            out.put("verification_confirmed_count", verConfirmed);
            out.put("verification_rejected_count", verRejected);
            out.put("verification_pass_rate", verRate);
            out.put("category_breakdown", catBreakdown);
            return out;
        }
    }
}
