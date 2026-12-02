import React, { useEffect, useState } from "react";
import { api } from "../api.js";
import {
  LifecycleStepper,
  LiquidCard,
  MomentumButton,
  ScoreBreakdownMeter,
  StatusPill
} from "../physics/InteractivePrimitives.jsx";

export default function StudentPortal({
  user,
  hostels,
  activePage = "nearby",
  onNavigate,
  onInspect
}) {
  const [categories, setCategories] = useState([]);
  const [nearby, setNearby] = useState([]);
  const [myIssues, setMyIssues] = useState([]);
  const [search, setSearch] = useState("");
  const [blockFilter, setBlockFilter] = useState("ALL");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const [hostelId, setHostelId] = useState(user.hostel_id || hostels[0]?.id || 1);
  const [blockId, setBlockId] = useState(user.block_id || hostels[0]?.blocks?.[0]?.id || 1);
  const [floor, setFloor] = useState(2);
  const [roomOrLocation, setRoomOrLocation] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [duplicates, setDuplicates] = useState([]);
  const [reopenFeedback, setReopenFeedback] = useState({});

  const selectedHostel = hostels.find((h) => Number(h.id) === Number(hostelId));
  const blocks = selectedHostel?.blocks || [];

  async function refresh() {
    const [cats, nb, my] = await Promise.all([
      api.categories(),
      api.nearbyIssues(false),
      api.myIssues()
    ]);
    setCategories(cats);
    if (!categoryId && cats[0]) setCategoryId(cats[0].id);
    setNearby(nb);
    setMyIssues(my);
  }

  useEffect(() => {
    refresh().catch((e) => setErr(e.message));
  }, []);

  async function handleCheckDuplicates() {
    setErr("");
    setMsg("");
    try {
      const res = await api.checkDuplicates({
        hostel_id: Number(hostelId),
        block_id: Number(blockId),
        floor: Number(floor),
        category_id: Number(categoryId),
        title,
        description
      });
      setDuplicates(res.suggestions || []);
      if ((res.suggestions || []).length === 0) {
        setMsg("No matching open duplicates found in this block/floor/category.");
      }
    } catch (e) {
      setErr(e.message);
    }
  }

  async function handleReport(e) {
    e.preventDefault();
    setErr("");
    setMsg("");
    try {
      const res = await api.createIssue({
        hostel_id: Number(hostelId),
        block_id: Number(blockId),
        floor: Number(floor),
        room_or_location: roomOrLocation,
        category_id: Number(categoryId),
        title,
        description
      });
      setTitle("");
      setDescription("");
      setRoomOrLocation("");
      setDuplicates(res.duplicate_suggestions || []);
      setMsg(`Issue #${res.issue.id} reported successfully.`);
      await refresh();
      onNavigate("/nearby");
    } catch (e) {
      setErr(e.message);
    }
  }

  async function handleConfirmImpact(e, issueId) {
    e.stopPropagation();
    setErr("");
    setMsg("");
    try {
      const res = await api.confirmImpact(issueId);
      setMsg(
        res.already_confirmed
          ? `Already confirmed impact on Issue #${issueId}.`
          : `Confirmed shared impact on Issue #${issueId} (Affected students: ${res.impact_count}).`
      );
      setDuplicates([]);
      await refresh();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function handleVerify(e, issueId, isConfirmed) {
    e.stopPropagation();
    setErr("");
    setMsg("");
    try {
      const fb = reopenFeedback[issueId] || "";
      await api.verifyIssue(issueId, isConfirmed, fb);
      setMsg(
        isConfirmed
          ? `Issue #${issueId} verified & marked RESOLVED.`
          : `Issue #${issueId} reopened for warden review.`
      );
      await refresh();
    } catch (e) {
      setErr(e.message);
    }
  }

  const awaitingCount = myIssues.filter((i) => i.status === "AWAITING_VERIFICATION").length;
  const uniqueBlocks = [...new Set(nearby.map((i) => i.block_name))];
  const filteredNearby = nearby.filter((iss) => {
    const matchesBlock = blockFilter === "ALL" || iss.block_name === blockFilter;
    const q = search.trim().toLowerCase();
    const matchesText =
      !q ||
      iss.title.toLowerCase().includes(q) ||
      iss.description.toLowerCase().includes(q) ||
      iss.category_name.toLowerCase().includes(q);
    return matchesBlock && matchesText;
  });

  return (
    <div>
      {msg && <div className="toast-banner success">{msg}</div>}
      {err && <div className="toast-banner error">{err}</div>}

      {activePage === "report" && (
        <div>
          <div className="page-header">
            <div>
              <div className="hero-eyebrow">NEW COMPLAINT</div>
              <h2>Report a Hostel Issue</h2>
            </div>
            <MomentumButton variant="ghost" onClick={() => onNavigate("/nearby")}>
              ← Back to Nearby Issues
            </MomentumButton>
          </div>

          <LiquidCard>
            <form onSubmit={handleReport}>
              <div className="grid-2">
                <div>
                  <label>Hostel</label>
                  <select
                    value={hostelId}
                    onChange={(e) => {
                      const hid = Number(e.target.value);
                      setHostelId(hid);
                      const h = hostels.find((x) => x.id === hid);
                      if (h?.blocks?.[0]) setBlockId(h.blocks[0].id);
                    }}
                  >
                    {hostels.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label>Block</label>
                  <select
                    value={blockId}
                    onChange={(e) => setBlockId(Number(e.target.value))}
                  >
                    {blocks.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label>Floor</label>
                  <input
                    type="number"
                    min="0"
                    max="20"
                    value={floor}
                    onChange={(e) => setFloor(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label>Room / Exact Location</label>
                  <input
                    value={roomOrLocation}
                    onChange={(e) => setRoomOrLocation(e.target.value)}
                    placeholder="e.g. Washroom Wing 2 or B-204"
                    required
                  />
                </div>
              </div>

              <label>Category</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(Number(e.target.value))}
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} (Severity S={c.severity_weight})
                  </option>
                ))}
              </select>

              <label>Issue Title</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Short summary (e.g. Water leak near Block B washroom)"
                required
              />

              <label>Description</label>
              <textarea
                rows="3"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what happened, severity, and exact spot..."
                required
              />

              <div className="row" style={{ marginTop: 16 }}>
                <MomentumButton variant="secondary" onClick={handleCheckDuplicates}>
                  Scan Similar Open Issues
                </MomentumButton>
                <MomentumButton type="submit" variant="primary">
                  Submit Issue Report
                </MomentumButton>
              </div>
            </form>

            {duplicates.length > 0 && (
              <div className="dup-panel">
                <strong>Smart Duplicate Detection — Join an existing issue instead?</strong>
                {duplicates.map((d) => (
                  <LiquidCard key={d.issue_id} style={{ marginTop: 10, marginBottom: 0 }}>
                    <div className="row between">
                      <strong>
                        #{d.issue_id} · {d.title}
                      </strong>
                      <span className="score-pill">
                        {(d.similarity_score * 100).toFixed(0)}% match · I={d.impact_count}
                      </span>
                    </div>
                    <p className="muted">{d.description}</p>
                    <MomentumButton
                      variant="primary"
                      onClick={(e) => handleConfirmImpact(e, d.issue_id)}
                    >
                      Affects Me Too (Join Existing)
                    </MomentumButton>
                  </LiquidCard>
                ))}
              </div>
            )}
          </LiquidCard>
        </div>
      )}

      {activePage === "nearby" && (
        <div>
          <div className="page-header">
            <div>
              <div className="hero-eyebrow">STUDENT FEED</div>
              <h2>Nearby Open Issues</h2>
            </div>
            <MomentumButton variant="primary" onClick={() => onNavigate("/report")}>
              + Report New Issue
            </MomentumButton>
          </div>

          <div className="kpi-grid">
            <LiquidCard className="kpi-tile">
              <div className="kpi-label">Nearby Open</div>
              <div className="kpi-value">{nearby.length}</div>
            </LiquidCard>
            <LiquidCard className="kpi-tile">
              <div className="kpi-label">My Active Reports</div>
              <div className="kpi-value">{myIssues.length}</div>
            </LiquidCard>
            <LiquidCard className="kpi-tile" onClick={() => onNavigate("/my-issues")}>
              <div className="kpi-label">Awaiting Your Check</div>
              <div className="kpi-value">{awaitingCount}</div>
            </LiquidCard>
          </div>

          <div className="filter-bar">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search issues by title, category, description..."
            />
            <select value={blockFilter} onChange={(e) => setBlockFilter(e.target.value)}>
              <option value="ALL">All Blocks</option>
              {uniqueBlocks.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          {filteredNearby.length === 0 ? (
            <LiquidCard>
              <p className="muted">No matching open issues found.</p>
            </LiquidCard>
          ) : (
            filteredNearby.map((iss) => (
              <LiquidCard key={iss.id} onClick={() => onInspect(iss.id)}>
                <div className="row between">
                  <div>
                    <span className="mono muted" style={{ fontSize: "0.75rem" }}>
                      #{iss.id} · {iss.category_name}
                    </span>
                    <h3 style={{ marginTop: 2 }}>{iss.title}</h3>
                  </div>
                  <StatusPill status={iss.status} />
                </div>

                <p className="muted" style={{ marginTop: 0 }}>
                  {iss.block_name} · Floor {iss.floor} · {iss.room_or_location}
                </p>
                <p>{iss.description}</p>

                <LifecycleStepper status={iss.status} />
                <ScoreBreakdownMeter score={iss.score} />

                <div className="row between" style={{ marginTop: 14 }}>
                  <MomentumButton
                    variant={iss.has_user_impact ? "secondary" : "primary"}
                    onClick={(e) => handleConfirmImpact(e, iss.id)}
                  >
                    {iss.has_user_impact
                      ? `✓ Confirmed (${iss.impact_count} affected)`
                      : `Affects Me Too (${iss.impact_count})`}
                  </MomentumButton>
                  <span className="muted" style={{ fontSize: "0.8rem" }}>
                    Inspect details →
                  </span>
                </div>
              </LiquidCard>
            ))
          )}
        </div>
      )}

      {activePage === "my-issues" && (
        <div>
          <div className="page-header">
            <div>
              <div className="hero-eyebrow">VERIFICATION & TRACKING</div>
              <h2>My Reported & Confirmed Issues ({myIssues.length})</h2>
            </div>
            <MomentumButton variant="primary" onClick={() => onNavigate("/report")}>
              + Report New Issue
            </MomentumButton>
          </div>

          {myIssues.length === 0 ? (
            <LiquidCard>
              <p className="muted">You haven't reported or joined any issues yet.</p>
            </LiquidCard>
          ) : (
            myIssues.map((iss) => (
              <LiquidCard key={iss.id} onClick={() => onInspect(iss.id)}>
                <div className="row between">
                  <div>
                    <span className="mono muted" style={{ fontSize: "0.75rem" }}>
                      #{iss.id} · {iss.category_name}
                    </span>
                    <h3>{iss.title}</h3>
                  </div>
                  <StatusPill status={iss.status} />
                </div>

                <p className="muted">
                  {iss.block_name} Floor {iss.floor} · Assigned:{" "}
                  {iss.assigned_staff_name || "Pending Warden Triage"}
                </p>
                <LifecycleStepper status={iss.status} />

                {iss.status === "AWAITING_VERIFICATION" && (
                  <div
                    style={{
                      marginTop: 14,
                      padding: 14,
                      borderRadius: 12,
                      border: "1px solid rgba(192, 132, 252, 0.35)",
                      background: "rgba(192, 132, 252, 0.06)"
                    }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <strong>Repair Ready for Your Verification</strong>
                    <label>Feedback (required if flagging incomplete)</label>
                    <input
                      value={reopenFeedback[iss.id] || ""}
                      onChange={(e) =>
                        setReopenFeedback((prev) => ({
                          ...prev,
                          [iss.id]: e.target.value
                        }))
                      }
                      placeholder="Confirm resolution or explain what is still broken..."
                    />
                    <div className="row" style={{ marginTop: 10 }}>
                      <MomentumButton
                        variant="primary"
                        onClick={(e) => handleVerify(e, iss.id, true)}
                      >
                        ✓ Confirm Fix (Close Ticket)
                      </MomentumButton>
                      <MomentumButton
                        variant="danger"
                        onClick={(e) => handleVerify(e, iss.id, false)}
                      >
                        ✕ Flag Incomplete (Reopen)
                      </MomentumButton>
                    </div>
                  </div>
                )}
              </LiquidCard>
            ))
          )}
        </div>
      )}
    </div>
  );
}
