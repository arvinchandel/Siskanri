import { Bell, LogOut, MapPin, Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";
import { getCampusConfig, type CampusId } from "../../data/campuses";
import type { UserResponse } from "../../api/types";
import { LanguageSwitcher } from "../common/LanguageSwitcher";
import { PixelAvatar } from "../ui/PixelAvatar";
import { PixelButton } from "../ui/PixelPrimitives";

interface TopNavbarProps {
  user: UserResponse | null;
  route: string;
  unreadCount: number;
  avatarId: string;
  activeCampusId: CampusId;
  onNavigate: (path: string) => void;
  onLogout: () => void;
  onOpenAvatarModal?: () => void;
}

export function TopNavbar({
  user,
  route,
  unreadCount,
  avatarId,
  activeCampusId,
  onNavigate,
  onLogout,
  onOpenAvatarModal
}: TopNavbarProps) {
  const { t } = useTranslation();
  const campus = getCampusConfig(activeCampusId);

  const navItems: Array<{ path: string; label: string }> = !user
    ? [{ path: "/", label: t("nav.home") }]
    : user.role === "STUDENT"
    ? [
        { path: "/nearby", label: t("nav.studentPortal") },
        { path: "/report", label: t("nav.reportIssue") },
        { path: "/my-reports", label: t("nav.myReports") }
      ]
    : user.role === "WARDEN"
    ? [{ path: "/triage", label: t("nav.wardenDesk") }]
    : [{ path: "/maintenance", label: t("nav.staffBoard") }];

  return (
    <header className="sticky top-2 z-40 max-w-7xl mx-auto px-3 sm:px-6 pt-2">
      <div className="bg-cream-200/95 backdrop-blur border-2 border-ink rounded-full shadow-pixel px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2">
        {/* Brand (Pixel Display Font reserved for logo) + Active Campus Pill */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate("/")}
            className="inline-flex items-center gap-2 font-display font-bold text-lg tracking-wide hover:opacity-80"
          >
            <span className="w-8 h-8 rounded-lg bg-skyhalftone border-2 border-ink flex items-center justify-center shadow-pixel-sm">
              <Sparkles className="w-4 h-4 text-pastel-yellow" />
            </span>
            <span>{t("app.brand")}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate(user ? "/profile" : "/login")}
            title={campus.name}
            className="hidden md:inline-flex items-center gap-1.5 bg-white border-[1.5px] border-ink rounded-full px-3 py-1 text-xs font-semibold text-ink shadow-pixel-sm hover:bg-pastel-yellow"
          >
            <MapPin className="w-3.5 h-3.5 text-skyhalftone" />
            <span>{campus.shortName}</span>
          </button>
        </div>

        {/* Clean Sans UI Navigation links */}
        <nav className="flex flex-wrap items-center gap-1 sm:gap-2">
          {navItems.map((item) => {
            const active = route === item.path;
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => onNavigate(item.path)}
                className={`px-3.5 py-1.5 rounded-full font-sans text-[14px] font-semibold border-[1.5px] transition-all ${
                  active
                    ? "bg-pastel-yellow border-ink shadow-pixel-sm text-ink"
                    : "border-transparent text-ink hover:border-ink hover:bg-white"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Right Utilities */}
        <div className="flex items-center gap-2">
          <LanguageSwitcher />

          {user ? (
            <>
              <button
                type="button"
                onClick={() => onNavigate("/notifications")}
                aria-label={t("nav.notifications")}
                className="relative p-2 bg-white border-[1.5px] border-ink rounded-full shadow-pixel-sm hover:bg-pastel-yellow transition-colors"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-pastel-coral text-white border border-ink rounded-full min-w-[18px] h-[18px] px-1 text-[11px] font-mono font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => (onOpenAvatarModal ? onOpenAvatarModal() : onNavigate("/profile"))}
                title={`${user.full_name} (${user.role})`}
                className="flex items-center gap-2 bg-white border-[1.5px] border-ink rounded-full pl-1 pr-3 py-0.5 shadow-pixel-sm hover:bg-cream-50"
              >
                <PixelAvatar avatarId={avatarId} size={30} />
                <span className="hidden sm:inline font-sans text-[14px] font-semibold truncate max-w-[110px]">
                  {user.full_name.split(" ")[0]}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate("/profile")}
                className={`hidden md:inline-block px-3 py-1.5 rounded-full font-sans text-[14px] font-semibold border-[1.5px] ${
                  route === "/profile"
                    ? "bg-pastel-blue border-ink"
                    : "bg-white border-ink hover:bg-pastel-yellow"
                }`}
              >
                {t("nav.profile")}
              </button>

              <button
                type="button"
                onClick={onLogout}
                title={t("nav.logout")}
                className="p-2 bg-white border-[1.5px] border-ink rounded-full shadow-pixel-sm hover:bg-pastel-coral hover:text-white transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <PixelButton variant="white" size="sm" onClick={() => onNavigate("/login")}>
                {t("nav.login")}
              </PixelButton>
              <PixelButton variant="yellow" size="sm" onClick={() => onNavigate("/register")}>
                {t("nav.register")}
              </PixelButton>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
