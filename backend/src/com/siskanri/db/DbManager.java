package com.siskanri.db;

import com.siskanri.config.AppConfig;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.sql.Statement;

/**
 * JDBC connection factory for MySQL 8+.
 */
public final class DbManager {
    static {
        try {
            Class.forName("com.mysql.cj.jdbc.Driver");
        } catch (ClassNotFoundException e) {
            throw new IllegalStateException(
                    "MySQL Connector/J driver not found on classpath. Ensure backend/lib/mysql-connector-j.jar is included.",
                    e
            );
        }
    }

    private DbManager() {}

    public static Connection getConnection() throws SQLException {
        return DriverManager.getConnection(
                AppConfig.jdbcUrl(),
                AppConfig.dbUser(),
                AppConfig.dbPassword()
        );
    }

    public static void ping() throws SQLException {
        try (Connection conn = getConnection(); Statement st = conn.createStatement()) {
            st.execute("SELECT 1");
        }
    }
}
