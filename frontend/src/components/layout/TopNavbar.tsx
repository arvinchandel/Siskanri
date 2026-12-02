import { Bell, LogOut, Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";
import { demoStore } from "../../api/demoStore";
import type { UserResponse } from "../../api/types";
import { LanguageSwitcher } from "../common/LanguageSwitcher";
import { PixelAvatar } from "../ui/PixelAvatar";
import { PixelButton } from "../ui/PixelPrimitives";

interface TopNavbarProps {
  user: UserResponse | null;
  route: string;
  unreadCount: number;
  avatarId: string;
  onNavigate: (path: string) => void;
  onLogout: () => void;
  onOpenAvatarModal?: () => void;
}

export function TopNavbar({
  user,
  route,
  unreadCount,
  avatarId,
  onNavigate,
  onLogout,
  onOpenAvatarModal
}: TopNavbarProps) {
  const { t } = useTranslation();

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
      <div className="bg-cream-200/95 backdrop-blur border-2 border-ink rounded-full shadow-pixel px-3 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2">
        {/* Brand */}
        <button
          type="button"
          onClick={() => onNavigate("/")}
          className="inline-flex items-center gap-2 font-display font-bold text-sm sm:text-base hover:opacity-80"
        >
          <span className="w-7 h-7 rounded-md bg-skyhalftone border-2 border-ink flex items-center justify-center shadow-pixel-sm">
            <Sparkles className="w-4 h-4 text-pastel-yellow" />
          </span>
          <span className="tracking-tight">{t("app.brand")}</span>
          {user && (
            <span className="hidden lg:inline-block text-[10px] bg-white border border-ink rounded px-1.5 py-0.5 font-mono">
              {demoStore.isEnabled() ? t("app.demoBadge") : t("app.liveBadge")}
            </span>
          )}
        </button>

        {/* Nav links */}
        <nav className="flex flex-wrap items-center gap-1 sm:gap-2">
          {navItems.map((item) => {
            const active = route === item.path;
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => onNavigate(item.path)}
                className={`px-3 py-1 rounded-full font-display text-xs sm:text-sm font-bold border-2 transition-all ${
                  active
                    ? "bg-pastel-yellow border-ink shadow-pixel-sm"
                    : "border-transparent hover:border-ink hover:bg-white"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Right utilities */}
        <div className="flex items-center gap-2">
          <LanguageSwitcher />

          {user ? (
            <>
              <button
                type="button"
                onClick={() => onNavigate("/notifications")}
                aria-label={t("nav.notifications")}
                className="relative p-1.5 bg-white border-2 border-ink rounded-full shadow-pixel-sm hover:bg-pastel-yellow transition-colors"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-pastel-coral text-white border border-ink rounded-full min-w-[18px] h-[18px] px-1 text-[10px] font-mono font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => (onOpenAvatarModal ? onOpenAvatarModal() : onNavigate("/profile"))}
                title={`${user.full_name} (${user.role})`}
                className="flex items-center gap-2 bg-white border-2 border-ink rounded-full pl-1 pr-2.5 py-0.5 shadow-pixel-sm hover:bg-cream-50"
              >
                <PixelAvatar avatarId={avatarId} size={28} />
                <span className="hidden sm:inline font-display text-xs font-bold truncate max-w-[110px]">
                  {user.full_name.split(" ")[0]}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate("/profile")}
                className={`hidden md:inline-block px-2.5 py-1 rounded-full font-display text-xs font-bold border-2 ${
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
                className="p-1.5 bg-white border-2 border-ink rounded-full shadow-pixel-sm hover:bg-pastel-coral hover:text-white transition-colors"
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
