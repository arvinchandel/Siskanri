import {
  BarChart3,
  CalendarDays,
  CopyCheck,
  LayoutDashboard,
  SlidersHorizontal,
  UserCheck
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { extractApiError } from "../api/client";
import {
  useAnalyticsQuery,
  useCategoriesQuery,
  useDuplicatesQuery,
  useIssueMutations,
  useScoringConfigQuery,
  useStaffListQuery,
  useTriageQueueQuery
} from "../api/hooks";
import type { IssueSummaryOut } from "../api/types";
import {
  PixelButton,
  PixelCard,
  ScoreBreakdownChip,
  StatusBadge
} from "../components/ui/PixelPrimitives";

type WardenSection = "queue" | "duplicates" | "weights" | "analytics";

export function WardenDashboardPage({
  onInspect
}: {
  onInspect: (issueId: number) => void;
}) {
  const { t } = useTranslation();
  const [section, setSection] = useState<WardenSection>("queue");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [staffSelection, setStaffSelection] = useState<Record<number, number>>({});
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  const { data: queueResp, isLoading } = useTriageQueueQuery(statusFilter);
  const { data: duplicates = [] } = useDuplicatesQuery();
  const { data: staff = [] } = useStaffListQuery();
  const { data: categories = [] } = useCategoriesQuery();
  const { data: analytics } = useAnalyticsQuery();
  const { data: scoringCfg } = useScoringConfigQuery();
  const {
    reviewIssue,
    assignIssue,
    mergeDuplicate,
    dismissDuplicate,
    updateCategoryWeight,
    updateScoringConfig
  } = useIssueMutations();

  const [ageDraft, setAgeDraft] = useState<string>("");
  const [threshDraft, setThreshDraft] = useState<string>("");

  const items = queueResp?.items || [];
  const activeIssue: IssueSummaryOut | undefined =
    items.find((i) => i.id === selectedId) || items[0];

  async function runOp(fn: () => Promise<unknown>, success: string) {
    setErr("");
    setMsg("");
    try {
      await fn();
      setMsg(success);
    } catch (e) {
      setErr(extractApiError(e));
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5">
      {/* 3-Column Command Center Frame matching Intelly reference */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Column 1: Dark Left Command Sidebar */}
        <aside className="lg:col-span-2 bg-ink text-cream-50 border-2 border-ink rounded-2xl shadow-pixel p-4 space-y-2">
          <div className="font-display text-xs text-pastel-yellow font-bold tracking-wider pb-2 border-b border-white/20">
            WARDEN OPS
          </div>

          {(
            [
              { id: "queue", label: t("warden.queueTitle"), icon: LayoutDashboard },
              {
                id: "duplicates",
                label: `${t("warden.duplicatesTitle")} (${duplicates.length})`,
                icon: CopyCheck
              },
              { id: "weights", label: t("warden.weightsTitle"), icon: SlidersHorizontal },
              { id: "analytics", label: t("warden.analyticsTitle"), icon: BarChart3 }
            ] as const
          ).map((nav) => {
            const Icon = nav.icon;
            const active = section === nav.id;
            return (
              <button
                key={nav.id}
                type="button"
                onClick={() => setSection(nav.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl font-display text-xs font-bold text-left transition-all ${
                  active
                    ? "bg-pastel-yellow text-ink border-2 border-white shadow-pixel-sm"
                    : "text-cream-100 hover:bg-white/10"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{nav.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Column 2: Main KPI Grid + Split Priority Workspace */}
        <main className="lg:col-span-7 space-y-5">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold">
              {t("warden.commandTitle")}
            </h1>
            <p className="text-sm text-ink-muted">
              Live (I × S) + A ranking updates immediately when students vote (+1) or hourly SLA ticks.
            </p>
          </div>

          {/* 4 Pastel KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <PixelCard tone="yellow" className="p-3.5">
              <div className="font-display text-[11px] font-bold uppercase">{t("warden.openQueueKpi")}</div>
              <div className="font-arcade text-2xl font-bold mt-2">
                {analytics?.open_queue_count ?? items.length}
              </div>
            </PixelCard>
            <PixelCard tone="pink" className="p-3.5">
              <div className="font-display text-[11px] font-bold uppercase">{t("warden.awaitingKpi")}</div>
              <div className="font-arcade text-2xl font-bold mt-2">
                {analytics?.awaiting_verification_count ?? 0}
              </div>
            </PixelCard>
            <PixelCard tone="sage" className="p-3.5">
              <div className="font-display text-[11px] font-bold uppercase">{t("warden.mttrKpi")}</div>
              <div className="font-arcade text-2xl font-bold mt-2">
                {analytics?.mean_time_to_resolution_hours ?? "—"}
              </div>
            </PixelCard>
            <PixelCard tone="blue" className="p-3.5">
              <div className="font-display text-[11px] font-bold uppercase">{t("warden.passRateKpi")}</div>
              <div className="font-arcade text-2xl font-bold mt-2">
                {analytics ? `${(analytics.verification_pass_rate * 100).toFixed(0)}%` : "—"}
              </div>
            </PixelCard>
          </div>

          {msg && (
            <div className="bg-pastel-mint border-2 border-ink rounded-xl p-2.5 text-xs font-bold">
              {msg}
            </div>
          )}
          {err && (
            <div className="bg-pastel-coral text-white border-2 border-ink rounded-xl p-2.5 text-xs font-bold">
              {err}
            </div>
          )}

          {/* Section 1: Priority Queue + Split Detail */}
          {section === "queue" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold">LIVE TRIAGE QUEUE ({items.length})</h2>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="pixel-input w-auto text-xs py-1"
                >
                  <option value="ALL">All Active</option>
                  <option value="OPEN">OPEN</option>
                  <option value="IN_REVIEW">IN_REVIEW</option>
                  <option value="ASSIGNED">ASSIGNED</option>
                  <option value="IN_PROGRESS">IN_PROGRESS</option>
                  <option value="AWAITING_VERIFICATION">AWAITING_VERIFICATION</option>
                  <option value="REOPENED">REOPENED</option>
                </select>
              </div>

              {isLoading ? (
                <PixelCard tone="white">Loading priority queue...</PixelCard>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                  {/* Left Queue List */}
                  <div className="md:col-span-6 space-y-2.5">
                    {items.map((iss) => {
                      const active = activeIssue?.id === iss.id;
                      return (
                        <button
                          key={iss.id}
                          type="button"
                          onClick={() => setSelectedId(iss.id)}
                          className={`w-full text-left border-2 border-ink rounded-xl p-3 transition-all ${
                            active
                              ? "bg-pastel-yellow shadow-pixel"
                              : "bg-white hover:bg-cream-50 shadow-pixel-sm"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="font-mono text-xs font-bold">#{iss.id} · {iss.category_name}</span>
                            <ScoreBreakdownChip score={iss.score} compact />
                          </div>
                          <div className="font-display text-sm font-bold line-clamp-1">
                            {iss.title}
                          </div>
                          <div className="mt-1.5 flex items-center justify-between">
                            <StatusBadge status={iss.status} />
                            <span className="text-[11px] font-mono text-ink-soft">
                              {iss.block_name}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Right Inline Dispatch Detail */}
                  <div className="md:col-span-6">
                    {activeIssue ? (
                      <PixelCard tone="pink" className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs font-bold bg-white border border-ink px-2 py-0.5 rounded">
                            ISSUE #{activeIssue.id}
                          </span>
                          <button
                            type="button"
                            onClick={() => onInspect(activeIssue.id)}
                            className="font-display text-xs font-bold underline"
                          >
                            Full Drawer →
                          </button>
                        </div>

                        <h3 className="font-display text-base font-bold">{activeIssue.title}</h3>
                        <p className="text-xs text-ink">{activeIssue.description}</p>
                        <ScoreBreakdownChip score={activeIssue.score} />

                        {(activeIssue.status === "OPEN" || activeIssue.status === "REOPENED") && (
                          <PixelButton
                            variant="white"
                            size="sm"
                            onClick={() =>
                              runOp(
                                () => reviewIssue.mutateAsync({ id: activeIssue.id }),
                                `Moved #${activeIssue.id} to IN_REVIEW`
                              )
                            }
                          >
                            {t("warden.moveToReview")}
                          </PixelButton>
                        )}

                        {activeIssue.status !== "RESOLVED" && (
                          <div className="bg-white border-2 border-ink rounded-lg p-2.5 space-y-2">
                            <label className="block font-display text-[11px] font-bold">
                              DISPATCH MAINTENANCE STAFF
                            </label>
                            <div className="flex gap-2">
                              <select
                                value={staffSelection[activeIssue.id] || staff[0]?.id || ""}
                                onChange={(e) =>
                                  setStaffSelection((prev) => ({
                                    ...prev,
                                    [activeIssue.id]: Number(e.target.value)
                                  }))
                                }
                                className="pixel-input text-xs py-1.5 flex-1"
                              >
                                {staff.map((s) => (
                                  <option key={s.id} value={s.id}>
                                    {s.full_name}
                                  </option>
                                ))}
                              </select>
                              <PixelButton
                                variant="blue"
                                size="sm"
                                onClick={() => {
                                  const sid = staffSelection[activeIssue.id] || staff[0]?.id;
                                  if (sid) {
                                    runOp(
                                      () => assignIssue.mutateAsync({ id: activeIssue.id, staffId: sid }),
                                      `Assigned #${activeIssue.id}`
                                    );
                                  }
                                }}
                              >
                                <UserCheck className="w-3.5 h-3.5" /> Assign
                              </PixelButton>
                            </div>
                          </div>
                        )}
                      </PixelCard>
                    ) : (
                      <PixelCard tone="white">Select an issue to triage.</PixelCard>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Section 2: Duplicate Merge Radar */}
          {section === "duplicates" && (
            <div className="space-y-3">
              <h2 className="font-display text-lg font-bold">PENDING DUPLICATE PAIRS</h2>
              {duplicates.length === 0 ? (
                <PixelCard tone="white">No pending duplicate suggestions.</PixelCard>
              ) : (
                duplicates.map((dup) => (
                  <PixelCard key={dup.id} tone="white" className="space-y-3">
                    <div className="flex items-center justify-between font-mono text-xs font-bold">
                      <span>PAIR #{dup.id}</span>
                      <span className="bg-pastel-yellow border border-ink px-2 py-0.5 rounded">
                        SIMILARITY {(dup.similarity_score * 100).toFixed(0)}%
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="bg-cream-100 border border-ink rounded-lg p-2.5">
                        <div className="font-mono font-bold">Source #{dup.source_issue_id}</div>
                        <div className="font-display font-bold mt-1">{dup.source_title}</div>
                      </div>
                      <div className="bg-pastel-blue/40 border border-ink rounded-lg p-2.5">
                        <div className="font-mono font-bold">Parent #{dup.suggested_issue_id}</div>
                        <div className="font-display font-bold mt-1">{dup.suggested_title}</div>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <PixelButton
                        variant="mint"
                        size="sm"
                        onClick={() =>
                          runOp(
                            () =>
                              mergeDuplicate.mutateAsync({
                                suggestionId: dup.id,
                                targetIssueId: dup.suggested_issue_id
                              }),
                            `Merged #${dup.source_issue_id} into #${dup.suggested_issue_id}`
                          )
                        }
                      >
                        {t("warden.mergeDuplicate")}
                      </PixelButton>
                      <PixelButton
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          runOp(() => dismissDuplicate.mutateAsync(dup.id), "Dismissed duplicate pair")
                        }
                      >
                        {t("warden.dismissDuplicate")}
                      </PixelButton>
                    </div>
                  </PixelCard>
                ))
              )}
            </div>
          )}

          {/* Section 3: Severity & Aging Weights */}
          {section === "weights" && (
            <div className="space-y-4">
              <PixelCard tone="white" className="space-y-3">
                <h2 className="font-display text-base font-bold">GLOBAL AGING &amp; SIMILARITY THRESHOLD</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-display text-xs font-bold mb-1">
                      Age Multiplier A (per hour)
                    </label>
                    <input
                      type="number"
                      step="0.05"
                      value={ageDraft || String(scoringCfg?.age_multiplier_per_hour ?? 0.25)}
                      onChange={(e) => setAgeDraft(e.target.value)}
                      className="pixel-input text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-display text-xs font-bold mb-1">
                      Duplicate Similarity Threshold
                    </label>
                    <input
                      type="number"
                      step="0.05"
                      min="0.05"
                      max="0.95"
                      value={threshDraft || String(scoringCfg?.duplicate_similarity_threshold ?? 0.35)}
                      onChange={(e) => setThreshDraft(e.target.value)}
                      className="pixel-input text-sm font-mono"
                    />
                  </div>
                </div>
                <PixelButton
                  variant="yellow"
                  size="sm"
                  onClick={() =>
                    runOp(
                      () =>
                        updateScoringConfig.mutateAsync({
                          age_multiplier_per_hour: Number(
                            ageDraft || scoringCfg?.age_multiplier_per_hour || 0.25
                          ),
                          duplicate_similarity_threshold: Number(
                            threshDraft || scoringCfg?.duplicate_similarity_threshold || 0.35
                          )
                        }),
                      "Updated scoring configuration & refreshed priority queue!"
                    )
                  }
                >
                  Save Global Formula Config
                </PixelButton>
              </PixelCard>

              <PixelCard tone="cream" className="space-y-2.5">
                <h3 className="font-display text-base font-bold">CATEGORY SEVERITY WEIGHTS (S)</h3>
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="flex flex-wrap items-center justify-between gap-2 bg-white border-2 border-ink rounded-lg p-2.5"
                  >
                    <div>
                      <div className="font-display text-sm font-bold">{cat.name}</div>
                      <div className="text-xs text-ink-muted">{cat.description}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold">S = {cat.severity_weight}</span>
                      <PixelButton
                        variant="white"
                        size="sm"
                        onClick={() =>
                          runOp(
                            () =>
                              updateCategoryWeight.mutateAsync({
                                categoryId: cat.id,
                                severityWeight: Number((cat.severity_weight + 0.5).toFixed(1))
                              }),
                            `Boosted ${cat.name} S weight`
                          )
                        }
                      >
                        +0.5
                      </PixelButton>
                    </div>
                  </div>
                ))}
              </PixelCard>
            </div>
          )}

          {/* Section 4: Analytics Hotspot Breakdown */}
          {section === "analytics" && (
            <PixelCard tone="white" className="space-y-3">
              <h2 className="font-display text-base font-bold">CATEGORY HOTSPOT BREAKDOWN</h2>
              {analytics?.category_breakdown?.map((row) => (
                <div key={row.category_id} className="space-y-1">
                  <div className="flex justify-between text-xs font-display font-bold">
                    <span>{row.category_name}</span>
                    <span className="font-mono">
                      Open: {row.open_issues} / Resolved: {row.resolved_issues}
                    </span>
                  </div>
                  <div className="h-3 bg-cream-200 border border-ink rounded overflow-hidden flex">
                    <div
                      className="bg-pastel-coral h-full"
                      style={{
                        width: `${
                          row.total_issues ? (row.open_issues / row.total_issues) * 100 : 0
                        }%`
                      }}
                    />
                    <div
                      className="bg-pastel-mint h-full"
                      style={{
                        width: `${
                          row.total_issues ? (row.resolved_issues / row.total_issues) * 100 : 0
                        }%`
                      }}
                    />
                  </div>
                </div>
              ))}
            </PixelCard>
          )}
        </main>

        {/* Column 3: Right Calendar & Activity Timeline (Intelly 3-col pattern) */}
        <aside className="lg:col-span-3 space-y-4">
          <PixelCard tone="white">
            <div className="flex items-center justify-between mb-2">
              <span className="font-display text-xs font-bold flex items-center gap-1.5">
                <CalendarDays className="w-4 h-4" /> SLA CALENDAR
              </span>
              <span className="bg-pastel-pink border border-ink rounded-full px-2 py-0.5 text-[10px] font-display font-bold">
                LIVE SHIFT
              </span>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-mono">
              {["M", "T", "W", "T", "F", "S", "S"].map((d, idx) => (
                <div key={idx} className="font-bold text-ink-soft">
                  {d}
                </div>
              ))}
              {Array.from({ length: 14 }, (_, i) => i + 1).map((day) => (
                <div
                  key={day}
                  className={`py-1 rounded border ${
                    day === new Date().getDate() % 14 || (day === 2 && new Date().getDate() > 14)
                      ? "bg-pastel-pink border-ink font-bold"
                      : "border-transparent"
                  }`}
                >
                  {day}
                </div>
              ))}
            </div>
          </PixelCard>

          <PixelCard tone="cream" className="space-y-3">
            <h3 className="font-display text-xs font-bold uppercase">TODAY'S TRIAGE STREAM</h3>
            <div className="space-y-2.5">
              {items.slice(0, 4).map((iss) => (
                <div
                  key={iss.id}
                  onClick={() => onInspect(iss.id)}
                  className="bg-white border-2 border-ink rounded-xl p-2.5 text-xs shadow-pixel-sm cursor-pointer hover:bg-pastel-yellow/40"
                >
                  <div className="flex justify-between font-mono font-bold">
                    <span>#{iss.id}</span>
                    <span>{iss.score.total_score.toFixed(1)} pts</span>
                  </div>
                  <div className="font-display font-bold mt-1 line-clamp-1">{iss.title}</div>
                  <div className="text-[11px] text-ink-muted mt-0.5">
                    {iss.assigned_staff_name ? `Tech: ${iss.assigned_staff_name}` : "Unassigned"}
                  </div>
                </div>
              ))}
            </div>
          </PixelCard>
        </aside>
      </div>
    </div>
  );
}
