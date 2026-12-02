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
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [inspectIssueId, setInspectIssueId] = useState<number | null>(null);

  const { data: notifications = [] } = useNotificationsQuery(Boolean(user));
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  function navigate(path: string) {
    window.location.hash = `#${path}`;
    setRoute(path);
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

  function handleAuthSuccess(res: TokenResponse) {
    localStorage.setItem(TOKEN_STORAGE_KEY, res.access_token);
    setUser(res.user);
    navigate(defaultRouteForRole(res.user.role));
  }

  async function handleQuickDemo(email: string) {
    const res = demoStore.enable(email);
    handleAuthSuccess(res);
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
            onAvatarChange={setAvatarId}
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
            onAvatarChange={setAvatarId}
            onAuthSuccess={handleAuthSuccess}
            onQuickDemo={handleQuickDemo}
            onNavigate={navigate}
          />
        );
      }
      return (
        <LandingPage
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
          onOpenAvatarModal={() => setAvatarModalOpen(true)}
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
            activeTab="nearby"
            onNavigate={navigate}
            onInspect={setInspectIssueId}
          />
        );
      }
      return <WardenDashboardPage onInspect={setInspectIssueId} />;
    }

    if (user.role === "STAFF" || route === "/maintenance") {
      if (user.role !== "STAFF") {
        return (
          <StudentPortalPage
            user={user}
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
        onNavigate={navigate}
        onLogout={handleLogout}
        onOpenAvatarModal={() => setAvatarModalOpen(true)}
      />

      <StateLangConsentBanner />

      <main className="flex-1 pb-8">{renderView()}</main>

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
