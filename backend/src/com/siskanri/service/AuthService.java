package com.siskanri.service;

import com.siskanri.db.DbManager;
import com.siskanri.model.UserRole;
import com.siskanri.security.JwtUtil;
import com.siskanri.security.PasswordUtil;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Types;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * JDBC authentication service handling registration, login, and user profile lookup.
 */
public final class AuthService {
    private AuthService() {}

    public static Map<String, Object> registerStudent(
            String email,
            String fullName,
            String password,
            Integer hostelId,
            Integer blockId,
            String roomNumber
    ) throws SQLException {
        if (email == null || !email.contains("@")) {
            throw new ApiException(400, "Valid email is required.");
        }
        if (fullName == null || fullName.trim().length() < 2) {
            throw new ApiException(400, "Full name must be at least 2 characters.");
        }
        if (password == null || password.length() < 8) {
            throw new ApiException(400, "Password must be at least 8 characters.");
        }

        String normalizedEmail = email.trim().toLowerCase();
        try (Connection conn = DbManager.getConnection()) {
            try (PreparedStatement chk = conn.prepareStatement("SELECT id FROM users WHERE email = ?")) {
                chk.setString(1, normalizedEmail);
                try (ResultSet rs = chk.executeQuery()) {
                    if (rs.next()) {
                        throw new ApiException(409, "An account with this email already exists.");
                    }
                }
            }

            if (hostelId != null) {
                try (PreparedStatement ps = conn.prepareStatement("SELECT id FROM hostels WHERE id = ?")) {
                    ps.setInt(1, hostelId);
                    if (!ps.executeQuery().next()) {
                        throw new ApiException(404, "Hostel not found.");
                    }
                }
            }
            if (blockId != null) {
                try (PreparedStatement ps = conn.prepareStatement("SELECT hostel_id FROM blocks WHERE id = ?")) {
                    ps.setInt(1, blockId);
                    try (ResultSet rs = ps.executeQuery()) {
                        if (!rs.next() || (hostelId != null && rs.getInt(1) != hostelId)) {
                            throw new ApiException(400, "Invalid block_id for selected hostel.");
                        }
                    }
                }
            }

            String hash = PasswordUtil.hashPassword(password);
            int userId;
            try (PreparedStatement ins = conn.prepareStatement(
                    "INSERT INTO users (email, full_name, password_hash, role, hostel_id, block_id, room_number, is_active) " +
                    "VALUES (?, ?, ?, 'STUDENT', ?, ?, ?, TRUE)",
                    Statement.RETURN_GENERATED_KEYS)) {
                ins.setString(1, normalizedEmail);
                ins.setString(2, fullName.trim());
                ins.setString(3, hash);
                if (hostelId != null) ins.setInt(4, hostelId); else ins.setNull(4, Types.INTEGER);
                if (blockId != null) ins.setInt(5, blockId); else ins.setNull(5, Types.INTEGER);
                if (roomNumber != null && !roomNumber.isBlank()) ins.setString(6, roomNumber.trim()); else ins.setNull(6, Types.VARCHAR);
                ins.executeUpdate();
                try (ResultSet keys = ins.getGeneratedKeys()) {
                    keys.next();
                    userId = keys.getInt(1);
                }
            }

            Map<String, Object> user = fetchUserById(conn, userId);
            String token = JwtUtil.createToken(userId, UserRole.STUDENT);
            Map<String, Object> resp = new LinkedHashMap<>();
            resp.put("access_token", token);
            resp.put("token_type", "bearer");
            resp.put("user", user);
            return resp;
        }
    }

    public static Map<String, Object> login(String email, String password) throws SQLException {
        if (email == null || password == null) {
            throw new ApiException(400, "Email and password are required.");
        }
        String normalized = email.trim().toLowerCase();
        try (Connection conn = DbManager.getConnection();
             PreparedStatement ps = conn.prepareStatement(
                     "SELECT id, email, full_name, password_hash, role, hostel_id, block_id, room_number, is_active, created_at " +
                     "FROM users WHERE email = ? LIMIT 1")) {
            ps.setString(1, normalized);
            try (ResultSet rs = ps.executeQuery()) {
                if (!rs.next()) {
                    throw new ApiException(401, "Invalid email or password.");
                }
                String storedHash = rs.getString("password_hash");
                if (!PasswordUtil.verifyPassword(password, storedHash)) {
                    throw new ApiException(401, "Invalid email or password.");
                }
                if (!rs.getBoolean("is_active")) {
                    throw new ApiException(403, "User account is disabled.");
                }
                int userId = rs.getInt("id");
                UserRole role = UserRole.fromString(rs.getString("role"));
                Map<String, Object> user = mapUserRow(rs);
                String token = JwtUtil.createToken(userId, role);

                Map<String, Object> resp = new LinkedHashMap<>();
                resp.put("access_token", token);
                resp.put("token_type", "bearer");
                resp.put("user", user);
                return resp;
            }
        }
    }

    public static Map<String, Object> getProfile(int userId) throws SQLException {
        try (Connection conn = DbManager.getConnection()) {
            return fetchUserById(conn, userId);
        }
    }

    public static Map<String, Object> fetchUserById(Connection conn, int userId) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement(
                "SELECT id, email, full_name, role, hostel_id, block_id, room_number, is_active, created_at " +
                "FROM users WHERE id = ? LIMIT 1")) {
            ps.setInt(1, userId);
            try (ResultSet rs = ps.executeQuery()) {
                if (!rs.next()) {
                    throw new ApiException(401, "User account not found.");
                }
                return mapUserRow(rs);
            }
        }
    }

    private static Map<String, Object> mapUserRow(ResultSet rs) throws SQLException {
        Map<String, Object> u = new LinkedHashMap<>();
        u.put("id", rs.getInt("id"));
        u.put("email", rs.getString("email"));
        u.put("full_name", rs.getString("full_name"));
        u.put("role", rs.getString("role"));
        u.put("hostel_id", rs.getObject("hostel_id") != null ? rs.getInt("hostel_id") : null);
        u.put("block_id", rs.getObject("block_id") != null ? rs.getInt("block_id") : null);
        u.put("room_number", rs.getString("room_number"));
        u.put("is_active", rs.getBoolean("is_active"));
        u.put("created_at", rs.getTimestamp("created_at"));
        return u;
    }
}
