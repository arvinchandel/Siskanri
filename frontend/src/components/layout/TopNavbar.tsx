import { Bell, LogOut, MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { UserResponse } from "../../api/types";
import { getCampusConfig, type CampusId } from "../../data/campuses";
import { LanguageSwitcher } from "../common/LanguageSwitcher";
import { PixelAvatar } from "../ui/PixelAvatar";
import { SiskanriMark } from "../ui/SiskanriLogo";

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

interface NavItem {
  path: string;
  aliases?: string[];
  label: string;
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

  const navItems: NavItem[] =
    user?.role === "WARDEN"
      ? [
          {
            path: "/urgent-queue",
            aliases: ["/triage"],
            label: t("nav.urgentQueue", "Urgent Queue")
          },
          {
            path: "/warden/repeats",
            label: t("nav.repeatReports", "Repeat Reports")
          },
          {
            path: "/warden/rules",
            label: t("nav.priorityRules", "Priority Rules")
          },
          {
            path: "/warden/summary",
            label: t("nav.hostelSummary", "Hostel Summary")
          }
        ]
      : user?.role === "STAFF"
      ? [
          { path: "/maintenance", label: t("nav.staffBoard") },
          { path: "/notifications", label: t("nav.notifications") },
          { path: "/profile", label: t("nav.profile") }
        ]
      : [
          {
            path: user ? "/student-feed" : "/login",
            aliases: ["/nearby"],
            label: t("nav.studentPortal")
          },
          {
            path: user ? "/report-issue" : "/login",
            aliases: ["/report", "/student/report"],
            label: t("nav.reportIssue")
          },
          {
            path: user ? "/my-reports" : "/login",
            label: t("nav.myReports")
          }
        ];

  function isNavActive(item: NavItem): boolean {
    if (!user) return false;
    return route === item.path || Boolean(item.aliases?.includes(route));
  }

  return (
    <header className="sticky top-0 z-40 px-4 sm:px-6 pt-4">
      <div className="max-w-6xl mx-auto px-4 sm:px-5 h-16 rounded-xl bg-[#FAFAF7] border-2 border-[#141416] shadow-[4px_4px_0px_#141416] flex items-center justify-between gap-3">
        {/* Left: Emblem + Wordmark + Campus Pill */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate("/")}
            className="inline-flex items-center gap-2.5 text-left hover:opacity-85 transition-opacity"
          >
            <SiskanriMark size={30} withFrame />
            <div className="leading-none">
              <div className="font-display font-bold text-[17px] tracking-wide text-[#141416]">
                {t("app.brand")}
              </div>
              <div className="hidden sm:block font-mono text-[9px] tracking-[0.08em] text-[#52525B] uppercase mt-0.5">
                {t("app.tagline")}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate(user ? "/profile" : "/login")}
            title={campus.name}
            className="hidden md:inline-flex items-center gap-1.5 bg-white border-[1.5px] border-[#141416] rounded-full px-2.5 py-1 font-sans text-xs font-semibold text-[#141416] shadow-[2px_2px_0px_#141416] hover:bg-[#FACC15] transition-colors whitespace-nowrap"
          >
            <MapPin className="w-3.5 h-3.5 text-skyhalftone shrink-0" />
            <span>{campus.shortName}</span>
          </button>
        </div>

        {/* Center: Clean Role-Specific Navigation (Single Row Desktop) */}
        <nav className="hidden lg:flex items-center gap-2">
          {navItems.map((item) => {
            const active = isNavActive(item);
            return (
              <button
                key={item.path + item.label}
                type="button"
                onClick={() => onNavigate(item.path)}
                className={`tactile-btn font-sans text-[13px] whitespace-nowrap rounded-lg px-3 py-1.5 transition-all ${
                  active
                    ? "bg-[#FACC15] text-[#141416] font-bold border-[1.5px] border-[#141416] shadow-[2px_2px_0px_#141416]"
                    : "text-[#3F3F46] font-semibold hover:text-[#141416] hover:bg-[#F4F3EE]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Right: Language Dropdown + Notification Bell + Avatar + Logout */}
        <div className="flex items-center gap-2 shrink-0">
          <LanguageSwitcher />

          {user ? (
            <>
              <button
                type="button"
                onClick={() => onNavigate("/notifications")}
                aria-label={t("nav.notifications")}
                title={t("nav.notifications")}
                className={`relative w-8 h-8 rounded-lg border-[1.5px] border-[#141416] shadow-[2px_2px_0px_#141416] flex items-center justify-center transition-colors shrink-0 ${
                  route === "/notifications" ? "bg-[#FACC15]" : "bg-white hover:bg-[#FACC15]"
                }`}
              >
                <Bell className="w-4 h-4 text-[#141416]" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-[#141416] text-[#FACC15] border border-[#141416] rounded px-1 min-w-[16px] h-[16px] text-[10px] font-mono font-bold flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => (onOpenAvatarModal ? onOpenAvatarModal() : onNavigate("/profile"))}
                title={`${user.full_name} (${user.role})`}
                className={`inline-flex items-center gap-2 border-[1.5px] border-[#141416] rounded-lg pl-1 pr-2.5 py-0.5 shadow-[2px_2px_0px_#141416] transition-colors shrink-0 ${
                  route === "/profile" ? "bg-[#FACC15]" : "bg-white hover:bg-[#FAFAF7]"
                }`}
              >
                <PixelAvatar avatarId={avatarId} size={24} />
                <span className="hidden sm:inline font-sans text-xs font-semibold text-[#141416] whitespace-nowrap max-w-[90px] truncate">
                  {user.full_name.split(" ")[0]}
                </span>
              </button>

              <button
                type="button"
                onClick={onLogout}
                title={t("nav.logout")}
                aria-label={t("nav.logout")}
                className="w-8 h-8 rounded-lg bg-white border-[1.5px] border-[#141416] shadow-[2px_2px_0px_#141416] flex items-center justify-center hover:bg-pastel-coral hover:text-white transition-colors shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate("/login")}
                className="tactile-btn px-3 py-1.5 rounded-lg bg-white border-[1.5px] border-[#141416] shadow-[2px_2px_0px_#141416] font-sans text-xs font-semibold text-[#141416] whitespace-nowrap"
              >
                {t("nav.login")}
              </button>
              <button
                type="button"
                onClick={() => onNavigate("/register")}
                className="tactile-btn px-3 py-1.5 rounded-lg bg-[#FACC15] border-[1.5px] border-[#141416] shadow-[2px_2px_0px_#141416] font-sans text-xs font-bold text-[#141416] whitespace-nowrap"
              >
                {t("nav.register")}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Compact Mobile/Tablet Scrollable Sub-Nav for Signed-in Users */}
      {user && (
        <nav className="lg:hidden max-w-6xl mx-auto mt-2 flex items-center gap-2 overflow-x-auto pb-1">
          {navItems.map((item) => {
            const active = isNavActive(item);
            return (
              <button
                key={`mobile-${item.path}`}
                type="button"
                onClick={() => onNavigate(item.path)}
                className={`tactile-btn shrink-0 font-mono text-xs px-3 py-1.5 rounded-lg border-[1.5px] border-[#141416] whitespace-nowrap ${
                  active
                    ? "bg-[#FACC15] text-[#141416] font-bold shadow-[2px_2px_0px_#141416]"
                    : "bg-[#FAFAF7] text-[#3F3F46] font-semibold"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
