package com.siskanri.controller;

import com.siskanri.domain.UserEntity;
import com.siskanri.dto.ApiDtos.*;
import com.siskanri.security.UserPrincipal;
import com.siskanri.service.AuthService;
import com.siskanri.service.IssueService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/issues")
public class IssueController {
    private final IssueService issueService;
    private final AuthService authService;

    public IssueController(IssueService issueService, AuthService authService) {
        this.issueService = issueService;
        this.authService = authService;
    }

    @PostMapping("/check-duplicates")
    public DuplicateCheckResponse checkDuplicates(@Valid @RequestBody DuplicateCheckRequest req) {
        return issueService.checkDuplicates(req);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('STUDENT')")
    public IssueCreateResponse createIssue(
            @Valid @RequestBody IssueCreateRequest req,
            @AuthenticationPrincipal UserPrincipal principal) {
        UserEntity student = authService.requireUser(principal);
        return issueService.createIssue(req, student);
    }

    @GetMapping("/nearby")
    public List<IssueSummaryOut> nearby(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) Long campus_id,
            @RequestParam(required = false) Long hostel_id,
            @RequestParam(required = false) Integer floor,
            @RequestParam(required = false) Long category_id,
            @RequestParam(defaultValue = "urgent") String sort,
            @RequestParam(defaultValue = "false") boolean include_resolved) {
        UserEntity viewer = authService.requireUser(principal);
        return issueService.listNearby(viewer, campus_id, hostel_id, floor, category_id, sort, include_resolved);
    }

    @GetMapping("/my")
    @PreAuthorize("hasRole('STUDENT')")
    public List<IssueSummaryOut> myIssues(@AuthenticationPrincipal UserPrincipal principal) {
        return issueService.listMyIssues(authService.requireUser(principal));
    }

    @GetMapping("/{issueId}")
    public IssueDetailOut detail(
            @PathVariable Long issueId,
            @AuthenticationPrincipal UserPrincipal principal) {
        return issueService.getIssueDetail(issueId, authService.requireUser(principal));
    }

    @PostMapping("/{issueId}/impact")
    @PreAuthorize("hasRole('STUDENT')")
    public ImpactConfirmResponse confirmImpact(
            @PathVariable Long issueId,
            @AuthenticationPrincipal UserPrincipal principal) {
        return issueService.confirmImpact(issueId, authService.requireUser(principal));
    }

    @PostMapping("/{issueId}/upvote")
    @PreAuthorize("hasRole('STUDENT')")
    public ImpactConfirmResponse toggleUpvote(
            @PathVariable Long issueId,
            @AuthenticationPrincipal UserPrincipal principal) {
        return issueService.toggleUpvote(issueId, authService.requireUser(principal));
    }

    @PostMapping(value = "/{issueId}/photo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('STUDENT')")
    public IssueDetailOut uploadPhoto(
            @PathVariable Long issueId,
            @RequestPart("file") MultipartFile file,
            @AuthenticationPrincipal UserPrincipal principal) {
        return issueService.uploadInitialPhoto(issueId, authService.requireUser(principal), file);
    }

    @GetMapping("/{issueId}/photo")
    public ResponseEntity<byte[]> getPhoto(@RequestParam("key") String key) {
        byte[] bytes = issueService.loadPhotoByKey(key);
        return ResponseEntity.ok().contentType(MediaType.IMAGE_JPEG).body(bytes);
    }

    @PostMapping("/{issueId}/verify")
    @PreAuthorize("hasRole('STUDENT')")
    public IssueDetailOut verify(
            @PathVariable Long issueId,
            @Valid @RequestBody IssueVerifyRequest req,
            @AuthenticationPrincipal UserPrincipal principal) {
        return issueService.verifyOrReopen(issueId, req, authService.requireUser(principal));
    }

    @PostMapping("/{issueId}/nudge")
    @PreAuthorize("hasRole('STUDENT')")
    public IssueDetailOut nudge(
            @PathVariable Long issueId,
            @AuthenticationPrincipal UserPrincipal principal) {
        return issueService.nudgeWarden(issueId, authService.requireUser(principal));
    }

    @PostMapping("/{issueId}/notes")
    @PreAuthorize("hasRole('STUDENT')")
    public IssueDetailOut addNote(
            @PathVariable Long issueId,
            @Valid @RequestBody StudentNoteRequest req,
            @AuthenticationPrincipal UserPrincipal principal) {
        return issueService.addStudentNote(issueId, req.note(), authService.requireUser(principal));
    }

    @PostMapping("/{issueId}/cancel")
    @PreAuthorize("hasRole('STUDENT')")
    public IssueDetailOut cancel(
            @PathVariable Long issueId,
            @AuthenticationPrincipal UserPrincipal principal) {
        return issueService.cancelReport(issueId, authService.requireUser(principal));
    }
}
