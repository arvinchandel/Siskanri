package com.siskanri.controller;

import java.util.Map;
import javax.sql.DataSource;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class HealthController {
    private final DataSource dataSource;

    public HealthController(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    @GetMapping("/health")
    public Map<String, Object> health() {
        boolean dbOk = false;
        try (var conn = dataSource.getConnection()) {
            dbOk = conn.isValid(2);
        } catch (Exception ignored) {}
        return Map.of(
                "status", dbOk ? "ok" : "degraded",
                "service", "Siskanri Spring Boot Core + MySQL"
        );
    }
}
