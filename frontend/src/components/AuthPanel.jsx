import React, { useState } from "react";
import { api } from "../api.js";
import { LiquidCard, MomentumButton } from "../physics/InteractivePrimitives.jsx";

export default function AuthPanel({ hostels, onAuthSuccess }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("kaustubh@siskanri.edu");
  const [password, setPassword] = useState("Student@123");
  const [fullName, setFullName] = useState("");
  const [hostelId, setHostelId] = useState(hostels[0]?.id || 1);
  const [blockId, setBlockId] = useState(hostels[0]?.blocks?.[0]?.id || 1);
  const [roomNumber, setRoomNumber] = useState("");
  const [error, setError] = useState("");

  const selectedHostel = hostels.find((h) => Number(h.id) === Number(hostelId));
  const blocks = selectedHostel?.blocks || [];

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      api.disableDemoMode();
      if (mode === "login") {
        const res = await api.login(email, password);
        onAuthSuccess(res);
      } else {
        const res = await api.register({
          email,
          full_name: fullName,
          password,
          hostel_id: Number(hostelId) || null,
          block_id: Number(blockId) || null,
          room_number: roomNumber || null
        });
        onAuthSuccess(res);
      }
    } catch (err) {
      setError(
        `${err.message} — If your Java + MySQL server isn't running yet, click "Launch Interactive UI Preview" on the right!`
      );
    }
  }

  function fillDemo(demoEmail, demoPass) {
    setMode("login");
    setEmail(demoEmail);
    setPassword(demoPass);
    setError("");
  }

  function launchPreview(roleEmail) {
    const res = api.enableDemoMode(roleEmail);
    onAuthSuccess(res);
  }

  return (
    <div>
      <div className="hero-banner">
        <div>
          <div className="hero-eyebrow">HOSTEL ISSUE COMMAND CENTER · JAVA 21 + MYSQL + REACT</div>
          <h1 style={{ fontSize: "2rem", marginBottom: 6 }}>
            Turn Scattered Hostel Complaints Into Verified Fixes
          </h1>
          <p className="muted" style={{ maxWidth: 680, margin: 0 }}>
            Smart duplicate grouping, community impact scoring{" "}
            <span className="mono" style={{ color: "var(--accent-bright)" }}>
              (I × S) + A
            </span>
            , repair evidence enforcement, and student-verified ticket closure.
          </p>
        </div>
        <MomentumButton variant="primary" onClick={() => launchPreview("kaustubh@siskanri.edu")}>
          ✦ Launch Interactive UI Preview
        </MomentumButton>
      </div>

      <div className="grid-2">
        <LiquidCard>
          <h2>{mode === "login" ? "Sign In to Siskanri" : "Student Registration"}</h2>
          <p className="muted">
            Connects directly to your Core Java 21 + MySQL API on{" "}
            <span className="mono">127.0.0.1:8080</span>.
          </p>
          {error && <div className="toast-banner error">{error}</div>}

          <form onSubmit={handleSubmit}>
            {mode === "register" && (
              <>
                <label>Full Name</label>
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Kaustubh Rai"
                  required
                />
              </>
            )}

            <label>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <label>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            {mode === "register" && (
              <>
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
                      {h.name} ({h.code})
                    </option>
                  ))}
                </select>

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

                <label>Room Number</label>
                <input
                  value={roomNumber}
                  onChange={(e) => setRoomNumber(e.target.value)}
                  placeholder="e.g. B-204"
                />
              </>
            )}

            <div className="row" style={{ marginTop: 16 }}>
              <MomentumButton type="submit" variant="primary">
                {mode === "login" ? "Login to Backend" : "Create Student Account"}
              </MomentumButton>
              <MomentumButton
                variant="secondary"
                onClick={() => setMode(mode === "login" ? "register" : "login")}
              >
                {mode === "login" ? "Register Student" : "Back to Login"}
              </MomentumButton>
            </div>
          </form>
        </LiquidCard>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <LiquidCard>
            <h3>Role-Based Portals</h3>
            <p className="muted">
              Quick-fill seeded MySQL credentials or jump straight into Interactive Preview Mode:
            </p>
            <div className="row" style={{ marginTop: 12 }}>
              <MomentumButton
                variant="secondary"
                onClick={() => fillDemo("kaustubh@siskanri.edu", "Student@123")}
              >
                Fill Student
              </MomentumButton>
              <MomentumButton
                variant="secondary"
                onClick={() => fillDemo("warden@siskanri.edu", "Warden@123")}
              >
                Fill Warden
              </MomentumButton>
              <MomentumButton
                variant="secondary"
                onClick={() => fillDemo("ramesh.staff@siskanri.edu", "Staff@123")}
              >
                Fill Staff
              </MomentumButton>
            </div>
          </LiquidCard>

          <LiquidCard>
            <h3>Interactive Sandbox Roles</h3>
            <p className="muted">
              Test liquid cursor reveal, click momentum, duplicate matching, and the 8-step
              lifecycle immediately without waiting for MySQL:
            </p>
            <div className="row" style={{ marginTop: 12 }}>
              <MomentumButton
                variant="primary"
                onClick={() => launchPreview("kaustubh@siskanri.edu")}
              >
                Preview as Student
              </MomentumButton>
              <MomentumButton
                variant="secondary"
                onClick={() => launchPreview("warden@siskanri.edu")}
              >
                Preview as Warden
              </MomentumButton>
              <MomentumButton
                variant="secondary"
                onClick={() => launchPreview("ramesh.staff@siskanri.edu")}
              >
                Preview as Staff
              </MomentumButton>
            </div>
          </LiquidCard>
        </div>
      </div>
    </div>
  );
}
