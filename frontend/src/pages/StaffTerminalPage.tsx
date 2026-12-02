import { CheckSquare, EyeOff, Filter, Play, Upload } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { extractApiError } from "../api/client";
import { useAssignedTicketsQuery, useIssueMutations } from "../api/hooks";
import type { IssueStatus } from "../api/types";
import {
  LifecycleStepper,
  PixelButton,
  PixelCard,
  ScoreBreakdownChip,
  SlaBadge,
  StatusBadge
} from "../components/ui/PixelPrimitives";

export function StaffTerminalPage({ onInspect }: { onInspect: (issueId: number) => void }) {
  const { t } = useTranslation();
  const { data: tickets = [], isLoading } = useAssignedTicketsQuery();
  const { startRepair, uploadEvidence, completeRepair } = useIssueMutations();

  const [statusFilter, setStatusFilter] = useState<IssueStatus | "ALL">("ALL");
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [files, setFiles] = useState<Record<number, File | null>>({});
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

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

  const visible = tickets.filter((tkt) =>
    statusFilter === "ALL" ? true : tkt.status === statusFilter
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-5">
      <div>
        <span className="font-mono text-xs font-semibold bg-pastel-mint border border-ink px-2.5 py-0.5 rounded">
          MAINTENANCE JOB TERMINAL
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink mt-1.5">
          {t("staff.boardTitle")}
        </h1>
      </div>

      {msg && (
        <div className="bg-pastel-mint border-2 border-ink rounded-xl p-3.5 text-[15px] font-semibold shadow-pixel-sm">
          {msg}
        </div>
      )}
      {err && (
        <div className="bg-pastel-coral text-white border-2 border-ink rounded-xl p-3.5 text-[15px] font-semibold shadow-pixel-sm">
          {err}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <PixelCard tone="cream" className="lg:col-span-3 space-y-3 p-5">
          <h3 className="flex items-center gap-2 font-display text-base font-bold border-b-2 border-ink pb-2.5">
            <Filter className="w-4 h-4" /> Job Filters
          </h3>
          {(["ALL", "ASSIGNED", "IN_PROGRESS", "AWAITING_VERIFICATION", "REOPENED"] as const).map(
            (st) => (
              <label key={st} className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                <input
                  type="radio"
                  name="staffStatus"
                  checked={statusFilter === st}
                  onChange={() => setStatusFilter(st)}
                />
                <span>{st}</span>
              </label>
            )
          )}
        </PixelCard>

        <div className="lg:col-span-9 space-y-4">
          {isLoading ? (
            <PixelCard tone="white">Loading assigned jobs...</PixelCard>
          ) : visible.length === 0 ? (
            <PixelCard tone="white">No assigned repair tickets match this filter.</PixelCard>
          ) : (
            visible.map((tkt) => (
              <PixelCard
                key={tkt.id}
                tone="white"
                interactive
                onClick={() => onInspect(tkt.id)}
                className="space-y-4 p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold bg-cream-200 border border-ink px-2 py-0.5 rounded">
                      JOB #{tkt.id}
                    </span>
                    <StatusBadge status={tkt.status} />
                    <SlaBadge
                      isOverdue={tkt.is_overdue}
                      remainingHours={tkt.sla_remaining_hours}
                      status={tkt.status}
                    />
                    {tkt.is_anonymous_to_staff && (
                      <span className="inline-flex items-center gap-1 font-display text-xs font-bold bg-cream-200 border border-ink px-2 py-0.5 rounded">
                        <EyeOff className="w-3 h-3" /> IDENTITY PROTECTED
                      </span>
                    )}
                    <ScoreBreakdownChip score={tkt.score} compact />
                  </div>
                  <LifecycleStepper status={tkt.status} />
                </div>

                <div>
                  <h3 className="font-display text-lg font-bold text-ink">{tkt.title}</h3>
                  <p className="text-[15px] text-ink-muted">{tkt.description}</p>
                  <div className="text-xs font-mono text-ink-soft mt-1.5">
                    {tkt.hostel_name} · {tkt.block_name} · Floor {tkt.floor} · {tkt.room_or_location}
                    {tkt.reporter_name ? ` · Reporter: ${tkt.reporter_name}` : ""}
                  </div>
                </div>

                <div
                  className="bg-cream-100 border-[1.5px] border-ink rounded-xl p-4 space-y-3"
                  onClick={(e) => e.stopPropagation()}
                >
                  {tkt.status === "ASSIGNED" && (
                    <PixelButton
                      variant="blue"
                      size="sm"
                      onClick={() =>
                        runOp(
                          () => startRepair.mutateAsync(tkt.id),
                          `Started repair on #${tkt.id}`
                        )
                      }
                    >
                      <Play className="w-3.5 h-3.5" /> {t("staff.startWork")}
                    </PixelButton>
                  )}

                  {(tkt.status === "ASSIGNED" || tkt.status === "IN_PROGRESS") && (
                    <div className="space-y-2.5">
                      <label className="block text-sm font-semibold text-ink">
                        {t("staff.evidenceNotes")}
                      </label>
                      <textarea
                        rows={2}
                        value={notes[tkt.id] || ""}
                        onChange={(e) =>
                          setNotes((prev) => ({ ...prev, [tkt.id]: e.target.value }))
                        }
                        placeholder="Replaced valve, tested voltage / pressure..."
                        className="pixel-input"
                      />
                      <div className="flex flex-wrap items-center gap-2.5">
                        <input
                          type="file"
                          onChange={(e) =>
                            setFiles((prev) => ({
                              ...prev,
                              [tkt.id]: e.target.files?.[0] || null
                            }))
                          }
                          className="text-xs font-mono"
                        />
                        <PixelButton
                          variant="yellow"
                          size="sm"
                          onClick={() =>
                            runOp(
                              () =>
                                uploadEvidence.mutateAsync({
                                  id: tkt.id,
                                  notes: notes[tkt.id] || "",
                                  file: files[tkt.id] || null
                                }),
                              `Uploaded evidence for #${tkt.id}`
                            )
                          }
                        >
                          <Upload className="w-3.5 h-3.5" /> {t("staff.uploadEvidence")}
                        </PixelButton>
                        {tkt.status === "IN_PROGRESS" && (
                          <PixelButton
                            variant="mint"
                            size="sm"
                            onClick={() =>
                              runOp(
                                () => completeRepair.mutateAsync(tkt.id),
                                `Sent #${tkt.id} to student verification`
                              )
                            }
                          >
                            <CheckSquare className="w-3.5 h-3.5" /> {t("staff.markComplete")}
                          </PixelButton>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </PixelCard>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
