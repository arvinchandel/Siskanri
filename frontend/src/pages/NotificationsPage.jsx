import React, { useState } from "react";
import { LiquidCard, MomentumButton } from "../physics/InteractivePrimitives.jsx";

export default function NotificationsPage({ notifications, onMarkRead, onInspect }) {
  const [filter, setFilter] = useState("all");

  const visible =
    filter === "unread"
      ? notifications.filter((n) => !n.is_read)
      : notifications;

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="hero-eyebrow">EVENT NOTIFICATION BUS</div>
          <h2>Alerts & Lifecycle Updates</h2>
        </div>
        <div className="tabs-pill" style={{ marginBottom: 0 }}>
          <button
            className={`tab-item ${filter === "all" ? "active" : ""}`}
            onClick={() => setFilter("all")}
          >
            All ({notifications.length})
          </button>
          <button
            className={`tab-item ${filter === "unread" ? "active" : ""}`}
            onClick={() => setFilter("unread")}
          >
            Unread ({notifications.filter((n) => !n.is_read).length})
          </button>
        </div>
      </div>

      {visible.length === 0 ? (
        <LiquidCard>
          <p className="muted" style={{ margin: 0 }}>
            No notifications to show.
          </p>
        </LiquidCard>
      ) : (
        visible.map((n) => (
          <LiquidCard
            key={n.id}
            onClick={n.issue_id ? () => onInspect(n.issue_id) : undefined}
          >
            <div className="row between">
              <div>
                <span className="mono muted" style={{ fontSize: "0.74rem" }}>
                  {n.event_type || "EVENT"} {n.issue_id ? `· ISSUE #${n.issue_id}` : ""}
                </span>
                <h4 style={{ marginTop: 4 }}>{n.title}</h4>
              </div>
              <span className={`status-pill ${n.is_read ? "RESOLVED" : "OPEN"}`}>
                <span className="status-dot" />
                {n.is_read ? "READ" : "UNREAD"}
              </span>
            </div>
            <p className="muted" style={{ marginBottom: 10 }}>
              {n.message}
            </p>
            {!n.is_read && (
              <MomentumButton
                variant="secondary"
                onClick={(e) => {
                  e.stopPropagation();
                  onMarkRead(n.id);
                }}
              >
                Mark as Read
              </MomentumButton>
            )}
          </LiquidCard>
        ))
      )}
    </div>
  );
}
