package com.siskanri.http;

import com.siskanri.config.AppConfig;
import com.siskanri.security.AuthContext;
import com.siskanri.security.JwtUtil;
import com.siskanri.service.ApiException;
import com.siskanri.util.JsonUtil;
import com.sun.net.httpserver.Headers;
import com.sun.net.httpserver.HttpExchange;
import java.io.IOException;
import java.io.OutputStream;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * HTTP request/response utilities: CORS, JSON serialization, query strings, and multipart upload parsing.
 */
public final class HttpUtil {
    private HttpUtil() {}

    public record MultipartData(
            Map<String, String> fields,
            String fileName,
            String fileMimeType,
            byte[] fileBytes
    ) {}

    public static void addCorsHeaders(HttpExchange exchange) {
        Headers headers = exchange.getResponseHeaders();
        headers.set("Access-Control-Allow-Origin", AppConfig.corsOrigin());
        headers.set("Access-Control-Allow-Methods", "GET, POST, PATCH, PUT, DELETE, OPTIONS");
        headers.set("Access-Control-Allow-Headers", "Authorization, Content-Type");
    }

    public static void sendJson(HttpExchange exchange, int status, Object body) throws IOException {
        addCorsHeaders(exchange);
        byte[] bytes = JsonUtil.toJson(body).getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
        exchange.sendResponseHeaders(status, bytes.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(bytes);
        }
    }

    public static void sendError(HttpExchange exchange, int status, String detail) throws IOException {
        Map<String, Object> err = new LinkedHashMap<>();
        err.put("detail", detail);
        sendJson(exchange, status, err);
    }

    public static void sendBytes(
            HttpExchange exchange, int status, String contentType, String disposition, byte[] data
    ) throws IOException {
        addCorsHeaders(exchange);
        exchange.getResponseHeaders().set("Content-Type", contentType);
        if (disposition != null) {
            exchange.getResponseHeaders().set("Content-Disposition", disposition);
        }
        exchange.sendResponseHeaders(status, data.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(data);
        }
    }

    public static byte[] readBodyBytes(HttpExchange exchange) throws IOException {
        return exchange.getRequestBody().readAllBytes();
    }

    public static Map<String, Object> readJsonBody(HttpExchange exchange) throws IOException {
        String raw = new String(readBodyBytes(exchange), StandardCharsets.UTF_8);
        if (raw.isBlank()) {
            return new LinkedHashMap<>();
        }
        try {
            return JsonUtil.parseObject(raw);
        } catch (IllegalArgumentException e) {
            throw new ApiException(400, "Invalid JSON request body: " + e.getMessage());
        }
    }

    public static Map<String, String> queryParams(HttpExchange exchange) {
        Map<String, String> params = new LinkedHashMap<>();
        String raw = exchange.getRequestURI().getRawQuery();
        if (raw == null || raw.isBlank()) {
            return params;
        }
        for (String pair : raw.split("&")) {
            int eq = pair.indexOf('=');
            if (eq > 0) {
                String k = URLDecoder.decode(pair.substring(0, eq), StandardCharsets.UTF_8);
                String v = URLDecoder.decode(pair.substring(eq + 1), StandardCharsets.UTF_8);
                params.put(k, v);
            }
        }
        return params;
    }

    public static AuthContext requireAuth(HttpExchange exchange) {
        String header = exchange.getRequestHeaders().getFirst("Authorization");
        if (header == null || !header.startsWith("Bearer ")) {
            throw new ApiException(401, "Missing or invalid Authorization header.");
        }
        String token = header.substring(7).trim();
        try {
            return JwtUtil.verifyToken(token);
        } catch (SecurityException e) {
            throw new ApiException(401, e.getMessage());
        }
    }

    public static MultipartData parseMultipart(HttpExchange exchange) throws IOException {
        String contentType = exchange.getRequestHeaders().getFirst("Content-Type");
        if (contentType == null || !contentType.toLowerCase().contains("multipart/form-data")) {
            throw new ApiException(400, "Expected multipart/form-data request.");
        }
        String boundary = null;
        for (String part : contentType.split(";")) {
            String trimmed = part.trim();
            if (trimmed.toLowerCase().startsWith("boundary=")) {
                boundary = trimmed.substring(9).trim();
                if (boundary.startsWith("\"") && boundary.endsWith("\"")) {
                    boundary = boundary.substring(1, boundary.length() - 1);
                }
                break;
            }
        }
        if (boundary == null || boundary.isBlank()) {
            throw new ApiException(400, "Missing multipart boundary.");
        }

        byte[] body = readBodyBytes(exchange);
        byte[] boundaryBytes = ("--" + boundary).getBytes(StandardCharsets.ISO_8859_1);
        byte[] headerSep = "\r\n\r\n".getBytes(StandardCharsets.ISO_8859_1);

        Map<String, String> fields = new LinkedHashMap<>();
        String fileName = null;
        String fileMime = null;
        byte[] fileBytes = null;

        int idx = indexOf(body, boundaryBytes, 0);
        while (idx >= 0) {
            int partStart = idx + boundaryBytes.length;
            if (partStart + 2 <= body.length && body[partStart] == '-' && body[partStart + 1] == '-') {
                break; // closing boundary
            }
            if (partStart + 2 <= body.length && body[partStart] == '\r' && body[partStart + 1] == '\n') {
                partStart += 2;
            }
            int nextBoundary = indexOf(body, boundaryBytes, partStart);
            if (nextBoundary < 0) break;

            int partEnd = nextBoundary;
            if (partEnd >= 2 && body[partEnd - 2] == '\r' && body[partEnd - 1] == '\n') {
                partEnd -= 2;
            }

            int hdrEnd = indexOf(body, headerSep, partStart);
            if (hdrEnd > partStart && hdrEnd < partEnd) {
                String hdrText = new String(body, partStart, hdrEnd - partStart, StandardCharsets.UTF_8);
                int dataStart = hdrEnd + 4;
                byte[] partPayload = Arrays.copyOfRange(body, dataStart, partEnd);

                String name = extractDispositionAttr(hdrText, "name");
                String fName = extractDispositionAttr(hdrText, "filename");
                if (fName != null && !fName.isBlank()) {
                    fileName = fName;
                    fileMime = extractPartContentType(hdrText);
                    fileBytes = partPayload;
                } else if (name != null) {
                    fields.put(name, new String(partPayload, StandardCharsets.UTF_8));
                }
            }
            idx = nextBoundary;
        }
        return new MultipartData(fields, fileName, fileMime, fileBytes);
    }

    private static String extractDispositionAttr(String headers, String attr) {
        String key = attr + "=\"";
        int idx = headers.indexOf(key);
        if (idx < 0) return null;
        int start = idx + key.length();
        int end = headers.indexOf('"', start);
        return end > start ? headers.substring(start, end) : null;
    }

    private static String extractPartContentType(String headers) {
        for (String line : headers.split("\r\n")) {
            if (line.toLowerCase().startsWith("content-type:")) {
                return line.substring(13).trim();
            }
        }
        return "application/octet-stream";
    }

    private static int indexOf(byte[] haystack, byte[] needle, int fromIndex) {
        outer:
        for (int i = fromIndex; i <= haystack.length - needle.length; i++) {
            for (int j = 0; j < needle.length; j++) {
                if (haystack[i + j] != needle[j]) continue outer;
            }
            return i;
        }
        return -1;
    }
}
