package com.siskanri.service;

import com.siskanri.domain.*;
import com.siskanri.repository.*;
import java.time.Instant;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Scheduled hourly job recalculating issue Age (A) scores and auto-escalating overdue SLA issues.
 */
@Service
public class SlaEscalationScheduler {
    private static final Logger log = LoggerFactory.getLogger(SlaEscalationScheduler.class);

    private final IssueRepository issueRepo;
    private final CategoryRepository categoryRepo;
    private final UserRepository userRepo;
    private final NotificationRepository notificationRepo;
    private final ScoringService scoringService;

    public SlaEscalationScheduler(
            IssueRepository issueRepo,
            CategoryRepository categoryRepo,
            UserRepository userRepo,
            NotificationRepository notificationRepo,
            ScoringService scoringService) {
        this.issueRepo = issueRepo;
        this.categoryRepo = categoryRepo;
        this.userRepo = userRepo;
        this.notificationRepo = notificationRepo;
        this.scoringService = scoringService;
    }

    @Scheduled(fixedRate = 3600_000)
    @Transactional
    public void runHourlySlaCheck() {
        Instant now = Instant.now();

        // 1. Flag and escalate overdue active issues
        List<IssueEntity> overdue = issueRepo.findOverdueUnescalated(now);
        List<UserEntity> wardens = userRepo.findByRoleOrderByFullNameAsc(UserRole.WARDEN);
        for (IssueEntity issue : overdue) {
            issue.setIsSlaEscalated(true);
            issueRepo.save(issue);
            for (UserEntity w : wardens) {
                NotificationEntity n = new NotificationEntity();
                n.setUserId(w.getId());
                n.setIssueId(issue.getId());
                n.setEventType("SLA_ESCALATED");
                n.setTitle("SLA Overdue Escalation — Ticket #" + issue.getId());
                n.setMessage("Issue '" + issue.getTitle() + "' exceeded its category SLA target.");
                notificationRepo.save(n);
            }
        }

        // 2. Refresh cached priority scores across active tickets
        List<IssueEntity> active = issueRepo
                .findByMergedIntoIdIsNullAndStatusNotOrderByCachedScoreDescCreatedAtDesc(IssueStatus.RESOLVED);
        for (IssueEntity issue : active) {
            if (issue.getStatus() == IssueStatus.MERGED) continue;
            categoryRepo.findById(issue.getCategoryId()).ifPresent(cat -> {
                var cfg = scoringService.getEffectiveConfig(issue.getHostelId());
                issue.setCachedScore(scoringService.computeScore(issue, cat, cfg.ageMultiplierPerHour()).total_score());
                issueRepo.save(issue);
            });
        }

        log.info("Hourly SLA escalation & score refresh completed: escalated={}, refreshed={}",
                overdue.size(), active.size());
    }
}
