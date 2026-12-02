package com.siskanri.security;

import com.siskanri.config.AppConfig;
import com.siskanri.model.UserRole;
import com.siskanri.util.JsonUtil;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

/**
 * Pure-JDK HMAC-SHA256 JWT creation and verification.
 */
public final class JwtUtil {
    private static final Base64.Encoder B64_ENC = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder B64_DEC = Base64.getUrlDecoder();

    private JwtUtil() {}

    public static String createToken(int userId, UserRole role) {
        return createToken(userId, role, AppConfig.jwtSecret(), AppConfig.jwtExpireMinutes());
    }

    public static String createToken(int userId, UserRole role, String secret, int expireMinutes) {
        long now = Instant.now().getEpochSecond();
        long exp = now + (expireMinutes * 60L);

        Map<String, Object> header = Map.of("alg", "HS256", "typ", "JWT");
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("sub", String.valueOf(userId));
        payload.put("role", role.name());
        payload.put("iat", now);
        payload.put("exp", exp);

        String hPart = B64_ENC.encodeToString(JsonUtil.toJson(header).getBytes(StandardCharsets.UTF_8));
        String pPart = B64_ENC.encodeToString(JsonUtil.toJson(payload).getBytes(StandardCharsets.UTF_8));
        String signingInput = hPart + "." + pPart;
        String sig = B64_ENC.encodeToString(hmacSha256(signingInput, secret));
        return signingInput + "." + sig;
    }

    public static AuthContext verifyToken(String token) {
        return verifyToken(token, AppConfig.jwtSecret());
    }

    public static AuthContext verifyToken(String token, String secret) {
        if (token == null || token.isBlank()) {
            throw new SecurityException("Missing bearer token");
        }
        String[] parts = token.split("\\.");
        if (parts.length != 3) {
            throw new SecurityException("Malformed JWT token");
        }
        String signingInput = parts[0] + "." + parts[1];
        byte[] expectedSig = hmacSha256(signingInput, secret);
        byte[] actualSig;
        try {
            actualSig = B64_DEC.decode(parts[2]);
        } catch (IllegalArgumentException e) {
            throw new SecurityException("Invalid JWT signature encoding");
        }
        if (!MessageDigest.isEqual(expectedSig, actualSig)) {
            throw new SecurityException("Invalid JWT signature");
        }

        String payloadJson = new String(B64_DEC.decode(parts[1]), StandardCharsets.UTF_8);
        Map<String, Object> claims = JsonUtil.parseObject(payloadJson);
        long exp = ((Number) claims.get("exp")).longValue();
        if (Instant.now().getEpochSecond() > exp) {
            throw new SecurityException("JWT token expired");
        }

        int userId = Integer.parseInt(String.valueOf(claims.get("sub")));
        UserRole role = UserRole.fromString(String.valueOf(claims.get("role")));
        return new AuthContext(userId, role);
    }

    private static byte[] hmacSha256(String data, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("HMAC-SHA256 failed", e);
        }
    }
}
