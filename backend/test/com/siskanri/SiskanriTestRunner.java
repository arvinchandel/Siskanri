package com.siskanri;

import com.siskanri.model.IssueStatus;
import com.siskanri.model.UserRole;
import com.siskanri.security.AuthContext;
import com.siskanri.security.JwtUtil;
import com.siskanri.security.PasswordUtil;
import com.siskanri.service.ApiException;
import com.siskanri.service.ScoringService;
import com.siskanri.service.SimilarityService;
import com.siskanri.service.StorageService;
import com.siskanri.util.JsonUtil;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;

/**
 * Self-contained Core Java 21 test suite verifying security, lifecycle, scoring, NLP similarity, JSON, and storage.
 */
public final class SiskanriTestRunner {
    private static int passed = 0;

    public static void main(String[] args) throws Exception {
        testPasswordHashing();
        testJwtSigningAndTamperRejection();
        testLifecycleStateMachine();
        testScoringFormula();
        testSimilarityEngine();
        testJsonRoundTrip();
        testStorageAbstraction();
        System.out.println("ALL " + passed + " SISKANRI JAVA TEST SUITES PASSED.");
    }

    private static void testPasswordHashing() {
        String hash = PasswordUtil.hashPassword("Student@123");
        assertTrue(PasswordUtil.verifyPassword("Student@123", hash), "Valid password must verify");
        assertTrue(!PasswordUtil.verifyPassword("WrongPass", hash), "Wrong password must fail");
        passed++;
    }

    private static void testJwtSigningAndTamperRejection() {
        String secret = "test-secret-key-for-siskanri-unit-test";
        String token = JwtUtil.createToken(42, UserRole.WARDEN, secret, 60);
        AuthContext ctx = JwtUtil.verifyToken(token, secret);
        assertEquals(42, ctx.userId(), "JWT userId mismatch");
        assertEquals(UserRole.WARDEN, ctx.role(), "JWT role mismatch");

        String tampered = token.substring(0, token.length() - 2) + "xx";
        boolean rejected = false;
        try {
            JwtUtil.verifyToken(tampered, secret);
        } catch (SecurityException expected) {
            rejected = true;
        }
        assertTrue(rejected, "Tampered JWT must be rejected");
        passed++;
    }

    private static void testLifecycleStateMachine() {
        assertTrue(IssueStatus.OPEN.canTransitionTo(IssueStatus.IN_REVIEW), "OPEN -> IN_REVIEW allowed");
        assertTrue(!IssueStatus.OPEN.canTransitionTo(IssueStatus.ASSIGNED), "OPEN -> ASSIGNED must be blocked");
        assertTrue(IssueStatus.IN_REVIEW.canTransitionTo(IssueStatus.ASSIGNED), "IN_REVIEW -> ASSIGNED allowed");
        assertTrue(IssueStatus.ASSIGNED.canTransitionTo(IssueStatus.IN_PROGRESS), "ASSIGNED -> IN_PROGRESS allowed");
        assertTrue(IssueStatus.IN_PROGRESS.canTransitionTo(IssueStatus.AWAITING_VERIFICATION), "IN_PROGRESS -> AWAITING_VERIFICATION allowed");
        assertTrue(IssueStatus.AWAITING_VERIFICATION.canTransitionTo(IssueStatus.RESOLVED), "AWAITING_VERIFICATION -> RESOLVED allowed");
        assertTrue(IssueStatus.AWAITING_VERIFICATION.canTransitionTo(IssueStatus.REOPENED), "AWAITING_VERIFICATION -> REOPENED allowed");
        assertTrue(IssueStatus.REOPENED.canTransitionTo(IssueStatus.ASSIGNED), "REOPENED -> ASSIGNED allowed");
        assertTrue(!IssueStatus.RESOLVED.canTransitionTo(IssueStatus.REOPENED), "RESOLVED is terminal");
        passed++;
    }

    private static void testScoringFormula() {
        Instant created = Instant.parse("2026-11-29T10:00:00Z");
        Instant now = created.plus(8, ChronoUnit.HOURS);
        Map<String, Object> breakdown = ScoringService.computeScoreBreakdown(4, 5.0, created, 0.25, now);
        // (4 * 5.0) + (8 * 0.25) = 20.0 + 2.0 = 22.0
        assertEquals(22.0, ((Number) breakdown.get("total_score")).doubleValue(), "Score formula mismatch");
        assertEquals(2.0, ((Number) breakdown.get("age_component")).doubleValue(), "Age component mismatch");
        passed++;
    }

    private static void testSimilarityEngine() {
        List<Double> scores = SimilarityService.scoreBatch(
                "Leaking tap and pipe water in Block B washroom",
                List.of(
                        "Water leak from washroom pipe in Block B flooding corridor",
                        "Broken wooden chair and study desk lock in room"
                )
        );
        assertTrue(scores.get(0) > 0.35, "Related water leak must exceed similarity threshold: " + scores.get(0));
        assertTrue(scores.get(0) > scores.get(1), "Related issue must rank higher than unrelated issue");
        passed++;
    }

    private static void testJsonRoundTrip() {
        Map<String, Object> sample = Map.of(
                "title", "Water \"leak\"\nBlock B",
                "impact_count", 3,
                "active", true,
                "tags", List.of("plumbing", "urgent")
        );
        String json = JsonUtil.toJson(sample);
        Map<String, Object> parsed = JsonUtil.parseObject(json);
        assertEquals("Water \"leak\"\nBlock B", JsonUtil.str(parsed, "title"), "JSON string unescape mismatch");
        assertEquals(3, JsonUtil.integer(parsed, "impact_count"), "JSON int mismatch");
        assertEquals(Boolean.TRUE, JsonUtil.bool(parsed, "active"), "JSON bool mismatch");
        passed++;
    }

    private static void testStorageAbstraction() throws Exception {
        Path tmp = Files.createTempDirectory("siskanri_storage_test");
        StorageService.LocalStorageBackend backend = new StorageService.LocalStorageBackend(tmp.toString());
        byte[] png = new byte[]{(byte) 0x89, 0x50, 0x4E, 0x47, 1, 2, 3};
        StorageService.StoredFile stored = backend.save(7, "../repair.png", "image/png", png);
        assertTrue(stored.storageKey().startsWith("issues/7/"), "Storage key must be scoped to issue");
        byte[] loaded = backend.read(stored.storageKey());
        assertEquals(png.length, loaded.length, "Stored bytes length mismatch");

        boolean traversalBlocked = false;
        try {
            backend.read("../../etc/passwd");
        } catch (ApiException expected) {
            traversalBlocked = true;
        }
        assertTrue(traversalBlocked, "Path traversal must be rejected");
        passed++;
    }

    private static void assertTrue(boolean cond, String msg) {
        if (!cond) throw new AssertionError(msg);
    }

    private static void assertEquals(Object expected, Object actual, String msg) {
        if (expected == null ? actual != null : !expected.equals(actual)) {
            throw new AssertionError(msg + " (expected=" + expected + ", actual=" + actual + ")");
        }
    }
}
