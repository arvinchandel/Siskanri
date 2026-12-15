import { apiClient, rootClient } from "./client";
import { demoStore } from "./demoStore";
import type {
  AnalyticsOverviewResponse,
  CampusPulseResponse,
  CategoryResponse,
  DuplicateCheckResponse,
  DuplicateSuggestionOut,
  EvidenceOut,
  HostelResponse,
  ImpactConfirmResponse,
  IrisChatResponse,
  IrisSessionDetailOut,
  IrisSessionOut,
  IssueCreateRequest,
  IssueCreateResponse,
  IssueDetailOut,
  IssueSummaryOut,
  NotificationOut,
  PriorityQueueResponse,
  ScoringConfigResponse,
  StaffSummaryResponse,
  TokenResponse,
  UserRegisterRequest,
  UserResponse,
  VoiceAskIrisResponse,
  VoiceReportIssueResponse,
  VoiceTranscriptionResponse
} from "./types";

export const siskanriApi = {
  async health(): Promise<{ status: string; service?: string }> {
    if (demoStore.isEnabled()) return { status: "ok", service: "Siskanri Sandbox" };
    const { data } = await rootClient.get<{ status: string; service?: string }>("/health");
    return data;
  },

  async login(email: string, password: string): Promise<TokenResponse> {
    demoStore.disable();
    const { data } = await apiClient.post<TokenResponse>("/auth/login", { email, password });
    return data;
  },

  async register(payload: UserRegisterRequest): Promise<TokenResponse> {
    demoStore.disable();
    const { data } = await apiClient.post<TokenResponse>("/auth/register", payload);
    return data;
  },

  async me(): Promise<UserResponse> {
    if (demoStore.isEnabled()) return demoStore.me();
    const { data } = await apiClient.get<UserResponse>("/auth/me");
    return data;
  },

  async hostels(): Promise<HostelResponse[]> {
    if (demoStore.isEnabled()) return demoStore.hostels();
    try {
      const { data } = await apiClient.get<HostelResponse[]>("/meta/hostels");
      return data;
    } catch {
      return demoStore.hostels();
    }
  },

  async categories(): Promise<CategoryResponse[]> {
    if (demoStore.isEnabled()) return demoStore.categories();
    const { data } = await apiClient.get<CategoryResponse[]>("/meta/categories");
    return data;
  },

  async campusPulse(): Promise<CampusPulseResponse> {
    if (demoStore.isEnabled()) return demoStore.campusPulse();
    try {
      const { data } = await apiClient.get<CampusPulseResponse>("/meta/pulse");
      return data;
    } catch {
      return demoStore.campusPulse();
    }
  },

  async staffList(): Promise<StaffSummaryResponse[]> {
    if (demoStore.isEnabled()) return demoStore.staff();
    const { data } = await apiClient.get<StaffSummaryResponse[]>("/meta/staff");
    return data;
  },

  async nearbyIssues(includeResolved = false, hostelId?: number, blockId?: number): Promise<IssueSummaryOut[]> {
    if (demoStore.isEnabled()) return demoStore.nearby();
    const { data } = await apiClient.get<IssueSummaryOut[]>("/issues/nearby", {
      params: {
        include_resolved: includeResolved,
        ...(hostelId ? { hostel_id: hostelId } : {}),
        ...(blockId ? { block_id: blockId } : {})
      }
    });
    return data;
  },

  async myIssues(): Promise<IssueSummaryOut[]> {
    if (demoStore.isEnabled()) return demoStore.my();
    const { data } = await apiClient.get<IssueSummaryOut[]>("/issues/my");
    return data;
  },

  async issueDetail(id: number): Promise<IssueDetailOut> {
    if (demoStore.isEnabled()) return demoStore.issueDetail(id);
    const { data } = await apiClient.get<IssueDetailOut>(`/issues/${id}`);
    return data;
  },

  async checkDuplicates(payload: {
    hostel_id: number;
    block_id: number;
    floor: number;
    category_id: number;
    title: string;
    description: string;
  }): Promise<DuplicateCheckResponse> {
    if (demoStore.isEnabled()) {
      return {
        threshold_used: 0.35,
        suggestions: demoStore.checkDuplicates(payload.title, payload.description)
      };
    }
    const { data } = await apiClient.post<DuplicateCheckResponse>("/issues/check-duplicates", payload);
    return data;
  },

  async createIssue(payload: IssueCreateRequest): Promise<IssueCreateResponse> {
    if (demoStore.isEnabled()) return demoStore.createIssue(payload);
    const { data } = await apiClient.post<IssueCreateResponse>("/issues", payload);
    return data;
  },

  async confirmImpact(id: number): Promise<ImpactConfirmResponse> {
    if (demoStore.isEnabled()) return demoStore.confirmImpact(id);
    const { data } = await apiClient.post<ImpactConfirmResponse>(`/issues/${id}/impact`);
    return data;
  },

  async toggleUpvote(id: number): Promise<ImpactConfirmResponse> {
    if (demoStore.isEnabled()) return demoStore.toggleUpvote(id);
    const { data } = await apiClient.post<ImpactConfirmResponse>(`/issues/${id}/upvote`);
    return data;
  },

  async uploadIssuePhoto(id: number, file: File): Promise<IssueDetailOut> {
    if (demoStore.isEnabled()) return demoStore.uploadIssuePhoto(id, file);
    const form = new FormData();
    form.append("file", file);
    const { data } = await apiClient.post<IssueDetailOut>(`/issues/${id}/photo`, form);
    return data;
  },

  async verifyIssue(id: number, isConfirmed: boolean, feedback?: string): Promise<IssueDetailOut> {
    if (demoStore.isEnabled()) return demoStore.verifyIssue(id, isConfirmed, feedback);
    const { data } = await apiClient.post<IssueDetailOut>(`/issues/${id}/verify`, {
      is_confirmed: isConfirmed,
      feedback: feedback || null
    });
    return data;
  },

  async nudgeWarden(id: number): Promise<IssueDetailOut> {
    if (demoStore.isEnabled()) return demoStore.nudgeWarden(id);
    const { data } = await apiClient.post<IssueDetailOut>(`/issues/${id}/nudge`);
    return data;
  },

  async addStudentNote(id: number, note: string): Promise<IssueDetailOut> {
    if (demoStore.isEnabled()) return demoStore.addStudentNote(id, note);
    const { data } = await apiClient.post<IssueDetailOut>(`/issues/${id}/notes`, { note });
    return data;
  },

  async cancelReport(id: number): Promise<IssueDetailOut> {
    if (demoStore.isEnabled()) return demoStore.cancelReport(id);
    const { data } = await apiClient.post<IssueDetailOut>(`/issues/${id}/cancel`);
    return data;
  },

  async voiceTranscribe(audio: Blob): Promise<VoiceTranscriptionResponse> {
    if (demoStore.isEnabled()) return demoStore.voiceTranscribe();
    const form = new FormData();
    form.append("audio", audio, "recording.webm");
    const { data } = await apiClient.post<VoiceTranscriptionResponse>("/voice/transcribe", form);
    return data;
  },

  async voiceReportIssue(audio: Blob, hostelId?: number): Promise<VoiceReportIssueResponse> {
    if (demoStore.isEnabled()) return demoStore.voiceReportIssue();
    const form = new FormData();
    form.append("audio", audio, "issue-voice.webm");
    const { data } = await apiClient.post<VoiceReportIssueResponse>("/voice/report-issue", form, {
      params: hostelId ? { hostel_id: hostelId } : undefined
    });
    return data;
  },

  async voiceAskIris(audio: Blob, sessionId?: string | null): Promise<VoiceAskIrisResponse> {
    if (demoStore.isEnabled()) return demoStore.voiceAskIris(sessionId);
    const form = new FormData();
    form.append("audio", audio, "iris-voice.webm");
    const { data } = await apiClient.post<VoiceAskIrisResponse>("/voice/ask-iris", form, {
      params: sessionId ? { session_id: sessionId } : undefined
    });
    return data;
  },

  async irisChat(message: string, sessionId?: string | null): Promise<IrisChatResponse> {
    if (demoStore.isEnabled()) return demoStore.irisChat(message, sessionId);
    const { data } = await apiClient.post<IrisChatResponse>("/iris/chat", {
      message,
      session_id: sessionId ?? null
    });
    return data;
  },

  async irisSessions(): Promise<IrisSessionOut[]> {
    if (demoStore.isEnabled()) return demoStore.irisSessions();
    const { data } = await apiClient.get<IrisSessionOut[]>("/iris/sessions");
    return data;
  },

  async irisSessionDetail(sessionId: string): Promise<IrisSessionDetailOut> {
    if (demoStore.isEnabled()) return demoStore.irisSessionDetail(sessionId);
    const { data } = await apiClient.get<IrisSessionDetailOut>(`/iris/sessions/${sessionId}`);
    return data;
  },

  async triageQueue(statusFilter?: string): Promise<PriorityQueueResponse> {
    if (demoStore.isEnabled()) return demoStore.triageQueue(statusFilter);
    const { data } = await apiClient.get<PriorityQueueResponse>("/triage/queue", {
      params: statusFilter && statusFilter !== "ALL" ? { status: statusFilter } : undefined
    });
    return data;
  },

  async duplicateSuggestions(): Promise<DuplicateSuggestionOut[]> {
    if (demoStore.isEnabled()) return demoStore.duplicateSuggestions();
    const { data } = await apiClient.get<DuplicateSuggestionOut[]>("/triage/duplicates");
    return data;
  },

  async mergeDuplicate(suggestionId: number, targetIssueId?: number, note?: string): Promise<IssueDetailOut> {
    if (demoStore.isEnabled()) return demoStore.mergeDuplicate(suggestionId);
    const { data } = await apiClient.post<IssueDetailOut>(`/triage/duplicates/${suggestionId}/merge`, {
      target_issue_id: targetIssueId ?? null,
      note: note ?? null
    });
    return data;
  },

  async dismissDuplicate(suggestionId: number): Promise<DuplicateSuggestionOut> {
    if (demoStore.isEnabled()) return demoStore.dismissDuplicate(suggestionId);
    const { data } = await apiClient.post<DuplicateSuggestionOut>(`/triage/duplicates/${suggestionId}/dismiss`);
    return data;
  },

  async reviewIssue(issueId: number, note?: string): Promise<IssueDetailOut> {
    if (demoStore.isEnabled()) return demoStore.reviewIssue(issueId, note);
    const { data } = await apiClient.post<IssueDetailOut>(`/triage/issues/${issueId}/review`, {
      note: note ?? null
    });
    return data;
  },

  async assignIssue(issueId: number, staffId: number, note?: string): Promise<IssueDetailOut> {
    if (demoStore.isEnabled()) return demoStore.assignIssue(issueId, staffId, note);
    const { data } = await apiClient.post<IssueDetailOut>(`/triage/issues/${issueId}/assign`, {
      staff_id: staffId,
      note: note ?? null
    });
    return data;
  },

  async updateCategoryWeight(categoryId: number, severityWeight: number): Promise<CategoryResponse> {
    if (demoStore.isEnabled()) return demoStore.updateCategoryWeight(categoryId, severityWeight);
    const { data } = await apiClient.patch<CategoryResponse>(`/triage/categories/${categoryId}`, {
      severity_weight: severityWeight
    });
    return data;
  },

  async scoringConfig(): Promise<ScoringConfigResponse> {
    if (demoStore.isEnabled()) return demoStore.scoringConfig();
    const { data } = await apiClient.get<ScoringConfigResponse>("/triage/scoring-config");
    return data;
  },

  async updateScoringConfig(payload: {
    age_multiplier_per_hour?: number;
    duplicate_similarity_threshold?: number;
  }): Promise<ScoringConfigResponse> {
    if (demoStore.isEnabled()) {
      return demoStore.updateScoringConfig(
        payload.age_multiplier_per_hour,
        payload.duplicate_similarity_threshold
      );
    }
    const { data } = await apiClient.patch<ScoringConfigResponse>("/triage/scoring-config", payload);
    return data;
  },

  async analytics(): Promise<AnalyticsOverviewResponse> {
    if (demoStore.isEnabled()) return demoStore.analytics();
    const { data } = await apiClient.get<AnalyticsOverviewResponse>("/analytics/overview");
    return data;
  },

  async exportAnalyticsCsv(campusId?: number): Promise<string> {
    if (demoStore.isEnabled()) return demoStore.exportCsv();
    const { data } = await apiClient.get<string>("/analytics/export-csv", {
      params: campusId ? { campus_id: campusId } : undefined,
      responseType: "text"
    });
    return data;
  },

  async assignedTickets(): Promise<IssueSummaryOut[]> {
    if (demoStore.isEnabled()) return demoStore.assignedTickets();
    const { data } = await apiClient.get<IssueSummaryOut[]>("/maintenance/assigned");
    return data;
  },

  async startRepair(issueId: number): Promise<IssueDetailOut> {
    if (demoStore.isEnabled()) return demoStore.startRepair(issueId);
    const { data } = await apiClient.post<IssueDetailOut>(`/maintenance/issues/${issueId}/start`);
    return data;
  },

  async uploadEvidence(issueId: number, notes: string, file?: File | null): Promise<EvidenceOut> {
    if (demoStore.isEnabled()) return demoStore.uploadEvidence(issueId, notes, file);
    const form = new FormData();
    form.append("notes", notes);
    if (file) form.append("file", file);
    const { data } = await apiClient.post<EvidenceOut>(`/maintenance/issues/${issueId}/evidence`, form);
    return data;
  },

  async completeRepair(issueId: number): Promise<IssueDetailOut> {
    if (demoStore.isEnabled()) return demoStore.completeRepair(issueId);
    const { data } = await apiClient.post<IssueDetailOut>(`/maintenance/issues/${issueId}/complete`);
    return data;
  },

  evidenceFileUrl(evidenceId: number): string {
    const base = import.meta.env.VITE_API_BASE
      ? `${String(import.meta.env.VITE_API_BASE).replace(/\/$/, "")}/api/v1`
      : "/api/v1";
    return `${base}/maintenance/evidence/${evidenceId}/file`;
  },

  async notifications(): Promise<NotificationOut[]> {
    if (demoStore.isEnabled()) return demoStore.notifications();
    const { data } = await apiClient.get<NotificationOut[]>("/notifications");
    return data;
  },

  async markNotificationRead(id: number): Promise<NotificationOut> {
    if (demoStore.isEnabled()) return demoStore.markNotificationRead(id);
    const { data } = await apiClient.patch<NotificationOut>(`/notifications/${id}/read`);
    return data;
  }
};
