import { MotionConfig } from "framer-motion";
import { useEffect, useState } from "react";
import { TOKEN_STORAGE_KEY } from "./api/client";
import { demoStore } from "./api/demoStore";
import { useNotificationsQuery } from "./api/hooks";
import { siskanriApi } from "./api/siskanriApi";
import type { TokenResponse, UserResponse, UserRole } from "./api/types";
import { IssueDetailDrawer } from "./components/common/IssueDetailDrawer";
import { StateLangConsentBanner } from "./components/common/LanguageSwitcher";
import { AskIrisWidget } from "./components/iris/AskIrisWidget";
import { IllustratedFooter } from "./components/layout/HalftoneSkyBanner";
import { TopNavbar } from "./components/layout/TopNavbar";
import { AvatarPickerModal, getStoredAvatarId } from "./components/ui/PixelAvatar";
import {
  ACTIVE_CAMPUS_STORAGE_KEY,
  loadUserPrefs,
  saveUserPrefs,
  type CampusId
} from "./data/campuses";
import { AuthPage } from "./pages/AuthPage";
import { LandingPage } from "./pages/LandingPage";
import { NotificationsPage } from "./pages/NotificationsPage";
import { ProfilePage } from "./pages/ProfilePage";
import { StaffTerminalPage } from "./pages/StaffTerminalPage";
import { StudentPortalPage, type ReportQrPrefill } from "./pages/StudentPortalPage";
import { WardenDashboardPage } from "./pages/WardenDashboardPage";

function defaultRouteForRole(role: UserRole): string {
  if (role === "WARDEN") return "/urgent-queue";
  if (role === "STAFF") return "/maintenance";
  return "/student-feed";
}

interface ParsedHash {
  path: string;
  query: URLSearchParams;
}

function parseHash(): ParsedHash {
  const raw = window.location.hash.replace(/^#/, "") || "/";
  const qIdx = raw.indexOf("?");
  if (qIdx === -1) {
    return { path: raw, query: new URLSearchParams() };
  }
  return {
    path: raw.slice(0, qIdx) || "/",
    query: new URLSearchParams(raw.slice(qIdx + 1))
  };
}

export default function App() {
  const [hashState, setHashState] = useState<ParsedHash>(parseHash);
  const route = hashState.path;

  const [user, setUser] = useState<UserResponse | null>(null);
  const [booting, setBooting] = useState(true);
  const [avatarId, setAvatarId] = useState<string>(getStoredAvatarId);
  const [activeCampusId, setActiveCampusId] = useState<CampusId>(() => {
    const qCampus = parseHash().query.get("campus")?.toLowerCase();
    if (qCampus === "hp" || qCampus === "baddi" || qCampus === "chitkara-hp") {
      return "chitkara-hp";
    }
    if (qCampus === "punjab" || qCampus === "rajpura" || qCampus === "chitkara-punjab") {
      return "chitkara-punjab";
    }
    const saved = localStorage.getItem(ACTIVE_CAMPUS_STORAGE_KEY) as CampusId | null;
    return saved === "chitkara-hp" ? "chitkara-hp" : loadUserPrefs().campusId;
  });
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [inspectIssueId, setInspectIssueId] = useState<number | null>(null);

  const { data: notifications = [] } = useNotificationsQuery(Boolean(user));
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  function navigate(path: string) {
    window.location.hash = `#${path}`;
    setHashState(parseHash());
  }

  function handleCampusChange(nextCampusId: CampusId) {
    setActiveCampusId(nextCampusId);
    const prev = loadUserPrefs();
    saveUserPrefs({ ...prev, campusId: nextCampusId });
  }

  useEffect(() => {
    const onHash = () => {
      const parsed = parseHash();
      setHashState(parsed);
      const qCampus = parsed.query.get("campus")?.toLowerCase();
      if (qCampus === "hp" || qCampus === "baddi" || qCampus === "chitkara-hp") {
        handleCampusChange("chitkara-hp");
      } else if (qCampus === "punjab" || qCampus === "rajpura" || qCampus === "chitkara-punjab") {
        handleCampusChange("chitkara-punjab");
      }
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    async function boot() {
      const token = localStorage.getItem(TOKEN_STORAGE_KEY);
      if (token || demoStore.isEnabled()) {
        try {
          const me = await siskanriApi.me();
          setUser(me);
        } catch {
          localStorage.removeItem(TOKEN_STORAGE_KEY);
          demoStore.disable();
        }
      }
      setBooting(false);
    }
    boot();
  }, []);

  function handleAuthSuccess(res: TokenResponse, campusId?: CampusId) {
    localStorage.setItem(TOKEN_STORAGE_KEY, res.access_token);
    if (campusId) handleCampusChange(campusId);
    setUser(res.user);
    // Keep student on QR / report route if they came from a direct link
    if (
      route === "/report" ||
      route === "/report-issue" ||
      route === "/student/report"
    ) {
      return;
    }
    navigate(defaultRouteForRole(res.user.role));
  }

  async function handleQuickDemo(email: string, campusId: CampusId = activeCampusId) {
    handleCampusChange(campusId);
    const res = demoStore.enable(email);
    handleAuthSuccess(res, campusId);
  }

  function handleLogout() {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    demoStore.disable();
    setUser(null);
    setInspectIssueId(null);
    navigate("/");
  }

  const qrPrefill: ReportQrPrefill | undefined =
    hashState.query.has("hostel") || hashState.query.has("floor") || hashState.query.has("campus")
      ? {
          campusParam: hashState.query.get("campus") || undefined,
          hostelParam: hashState.query.get("hostel") || undefined,
          floorParam: hashState.query.get("floor") ? Number(hashState.query.get("floor")) : undefined
        }
      : undefined;

  function renderView() {
    if (booting) {
      return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-12">
          <div className="pixel-card bg-white p-8 font-display text-center">
            INITIALIZING SISKANRI COMMAND CENTER...
          </div>
        </div>
      );
    }

    if (route === "/" || !user) {
      if (route === "/login") {
        return (
          <AuthPage
            mode="login"
            avatarId={avatarId}
            activeCampusId={activeCampusId}
            onAvatarChange={setAvatarId}
            onCampusChange={handleCampusChange}
            onAuthSuccess={handleAuthSuccess}
            onQuickDemo={handleQuickDemo}
            onNavigate={navigate}
          />
        );
      }
      if (route === "/register") {
        return (
          <AuthPage
            mode="register"
            avatarId={avatarId}
            activeCampusId={activeCampusId}
            onAvatarChange={setAvatarId}
            onCampusChange={handleCampusChange}
            onAuthSuccess={handleAuthSuccess}
            onQuickDemo={handleQuickDemo}
            onNavigate={navigate}
          />
        );
      }
      return (
        <LandingPage
          activeCampusId={activeCampusId}
          onNavigate={navigate}
          onQuickDemo={handleQuickDemo}
          currentUserRole={user?.role}
        />
      );
    }

    if (route === "/notifications") {
      return <NotificationsPage onInspect={setInspectIssueId} />;
    }

    if (route === "/profile") {
      return (
        <ProfilePage
          user={user}
          avatarId={avatarId}
          activeCampusId={activeCampusId}
          onAvatarChange={setAvatarId}
          onCampusChange={handleCampusChange}
          onUserUpdated={setUser}
          onSwitchDemoRole={handleQuickDemo}
          onLogout={handleLogout}
        />
      );
    }

    const isWardenRoute =
      route === "/triage" ||
      route === "/urgent-queue" ||
      route === "/warden/repeats" ||
      route === "/warden/rules" ||
      route === "/warden/summary";

    if (user.role === "WARDEN" || isWardenRoute) {
      if (user.role !== "WARDEN") {
        return (
          <StudentPortalPage
            user={user}
            activeCampusId={activeCampusId}
            activeTab="nearby"
            onNavigate={navigate}
            onInspect={setInspectIssueId}
          />
        );
      }
      const wardenSection =
        route === "/warden/repeats"
          ? "duplicates"
          : route === "/warden/rules"
          ? "weights"
          : route === "/warden/summary"
          ? "analytics"
          : "queue";
      return (
        <WardenDashboardPage
          activeCampusId={activeCampusId}
          section={wardenSection}
          onSectionChange={(sec) =>
            navigate(
              sec === "duplicates"
                ? "/warden/repeats"
                : sec === "weights"
                ? "/warden/rules"
                : sec === "analytics"
                ? "/warden/summary"
                : "/urgent-queue"
            )
          }
          onInspect={setInspectIssueId}
        />
      );
    }

    if (user.role === "STAFF" || route === "/maintenance") {
      if (user.role !== "STAFF") {
        return (
          <StudentPortalPage
            user={user}
            activeCampusId={activeCampusId}
            activeTab="nearby"
            onNavigate={navigate}
            onInspect={setInspectIssueId}
          />
        );
      }
      return <StaffTerminalPage onInspect={setInspectIssueId} />;
    }

    const tab =
      route === "/report" ||
      route === "/report-issue" ||
      route === "/student/report"
        ? "report"
        : route === "/my-reports"
        ? "my-reports"
        : "nearby";
    return (
      <StudentPortalPage
        user={user}
        activeCampusId={activeCampusId}
        activeTab={tab}
        qrPrefill={qrPrefill}
        onNavigate={navigate}
        onInspect={setInspectIssueId}
      />
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-pixel-grid text-ink">
      <StateLangConsentBanner />

      <TopNavbar
        user={user}
        route={route}
        unreadCount={unreadCount}
        avatarId={avatarId}
        activeCampusId={activeCampusId}
        onNavigate={navigate}
        onLogout={handleLogout}
        onOpenAvatarModal={() => setAvatarModalOpen(true)}
      />

      <main className="flex-1 pb-10">{renderView()}</main>

      <IllustratedFooter onNavigate={navigate} />

      <AskIrisWidget isGuest={!user} />

      <IssueDetailDrawer
        issueId={inspectIssueId}
        userRole={user?.role}
        onClose={() => setInspectIssueId(null)}
      />

      {avatarModalOpen && (
        <AvatarPickerModal
          selectedId={avatarId}
          onSelect={setAvatarId}
          onClose={() => setAvatarModalOpen(false)}
        />
      )}
      </div>
    </MotionConfig>
  );
}
