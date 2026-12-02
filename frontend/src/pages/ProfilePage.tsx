import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { demoStore } from "../api/demoStore";
import { useHostelsQuery } from "../api/hooks";
import { siskanriApi } from "../api/siskanriApi";
import type { UserResponse } from "../api/types";
import { LanguageSwitcher } from "../components/common/LanguageSwitcher";
import { PixelAvatar } from "../components/ui/PixelAvatar";
import { PixelButton, PixelCard } from "../components/ui/PixelPrimitives";

interface ProfilePageProps {
  user: UserResponse;
  avatarId: string;
  onOpenAvatarModal: () => void;
  onSwitchDemoRole: (email: string) => Promise<void>;
  onLogout: () => void;
}

export function ProfilePage({
  user,
  avatarId,
  onOpenAvatarModal,
  onSwitchDemoRole,
  onLogout
}: ProfilePageProps) {
  const { t } = useTranslation();
  const { data: hostels = [] } = useHostelsQuery();
  const { data: health } = useQuery({
    queryKey: ["health"],
    queryFn: () => siskanriApi.health().catch(() => ({ status: "offline" }))
  });

  const hostel = hostels.find((h) => h.id === user.hostel_id);
  const block = hostel?.blocks.find((b) => b.id === user.block_id);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 space-y-5">
      <h1 className="font-display text-2xl sm:text-3xl font-bold">
        PROFILE &amp; SYSTEM TELEMETRY
      </h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <PixelCard tone="cream" className="space-y-4">
          <div className="flex items-center gap-4 border-b-2 border-ink pb-4">
            <PixelAvatar avatarId={avatarId} size={64} />
            <div>
              <h2 className="font-display text-lg font-bold">{user.full_name}</h2>
              <p className="font-mono text-xs text-ink-muted">{user.email}</p>
              <button
                type="button"
                onClick={onOpenAvatarModal}
                className="font-display text-xs font-bold underline mt-1"
              >
                Change Pixel Avatar →
              </button>
            </div>
          </div>

          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-ink-muted">Role</span>
              <span className="font-display font-bold bg-pastel-yellow border border-ink px-2 py-0.5 rounded text-xs">
                {user.role}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-muted">Hostel / Block</span>
              <span className="font-mono font-semibold">
                {hostel?.name || "All Hostels"}
                {block ? ` · ${block.name}` : ""}
              </span>
            </div>
            {user.room_number && (
              <div className="flex justify-between">
                <span className="text-ink-muted">Room</span>
                <span className="font-mono font-bold">{user.room_number}</span>
              </div>
            )}
            <div className="flex justify-between items-center pt-1">
              <span className="text-ink-muted">Interface Language</span>
              <LanguageSwitcher />
            </div>
          </div>

          <PixelButton variant="coral" size="sm" onClick={onLogout}>
            {t("nav.logout")}
          </PixelButton>
        </PixelCard>

        <PixelCard tone="white" className="space-y-4">
          <h2 className="font-display text-lg font-bold">FASTAPI BACKEND CONNECTION</h2>
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-2 border-2 border-ink rounded px-3 py-1 font-display text-xs font-bold shadow-pixel-sm ${
                demoStore.isEnabled()
                  ? "bg-pastel-yellow"
                  : health?.status === "ok"
                  ? "bg-pastel-mint"
                  : "bg-pastel-coral text-white"
              }`}
            >
              {demoStore.isEnabled()
                ? "SANDBOX DEMO MODE ACTIVE"
                : health?.status === "ok"
                ? "FASTAPI CONNECTED (:8000)"
                : "BACKEND OFFLINE"}
            </span>
          </div>

          <div className="border-t-2 border-ink pt-3 space-y-2">
            <div className="font-display text-xs font-bold">SWITCH SANDBOX ROLE</div>
            <div className="flex flex-wrap gap-2">
              <PixelButton
                variant="yellow"
                size="sm"
                onClick={() => onSwitchDemoRole("kaustubh@siskanri.edu")}
              >
                Student
              </PixelButton>
              <PixelButton
                variant="blue"
                size="sm"
                onClick={() => onSwitchDemoRole("warden@siskanri.edu")}
              >
                Warden
              </PixelButton>
              <PixelButton
                variant="mint"
                size="sm"
                onClick={() => onSwitchDemoRole("ramesh.staff@siskanri.edu")}
              >
                Staff
              </PixelButton>
            </div>
          </div>
        </PixelCard>
      </div>
    </div>
  );
}
