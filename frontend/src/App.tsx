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
import { StudentPortalPage } from "./pages/StudentPortalPage";
import { WardenDashboardPage } from "./pages/WardenDashboardPage";

function defaultRouteForRole(role: UserRole): string {
  if (role === "WARDEN") return "/triage";
  if (role === "STAFF") return "/maintenance";
  return "/nearby";
}

function parseHashRoute(): string {
  const raw = window.location.hash.replace(/^#/, "");
  return raw || "/";
}

export default function App() {
  const [route, setRoute] = useState<string>(parseHashRoute);
  const [user, setUser] = useState<UserResponse | null>(null);
  const [booting, setBooting] = useState(true);
  const [avatarId, setAvatarId] = useState<string>(getStoredAvatarId);
  const [activeCampusId, setActiveCampusId] = useState<CampusId>(() => {
    const saved = localStorage.getItem(ACTIVE_CAMPUS_STORAGE_KEY) as CampusId | null;
    return saved === "chitkara-hp" ? "chitkara-hp" : loadUserPrefs().campusId;
  });
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [inspectIssueId, setInspectIssueId] = useState<number | null>(null);

  const { data: notifications = [] } = useNotificationsQuery(Boolean(user));
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  function navigate(path: string) {
    window.location.hash = `#${path}`;
    setRoute(path);
  }

  function handleCampusChange(nextCampusId: CampusId) {
    setActiveCampusId(nextCampusId);
    const prev = loadUserPrefs();
    saveUserPrefs({ ...prev, campusId: nextCampusId });
  }

  useEffect(() => {
    const onHash = () => setRoute(parseHashRoute());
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

  function renderView() {
    if (booting) {
      return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-12">
          <div className="pixel-card bg-white p-8 font-semibold text-center">
            Initializing Siskanri Command Center...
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

    if (user.role === "WARDEN" || route === "/triage") {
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
      return (
        <WardenDashboardPage
          activeCampusId={activeCampusId}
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
      route === "/report" ? "report" : route === "/my-reports" ? "my-reports" : "nearby";
    return (
      <StudentPortalPage
        user={user}
        activeCampusId={activeCampusId}
        activeTab={tab}
        onNavigate={navigate}
        onInspect={setInspectIssueId}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-pixel-grid text-ink">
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

      <StateLangConsentBanner />

      <main className="flex-1 pb-10">{renderView()}</main>

      <IllustratedFooter onNavigate={navigate} />

      {user && <AskIrisWidget />}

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
  );
}
