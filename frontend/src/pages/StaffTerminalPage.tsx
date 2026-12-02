import { CheckSquare, Filter, Play, Upload } from "lucide-react";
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 space-y-5">
      <div>
        <span className="font-mono text-xs bg-pastel-mint border border-ink px-2 py-0.5 rounded font-bold">
          MAINTENANCE JOB TERMINAL
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1">
          {t("staff.boardTitle")}
        </h1>
      </div>

      {msg && (
        <div className="bg-pastel-mint border-2 border-ink rounded-xl p-3 text-sm font-bold shadow-pixel-sm">
          {msg}
        </div>
      )}
      {err && (
        <div className="bg-pastel-coral text-white border-2 border-ink rounded-xl p-3 text-sm font-bold shadow-pixel-sm">
          {err}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Job Filters */}
        <PixelCard tone="cream" className="lg:col-span-3 space-y-3">
          <div className="flex items-center gap-2 font-display text-sm font-bold border-b-2 border-ink pb-2">
            <Filter className="w-4 h-4" /> JOB FILTERS
          </div>
          {(["ALL", "ASSIGNED", "IN_PROGRESS", "AWAITING_VERIFICATION", "REOPENED"] as const).map(
            (st) => (
              <label key={st} className="flex items-center gap-2 text-xs font-display font-bold cursor-pointer">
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

        {/* Job Cards */}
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
                className="space-y-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold bg-cream-200 border border-ink px-2 py-0.5 rounded">
                      JOB #{tkt.id}
                    </span>
                    <StatusBadge status={tkt.status} />
                    <ScoreBreakdownChip score={tkt.score} compact />
                  </div>
                  <LifecycleStepper status={tkt.status} />
                </div>

                <div>
                  <h3 className="font-display text-lg font-bold">{tkt.title}</h3>
                  <p className="text-sm text-ink-muted">{tkt.description}</p>
                  <div className="text-xs font-mono text-ink-soft mt-1">
                    {tkt.hostel_name} · {tkt.block_name} · Floor {tkt.floor} · {tkt.room_or_location}
                  </div>
                </div>

                <div
                  className="bg-cream-100 border-2 border-ink rounded-xl p-3 space-y-2.5"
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
                    <div className="space-y-2">
                      <label className="block font-display text-xs font-bold">
                        {t("staff.evidenceNotes")}
                      </label>
                      <textarea
                        rows={2}
                        value={notes[tkt.id] || ""}
                        onChange={(e) =>
                          setNotes((prev) => ({ ...prev, [tkt.id]: e.target.value }))
                        }
                        placeholder="Replaced valve, tested voltage / pressure..."
                        className="pixel-input text-xs"
                      />
                      <div className="flex flex-wrap items-center gap-2">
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
