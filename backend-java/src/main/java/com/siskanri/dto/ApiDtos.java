package com.siskanri.dto;

import com.siskanri.domain.Gender;
import com.siskanri.domain.IssueStatus;
import com.siskanri.domain.SuggestionStatus;
import com.siskanri.domain.UserRole;
import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.List;

/**
 * Centralized Java 21 record DTOs mirroring the Siskanri REST API contract.
 */
public final class ApiDtos {
    private ApiDtos() {}

    // ---- Auth ----
    public record RegisterRequest(
            @NotBlank @Email String email,
            @NotBlank @Size(min = 2, max = 120) String full_name,
            @NotBlank @Size(min = 8, max = 128) String password,
            Gender gender,
            Long campus_id,
            Long hostel_id,
            Long block_id,
            @Size(max = 32) String room_number
    ) {}

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password
    ) {}

    public record UserOut(
            Long id,
            String email,
            String full_name,
            UserRole role,
            Gender gender,
            Long campus_id,
            Long hostel_id,
            Long block_id,
            String room_number,
            Boolean is_active,
            Instant created_at
    ) {}

    public record TokenOut(
            String access_token,
            String token_type,
            UserOut user
    ) {}

    // ---- Organization & Meta ----
    public record CampusOut(
            Long id,
            String code,
            String name,
            String short_name,
            String location
    ) {}

    public record BlockOut(
            Long id,
            Long hostel_id,
            String name,
            Integer total_floors
    ) {}

    public record HostelOut(
            Long id,
            Long campus_id,
            String code,
            String name,
            String campus,
            Gender gender,
            List<BlockOut> blocks
    ) {}

    public record CategoryOut(
            Long id,
            String name,
            String description,
            Double severity_weight,
            Integer sla_hours,
            Boolean is_active,
            Instant updated_at
    ) {}

    public record CategoryUpdateRequest(
            @Positive @Max(100) Double severity_weight,
            @Positive @Max(720) Integer sla_hours,
            String description,
            Boolean is_active
    ) {}

    public record StaffWorkloadOut(
            Long id,
            String full_name,
            String email,
            Long campus_id,
            Long hostel_id,
            Integer active_ticket_count
    ) {}

    public record ScoringConfigOut(
            Long id,
            Long hostel_id,
            Double age_multiplier_per_hour,
            Double duplicate_similarity_threshold,
            Instant updated_at
    ) {}

    public record ScoringConfigUpdateRequest(
            Long hostel_id,
            @Min(0) @Max(50) Double age_multiplier_per_hour,
            @DecimalMin("0.05") @DecimalMax("0.95") Double duplicate_similarity_threshold
    ) {}

    // ---- Issues & Triage ----
    public record ScoreBreakdown(
            Integer impact_count,
            Double severity_weight,
            Double age_hours,
            Double age_multiplier_per_hour,
            Double age_component,
            Double total_score
    ) {}

    public record DuplicateCheckRequest(
            @NotNull Long hostel_id,
            @NotNull Long block_id,
            @NotNull @Min(0) @Max(50) Integer floor,
            @NotNull Long category_id,
            String title,
            @NotBlank @Size(min = 5, max = 2000) String description
    ) {}

    public record DuplicateCandidate(
            Long issue_id,
            String title,
            String description,
            IssueStatus status,
            String room_or_location,
            Integer impact_count,
            Double similarity_score,
            Instant created_at
    ) {}

    public record DuplicateCheckResponse(
            Double threshold_used,
            List<DuplicateCandidate> suggestions
    ) {}

    public record IssueCreateRequest(
            Long campus_id,
            @NotNull Long hostel_id,
            @NotNull Long block_id,
            @NotNull @Min(0) @Max(50) Integer floor,
            @NotBlank @Size(min = 1, max = 120) String room_or_location,
            @NotNull Long category_id,
            @NotBlank @Size(min = 3, max = 200) String title,
            @NotBlank @Size(min = 10, max = 4000) String description,
            Boolean is_anonymous_to_staff,
            Boolean is_urgent,
            Boolean is_anonymous_public
    ) {}

    public record EvidenceOut(
            Long id,
            Long issue_id,
            Long uploaded_by_id,
            String notes,
            String file_name,
            String mime_type,
            Long file_size,
            Instant created_at
    ) {}

    public record VerificationOut(
            Long id,
            Long issue_id,
            Long student_id,
            Boolean is_confirmed,
            String feedback,
            Instant created_at
    ) {}

    public record StatusHistoryOut(
            Long id,
            String from_status,
            String to_status,
            Long changed_by_id,
            String actor_role,
            String note,
            Instant created_at
    ) {}

    public record IssueSummaryOut(
            Long id,
            Long campus_id,
            String campus_short_name,
            Long hostel_id,
            String hostel_name,
            Long block_id,
            String block_name,
            Integer floor,
            String room_or_location,
            Long category_id,
            String category_name,
            Integer sla_hours,
            Instant sla_due_at,
            Double sla_remaining_hours,
            Boolean is_overdue,
            Boolean is_sla_escalated,
            Boolean is_anonymous_to_staff,
            Boolean is_urgent,
            Boolean is_anonymous_public,
            Boolean is_auto_escalated,
            Boolean escalated_to_warden,
            String photo_url,
            String after_photo_url,
            String title,
            String description,
            IssueStatus status,
            Integer impact_count,
            ScoreBreakdown score,
            Integer reopen_count,
            Long assigned_staff_id,
            String assigned_staff_name,
            Boolean has_user_impact,
            Boolean is_own_report,
            String reporter_name,
            Instant created_at,
            Instant updated_at,
            Instant resolved_at
    ) {}

    public record IssueDetailOut(
            Long id,
            Long campus_id,
            String campus_short_name,
            Long hostel_id,
            String hostel_name,
            Long block_id,
            String block_name,
            Integer floor,
            String room_or_location,
            Long category_id,
            String category_name,
            Integer sla_hours,
            Instant sla_due_at,
            Double sla_remaining_hours,
            Boolean is_overdue,
            Boolean is_sla_escalated,
            Boolean is_anonymous_to_staff,
            Boolean is_urgent,
            Boolean is_anonymous_public,
            Boolean is_auto_escalated,
            Boolean escalated_to_warden,
            String photo_url,
            String after_photo_url,
            String title,
            String description,
            IssueStatus status,
            Integer impact_count,
            ScoreBreakdown score,
            Integer reopen_count,
            Long assigned_staff_id,
            String assigned_staff_name,
            Boolean has_user_impact,
            Boolean is_own_report,
            String reporter_name,
            Instant created_at,
            Instant updated_at,
            Instant resolved_at,
            Long merged_into_id,
            List<EvidenceOut> evidence_items,
            List<VerificationOut> verifications,
            List<StatusHistoryOut> status_history
    ) {}

    public record IssueCreateResponse(
            IssueDetailOut issue,
            List<DuplicateCandidate> duplicate_suggestions
    ) {}

    public record ImpactConfirmResponse(
            Long issue_id,
            Integer impact_count,
            Boolean already_confirmed,
            Boolean upvoted,
            Boolean is_auto_escalated,
            ScoreBreakdown score
    ) {}

    public record IssueVerifyRequest(
            @NotNull Boolean is_confirmed,
            @Size(max = 1000) String feedback
    ) {}

    public record StudentNoteRequest(
            @NotBlank @Size(min = 2, max = 500) String note
    ) {}

    public record ReviewIssueRequest(@Size(max = 500) String note) {}

    public record AssignStaffRequest(
            @NotNull Long staff_id,
            @Size(max = 500) String note
    ) {}

    public record MergeDuplicateRequest(
            Long target_issue_id,
            @Size(max = 500) String note
    ) {}

    public record DuplicateSuggestionOut(
            Long id,
            Long source_issue_id,
            String source_title,
            String source_description,
            Long suggested_issue_id,
            String suggested_title,
            String suggested_description,
            Double similarity_score,
            SuggestionStatus status,
            Instant created_at
    ) {}

    public record PriorityQueueResponse(
            Integer total,
            List<IssueSummaryOut> items
    ) {}

    public record NotificationOut(
            Long id,
            Long issue_id,
            String event_type,
            String title,
            String message,
            Boolean is_read,
            Instant created_at
    ) {}

    // ---- Analytics ----
    public record CategoryBreakdownItem(
            Long category_id,
            String category_name,
            Long total_issues,
            Long open_issues,
            Long resolved_issues
    ) {}

    public record AnalyticsOverviewResponse(
            Long total_issues,
            Long open_queue_count,
            Long awaiting_verification_count,
            Long resolved_count,
            Long reopened_count,
            Double mean_time_to_resolution_hours,
            Long duplicate_suggestions_total,
            Long duplicate_accepted_count,
            Double duplicate_acceptance_rate,
            Long verification_confirmed_count,
            Long verification_rejected_count,
            Double verification_pass_rate,
            List<CategoryBreakdownItem> category_breakdown
    ) {}

    public record CampusPulseResponse(
            Long issues_fixed_this_month,
            Double avg_resolution_hours,
            Double student_verified_rate,
            Long active_campuses
    ) {}

    // ---- AI Proxy DTOs ----
    public record IrisChatRequest(
            @NotBlank @Size(max = 2000) String message,
            String session_id
    ) {}

    public record IrisChatResponse(
            String session_id,
            String reply,
            Boolean refused_off_topic,
            Integer strikes,
            Integer max_strikes,
            Boolean blocked,
            String blocked_until,
            Integer retry_after_seconds
    ) {}
}
