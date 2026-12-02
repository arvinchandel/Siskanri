package com.siskanri.config;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashMap;
import java.util.Map;

/**
 * Loads runtime configuration from .env (if present) and system environment variables.
 */
public final class AppConfig {
    private static final Map<String, String> DOTENV = loadDotEnv();

    private AppConfig() {}

    private static Map<String, String> loadDotEnv() {
        Map<String, String> values = new HashMap<>();
        Path envPath = Path.of(".env");
        if (!Files.isRegularFile(envPath)) {
            return values;
        }
        try {
            for (String rawLine : Files.readAllLines(envPath, StandardCharsets.UTF_8)) {
                String line = rawLine.trim();
                if (line.isEmpty() || line.startsWith("#")) {
                    continue;
                }
                int eq = line.indexOf('=');
                if (eq > 0) {
                    String key = line.substring(0, eq).trim();
                    String val = line.substring(eq + 1).trim();
                    if ((val.startsWith("\"") && val.endsWith("\""))
                            || (val.startsWith("'") && val.endsWith("'"))) {
                        val = val.substring(1, val.length() - 1);
                    }
                    values.put(key, val);
                }
            }
        } catch (IOException ignored) {
        }
        return values;
    }

    public static String get(String key, String defaultValue) {
        String sys = System.getenv(key);
        if (sys != null && !sys.isBlank()) {
            return sys.trim();
        }
        String fileVal = DOTENV.get(key);
        if (fileVal != null && !fileVal.isBlank()) {
            return fileVal;
        }
        return defaultValue;
    }

    public static int getInt(String key, int defaultValue) {
        try {
            return Integer.parseInt(get(key, String.valueOf(defaultValue)));
        } catch (NumberFormatException e) {
            return defaultValue;
        }
    }

    public static String dbHost() { return get("DB_HOST", "127.0.0.1"); }
    public static int dbPort() { return getInt("DB_PORT", 3306); }
    public static String dbName() { return get("DB_NAME", "siskanri"); }
    public static String dbUser() { return get("DB_USER", "root"); }
    public static String dbPassword() { return get("DB_PASSWORD", ""); }

    public static String jdbcUrl() {
        return String.format(
                "jdbc:mysql://%s:%d/%s?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC",
                dbHost(), dbPort(), dbName()
        );
    }

    public static int serverPort() { return getInt("SERVER_PORT", 8080); }
    public static String jwtSecret() {
        return get("JWT_SECRET", "siskanri-dev-jwt-secret-change-in-production-2026");
    }
    public static int jwtExpireMinutes() { return getInt("JWT_EXPIRE_MINUTES", 720); }
    public static String uploadDir() { return get("UPLOAD_DIR", "uploads"); }
    public static String corsOrigin() { return get("CORS_ORIGIN", "*"); }
}
