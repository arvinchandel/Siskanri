package com.siskanri.service;

import com.siskanri.config.ApiException;
import com.siskanri.domain.*;
import com.siskanri.dto.ApiDtos.*;
import com.siskanri.repository.*;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
public class IssueService {
    private final IssueRepository issueRepo;
    private final CampusRepository campusRepo;
    private final HostelRepository hostelRepo;
    private final BlockRepository blockRepo;
    private final CategoryRepository categoryRepo;
    private final UserRepository userRepo;
    private final IssueImpactRepository impactRepo;
    private final IssueEvidenceRepository evidenceRepo;
    private final IssueVerificationRepository verificationRepo;
    private final IssueStatusHistoryRepository historyRepo;
    private final DuplicateSuggestionRepository dupRepo;
    private final NotificationRepository notificationRepo;
    private final NativeDbmsRepository nativeRepo;
    private final ScoringService scoringService;
    private final FileStorageService storageService;

    public IssueService(
            IssueRepository issueRepo,
            CampusRepository campusRepo,
            HostelRepository hostelRepo,
            BlockRepository blockRepo,
            CategoryRepository categoryRepo,
            UserRepository userRepo,
            IssueImpactRepository impactRepo,
            IssueEvidenceRepository evidenceRepo,
            IssueVerificationRepository verificationRepo,
            IssueStatusHistoryRepository historyRepo,
            DuplicateSuggestionRepository dupRepo,
            NotificationRepository notificationRepo,
            NativeDbmsRepository nativeRepo,
            ScoringService scoringService,
            FileStorageService storageService) {
        this.issueRepo = issueRepo;
        this.campusRepo = campusRepo;
        this.hostelRepo = hostelRepo;
        this.blockRepo = blockRepo;
        this.categoryRepo = categoryRepo;
        this.userRepo = userRepo;
        this.impactRepo = impactRepo;
        this.evidenceRepo = evidenceRepo;
        this.verificationRepo = verificationRepo;
        this.historyRepo = historyRepo;
        this.dupRepo = dupRepo;
        this.notificationRepo = notificationRepo;
        this.nativeRepo = nativeRepo;
        this.scoringService = scoringService;
        this.storageService = storageService;
    }

    public DuplicateCheckResponse checkDuplicates(DuplicateCheckRequest req) {
        var cfg = scoringService.getEffectiveConfig(req.hostel_id());
        String queryText = ((req.title() == null ? "" : req.title()) + " " + req.description()).trim();

        List<DuplicateCandidate> out = new ArrayList<>();
        try {
            var rows = nativeRepo.findFulltextDuplicates(req.hostel_id(), req.category_id(), queryText, 5);
            double maxRel = rows.stream().mapToDouble(NativeDbmsRepository.FulltextMatchRow::relevance).max().orElse(1.0);
            for (var r : rows) {
                double norm = Math.min(0.96, Math.max(0.4, r.relevance() / Math.max(1.0, maxRel)));
                out.add(new DuplicateCandidate(
                        r.id(), r.title(), r.description(), r.status(),
                        r.roomOrLocation(), r.impactCount(), Math.round(norm * 100.0) / 100.0, r.createdAt()));
            }
        } catch (Exception ignored) {
            // Fallback in environments without MySQL FULLTEXT (e.g. H2 unit test)
        }
        return new DuplicateCheckResponse(cfg.duplicateThreshold(), out);
    }

    @Transactional
    public IssueCreateResponse createIssue(IssueCreateRequest req, UserEntity reporter) {
        HostelEntity hostel = hostelRepo.findById(req.hostel_id())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Hostel not found."));
        blockRepo.findById(req.block_id())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Block not found."));
        CategoryEntity category = categoryRepo.findById(req.category_id())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Category not found."));

        Instant now = Instant.now();
        IssueEntity issue = new IssueEntity();
        issue.setCampusId(req.campus_id() != null ? req.campus_id() : hostel.getCampusId());
        issue.setHostelId(hostel.getId());
        issue.setBlockId(req.block_id());
        issue.setFloor(req.floor());
        issue.setRoomOrLocation(req.room_or_location().trim());
        issue.setCategoryId(category.getId());
        issue.setReporterId(reporter.getId());
        issue.setTitle(req.title().trim());
        issue.setDescription(req.description().trim());
        issue.setStatus(IssueStatus.OPEN);
        issue.setImpactCount(1);
        issue.setIsAnonymousToStaff(Boolean.TRUE.equals(req.is_anonymous_to_staff()));
        issue.setIsUrgent(Boolean.TRUE.equals(req.is_urgent()));
        issue.setIsAnonymousPublic(Boolean.TRUE.equals(req.is_anonymous_public()));
        issue.setIsAutoEscalated(false);
        issue.setSlaDueAt(now.plus(category.getSlaHours(), ChronoUnit.HOURS));
        issue.setUpdatedAt(now);

        var cfg = scoringService.getEffectiveConfig(hostel.getId());
        issue.setCachedScore(category.getSeverityWeight());
        IssueEntity saved = issueRepo.save(issue);

        IssueImpactEntity impact = new IssueImpactEntity();
        impact.setIssueId(saved.getId());
        impact.setStudentId(reporter.getId());
        impactRepo.save(impact);

        IssueStatusHistoryEntity hist = new IssueStatusHistoryEntity();
        hist.setIssueId(saved.getId());
        hist.setFromStatus(null);
        hist.setToStatus(IssueStatus.OPEN.name());
        hist.setChangedById(reporter.getId());
        hist.setActorRole(reporter.getRole().name());
        hist.setNote("Initial ticket submitted");
        historyRepo.save(hist);

        var dupCheck = checkDuplicates(new DuplicateCheckRequest(
                saved.getHostelId(), saved.getBlockId(), saved.getFloor(),
                saved.getCategoryId(), saved.getTitle(), saved.getDescription()));

        for (var cand : dupCheck.suggestions()) {
            if (!Objects.equals(cand.issue_id(), saved.getId())) {
                DuplicateSuggestionEntity sug = new DuplicateSuggestionEntity();
                sug.setSourceIssueId(saved.getId());
                sug.setSuggestedIssueId(cand.issue_id());
                sug.setSimilarityScore(cand.similarity_score());
                sug.setStatus(SuggestionStatus.PENDING);
                dupRepo.save(sug);
            }
        }

        if (cfg.duplicateThreshold() > 0 && saved.getCachedScore() != null) {
            saved.setCachedScore(scoringService.computeScore(saved, category, cfg.ageMultiplierPerHour()).total_score());
        }

        return new IssueCreateResponse(toDetailOut(saved, reporter), dupCheck.suggestions());
    }

    public List<IssueSummaryOut> listNearby(UserEntity viewer, Long campusId, Long hostelId, boolean includeResolved) {
        return listNearby(viewer, campusId, hostelId, null, null, "urgent", includeResolved);
    }

    public List<IssueSummaryOut> listNearby(
            UserEntity viewer,
            Long campusId,
            Long hostelId,
            Integer floor,
            Long categoryId,
            String sort,
            boolean includeResolved) {
        List<IssueEntity> all = issueRepo.findAll();
        Comparator<IssueEntity> cmp;
        if ("upvotes".equalsIgnoreCase(sort)) {
            cmp = Comparator.comparing(IssueEntity::getImpactCount, Comparator.nullsLast(Comparator.naturalOrder()))
                    .reversed()
                    .thenComparing(IssueEntity::getCachedScore, Comparator.reverseOrder());
        } else if ("newest".equalsIgnoreCase(sort)) {
            cmp = Comparator.comparing(IssueEntity::getCreatedAt).reversed();
        } else {
            cmp = Comparator.comparing((IssueEntity i) -> Boolean.TRUE.equals(i.getIsAutoEscalated()) || Boolean.TRUE.equals(i.getIsUrgent()))
                    .reversed()
                    .thenComparing(IssueEntity::getCachedScore, Comparator.reverseOrder())
                    .thenComparing(IssueEntity::getCreatedAt, Comparator.reverseOrder());
        }

        return all.stream()
                .filter(i -> i.getMergedIntoId() == null && i.getStatus() != IssueStatus.MERGED)
                .filter(i -> includeResolved || i.getStatus() != IssueStatus.RESOLVED)
                .filter(i -> campusId == null || Objects.equals(i.getCampusId(), campusId))
                .filter(i -> hostelId == null || Objects.equals(i.getHostelId(), hostelId))
                .filter(i -> floor == null || Objects.equals(i.getFloor(), floor))
                .filter(i -> categoryId == null || Objects.equals(i.getCategoryId(), categoryId))
                .sorted(cmp)
                .map(i -> toSummaryOut(i, viewer))
                .toList();
    }

    public List<IssueSummaryOut> listMyIssues(UserEntity student) {
        return issueRepo.findStudentOwnOrImpacted(student.getId()).stream()
                .map(i -> toSummaryOut(i, student))
                .toList();
    }

    public IssueDetailOut getIssueDetail(Long issueId, UserEntity viewer) {
        IssueEntity issue = getIssueOr404(issueId);
        if (viewer.getRole() == UserRole.STAFF && !Objects.equals(issue.getAssignedStaffId(), viewer.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Maintenance staff can only view assigned issues.");
        }
        return toDetailOut(issue, viewer);
    }

    @Transactional
    public ImpactConfirmResponse confirmImpact(Long issueId, UserEntity student) {
        return applyUpvote(issueId, student, false);
    }

    @Transactional
    public ImpactConfirmResponse toggleUpvote(Long issueId, UserEntity student) {
        return applyUpvote(issueId, student, true);
    }

    private ImpactConfirmResponse applyUpvote(Long issueId, UserEntity student, boolean allowToggle) {
        IssueEntity issue = getIssueOr404(issueId);
        var existingOpt = impactRepo.findByIssueIdAndStudentId(issueId, student.getId());
        boolean already = existingOpt.isPresent();
        boolean upvotedNow = already;

        if (!already) {
            try {
                IssueImpactEntity imp = new IssueImpactEntity();
                imp.setIssueId(issueId);
                imp.setStudentId(student.getId());
                impactRepo.save(imp);
                upvotedNow = true;
            } catch (DataIntegrityViolationException ex) {
                already = true;
                upvotedNow = true;
            }
        } else if (allowToggle) {
            impactRepo.delete(existingOpt.get());
            impactRepo.flush();
            upvotedNow = false;
        }

        int count = (int) Math.max(1, impactRepo.countByIssueId(issueId));
        issue.setImpactCount(count);

        // Auto-Escalation Rule: 5+ upvotes escalates issue to URGENT FIRST priority
        if (count >= 5 && !Boolean.TRUE.equals(issue.getIsAutoEscalated())) {
            issue.setIsAutoEscalated(true);
            issue.setIsUrgent(true);
            IssueStatusHistoryEntity escHist = new IssueStatusHistoryEntity();
            escHist.setIssueId(issue.getId());
            escHist.setFromStatus(issue.getStatus().name());
            escHist.setToStatus(issue.getStatus().name());
            escHist.setChangedById(student.getId());
            escHist.setActorRole("SYSTEM");
            escHist.setNote("Auto-escalated to URGENT FIRST after reaching 5+ student upvotes.");
            historyRepo.save(escHist);

            userRepo.findByRoleAndIsActiveTrueOrderByFullNameAsc(UserRole.WARDEN).forEach(w -> {
                NotificationEntity n = new NotificationEntity();
                n.setUserId(w.getId());
                n.setIssueId(issue.getId());
                n.setEventType("SLA_ESCALATED");
                n.setTitle("5+ Upvote Auto-Escalation — #" + issue.getId());
                n.setMessage("'" + issue.getTitle() + "' reached " + count + " student upvotes and is now URGENT FIRST.");
                notificationRepo.save(n);
            });
        }

        CategoryEntity cat = categoryRepo.findById(issue.getCategoryId()).orElseThrow();
        var cfg = scoringService.getEffectiveConfig(issue.getHostelId());
        ScoreBreakdown score = scoringService.computeScore(issue, cat, cfg.ageMultiplierPerHour());
        issue.setCachedScore(score.total_score());
        issue.setUpdatedAt(Instant.now());
        issueRepo.save(issue);
        return new ImpactConfirmResponse(
                issueId, issue.getImpactCount(), already, upvotedNow,
                Boolean.TRUE.equals(issue.getIsAutoEscalated()), score);
    }

    @Transactional
    public IssueDetailOut uploadInitialPhoto(Long issueId, UserEntity student, MultipartFile file) {
        IssueEntity issue = getIssueOr404(issueId);
        if (!Objects.equals(issue.getReporterId(), student.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only the reporting student can attach an initial photo.");
        }
        var stored = storageService.save(issueId, file);
        issue.setPhotoUrl("/api/v1/issues/" + issueId + "/photo?key=" + stored.storageKey());
        issue.setUpdatedAt(Instant.now());
        return toDetailOut(issueRepo.save(issue), student);
    }

    public byte[] loadPhotoByKey(String key) {
        return storageService.readBytes(key);
    }

    @Transactional
    public IssueDetailOut verifyOrReopen(Long issueId, IssueVerifyRequest req, UserEntity student) {
        IssueEntity issue = getIssueOr404(issueId);
        if (issue.getStatus() != IssueStatus.AWAITING_VERIFICATION) {
            throw new ApiException(HttpStatus.CONFLICT, "Issue must be AWAITING_VERIFICATION to verify or reopen.");
        }
        if (!req.is_confirmed() && (req.feedback() == null || req.feedback().isBlank())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Feedback is required when reopening a ticket.");
        }

        try {
            nativeRepo.setAuditActor(student.getId());
        } catch (Exception ignored) {}

        IssueVerificationEntity ver = new IssueVerificationEntity();
        ver.setIssueId(issueId);
        ver.setStudentId(student.getId());
        ver.setIsConfirmed(req.is_confirmed());
        ver.setFeedback(req.feedback());
        verificationRepo.save(ver);

        if (req.is_confirmed()) {
            issue.setStatus(IssueStatus.RESOLVED);
            issue.setResolvedAt(Instant.now());
        } else {
            issue.setStatus(IssueStatus.REOPENED);
            issue.setReopenCount(issue.getReopenCount() + 1);
            issue.setResolvedAt(null);
        }
        issue.setUpdatedAt(Instant.now());
        IssueEntity saved = issueRepo.save(issue);

        return toDetailOut(saved, student);
    }

    @Transactional
    public IssueDetailOut nudgeWarden(Long issueId, UserEntity student) {
        IssueEntity issue = getIssueOr404(issueId);
        if (issue.getStatus() == IssueStatus.RESOLVED) {
            throw new ApiException(HttpStatus.CONFLICT, "Resolved issues cannot be nudged.");
        }
        IssueStatusHistoryEntity h = new IssueStatusHistoryEntity();
        h.setIssueId(issue.getId());
        h.setFromStatus(issue.getStatus().name());
        h.setToStatus(issue.getStatus().name());
        h.setChangedById(student.getId());
        h.setActorRole("STUDENT");
        h.setNote("Student nudged Warden for priority follow-up.");
        historyRepo.save(h);

        userRepo.findByRoleAndIsActiveTrueOrderByFullNameAsc(UserRole.WARDEN).forEach(w -> {
            NotificationEntity n = new NotificationEntity();
            n.setUserId(w.getId());
            n.setIssueId(issue.getId());
            n.setEventType("SLA_ESCALATED");
            n.setTitle("Student Nudge — #" + issue.getId());
            n.setMessage(student.getFullName() + " requested an update on '" + issue.getTitle() + "'.");
            notificationRepo.save(n);
        });

        issue.setUpdatedAt(Instant.now());
        return toDetailOut(issueRepo.save(issue), student);
    }

    @Transactional
    public IssueDetailOut addStudentNote(Long issueId, String note, UserEntity student) {
        IssueEntity issue = getIssueOr404(issueId);
        IssueStatusHistoryEntity h = new IssueStatusHistoryEntity();
        h.setIssueId(issue.getId());
        h.setFromStatus(issue.getStatus().name());
        h.setToStatus(issue.getStatus().name());
        h.setChangedById(student.getId());
        h.setActorRole("STUDENT");
        h.setNote(note.trim());
        historyRepo.save(h);
        issue.setUpdatedAt(Instant.now());
        return toDetailOut(issueRepo.save(issue), student);
    }

    @Transactional
    public IssueDetailOut cancelReport(Long issueId, UserEntity student) {
        IssueEntity issue = getIssueOr404(issueId);
        if (!Objects.equals(issue.getReporterId(), student.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only the reporting student can cancel this report.");
        }
        if (issue.getStatus() != IssueStatus.OPEN && issue.getStatus() != IssueStatus.IN_REVIEW) {
            throw new ApiException(HttpStatus.CONFLICT, "Only OPEN or IN_REVIEW reports can be cancelled.");
        }
        IssueStatusHistoryEntity h = new IssueStatusHistoryEntity();
        h.setIssueId(issue.getId());
        h.setFromStatus(issue.getStatus().name());
        h.setToStatus(IssueStatus.RESOLVED.name());
        h.setChangedById(student.getId());
        h.setActorRole("STUDENT");
        h.setNote("Report withdrawn / cancelled by student.");
        historyRepo.save(h);

        issue.setStatus(IssueStatus.RESOLVED);
        issue.setResolvedAt(Instant.now());
        issue.setUpdatedAt(Instant.now());
        return toDetailOut(issueRepo.save(issue), student);
    }

    @Transactional
    public IssueDetailOut moveToReview(Long issueId, UserEntity warden, String note) {
        IssueEntity issue = getIssueOr404(issueId);
        if (issue.getStatus() != IssueStatus.OPEN && issue.getStatus() != IssueStatus.REOPENED) {
            throw new ApiException(HttpStatus.CONFLICT, "Only OPEN or REOPENED issues can move to IN_REVIEW.");
        }
        try {
            nativeRepo.setAuditActor(warden.getId());
        } catch (Exception ignored) {}
        issue.setStatus(IssueStatus.IN_REVIEW);
        issue.setUpdatedAt(Instant.now());
        IssueEntity saved = issueRepo.save(issue);
        return toDetailOut(saved, warden);
    }

    @Transactional
    public IssueDetailOut assignStaff(Long issueId, Long staffId, UserEntity warden, String note) {
        IssueEntity issue = getIssueOr404(issueId);
        UserEntity staff = userRepo.findById(staffId)
                .filter(u -> u.getRole() == UserRole.STAFF)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Maintenance staff member not found."));

        try {
            nativeRepo.setAuditActor(warden.getId());
        } catch (Exception ignored) {}

        issue.setAssignedStaffId(staff.getId());
        issue.setStatus(IssueStatus.ASSIGNED);
        issue.setAssignedAt(Instant.now());
        issue.setUpdatedAt(Instant.now());
        IssueEntity saved = issueRepo.save(issue);

        NotificationEntity notif = new NotificationEntity();
        notif.setUserId(staff.getId());
        notif.setIssueId(saved.getId());
        notif.setEventType("ISSUE_ASSIGNED");
        notif.setTitle("New Ticket Assigned #" + saved.getId());
        notif.setMessage("Warden dispatched '" + saved.getTitle() + "' to you.");
        notificationRepo.save(notif);

        return toDetailOut(saved, warden);
    }

    public List<IssueSummaryOut> listAssignedForStaff(UserEntity staff) {
        return issueRepo.findByAssignedStaffIdAndMergedIntoIdIsNullOrderByCachedScoreDescAssignedAtDesc(staff.getId())
                .stream()
                .filter(i -> i.getStatus() != IssueStatus.MERGED)
                .map(i -> toSummaryOut(i, staff))
                .toList();
    }

    @Transactional
    public IssueDetailOut startMaintenance(Long issueId, UserEntity staff) {
        IssueEntity issue = getIssueOr404(issueId);
        if (!Objects.equals(issue.getAssignedStaffId(), staff.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Ticket is not assigned to you.");
        }
        if (issue.getStatus() != IssueStatus.ASSIGNED && issue.getStatus() != IssueStatus.REOPENED) {
            throw new ApiException(HttpStatus.CONFLICT, "Only ASSIGNED or REOPENED tickets can start.");
        }
        try {
            nativeRepo.setAuditActor(staff.getId());
        } catch (Exception ignored) {}
        issue.setStatus(IssueStatus.IN_PROGRESS);
        issue.setUpdatedAt(Instant.now());
        return toDetailOut(issueRepo.save(issue), staff);
    }

    @Transactional
    public EvidenceOut uploadEvidence(Long issueId, UserEntity staff, String notes, MultipartFile file) {
        IssueEntity issue = getIssueOr404(issueId);
        if (!Objects.equals(issue.getAssignedStaffId(), staff.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only assigned staff may upload evidence.");
        }
        var stored = (file != null && !file.isEmpty()) ? storageService.save(issueId, file) : null;
        IssueEvidenceEntity ev = new IssueEvidenceEntity();
        ev.setIssueId(issueId);
        ev.setUploadedById(staff.getId());
        ev.setNotes(notes.trim());
        if (stored != null) {
            ev.setFilePath(stored.storageKey());
            ev.setFileName(stored.fileName());
            ev.setMimeType(stored.mimeType());
            ev.setFileSize(stored.fileSize());
        }
        IssueEvidenceEntity saved = evidenceRepo.save(ev);
        return new EvidenceOut(
                saved.getId(), saved.getIssueId(), saved.getUploadedById(), saved.getNotes(),
                saved.getFileName(), saved.getMimeType(), saved.getFileSize(), saved.getCreatedAt());
    }

    @Transactional
    public IssueDetailOut completeForVerification(Long issueId, UserEntity staff) {
        IssueEntity issue = getIssueOr404(issueId);
        if (!Objects.equals(issue.getAssignedStaffId(), staff.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Ticket is not assigned to you.");
        }
        if (evidenceRepo.findByIssueIdOrderByCreatedAtAsc(issueId).isEmpty()) {
            throw new ApiException(HttpStatus.CONFLICT, "Upload repair evidence before marking work complete.");
        }
        try {
            nativeRepo.setAuditActor(staff.getId());
        } catch (Exception ignored) {}
        issue.setStatus(IssueStatus.AWAITING_VERIFICATION);
        issue.setUpdatedAt(Instant.now());
        IssueEntity saved = issueRepo.save(issue);

        NotificationEntity notif = new NotificationEntity();
        notif.setUserId(issue.getReporterId());
        notif.setIssueId(saved.getId());
        notif.setEventType("VERIFICATION_REQUESTED");
        notif.setTitle("Verify Repair for Ticket #" + saved.getId());
        notif.setMessage("Maintenance uploaded evidence for '" + saved.getTitle() + "'. Confirm fix or reopen.");
        notificationRepo.save(notif);

        return toDetailOut(saved, staff);
    }

    public IssueEntity getIssueOr404(Long id) {
        return issueRepo.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Issue #" + id + " not found."));
    }

    /** Feature 5: Masks student identity & exact room in Staff responses when is_anonymous_to_staff is enabled. */
    public IssueSummaryOut toSummaryOut(IssueEntity issue, UserEntity viewer) {
        CampusEntity campus = campusRepo.findById(issue.getCampusId()).orElse(null);
        HostelEntity hostel = hostelRepo.findById(issue.getHostelId()).orElse(null);
        BlockEntity block = blockRepo.findById(issue.getBlockId()).orElse(null);
        CategoryEntity cat = categoryRepo.findById(issue.getCategoryId()).orElseThrow();
        UserEntity reporter = userRepo.findById(issue.getReporterId()).orElse(null);
        UserEntity staff = issue.getAssignedStaffId() == null ? null : userRepo.findById(issue.getAssignedStaffId()).orElse(null);

        var cfg = scoringService.getEffectiveConfig(issue.getHostelId());
        ScoreBreakdown score = scoringService.computeScore(issue, cat, cfg.ageMultiplierPerHour());
        boolean maskForStaff = Boolean.TRUE.equals(issue.getIsAnonymousToStaff())
                && viewer != null
                && viewer.getRole() == UserRole.STAFF;

        String visibleReporter = maskForStaff
                ? "Anonymous Student (Warden-Only)"
                : (reporter != null ? reporter.getFullName() : "Student");
        String visibleRoom = maskForStaff
                ? "Protected Room (Floor " + issue.getFloor() + ")"
                : issue.getRoomOrLocation();

        boolean hasImpact = viewer != null && impactRepo.existsByIssueIdAndStudentId(issue.getId(), viewer.getId());
        boolean isOwn = viewer != null && Objects.equals(issue.getReporterId(), viewer.getId());

        if (!maskForStaff && Boolean.TRUE.equals(issue.getIsAnonymousPublic())
                && viewer != null && viewer.getRole() == UserRole.STUDENT && !isOwn) {
            String roomLower = issue.getRoomOrLocation() != null ? issue.getRoomOrLocation().toLowerCase() : "";
            boolean isCommon = roomLower.contains("common") || roomLower.contains("corridor")
                    || roomLower.contains("washroom") || roomLower.contains("mess");
            visibleReporter = isCommon
                    ? "Floor " + issue.getFloor() + " • Verified Student"
                    : "Room " + issue.getRoomOrLocation() + " • Verified Student";
        }

        boolean escalatedToWarden = Boolean.TRUE.equals(issue.getIsUrgent())
                && issue.getStatus() != IssueStatus.RESOLVED
                && issue.getStatus() != IssueStatus.MERGED
                && Duration.between(issue.getUpdatedAt(), Instant.now()).toHours() >= 24;

        String afterPhotoUrl = evidenceRepo.findByIssueIdOrderByCreatedAtAsc(issue.getId()).stream()
                .filter(ev -> ev.getFilePath() != null && !ev.getFilePath().isBlank())
                .reduce((first, second) -> second)
                .map(ev -> "/api/v1/maintenance/evidence/" + ev.getId() + "/file")
                .orElse(null);

        return new IssueSummaryOut(
                issue.getId(),
                issue.getCampusId(),
                campus != null ? campus.getShortName() : "Campus",
                issue.getHostelId(),
                hostel != null ? hostel.getName() : "Hostel",
                issue.getBlockId(),
                block != null ? block.getName() : "Block",
                issue.getFloor(),
                visibleRoom,
                issue.getCategoryId(),
                cat.getName(),
                cat.getSlaHours(),
                issue.getSlaDueAt(),
                scoringService.computeSlaRemainingHours(issue),
                scoringService.isOverdue(issue),
                issue.getIsSlaEscalated(),
                issue.getIsAnonymousToStaff(),
                issue.getIsUrgent(),
                issue.getIsAnonymousPublic(),
                issue.getIsAutoEscalated(),
                escalatedToWarden,
                issue.getPhotoUrl(),
                afterPhotoUrl,
                issue.getTitle(),
                issue.getDescription(),
                issue.getStatus(),
                issue.getImpactCount(),
                score,
                issue.getReopenCount(),
                issue.getAssignedStaffId(),
                staff != null ? staff.getFullName() : null,
                hasImpact,
                isOwn,
                visibleReporter,
                issue.getCreatedAt(),
                issue.getUpdatedAt(),
                issue.getResolvedAt()
        );
    }

    public IssueDetailOut toDetailOut(IssueEntity issue, UserEntity viewer) {
        IssueSummaryOut sum = toSummaryOut(issue, viewer);
        var evList = evidenceRepo.findByIssueIdOrderByCreatedAtAsc(issue.getId()).stream()
                .map(ev -> new EvidenceOut(
                        ev.getId(), ev.getIssueId(), ev.getUploadedById(), ev.getNotes(),
                        ev.getFileName(), ev.getMimeType(), ev.getFileSize(), ev.getCreatedAt()))
                .toList();
        var verList = verificationRepo.findByIssueIdOrderByCreatedAtAsc(issue.getId()).stream()
                .map(v -> new VerificationOut(
                        v.getId(), v.getIssueId(), v.getStudentId(),
                        v.getIsConfirmed(), v.getFeedback(), v.getCreatedAt()))
                .toList();
        var histList = historyRepo.findByIssueIdOrderByCreatedAtAsc(issue.getId()).stream()
                .map(h -> {
                    String role = h.getActorRole();
                    if (role == null || role.isBlank()) {
                        role = userRepo.findById(h.getChangedById())
                                .map(u -> u.getRole().name())
                                .orElse("SYSTEM");
                    }
                    return new StatusHistoryOut(
                            h.getId(), h.getFromStatus(), h.getToStatus(),
                            h.getChangedById(), role, h.getNote(), h.getCreatedAt());
                })
                .toList();

        return new IssueDetailOut(
                sum.id(), sum.campus_id(), sum.campus_short_name(), sum.hostel_id(), sum.hostel_name(),
                sum.block_id(), sum.block_name(), sum.floor(), sum.room_or_location(),
                sum.category_id(), sum.category_name(), sum.sla_hours(), sum.sla_due_at(),
                sum.sla_remaining_hours(), sum.is_overdue(), sum.is_sla_escalated(),
                sum.is_anonymous_to_staff(), sum.is_urgent(), sum.is_anonymous_public(),
                sum.is_auto_escalated(), sum.escalated_to_warden(), sum.photo_url(), sum.after_photo_url(),
                sum.title(), sum.description(), sum.status(),
                sum.impact_count(), sum.score(), sum.reopen_count(), sum.assigned_staff_id(),
                sum.assigned_staff_name(), sum.has_user_impact(), sum.is_own_report(),
                sum.reporter_name(), sum.created_at(), sum.updated_at(), sum.resolved_at(),
                issue.getMergedIntoId(), evList, verList, histList
        );
    }
}
