import React, { useRef } from "react";

/**
 * LiquidCard:
 * - Tracks local cursor position (--mx, --my) for liquid spotlight & luminous border reveal
 * - Applies 3D pointer tilt and directional spring click momentum on press/release
 */
export function LiquidCard({
  children,
  className = "",
  onClick,
  tiltStrength = 5,
  style = {}
}) {
  const ref = useRef(null);

  function updateSpotlight(e) {
    const el = ref.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    el.style.setProperty("--mx", `${x}px`);
    el.style.setProperty("--my", `${y}px`);
    return { rect, x, y };
  }

  function handlePointerMove(e) {
    const info = updateSpotlight(e);
    if (!info || !ref.current) return;
    const nx = (info.x / info.rect.width - 0.5) * 2; // [-1, 1]
    const ny = (info.y / info.rect.height - 0.5) * 2;
    const rx = (-ny * (tiltStrength * 0.5)).toFixed(2);
    const ry = (nx * (tiltStrength * 0.5)).toFixed(2);
    ref.current.style.transform = `perspective(950px) rotateX(${rx}deg) rotateY(${ry}deg) translateZ(0)`;
  }

  function handlePointerDown(e) {
    const info = updateSpotlight(e);
    if (!info || !ref.current) return;
    const nx = (info.x / info.rect.width - 0.5) * 2;
    const ny = (info.y / info.rect.height - 0.5) * 2;
    const rx = (-ny * tiltStrength * 1.4).toFixed(2);
    const ry = (nx * tiltStrength * 1.4).toFixed(2);
    ref.current.style.transform =
      `perspective(950px) rotateX(${rx}deg) rotateY(${ry}deg) scale(0.985)`;
  }

  function handlePointerUp(e) {
    if (!ref.current) return;
    // Elastic rebound toward neutral
    ref.current.style.transform =
      "perspective(950px) rotateX(0deg) rotateY(0deg) scale(1.008)";
    setTimeout(() => {
      if (ref.current) {
        ref.current.style.transform =
          "perspective(950px) rotateX(0deg) rotateY(0deg) scale(1)";
      }
    }, 150);
    if (onClick) onClick(e);
  }

  function handlePointerLeave() {
    if (!ref.current) return;
    ref.current.style.transform =
      "perspective(950px) rotateX(0deg) rotateY(0deg) scale(1)";
  }

  return (
    <div
      ref={ref}
      className={`liquid-card ${onClick ? "is-clickable" : ""} ${className}`}
      style={style}
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerDown}
      onPointerUp={onClick ? handlePointerUp : undefined}
      onPointerLeave={handlePointerLeave}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick(e);
              }
            }
          : undefined
      }
    >
      {children}
    </div>
  );
}

/**
 * MomentumButton:
 * - Subtle magnetic cursor pull on hover
 * - Click recoil compression + elastic overshoot + expanding radial ripple
 */
export function MomentumButton({
  children,
  variant = "primary",
  className = "",
  onClick,
  type = "button",
  disabled = false,
  style = {}
}) {
  const ref = useRef(null);

  function handlePointerMove(e) {
    const el = ref.current;
    if (!el || disabled) return;
    const rect = el.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    el.style.transform = `translate3d(${(dx * 0.14).toFixed(1)}px, ${(dy * 0.18).toFixed(1)}px, 0)`;
  }

  function handlePointerDown(e) {
    const el = ref.current;
    if (!el || disabled) return;
    el.style.transform = "scale(0.94)";

    const rect = el.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const ripple = document.createElement("span");
    ripple.className = "btn-ripple";
    ripple.style.width = `${size}px`;
    ripple.style.height = `${size}px`;
    ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
    ripple.style.top = `${e.clientY - rect.top - size / 2}px`;
    el.appendChild(ripple);
    setTimeout(() => ripple.remove(), 620);
  }

  function handlePointerUp() {
    const el = ref.current;
    if (!el || disabled) return;
    el.style.transform = "scale(1.04)";
    setTimeout(() => {
      if (el) el.style.transform = "translate3d(0, 0, 0) scale(1)";
    }, 140);
  }

  function handlePointerLeave() {
    if (ref.current) {
      ref.current.style.transform = "translate3d(0, 0, 0) scale(1)";
    }
  }

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      style={style}
      className={`m-btn ${variant} ${className}`}
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerLeave}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

export function StatusPill({ status }) {
  return (
    <span className={`status-pill ${status}`}>
      <span className="status-dot" />
      {status.replaceAll("_", " ")}
    </span>
  );
}

const LIFECYCLE_STAGES = [
  { key: "OPEN", label: "OPEN" },
  { key: "IN_REVIEW", label: "REVIEW" },
  { key: "ASSIGNED", label: "ASSIGNED" },
  { key: "IN_PROGRESS", label: "REPAIR" },
  { key: "AWAITING_VERIFICATION", label: "VERIFY" },
  { key: "RESOLVED", label: "RESOLVED" }
];

export function LifecycleStepper({ status }) {
  const isReopened = status === "REOPENED";
  const currentIdx = isReopened
    ? 1
    : LIFECYCLE_STAGES.findIndex((s) => s.key === status);

  return (
    <div className="stepper" title={`Current lifecycle status: ${status}`}>
      {LIFECYCLE_STAGES.map((stage, idx) => {
        let cls = "step-node";
        if (isReopened && idx === 1) {
          cls += " reopened";
        } else if (idx < currentIdx) {
          cls += " done";
        } else if (idx === currentIdx) {
          cls += " active";
        }
        return (
          <div key={stage.key} className={cls}>
            <div className="step-bar" />
            <span className="step-label">
              {isReopened && idx === 1 ? "REOPENED" : stage.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function ScoreBreakdownMeter({ score }) {
  if (!score) return null;
  const impactPart = score.impact_count * score.severity_weight;
  const agePart = score.age_component || 0;
  const sum = Math.max(impactPart + agePart, 0.001);
  const impactPct = (impactPart / sum) * 100;
  const agePct = (agePart / sum) * 100;

  return (
    <div>
      <div className="row between" style={{ fontSize: "0.82rem" }}>
        <span className="mono" style={{ color: "var(--accent-bright)" }}>
          Score = ({score.impact_count} × {score.severity_weight}) + {score.age_component} ={" "}
          <strong>{score.total_score}</strong>
        </span>
        <span className="muted mono">{score.age_hours}h open</span>
      </div>
      <div className="score-bar-track">
        <div className="score-bar-impact" style={{ width: `${impactPct}%` }} />
        <div className="score-bar-age" style={{ width: `${agePct}%` }} />
      </div>
    </div>
  );
}
