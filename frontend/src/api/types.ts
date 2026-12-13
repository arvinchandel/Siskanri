export type UserRole = "STUDENT" | "WARDEN" | "STAFF";

export type IssueStatus =
  | "OPEN"
  | "IN_REVIEW"
  | "ASSIGNED"
  | "IN_PROGRESS"
  | "AWAITING_VERIFICATION"
  | "RESOLVED"
  | "REOPENED"
  | "MERGED";

export type SuggestionStatus = "PENDING" | "ACCEPTED" | "DISMISSED";

export type NotificationType =
  | "ISSUE_CREATED"
  | "IMPACT_CONFIRMED"
  | "DUPLICATE_SUGGESTED"
  | "ISSUE_MERGED"
  | "ISSUE_ASSIGNED"
  | "REPAIR_STARTED"
  | "VERIFICATION_REQUESTED"
  | "ISSUE_RESOLVED"
  | "ISSUE_REOPENED"
  | "SLA_ESCALATED";

export interface UserResponse {
  id: number;
  email: string;
  full_name: string;
  role: UserRole;
  gender?: "Male" | "Female" | null;
  campus_id?: number | null;
  hostel_id: number | null;
  block_id: number | null;
  room_number: string | null;
  is_active: boolean;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: UserResponse;
}

export interface UserRegisterRequest {
  email: string;
  full_name: string;
  password: string;
  gender?: "Male" | "Female";
  campus_id?: number | null;
  hostel_id?: number | null;
  block_id?: number | null;
  room_number?: string | null;
}

export interface BlockResponse {
  id: number;
  hostel_id: number;
  name: string;
  total_floors: number;
}

export interface HostelResponse {
  id: number;
  campus_id?: number;
  code: string;
  name: string;
  campus: string;
  gender?: "Male" | "Female";
  blocks: BlockResponse[];
}

export interface CategoryResponse {
  id: number;
  name: string;
  description: string | null;
  severity_weight: number;
  sla_hours?: number;
  is_active: boolean;
  updated_at: string;
}

export interface StaffSummaryResponse {
  id: number;
  full_name: string;
  email: string;
  campus_id?: number | null;
  hostel_id: number | null;
  active_ticket_count: number;
}

export interface ScoringConfigResponse {
  id: number;
  hostel_id: number | null;
  age_multiplier_per_hour: number;
  duplicate_similarity_threshold: number;
  updated_at: string;
}

export interface ScoreBreakdown {
  impact_count: number;
  severity_weight: number;
  age_hours: number;
  age_multiplier_per_hour: number;
  age_component: number;
  total_score: number;
}

export interface DuplicateCandidate {
  issue_id: number;
  title: string;
  description: string;
  status: IssueStatus;
  room_or_location: string;
  impact_count: number;
  similarity_score: number;
  created_at: string;
}

export interface DuplicateCheckResponse {
  threshold_used: number;
  suggestions: DuplicateCandidate[];
}

export interface EvidenceOut {
  id: number;
  issue_id: number;
  uploaded_by_id: number;
  notes: string;
  file_name: string | null;
  mime_type: string | null;
  file_size: number | null;
  created_at: string;
}

export interface VerificationOut {
  id: number;
  issue_id: number;
  user_id?: number;
  student_id?: number;
  is_confirmed: boolean;
  feedback: string | null;
  created_at: string;
}

export interface StatusHistoryOut {
  id: number;
  from_status: IssueStatus | string | null;
  to_status: IssueStatus | string;
  changed_by_id: number;
  actor_role?: string;
  note: string | null;
  created_at: string;
}

export interface IssueSummaryOut {
  id: number;
  campus_id?: number;
  campus_short_name?: string;
  hostel_id: number;
  hostel_name: string;
  block_id: number;
  block_name: string;
  floor: number;
  room_or_location: string;
  category_id: number;
  category_name: string;
  sla_hours?: number;
  sla_due_at?: string;
  sla_remaining_hours?: number;
  is_overdue?: boolean;
  is_sla_escalated?: boolean;
  is_anonymous_to_staff?: boolean;
  is_urgent?: boolean;
  is_anonymous_public?: boolean;
  is_auto_escalated?: boolean;
  escalated_to_warden?: boolean;
  photo_url?: string | null;
  after_photo_url?: string | null;
  title: string;
  description: string;
  status: IssueStatus;
  impact_count: number;
  score: ScoreBreakdown;
  reopen_count: number;
  assigned_staff_id: number | null;
  assigned_staff_name: string | null;
  has_user_impact: boolean;
  is_own_report: boolean;
  reporter_name: string | null;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
}

export interface IssueDetailOut extends IssueSummaryOut {
  merged_into_id: number | null;
  evidence_items: EvidenceOut[];
  verifications: VerificationOut[];
  status_history: StatusHistoryOut[];
}

export interface IssueCreateRequest {
  campus_id?: number;
  hostel_id: number;
  block_id: number;
  floor: number;
  room_or_location: string;
  category_id: number;
  title: string;
  description: string;
  is_anonymous_to_staff?: boolean;
  is_urgent?: boolean;
  is_anonymous_public?: boolean;
}

export interface IssueCreateResponse {
  issue: IssueDetailOut;
  duplicate_suggestions: DuplicateCandidate[];
}

export interface ImpactConfirmResponse {
  issue_id: number;
  impact_count: number;
  already_confirmed: boolean;
  upvoted?: boolean;
  is_auto_escalated?: boolean;
  score: ScoreBreakdown;
}

export interface DuplicateSuggestionOut {
  id: number;
  source_issue_id: number;
  source_title: string;
  source_description: string;
  suggested_issue_id: number;
  suggested_title: string;
  suggested_description: string;
  similarity_score: number;
  status: SuggestionStatus;
  created_at: string;
}

export interface PriorityQueueResponse {
  total: number;
  items: IssueSummaryOut[];
}

export interface NotificationOut {
  id: number;
  issue_id: number | null;
  event_type: NotificationType | string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface IrisMessageOut {
  id: number;
  role: "user" | "assistant" | string;
  content: string;
  created_at: string;
}

export interface IrisChatResponse {
  session_id: string;
  reply: string;
  refused_off_topic: boolean;
  strikes?: number;
  max_strikes?: number;
  blocked?: boolean;
  blocked_until?: string | null;
  retry_after_seconds?: number;
}

export interface CampusPulseResponse {
  issues_fixed_this_month: number;
  avg_resolution_hours: number;
  student_verified_rate: number;
  active_campuses: number;
}

export interface IrisSessionOut {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface IrisSessionDetailOut extends IrisSessionOut {
  messages: IrisMessageOut[];
}

export interface VoiceTranscriptionResponse {
  transcript: string;
  language: string | null;
  provider: string;
}

export interface VoiceAskIrisResponse {
  transcript: string;
  language: string | null;
  provider: string;
  session_id: string;
  iris_reply: string;
  refused_off_topic: boolean;
  strikes?: number;
  max_strikes?: number;
  blocked?: boolean;
  blocked_until?: string | null;
  retry_after_seconds?: number;
}

export interface VoiceIssueDraft {
  hostel_id: number;
  block_id: number | null;
  block_name: string | null;
  floor: number | null;
  room_or_location: string | null;
  category_id: number | null;
  category_name: string | null;
  title: string;
  description: string;
}

export interface VoiceReportIssueResponse {
  transcript: string;
  language: string | null;
  provider: string;
  draft: VoiceIssueDraft;
  duplicate_suggestions: DuplicateCandidate[];
}

export interface CategoryBreakdownItem {
  category_id: number;
  category_name: string;
  total_issues: number;
  open_issues: number;
  resolved_issues: number;
}

export interface AnalyticsOverviewResponse {
  total_issues: number;
  open_queue_count: number;
  awaiting_verification_count: number;
  resolved_count: number;
  reopened_count: number;
  mean_time_to_resolution_hours: number | null;
  duplicate_suggestions_total: number;
  duplicate_accepted_count: number;
  duplicate_acceptance_rate: number;
  verification_confirmed_count: number;
  verification_rejected_count: number;
  verification_pass_rate: number;
  category_breakdown: CategoryBreakdownItem[];
}
