import React, { useEffect, useState } from "react";
import { api } from "../api.js";
import {
  LifecycleStepper,
  LiquidCard,
  MomentumButton,
  ScoreBreakdownMeter,
  StatusPill
} from "../physics/InteractivePrimitives.jsx";

export default function StaffPortal({ onInspect }) {
  const [tickets, setTickets] = useState([]);
  const [notes, setNotes] = useState({});
  const [files, setFiles] = useState({});
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  async function refresh() {
    const data = await api.assignedTickets();
    setTickets(data || []);
  }

  useEffect(() => {
    refresh().catch((e) => setErr(e.message));
  }, []);

  async function handleStart(e, id) {
    e.stopPropagation();
    setErr("");
    setMsg("");
    try {
      await api.startRepair(id);
      setMsg(`Started work on Issue #${id}.`);
      await refresh();
    } catch (error) {
      setErr(error.message);
    }
  }

  async function handleUploadEvidence(e, id) {
    e.stopPropagation();
    setErr("");
    setMsg("");
    try {
      await api.uploadEvidence(id, notes[id] || "", files[id] || null);
      setNotes((prev) => ({ ...prev, [id]: "" }));
      setFiles((prev) => ({ ...prev, [id]: null }));
      setMsg(`Repair evidence attached to Issue #${id}.`);
      await refresh();
    } catch (error) {
      setErr(error.message);
    }
  }

  async function handleComplete(e, id) {
    e.stopPropagation();
    setErr("");
    setMsg("");
    try {
      await api.completeRepair(id);
      setMsg(`Issue #${id} sent for student verification.`);
      await refresh();
    } catch (error) {
      setErr(error.message);
    }
  }

  return (
    <div>
      <div className="hero-banner">
        <div>
          <div className="hero-eyebrow">MAINTENANCE STAFF TERMINAL</div>
          <h2 style={{ marginBottom: 4 }}>Assigned Tickets & Repair Evidence ({tickets.length})</h2>
          <p className="muted" style={{ margin: 0 }}>
            Attach repair notes or photo evidence before marking a ticket ready for student verification.
          </p>
        </div>
      </div>

      {msg && <div className="toast-banner success">{msg}</div>}
      {err && <div className="toast-banner error">{err}</div>}

      {tickets.length === 0 ? (
        <LiquidCard>
          <p className="muted">No tickets currently assigned to you.</p>
        </LiquidCard>
      ) : (
        tickets.map((t) => (
          <LiquidCard key={t.id} onClick={() => onInspect(t.id)}>
            <div className="row between">
              <div>
                <span className="mono muted" style={{ fontSize: "0.75rem" }}>
                  #{t.id} · {t.category_name}
                </span>
                <h3>{t.title}</h3>
              </div>
              <StatusPill status={t.status} />
            </div>

            <p className="muted" style={{ marginTop: 0 }}>
              Location: {t.hostel_name} · {t.block_name} · Floor {t.floor} ·{" "}
              <strong>{t.room_or_location}</strong>
            </p>
            <p>{t.description}</p>

            <LifecycleStepper status={t.status} />
            <ScoreBreakdownMeter score={t.score} />

            <div style={{ marginTop: 14 }} onClick={(e) => e.stopPropagation()}>
              {t.status === "ASSIGNED" && (
                <MomentumButton variant="primary" onClick={(e) => handleStart(e, t.id)}>
                  Start On-Site Repair
                </MomentumButton>
              )}

              {t.status === "IN_PROGRESS" && (
                <div
                  style={{
                    padding: 14,
                    borderRadius: 12,
                    border: "1px solid var(--border-subtle)",
                    background: "rgba(6, 9, 19, 0.55)"
                  }}
                >
                  <label style={{ marginTop: 0 }}>Repair Notes (required for evidence gate)</label>
                  <textarea
                    rows="2"
                    value={notes[t.id] || ""}
                    onChange={(e) =>
                      setNotes((prev) => ({ ...prev, [t.id]: e.target.value }))
                    }
                    placeholder="Describe parts replaced or repair verification..."
                  />
                  <label>Photo / Document Evidence (optional)</label>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={(e) =>
                      setFiles((prev) => ({ ...prev, [t.id]: e.target.files?.[0] || null }))
                    }
                  />
                  <div className="row" style={{ marginTop: 12 }}>
                    <MomentumButton
                      variant="secondary"
                      onClick={(e) => handleUploadEvidence(e, t.id)}
                    >
                      Upload Evidence
                    </MomentumButton>
                    <MomentumButton
                      variant="primary"
                      onClick={(e) => handleComplete(e, t.id)}
                    >
                      Mark Ready for Student Verification
                    </MomentumButton>
                  </div>
                </div>
              )}
            </div>
          </LiquidCard>
        ))
      )}
    </div>
  );
}
