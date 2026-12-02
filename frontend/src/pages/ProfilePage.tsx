import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, MapPin, Save } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { demoStore } from "../api/demoStore";
import { siskanriApi } from "../api/siskanriApi";
import type { UserResponse } from "../api/types";
import { LanguageSwitcher } from "../components/common/LanguageSwitcher";
import {
  PIXEL_AVATARS,
  PixelAvatar,
  setStoredAvatarId
} from "../components/ui/PixelAvatar";
import { PixelButton, PixelCard } from "../components/ui/PixelPrimitives";
import {
  CHITKARA_CAMPUSES,
  getCampusConfig,
  getHostelsForCampusAndGender,
  loadUserPrefs,
  saveUserPrefs,
  type CampusId,
  type GenderOption
} from "../data/campuses";

interface ProfilePageProps {
  user: UserResponse;
  avatarId: string;
  activeCampusId: CampusId;
  onAvatarChange: (id: string) => void;
  onCampusChange: (campusId: CampusId) => void;
  onUserUpdated: (updated: UserResponse) => void;
  onSwitchDemoRole: (email: string, campusId: CampusId) => Promise<void>;
  onLogout: () => void;
}

export function ProfilePage({
  user,
  avatarId,
  activeCampusId,
  onAvatarChange,
  onCampusChange,
  onUserUpdated,
  onSwitchDemoRole,
  onLogout
}: ProfilePageProps) {
  const { t } = useTranslation();
  const prefs = loadUserPrefs();

  const [fullName, setFullName] = useState(user.full_name);
  const [gender, setGender] = useState<GenderOption>(prefs.gender || "Male");
  const [campusId, setCampusId] = useState<CampusId>(activeCampusId || prefs.campusId);
  const matchingHostels = getHostelsForCampusAndGender(campusId, gender);

  const [hostelId, setHostelId] = useState<number>(() => {
    const candidate = prefs.hostelId || user.hostel_id;
    return matchingHostels.some((h) => h.id === candidate)
      ? candidate!
      : matchingHostels[0]?.id ?? 1;
  });
  const [floor, setFloor] = useState<number>(prefs.floor || 2);
  const [roomNumber, setRoomNumber] = useState(user.room_number || prefs.roomNumber || "A-204");
  const [savedNotice, setSavedNotice] = useState("");

  const { data: health } = useQuery({
    queryKey: ["health"],
    queryFn: () => siskanriApi.health().catch(() => ({ status: "offline" }))
  });

  // Rule: Automatically reset & repopulate matching Hostel list whenever Campus or Gender changes
  useEffect(() => {
    const nextList = getHostelsForCampusAndGender(campusId, gender);
    if (!nextList.some((h) => h.id === hostelId) && nextList[0]) {
      setHostelId(nextList[0].id);
    }
  }, [campusId, gender, hostelId]);

  const activeCampus = getCampusConfig(campusId);

  function handleSavePreferences(e: FormEvent) {
    e.preventDefault();
    const chosenHostel =
      matchingHostels.find((h) => h.id === hostelId) || matchingHostels[0];
    saveUserPrefs({
      campusId,
      gender,
      hostelId: chosenHostel?.id ?? hostelId,
      floor,
      roomNumber: roomNumber.trim(),
      fullName: fullName.trim() || user.full_name
    });
    onCampusChange(campusId);
    onUserUpdated({
      ...user,
      full_name: fullName.trim() || user.full_name,
      hostel_id: chosenHostel?.id ?? hostelId,
      block_id: chosenHostel?.blocks[0]?.id ?? user.block_id,
      room_number: roomNumber.trim() || null
    });
    setSavedNotice(
      `Saved profile for ${activeCampus.shortName} · ${chosenHostel?.name || "Hostel"}!`
    );
    setTimeout(() => setSavedNotice(""), 4000);
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
      <div>
        <span className="font-mono text-xs font-semibold uppercase text-skyhalftone">
          Account &amp; Campus Preferences
        </span>
        <h1 className="font-display text-3xl font-bold text-ink mt-1">
          Profile &amp; Settings
        </h1>
      </div>

      {/* 2-Column Responsive Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Card: Avatar Preview + Inline Picker Grid + Role & Active Campus Badge */}
        <PixelCard tone="cream" className="lg:col-span-5 space-y-6 p-6">
          <div className="flex items-center gap-4 border-b-2 border-ink pb-5">
            <PixelAvatar avatarId={avatarId} size={72} />
            <div className="space-y-1.5 min-w-0">
              <h2 className="font-display text-xl font-bold text-ink truncate">
                {fullName || user.full_name}
              </h2>
              <p className="font-mono text-xs text-ink-muted truncate">{user.email}</p>
              <div className="flex flex-wrap gap-2 pt-1">
                <span className="font-display text-xs font-bold uppercase bg-pastel-yellow border-[1.5px] border-ink px-2.5 py-0.5 rounded shadow-pixel-sm">
                  {user.role}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold bg-white border-[1.5px] border-ink px-2.5 py-0.5 rounded shadow-pixel-sm">
                  <MapPin className="w-3.5 h-3.5 text-skyhalftone" />
                  {activeCampus.shortName}
                </span>
              </div>
            </div>
          </div>

          {/* Inline Change Avatar Picker Grid */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-bold text-ink">Change Pixel Avatar</h3>
              <span className="text-xs text-ink-muted">Click any character</span>
            </div>
            <div className="grid grid-cols-4 gap-2.5">
              {PIXEL_AVATARS.map((av) => {
                const selected = avatarId === av.id;
                return (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => {
                      setStoredAvatarId(av.id);
                      onAvatarChange(av.id);
                    }}
                    title={av.label}
                    className={`flex flex-col items-center gap-1 p-2 border-[1.5px] border-ink rounded-lg transition-all ${
                      selected
                        ? "bg-pastel-yellow shadow-pixel-sm -translate-y-0.5"
                        : "bg-white hover:bg-cream-200"
                    }`}
                  >
                    <PixelAvatar avatarId={av.id} size={40} />
                    <span className="text-[11px] font-medium text-ink leading-tight text-center line-clamp-1">
                      {av.label.split(" ")[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* System / Sandbox Switcher */}
          <div className="border-t-2 border-ink pt-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-ink">Backend Mode</span>
              <span
                className={`font-mono text-xs font-bold border-[1.5px] border-ink rounded px-2.5 py-0.5 ${
                  demoStore.isEnabled()
                    ? "bg-pastel-yellow"
                    : health?.status === "ok"
                    ? "bg-pastel-mint"
                    : "bg-pastel-coral text-white"
                }`}
              >
                {demoStore.isEnabled()
                  ? "SANDBOX PREVIEW"
                  : health?.status === "ok"
                  ? "FASTAPI LIVE (:8000)"
                  : "OFFLINE"}
              </span>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-ink-muted uppercase tracking-wide">
                Switch Demo Role
              </div>
              <div className="flex flex-wrap gap-2">
                <PixelButton
                  variant="yellow"
                  size="sm"
                  onClick={() => onSwitchDemoRole("kaustubh@siskanri.edu", campusId)}
                >
                  Student
                </PixelButton>
                <PixelButton
                  variant="blue"
                  size="sm"
                  onClick={() => onSwitchDemoRole("warden@siskanri.edu", campusId)}
                >
                  Warden
                </PixelButton>
                <PixelButton
                  variant="mint"
                  size="sm"
                  onClick={() => onSwitchDemoRole("ramesh.staff@siskanri.edu", campusId)}
                >
                  Staff
                </PixelButton>
              </div>
            </div>

            <div className="pt-2">
              <PixelButton variant="coral" size="sm" onClick={onLogout}>
                {t("nav.logout")}
              </PixelButton>
            </div>
          </div>
        </PixelCard>

        {/* Right Card: Readable Account Details & Editable Preferences */}
        <PixelCard tone="white" className="lg:col-span-7 p-6">
          <div className="border-b-2 border-ink pb-4 mb-5">
            <h2 className="font-display text-xl font-bold text-ink">
              Resident Details &amp; Hostel Preferences
            </h2>
            <p className="text-[15px] text-ink-muted mt-1">
              Update your Chitkara campus, gender, and hostel assignment. Changes automatically
              scope issue reporting and nearby feeds.
            </p>
          </div>

          {savedNotice && (
            <div className="mb-5 bg-pastel-mint border-[1.5px] border-ink rounded-lg p-3 text-[15px] font-semibold text-ink flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              {savedNotice}
            </div>
          )}

          <form onSubmit={handleSavePreferences} className="space-y-5">
            <div>
              <label className="block text-[15px] font-semibold text-ink mb-1.5">
                Full Name
              </label>
              <input
                required
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="pixel-input"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[15px] font-semibold text-ink mb-1.5">
                  Gender
                </label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as GenderOption)}
                  className="pixel-input"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              </div>

              <div>
                <label className="block text-[15px] font-semibold text-ink mb-1.5">
                  Chitkara University Campus
                </label>
                <select
                  value={campusId}
                  onChange={(e) => setCampusId(e.target.value as CampusId)}
                  className="pixel-input"
                >
                  {CHITKARA_CAMPUSES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[15px] font-semibold text-ink mb-1.5">
                Hostel ({gender} · {activeCampus.shortName})
              </label>
              <select
                value={hostelId}
                onChange={(e) => setHostelId(Number(e.target.value))}
                className="pixel-input"
              >
                {matchingHostels.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[15px] font-semibold text-ink mb-1.5">
                  Floor
                </label>
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={floor}
                  onChange={(e) => setFloor(Number(e.target.value))}
                  className="pixel-input font-mono"
                />
              </div>

              <div>
                <label className="block text-[15px] font-semibold text-ink mb-1.5">
                  Room Number
                </label>
                <input
                  type="text"
                  value={roomNumber}
                  onChange={(e) => setRoomNumber(e.target.value)}
                  placeholder="A-204"
                  className="pixel-input font-mono"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 bg-cream-100 border-[1.5px] border-ink rounded-lg p-3.5">
              <div>
                <div className="text-[15px] font-semibold text-ink">Interface Language</div>
                <div className="text-sm text-ink-muted">
                  Switch between English and 9 Indian regional scripts
                </div>
              </div>
              <LanguageSwitcher />
            </div>

            <div className="pt-2 flex justify-end">
              <PixelButton type="submit" variant="yellow" size="lg">
                <Save className="w-4 h-4" />
                Save Changes
              </PixelButton>
            </div>
          </form>
        </PixelCard>
      </div>
    </div>
  );
}
