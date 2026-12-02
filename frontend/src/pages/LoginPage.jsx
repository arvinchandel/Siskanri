import React, { useState } from "react";
import { api } from "../api.js";
import { LiquidCard, MomentumButton } from "../physics/InteractivePrimitives.jsx";

export default function LoginPage({ onNavigate, onAuthSuccess }) {
  const [email, setEmail] = useState("kaustubh@siskanri.edu");
  const [password, setPassword] = useState("Student@123");
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      api.disableDemoMode();
      const res = await api.login(email, password);
      await onAuthSuccess(res);
    } catch (err) {
      setError(
        `${err.message}. If your Java + MySQL backend isn't running yet, use Interactive Preview Mode below.`
      );
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemo(demoEmail, demoPass) {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError("");
  }

  function launchPreview(roleEmail) {
    const res = api.enableDemoMode(roleEmail);
    onAuthSuccess(res);
  }

  return (
    <div className="container" style={{ maxWidth: 920 }}>
      <div className="page-header">
        <div>
          <div className="hero-eyebrow">AUTHENTICATION</div>
          <h2>Sign In to Siskanri</h2>
        </div>
        <MomentumButton variant="ghost" onClick={() => onNavigate("/")}>
          ← Back to Overview
        </MomentumButton>
      </div>

      <div className="grid-2">
        <LiquidCard>
          <h3>Account Credentials</h3>
          <p className="muted">
            Authenticates via Java 21 JWT against your MySQL <span className="mono">users</span> table.
          </p>
          {error && <div className="toast-banner error">{error}</div>}

          <form onSubmit={handleSubmit}>
            <label>Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@siskanri.edu"
              required
            />

            <label>Password</label>
            <div className="row" style={{ gap: 8 }}>
              <input
                style={{ flex: 1 }}
                type={showPass ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <MomentumButton
                variant="secondary"
                onClick={() => setShowPass((v) => !v)}
              >
                {showPass ? "Hide" : "Show"}
              </MomentumButton>
            </div>

            <div className="row" style={{ marginTop: 18 }}>
              <MomentumButton type="submit" variant="primary" disabled={submitting}>
                {submitting ? "Signing in..." : "Sign In"}
              </MomentumButton>
              <MomentumButton variant="secondary" onClick={() => onNavigate("/register")}>
                Create Student Account
              </MomentumButton>
            </div>
          </form>
        </LiquidCard>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <LiquidCard>
            <h3>Seeded Demo Accounts</h3>
            <p className="muted">Click to auto-fill credentials for your MySQL database:</p>
            <div className="row" style={{ marginTop: 10 }}>
              <MomentumButton
                variant="secondary"
                onClick={() => fillDemo("kaustubh@siskanri.edu", "Student@123")}
              >
                Student
              </MomentumButton>
              <MomentumButton
                variant="secondary"
                onClick={() => fillDemo("warden@siskanri.edu", "Warden@123")}
              >
                Warden
              </MomentumButton>
              <MomentumButton
                variant="secondary"
                onClick={() => fillDemo("ramesh.staff@siskanri.edu", "Staff@123")}
              >
                Maintenance Staff
              </MomentumButton>
            </div>
          </LiquidCard>

          <LiquidCard>
            <h3>UI Preview Sandbox (Offline)</h3>
            <p className="muted">
              No MySQL server running right now? Launch directly into any role with sample
              data:
            </p>
            <div className="row" style={{ marginTop: 10 }}>
              <MomentumButton
                variant="primary"
                onClick={() => launchPreview("kaustubh@siskanri.edu")}
              >
                Preview Student
              </MomentumButton>
              <MomentumButton
                variant="secondary"
                onClick={() => launchPreview("warden@siskanri.edu")}
              >
                Preview Warden
              </MomentumButton>
              <MomentumButton
                variant="secondary"
                onClick={() => launchPreview("ramesh.staff@siskanri.edu")}
              >
                Preview Staff
              </MomentumButton>
            </div>
          </LiquidCard>
        </div>
      </div>
    </div>
  );
}
