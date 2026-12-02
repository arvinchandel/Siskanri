import React, { useState } from "react";
import { api } from "../api.js";
import { LiquidCard, MomentumButton } from "../physics/InteractivePrimitives.jsx";

export default function RegisterPage({ hostels, onNavigate, onAuthSuccess }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [hostelId, setHostelId] = useState(hostels[0]?.id || 1);
  const [blockId, setBlockId] = useState(hostels[0]?.blocks?.[0]?.id || 1);
  const [roomNumber, setRoomNumber] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const selectedHostel = hostels.find((h) => Number(h.id) === Number(hostelId));
  const blocks = selectedHostel?.blocks || [];

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      api.disableDemoMode();
      const res = await api.register({
        email,
        full_name: fullName,
        password,
        hostel_id: Number(hostelId) || null,
        block_id: Number(blockId) || null,
        room_number: roomNumber || null
      });
      await onAuthSuccess(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container" style={{ maxWidth: 660 }}>
      <div className="page-header">
        <div>
          <div className="hero-eyebrow">NEW STUDENT ONBOARDING</div>
          <h2>Create Your Siskanri Account</h2>
        </div>
        <MomentumButton variant="ghost" onClick={() => onNavigate("/login")}>
          ← Back to Sign In
        </MomentumButton>
      </div>

      <LiquidCard>
        {error && <div className="toast-banner error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <label>Full Name</label>
          <input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="e.g. Anshita Gupta"
            minLength={2}
            required
          />

          <label>University / Hostel Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@siskanri.edu"
            required
          />

          <label>Password (min 8 characters)</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            required
          />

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
                {hostels.length === 0 ? (
                  <option value={1}>Himalaya Boys Hostel (H1)</option>
                ) : (
                  hostels.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} ({h.code})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label>Block</label>
              <select
                value={blockId}
                onChange={(e) => setBlockId(Number(e.target.value))}
              >
                {blocks.length === 0 ? (
                  <option value={1}>Block A</option>
                ) : (
                  blocks.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <label>Room Number</label>
          <input
            value={roomNumber}
            onChange={(e) => setRoomNumber(e.target.value)}
            placeholder="e.g. B-208"
          />

          <div className="row" style={{ marginTop: 18 }}>
            <MomentumButton type="submit" variant="primary" disabled={submitting}>
              {submitting ? "Creating Account..." : "Register & Enter Portal"}
            </MomentumButton>
            <MomentumButton variant="secondary" onClick={() => onNavigate("/login")}>
              Already have an account?
            </MomentumButton>
          </div>
        </form>
      </LiquidCard>
    </div>
  );
}
