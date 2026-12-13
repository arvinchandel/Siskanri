import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BellRing,
  CheckCircle2,
  Flame,
  MessageSquarePlus,
  RotateCcw,
  ShieldAlert,
  XCircle
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { extractApiError } from "../../api/client";
import { useIssueDetailQuery, useIssueMutations } from "../../api/hooks";
import { siskanriApi } from "../../api/siskanriApi";
import type { IssueSummaryOut } from "../../api/types";
import { StatusBadge } from "../ui/PixelPrimitives";
import {
  PixelCategoryIcon,
  formatRelativeTime,
  formatTicketId,
  mapStudentStatusLabel
} from "./studentTheme";

type SummaryFilter = "ALL" | "OPEN" | "IN_PROGRESS" | "PENDING_SIGNOFF" | "RESOLVED";

interface MyReportsViewProps {
  issues: IssueSummaryOut[];
  isLoading: boolean;
  onGoReport: () => void;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function actorTimelineHeadline(toStatus: string, actorRole?: string | null, note?: string | null): string {
  if (note && note.toLowerCase().includes("auto-escalated")) {
    return "Auto-Escalated by System";
  }
  switch (toStatus) {
    case "OPEN":
      return "Reported by Student";
    case "IN_REVIEW":
      return "Warden Reviewed";
    case "ASSIGNED":
      return "Technician Assigned";
    case "IN_PROGRESS":
      return "Repair In Progress";
    case "AWAITING_VERIFICATION":
      return "Fix Uploaded";
    case "RESOLVED":
      return actorRole === "STUDENT" ? "Confirmed" : "Closed";
    case "REOPENED":
      return "Reopened by Student";
    default:
      return mapStudentStatusLabel(toStatus);
  }
}

export function MyReportsView({
  issues,
  isLoading,
  onGoReport
}: MyReportsViewProps) {
  const [filter, setFilter] = useState<SummaryFilter>("ALL");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [reopening, setReopening] = useState(false);
  const [reopenReason, setReopenReason] = useState("");
  const [addingNote, setAddingNote] = useState(false);
  const [noteInput, setNoteInput] = useState("");
  const [actionErr, setActionErr] = useState("");
  const [actionMsg, setActionMsg] = useState("");

  const { verifyIssue, nudgeWarden, addStudentNote, cancelReport } = useIssueMutations();

  const counts = useMemo(() => {
    let open = 0;
    let inProgress = 0;
    let pendingSignOff = 0;
    let resolved = 0;

    for (const item of issues) {
      if (item.status === "OPEN" || item.status === "REOPENED") open += 1;
      else if (
        item.status === "IN_REVIEW" ||
        item.status === "ASSIGNED" ||
        item.status === "IN_PROGRESS"
      )
        inProgress += 1;
      else if (item.status === "AWAITING_VERIFICATION") pendingSignOff += 1;
      else if (item.status === "RESOLVED") resolved += 1;
    }
    return { open, inProgress, pendingSignOff, resolved };
  }, [issues]);

  const filtered = useMemo(() => {
    return issues.filter((item) => {
      if (filter === "ALL") return true;
      if (filter === "OPEN") return item.status === "OPEN" || item.status === "REOPENED";
      if (filter === "IN_PROGRESS")
        return (
          item.status === "IN_REVIEW" ||
          item.status === "ASSIGNED" ||
          item.status === "IN_PROGRESS"
        );
      if (filter === "PENDING_SIGNOFF") return item.status === "AWAITING_VERIFICATION";
      return item.status === "RESOLVED";
    });
  }, [issues, filter]);

  // Keep valid selection, prioritizing AWAITING_VERIFICATION on first load
  useEffect(() => {
    if (!filtered.length) {
      setSelectedId(null);
      return;
    }
    if (selectedId && filtered.some((i) => i.id === selectedId)) {
      return;
    }
    const awaiting = filtered.find((i) => i.status === "AWAITING_VERIFICATION");
    setSelectedId(awaiting?.id ?? filtered[0].id);
  }, [filtered, selectedId]);

  const { data: selectedDetail, isLoading: loadingDetail } = useIssueDetailQuery(selectedId);

  async function handleConfirmFixed(issueId: number) {
    setActionErr("");
    setActionMsg("");
    try {
      await verifyIssue.mutateAsync({
        id: issueId,
        isConfirmed: true,
        feedback: "Verified fixed by student."
      });
      setActionMsg(`Ticket ${formatTicketId(issueId)} confirmed fixed & closed!`);
    } catch (e) {
      setActionErr(extractApiError(e));
    }
  }

  async function handleSubmitReopen(issueId: number) {
    setActionErr("");
    setActionMsg("");
    if (reopenReason.trim().length < 4) {
      setActionErr("Please add a brief 1-line reason so the Warden sees what is still broken.");
      return;
    }
    try {
      await verifyIssue.mutateAsync({
        id: issueId,
        isConfirmed: false,
        feedback: reopenReason.trim()
      });
      setReopening(false);
      setReopenReason("");
      setActionMsg(`Ticket ${formatTicketId(issueId)} reopened & escalated to Warden.`);
    } catch (e) {
      setActionErr(extractApiError(e));
    }
  }

  async function handleNudgeWarden(issueId: number) {
    setActionErr("");
    setActionMsg("");
    try {
      await nudgeWarden.mutateAsync(issueId);
      setActionMsg(`Warden nudged for ${formatTicketId(issueId)}!`);
    } catch (e) {
      setActionErr(extractApiError(e));
    }
  }

  async function handleSubmitNote(issueId: number) {
    setActionErr("");
    setActionMsg("");
    if (noteInput.trim().length < 2) {
      setActionErr("Enter at least 2 characters for your note.");
      return;
    }
    try {
      await addStudentNote.mutateAsync({ id: issueId, note: noteInput.trim() });
      setAddingNote(false);
      setNoteInput("");
      setActionMsg("Note added to repair timeline.");
    } catch (e) {
      setActionErr(extractApiError(e));
    }
  }

  async function handleCancelReport(issueId: number) {
    setActionErr("");
    setActionMsg("");
    try {
      await cancelReport.mutateAsync(issueId);
      setActionMsg(`Report ${formatTicketId(issueId)} cancelled & withdrawn.`);
    } catch (e) {
      setActionErr(extractApiError(e));
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border-[1.5px] border-[#141416] bg-[#FFFFFF] font-mono text-[11px] font-bold uppercase tracking-wider shadow-[2px_2px_0px_#141416]">
            REPAIR AUDIT · VERIFIED SIGN-OFF
          </span>
          <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-[#141416] mt-2">
            MY REPORTS
          </h1>
          <p className="text-sm text-[#3F3F46] mt-1">
            Inspect live repair logs, review technician photos, and sign off when the fix actually works.
          </p>
        </div>

        <button
          type="button"
          onClick={onGoReport}
          className="tactile-btn rounded-xl border-2 border-[#141416] bg-[#FACC15] px-4 py-2.5 font-display text-sm font-bold uppercase text-[#141416] shadow-[4px_4px_0px_#141416]"
        >
          + Report New Issue
        </button>
      </div>

      {/* Top Status Summary Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {(
          [
            { id: "OPEN", label: "OPEN", count: counts.open, activeBg: "bg-[#FFFFFF]" },
            { id: "IN_PROGRESS", label: "IN PROGRESS", count: counts.inProgress, activeBg: "bg-[#DBEAFE]" },
            {
              id: "PENDING_SIGNOFF",
              label: "PENDING SIGN-OFF",
              count: counts.pendingSignOff,
              activeBg: "bg-[#FACC15]",
              alwaysYellowWhenPositive: true
            },
            { id: "RESOLVED", label: "RESOLVED", count: counts.resolved, activeBg: "bg-[#DCFCE7]" }
          ] as const
        ).map((kpi) => {
          const active = filter === kpi.id;
          const highlightYellow =
            "alwaysYellowWhenPositive" in kpi && kpi.alwaysYellowWhenPositive && kpi.count > 0;
          return (
            <button
              key={kpi.id}
              type="button"
              onClick={() => setFilter(active ? "ALL" : kpi.id)}
              className={`tactile-btn rounded-xl border-2 border-[#141416] px-4 py-3 text-left transition-all ${
                active
                  ? `${kpi.activeBg} shadow-[4px_4px_0px_#141416] ring-2 ring-[#141416] ring-offset-1`
                  : highlightYellow
                  ? "bg-[#FACC15] shadow-[4px_4px_0px_#141416]"
                  : "bg-[#FAFAF7] shadow-[4px_4px_0px_#141416] hover:bg-white"
              }`}
            >
              <div className="font-mono text-base md:text-lg font-bold text-[#141416] tabular-nums">
                [ {pad2(kpi.count)} ]{" "}
                <span className="text-xs md:text-sm tracking-wide">{kpi.label}</span>
              </div>
            </button>
          );
        })}
      </div>

      {actionErr && (
        <div className="rounded-xl border-2 border-[#141416] bg-[#FEE2E2] px-4 py-2.5 text-xs font-bold text-[#991B1B] shadow-[3px_3px_0px_#141416]">
          {actionErr}
        </div>
      )}
      {actionMsg && (
        <div className="rounded-xl border-2 border-[#141416] bg-[#DCFCE7] px-4 py-2.5 text-xs font-bold text-[#166534] shadow-[3px_3px_0px_#141416] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {actionMsg}
        </div>
      )}

      {/* 2-Column Master-Detail View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column — YOUR REPORTS List */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#141416]">
              YOUR REPORTS ({filtered.length})
            </span>
            {filter !== "ALL" && (
              <button
                type="button"
                onClick={() => setFilter("ALL")}
                className="font-mono text-[11px] font-bold text-[#2563EB] hover:underline"
              >
                Clear Filter
              </button>
            )}
          </div>

          {isLoading ? (
            [1, 2, 3].map((s) => (
              <div
                key={s}
                className="h-28 rounded-xl border-2 border-[#141416] bg-[#FAFAF7] animate-pulse"
              />
            ))
          ) : filtered.length === 0 ? (
            <div className="rounded-xl border-2 border-[#141416] bg-[#FAFAF7] p-6 text-center shadow-[4px_4px_0px_#141416]">
              <p className="font-display text-base font-bold text-[#141416]">
                No reports in this category.
              </p>
            </div>
          ) : (
            filtered.map((item) => {
              const selected = item.id === selectedId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(item.id);
                    setReopening(false);
                    setAddingNote(false);
                    setActionErr("");
                    setActionMsg("");
                  }}
                  className={`tactile-btn w-full text-left rounded-xl border-2 border-[#141416] p-4 space-y-2 transition-all ${
                    selected
                      ? "bg-[#FFFFFF] ring-2 ring-[#141416] ring-offset-2 shadow-[5px_5px_0px_#141416]"
                      : "bg-[#FAFAF7] shadow-[3px_3px_0px_#141416] hover:bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono text-xs font-bold bg-[#F4F3EE] border border-[#141416] px-2 py-0.5 rounded tabular-nums">
                        {formatTicketId(item.id)}
                      </span>
                      <span className="font-mono text-[10px] uppercase px-1.5 py-0.5 rounded border border-[#141416] bg-white">
                        {item.category_name}
                      </span>
                    </div>
                    <StatusBadge status={item.status} />
                  </div>

                  {item.escalated_to_warden && (
                    <div>
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded border border-[#141416] bg-[#EF4444] text-white">
                        <ShieldAlert className="w-3 h-3" /> ESCALATED TO WARDEN (&gt;24H)
                      </span>
                    </div>
                  )}

                  <h3 className="font-semibold text-sm text-[#141416] leading-snug line-clamp-2">
                    {item.title}
                  </h3>

                  <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[#52525B] tabular-nums">
                    <span className="truncate">
                      {item.hostel_name.replace(/\(Boys\)|\(Girls\)/gi, "").trim()} • F
                      {item.floor} • {item.room_or_location}
                    </span>
                    <span className="shrink-0">{formatRelativeTime(item.created_at)}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Right Column — TICKET_VIEW.EXE Retro-OS Detail Window */}
        <div className="lg:col-span-7 lg:sticky lg:top-6">
          <div className="rounded-xl border-2 border-[#141416] bg-[#FAFAF7] shadow-[6px_6px_0px_#141416] overflow-hidden">
            {/* Title Bar */}
            <div className="h-9 border-b-2 border-[#141416] px-3 flex items-center justify-between bg-[#F4F3EE] gap-2">
              <div className="w-3.5 h-3.5 border-[1.5px] border-[#141416] bg-white shrink-0" />
              <div className="flex-1 h-3 retro-pinstripes" />
              <span className="font-mono text-[11px] font-bold tracking-wider text-[#141416] px-1.5 tabular-nums">
                TICKET_VIEW.EXE — {selectedId ? formatTicketId(selectedId) : "NO_SELECTION"}
              </span>
              <div className="flex-1 h-3 retro-pinstripes" />
              <div className="w-3.5 h-3.5 border-[1.5px] border-[#141416] bg-white shrink-0" />
            </div>

            <AnimatePresence mode="wait">
              {loadingDetail || !selectedDetail ? (
                <motion.div
                  key="ticket-empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="p-8 text-center font-mono text-xs text-[#52525B]"
                >
                  {selectedId
                    ? "Loading TICKET_VIEW.EXE telemetry..."
                    : "Select a ticket on the left to inspect its full timeline."}
                </motion.div>
              ) : (
                <motion.div
                  key={selectedDetail.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  className="p-5 space-y-5"
                >
                  {/* Header Metadata */}
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#141416] bg-white font-mono text-[11px] font-bold">
                          <PixelCategoryIcon
                            category={selectedDetail.category_name}
                            className="w-3.5 h-3.5"
                          />
                          {selectedDetail.category_name}
                        </span>
                        {selectedDetail.is_auto_escalated && (
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded border border-[#141416] bg-[#FACC15] text-[#141416]">
                            <Flame className="w-3 h-3" /> AUTO-ESCALATED
                          </span>
                        )}
                        {selectedDetail.escalated_to_warden && (
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded border border-[#141416] bg-[#EF4444] text-white">
                            <ShieldAlert className="w-3 h-3" /> ESCALATED TO WARDEN (&gt;24H)
                          </span>
                        )}
                        {selectedDetail.is_urgent && !selectedDetail.escalated_to_warden && (
                          <span className="font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded border border-[#141416] bg-[#EF4444] text-white">
                            URGENT PRIORITY
                          </span>
                        )}
                      </div>
                      <StatusBadge status={selectedDetail.status} />
                    </div>

                    <h2 className="font-display text-xl font-bold text-[#141416] leading-snug">
                      {selectedDetail.title}
                    </h2>

                    <div className="font-mono text-xs text-[#52525B] tabular-nums">
                      {selectedDetail.reporter_name || "Verified Student"} •{" "}
                      {selectedDetail.hostel_name.replace(/\(Boys\)|\(Girls\)/gi, "").trim()} •{" "}
                      Floor {selectedDetail.floor} • {selectedDetail.room_or_location} •{" "}
                      {new Date(selectedDetail.created_at).toLocaleString()}
                    </div>

                    <p className="rounded-lg border-[1.5px] border-[#141416] bg-white p-3.5 text-sm text-[#141416] leading-relaxed">
                      {selectedDetail.description}
                    </p>

                    {selectedDetail.photo_url && (
                      <div>
                        <div className="font-mono text-[10px] font-bold uppercase text-[#52525B] mb-1">
                          Uploaded Issue Photo
                        </div>
                        <img
                          src={selectedDetail.photo_url}
                          alt="Uploaded issue evidence"
                          className="w-44 h-28 object-cover rounded-lg border-2 border-[#141416] bg-white"
                        />
                      </div>
                    )}
                  </div>

                  {/* Student-Confirmed Closure Banner when AWAITING_VERIFICATION */}
                  {selectedDetail.status === "AWAITING_VERIFICATION" && (
                    <div className="rounded-xl border-2 border-[#141416] bg-gradient-to-br from-[#FEF9C3] via-[#FAFAF7] to-[#DCFCE7] p-4 shadow-[4px_4px_0px_#141416] space-y-3">
                      <div className="font-display text-sm font-bold text-[#141416] flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
                        Technician marked this fixed — please confirm.
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                        <img
                          src={
                            selectedDetail.after_photo_url ||
                            siskanriApi.evidenceFileUrl(selectedDetail.id)
                          }
                          alt="After repair photo"
                          className="w-36 h-24 object-cover rounded-lg border-2 border-[#141416] bg-white shrink-0"
                        />
                        <div className="flex-1 space-y-2.5">
                          <p className="text-xs text-[#3F3F46]">
                            Verify the repair photo above before closing your ticket.
                          </p>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={verifyIssue.isPending}
                              onClick={() => handleConfirmFixed(selectedDetail.id)}
                              className="tactile-btn rounded-lg border-2 border-[#141416] bg-[#4ADE80] px-3.5 py-2 font-display text-xs font-bold uppercase text-[#141416] shadow-[3px_3px_0px_#141416]"
                            >
                              ✓ CONFIRM FIXED
                            </button>
                            <button
                              type="button"
                              disabled={verifyIssue.isPending}
                              onClick={() => setReopening((v) => !v)}
                              className="tactile-btn rounded-lg border-2 border-[#141416] bg-white px-3.5 py-2 font-display text-xs font-bold uppercase text-[#141416] shadow-[3px_3px_0px_#141416]"
                            >
                              ✕ REOPEN — STILL BROKEN
                            </button>
                          </div>
                        </div>
                      </div>

                      {reopening && (
                        <div className="flex flex-col sm:flex-row gap-2 pt-1">
                          <input
                            value={reopenReason}
                            onChange={(e) => setReopenReason(e.target.value)}
                            placeholder="1-line reason why it is still broken..."
                            className="pixel-input text-xs flex-1"
                          />
                          <button
                            type="button"
                            disabled={verifyIssue.isPending}
                            onClick={() => handleSubmitReopen(selectedDetail.id)}
                            className="tactile-btn inline-flex items-center justify-center gap-1 rounded-lg border-2 border-[#141416] bg-[#EF4444] text-white px-3 py-1.5 font-mono text-xs font-bold shrink-0"
                          >
                            <RotateCcw className="w-3.5 h-3.5" /> Alert Warden
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Visual 1-Bit Pixel Repair Timeline */}
                  <div className="rounded-xl border-2 border-[#141416] bg-white p-4 space-y-3">
                    <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#141416]">
                      1-BIT PIXEL REPAIR TIMELINE
                    </div>

                    <div className="relative pl-5 space-y-4 border-l-2 border-dotted border-[#141416] ml-2">
                      {selectedDetail.status_history.map((log, i) => (
                        <motion.div
                          key={log.id}
                          initial={{ opacity: 0, x: -6 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ duration: 0.2, delay: i * 0.04 }}
                          className="relative"
                        >
                          <span
                            className={`absolute -left-[27px] top-1 w-3 h-3 border-[1.5px] border-[#141416] ${
                              log.to_status === "RESOLVED"
                                ? "bg-[#4ADE80]"
                                : log.actor_role === "SYSTEM"
                                ? "bg-[#EF4444]"
                                : "bg-[#FACC15]"
                            }`}
                          />
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="font-semibold text-xs text-[#141416]">
                                {actorTimelineHeadline(log.to_status, log.actor_role, log.note)}
                              </div>
                              {log.note && (
                                <p className="text-xs text-[#52525B] mt-0.5">{log.note}</p>
                              )}
                              <div className="font-mono text-[10px] text-[#71717A] tabular-nums mt-0.5">
                                {new Date(log.created_at).toLocaleString()}
                              </div>
                            </div>

                            {log.actor_role && (
                              <span className="shrink-0 font-mono text-[10px] font-bold uppercase px-1.5 py-0.5 rounded border border-[#141416] bg-[#FAFAF7]">
                                {log.actor_role}
                              </span>
                            )}
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>

                  {/* Inline Add Note input if toggled */}
                  {addingNote && (
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        value={noteInput}
                        onChange={(e) => setNoteInput(e.target.value)}
                        placeholder="Add an update note for technician / warden..."
                        className="pixel-input text-xs flex-1"
                      />
                      <button
                        type="button"
                        disabled={addStudentNote.isPending}
                        onClick={() => handleSubmitNote(selectedDetail.id)}
                        className="tactile-btn rounded-lg border-2 border-[#141416] bg-[#2563EB] text-white px-3.5 py-1.5 font-mono text-xs font-bold shrink-0"
                      >
                        Save Note
                      </button>
                    </div>
                  )}

                  {/* Footer Actions */}
                  <div className="pt-3 border-t-2 border-[#141416] flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      disabled={
                        selectedDetail.status === "RESOLVED" || nudgeWarden.isPending
                      }
                      onClick={() => handleNudgeWarden(selectedDetail.id)}
                      className="tactile-btn inline-flex items-center gap-1.5 rounded-lg border-2 border-[#141416] bg-[#FACC15] px-4 py-2 font-display text-xs font-bold uppercase text-[#141416] shadow-[3px_3px_0px_#141416] disabled:opacity-50"
                    >
                      <BellRing className="w-3.5 h-3.5" /> NUDGE WARDEN{" "}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setAddingNote((v) => !v)}
                        className="tactile-btn inline-flex items-center gap-1.5 rounded-lg border-2 border-[#141416] bg-white px-3 py-2 font-mono text-xs font-bold text-[#141416] shadow-[2px_2px_0px_#141416]"
                      >
                        <MessageSquarePlus className="w-3.5 h-3.5" /> ADD NOTE
                      </button>

                      {(selectedDetail.status === "OPEN" ||
                        selectedDetail.status === "IN_REVIEW") &&
                        selectedDetail.is_own_report && (
                          <button
                            type="button"
                            disabled={cancelReport.isPending}
                            onClick={() => handleCancelReport(selectedDetail.id)}
                            className="tactile-btn inline-flex items-center gap-1.5 rounded-lg border-2 border-[#141416] bg-white px-3 py-2 font-mono text-xs font-bold text-[#EF4444] shadow-[2px_2px_0px_#141416]"
                          >
                            <XCircle className="w-3.5 h-3.5" /> CANCEL REPORT
                          </button>
                        )}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
