package com.siskanri.http;

import com.siskanri.db.DbManager;
import com.siskanri.security.AuthContext;
import com.siskanri.service.AnalyticsService;
import com.siskanri.service.ApiException;
import com.siskanri.service.AuthService;
import com.siskanri.service.IssueService;
import com.siskanri.service.MetaService;
import com.siskanri.util.JsonUtil;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import java.io.IOException;
import java.sql.SQLException;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Central REST API router handling /health and all /api/v1/* endpoints.
 */
public final class ApiRouter implements HttpHandler {
    private static final Pattern ISSUE_ID = Pattern.compile("^/api/v1/issues/(\\d+)$");
    private static final Pattern ISSUE_IMPACT = Pattern.compile("^/api/v1/issues/(\\d+)/impact$");
    private static final Pattern ISSUE_VERIFY = Pattern.compile("^/api/v1/issues/(\\d+)/verify$");

    private static final Pattern TRIAGE_MERGE = Pattern.compile("^/api/v1/triage/duplicates/(\\d+)/merge$");
    private static final Pattern TRIAGE_DISMISS = Pattern.compile("^/api/v1/triage/duplicates/(\\d+)/dismiss$");
    private static final Pattern TRIAGE_REVIEW = Pattern.compile("^/api/v1/triage/issues/(\\d+)/review$");
    private static final Pattern TRIAGE_ASSIGN = Pattern.compile("^/api/v1/triage/issues/(\\d+)/assign$");
    private static final Pattern TRIAGE_CATEGORY = Pattern.compile("^/api/v1/triage/categories/(\\d+)$");

    private static final Pattern MAINT_START = Pattern.compile("^/api/v1/maintenance/issues/(\\d+)/start$");
    private static final Pattern MAINT_EVIDENCE = Pattern.compile("^/api/v1/maintenance/issues/(\\d+)/evidence$");
    private static final Pattern MAINT_COMPLETE = Pattern.compile("^/api/v1/maintenance/issues/(\\d+)/complete$");
    private static final Pattern MAINT_FILE = Pattern.compile("^/api/v1/maintenance/evidence/(\\d+)/file$");

    private static final Pattern NOTIF_READ = Pattern.compile("^/api/v1/notifications/(\\d+)/read$");

    @Override
    public void handle(HttpExchange exchange) throws IOException {
        String method = exchange.getRequestMethod().toUpperCase();
        String path = exchange.getRequestURI().getPath();

        if ("OPTIONS".equals(method)) {
            HttpUtil.addCorsHeaders(exchange);
            exchange.sendResponseHeaders(204, -1);
            exchange.close();
            return;
        }

        try {
            dispatch(exchange, method, path);
        } catch (ApiException e) {
            HttpUtil.sendError(exchange, e.getStatusCode(), e.getMessage());
        } catch (SQLException e) {
            HttpUtil.sendError(exchange, 500, "Database error: " + e.getMessage());
        } catch (Exception e) {
            HttpUtil.sendError(exchange, 500, "Internal server error: " + e.getMessage());
        }
    }

    private void dispatch(HttpExchange exchange, String method, String path) throws Exception {
        // Health check
        if ("GET".equals(method) && "/health".equals(path)) {
            DbManager.ping();
            HttpUtil.sendJson(exchange, 200, Map.of("status", "ok", "service", "Siskanri"));
            return;
        }

        // Auth endpoints
        if ("POST".equals(method) && "/api/v1/auth/register".equals(path)) {
            Map<String, Object> body = HttpUtil.readJsonBody(exchange);
            HttpUtil.sendJson(exchange, 201, AuthService.registerStudent(
                    JsonUtil.str(body, "email"),
                    JsonUtil.str(body, "full_name"),
                    JsonUtil.str(body, "password"),
                    JsonUtil.integer(body, "hostel_id"),
                    JsonUtil.integer(body, "block_id"),
                    JsonUtil.str(body, "room_number")
            ));
            return;
        }
        if ("POST".equals(method) && "/api/v1/auth/login".equals(path)) {
            Map<String, Object> body = HttpUtil.readJsonBody(exchange);
            HttpUtil.sendJson(exchange, 200, AuthService.login(
                    JsonUtil.str(body, "email"),
                    JsonUtil.str(body, "password")
            ));
            return;
        }
        if ("GET".equals(method) && "/api/v1/auth/me".equals(path)) {
            AuthContext auth = HttpUtil.requireAuth(exchange);
            HttpUtil.sendJson(exchange, 200, AuthService.getProfile(auth.userId()));
            return;
        }

        // Meta endpoints
        if ("GET".equals(method) && "/api/v1/meta/hostels".equals(path)) {
            HttpUtil.sendJson(exchange, 200, MetaService.listHostels());
            return;
        }
        if ("GET".equals(method) && "/api/v1/meta/categories".equals(path)) {
            HttpUtil.requireAuth(exchange);
            HttpUtil.sendJson(exchange, 200, MetaService.listCategories());
            return;
        }
        if ("GET".equals(method) && "/api/v1/meta/staff".equals(path)) {
            AuthContext auth = HttpUtil.requireAuth(exchange);
            HttpUtil.sendJson(exchange, 200, MetaService.listStaff(auth));
            return;
        }

        // Issues endpoints
        if ("POST".equals(method) && "/api/v1/issues/check-duplicates".equals(path)) {
            AuthContext auth = HttpUtil.requireAuth(exchange);
            Map<String, Object> body = HttpUtil.readJsonBody(exchange);
            HttpUtil.sendJson(exchange, 200, IssueService.checkDuplicates(auth, body));
            return;
        }
        if ("POST".equals(method) && "/api/v1/issues".equals(path)) {
            AuthContext auth = HttpUtil.requireAuth(exchange);
            Map<String, Object> body = HttpUtil.readJsonBody(exchange);
            HttpUtil.sendJson(exchange, 201, IssueService.createIssue(auth, body));
            return;
        }
        if ("GET".equals(method) && "/api/v1/issues/nearby".equals(path)) {
            AuthContext auth = HttpUtil.requireAuth(exchange);
            Map<String, String> q = HttpUtil.queryParams(exchange);
            Integer hostelId = q.containsKey("hostel_id") ? Integer.valueOf(q.get("hostel_id")) : null;
            Integer blockId = q.containsKey("block_id") ? Integer.valueOf(q.get("block_id")) : null;
            boolean includeResolved = Boolean.parseBoolean(q.getOrDefault("include_resolved", "false"));
            HttpUtil.sendJson(exchange, 200, IssueService.listNearbyIssues(auth, hostelId, blockId, includeResolved));
            return;
        }
        if ("GET".equals(method) && "/api/v1/issues/my".equals(path)) {
            AuthContext auth = HttpUtil.requireAuth(exchange);
            HttpUtil.sendJson(exchange, 200, IssueService.listMyIssues(auth));
            return;
        }

        Matcher m;
        if ("GET".equals(method) && (m = ISSUE_ID.matcher(path)).matches()) {
            AuthContext auth = HttpUtil.requireAuth(exchange);
            HttpUtil.sendJson(exchange, 200, IssueService.getIssueDetail(Integer.parseInt(m.group(1)), auth));
            return;
        }
        if ("POST".equals(method) && (m = ISSUE_IMPACT.matcher(path)).matches()) {
            AuthContext auth = HttpUtil.requireAuth(exchange);
            HttpUtil.sendJson(exchange, 200, IssueService.confirmImpact(Integer.parseInt(m.group(1)), auth));
            return;
        }
        if ("POST".equals(method) && (m = ISSUE_VERIFY.matcher(path)).matches()) {
            AuthContext auth = HttpUtil.requireAuth(exchange);
            Map<String, Object> body = HttpUtil.readJsonBody(exchange);
            Boolean confirmed = JsonUtil.bool(body, "is_confirmed");
            if (confirmed == null) throw new ApiException(400, "Missing boolean field: is_confirmed");
            HttpUtil.sendJson(exchange, 200, IssueService.verifyOrReopen(
                    Integer.parseInt(m.group(1)), auth, confirmed, JsonUtil.str(body, "feedback")));
            return;
        }

        // Warden Triage endpoints
        if ("GET".equals(method) && "/api/v1/triage/queue".equals(path)) {
            AuthContext auth = HttpUtil.requireAuth(exchange);
            Map<String, String> q = HttpUtil.queryParams(exchange);
            Integer hostelId = q.containsKey("hostel_id") ? Integer.valueOf(q.get("hostel_id")) : null;
            HttpUtil.sendJson(exchange, 200, IssueService.getPriorityQueue(auth, hostelId, q.get("status")));
            return;
        }
        if ("GET".equals(method) && "/api/v1/triage/duplicates".equals(path)) {
            AuthContext auth = HttpUtil.requireAuth(exchange);
            Map<String, String> q = HttpUtil.queryParams(exchange);
            HttpUtil.sendJson(exchange, 200, IssueService.listDuplicateSuggestions(auth, q.get("status")));
            return;
        }
        if ("POST".equals(method) && (m = TRIAGE_MERGE.matcher(path)).matches()) {
            AuthContext auth = HttpUtil.requireAuth(exchange);
            Map<String, Object> body = HttpUtil.readJsonBody(exchange);
            HttpUtil.sendJson(exchange, 200, IssueService.mergeDuplicate(
                    Integer.parseInt(m.group(1)), auth, JsonUtil.integer(body, "target_issue_id"), JsonUtil.str(body, "note")));
            return;
        }
        if ("POST".equals(method) && (m = TRIAGE_DISMISS.matcher(path)).matches()) {
            AuthContext auth = HttpUtil.requireAuth(exchange);
            HttpUtil.sendJson(exchange, 200, IssueService.dismissDuplicate(Integer.parseInt(m.group(1)), auth));
            return;
        }
        if ("POST".equals(method) && (m = TRIAGE_REVIEW.matcher(path)).matches()) {
            AuthContext auth = HttpUtil.requireAuth(exchange);
            Map<String, Object> body = HttpUtil.readJsonBody(exchange);
            HttpUtil.sendJson(exchange, 200, IssueService.moveToReview(
                    Integer.parseInt(m.group(1)), auth, JsonUtil.str(body, "note")));
            return;
        }
        if ("POST".equals(method) && (m = TRIAGE_ASSIGN.matcher(path)).matches()) {
            AuthContext auth = HttpUtil.requireAuth(exchange);
            Map<String, Object> body = HttpUtil.readJsonBody(exchange);
            Integer staffId = JsonUtil.integer(body, "staff_id");
            if (staffId == null) throw new ApiException(400, "Missing required field: staff_id");
            HttpUtil.sendJson(exchange, 200, IssueService.assignStaff(
                    Integer.parseInt(m.group(1)), staffId, auth, JsonUtil.str(body, "note")));
            return;
        }
        if ("PATCH".equals(method) && (m = TRIAGE_CATEGORY.matcher(path)).matches()) {
            AuthContext auth = HttpUtil.requireAuth(exchange);
            Map<String, Object> body = HttpUtil.readJsonBody(exchange);
            HttpUtil.sendJson(exchange, 200, IssueService.updateCategoryWeight(
                    Integer.parseInt(m.group(1)), auth, body));
            return;
        }
        if ("GET".equals(method) && "/api/v1/triage/scoring-config".equals(path)) {
            AuthContext auth = HttpUtil.requireAuth(exchange);
            Map<String, String> q = HttpUtil.queryParams(exchange);
            Integer hostelId = q.containsKey("hostel_id") ? Integer.valueOf(q.get("hostel_id")) : null;
            HttpUtil.sendJson(exchange, 200, IssueService.getScoringConfig(auth, hostelId));
            return;
        }
        if ("PATCH".equals(method) && "/api/v1/triage/scoring-config".equals(path)) {
            AuthContext auth = HttpUtil.requireAuth(exchange);
            Map<String, Object> body = HttpUtil.readJsonBody(exchange);
            HttpUtil.sendJson(exchange, 200, IssueService.updateScoringConfig(auth, body));
            return;
        }

        // Maintenance Staff endpoints
        if ("GET".equals(method) && "/api/v1/maintenance/assigned".equals(path)) {
            AuthContext auth = HttpUtil.requireAuth(exchange);
            HttpUtil.sendJson(exchange, 200, IssueService.listAssignedTickets(auth));
            return;
        }
        if ("POST".equals(method) && (m = MAINT_START.matcher(path)).matches()) {
            AuthContext auth = HttpUtil.requireAuth(exchange);
            Map<String, Object> body = HttpUtil.readJsonBody(exchange);
            HttpUtil.sendJson(exchange, 200, IssueService.startWork(
                    Integer.parseInt(m.group(1)), auth, JsonUtil.str(body, "note")));
            return;
        }
        if ("POST".equals(method) && (m = MAINT_EVIDENCE.matcher(path)).matches()) {
            AuthContext auth = HttpUtil.requireAuth(exchange);
            HttpUtil.MultipartData mp = HttpUtil.parseMultipart(exchange);
            HttpUtil.sendJson(exchange, 201, IssueService.uploadEvidence(
                    Integer.parseInt(m.group(1)),
                    auth,
                    mp.fields().get("notes"),
                    mp.fileName(),
                    mp.fileMimeType(),
                    mp.fileBytes()
            ));
            return;
        }
        if ("POST".equals(method) && (m = MAINT_COMPLETE.matcher(path)).matches()) {
            AuthContext auth = HttpUtil.requireAuth(exchange);
            Map<String, Object> body = HttpUtil.readJsonBody(exchange);
            HttpUtil.sendJson(exchange, 200, IssueService.completeForVerification(
                    Integer.parseInt(m.group(1)), auth, JsonUtil.str(body, "note")));
            return;
        }
        if ("GET".equals(method) && (m = MAINT_FILE.matcher(path)).matches()) {
            HttpUtil.requireAuth(exchange);
            Map<String, Object> file = IssueService.downloadEvidence(Integer.parseInt(m.group(1)));
            HttpUtil.sendBytes(
                    exchange,
                    200,
                    String.valueOf(file.get("mime_type")),
                    "inline; filename=\"" + file.get("file_name") + "\"",
                    (byte[]) file.get("bytes")
            );
            return;
        }

        // Analytics
        if ("GET".equals(method) && "/api/v1/analytics/overview".equals(path)) {
            AuthContext auth = HttpUtil.requireAuth(exchange);
            if (!"WARDEN".equals(auth.role().name())) {
                throw new ApiException(403, "Access denied. Required role: WARDEN.");
            }
            Map<String, String> q = HttpUtil.queryParams(exchange);
            Integer hostelId = q.containsKey("hostel_id") ? Integer.valueOf(q.get("hostel_id")) : null;
            HttpUtil.sendJson(exchange, 200, AnalyticsService.getOverview(hostelId));
            return;
        }

        // Notifications
        if ("GET".equals(method) && "/api/v1/notifications".equals(path)) {
            AuthContext auth = HttpUtil.requireAuth(exchange);
            HttpUtil.sendJson(exchange, 200, IssueService.listNotifications(auth));
            return;
        }
        if ("PATCH".equals(method) && (m = NOTIF_READ.matcher(path)).matches()) {
            AuthContext auth = HttpUtil.requireAuth(exchange);
            HttpUtil.sendJson(exchange, 200, IssueService.markNotificationRead(Integer.parseInt(m.group(1)), auth));
            return;
        }

        HttpUtil.sendError(exchange, 404, "Endpoint not found: " + method + " " + path);
    }
}
