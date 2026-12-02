import {
  BarChart3,
  CalendarDays,
  CopyCheck,
  Download,
  LayoutDashboard,
  QrCode,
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
  useHostelsQuery,
  useIssueMutations,
  useScoringConfigQuery,
  useStaffListQuery,
  useTriageQueueQuery
} from "../api/hooks";
import { siskanriApi } from "../api/siskanriApi";
import type { IssueSummaryOut } from "../api/types";
import {
  PixelButton,
  PixelCard,
  ScoreBreakdownChip,
  SlaBadge,
  StatusBadge
} from "../components/ui/PixelPrimitives";
import { FloorQrModal } from "../components/warden/FloorQrModal";
import {
  CHITKARA_CAMPUSES,
  resolveCampusIdFromBackendString,
  type CampusId
} from "../data/campuses";

type WardenSection = "queue" | "duplicates" | "weights" | "analytics";

export function WardenDashboardPage({
  activeCampusId,
  onInspect
}: {
  activeCampusId: CampusId;
  onInspect: (issueId: number) => void;
}) {
  const { t } = useTranslation();
  const [section, setSection] = useState<WardenSection>("queue");
  const [campusScope, setCampusScope] = useState<CampusId | "ALL">(activeCampusId);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [staffSelection, setStaffSelection] = useState<Record<number, number>>({});
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [exportingCsv, setExportingCsv] = useState(false);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  const { data: hostels = [] } = useHostelsQuery();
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

  const scopedHostelIds =
    campusScope === "ALL"
      ? null
      : new Set(
          hostels
            .filter((h) => resolveCampusIdFromBackendString(h.campus) === campusScope)
            .map((h) => h.id)
        );

  const rawItems = queueResp?.items || [];
  const items = scopedHostelIds
    ? rawItems.filter((i) => scopedHostelIds.has(i.hostel_id))
    : rawItems;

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

  async function handleExportCsv() {
    setErr("");
    setExportingCsv(true);
    try {
      const numericCampus =
        campusScope === "ALL" ? undefined : campusScope === "chitkara-hp" ? 2 : 1;
      const csvText = await siskanriApi.exportAnalyticsCsv(numericCampus);
      const blob = new Blob([csvText], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "siskanri-monthly-report.csv";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setMsg("Downloaded monthly hostel SLA & metrics CSV report.");
    } catch (e) {
      setErr(extractApiError(e));
    } finally {
      setExportingCsv(false);
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <aside className="lg:col-span-2 bg-ink text-cream-50 border-2 border-ink rounded-2xl shadow-pixel p-4 space-y-2">
          <div className="font-mono text-xs text-pastel-yellow font-bold tracking-wider pb-2 border-b border-white/20">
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
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl font-display text-sm font-bold text-left transition-all ${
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

        <main className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
                {t("warden.commandTitle")}
              </h1>
              <p className="text-[15px] text-ink-muted">
                Live (I × S) + A MySQL priority view with SLA timers &amp; workload balance.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={campusScope}
                onChange={(e) => setCampusScope(e.target.value as CampusId | "ALL")}
                className="pixel-input w-auto text-sm font-semibold py-2"
              >
                <option value="ALL">All Chitkara Campuses</option>
                {CHITKARA_CAMPUSES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.shortName}
                  </option>
                ))}
              </select>
              <PixelButton variant="white" size="sm" onClick={() => setQrModalOpen(true)}>
                <QrCode className="w-4 h-4" /> Generate Floor QR
              </PixelButton>
              <PixelButton
                variant="yellow"
                size="sm"
                disabled={exportingCsv}
                onClick={handleExportCsv}
              >
                <Download className="w-4 h-4" /> {exportingCsv ? "Exporting..." : "Export CSV"}
              </PixelButton>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <PixelCard tone="yellow" className="p-4">
              <div className="text-xs font-bold uppercase text-ink">{t("warden.openQueueKpi")}</div>
              <div className="font-display text-3xl font-bold mt-1">{items.length}</div>
            </PixelCard>
            <PixelCard tone="pink" className="p-4">
              <div className="text-xs font-bold uppercase text-ink">{t("warden.awaitingKpi")}</div>
              <div className="font-display text-3xl font-bold mt-1">
                {analytics?.awaiting_verification_count ?? 0}
              </div>
            </PixelCard>
            <PixelCard tone="sage" className="p-4">
              <div className="text-xs font-bold uppercase text-ink">{t("warden.mttrKpi")}</div>
              <div className="font-display text-3xl font-bold mt-1">
                {analytics?.mean_time_to_resolution_hours ?? "—"}
              </div>
            </PixelCard>
            <PixelCard tone="blue" className="p-4">
              <div className="text-xs font-bold uppercase text-ink">{t("warden.passRateKpi")}</div>
              <div className="font-display text-3xl font-bold mt-1">
                {analytics ? `${(analytics.verification_pass_rate * 100).toFixed(0)}%` : "—"}
              </div>
            </PixelCard>
          </div>

          {msg && (
            <div className="bg-pastel-mint border-2 border-ink rounded-xl p-3 text-sm font-semibold">
              {msg}
            </div>
          )}
          {err && (
            <div className="bg-pastel-coral text-white border-2 border-ink rounded-xl p-3 text-sm font-semibold">
              {err}
            </div>
          )}

          {section === "queue" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-xl font-bold">Live Triage Queue ({items.length})</h2>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="pixel-input w-auto text-sm py-1.5"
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
                  <div className="md:col-span-6 space-y-2.5">
                    {items.map((iss) => {
                      const active = activeIssue?.id === iss.id;
                      return (
                        <button
                          key={iss.id}
                          type="button"
                          onClick={() => setSelectedId(iss.id)}
                          className={`w-full text-left border-[1.5px] border-ink rounded-xl p-3.5 transition-all ${
                            active
                              ? "bg-pastel-yellow shadow-pixel"
                              : "bg-white hover:bg-cream-50 shadow-pixel-sm"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="font-mono text-xs font-bold">#{iss.id} · {iss.category_name}</span>
                            <ScoreBreakdownChip score={iss.score} compact />
                          </div>
                          <div className="font-display text-base font-bold text-ink line-clamp-1">
                            {iss.title}
                          </div>
                          <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <StatusBadge status={iss.status} />
                              <SlaBadge
                                isOverdue={iss.is_overdue}
                                remainingHours={iss.sla_remaining_hours}
                                status={iss.status}
                              />
                            </div>
                            <span className="text-xs font-mono text-ink-soft truncate">
                              {iss.hostel_name}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="md:col-span-6">
                    {activeIssue ? (
                      <PixelCard tone="pink" className="space-y-3.5 p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold bg-white border border-ink px-2 py-0.5 rounded">
                              ISSUE #{activeIssue.id}
                            </span>
                            <SlaBadge
                              isOverdue={activeIssue.is_overdue}
                              remainingHours={activeIssue.sla_remaining_hours}
                              status={activeIssue.status}
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => onInspect(activeIssue.id)}
                            className="text-sm font-bold underline"
                          >
                            Full Drawer →
                          </button>
                        </div>

                        <h3 className="font-display text-lg font-bold text-ink">{activeIssue.title}</h3>
                        <p className="text-[15px] text-ink">{activeIssue.description}</p>
                        <div className="text-xs font-mono text-ink-muted">
                          {activeIssue.hostel_name} · {activeIssue.block_name} · Reporter:{" "}
                          {activeIssue.reporter_name || "Resident"} ({activeIssue.room_or_location})
                          {activeIssue.is_anonymous_to_staff && " · [Staff-Masked]"}
                        </div>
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
                          <div className="bg-white border-[1.5px] border-ink rounded-lg p-3 space-y-2.5">
                            <label className="block text-sm font-semibold text-ink">
                              Dispatch Maintenance Staff (Live Workload)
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
                                className="pixel-input text-sm py-2 flex-1"
                              >
                                {staff.map((s) => (
                                  <option key={s.id} value={s.id}>
                                    {s.full_name} ({s.active_ticket_count} active)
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
                                <UserCheck className="w-4 h-4" /> Assign Staff
                              </PixelButton>
                            </div>
                          </div>
                        )}
                      </PixelCard>
                    ) : (
                      <PixelCard tone="white">No active tickets in this campus scope.</PixelCard>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {section === "duplicates" && (
            <div className="space-y-3.5">
              <h2 className="font-display text-xl font-bold">Pending Duplicate Pairs</h2>
              {duplicates.length === 0 ? (
                <PixelCard tone="white">No pending duplicate suggestions.</PixelCard>
              ) : (
                duplicates.map((dup) => (
                  <PixelCard key={dup.id} tone="white" className="space-y-3 p-5">
                    <div className="flex items-center justify-between font-mono text-xs font-bold">
                      <span>PAIR #{dup.id}</span>
                      <span className="bg-pastel-yellow border border-ink px-2 py-0.5 rounded">
                        SIMILARITY {(dup.similarity_score * 100).toFixed(0)}%
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                      <div className="bg-cream-100 border border-ink rounded-lg p-3">
                        <div className="font-mono text-xs font-bold">Source #{dup.source_issue_id}</div>
                        <div className="font-bold mt-1">{dup.source_title}</div>
                      </div>
                      <div className="bg-pastel-blue/40 border border-ink rounded-lg p-3">
                        <div className="font-mono text-xs font-bold">Parent #{dup.suggested_issue_id}</div>
                        <div className="font-bold mt-1">{dup.suggested_title}</div>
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

          {section === "weights" && (
            <div className="space-y-4">
              <PixelCard tone="white" className="space-y-4 p-6">
                <h2 className="font-display text-lg font-bold">Global Aging &amp; Similarity Config</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold mb-1.5">
                      Age Multiplier A (per hour)
                    </label>
                    <input
                      type="number"
                      step="0.05"
                      value={ageDraft || String(scoringCfg?.age_multiplier_per_hour ?? 0.25)}
                      onChange={(e) => setAgeDraft(e.target.value)}
                      className="pixel-input font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold mb-1.5">
                      Duplicate Similarity Threshold
                    </label>
                    <input
                      type="number"
                      step="0.05"
                      min="0.05"
                      max="0.95"
                      value={threshDraft || String(scoringCfg?.duplicate_similarity_threshold ?? 0.35)}
                      onChange={(e) => setThreshDraft(e.target.value)}
                      className="pixel-input font-mono"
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

              <PixelCard tone="cream" className="space-y-3 p-6">
                <h3 className="font-display text-base font-bold">Category Severity Weights (S) &amp; SLA</h3>
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="flex flex-wrap items-center justify-between gap-2 bg-white border-[1.5px] border-ink rounded-lg p-3"
                  >
                    <div>
                      <div className="text-[15px] font-bold">{cat.name}</div>
                      <div className="text-sm text-ink-muted">{cat.description}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold bg-cream-100 border border-ink px-2 py-0.5 rounded">
                        SLA {cat.sla_hours ?? 12}h
                      </span>
                      <span className="font-mono text-sm font-bold">S = {cat.severity_weight}</span>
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

          {section === "analytics" && (
            <PixelCard tone="white" className="space-y-3.5 p-6">
              <h2 className="font-display text-xl font-bold">Category Hotspot Breakdown</h2>
              {analytics?.category_breakdown?.map((row) => (
                <div key={row.category_id} className="space-y-1.5">
                  <div className="flex justify-between text-sm font-semibold">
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

        <aside className="lg:col-span-3 space-y-4">
          <PixelCard tone="white" className="p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-sm font-bold flex items-center gap-1.5">
                <CalendarDays className="w-4 h-4" /> SLA Calendar
              </h3>
              <span className="bg-pastel-pink border border-ink rounded-full px-2.5 py-0.5 text-[11px] font-display font-bold">
                LIVE SHIFT
              </span>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-xs font-mono">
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

          <PixelCard tone="cream" className="space-y-3 p-5">
            <h3 className="font-display text-sm font-bold uppercase">Today's Triage Stream</h3>
            <div className="space-y-2.5">
              {items.slice(0, 4).map((iss) => (
                <div
                  key={iss.id}
                  onClick={() => onInspect(iss.id)}
                  className="bg-white border-[1.5px] border-ink rounded-xl p-3 text-sm shadow-pixel-sm cursor-pointer hover:bg-pastel-yellow/40"
                >
                  <div className="flex justify-between font-mono text-xs font-bold">
                    <span>#{iss.id}</span>
                    <span>{iss.score.total_score.toFixed(1)} pts</span>
                  </div>
                  <div className="font-bold mt-1 line-clamp-1">{iss.title}</div>
                  <div className="text-xs text-ink-muted mt-0.5">
                    {iss.hostel_name} · {iss.assigned_staff_name ? iss.assigned_staff_name : "Unassigned"}
                  </div>
                </div>
              ))}
            </div>
          </PixelCard>
        </aside>
      </div>

      {qrModalOpen && (
        <FloorQrModal defaultCampusId={activeCampusId} onClose={() => setQrModalOpen(false)} />
      )}
    </div>
  );
}
