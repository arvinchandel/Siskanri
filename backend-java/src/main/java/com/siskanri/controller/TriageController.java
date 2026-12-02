package com.siskanri.controller;

import com.siskanri.domain.SuggestionStatus;
import com.siskanri.domain.UserEntity;
import com.siskanri.dto.ApiDtos.*;
import com.siskanri.security.UserPrincipal;
import com.siskanri.service.AuthService;
import com.siskanri.service.IssueService;
import com.siskanri.service.ScoringService;
import com.siskanri.service.TriageService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/triage")
@PreAuthorize("hasRole('WARDEN')")
public class TriageController {
    private final TriageService triageService;
    private final IssueService issueService;
    private final ScoringService scoringService;
    private final AuthService authService;

    public TriageController(
            TriageService triageService,
            IssueService issueService,
            ScoringService scoringService,
            AuthService authService) {
        this.triageService = triageService;
        this.issueService = issueService;
        this.scoringService = scoringService;
        this.authService = authService;
    }

    @GetMapping("/queue")
    public PriorityQueueResponse queue(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) Long campus_id,
            @RequestParam(required = false) Long hostel_id,
            @RequestParam(required = false) String status) {
        UserEntity warden = authService.requireUser(principal);
        return triageService.getPriorityQueue(campus_id, hostel_id, status, warden);
    }

    @GetMapping("/duplicates")
    public List<DuplicateSuggestionOut> duplicates(
            @RequestParam(defaultValue = "PENDING") SuggestionStatus status) {
        return triageService.listDuplicates(status);
    }

    @PostMapping("/duplicates/{suggestionId}/merge")
    public IssueDetailOut merge(
            @PathVariable Long suggestionId,
            @Valid @RequestBody(required = false) MergeDuplicateRequest req,
            @AuthenticationPrincipal UserPrincipal principal) {
        return triageService.mergeDuplicate(
                suggestionId,
                req != null ? req.target_issue_id() : null,
                authService.requireUser(principal));
    }

    @PostMapping("/duplicates/{suggestionId}/dismiss")
    public DuplicateSuggestionOut dismiss(@PathVariable Long suggestionId,
            @AuthenticationPrincipal UserPrincipal principal) {
        return triageService.dismissDuplicate(suggestionId, authService.requireUser(principal));
    }

    @PostMapping("/issues/{issueId}/review")
    public IssueDetailOut review(
            @PathVariable Long issueId,
            @Valid @RequestBody(required = false) ReviewIssueRequest req,
            @AuthenticationPrincipal UserPrincipal principal) {
        return issueService.moveToReview(
                issueId, authService.requireUser(principal), req != null ? req.note() : null);
    }

    @PostMapping("/issues/{issueId}/assign")
    public IssueDetailOut assign(
            @PathVariable Long issueId,
            @Valid @RequestBody AssignStaffRequest req,
            @AuthenticationPrincipal UserPrincipal principal) {
        return issueService.assignStaff(
                issueId, req.staff_id(), authService.requireUser(principal), req.note());
    }

    @PatchMapping("/categories/{categoryId}")
    public CategoryOut updateCategory(
            @PathVariable Long categoryId,
            @Valid @RequestBody CategoryUpdateRequest req) {
        return triageService.updateCategory(categoryId, req);
    }

    @GetMapping("/scoring-config")
    public ScoringConfigOut getScoringConfig(@AuthenticationPrincipal UserPrincipal principal) {
        var cfg = scoringService.getOrCreateGlobal(principal.id());
        return new ScoringConfigOut(cfg.getId(), cfg.getHostelId(), cfg.getAgeMultiplierPerHour(),
                cfg.getDuplicateSimilarityThreshold(), cfg.getUpdatedAt());
    }

    @PatchMapping("/scoring-config")
    public ScoringConfigOut updateScoringConfig(
            @Valid @RequestBody ScoringConfigUpdateRequest req,
            @AuthenticationPrincipal UserPrincipal principal) {
        return triageService.updateScoringConfig(req, authService.requireUser(principal));
    }
}
