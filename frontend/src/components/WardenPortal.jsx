import React, { useEffect, useState } from "react";
import { api } from "../api.js";
import {
  LifecycleStepper,
  LiquidCard,
  MomentumButton,
  ScoreBreakdownMeter,
  StatusPill
} from "../physics/InteractivePrimitives.jsx";

export default function WardenPortal({ activePage = "triage", onInspect }) {
  const [queue, setQueue] = useState([]);
  const [duplicates, setDuplicates] = useState([]);
  const [staff, setStaff] = useState([]);
  const [categories, setCategories] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [scoringCfg, setScoringCfg] = useState({
    age_multiplier_per_hour: 0.25,
    duplicate_similarity_threshold: 0.35
  });
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedStaff, setSelectedStaff] = useState({});
  const [weights, setWeights] = useState({});
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  async function refresh() {
    const [q, dups, stf, cats, an, cfg] = await Promise.all([
      api.triageQueue(),
      api.duplicateSuggestions(),
      api.staffList(),
      api.categories(),
      api.analytics(),
      api.scoringConfig()
    ]);
    setQueue(q.items || []);
    setDuplicates(dups || []);
    setStaff(stf || []);
    setCategories(cats || []);
    setAnalytics(an);
    if (cfg) setScoringCfg(cfg);

    const w = {};
    (cats || []).forEach((c) => {
      w[c.id] = c.severity_weight;
    });
    setWeights(w);
  }

  useEffect(() => {
    refresh().catch((e) => setErr(e.message));
  }, []);

  async function runAction(e, fn, successMsg) {
    if (e) e.stopPropagation();
    setErr("");
    setMsg("");
    try {
      await fn();
      setMsg(successMsg);
      await refresh();
    } catch (error) {
      setErr(error.message);
    }
  }

  const filteredQueue = queue.filter(
    (iss) => statusFilter === "ALL" || iss.status === statusFilter
  );

  return (
    <div>
      {msg && <div className="toast-banner success">{msg}</div>}
      {err && <div className="toast-banner error">{err}</div>}

      {activePage === "triage" && (
        <div>
          <div className="page-header">
            <div>
              <div className="hero-eyebrow">WARDEN COMMAND CENTER</div>
              <h2>Priority Queue — Sorted by (I × S) + A</h2>
            </div>
            <select
              style={{ width: "auto", minWidth: 200 }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">All Active Statuses ({queue.length})</option>
              <option value="OPEN">OPEN</option>
              <option value="IN_REVIEW">IN_REVIEW</option>
              <option value="REOPENED">REOPENED</option>
              <option value="ASSIGNED">ASSIGNED</option>
              <option value="IN_PROGRESS">IN_PROGRESS</option>
              <option value="AWAITING_VERIFICATION">AWAITING_VERIFICATION</option>
            </select>
          </div>

          {filteredQueue.length === 0 ? (
            <LiquidCard>
              <p className="muted">No issues matching this filter.</p>
            </LiquidCard>
          ) : (
            filteredQueue.map((iss) => (
              <LiquidCard key={iss.id} onClick={() => onInspect(iss.id)}>
                <div className="row between">
                  <div>
                    <span className="mono muted" style={{ fontSize: "0.75rem" }}>
                      #{iss.id} · {iss.category_name} · Reporter: {iss.reporter_name}
                    </span>
                    <h3>{iss.title}</h3>
                  </div>
                  <StatusPill status={iss.status} />
                </div>

                <p className="muted" style={{ marginTop: 0 }}>
                  {iss.hostel_name} · {iss.block_name} · Floor {iss.floor} ({iss.room_or_location})
                </p>

                <LifecycleStepper status={iss.status} />
                <ScoreBreakdownMeter score={iss.score} />

                <div className="row" style={{ marginTop: 14 }} onClick={(e) => e.stopPropagation()}>
                  {iss.status === "OPEN" && (
                    <MomentumButton
                      variant="secondary"
                      onClick={(e) =>
                        runAction(e, () => api.reviewIssue(iss.id), `Issue #${iss.id} moved to IN_REVIEW.`)
                      }
                    >
                      Move to IN_REVIEW
                    </MomentumButton>
                  )}

                  {(iss.status === "IN_REVIEW" || iss.status === "REOPENED") && (
                    <>
                      <select
                        style={{ width: "auto", minWidth: 230 }}
                        value={selectedStaff[iss.id] || staff[0]?.id || ""}
                        onChange={(e) =>
                          setSelectedStaff((prev) => ({ ...prev, [iss.id]: e.target.value }))
                        }
                      >
                        {staff.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.full_name}
                          </option>
                        ))}
                      </select>
                      <MomentumButton
                        variant="primary"
                        onClick={(e) =>
                          runAction(
                            e,
                            () => api.assignStaff(iss.id, selectedStaff[iss.id] || staff[0]?.id),
                            `Assigned Issue #${iss.id} to maintenance staff.`
                          )
                        }
                      >
                        Assign Staff
                      </MomentumButton>
                    </>
                  )}
                </div>
              </LiquidCard>
            ))
          )}
        </div>
      )}

      {activePage === "duplicates" && (
        <div>
          <div className="page-header">
            <div>
              <div className="hero-eyebrow">SMART GROUPING REVIEW</div>
              <h2>Pending Duplicate Suggestions ({duplicates.length})</h2>
            </div>
          </div>

          {duplicates.length === 0 ? (
            <LiquidCard>
              <p className="muted">All duplicate suggestions have been reviewed.</p>
            </LiquidCard>
          ) : (
            duplicates.map((d) => (
              <LiquidCard key={d.id}>
                <div className="row between" style={{ marginBottom: 12 }}>
                  <strong>
                    Duplicate Pair: Issue #{d.source_issue_id} ↔ Issue #{d.suggested_issue_id}
                  </strong>
                  <span className="score-pill">
                    {(d.similarity_score * 100).toFixed(0)}% Similarity
                  </span>
                </div>

                <div className="grid-2" style={{ marginBottom: 14 }}>
                  <div
                    style={{
                      padding: 12,
                      borderRadius: 10,
                      background: "rgba(6, 9, 19, 0.55)",
                      border: "1px solid var(--border-subtle)"
                    }}
                  >
                    <span className="mono muted" style={{ fontSize: "0.74rem" }}>
                      NEW REPORT #{d.source_issue_id}
                    </span>
                    <h4 style={{ marginTop: 4 }}>{d.source_title}</h4>
                    <p className="muted" style={{ margin: 0 }}>{d.source_description}</p>
                  </div>

                  <div
                    style={{
                      padding: 12,
                      borderRadius: 10,
                      background: "rgba(6, 9, 19, 0.55)",
                      border: "1px solid rgba(45, 212, 191, 0.3)"
                    }}
                  >
                    <span className="mono" style={{ fontSize: "0.74rem", color: "var(--accent-bright)" }}>
                      EXISTING CANONICAL #{d.suggested_issue_id}
                    </span>
                    <h4 style={{ marginTop: 4 }}>{d.suggested_title}</h4>
                    <p className="muted" style={{ margin: 0 }}>{d.suggested_description}</p>
                  </div>
                </div>

                <div className="row">
                  <MomentumButton
                    variant="primary"
                    onClick={(e) =>
                      runAction(
                        e,
                        () => api.mergeDuplicate(d.id, d.suggested_issue_id),
                        `Merged #${d.source_issue_id} into #${d.suggested_issue_id} and consolidated impacts.`
                      )
                    }
                  >
                    Merge into #{d.suggested_issue_id}
                  </MomentumButton>
                  <MomentumButton
                    variant="secondary"
                    onClick={(e) =>
                      runAction(
                        e,
                        () => api.dismissDuplicate(d.id),
                        `Dismissed duplicate suggestion #${d.id}.`
                      )
                    }
                  >
                    Keep Separate (Dismiss)
                  </MomentumButton>
                </div>
              </LiquidCard>
            ))
          )}
        </div>
      )}

      {activePage === "analytics" && (
        <div>
          <div className="page-header">
            <div>
              <div className="hero-eyebrow">ANALYTICS & WEIGHTS</div>
              <h2>Hostel KPIs & Scoring Configuration</h2>
            </div>
          </div>

          {analytics && (
            <div className="kpi-grid">
              <LiquidCard className="kpi-tile">
                <div className="kpi-label">Open Queue</div>
                <div className="kpi-value">{analytics.open_queue_count}</div>
              </LiquidCard>
              <LiquidCard className="kpi-tile">
                <div className="kpi-label">Awaiting Check</div>
                <div className="kpi-value">{analytics.awaiting_verification_count}</div>
              </LiquidCard>
              <LiquidCard className="kpi-tile">
                <div className="kpi-label">Resolved</div>
                <div className="kpi-value">{analytics.resolved_count}</div>
              </LiquidCard>
              <LiquidCard className="kpi-tile">
                <div className="kpi-label">Avg MTTR (hrs)</div>
                <div className="kpi-value">
                  {analytics.mean_time_to_resolution_hours ?? "—"}
                </div>
              </LiquidCard>
              <LiquidCard className="kpi-tile">
                <div className="kpi-label">Dup Accept Rate</div>
                <div className="kpi-value">
                  {(analytics.duplicate_acceptance_rate * 100).toFixed(0)}%
                </div>
              </LiquidCard>
              <LiquidCard className="kpi-tile">
                <div className="kpi-label">Verify Pass Rate</div>
                <div className="kpi-value">
                  {(analytics.verification_pass_rate * 100).toFixed(0)}%
                </div>
              </LiquidCard>
            </div>
          )}

          <div className="grid-2">
            <LiquidCard>
              <h3>Category Severity Weights (S)</h3>
              <p className="muted">
                Updating severity weights recalculates active queue scores immediately.
              </p>
              {categories.map((c) => (
                <div
                  key={c.id}
                  className="row between"
                  style={{
                    padding: "8px 0",
                    borderTop: "1px solid var(--border-subtle)"
                  }}
                >
                  <strong>{c.name}</strong>
                  <div className="row">
                    <input
                      type="number"
                      step="0.5"
                      min="0.5"
                      style={{ width: 90 }}
                      value={weights[c.id] ?? c.severity_weight}
                      onChange={(e) =>
                        setWeights((prev) => ({ ...prev, [c.id]: e.target.value }))
                      }
                    />
                    <MomentumButton
                      variant="secondary"
                      onClick={(e) =>
                        runAction(
                          e,
                          () => api.updateCategoryWeight(c.id, weights[c.id]),
                          `Updated ${c.name} severity S=${weights[c.id]}.`
                        )
                      }
                    >
                      Save
                    </MomentumButton>
                  </div>
                </div>
              ))}
            </LiquidCard>

            <LiquidCard>
              <h3>Age Escalation & Similarity Config</h3>
              <label>Age Escalation Multiplier (A per hour open)</label>
              <input
                type="number"
                step="0.05"
                min="0"
                max="50"
                value={scoringCfg.age_multiplier_per_hour}
                onChange={(e) =>
                  setScoringCfg((prev) => ({
                    ...prev,
                    age_multiplier_per_hour: Number(e.target.value)
                  }))
                }
              />

              <label>Duplicate Similarity Threshold (0.05 – 0.95)</label>
              <input
                type="number"
                step="0.05"
                min="0.05"
                max="0.95"
                value={scoringCfg.duplicate_similarity_threshold}
                onChange={(e) =>
                  setScoringCfg((prev) => ({
                    ...prev,
                    duplicate_similarity_threshold: Number(e.target.value)
                  }))
                }
              />

              <div className="row" style={{ marginTop: 16 }}>
                <MomentumButton
                  variant="primary"
                  onClick={(e) =>
                    runAction(
                      e,
                      () => api.updateScoringConfig(scoringCfg),
                      "Updated global scoring & duplicate similarity configuration."
                    )
                  }
                >
                  Save Scoring Config
                </MomentumButton>
              </div>
            </LiquidCard>
          </div>
        </div>
      )}
    </div>
  );
}
