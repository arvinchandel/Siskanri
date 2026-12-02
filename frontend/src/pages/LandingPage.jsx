import React, { useState } from "react";
import {
  LifecycleStepper,
  LiquidCard,
  MomentumButton,
  ScoreBreakdownMeter
} from "../physics/InteractivePrimitives.jsx";

export default function LandingPage({ onNavigate, onPreviewRole }) {
  const [simImpact, setSimImpact] = useState(4);
  const [simSeverity, setSimSeverity] = useState(5.0);
  const [simHours, setSimHours] = useState(12);

  const simAgeComp = Number((simHours * 0.25).toFixed(2));
  const simTotal = Number((simImpact * simSeverity + simAgeComp).toFixed(2));

  return (
    <div className="container">
      <div className="hero-banner">
        <div style={{ maxWidth: 680 }}>
          <div className="hero-eyebrow">
            SISKANRI · HOSTEL ISSUE MANAGEMENT DBMS
          </div>
          <h1 style={{ fontSize: "2.35rem", marginBottom: 10 }}>
            One Platform. Multiple Hostels. Verified Solutions.
          </h1>
          <p className="muted" style={{ fontSize: "1rem", margin: 0 }}>
            Replace scattered WhatsApp messages and paper registers with smart duplicate
            detection, explainable{" "}
            <span className="mono" style={{ color: "var(--accent-bright)" }}>
              (I × S) + A
            </span>{" "}
            impact triage, repair evidence tracking, and student-verified closure.
          </p>
          <div className="row" style={{ marginTop: 20 }}>
            <MomentumButton variant="primary" onClick={() => onNavigate("/login")}>
              Sign In to Portal
            </MomentumButton>
            <MomentumButton variant="secondary" onClick={() => onNavigate("/register")}>
              Student Registration
            </MomentumButton>
            <MomentumButton
              variant="ghost"
              onClick={() => onPreviewRole("kaustubh@siskanri.edu")}
            >
              ✦ Try Interactive UI Preview
            </MomentumButton>
          </div>
        </div>

        <LiquidCard style={{ minWidth: 290, flex: "1 1 310px", marginBottom: 0 }}>
          <div className="hero-eyebrow">LIVE SCORE SIMULATOR</div>
          <h3 style={{ marginBottom: 8 }}>Priority = (I × S) + A</h3>
          <ScoreBreakdownMeter
            score={{
              impact_count: simImpact,
              severity_weight: simSeverity,
              age_hours: simHours,
              age_component: simAgeComp,
              total_score: simTotal
            }}
          />
          <label>Affected Students (I): {simImpact}</label>
          <input
            type="range"
            min="1"
            max="15"
            value={simImpact}
            onChange={(e) => setSimImpact(Number(e.target.value))}
          />
          <label>Category Severity (S): {simSeverity}</label>
          <input
            type="range"
            min="1"
            max="10"
            step="0.5"
            value={simSeverity}
            onChange={(e) => setSimSeverity(Number(e.target.value))}
          />
          <label>Hours Open (A = hrs × 0.25): {simHours}h</label>
          <input
            type="range"
            min="0"
            max="48"
            value={simHours}
            onChange={(e) => setSimHours(Number(e.target.value))}
          />
        </LiquidCard>
      </div>

      <LiquidCard>
        <div className="row between">
          <div>
            <div className="hero-eyebrow">TRANSPARENT 8-STEP LIFECYCLE</div>
            <h3>From First Report to Student-Verified Fix</h3>
          </div>
          <span className="score-pill">Evidence-Gated Closure</span>
        </div>
        <LifecycleStepper status="AWAITING_VERIFICATION" />
        <div className="feature-grid">
          <div>
            <h4>1. Smart Duplicate Grouping</h4>
            <p className="muted" style={{ margin: 0 }}>
              Matches hostel, block, floor, category, and description similarity so
              students join shared issues instead of flooding queues.
            </p>
          </div>
          <div>
            <h4>2. Warden Priority Queue</h4>
            <p className="muted" style={{ margin: 0 }}>
              Ranks open issues by community impact, configurable severity weight, and
              time open—never a black box.
            </p>
          </div>
          <div>
            <h4>3. Verified Resolution</h4>
            <p className="muted" style={{ margin: 0 }}>
              Maintenance staff attach repair notes or photos before students confirm
              closure or reopen incomplete work.
            </p>
          </div>
        </div>
      </LiquidCard>

      <div className="feature-grid">
        <LiquidCard onClick={() => onPreviewRole("kaustubh@siskanri.edu")}>
          <div className="hero-eyebrow">ROLE 01</div>
          <h3>Hostel Students</h3>
          <p className="muted">
            Fast reporting, nearby duplicate detection, "Affects Me Too" impact voting,
            and final fix verification.
          </p>
          <span className="mono" style={{ color: "var(--accent-bright)", fontSize: "0.82rem" }}>
            Preview Student Portal →
          </span>
        </LiquidCard>

        <LiquidCard onClick={() => onPreviewRole("warden@siskanri.edu")}>
          <div className="hero-eyebrow">ROLE 02</div>
          <h3>Wardens / Admins</h3>
          <p className="muted">
            Impact-ranked triage queue, duplicate merge review, staff assignment, and
            live hostel analytics.
          </p>
          <span className="mono" style={{ color: "var(--accent-bright)", fontSize: "0.82rem" }}>
            Preview Warden Command Center →
          </span>
        </LiquidCard>

        <LiquidCard onClick={() => onPreviewRole("ramesh.staff@siskanri.edu")}>
          <div className="hero-eyebrow">ROLE 03</div>
          <h3>Maintenance Staff</h3>
          <p className="muted">
            Clear room & block dispatch details, progress updates, and photo/note
            repair evidence uploads.
          </p>
          <span className="mono" style={{ color: "var(--accent-bright)", fontSize: "0.82rem" }}>
            Preview Staff Terminal →
          </span>
        </LiquidCard>
      </div>
    </div>
  );
}
