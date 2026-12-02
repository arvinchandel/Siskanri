import React, { useEffect, useState } from "react";
import { api } from "../api.js";
import { LiquidCard, MomentumButton } from "../physics/InteractivePrimitives.jsx";

export default function ProfilePage({ user, hostels, onSwitchDemoRole, onLogout }) {
  const [health, setHealth] = useState(null);

  useEffect(() => {
    api
      .health()
      .then((res) => setHealth(res))
      .catch(() => setHealth({ status: "offline" }));
  }, []);

  const hostel = hostels.find((h) => Number(h.id) === Number(user.hostel_id));
  const block = hostel?.blocks?.find((b) => Number(b.id) === Number(user.block_id));

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="hero-eyebrow">ACCOUNT & SYSTEM</div>
          <h2>Profile & Connection Status</h2>
        </div>
      </div>

      <div className="grid-2">
        <LiquidCard>
          <h3>User Identity</h3>
          <p className="muted">
            Role-based access controls strictly govern what actions and reporter details you
            can view.
          </p>
          <div style={{ display: "grid", gap: 10, marginTop: 14 }}>
            <div className="row between">
              <span className="muted">Full Name</span>
              <strong>{user.full_name}</strong>
            </div>
            <div className="row between">
              <span className="muted">Email</span>
              <span className="mono">{user.email}</span>
            </div>
            <div className="row between">
              <span className="muted">Role</span>
              <span className="status-pill RESOLVED">
                <span className="status-dot" />
                {user.role}
              </span>
            </div>
            <div className="row between">
              <span className="muted">Hostel / Block</span>
              <span>
                {hostel?.name || "All Hostels"}
                {block ? ` · ${block.name}` : ""}
              </span>
            </div>
            {user.room_number && (
              <div className="row between">
                <span className="muted">Room</span>
                <span className="mono">{user.room_number}</span>
              </div>
            )}
          </div>

          <div className="row" style={{ marginTop: 18 }}>
            <MomentumButton variant="danger" onClick={onLogout}>
              Sign Out
            </MomentumButton>
          </div>
        </LiquidCard>

        <LiquidCard>
          <h3>Backend Connection</h3>
          <p className="muted">
            Core Java 21 JDBC server + MySQL 8+ status:
          </p>
          <div className="row" style={{ marginTop: 10, marginBottom: 14 }}>
            <span
              className={`status-pill ${
                api.isDemoMode()
                  ? "AWAITING_VERIFICATION"
                  : health?.status === "ok"
                  ? "RESOLVED"
                  : "OPEN"
              }`}
            >
              <span className="status-dot" />
              {api.isDemoMode()
                ? "UI PREVIEW SANDBOX"
                : health?.status === "ok"
                ? "JAVA + MYSQL CONNECTED"
                : "BACKEND OFFLINE"}
            </span>
          </div>

          {api.isDemoMode() && (
            <div>
              <p className="muted">Switch active preview persona:</p>
              <div className="row">
                <MomentumButton
                  variant={user.role === "STUDENT" ? "primary" : "secondary"}
                  onClick={() => onSwitchDemoRole("kaustubh@siskanri.edu")}
                >
                  Student
                </MomentumButton>
                <MomentumButton
                  variant={user.role === "WARDEN" ? "primary" : "secondary"}
                  onClick={() => onSwitchDemoRole("warden@siskanri.edu")}
                >
                  Warden
                </MomentumButton>
                <MomentumButton
                  variant={user.role === "STAFF" ? "primary" : "secondary"}
                  onClick={() => onSwitchDemoRole("ramesh.staff@siskanri.edu")}
                >
                  Staff
                </MomentumButton>
              </div>
            </div>
          )}
        </LiquidCard>
      </div>
    </div>
  );
}
