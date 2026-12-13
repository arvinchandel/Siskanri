import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { siskanriApi } from "./siskanriApi";
import type { IssueCreateRequest } from "./types";

export const queryKeys = {
  health: ["health"] as const,
  hostels: ["meta", "hostels"] as const,
  categories: ["meta", "categories"] as const,
  pulse: ["meta", "pulse"] as const,
  staff: ["meta", "staff"] as const,
  nearby: (includeResolved: boolean, hostelId?: number, blockId?: number) =>
    ["issues", "nearby", includeResolved, hostelId ?? null, blockId ?? null] as const,
  myIssues: ["issues", "my"] as const,
  issueDetail: (id: number | null) => ["issues", "detail", id] as const,
  triageQueue: (status?: string) => ["triage", "queue", status ?? "ALL"] as const,
  duplicates: ["triage", "duplicates"] as const,
  scoringConfig: ["triage", "scoringConfig"] as const,
  analytics: ["analytics", "overview"] as const,
  assigned: ["maintenance", "assigned"] as const,
  notifications: ["notifications"] as const,
  irisSessions: ["iris", "sessions"] as const
};

export function useHostelsQuery() {
  return useQuery({ queryKey: queryKeys.hostels, queryFn: () => siskanriApi.hostels() });
}

export function useCategoriesQuery() {
  return useQuery({ queryKey: queryKeys.categories, queryFn: () => siskanriApi.categories() });
}

export function useCampusPulseQuery() {
  return useQuery({ queryKey: queryKeys.pulse, queryFn: () => siskanriApi.campusPulse() });
}

export function useStaffListQuery(enabled = true) {
  return useQuery({ queryKey: queryKeys.staff, queryFn: () => siskanriApi.staffList(), enabled });
}

export function useNearbyIssuesQuery(includeResolved = false, hostelId?: number, blockId?: number) {
  return useQuery({
    queryKey: queryKeys.nearby(includeResolved, hostelId, blockId),
    queryFn: () => siskanriApi.nearbyIssues(includeResolved, hostelId, blockId)
  });
}

export function useMyIssuesQuery(enabled = true) {
  return useQuery({ queryKey: queryKeys.myIssues, queryFn: () => siskanriApi.myIssues(), enabled });
}

export function useIssueDetailQuery(issueId: number | null) {
  return useQuery({
    queryKey: queryKeys.issueDetail(issueId),
    queryFn: () => siskanriApi.issueDetail(issueId!),
    enabled: issueId !== null
  });
}

export function useTriageQueueQuery(statusFilter?: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.triageQueue(statusFilter),
    queryFn: () => siskanriApi.triageQueue(statusFilter),
    enabled
  });
}

export function useDuplicatesQuery(enabled = true) {
  return useQuery({ queryKey: queryKeys.duplicates, queryFn: () => siskanriApi.duplicateSuggestions(), enabled });
}

export function useScoringConfigQuery(enabled = true) {
  return useQuery({ queryKey: queryKeys.scoringConfig, queryFn: () => siskanriApi.scoringConfig(), enabled });
}

export function useAnalyticsQuery(enabled = true) {
  return useQuery({ queryKey: queryKeys.analytics, queryFn: () => siskanriApi.analytics(), enabled });
}

export function useAssignedTicketsQuery(enabled = true) {
  return useQuery({ queryKey: queryKeys.assigned, queryFn: () => siskanriApi.assignedTickets(), enabled });
}

export function useNotificationsQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.notifications,
    queryFn: () => siskanriApi.notifications(),
    enabled,
    refetchInterval: 30000
  });
}

export function useIssueMutations() {
  const qc = useQueryClient();
  const invalidateIssues = () => {
    qc.invalidateQueries({ queryKey: ["issues"] });
    qc.invalidateQueries({ queryKey: ["triage"] });
    qc.invalidateQueries({ queryKey: ["analytics"] });
    qc.invalidateQueries({ queryKey: ["maintenance"] });
    qc.invalidateQueries({ queryKey: ["notifications"] });
  };

  return {
    createIssue: useMutation({
      mutationFn: (payload: IssueCreateRequest) => siskanriApi.createIssue(payload),
      onSuccess: invalidateIssues
    }),
    confirmImpact: useMutation({
      mutationFn: (id: number) => siskanriApi.confirmImpact(id),
      onSuccess: invalidateIssues
    }),
    toggleUpvote: useMutation({
      mutationFn: (id: number) => siskanriApi.toggleUpvote(id),
      onSuccess: invalidateIssues
    }),
    verifyIssue: useMutation({
      mutationFn: (vars: { id: number; isConfirmed: boolean; feedback?: string }) =>
        siskanriApi.verifyIssue(vars.id, vars.isConfirmed, vars.feedback),
      onSuccess: invalidateIssues
    }),
    nudgeWarden: useMutation({
      mutationFn: (id: number) => siskanriApi.nudgeWarden(id),
      onSuccess: invalidateIssues
    }),
    addStudentNote: useMutation({
      mutationFn: (vars: { id: number; note: string }) =>
        siskanriApi.addStudentNote(vars.id, vars.note),
      onSuccess: invalidateIssues
    }),
    cancelReport: useMutation({
      mutationFn: (id: number) => siskanriApi.cancelReport(id),
      onSuccess: invalidateIssues
    }),
    reviewIssue: useMutation({
      mutationFn: (vars: { id: number; note?: string }) => siskanriApi.reviewIssue(vars.id, vars.note),
      onSuccess: invalidateIssues
    }),
    assignIssue: useMutation({
      mutationFn: (vars: { id: number; staffId: number; note?: string }) =>
        siskanriApi.assignIssue(vars.id, vars.staffId, vars.note),
      onSuccess: invalidateIssues
    }),
    mergeDuplicate: useMutation({
      mutationFn: (vars: { suggestionId: number; targetIssueId?: number }) =>
        siskanriApi.mergeDuplicate(vars.suggestionId, vars.targetIssueId),
      onSuccess: invalidateIssues
    }),
    dismissDuplicate: useMutation({
      mutationFn: (suggestionId: number) => siskanriApi.dismissDuplicate(suggestionId),
      onSuccess: invalidateIssues
    }),
    updateCategoryWeight: useMutation({
      mutationFn: (vars: { categoryId: number; severityWeight: number }) =>
        siskanriApi.updateCategoryWeight(vars.categoryId, vars.severityWeight),
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: queryKeys.categories });
        invalidateIssues();
      }
    }),
    updateScoringConfig: useMutation({
      mutationFn: (payload: { age_multiplier_per_hour?: number; duplicate_similarity_threshold?: number }) =>
        siskanriApi.updateScoringConfig(payload),
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: queryKeys.scoringConfig });
        invalidateIssues();
      }
    }),
    startRepair: useMutation({
      mutationFn: (id: number) => siskanriApi.startRepair(id),
      onSuccess: invalidateIssues
    }),
    uploadEvidence: useMutation({
      mutationFn: (vars: { id: number; notes: string; file?: File | null }) =>
        siskanriApi.uploadEvidence(vars.id, vars.notes, vars.file),
      onSuccess: invalidateIssues
    }),
    completeRepair: useMutation({
      mutationFn: (id: number) => siskanriApi.completeRepair(id),
      onSuccess: invalidateIssues
    }),
    markNotificationRead: useMutation({
      mutationFn: (id: number) => siskanriApi.markNotificationRead(id),
      onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.notifications })
    })
  };
}
