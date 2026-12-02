package com.siskanri.service;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Explainable Community Impact Scoring Engine: Score = (I * S) + A.
 */
public final class ScoringService {
    public static final double DEFAULT_AGE_MULTIPLIER = 0.25;
    public static final double DEFAULT_DUPLICATE_THRESHOLD = 0.35;

    private ScoringService() {}

    public record EffectiveConfig(double ageMultiplierPerHour, double duplicateSimilarityThreshold) {}

    public static EffectiveConfig getEffectiveConfig(Connection conn, Integer hostelId) throws SQLException {
        if (hostelId != null) {
            try (PreparedStatement ps = conn.prepareStatement(
                    "SELECT age_multiplier_per_hour, duplicate_similarity_threshold " +
                    "FROM scoring_configs WHERE hostel_id = ? LIMIT 1")) {
                ps.setInt(1, hostelId);
                try (ResultSet rs = ps.executeQuery()) {
                    if (rs.next()) {
                        return new EffectiveConfig(rs.getDouble(1), rs.getDouble(2));
                    }
                }
            }
        }
        try (PreparedStatement ps = conn.prepareStatement(
                "SELECT age_multiplier_per_hour, duplicate_similarity_threshold " +
                "FROM scoring_configs WHERE hostel_id IS NULL LIMIT 1")) {
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return new EffectiveConfig(rs.getDouble(1), rs.getDouble(2));
                }
            }
        }
        return new EffectiveConfig(DEFAULT_AGE_MULTIPLIER, DEFAULT_DUPLICATE_THRESHOLD);
    }

    public static Map<String, Object> computeScoreBreakdown(
            int impactCount,
            double severityWeight,
            Instant createdAt,
            double ageMultiplierPerHour,
            Instant now
    ) {
        Instant refNow = now != null ? now : Instant.now();
        long seconds = Math.max(0L, Duration.between(createdAt, refNow).getSeconds());
        double ageHours = seconds / 3600.0;
        double ageComponent = ageHours * ageMultiplierPerHour;
        double totalScore = (impactCount * severityWeight) + ageComponent;

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("impact_count", impactCount);
        out.put("severity_weight", round4(severityWeight));
        out.put("age_hours", round2(ageHours));
        out.put("age_multiplier_per_hour", round4(ageMultiplierPerHour));
        out.put("age_component", round4(ageComponent));
        out.put("total_score", round4(totalScore));
        return out;
    }

    private static double round2(double v) {
        return Math.round(v * 100.0) / 100.0;
    }

    private static double round4(double v) {
        return Math.round(v * 10000.0) / 10000.0;
    }
}
