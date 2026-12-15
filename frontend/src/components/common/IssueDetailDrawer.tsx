import { ExternalLink, FileCheck2, History, X } from "lucide-react";
import { useState } from "react";
import { useIssueDetailQuery, useIssueMutations } from "../../api/hooks";
import { extractApiError } from "../../api/client";
import { siskanriApi } from "../../api/siskanriApi";
import type { UserRole } from "../../api/types";
import {
  LifecycleStepper,
  PixelButton,
  ScoreBreakdownChip,
  StatusBadge
} from "../ui/PixelPrimitives";

export function IssueDetailDrawer({
  issueId,
  userRole,
  onClose
}: {
  issueId: number | null;
  userRole?: UserRole;
  onClose: () => void;
}) {
  const { data: issue, isLoading } = useIssueDetailQuery(issueId);
  const { verifyIssue } = useIssueMutations();
  const [feedback, setFeedback] = useState("");
  const [actionErr, setActionErr] = useState("");

  if (issueId === null) return null;

  async function handleVerify(isConfirmed: boolean) {
    if (!issue) return;
    setActionErr("");
    try {
      await verifyIssue.mutateAsync({ id: issue.id, isConfirmed, feedback });
      setFeedback("");
    } catch (e) {
      setActionErr(extractApiError(e));
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-ink/50 flex justify-end">
      <div className="w-full max-w-xl bg-cream-50 border-l-2 border-ink h-full overflow-y-auto p-5 flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3 border-b-2 border-ink pb-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs bg-pastel-yellow border border-ink px-2 py-0.5 rounded font-bold tabular-nums">
                #SK-{issueId}
              </span>
              {issue?.is_auto_escalated && (
                <span className="font-mono text-[10px] bg-pastel-coral/30 border border-ink px-2 py-0.5 rounded font-bold uppercase">
                  HIGH URGENCY (5+)
                </span>
              )}
              {issue?.escalated_to_warden && (
                <span className="font-mono text-[10px] bg-[#EF4444] text-white border border-ink px-2 py-0.5 rounded font-bold uppercase">
                  WARDEN ALERTED (&gt;24H)
                </span>
              )}
            </div>
            <h2 className="font-display text-lg font-bold mt-2">
              {issue?.title || "Loading ticket details..."}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 bg-white border-2 border-ink rounded shadow-pixel-sm"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isLoading && (
          <div className="p-4 border-2 border-ink bg-white rounded-xl font-display text-sm">
            Loading ticket details...
          </div>
        )}

        {issue && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <StatusBadge status={issue.status} />
              <span className="font-mono text-xs text-ink-muted">
                {issue.hostel_name} · {issue.block_name} · Floor {issue.floor} · {issue.room_or_location}
              </span>
            </div>

            <LifecycleStepper status={issue.status} />

            <p className="bg-white border-2 border-ink rounded-xl p-3.5 text-sm shadow-pixel-sm">
              {issue.description}
            </p>

            {(issue.photo_url || issue.after_photo_url) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {issue.photo_url && (
                  <div className="border-2 border-ink rounded-xl bg-white p-2.5 shadow-pixel-sm">
                    <div className="font-mono text-[10px] font-bold uppercase text-ink-soft mb-1.5">
                      Reported Issue Photo
                    </div>
                    <img
                      src={issue.photo_url}
                      alt="Reported issue"
                      className="w-full h-28 object-cover rounded border border-ink"
                    />
                  </div>
                )}
                {issue.after_photo_url && (
                  <div className="border-2 border-ink rounded-xl bg-[#ECFDF5] p-2.5 shadow-pixel-sm">
                    <div className="font-mono text-[10px] font-bold uppercase text-ink mb-1.5">
                      Technician &quot;After&quot; Repair Photo
                    </div>
                    <img
                      src={issue.after_photo_url}
                      alt="After repair proof"
                      className="w-full h-28 object-cover rounded border border-ink bg-white"
                    />
                  </div>
                )}
              </div>
            )}

            <ScoreBreakdownChip score={issue.score} />

            {issue.assigned_staff_name && (
              <div className="bg-pastel-pink/50 border-2 border-ink rounded-xl p-3 text-sm flex items-center justify-between">
                <span className="font-display font-bold text-xs">ASSIGNED STAFF</span>
                <span className="font-mono font-semibold">{issue.assigned_staff_name}</span>
              </div>
            )}

            {/* Repair Evidence */}
            <div className="border-2 border-ink rounded-xl bg-white p-3.5 shadow-pixel-sm">
              <div className="flex items-center gap-2 font-display text-xs font-bold mb-2">
                <FileCheck2 className="w-4 h-4" />
                REPAIR EVIDENCE ({issue.evidence_items.length})
              </div>
              {issue.evidence_items.length === 0 ? (
                <p className="text-xs text-ink-muted">No repair evidence uploaded yet.</p>
              ) : (
                <div className="space-y-2">
                  {issue.evidence_items.map((ev) => (
                    <div key={ev.id} className="bg-cream-100 border border-ink rounded-lg p-2.5 text-xs">
                      <p className="font-medium">{ev.notes}</p>
                      {ev.file_name && (
                        <a
                          href={siskanriApi.evidenceFileUrl(ev.id)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 mt-1 font-mono text-skyhalftone underline"
                        >
                          {ev.file_name} <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Verification block for students */}
            {userRole === "STUDENT" && issue.status === "AWAITING_VERIFICATION" && (
              <div className="border-2 border-ink rounded-xl bg-pastel-yellow p-3.5 shadow-pixel">
                <div className="font-display text-xs font-bold mb-2">
                  STUDENT VERIFICATION GATE
                </div>
                <textarea
                  rows={2}
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Optional feedback (required if reopening)..."
                  className="pixel-input text-xs mb-3"
                />
                {actionErr && (
                  <div className="text-xs text-pastel-coral font-bold mb-2">{actionErr}</div>
                )}
                <div className="flex flex-wrap gap-2">
                  <PixelButton
                    variant="mint"
                    size="sm"
                    disabled={verifyIssue.isPending}
                    onClick={() => handleVerify(true)}
                  >
                    Confirm Fix (RESOLVED)
                  </PixelButton>
                  <PixelButton
                    variant="coral"
                    size="sm"
                    disabled={verifyIssue.isPending}
                    onClick={() => handleVerify(false)}
                  >
                    Reopen Issue
                  </PixelButton>
                </div>
              </div>
            )}

            {/* Status Audit Timeline */}
            <div className="border-2 border-ink rounded-xl bg-white p-3.5 shadow-pixel-sm">
              <div className="flex items-center gap-2 font-display text-xs font-bold mb-2">
                <History className="w-4 h-4" />
                AUDIT TIMELINE
              </div>
              <div className="space-y-2">
                {issue.status_history.map((h) => (
                  <div
                    key={h.id}
                    className="flex flex-wrap items-center justify-between gap-2 text-xs border-l-2 border-ink pl-2.5 py-0.5"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-display font-bold">
                          {h.from_status ? `${h.from_status} → ` : ""}
                          {h.to_status}
                        </span>
                        {h.actor_role && (
                          <span className="font-mono text-[10px] uppercase px-1.5 py-0.5 rounded border border-ink bg-cream-100">
                            {h.actor_role}
                          </span>
                        )}
                      </div>
                      {h.note && <div className="text-ink-muted">{h.note}</div>}
                    </div>
                    <span className="font-mono text-[11px] text-ink-soft">
                      {new Date(h.created_at).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
