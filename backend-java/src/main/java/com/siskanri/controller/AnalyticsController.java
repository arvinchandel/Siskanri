package com.siskanri.controller;

import com.siskanri.dto.ApiDtos.AnalyticsOverviewResponse;
import com.siskanri.service.AnalyticsService;
import java.nio.charset.StandardCharsets;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/analytics")
@PreAuthorize("hasRole('WARDEN')")
public class AnalyticsController {
    private final AnalyticsService analyticsService;

    public AnalyticsController(AnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    @GetMapping("/overview")
    public AnalyticsOverviewResponse overview(@RequestParam(required = false) Long campus_id) {
        return analyticsService.overview(campus_id);
    }

    /** Feature 4: Downloadable Monthly CSV summary using MySQL GROUP BY metrics. */
    @GetMapping("/export-csv")
    public ResponseEntity<byte[]> exportCsv(@RequestParam(required = false) Long campus_id) {
        String csv = analyticsService.exportHostelCsv(campus_id);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType("text/csv; charset=utf-8"))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"siskanri-monthly-report.csv\"")
                .body(csv.getBytes(StandardCharsets.UTF_8));
    }
}
