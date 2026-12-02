import { MapPin } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { extractApiError } from "../api/client";
import { siskanriApi } from "../api/siskanriApi";
import type { TokenResponse } from "../api/types";
import { HalftoneSkyBanner } from "../components/layout/HalftoneSkyBanner";
import {
  PIXEL_AVATARS,
  PixelAvatar,
  setStoredAvatarId
} from "../components/ui/PixelAvatar";
import { PixelButton, PixelCard } from "../components/ui/PixelPrimitives";
import {
  CHITKARA_CAMPUSES,
  getHostelsForCampusAndGender,
  loadUserPrefs,
  saveUserPrefs,
  type CampusId,
  type GenderOption
} from "../data/campuses";

interface AuthPageProps {
  mode: "login" | "register";
  avatarId: string;
  activeCampusId: CampusId;
  onAvatarChange: (id: string) => void;
  onCampusChange: (campusId: CampusId) => void;
  onAuthSuccess: (res: TokenResponse, campusId: CampusId) => void;
  onQuickDemo: (email: string, campusId: CampusId) => Promise<void>;
  onNavigate: (path: string) => void;
}

export function AuthPage({
  mode,
  avatarId,
  activeCampusId,
  onAvatarChange,
  onCampusChange,
  onAuthSuccess,
  onQuickDemo,
  onNavigate
}: AuthPageProps) {
  const { t } = useTranslation();
  const initialPrefs = loadUserPrefs();

  const [campusId, setCampusId] = useState<CampusId>(activeCampusId || initialPrefs.campusId);
  const [gender, setGender] = useState<GenderOption>(initialPrefs.gender || "Male");
  const filteredHostels = getHostelsForCampusAndGender(campusId, gender);

  const [hostelId, setHostelId] = useState<number>(() => {
    const match = filteredHostels.find((h) => h.id === initialPrefs.hostelId);
    return match ? match.id : filteredHostels[0]?.id ?? 1;
  });
  const [blockId, setBlockId] = useState<number>(
    filteredHostels[0]?.blocks[0]?.id ?? 1
  );

  const [email, setEmail] = useState("kaustubh@siskanri.edu");
  const [password, setPassword] = useState("Student@123");
  const [fullName, setFullName] = useState("");
  const [roomNumber, setRoomNumber] = useState(initialPrefs.roomNumber || "");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  // Rule: Whenever Campus or Gender changes, automatically reset & repopulate matching Hostel + Block
  useEffect(() => {
    const nextHostels = getHostelsForCampusAndGender(campusId, gender);
    if (!nextHostels.some((h) => h.id === hostelId) && nextHostels[0]) {
      setHostelId(nextHostels[0].id);
      setBlockId(nextHostels[0].blocks[0]?.id ?? 1);
    } else {
      const current = nextHostels.find((h) => h.id === hostelId);
      if (current && !current.blocks.some((b) => b.id === blockId)) {
        setBlockId(current.blocks[0]?.id ?? 1);
      }
    }
  }, [campusId, gender, hostelId, blockId]);

  const activeHostel = filteredHostels.find((h) => h.id === hostelId) || filteredHostels[0];
  const blocks = activeHostel?.blocks || [];

  function handleSelectCampus(next: CampusId) {
    setCampusId(next);
    onCampusChange(next);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErr("");
    setLoading(true);
    try {
      setStoredAvatarId(avatarId);
      const prev = loadUserPrefs();
      saveUserPrefs({
        campusId,
        gender,
        hostelId: mode === "register" ? hostelId : prev.hostelId,
        floor: prev.floor,
        roomNumber: mode === "register" ? roomNumber.trim() || prev.roomNumber : prev.roomNumber,
        fullName: mode === "register" ? fullName.trim() : prev.fullName
      });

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
      onAuthSuccess(res, campusId);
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
          <PixelCard tone="white" className="lg:col-span-7 p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-ink pb-4 mb-5">
              <div>
                <span className="font-mono text-xs font-semibold text-skyhalftone uppercase">
                  Chitkara University
                </span>
                <h1 className="font-display text-2xl font-bold text-ink mt-0.5">
                  {mode === "login" ? t("auth.loginTitle") : t("auth.registerTitle")}
                </h1>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(mode === "login" ? "/register" : "/login")}
                className="text-[15px] font-sans font-semibold text-skyhalftone underline hover:text-ink"
              >
                {mode === "login" ? "Need an account? Sign up" : "Have an account? Log in"}
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Prominent Chitkara Campus Segmented Toggle (both Login & Register) */}
              <div>
                <label className="flex items-center gap-1.5 text-[15px] font-semibold text-ink mb-2">
                  <MapPin className="w-4 h-4 text-skyhalftone" />
                  Select Chitkara Campus
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {CHITKARA_CAMPUSES.map((c) => {
                    const selected = campusId === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => handleSelectCampus(c.id)}
                        className={`text-left border-[1.5px] border-ink rounded-lg p-3 transition-all ${
                          selected
                            ? "bg-pastel-yellow shadow-pixel-sm font-semibold"
                            : "bg-cream-50 hover:bg-cream-200"
                        }`}
                      >
                        <div className="text-[15px] font-semibold text-ink">{c.shortName}</div>
                        <div className="text-xs text-ink-muted mt-0.5">{c.location}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {mode === "register" && (
                <div>
                  <label className="block text-[15px] font-semibold text-ink mb-1.5">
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
                <label className="block text-[15px] font-semibold text-ink mb-1.5">
                  {t("auth.email")}
                </label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pixel-input font-mono text-[15px]"
                />
              </div>

              <div>
                <label className="block text-[15px] font-semibold text-ink mb-1.5">
                  {t("auth.password")}
                </label>
                <input
                  required
                  minLength={mode === "register" ? 8 : 1}
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pixel-input font-mono text-[15px]"
                />
              </div>

              {mode === "register" && (
                <div className="space-y-4 pt-1">
                  {/* Gender Selector dynamically filtering Hostel list */}
                  <div>
                    <label className="block text-[15px] font-semibold text-ink mb-1.5">
                      Gender (Filters Hostel List)
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                      {(["Male", "Female"] as const).map((g) => (
                        <button
                          key={g}
                          type="button"
                          onClick={() => setGender(g)}
                          className={`border-[1.5px] border-ink rounded-lg py-2.5 px-3 text-[15px] font-semibold transition-all ${
                            gender === g
                              ? "bg-pastel-blue shadow-pixel-sm text-ink"
                              : "bg-white hover:bg-cream-100 text-ink-muted"
                          }`}
                        >
                          {g === "Male" ? "Male Hostels" : "Female Hostels"}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-[15px] font-semibold text-ink mb-1.5">
                        {t("auth.hostel")}
                      </label>
                      <select
                        value={hostelId}
                        onChange={(e) => {
                          const nextId = Number(e.target.value);
                          setHostelId(nextId);
                          const h = filteredHostels.find((x) => x.id === nextId);
                          if (h?.blocks?.[0]) setBlockId(h.blocks[0].id);
                        }}
                        className="pixel-input"
                      >
                        {filteredHostels.map((h) => (
                          <option key={h.id} value={h.id}>
                            {h.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[15px] font-semibold text-ink mb-1.5">
                        {t("auth.block")}
                      </label>
                      <select
                        value={blockId}
                        onChange={(e) => setBlockId(Number(e.target.value))}
                        className="pixel-input"
                      >
                        {blocks.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[15px] font-semibold text-ink mb-1.5">
                      {t("auth.room")}
                    </label>
                    <input
                      type="text"
                      value={roomNumber}
                      onChange={(e) => setRoomNumber(e.target.value)}
                      placeholder="A-204"
                      className="pixel-input font-mono text-[15px]"
                    />
                  </div>
                </div>
              )}

              {err && (
                <div className="bg-pastel-coral text-white border-2 border-ink rounded-lg p-3 text-sm font-medium">
                  {err}
                </div>
              )}

              <PixelButton
                type="submit"
                variant="yellow"
                size="lg"
                className="w-full mt-2"
                disabled={loading}
              >
                {loading
                  ? "Authenticating..."
                  : mode === "login"
                  ? t("auth.submitLogin")
                  : t("auth.submitRegister")}
              </PixelButton>
            </form>
          </PixelCard>

          {/* Right Avatar & Quick Demo Box */}
          <div className="lg:col-span-5 space-y-5">
            <PixelCard tone="white" className="p-6">
              <div className="flex items-center gap-3.5 mb-4">
                <PixelAvatar avatarId={avatarId} size={56} />
                <div>
                  <h3 className="text-base font-bold text-ink">{t("auth.avatarSelect")}</h3>
                  <p className="text-sm text-ink-muted">1-bit character shown in your navbar</p>
                </div>
              </div>
              <div className="grid grid-cols-4 gap-2.5">
                {PIXEL_AVATARS.map((av) => (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => {
                      setStoredAvatarId(av.id);
                      onAvatarChange(av.id);
                    }}
                    className={`p-2 border-[1.5px] border-ink rounded-lg flex justify-center transition-all ${
                      avatarId === av.id
                        ? "bg-pastel-yellow shadow-pixel-sm"
                        : "bg-cream-50 hover:bg-cream-200"
                    }`}
                    title={av.label}
                  >
                    <PixelAvatar avatarId={av.id} size={36} />
                  </button>
                ))}
              </div>
            </PixelCard>

            <PixelCard tone="yellow" className="p-6">
              <div className="text-sm font-bold text-ink mb-3">
                Quick Sandbox Demo ({CHITKARA_CAMPUSES.find((c) => c.id === campusId)?.shortName})
              </div>
              <div className="flex flex-col gap-2.5">
                <PixelButton
                  variant="white"
                  size="sm"
                  onClick={() => onQuickDemo("kaustubh@siskanri.edu", campusId)}
                >
                  Student · kaustubh@siskanri.edu
                </PixelButton>
                <PixelButton
                  variant="white"
                  size="sm"
                  onClick={() => onQuickDemo("warden@siskanri.edu", campusId)}
                >
                  Warden · warden@siskanri.edu
                </PixelButton>
                <PixelButton
                  variant="white"
                  size="sm"
                  onClick={() => onQuickDemo("ramesh.staff@siskanri.edu", campusId)}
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
