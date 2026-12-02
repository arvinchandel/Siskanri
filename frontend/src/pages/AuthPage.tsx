import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { extractApiError } from "../api/client";
import { useHostelsQuery } from "../api/hooks";
import { siskanriApi } from "../api/siskanriApi";
import type { TokenResponse } from "../api/types";
import { HalftoneSkyBanner } from "../components/layout/HalftoneSkyBanner";
import {
  PIXEL_AVATARS,
  PixelAvatar,
  setStoredAvatarId
} from "../components/ui/PixelAvatar";
import { PixelButton, PixelCard } from "../components/ui/PixelPrimitives";

interface AuthPageProps {
  mode: "login" | "register";
  avatarId: string;
  onAvatarChange: (id: string) => void;
  onAuthSuccess: (res: TokenResponse) => void;
  onQuickDemo: (email: string) => Promise<void>;
  onNavigate: (path: string) => void;
}

export function AuthPage({
  mode,
  avatarId,
  onAvatarChange,
  onAuthSuccess,
  onQuickDemo,
  onNavigate
}: AuthPageProps) {
  const { t } = useTranslation();
  const { data: hostels = [] } = useHostelsQuery();

  const [email, setEmail] = useState("kaustubh@siskanri.edu");
  const [password, setPassword] = useState("Student@123");
  const [fullName, setFullName] = useState("");
  const [hostelId, setHostelId] = useState<number>(1);
  const [blockId, setBlockId] = useState<number>(1);
  const [roomNumber, setRoomNumber] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const activeHostel = hostels.find((h) => h.id === hostelId) || hostels[0];
  const blocks = activeHostel?.blocks || [];

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErr("");
    setLoading(true);
    try {
      setStoredAvatarId(avatarId);
      const res =
        mode === "login"
          ? await siskanriApi.login(email.trim(), password)
          : await siskanriApi.register({
              email: email.trim(),
              full_name: fullName.trim(),
              password,
              hostel_id: hostelId,
              block_id: blockId,
              room_number: roomNumber.trim() || null
            });
      onAuthSuccess(res);
    } catch (error) {
      setErr(extractApiError(error));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6">
      <HalftoneSkyBanner className="p-5 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Form Card */}
          <PixelCard tone="cream" className="lg:col-span-7">
            <div className="flex items-center justify-between border-b-2 border-ink pb-3 mb-4">
              <h1 className="font-display text-xl font-bold">
                {mode === "login" ? t("auth.loginTitle") : t("auth.registerTitle")}
              </h1>
              <button
                type="button"
                onClick={() => onNavigate(mode === "login" ? "/register" : "/login")}
                className="font-display text-xs underline"
              >
                {mode === "login" ? "Need an account? Sign up" : "Have an account? Log in"}
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {mode === "register" && (
                <div>
                  <label className="block font-display text-xs font-bold mb-1">
                    {t("auth.fullName")}
                  </label>
                  <input
                    required
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ananya Verma"
                    className="pixel-input"
                  />
                </div>
              )}

              <div>
                <label className="block font-display text-xs font-bold mb-1">
                  {t("auth.email")}
                </label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pixel-input font-mono text-sm"
                />
              </div>

              <div>
                <label className="block font-display text-xs font-bold mb-1">
                  {t("auth.password")}
                </label>
                <input
                  required
                  minLength={mode === "register" ? 8 : 1}
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pixel-input font-mono text-sm"
                />
              </div>

              {mode === "register" && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block font-display text-xs font-bold mb-1">
                      {t("auth.hostel")}
                    </label>
                    <select
                      value={hostelId}
                      onChange={(e) => {
                        const nextId = Number(e.target.value);
                        setHostelId(nextId);
                        const h = hostels.find((x) => x.id === nextId);
                        if (h?.blocks?.[0]) setBlockId(h.blocks[0].id);
                      }}
                      className="pixel-input text-sm"
                    >
                      {hostels.map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-display text-xs font-bold mb-1">
                      {t("auth.block")}
                    </label>
                    <select
                      value={blockId}
                      onChange={(e) => setBlockId(Number(e.target.value))}
                      className="pixel-input text-sm"
                    >
                      {blocks.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-display text-xs font-bold mb-1">
                      {t("auth.room")}
                    </label>
                    <input
                      type="text"
                      value={roomNumber}
                      onChange={(e) => setRoomNumber(e.target.value)}
                      placeholder="A-204"
                      className="pixel-input text-sm"
                    />
                  </div>
                </div>
              )}

              {err && (
                <div className="bg-pastel-coral text-white border-2 border-ink rounded-lg p-2.5 text-xs font-bold">
                  {err}
                </div>
              )}

              <PixelButton type="submit" variant="yellow" size="lg" className="w-full" disabled={loading}>
                {loading
                  ? "AUTHENTICATING..."
                  : mode === "login"
                  ? t("auth.submitLogin")
                  : t("auth.submitRegister")}
              </PixelButton>
            </form>
          </PixelCard>

          {/* Right Avatar & Quick Demo Box */}
          <div className="lg:col-span-5 space-y-4">
            <PixelCard tone="white">
              <div className="flex items-center gap-3 mb-3">
                <PixelAvatar avatarId={avatarId} size={52} />
                <div>
                  <h3 className="font-display text-sm font-bold">{t("auth.avatarSelect")}</h3>
                  <p className="text-xs text-ink-muted">1-bit character displayed in navbar</p>
                </div>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {PIXEL_AVATARS.map((av) => (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => {
                      setStoredAvatarId(av.id);
                      onAvatarChange(av.id);
                    }}
                    className={`p-1.5 border-2 border-ink rounded-lg flex justify-center ${
                      avatarId === av.id ? "bg-pastel-yellow shadow-pixel-sm" : "bg-cream-50"
                    }`}
                    title={av.label}
                  >
                    <PixelAvatar avatarId={av.id} size={36} />
                  </button>
                ))}
              </div>
            </PixelCard>

            <PixelCard tone="yellow">
              <div className="font-display text-xs font-bold uppercase mb-2">
                {t("auth.quickDemo")} (OFFLINE SANDBOX)
              </div>
              <div className="flex flex-col gap-2">
                <PixelButton
                  variant="white"
                  size="sm"
                  onClick={() => onQuickDemo("kaustubh@siskanri.edu")}
                >
                  Student · kaustubh@siskanri.edu
                </PixelButton>
                <PixelButton
                  variant="white"
                  size="sm"
                  onClick={() => onQuickDemo("warden@siskanri.edu")}
                >
                  Warden · warden@siskanri.edu
                </PixelButton>
                <PixelButton
                  variant="white"
                  size="sm"
                  onClick={() => onQuickDemo("ramesh.staff@siskanri.edu")}
                >
                  Staff · ramesh.staff@siskanri.edu
                </PixelButton>
              </div>
            </PixelCard>
          </div>
        </div>
      </HalftoneSkyBanner>
    </div>
  );
}
