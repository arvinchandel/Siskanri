package com.siskanri.repository;

import com.siskanri.domain.*;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/**
 * Native MySQL 8+ DBMS access using Spring JdbcClient for views, stored procedures,
 * FULLTEXT searches, staff workload joins, and CSV analytics aggregations.
 */
@Repository
public class NativeDbmsRepository {
    private final JdbcClient jdbcClient;

    public NativeDbmsRepository(JdbcClient jdbcClient) {
        this.jdbcClient = jdbcClient;
    }

    public record PriorityQueueRow(
            Long id,
            Long campusId,
            String campusShortName,
            Long hostelId,
            String hostelName,
            Long blockId,
            String blockName,
            Integer floor,
            String roomOrLocation,
            Long categoryId,
            String categoryName,
            Double severityWeight,
            Integer slaHours,
            Long reporterId,
            String reporterName,
            Long assignedStaffId,
            String assignedStaffName,
            String title,
            String description,
            String status,
            Integer impactCount,
            Double ageMultiplierPerHour,
            Double ageHours,
            Double totalScore,
            Integer reopenCount,
            Boolean isAnonymousToStaff,
            Instant slaDueAt,
            Boolean isSlaEscalated,
            Double slaRemainingHours,
            Boolean isOverdue,
            Instant createdAt,
            Instant updatedAt,
            Instant resolvedAt
    ) {}

    public List<PriorityQueueRow> queryPriorityQueue(Long campusId, Long hostelId, String statusFilter) {
        StringBuilder sql = new StringBuilder("""
                SELECT id, campus_id, campus_short_name, hostel_id, hostel_name,
                       block_id, block_name, floor, room_or_location, category_id, category_name,
                       severity_weight, sla_hours, reporter_id, reporter_name,
                       assigned_staff_id, assigned_staff_name, title, description, status,
                       impact_count, age_multiplier_per_hour, age_hours, total_score,
                       reopen_count, is_anonymous_to_staff, sla_due_at, is_sla_escalated,
                       sla_remaining_hours, is_overdue, created_at, updated_at, resolved_at
                FROM v_warden_priority_queue
                WHERE 1=1
                """);

        var paramBuilder = new java.util.HashMap<String, Object>();
        if (campusId != null) {
            sql.append(" AND campus_id = :campusId");
            paramBuilder.put("campusId", campusId);
        }
        if (hostelId != null) {
            sql.append(" AND hostel_id = :hostelId");
            paramBuilder.put("hostelId", hostelId);
        }
        if (statusFilter != null && !statusFilter.isBlank() && !"ALL".equalsIgnoreCase(statusFilter)) {
            sql.append(" AND status = :statusFilter");
            paramBuilder.put("statusFilter", statusFilter);
        } else {
            sql.append(" AND status <> 'RESOLVED'");
        }
        sql.append(" ORDER BY total_score DESC, created_at DESC");

        var spec = jdbcClient.sql(sql.toString());
        for (var e : paramBuilder.entrySet()) {
            spec = spec.param(e.getKey(), e.getValue());
        }
        return spec.query((rs, rowNum) -> new PriorityQueueRow(
                rs.getLong("id"),
                rs.getLong("campus_id"),
                rs.getString("campus_short_name"),
                rs.getLong("hostel_id"),
                rs.getString("hostel_name"),
                rs.getLong("block_id"),
                rs.getString("block_name"),
                rs.getInt("floor"),
                rs.getString("room_or_location"),
                rs.getLong("category_id"),
                rs.getString("category_name"),
                rs.getDouble("severity_weight"),
                rs.getInt("sla_hours"),
                rs.getLong("reporter_id"),
                rs.getString("reporter_name"),
                rs.getObject("assigned_staff_id", Long.class),
                rs.getString("assigned_staff_name"),
                rs.getString("title"),
                rs.getString("description"),
                rs.getString("status"),
                rs.getInt("impact_count"),
                rs.getDouble("age_multiplier_per_hour"),
                rs.getDouble("age_hours"),
                rs.getDouble("total_score"),
                rs.getInt("reopen_count"),
                rs.getBoolean("is_anonymous_to_staff"),
                toInstant(rs.getTimestamp("sla_due_at")),
                rs.getBoolean("is_sla_escalated"),
                rs.getDouble("sla_remaining_hours"),
                rs.getInt("is_overdue") == 1,
                toInstant(rs.getTimestamp("created_at")),
                toInstant(rs.getTimestamp("updated_at")),
                toInstant(rs.getTimestamp("resolved_at"))
        )).list();
    }

    /** Calls the MySQL transaction-wrapped stored procedure merge_duplicate_issues. */
    public void callMergeDuplicateIssues(Long sourceIssueId, Long targetIssueId, Long actorId) {
        jdbcClient.sql("SET @siskanri_actor_id = :actorId")
                .param("actorId", actorId)
                .update();
        jdbcClient.sql("CALL merge_duplicate_issues(:sourceId, :targetId)")
                .param("sourceId", sourceIssueId)
                .param("targetId", targetIssueId)
                .update();
    }

    /** Executes MySQL FULLTEXT MATCH(title, description) AGAINST(...) duplicate search. */
    public List<FulltextMatchRow> findFulltextDuplicates(
            Long hostelId, Long categoryId, String searchText, int limit) {
        String sql = """
                SELECT i.id, i.title, i.description, i.status, i.room_or_location,
                       i.impact_count, i.created_at,
                       MATCH(i.title, i.description) AGAINST(:queryText IN NATURAL LANGUAGE MODE) AS relevance
                FROM issues i
                WHERE i.hostel_id = :hostelId
                  AND i.category_id = :categoryId
                  AND i.merged_into_id IS NULL
                  AND i.status NOT IN ('RESOLVED', 'MERGED')
                  AND MATCH(i.title, i.description) AGAINST(:queryText IN NATURAL LANGUAGE MODE) > 0
                ORDER BY relevance DESC
                LIMIT :limit
                """;
        return jdbcClient.sql(sql)
                .param("queryText", searchText)
                .param("hostelId", hostelId)
                .param("categoryId", categoryId)
                .param("limit", limit)
                .query((rs, rowNum) -> new FulltextMatchRow(
                        rs.getLong("id"),
                        rs.getString("title"),
                        rs.getString("description"),
                        IssueStatus.valueOf(rs.getString("status")),
                        rs.getString("room_or_location"),
                        rs.getInt("impact_count"),
                        toInstant(rs.getTimestamp("created_at")),
                        rs.getDouble("relevance")
                ))
                .list();
    }

    public record FulltextMatchRow(
            Long id,
            String title,
            String description,
            IssueStatus status,
            String roomOrLocation,
            Integer impactCount,
            Instant createdAt,
            Double relevance
    ) {}

    /** Feature 1: Staff Workload Indicator via LEFT JOIN + GROUP BY active ticket counts. */
    public List<StaffWorkloadRow> listStaffWithActiveWorkload() {
        String sql = """
                SELECT u.id, u.full_name, u.email, u.campus_id, u.hostel_id,
                       COUNT(i.id) AS active_ticket_count
                FROM users u
                LEFT JOIN issues i
                  ON i.assigned_staff_id = u.id
                 AND i.merged_into_id IS NULL
                 AND i.status IN ('ASSIGNED', 'IN_PROGRESS', 'REOPENED')
                WHERE u.role = 'STAFF' AND u.is_active = TRUE
                GROUP BY u.id, u.full_name, u.email, u.campus_id, u.hostel_id
                ORDER BY active_ticket_count ASC, u.full_name ASC
                """;
        return jdbcClient.sql(sql)
                .query((rs, rowNum) -> new StaffWorkloadRow(
                        rs.getLong("id"),
                        rs.getString("full_name"),
                        rs.getString("email"),
                        rs.getObject("campus_id", Long.class),
                        rs.getObject("hostel_id", Long.class),
                        rs.getInt("active_ticket_count")
                ))
                .list();
    }

    public record StaffWorkloadRow(
            Long id,
            String fullName,
            String email,
            Long campusId,
            Long hostelId,
            Integer activeTicketCount
    ) {}

    /** Feature 4: Warden Monthly CSV aggregation by hostel using MySQL GROUP BY. */
    public List<HostelCsvAggregateRow> aggregateHostelMetrics(Long campusId) {
        StringBuilder sql = new StringBuilder("""
                SELECT cp.short_name AS campus_name,
                       h.name AS hostel_name,
                       COUNT(i.id) AS total_issues,
                       SUM(CASE WHEN i.status = 'RESOLVED' THEN 1 ELSE 0 END) AS resolved_issues,
                       ROUND(AVG(CASE
                           WHEN i.resolved_at IS NOT NULL
                           THEN TIMESTAMPDIFF(SECOND, i.created_at, i.resolved_at) / 3600.0
                       END), 2) AS avg_resolution_hours,
                       ROUND(
                           100.0 * SUM(CASE WHEN i.reopen_count > 0 OR i.status = 'REOPENED' THEN 1 ELSE 0 END)
                           / NULLIF(COUNT(i.id), 0),
                           2
                       ) AS reopen_rate_pct
                FROM hostels h
                JOIN campuses cp ON cp.id = h.campus_id
                LEFT JOIN issues i ON i.hostel_id = h.id AND i.merged_into_id IS NULL
                WHERE 1=1
                """);
        if (campusId != null) {
            sql.append(" AND h.campus_id = :campusId");
        }
        sql.append(" GROUP BY cp.short_name, h.id, h.name ORDER BY cp.short_name ASC, h.name ASC");

        var spec = jdbcClient.sql(sql.toString());
        if (campusId != null) {
            spec = spec.param("campusId", campusId);
        }
        return spec.query((rs, rowNum) -> new HostelCsvAggregateRow(
                rs.getString("campus_name"),
                rs.getString("hostel_name"),
                rs.getLong("total_issues"),
                rs.getLong("resolved_issues"),
                rs.getObject("avg_resolution_hours") == null ? 0.0 : rs.getDouble("avg_resolution_hours"),
                rs.getObject("reopen_rate_pct") == null ? 0.0 : rs.getDouble("reopen_rate_pct")
        )).list();
    }

    public record HostelCsvAggregateRow(
            String campusName,
            String hostelName,
            Long totalIssues,
            Long resolvedIssues,
            Double avgResolutionHours,
            Double reopenRatePct
    ) {}

    public void setAuditActor(Long actorId) {
        jdbcClient.sql("SET @siskanri_actor_id = :actorId")
                .param("actorId", actorId)
                .update();
    }

    private static Instant toInstant(Timestamp ts) {
        return ts == null ? null : ts.toInstant();
    }
}
