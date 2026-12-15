import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  Check,
  ClipboardCopy,
  CopyCheck,
  Download,
  Flame,
  LayoutDashboard,
  MessageCircle,
  QrCode,
  ShieldAlert,
  SlidersHorizontal,
  UserCheck
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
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
import { StudentPixelBackdrop } from "../components/student/StudentPixelBackdrop";
import {
  PixelCategoryIcon,
  formatRelativeTime,
  formatTicketId
} from "../components/student/studentTheme";
import { SlaBadge, StatusBadge } from "../components/ui/PixelPrimitives";
import { DutyCalendarCard } from "../components/warden/DutyCalendarCard";
import { FloorQrModal } from "../components/warden/FloorQrModal";
import {
  CHITKARA_CAMPUSES,
  resolveCampusIdFromBackendString,
  type CampusId
} from "../data/campuses";

export type WardenSection = "queue" | "duplicates" | "weights" | "analytics";
type QueueQuickChip = "ALL" | "UNASSIGNED" | "OVERDUE" | "HOT";

interface WardenDashboardPageProps {
  activeCampusId: CampusId;
  section?: WardenSection;
  onSectionChange?: (sec: WardenSection) => void;
  onInspect: (issueId: number) => void;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function getIndianHostelShift(): string {
  const hr = new Date().getHours();
  if (hr >= 8 && hr < 16) return "Morning Shift · 8 AM–4 PM";
  if (hr >= 16 && hr < 24) return "Evening Shift · 4 PM–12 AM";
  return "Night Shift · 12 AM–8 AM";
}

export function WardenDashboardPage({
  activeCampusId,
  section: controlledSection,
  onSectionChange,
  onInspect
}: WardenDashboardPageProps) {
  const { t } = useTranslation();
  const [internalSection, setInternalSection] = useState<WardenSection>(controlledSection ?? "queue");

  useEffect(() => {
    if (controlledSection) setInternalSection(controlledSection);
  }, [controlledSection]);

  const section = controlledSection ?? internalSection;
  function selectSection(next: WardenSection) {
    setInternalSection(next);
    onSectionChange?.(next);
  }

  const [campusScope, setCampusScope] = useState<CampusId | "ALL">("ALL");
  const [hostelFilter, setHostelFilter] = useState<number | "ALL">("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [quickChip, setQuickChip] = useState<QueueQuickChip>("ALL");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [staffSelection, setStaffSelection] = useState<Record<number, number>>({});
  const [staffNoteDraft, setStaffNoteDraft] = useState("");
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [exportingCsv, setExportingCsv] = useState(false);
  const [copiedSlip, setCopiedSlip] = useState(false);
  const [copiedHandover, setCopiedHandover] = useState(false);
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

  const campusHostels = useMemo(() => {
    if (campusScope === "ALL") return hostels;
    return hostels.filter((h) => resolveCampusIdFromBackendString(h.campus) === campusScope);
  }, [campusScope, hostels]);

  useEffect(() => {
    if (hostelFilter !== "ALL" && !campusHostels.some((h) => h.id === hostelFilter)) {
      setHostelFilter("ALL");
    }
  }, [campusHostels, hostelFilter]);

  const scopedHostelIds = useMemo(() => {
    if (hostelFilter !== "ALL") return new Set([hostelFilter]);
    if (campusScope === "ALL") return null;
    return new Set(campusHostels.map((h) => h.id));
  }, [campusScope, campusHostels, hostelFilter]);

  const rawItems = queueResp?.items || [];
  const scopedItems = useMemo(
    () => (scopedHostelIds ? rawItems.filter((i) => scopedHostelIds.has(i.hostel_id)) : rawItems),
    [rawItems, scopedHostelIds]
  );

  const items = useMemo(() => {
    if (quickChip === "UNASSIGNED") return scopedItems.filter((i) => !i.assigned_staff_id);
    if (quickChip === "OVERDUE") return scopedItems.filter((i) => i.is_overdue);
    if (quickChip === "HOT")
      return scopedItems.filter((i) => i.is_auto_escalated || i.impact_count >= 5);
    return scopedItems;
  }, [scopedItems, quickChip]);

  const activeIssue: IssueSummaryOut | undefined =
    items.find((i) => i.id === selectedId) || items[0];

  const overdueCount = scopedItems.filter((i) => i.is_overdue).length;
  const unassignedCount = scopedItems.filter((i) => !i.assigned_staff_id).length;
  const hotCount = scopedItems.filter((i) => i.is_auto_escalated || i.impact_count >= 5).length;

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

  function buildJobSlipText(issue: IssueSummaryOut): string {
    const rem = issue.sla_remaining_hours ?? 0;
    const dueText = issue.is_overdue
      ? `Overdue by ${Math.abs(rem).toFixed(1)}h`
      : `Due in ${rem.toFixed(1)}h`;
    const noteLine = staffNoteDraft.trim() ? `\nNote: ${staffNoteDraft.trim()}` : "";
    return `[SISKANRI ${formatTicketId(issue.id)}] ${issue.category_name}\nHostel: ${
      issue.hostel_name
    } · ${issue.block_name} · Floor ${issue.floor} (${issue.room_or_location})\nIssue: ${
      issue.title
    }\nPriority: ${dueText} · ${issue.impact_count} student(s) affected${noteLine}`;
  }

  function handleCopyJobSlip(issue: IssueSummaryOut) {
    const text = buildJobSlipText(issue);
    navigator.clipboard?.writeText(text).catch(() => undefined);
    setCopiedSlip(true);
    setMsg(`Copied job slip for ${formatTicketId(issue.id)} — paste in WhatsApp or SMS.`);
    window.setTimeout(() => setCopiedSlip(false), 2000);
  }

  function handleShareWhatsApp(issue: IssueSummaryOut) {
    const url = `https://wa.me/?text=${encodeURIComponent(buildJobSlipText(issue))}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  function handleCopyShiftHandover() {
    const shift = getIndianHostelShift();
    const topLine = scopedItems[0]
      ? `\n• Top Issue: ${formatTicketId(scopedItems[0].id)} — ${scopedItems[0].title}`
      : "";
    const campusLabel =
      campusScope === "ALL"
        ? "All Campuses"
        : CHITKARA_CAMPUSES.find((c) => c.id === campusScope)?.shortName || "Campus";
    const summary = `SISKANRI Shift Handover (${shift})\nScope: ${campusLabel}\n• Need Action: ${
      scopedItems.length
    } (${overdueCount} overdue, ${unassignedCount} waiting for staff)\n• Student Check Pending: ${
      analytics?.awaiting_verification_count ?? 0
    }${topLine}`;

    navigator.clipboard?.writeText(summary).catch(() => undefined);
    setCopiedHandover(true);
    setMsg("Copied Shift Handover note for incoming warden!");
    window.setTimeout(() => setCopiedHandover(false), 2200);
  }

  async function applySeasonPreset(mode: "MONSOON" | "EXAMS") {
    setErr("");
    setMsg("");
    try {
      const updates: Promise<unknown>[] = [];
      for (const cat of categories) {
        const name = cat.name.toLowerCase();
        if (mode === "MONSOON" && (name.includes("plumbing") || name.includes("clean") || name.includes("sanit"))) {
          updates.push(
            updateCategoryWeight.mutateAsync({
              categoryId: cat.id,
              severityWeight: Math.min(10, Number((cat.severity_weight + 1).toFixed(1)))
            })
          );
        }
        if (mode === "EXAMS" && (name.includes("wi-fi") || name.includes("network") || name.includes("electric"))) {
          updates.push(
            updateCategoryWeight.mutateAsync({
              categoryId: cat.id,
              severityWeight: Math.min(10, Number((cat.severity_weight + 1).toFixed(1)))
            })
          );
        }
      }
      await Promise.all(updates);
      setMsg(
        mode === "MONSOON"
          ? "Applied Monsoon Focus: boosted Plumbing & Cleaning urgency."
          : "Applied Exam Week Focus: boosted Wi-Fi & Electrical urgency."
      );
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
      setMsg("Downloaded monthly hostel report CSV.");
    } catch (e) {
      setErr(extractApiError(e));
    } finally {
      setExportingCsv(false);
    }
  }

  const backdropCampus: CampusId = campusScope === "ALL" ? activeCampusId : campusScope;

  return (
    <div className="relative min-h-[calc(100vh-5rem)]">
      <StudentPixelBackdrop activeCampusId={backdropCampus} />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Header Row */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border-[1.5px] border-[#141416] bg-[#FFFFFF] font-mono text-[11px] font-bold uppercase tracking-wider shadow-[2px_2px_0px_#141416]">
              HOSTEL OFFICE · LIVE
            </span>
            <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-[#141416] mt-2">
              {t("warden.commandTitle", "WARDEN CENTER")}
            </h1>
            <p className="text-sm text-[#3F3F46] mt-1">
              See the most urgent hostel issues first, send staff to fix them, and share slips directly on WhatsApp.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by Chitkara Campus"
              value={campusScope}
              onChange={(e) => setCampusScope(e.target.value as CampusId | "ALL")}
              className="rounded-xl border-2 border-[#141416] bg-white px-3 py-2 font-sans text-xs font-semibold text-[#141416] shadow-[2px_2px_0px_#141416]"
            >
              <option value="ALL">All Campuses</option>
              {CHITKARA_CAMPUSES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.shortName}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by Hostel"
              value={hostelFilter}
              onChange={(e) =>
                setHostelFilter(e.target.value === "ALL" ? "ALL" : Number(e.target.value))
              }
              className="rounded-xl border-2 border-[#141416] bg-white px-3 py-2 font-sans text-xs font-semibold text-[#141416] shadow-[2px_2px_0px_#141416] max-w-[190px]"
            >
              <option value="ALL">All Hostels</option>
              {campusHostels.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setQrModalOpen(true)}
              className="tactile-btn inline-flex items-center gap-1.5 rounded-xl border-2 border-[#141416] bg-white px-3.5 py-2 font-sans text-xs font-bold text-[#141416] shadow-[3px_3px_0px_#141416]"
            >
              <QrCode className="w-4 h-4" /> Floor QR Poster
            </button>

            <button
              type="button"
              disabled={exportingCsv}
              onClick={handleExportCsv}
              className="tactile-btn inline-flex items-center gap-1.5 rounded-xl border-2 border-[#141416] bg-[#FACC15] px-4 py-2 font-display text-xs font-bold uppercase text-[#141416] shadow-[4px_4px_0px_#141416] disabled:opacity-60"
            >
              <Download className="w-4 h-4" /> {exportingCsv ? "Exporting..." : "Export Report"}
            </button>
          </div>
        </div>

        {/* Top 4 Monospace KPI Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => selectSection("queue")}
            className={`tactile-btn rounded-xl border-2 border-[#141416] px-4 py-3.5 text-left shadow-[4px_4px_0px_#141416] ${
              scopedItems.length > 0 ? "bg-[#FACC15]" : "bg-[#FAFAF7]"
            }`}
          >
            <div className="font-mono text-lg font-bold text-[#141416] tabular-nums">
              [ {pad2(scopedItems.length)} ]{" "}
              <span className="text-xs tracking-wide uppercase">
                {t("warden.openQueueKpi", "Need Action")}
              </span>
            </div>
            <div className="text-xs text-[#3F3F46] mt-0.5 tabular-nums">
              {overdueCount} overdue · {unassignedCount} waiting for staff
            </div>
          </button>

          <div className="rounded-xl border-2 border-[#141416] bg-[#FAFAF7] px-4 py-3.5 shadow-[4px_4px_0px_#141416]">
            <div className="font-mono text-lg font-bold text-[#141416] tabular-nums">
              [ {pad2(analytics?.awaiting_verification_count ?? 0)} ]{" "}
              <span className="text-xs tracking-wide uppercase">
                {t("warden.awaitingKpi", "Student Check")}
              </span>
            </div>
            <div className="text-xs text-[#52525B] mt-0.5">Waiting for confirm photo</div>
          </div>

          <div className="rounded-xl border-2 border-[#141416] bg-[#FAFAF7] px-4 py-3.5 shadow-[4px_4px_0px_#141416]">
            <div className="font-mono text-lg font-bold text-[#141416] tabular-nums">
              [ {analytics?.mean_time_to_resolution_hours ?? "—"}h ]{" "}
              <span className="text-xs tracking-wide uppercase">
                {t("warden.mttrKpi", "Avg Fix Time")}
              </span>
            </div>
            <div className="text-xs text-[#52525B] mt-0.5">Across solved issues</div>
          </div>

          <div className="rounded-xl border-2 border-[#141416] bg-[#DCFCE7] px-4 py-3.5 shadow-[4px_4px_0px_#141416]">
            <div className="font-mono text-lg font-bold text-[#141416] tabular-nums">
              [ {analytics ? `${(analytics.verification_pass_rate * 100).toFixed(0)}%` : "—"} ]{" "}
              <span className="text-xs tracking-wide uppercase">
                {t("warden.passRateKpi", "Fixed Right")}
              </span>
            </div>
            <div className="text-xs text-[#166534] mt-0.5">Confirmed by students</div>
          </div>
        </div>

        {/* Section Pill Strip */}
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              {
                id: "queue",
                label: `Urgent Queue (${scopedItems.length})`,
                icon: LayoutDashboard
              },
              {
                id: "duplicates",
                label: `Repeat Reports (${duplicates.length})`,
                icon: CopyCheck
              },
              { id: "weights", label: "Priority Rules", icon: SlidersHorizontal },
              { id: "analytics", label: "Hostel Summary", icon: BarChart3 }
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = section === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => selectSection(tab.id)}
                className={`tactile-btn inline-flex items-center gap-1.5 rounded-xl border-2 border-[#141416] px-3.5 py-2 font-mono text-xs font-bold transition-all ${
                  active
                    ? "bg-[#141416] text-[#FAFAF7] shadow-[3px_3px_0px_#FACC15]"
                    : "bg-[#FAFAF7] text-[#141416] shadow-[3px_3px_0px_#141416] hover:bg-white"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {msg && (
          <div className="rounded-xl border-2 border-[#141416] bg-[#DCFCE7] px-4 py-2.5 text-xs font-bold text-[#166534] shadow-[3px_3px_0px_#141416]">
            {msg}
          </div>
        )}
        {err && (
          <div className="rounded-xl border-2 border-[#141416] bg-[#FEE2E2] px-4 py-2.5 text-xs font-bold text-[#991B1B] shadow-[3px_3px_0px_#141416]">
            {err}
          </div>
        )}

        {/* Professional 12-Col Dashboard Grid: Main Workspace (9 cols) + Persistent Right Rail with Fix Calendar (3 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left + Center Primary Workspace */}
          <div className="lg:col-span-9">
            <AnimatePresence mode="wait">
              {/* 1. URGENT QUEUE */}
              {section === "queue" && (
                <motion.div
                  key="sec-queue"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start"
                >
                  {/* Ticket List */}
                  <div className="md:col-span-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#141416]">
                        URGENT QUEUE ({items.length})
                      </span>
                      <select
                        aria-label="Filter queue status"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="rounded-lg border-[1.5px] border-[#141416] bg-white px-2.5 py-1 font-mono text-xs font-semibold text-[#141416]"
                      >
                        <option value="ALL">All Active</option>
                        <option value="OPEN">Open</option>
                        <option value="IN_REVIEW">Checking</option>
                        <option value="ASSIGNED">Staff Sent</option>
                        <option value="IN_PROGRESS">Fixing</option>
                        <option value="AWAITING_VERIFICATION">Confirm Fix</option>
                        <option value="REOPENED">Reopened</option>
                      </select>
                    </div>

                    {/* 1-Tap Morning Inspection Quick Chips */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { id: "ALL", label: `All (${scopedItems.length})` },
                          { id: "UNASSIGNED", label: `Needs Staff (${unassignedCount})` },
                          { id: "OVERDUE", label: `Overdue (${overdueCount})` },
                          { id: "HOT", label: `5+ Votes (${hotCount})` }
                        ] as const
                      ).map((chip) => {
                        const active = quickChip === chip.id;
                        return (
                          <button
                            key={chip.id}
                            type="button"
                            onClick={() => setQuickChip(chip.id)}
                            className={`px-2.5 py-1 rounded-full border-[1.5px] border-[#141416] font-mono text-[10px] font-bold tabular-nums transition-colors ${
                              active
                                ? "bg-[#FACC15] text-[#141416]"
                                : "bg-white text-[#52525B] hover:bg-[#FAFAF7]"
                            }`}
                          >
                            {chip.label}
                          </button>
                        );
                      })}
                    </div>

                    {isLoading ? (
                      <div className="rounded-xl border-2 border-[#141416] bg-[#FAFAF7] p-5 font-mono text-xs text-[#52525B] shadow-[4px_4px_0px_#141416]">
                        Loading urgent queue...
                      </div>
                    ) : items.length === 0 ? (
                      <div className="rounded-xl border-2 border-[#141416] bg-[#FAFAF7] p-6 text-center shadow-[4px_4px_0px_#141416]">
                        <p className="font-display text-base font-bold text-[#141416]">
                          No open tickets match this filter.
                        </p>
                      </div>
                    ) : (
                      items.map((iss) => {
                        const active = activeIssue?.id === iss.id;
                        return (
                          <button
                            key={iss.id}
                            type="button"
                            onClick={() => setSelectedId(iss.id)}
                            className={`tactile-btn w-full text-left rounded-xl border-2 border-[#141416] p-3.5 space-y-2 transition-all ${
                              active
                                ? "bg-[#FFFFFF] ring-2 ring-[#141416] ring-offset-2 shadow-[5px_5px_0px_#141416]"
                                : "bg-[#FAFAF7] shadow-[3px_3px_0px_#141416] hover:bg-white"
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <div className="flex flex-wrap items-center gap-1">
                                <span className="font-mono text-[11px] font-bold bg-[#F4F3EE] border border-[#141416] px-1.5 py-0.5 rounded tabular-nums">
                                  {formatTicketId(iss.id)} · {iss.category_name}
                                </span>
                                {iss.is_auto_escalated && (
                                  <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase px-1.5 py-0.5 rounded border border-[#141416] bg-[#EF4444] text-white">
                                    <Flame className="w-3 h-3" /> 5+ VOTES
                                  </span>
                                )}
                                {iss.escalated_to_warden && (
                                  <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase px-1.5 py-0.5 rounded border border-[#141416] bg-[#EF4444] text-white">
                                    <ShieldAlert className="w-3 h-3" /> &gt;24H
                                  </span>
                                )}
                              </div>
                              <span className="font-mono text-[11px] font-bold bg-[#FACC15] border border-[#141416] px-1.5 py-0.5 rounded tabular-nums">
                                {iss.score.total_score.toFixed(1)} pts
                              </span>
                            </div>

                            <h3 className="font-semibold text-sm text-[#141416] leading-snug line-clamp-2">
                              {iss.title}
                            </h3>

                            <div className="flex flex-wrap items-center justify-between gap-1.5 pt-0.5">
                              <div className="flex flex-wrap items-center gap-1">
                                <StatusBadge status={iss.status} />
                                <SlaBadge
                                  isOverdue={iss.is_overdue}
                                  remainingHours={iss.sla_remaining_hours}
                                  status={iss.status}
                                />
                              </div>
                              <span className="font-mono text-[10px] text-[#52525B] tabular-nums truncate">
                                F{iss.floor} · {iss.impact_count} votes
                              </span>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>

                  {/* Active Ticket Action Panel */}
                  <div className="md:col-span-7">
                    <div className="rounded-xl border-2 border-[#141416] bg-[#FAFAF7] shadow-[6px_6px_0px_#141416] overflow-hidden">
                      {/* Title Bar */}
                      <div className="h-9 border-b-2 border-[#141416] px-3 flex items-center justify-between bg-[#F4F3EE] gap-2">
                        <div className="w-3.5 h-3.5 border-[1.5px] border-[#141416] bg-white shrink-0" />
                        <div className="flex-1 h-3 retro-pinstripes" />
                        <span className="font-mono text-[11px] font-bold tracking-wider text-[#141416] px-1.5 tabular-nums">
                          WARDEN ACTION —{" "}
                          {activeIssue ? formatTicketId(activeIssue.id) : "EMPTY"}
                        </span>
                        <div className="flex-1 h-3 retro-pinstripes" />
                        <div className="w-3.5 h-3.5 border-[1.5px] border-[#141416] bg-white shrink-0" />
                      </div>

                      {activeIssue ? (
                        <div className="p-5 space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#141416] bg-white font-mono text-[11px] font-bold">
                                <PixelCategoryIcon
                                  category={activeIssue.category_name}
                                  className="w-3.5 h-3.5"
                                />
                                {activeIssue.category_name}
                              </span>
                              <StatusBadge status={activeIssue.status} />
                              <SlaBadge
                                isOverdue={activeIssue.is_overdue}
                                remainingHours={activeIssue.sla_remaining_hours}
                                status={activeIssue.status}
                              />
                              {activeIssue.is_auto_escalated && (
                                <span className="font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded border border-[#141416] bg-[#FACC15] text-[#141416]">
                                  HIGH URGENCY (5+)
                                </span>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() => onInspect(activeIssue.id)}
                              className="inline-flex items-center gap-1 font-mono text-xs font-bold text-[#2563EB] hover:underline"
                            >
                              Full History <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <h2 className="font-display text-xl font-bold text-[#141416] leading-snug">
                            {activeIssue.title}
                          </h2>

                          <p className="rounded-lg border-[1.5px] border-[#141416] bg-white p-3.5 text-sm text-[#141416] leading-relaxed">
                            {activeIssue.description}
                          </p>

                          <div className="font-mono text-xs text-[#52525B] tabular-nums">
                            {activeIssue.hostel_name} · {activeIssue.block_name} · Floor{" "}
                            {activeIssue.floor} · {activeIssue.room_or_location} · Reported by{" "}
                            <span className="text-[#141416] font-semibold">
                              {activeIssue.reporter_name || "Resident"}
                            </span>
                            {activeIssue.is_anonymous_public && " · [Name Hidden on Feed]"}
                            {activeIssue.is_anonymous_to_staff && " · [Room Hidden from Staff]"}
                          </div>

                          {/* Plain-English Score Breakdown */}
                          <div className="rounded-lg border-[1.5px] border-[#141416] bg-white px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                            <span className="font-mono text-xs text-[#3F3F46] tabular-nums">
                              WHY THIS IS TOP: {activeIssue.score.impact_count} students ×{" "}
                              {activeIssue.score.severity_weight} urgency +{" "}
                              {activeIssue.score.age_component} wait bonus
                            </span>
                            <span className="font-mono text-xs font-bold px-2.5 py-1 rounded border border-[#141416] bg-[#FACC15] text-[#141416] tabular-nums">
                              {activeIssue.score.total_score.toFixed(1)} PTS
                            </span>
                          </div>

                          {/* Send Staff + WhatsApp / Copy Slip */}
                          {activeIssue.status !== "RESOLVED" && (
                            <div className="rounded-xl border-2 border-[#141416] bg-white p-4 space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-mono text-[11px] font-bold uppercase text-[#141416]">
                                  SEND STAFF TO FIX
                                </span>
                                {(activeIssue.status === "OPEN" ||
                                  activeIssue.status === "REOPENED") && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      runOp(
                                        () => reviewIssue.mutateAsync({ id: activeIssue.id }),
                                        `Started checking ${formatTicketId(activeIssue.id)}`
                                      )
                                    }
                                    className="tactile-btn rounded-lg border-[1.5px] border-[#141416] bg-[#F4F3EE] px-2.5 py-1 font-mono text-[11px] font-bold text-[#141416]"
                                  >
                                    {t("warden.moveToReview", "Start Checking")}
                                  </button>
                                )}
                              </div>

                              <div className="flex flex-col sm:flex-row gap-2.5">
                                <select
                                  aria-label="Select maintenance staff"
                                  value={staffSelection[activeIssue.id] || staff[0]?.id || ""}
                                  onChange={(e) =>
                                    setStaffSelection((prev) => ({
                                      ...prev,
                                      [activeIssue.id]: Number(e.target.value)
                                    }))
                                  }
                                  className="pixel-input text-xs flex-1"
                                >
                                  {staff.map((s) => (
                                    <option key={s.id} value={s.id}>
                                      {s.full_name} ({s.active_ticket_count} open jobs)
                                    </option>
                                  ))}
                                </select>

                                <button
                                  type="button"
                                  onClick={() => {
                                    const sid = staffSelection[activeIssue.id] || staff[0]?.id;
                                    if (sid) {
                                      runOp(
                                        () =>
                                          assignIssue.mutateAsync({
                                            id: activeIssue.id,
                                            staffId: sid,
                                            note: staffNoteDraft.trim() || undefined
                                          }),
                                        `Sent staff to fix ${formatTicketId(activeIssue.id)}`
                                      ).then(() => setStaffNoteDraft(""));
                                    }
                                  }}
                                  className="tactile-btn inline-flex items-center justify-center gap-1.5 rounded-lg border-2 border-[#141416] bg-[#2563EB] text-white px-4 py-2 font-display text-xs font-bold uppercase shadow-[3px_3px_0px_#141416] shrink-0"
                                >
                                  <UserCheck className="w-4 h-4" /> Send Staff →
                                </button>
                              </div>

                              {/* Optional 1-line instruction for technician */}
                              <input
                                value={staffNoteDraft}
                                onChange={(e) => setStaffNoteDraft(e.target.value)}
                                placeholder="Note for staff (optional, e.g. Call A-204 student before visiting)"
                                className="pixel-input text-xs"
                              />

                              {/* Indian Hostel Quick Share: WhatsApp + Copy Slip */}
                              <div className="pt-2 border-t border-[#E4E4E7] flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleShareWhatsApp(activeIssue)}
                                  className="tactile-btn inline-flex items-center gap-1.5 rounded-lg border-[1.5px] border-[#141416] bg-[#DCFCE7] px-3 py-1.5 font-mono text-[11px] font-bold text-[#141416]"
                                >
                                  <MessageCircle className="w-3.5 h-3.5 text-[#16A34A]" /> Share on WhatsApp
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleCopyJobSlip(activeIssue)}
                                  className="tactile-btn inline-flex items-center gap-1.5 rounded-lg border-[1.5px] border-[#141416] bg-[#FAFAF7] px-3 py-1.5 font-mono text-[11px] font-bold text-[#141416]"
                                >
                                  {copiedSlip ? (
                                    <>
                                      <Check className="w-3.5 h-3.5 text-[#16A34A]" /> Copied Job Slip
                                    </>
                                  ) : (
                                    <>
                                      <ClipboardCopy className="w-3.5 h-3.5" /> Copy Job Slip
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="p-8 text-center font-mono text-xs text-[#52525B]">
                          All caught up — zero open issues in this campus scope.
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}

              {/* 2. REPEAT REPORTS */}
              {section === "duplicates" && (
                <motion.div
                  key="sec-duplicates"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22 }}
                  className="space-y-4"
                >
                  <h2 className="font-display text-2xl font-bold text-[#141416]">
                    Repeat Reports ({duplicates.length})
                  </h2>
                  {duplicates.length === 0 ? (
                    <div className="rounded-xl border-2 border-[#141416] bg-[#FAFAF7] p-8 text-center shadow-[4px_4px_0px_#141416] font-mono text-xs text-[#52525B]">
                      No repeat reports waiting to be combined.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {duplicates.map((dup) => (
                        <div
                          key={dup.id}
                          className="rounded-xl border-2 border-[#141416] bg-[#FAFAF7] p-5 shadow-[4px_4px_0px_#141416] space-y-3"
                        >
                          <div className="flex items-center justify-between font-mono text-xs font-bold">
                            <span>MATCH #{dup.id}</span>
                            <span className="bg-[#FACC15] border border-[#141416] px-2 py-0.5 rounded tabular-nums">
                              {(dup.similarity_score * 100).toFixed(0)}% SIMILAR
                            </span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                            <div className="bg-white border-[1.5px] border-[#141416] rounded-lg p-3">
                              <div className="font-mono font-bold text-[#52525B] tabular-nums">
                                New Report {formatTicketId(dup.source_issue_id)}
                              </div>
                              <div className="font-semibold text-[#141416] mt-1">
                                {dup.source_title}
                              </div>
                            </div>
                            <div className="bg-[#EFF6FF] border-[1.5px] border-[#141416] rounded-lg p-3">
                              <div className="font-mono font-bold text-[#2563EB] tabular-nums">
                                Main Ticket {formatTicketId(dup.suggested_issue_id)}
                              </div>
                              <div className="font-semibold text-[#141416] mt-1">
                                {dup.suggested_title}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                runOp(
                                  () =>
                                    mergeDuplicate.mutateAsync({
                                      suggestionId: dup.id,
                                      targetIssueId: dup.suggested_issue_id
                                    }),
                                  `Combined ${formatTicketId(dup.source_issue_id)} into ${formatTicketId(
                                    dup.suggested_issue_id
                                  )}`
                                )
                              }
                              className="tactile-btn rounded-lg border-2 border-[#141416] bg-[#4ADE80] px-3.5 py-1.5 font-display text-xs font-bold uppercase text-[#141416] shadow-[2px_2px_0px_#141416]"
                            >
                              {t("warden.mergeDuplicate", "Combine Reports")}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                runOp(
                                  () => dismissDuplicate.mutateAsync(dup.id),
                                  "Kept reports separate"
                                )
                              }
                              className="tactile-btn rounded-lg border-2 border-[#141416] bg-white px-3.5 py-1.5 font-mono text-xs font-bold text-[#141416] shadow-[2px_2px_0px_#141416]"
                            >
                              {t("warden.dismissDuplicate", "Keep Separate")}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}

              {/* 3. PRIORITY RULES */}
              {section === "weights" && (
                <motion.div
                  key="sec-weights"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22 }}
                  className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start"
                >
                  <div className="md:col-span-5 space-y-4">
                    <div className="rounded-xl border-2 border-[#141416] bg-[#FAFAF7] p-5 shadow-[4px_4px_0px_#141416] space-y-4">
                      <h2 className="font-display text-xl font-bold text-[#141416]">
                        Auto-Priority Settings
                      </h2>
                      <div className="space-y-3">
                        <div>
                          <label className="block font-mono text-xs font-bold uppercase text-[#52525B] mb-1">
                            Extra Points Per Hour Open
                          </label>
                          <input
                            type="number"
                            step="0.05"
                            value={ageDraft || String(scoringCfg?.age_multiplier_per_hour ?? 0.25)}
                            onChange={(e) => setAgeDraft(e.target.value)}
                            className="pixel-input font-mono text-sm"
                          />
                        </div>
                        <div>
                          <label className="block font-mono text-xs font-bold uppercase text-[#52525B] mb-1">
                            Repeat Match Strictness
                          </label>
                          <input
                            type="number"
                            step="0.05"
                            min="0.05"
                            max="0.95"
                            value={
                              threshDraft || String(scoringCfg?.duplicate_similarity_threshold ?? 0.35)
                            }
                            onChange={(e) => setThreshDraft(e.target.value)}
                            className="pixel-input font-mono text-sm"
                          />
                          <p className="text-[11px] text-[#52525B] mt-1">
                            Higher number requires closer wording before suggesting a repeat.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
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
                            "Saved rules and refreshed the urgent queue!"
                          )
                        }
                        className="tactile-btn w-full rounded-xl border-2 border-[#141416] bg-[#FACC15] py-2.5 font-display text-xs font-bold uppercase text-[#141416] shadow-[3px_3px_0px_#141416]"
                      >
                        Save Rules &amp; Refresh Queue
                      </button>
                    </div>

                    {/* Campus Season Presets */}
                    <div className="rounded-xl border-2 border-[#141416] bg-[#FAFAF7] p-4 shadow-[4px_4px_0px_#141416] space-y-2.5">
                      <div className="font-mono text-xs font-bold uppercase text-[#141416]">
                        1-Click Campus Presets
                      </div>
                      <p className="text-xs text-[#52525B]">
                        Quickly adjust hostel priorities for monsoon rains or end-term exams.
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => applySeasonPreset("MONSOON")}
                          className="tactile-btn rounded-lg border-[1.5px] border-[#141416] bg-[#DBEAFE] py-2 px-2.5 font-mono text-[11px] font-bold text-[#141416]"
                        >
                          Monsoon Focus
                        </button>
                        <button
                          type="button"
                          onClick={() => applySeasonPreset("EXAMS")}
                          className="tactile-btn rounded-lg border-[1.5px] border-[#141416] bg-[#FEF08A] py-2 px-2.5 font-mono text-[11px] font-bold text-[#141416]"
                        >
                          Exam Week Focus
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="md:col-span-7 rounded-xl border-2 border-[#141416] bg-[#FAFAF7] p-5 shadow-[4px_4px_0px_#141416] space-y-3">
                    <h3 className="font-display text-lg font-bold text-[#141416]">
                      Issue Urgency Levels &amp; Target Times
                    </h3>
                    {categories.map((cat) => (
                      <div
                        key={cat.id}
                        className="flex flex-wrap items-center justify-between gap-2 bg-white border-[1.5px] border-[#141416] rounded-xl p-3"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-8 h-8 rounded-lg border border-[#141416] bg-[#FAFAF7] flex items-center justify-center">
                            <PixelCategoryIcon category={cat.name} className="w-4 h-4" />
                          </span>
                          <div>
                            <div className="text-sm font-bold text-[#141416]">{cat.name}</div>
                            <div className="text-xs text-[#52525B]">{cat.description}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs font-bold bg-[#F4F3EE] border border-[#141416] px-2 py-0.5 rounded tabular-nums">
                            Target: {cat.sla_hours ?? 12}h
                          </span>
                          <span className="font-mono text-xs font-bold tabular-nums px-1">
                            Level {cat.severity_weight}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              runOp(
                                () =>
                                  updateCategoryWeight.mutateAsync({
                                    categoryId: cat.id,
                                    severityWeight: Math.max(
                                      1,
                                      Number((cat.severity_weight - 0.5).toFixed(1))
                                    )
                                  }),
                                `Lowered ${cat.name} urgency level`
                              )
                            }
                            className="tactile-btn rounded-lg border-[1.5px] border-[#141416] bg-white px-2 py-1 font-mono text-xs font-bold"
                          >
                            -0.5
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              runOp(
                                () =>
                                  updateCategoryWeight.mutateAsync({
                                    categoryId: cat.id,
                                    severityWeight: Math.min(
                                      10,
                                      Number((cat.severity_weight + 0.5).toFixed(1))
                                    )
                                  }),
                                `Raised ${cat.name} urgency level`
                              )
                            }
                            className="tactile-btn rounded-lg border-[1.5px] border-[#141416] bg-[#FACC15] px-2 py-1 font-mono text-xs font-bold"
                          >
                            +0.5
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* 4. HOSTEL SUMMARY */}
              {section === "analytics" && (
                <motion.div
                  key="sec-analytics"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22 }}
                  className="rounded-xl border-2 border-[#141416] bg-[#FAFAF7] p-6 shadow-[4px_4px_0px_#141416] space-y-4"
                >
                  <h2 className="font-display text-2xl font-bold text-[#141416]">
                    Issues by Category
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {analytics?.category_breakdown?.map((row) => (
                      <div
                        key={row.category_id}
                        className="rounded-xl border-[1.5px] border-[#141416] bg-white p-4 space-y-2"
                      >
                        <div className="flex justify-between text-sm font-semibold">
                          <span className="flex items-center gap-2">
                            <PixelCategoryIcon category={row.category_name} className="w-4 h-4" />
                            {row.category_name}
                          </span>
                          <span className="font-mono text-xs tabular-nums">
                            Open: {row.open_issues} / Fixed: {row.resolved_issues}
                          </span>
                        </div>
                        <div className="h-3.5 bg-[#F4F3EE] border-[1.5px] border-[#141416] rounded overflow-hidden flex">
                          <div
                            className="bg-[#EF4444] h-full"
                            style={{
                              width: `${
                                row.total_issues ? (row.open_issues / row.total_issues) * 100 : 0
                              }%`
                            }}
                          />
                          <div
                            className="bg-[#4ADE80] h-full"
                            style={{
                              width: `${
                                row.total_issues
                                  ? (row.resolved_issues / row.total_issues) * 100
                                  : 0
                              }%`
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Dedicated Right Operations Rail: Fix Calendar + On-Duty Shift & Handover */}
          <aside className="lg:col-span-3 space-y-5 lg:sticky lg:top-24">
            <DutyCalendarCard
              issues={scopedItems}
              onSelectIssue={(id) => {
                setSelectedId(id);
                selectSection("queue");
              }}
            />

            {/* On-Duty Shift & Handover Card (Built for Indian 3-shift Hostels) */}
            <div className="rounded-xl border-2 border-[#141416] bg-[#FAFAF7] p-4 shadow-[4px_4px_0px_#141416] space-y-3">
              <div>
                <div className="font-mono text-[10px] font-bold uppercase text-[#52525B]">
                  ON-DUTY STAFF · {getIndianHostelShift()}
                </div>
                <h3 className="font-display text-sm font-bold text-[#141416] mt-0.5">
                  Shift Handover &amp; Staff Load
                </h3>
              </div>

              <div className="space-y-1.5">
                {staff.map((st) => (
                  <div
                    key={st.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#141416] bg-white px-2.5 py-1.5 text-xs"
                  >
                    <span className="font-semibold text-[#141416] truncate">
                      {st.full_name}
                    </span>
                    <span
                      className={`shrink-0 font-mono text-[10px] font-bold px-1.5 py-0.5 rounded border border-[#141416] tabular-nums ${
                        st.active_ticket_count >= 3 ? "bg-[#FEF08A]" : "bg-[#DCFCE7]"
                      }`}
                    >
                      {st.active_ticket_count} jobs
                    </span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={handleCopyShiftHandover}
                className="tactile-btn w-full inline-flex items-center justify-center gap-1.5 rounded-lg border-[1.5px] border-[#141416] bg-[#FACC15] py-2 px-3 font-mono text-[11px] font-bold text-[#141416] shadow-[2px_2px_0px_#141416]"
              >
                {copiedHandover ? (
                  <>
                    <Check className="w-3.5 h-3.5" /> Copied Handover Note
                  </>
                ) : (
                  <>
                    <ClipboardCopy className="w-3.5 h-3.5" /> Copy Shift Handover
                  </>
                )}
              </button>
            </div>

            {/* Latest Incoming Top 3 */}
            <div className="rounded-xl border-2 border-[#141416] bg-[#FAFAF7] p-4 shadow-[4px_4px_0px_#141416] space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-mono text-xs font-bold uppercase text-[#141416]">
                  Latest Incoming
                </h3>
                <span className="font-mono text-[10px] font-bold text-[#52525B] tabular-nums">
                  TOP {Math.min(3, scopedItems.length)}
                </span>
              </div>
              <div className="space-y-2">
                {scopedItems.slice(0, 3).map((iss) => (
                  <button
                    key={`stream-${iss.id}`}
                    type="button"
                    onClick={() => {
                      setSelectedId(iss.id);
                      selectSection("queue");
                    }}
                    className="w-full text-left rounded-lg border-[1.5px] border-[#141416] bg-white px-3 py-2 hover:bg-[#FEF08A] transition-colors"
                  >
                    <div className="flex justify-between font-mono text-[10px] font-bold tabular-nums">
                      <span>{formatTicketId(iss.id)}</span>
                      <span className="text-[#52525B]">{formatRelativeTime(iss.created_at)}</span>
                    </div>
                    <div className="text-xs font-semibold text-[#141416] truncate mt-0.5">
                      {iss.title}
                    </div>
                    <div className="font-mono text-[10px] text-[#52525B] truncate">
                      {iss.assigned_staff_name ? iss.assigned_staff_name : "Waiting for staff"}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </div>

      {qrModalOpen && (
        <FloorQrModal defaultCampusId={activeCampusId} onClose={() => setQrModalOpen(false)} />
      )}
    </div>
  );
}
