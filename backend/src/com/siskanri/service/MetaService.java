package com.siskanri.service;

import com.siskanri.db.DbManager;
import com.siskanri.model.UserRole;
import com.siskanri.security.AuthContext;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Metadata queries for hostels, blocks, categories, and active maintenance staff.
 */
public final class MetaService {
    private MetaService() {}

    public static List<Map<String, Object>> listHostels() throws SQLException {
        try (Connection conn = DbManager.getConnection();
             PreparedStatement ps = conn.prepareStatement("SELECT id, code, name, campus FROM hostels ORDER BY name ASC");
             ResultSet rs = ps.executeQuery()) {
            List<Map<String, Object>> hostels = new ArrayList<>();
            while (rs.next()) {
                int hid = rs.getInt("id");
                Map<String, Object> h = new LinkedHashMap<>();
                h.put("id", hid);
                h.put("code", rs.getString("code"));
                h.put("name", rs.getString("name"));
                h.put("campus", rs.getString("campus"));
                h.put("blocks", listBlocksForHostel(conn, hid));
                hostels.add(h);
            }
            return hostels;
        }
    }

    private static List<Map<String, Object>> listBlocksForHostel(Connection conn, int hostelId) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement(
                "SELECT id, hostel_id, name, total_floors FROM blocks WHERE hostel_id = ? ORDER BY name ASC")) {
            ps.setInt(1, hostelId);
            List<Map<String, Object>> blocks = new ArrayList<>();
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Map<String, Object> b = new LinkedHashMap<>();
                    b.put("id", rs.getInt("id"));
                    b.put("hostel_id", rs.getInt("hostel_id"));
                    b.put("name", rs.getString("name"));
                    b.put("total_floors", rs.getInt("total_floors"));
                    blocks.add(b);
                }
            }
            return blocks;
        }
    }

    public static List<Map<String, Object>> listCategories() throws SQLException {
        try (Connection conn = DbManager.getConnection();
             PreparedStatement ps = conn.prepareStatement(
                     "SELECT id, name, description, severity_weight, is_active, updated_at " +
                     "FROM categories WHERE is_active = TRUE ORDER BY name ASC");
             ResultSet rs = ps.executeQuery()) {
            List<Map<String, Object>> out = new ArrayList<>();
            while (rs.next()) {
                out.add(mapCategory(rs));
            }
            return out;
        }
    }

    public static Map<String, Object> getCategoryById(Connection conn, int categoryId) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement(
                "SELECT id, name, description, severity_weight, is_active, updated_at FROM categories WHERE id = ?")) {
            ps.setInt(1, categoryId);
            try (ResultSet rs = ps.executeQuery()) {
                if (!rs.next()) throw new ApiException(404, "Category not found.");
                return mapCategory(rs);
            }
        }
    }

    public static List<Map<String, Object>> listStaff(AuthContext warden) throws SQLException {
        if (warden.role() != UserRole.WARDEN) {
            throw new ApiException(403, "Access denied. Required role: WARDEN.");
        }
        try (Connection conn = DbManager.getConnection();
             PreparedStatement ps = conn.prepareStatement(
                     "SELECT id, full_name, email, hostel_id FROM users " +
                     "WHERE role = 'STAFF' AND is_active = TRUE ORDER BY full_name ASC");
             ResultSet rs = ps.executeQuery()) {
            List<Map<String, Object>> out = new ArrayList<>();
            while (rs.next()) {
                Map<String, Object> s = new LinkedHashMap<>();
                s.put("id", rs.getInt("id"));
                s.put("full_name", rs.getString("full_name"));
                s.put("email", rs.getString("email"));
                s.put("hostel_id", rs.getObject("hostel_id") != null ? rs.getInt("hostel_id") : null);
                out.add(s);
            }
            return out;
        }
    }

    private static Map<String, Object> mapCategory(ResultSet rs) throws SQLException {
        Map<String, Object> c = new LinkedHashMap<>();
        c.put("id", rs.getInt("id"));
        c.put("name", rs.getString("name"));
        c.put("description", rs.getString("description"));
        c.put("severity_weight", rs.getDouble("severity_weight"));
        c.put("is_active", rs.getBoolean("is_active"));
        c.put("updated_at", rs.getTimestamp("updated_at"));
        return c;
    }
}
