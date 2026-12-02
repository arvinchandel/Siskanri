import React from "react";
import {
  LifecycleStepper,
  MomentumButton,
  ScoreBreakdownMeter,
  StatusPill
} from "../physics/InteractivePrimitives.jsx";

export default function IssueDrawer({ issue, onClose }) {
  if (!issue) return null;

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        <div className="row between" style={{ marginBottom: 14 }}>
          <span className="mono muted">ISSUE #{issue.id}</span>
          <MomentumButton variant="ghost" onClick={onClose}>
            ✕ Close
          </MomentumButton>
        </div>

        <div className="row between" style={{ alignItems: "flex-start" }}>
          <h2 style={{ marginBottom: 6 }}>{issue.title}</h2>
          <StatusPill status={issue.status} />
        </div>

        <p className="muted" style={{ marginTop: 4 }}>
          {issue.hostel_name} · {issue.block_name} · Floor {issue.floor} ·{" "}
          <strong>{issue.room_or_location}</strong>
        </p>

        <LifecycleStepper status={issue.status} />

        <div className="liquid-card" style={{ marginTop: 14 }}>
          <h4>Community Impact Score Breakdown</h4>
          <ScoreBreakdownMeter score={issue.score} />
          <p className="muted" style={{ marginTop: 8, marginBottom: 0 }}>
            Affected Students (I): {issue.impact_count} · Category Severity (S):{" "}
            {issue.score?.severity_weight} ({issue.category_name}) · Reopens:{" "}
            {issue.reopen_count}
          </p>
        </div>

        <div className="liquid-card">
          <h4>Description</h4>
          <p style={{ margin: 0 }}>{issue.description}</p>
          <p className="muted" style={{ marginTop: 10, marginBottom: 0 }}>
            Assigned Staff: {issue.assigned_staff_name || "Unassigned"}
            {issue.reporter_name ? ` · Reporter: ${issue.reporter_name}` : ""}
          </p>
        </div>

        <div className="liquid-card">
          <h4>Repair Evidence ({issue.evidence_items?.length || 0})</h4>
          {!issue.evidence_items?.length ? (
            <p className="muted" style={{ margin: 0 }}>
              No repair evidence attached yet.
            </p>
          ) : (
            issue.evidence_items.map((ev) => (
              <div
                key={ev.id}
                style={{
                  padding: "10px 12px",
                  borderRadius: 10,
                  background: "rgba(6, 9, 19, 0.55)",
                  border: "1px solid var(--border-subtle)",
                  marginTop: 8
                }}
              >
                <p style={{ margin: 0 }}>{ev.notes}</p>
                {ev.file_name && (
                  <p className="mono muted" style={{ margin: "6px 0 0", fontSize: "0.78rem" }}>
                    Attachment: {ev.file_name}
                  </p>
                )}
              </div>
            ))
          )}
        </div>

        <div className="liquid-card">
          <h4>Lifecycle Audit Timeline</h4>
          {!issue.status_history?.length ? (
            <p className="muted" style={{ margin: 0 }}>
              No transitions logged.
            </p>
          ) : (
            issue.status_history.map((h) => (
              <div key={h.id} className="timeline-item">
                <div className="mono" style={{ fontSize: "0.78rem", color: "var(--accent-bright)" }}>
                  {h.from_status ? `${h.from_status} → ` : ""}
                  {h.to_status}
                </div>
                <div className="muted" style={{ fontSize: "0.84rem" }}>
                  {h.note}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
