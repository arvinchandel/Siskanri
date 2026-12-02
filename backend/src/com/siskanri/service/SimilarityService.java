package com.siskanri.service;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * Pure-Java Smart Duplicate Detection using TF-IDF Cosine Similarity + Jaccard token overlap.
 */
public final class SimilarityService {
    private static final Set<String> STOP_WORDS = Set.of(
            "a", "an", "and", "are", "as", "at", "be", "by", "for", "from", "has", "have",
            "in", "is", "it", "near", "of", "on", "or", "that", "the", "this", "to", "was", "with"
    );

    private SimilarityService() {}

    public static List<String> tokenize(String text) {
        if (text == null || text.isBlank()) {
            return List.of();
        }
        String cleaned = text.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9\\s]", " ");
        String[] parts = cleaned.trim().split("\\s+");
        List<String> tokens = new ArrayList<>();
        for (String p : parts) {
            if (p.length() > 1 && !STOP_WORDS.contains(p)) {
                tokens.add(p);
            }
        }
        return tokens;
    }

    public static List<Double> scoreBatch(String queryText, List<String> candidateTexts) {
        if (candidateTexts.isEmpty()) {
            return List.of();
        }
        List<String> qTokens = tokenize(queryText);
        if (qTokens.isEmpty()) {
            return candidateTexts.stream().map(c -> 0.0).toList();
        }

        List<List<String>> docs = new ArrayList<>();
        docs.add(qTokens);
        for (String c : candidateTexts) {
            docs.add(tokenize(c));
        }

        // Document frequency across query + candidate docs
        Map<String, Integer> df = new HashMap<>();
        for (List<String> doc : docs) {
            Set<String> unique = new HashSet<>(doc);
            for (String term : unique) {
                df.merge(term, 1, Integer::sum);
            }
        }

        int nDocs = docs.size();
        Map<String, Double> qVec = tfidfVector(qTokens, df, nDocs);
        Set<String> qSet = new HashSet<>(qTokens);

        List<Double> scores = new ArrayList<>(candidateTexts.size());
        for (int i = 1; i < docs.size(); i++) {
            List<String> cTokens = docs.get(i);
            if (cTokens.isEmpty()) {
                scores.add(0.0);
                continue;
            }
            Map<String, Double> cVec = tfidfVector(cTokens, df, nDocs);
            double cos = cosine(qVec, cVec);

            Set<String> cSet = new HashSet<>(cTokens);
            Set<String> inter = new HashSet<>(qSet);
            inter.retainAll(cSet);
            Set<String> union = new HashSet<>(qSet);
            union.addAll(cSet);
            double jaccard = union.isEmpty() ? 0.0 : (double) inter.size() / union.size();

            double blended = Math.min(1.0, Math.max(0.0, (0.65 * cos) + (0.35 * jaccard)));
            scores.add(Math.round(blended * 10000.0) / 10000.0);
        }
        return scores;
    }

    private static Map<String, Double> tfidfVector(
            List<String> tokens, Map<String, Integer> df, int nDocs
    ) {
        Map<String, Integer> tf = new HashMap<>();
        for (String t : tokens) {
            tf.merge(t, 1, Integer::sum);
        }
        Map<String, Double> vec = new HashMap<>();
        double len = tokens.size();
        for (Map.Entry<String, Integer> entry : tf.entrySet()) {
            double termFreq = entry.getValue() / len;
            double idf = Math.log((1.0 + nDocs) / (1.0 + df.getOrDefault(entry.getKey(), 0))) + 1.0;
            vec.put(entry.getKey(), termFreq * idf);
        }
        return vec;
    }

    private static double cosine(Map<String, Double> a, Map<String, Double> b) {
        double dot = 0.0;
        double normA = 0.0;
        double normB = 0.0;
        for (double v : a.values()) normA += v * v;
        for (double v : b.values()) normB += v * v;
        if (normA == 0.0 || normB == 0.0) return 0.0;

        for (Map.Entry<String, Double> e : a.entrySet()) {
            Double bv = b.get(e.getKey());
            if (bv != null) {
                dot += e.getValue() * bv;
            }
        }
        return dot / (Math.sqrt(normA) * Math.sqrt(normB));
    }

    public static Map<String, Object> findDuplicateCandidates(
            Connection conn,
            int hostelId,
            int blockId,
            int floor,
            int categoryId,
            String title,
            String description,
            Integer excludeIssueId
    ) throws SQLException {
        double threshold = ScoringService.getEffectiveConfig(conn, hostelId).duplicateSimilarityThreshold();

        StringBuilder sql = new StringBuilder(
                "SELECT id, title, description, status, room_or_location, impact_count, created_at " +
                "FROM issues " +
                "WHERE hostel_id = ? AND block_id = ? AND floor = ? AND category_id = ? " +
                "AND status <> 'RESOLVED' AND merged_into_id IS NULL "
        );
        if (excludeIssueId != null) {
            sql.append("AND id <> ? ");
        }
        sql.append("ORDER BY created_at DESC");

        List<Map<String, Object>> candidates = new ArrayList<>();
        List<String> blobs = new ArrayList<>();

        try (PreparedStatement ps = conn.prepareStatement(sql.toString())) {
            ps.setInt(1, hostelId);
            ps.setInt(2, blockId);
            ps.setInt(3, floor);
            ps.setInt(4, categoryId);
            if (excludeIssueId != null) {
                ps.setInt(5, excludeIssueId);
            }
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("issue_id", rs.getInt("id"));
                    row.put("title", rs.getString("title"));
                    row.put("description", rs.getString("description"));
                    row.put("status", rs.getString("status"));
                    row.put("room_or_location", rs.getString("room_or_location"));
                    row.put("impact_count", rs.getInt("impact_count"));
                    row.put("created_at", rs.getTimestamp("created_at"));
                    candidates.add(row);
                    blobs.add((rs.getString("title") + " " + rs.getString("description")).trim());
                }
            }
        }

        String queryBlob = ((title != null ? title : "") + " " + (description != null ? description : "")).trim();
        List<Double> sims = scoreBatch(queryBlob, blobs);

        List<Map<String, Object>> suggestions = new ArrayList<>();
        for (int i = 0; i < candidates.size(); i++) {
            double sim = sims.get(i);
            if (sim >= threshold) {
                Map<String, Object> item = candidates.get(i);
                item.put("similarity_score", sim);
                suggestions.add(item);
            }
        }

        suggestions.sort(
                Comparator.<Map<String, Object>>comparingDouble(m -> ((Number) m.get("similarity_score")).doubleValue())
                        .thenComparingInt(m -> ((Number) m.get("impact_count")).intValue())
                        .reversed()
        );

        if (suggestions.size() > 5) {
            suggestions = new ArrayList<>(suggestions.subList(0, 5));
        }

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("threshold_used", threshold);
        resp.put("suggestions", suggestions);
        return resp;
    }
}
