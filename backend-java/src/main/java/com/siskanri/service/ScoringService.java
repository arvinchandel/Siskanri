package com.siskanri.service;

import com.siskanri.domain.CategoryEntity;
import com.siskanri.domain.IssueEntity;
import com.siskanri.domain.IssueStatus;
import com.siskanri.domain.ScoringConfigEntity;
import com.siskanri.dto.ApiDtos.ScoreBreakdown;
import com.siskanri.repository.ScoringConfigRepository;
import java.time.Duration;
import java.time.Instant;
import org.springframework.stereotype.Service;

@Service
public class ScoringService {
    private final ScoringConfigRepository scoringConfigRepository;

    public ScoringService(ScoringConfigRepository scoringConfigRepository) {
        this.scoringConfigRepository = scoringConfigRepository;
    }

    public EffectiveConfig getEffectiveConfig(Long hostelId) {
        if (hostelId != null) {
            var perHostel = scoringConfigRepository.findByHostelId(hostelId);
            if (perHostel.isPresent()) {
                return new EffectiveConfig(
                        perHostel.get().getAgeMultiplierPerHour(),
                        perHostel.get().getDuplicateSimilarityThreshold());
            }
        }
        return scoringConfigRepository.findFirstByHostelIdIsNull()
                .map(c -> new EffectiveConfig(c.getAgeMultiplierPerHour(), c.getDuplicateSimilarityThreshold()))
                .orElse(new EffectiveConfig(0.25, 0.35));
    }

    public ScoreBreakdown computeScore(IssueEntity issue, CategoryEntity category, double ageMultiplierPerHour) {
        Instant now = Instant.now();
        double ageHours = Math.max(0.0, Duration.between(issue.getCreatedAt(), now).toSeconds() / 3600.0);
        int impact = Math.max(1, issue.getImpactCount() == null ? 1 : issue.getImpactCount());
        double severity = category.getSeverityWeight();
        double ageComp = round2(ageHours * ageMultiplierPerHour);
        double urgencyBoost = Boolean.TRUE.equals(issue.getIsUrgent()) ? 10.0 : 0.0;
        double escalationBoost = Boolean.TRUE.equals(issue.getIsAutoEscalated()) ? 15.0 : 0.0;
        double total = round2((impact * severity) + ageComp + urgencyBoost + escalationBoost);
        return new ScoreBreakdown(impact, severity, round2(ageHours), ageMultiplierPerHour, ageComp, total);
    }

    public double computeSlaRemainingHours(IssueEntity issue) {
        long minutes = Duration.between(Instant.now(), issue.getSlaDueAt()).toMinutes();
        return Math.round((minutes / 60.0) * 10.0) / 10.0;
    }

    public boolean isOverdue(IssueEntity issue) {
        return issue.getStatus() != IssueStatus.RESOLVED
                && issue.getStatus() != IssueStatus.MERGED
                && Instant.now().isAfter(issue.getSlaDueAt());
    }

    public ScoringConfigEntity getOrCreateGlobal(Long actorId) {
        return scoringConfigRepository.findFirstByHostelIdIsNull()
                .orElseGet(() -> {
                    ScoringConfigEntity cfg = new ScoringConfigEntity();
                    cfg.setHostelId(null);
                    cfg.setUpdatedById(actorId);
                    return scoringConfigRepository.save(cfg);
                });
    }

    private static double round2(double v) {
        return Math.round(v * 100.0) / 100.0;
    }

    public record EffectiveConfig(double ageMultiplierPerHour, double duplicateThreshold) {}
}
