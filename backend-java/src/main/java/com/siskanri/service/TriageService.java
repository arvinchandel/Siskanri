package com.siskanri.service;

import com.siskanri.config.ApiException;
import com.siskanri.domain.*;
import com.siskanri.dto.ApiDtos.*;
import com.siskanri.repository.*;
import java.time.Instant;
import java.util.List;
import java.util.Objects;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TriageService {
    private final NativeDbmsRepository nativeRepo;
    private final DuplicateSuggestionRepository dupRepo;
    private final IssueRepository issueRepo;
    private final CategoryRepository categoryRepo;
    private final ScoringConfigRepository scoringConfigRepo;
    private final ScoringService scoringService;
    private final IssueService issueService;

    public TriageService(
            NativeDbmsRepository nativeRepo,
            DuplicateSuggestionRepository dupRepo,
            IssueRepository issueRepo,
            CategoryRepository categoryRepo,
            ScoringConfigRepository scoringConfigRepo,
            ScoringService scoringService,
            IssueService issueService) {
        this.nativeRepo = nativeRepo;
        this.dupRepo = dupRepo;
        this.issueRepo = issueRepo;
        this.categoryRepo = categoryRepo;
        this.scoringConfigRepo = scoringConfigRepo;
        this.scoringService = scoringService;
        this.issueService = issueService;
    }

    public PriorityQueueResponse getPriorityQueue(Long campusId, Long hostelId, String statusFilter, UserEntity warden) {
        try {
            var rows = nativeRepo.queryPriorityQueue(campusId, hostelId, statusFilter);
            List<IssueSummaryOut> items = rows.stream().map(r -> {
                IssueEntity ent = issueRepo.findById(r.id()).orElse(null);
                boolean isUrgent = ent != null && Boolean.TRUE.equals(ent.getIsUrgent());
                boolean isAnonPub = ent != null && Boolean.TRUE.equals(ent.getIsAnonymousPublic());
                boolean isAutoEsc = ent != null && Boolean.TRUE.equals(ent.getIsAutoEscalated());
                boolean escToWarden = isUrgent && !"RESOLVED".equals(r.status()) && !"MERGED".equals(r.status())
                        && java.time.Duration.between(r.updatedAt(), Instant.now()).toHours() >= 24;
                return new IssueSummaryOut(
                        r.id(), r.campusId(), r.campusShortName(), r.hostelId(), r.hostelName(),
                        r.blockId(), r.blockName(), r.floor(), r.roomOrLocation(),
                        r.categoryId(), r.categoryName(), r.slaHours(), r.slaDueAt(),
                        r.slaRemainingHours(), r.isOverdue(), r.isSlaEscalated(),
                        r.isAnonymousToStaff(), isUrgent, isAnonPub, isAutoEsc, escToWarden,
                        ent != null ? ent.getPhotoUrl() : null, null,
                        r.title(), r.description(),
                        IssueStatus.valueOf(r.status()), r.impactCount(),
                        new ScoreBreakdown(
                                r.impactCount(), r.severityWeight(), r.ageHours(),
                                r.ageMultiplierPerHour(),
                                Math.round((r.ageHours() * r.ageMultiplierPerHour()) * 100.0) / 100.0,
                                r.totalScore()),
                        r.reopenCount(), r.assignedStaffId(), r.assignedStaffName(),
                        false, false, r.reporterName(),
                        r.createdAt(), r.updatedAt(), r.resolvedAt()
                );
            }).toList();
            return new PriorityQueueResponse(items.size(), items);
        } catch (Exception fallbackEx) {
            // Fallback via JPA if SQL view isn't present in test DB
            var items = issueService.listNearby(warden, campusId, hostelId, false).stream()
                    .filter(i -> statusFilter == null || "ALL".equalsIgnoreCase(statusFilter)
                            || i.status().name().equalsIgnoreCase(statusFilter))
                    .toList();
            return new PriorityQueueResponse(items.size(), items);
        }
    }

    public List<DuplicateSuggestionOut> listDuplicates(SuggestionStatus status) {
        return dupRepo.findByStatusOrderBySimilarityScoreDescCreatedAtDesc(status).stream()
                .map(this::toSuggestionOut)
                .toList();
    }

    @Transactional
    public IssueDetailOut mergeDuplicate(Long suggestionId, Long targetIssueId, UserEntity warden) {
        DuplicateSuggestionEntity sug = dupRepo.findById(suggestionId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Duplicate suggestion not found."));
        if (sug.getStatus() != SuggestionStatus.PENDING) {
            throw new ApiException(HttpStatus.CONFLICT, "Duplicate suggestion is already " + sug.getStatus());
        }
        Long targetId = targetIssueId != null ? targetIssueId : sug.getSuggestedIssueId();
        Long sourceId = Objects.equals(targetId, sug.getSuggestedIssueId())
                ? sug.getSourceIssueId()
                : sug.getSuggestedIssueId();

        try {
            nativeRepo.callMergeDuplicateIssues(sourceId, targetId, warden.getId());
        } catch (Exception ex) {
            // Pure JPA fallback when running outside MySQL stored procedure environment
            IssueEntity src = issueService.getIssueOr404(sourceId);
            src.setStatus(IssueStatus.MERGED);
            src.setMergedIntoId(targetId);
            issueRepo.save(src);
            sug.setStatus(SuggestionStatus.ACCEPTED);
            sug.setReviewedById(warden.getId());
            sug.setReviewedAt(Instant.now());
            dupRepo.save(sug);
        }
        return issueService.toDetailOut(issueService.getIssueOr404(targetId), warden);
    }

    @Transactional
    public DuplicateSuggestionOut dismissDuplicate(Long suggestionId, UserEntity warden) {
        DuplicateSuggestionEntity sug = dupRepo.findById(suggestionId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Duplicate suggestion not found."));
        sug.setStatus(SuggestionStatus.DISMISSED);
        sug.setReviewedById(warden.getId());
        sug.setReviewedAt(Instant.now());
        return toSuggestionOut(dupRepo.save(sug));
    }

    @Transactional
    public CategoryOut updateCategory(Long categoryId, CategoryUpdateRequest req) {
        CategoryEntity cat = categoryRepo.findById(categoryId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Category not found."));
        if (req.severity_weight() != null) cat.setSeverityWeight(req.severity_weight());
        if (req.sla_hours() != null) cat.setSlaHours(req.sla_hours());
        if (req.description() != null) cat.setDescription(req.description());
        if (req.is_active() != null) cat.setIsActive(req.is_active());
        cat.setUpdatedAt(Instant.now());
        CategoryEntity saved = categoryRepo.save(cat);

        for (IssueEntity iss : issueRepo.findByCategoryIdAndMergedIntoIdIsNullAndStatusNot(
                categoryId, IssueStatus.RESOLVED)) {
            var cfg = scoringService.getEffectiveConfig(iss.getHostelId());
            iss.setCachedScore(scoringService.computeScore(iss, saved, cfg.ageMultiplierPerHour()).total_score());
            issueRepo.save(iss);
        }
        return new CategoryOut(saved.getId(), saved.getName(), saved.getDescription(),
                saved.getSeverityWeight(), saved.getSlaHours(), saved.getIsActive(), saved.getUpdatedAt());
    }

    @Transactional
    public ScoringConfigOut updateScoringConfig(ScoringConfigUpdateRequest req, UserEntity warden) {
        ScoringConfigEntity cfg = req.hostel_id() != null
                ? scoringConfigRepo.findByHostelId(req.hostel_id()).orElseGet(ScoringConfigEntity::new)
                : scoringService.getOrCreateGlobal(warden.getId());
        if (req.hostel_id() != null) cfg.setHostelId(req.hostel_id());
        if (req.age_multiplier_per_hour() != null) cfg.setAgeMultiplierPerHour(req.age_multiplier_per_hour());
        if (req.duplicate_similarity_threshold() != null) {
            cfg.setDuplicateSimilarityThreshold(req.duplicate_similarity_threshold());
        }
        cfg.setUpdatedById(warden.getId());
        cfg.setUpdatedAt(Instant.now());
        ScoringConfigEntity saved = scoringConfigRepo.save(cfg);
        return new ScoringConfigOut(saved.getId(), saved.getHostelId(), saved.getAgeMultiplierPerHour(),
                saved.getDuplicateSimilarityThreshold(), saved.getUpdatedAt());
    }

    private DuplicateSuggestionOut toSuggestionOut(DuplicateSuggestionEntity d) {
        IssueEntity src = issueRepo.findById(d.getSourceIssueId()).orElse(null);
        IssueEntity sug = issueRepo.findById(d.getSuggestedIssueId()).orElse(null);
        return new DuplicateSuggestionOut(
                d.getId(), d.getSourceIssueId(),
                src != null ? src.getTitle() : "Issue #" + d.getSourceIssueId(),
                src != null ? src.getDescription() : "",
                d.getSuggestedIssueId(),
                sug != null ? sug.getTitle() : "Issue #" + d.getSuggestedIssueId(),
                sug != null ? sug.getDescription() : "",
                d.getSimilarityScore(), d.getStatus(), d.getCreatedAt());
    }
}
