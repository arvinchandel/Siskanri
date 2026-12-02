package com.siskanri.service;

import com.siskanri.domain.*;
import com.siskanri.dto.ApiDtos.AnalyticsOverviewResponse;
import com.siskanri.dto.ApiDtos.CategoryBreakdownItem;
import com.siskanri.repository.*;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import org.springframework.stereotype.Service;

@Service
public class AnalyticsService {
    private final IssueRepository issueRepo;
    private final CategoryRepository categoryRepo;
    private final DuplicateSuggestionRepository dupRepo;
    private final IssueVerificationRepository verRepo;
    private final NativeDbmsRepository nativeRepo;

    public AnalyticsService(
            IssueRepository issueRepo,
            CategoryRepository categoryRepo,
            DuplicateSuggestionRepository dupRepo,
            IssueVerificationRepository verRepo,
            NativeDbmsRepository nativeRepo) {
        this.issueRepo = issueRepo;
        this.categoryRepo = categoryRepo;
        this.dupRepo = dupRepo;
        this.verRepo = verRepo;
        this.nativeRepo = nativeRepo;
    }

    public AnalyticsOverviewResponse overview(Long campusId) {
        List<IssueEntity> issues = issueRepo.findAll().stream()
                .filter(i -> i.getMergedIntoId() == null && i.getStatus() != IssueStatus.MERGED)
                .filter(i -> campusId == null || Objects.equals(i.getCampusId(), campusId))
                .toList();

        long total = issues.size();
        long openQueue = issues.stream().filter(i -> i.getStatus() != IssueStatus.RESOLVED).count();
        long awaiting = issues.stream().filter(i -> i.getStatus() == IssueStatus.AWAITING_VERIFICATION).count();
        List<IssueEntity> resolved = issues.stream().filter(i -> i.getStatus() == IssueStatus.RESOLVED).toList();
        long reopened = issues.stream()
                .filter(i -> i.getStatus() == IssueStatus.REOPENED || i.getReopenCount() > 0)
                .count();

        Double mttr = null;
        List<Double> hours = resolved.stream()
                .filter(i -> i.getResolvedAt() != null)
                .map(i -> Duration.between(i.getCreatedAt(), i.getResolvedAt()).toSeconds() / 3600.0)
                .toList();
        if (!hours.isEmpty()) {
            mttr = Math.round((hours.stream().mapToDouble(Double::doubleValue).sum() / hours.size()) * 100.0) / 100.0;
        }

        long dupTotal = dupRepo.count();
        long dupAccepted = dupRepo.findByStatusOrderBySimilarityScoreDescCreatedAtDesc(SuggestionStatus.ACCEPTED).size();
        double dupRate = dupTotal == 0 ? 0.0 : Math.round(((double) dupAccepted / dupTotal) * 10000.0) / 10000.0;

        long verYes = verRepo.countByIsConfirmed(true);
        long verNo = verRepo.countByIsConfirmed(false);
        long verTotal = verYes + verNo;
        double verRate = verTotal == 0 ? 0.0 : Math.round(((double) verYes / verTotal) * 10000.0) / 10000.0;

        List<CategoryBreakdownItem> breakdown = new ArrayList<>();
        for (CategoryEntity c : categoryRepo.findByIsActiveTrueOrderByNameAsc()) {
            var catIssues = issues.stream().filter(i -> Objects.equals(i.getCategoryId(), c.getId())).toList();
            long openCnt = catIssues.stream().filter(i -> i.getStatus() != IssueStatus.RESOLVED).count();
            long resCnt = catIssues.stream().filter(i -> i.getStatus() == IssueStatus.RESOLVED).count();
            breakdown.add(new CategoryBreakdownItem(c.getId(), c.getName(), (long) catIssues.size(), openCnt, resCnt));
        }

        return new AnalyticsOverviewResponse(
                total, openQueue, awaiting, (long) resolved.size(), reopened, mttr,
                dupTotal, dupAccepted, dupRate, verYes, verNo, verRate, breakdown
        );
    }

    /** Feature 4: Generate downloadable CSV report from MySQL GROUP BY aggregation. */
    public String exportHostelCsv(Long campusId) {
        var rows = nativeRepo.aggregateHostelMetrics(campusId);
        StringBuilder sb = new StringBuilder();
        sb.append("Campus,Hostel,Total Issues,Resolved Issues,Avg Resolution Hours,Reopen Rate (%)\n");
        for (var r : rows) {
            sb.append(escapeCsv(r.campusName())).append(',')
                    .append(escapeCsv(r.hostelName())).append(',')
                    .append(r.totalIssues()).append(',')
                    .append(r.resolvedIssues()).append(',')
                    .append(r.avgResolutionHours()).append(',')
                    .append(r.reopenRatePct()).append('\n');
        }
        return sb.toString();
    }

    private static String escapeCsv(String v) {
        if (v == null) return "";
        if (v.contains(",") || v.contains("\"") || v.contains("\n")) {
            return "\"" + v.replace("\"", "\"\"") + "\"";
        }
        return v;
    }
}
