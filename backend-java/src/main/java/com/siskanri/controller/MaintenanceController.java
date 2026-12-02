package com.siskanri.controller;

import com.siskanri.config.ApiException;
import com.siskanri.domain.IssueEvidenceEntity;
import com.siskanri.dto.ApiDtos.*;
import com.siskanri.repository.IssueEvidenceRepository;
import com.siskanri.security.UserPrincipal;
import com.siskanri.service.AuthService;
import com.siskanri.service.FileStorageService;
import com.siskanri.service.IssueService;
import java.util.List;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/maintenance")
public class MaintenanceController {
    private final IssueService issueService;
    private final AuthService authService;
    private final IssueEvidenceRepository evidenceRepo;
    private final FileStorageService storageService;

    public MaintenanceController(
            IssueService issueService,
            AuthService authService,
            IssueEvidenceRepository evidenceRepo,
            FileStorageService storageService) {
        this.issueService = issueService;
        this.authService = authService;
        this.evidenceRepo = evidenceRepo;
        this.storageService = storageService;
    }

    @GetMapping("/assigned")
    @PreAuthorize("hasRole('STAFF')")
    public List<IssueSummaryOut> assigned(@AuthenticationPrincipal UserPrincipal principal) {
        return issueService.listAssignedForStaff(authService.requireUser(principal));
    }

    @PostMapping("/issues/{issueId}/start")
    @PreAuthorize("hasRole('STAFF')")
    public IssueDetailOut start(
            @PathVariable Long issueId,
            @AuthenticationPrincipal UserPrincipal principal) {
        return issueService.startMaintenance(issueId, authService.requireUser(principal));
    }

    @PostMapping(value = "/issues/{issueId}/evidence", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('STAFF')")
    public EvidenceOut uploadEvidence(
            @PathVariable Long issueId,
            @RequestParam("notes") String notes,
            @RequestPart(value = "file", required = false) MultipartFile file,
            @AuthenticationPrincipal UserPrincipal principal) {
        return issueService.uploadEvidence(issueId, authService.requireUser(principal), notes, file);
    }

    @PostMapping("/issues/{issueId}/complete")
    @PreAuthorize("hasRole('STAFF')")
    public IssueDetailOut complete(
            @PathVariable Long issueId,
            @AuthenticationPrincipal UserPrincipal principal) {
        return issueService.completeForVerification(issueId, authService.requireUser(principal));
    }

    @GetMapping("/evidence/{evidenceId}/file")
    public ResponseEntity<byte[]> downloadEvidenceFile(@PathVariable Long evidenceId) {
        IssueEvidenceEntity ev = evidenceRepo.findById(evidenceId)
                .filter(e -> e.getFilePath() != null)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Evidence file not found."));
        byte[] bytes = storageService.readBytes(ev.getFilePath());
        MediaType mt = ev.getMimeType() != null
                ? MediaType.parseMediaType(ev.getMimeType())
                : MediaType.APPLICATION_OCTET_STREAM;
        return ResponseEntity.ok()
                .contentType(mt)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "inline; filename=\"" + (ev.getFileName() != null ? ev.getFileName() : "evidence") + "\"")
                .body(bytes);
    }
}
