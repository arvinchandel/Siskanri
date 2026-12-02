import React, { useEffect, useState } from "react";
import { api } from "./api.js";
import LiquidCursor from "./physics/LiquidCursor.jsx";
import { LiquidCard, MomentumButton } from "./physics/InteractivePrimitives.jsx";
import LandingPage from "./pages/LandingPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import NotificationsPage from "./pages/NotificationsPage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import StudentPortal from "./components/StudentPortal.jsx";
import WardenPortal from "./components/WardenPortal.jsx";
import StaffPortal from "./components/StaffPortal.jsx";
import IssueDrawer from "./components/IssueDrawer.jsx";

function defaultRouteForRole(role) {
  if (role === "WARDEN") return "/triage";
  if (role === "STAFF") return "/maintenance";
  return "/nearby";
}

function parseHashRoute() {
  const raw = window.location.hash.replace(/^#/, "");
  return raw || "/";
}

export default function App() {
  const [route, setRoute] = useState(parseHashRoute);
  const [user, setUser] = useState(null);
  const [hostels, setHostels] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [loading, setLoading] = useState(true);

  function navigate(path) {
    window.location.hash = `#${path}`;
    setRoute(path);
  }

  useEffect(() => {
    const onHashChange = () => setRoute(parseHashRoute());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    async function boot() {
      api.syncDemoUserFromStorage();
      try {
        const h = await api.hostels();
        setHostels(h);
      } catch {
        setHostels([]);
      }
      const token = localStorage.getItem("siskanri_token");
      if (token || api.isDemoMode()) {
        try {
          const me = await api.me();
          setUser(me);
        } catch {
          localStorage.removeItem("siskanri_token");
          api.disableDemoMode();
        }
      }
      setLoading(false);
    }
    boot();
  }, []);

  useEffect(() => {
    if (!user) return;
    api.notifications().then(setNotifications).catch(() => setNotifications([]));
  }, [user]);

  async function handleAuthSuccess(authResp) {
    localStorage.setItem("siskanri_token", authResp.access_token);
    setUser(authResp.user);
    try {
      const h = await api.hostels();
      setHostels(h);
    } catch {
      /* ignore */
    }
    navigate(defaultRouteForRole(authResp.user.role));
  }

  function handleLogout() {
    localStorage.removeItem("siskanri_token");
    api.disableDemoMode();
    setUser(null);
    setNotifications([]);
    setSelectedIssue(null);
    navigate("/");
  }

  async function switchDemoRole(email) {
    const res = api.enableDemoMode(email);
    await handleAuthSuccess(res);
  }

  async function openInspector(issueId) {
    try {
      const detail = await api.issueDetail(issueId);
      setSelectedIssue(detail);
    } catch {
      /* ignore */
    }
  }

  async function markNotifRead(id) {
    await api.markRead(id);
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );
  }

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  function renderNavLinks() {
    if (!user) return null;
    const links =
      user.role === "STUDENT"
        ? [
            { path: "/nearby", label: "Nearby Issues" },
            { path: "/report", label: "+ Report Issue" },
            { path: "/my-issues", label: "My Issues & Verify" }
          ]
        : user.role === "WARDEN"
        ? [
            { path: "/triage", label: "Priority Queue" },
            { path: "/duplicates", label: "Duplicate Review" },
            { path: "/analytics", label: "Analytics & Weights" }
          ]
        : [{ path: "/maintenance", label: "Assigned Tickets" }];

    return (
      <aside className="sidebar-nav">
        <div className="nav-section-label">{user.role} WORKSPACE</div>
        {links.map((item) => (
          <button
            key={item.path}
            className={`nav-link ${route === item.path ? "active" : ""}`}
            onClick={() => navigate(item.path)}
          >
            <span>{item.label}</span>
          </button>
        ))}

        <div className="nav-section-label">ACCOUNT</div>
        <button
          className={`nav-link ${route === "/notifications" ? "active" : ""}`}
          onClick={() => navigate("/notifications")}
        >
          <span>Notifications</span>
          {unreadCount > 0 && <span className="nav-count">{unreadCount}</span>}
        </button>
        <button
          className={`nav-link ${route === "/profile" ? "active" : ""}`}
          onClick={() => navigate("/profile")}
        >
          <span>Profile & Status</span>
        </button>
      </aside>
    );
  }

  function renderAuthedView() {
    if (route === "/notifications") {
      return (
        <NotificationsPage
          notifications={notifications}
          onMarkRead={markNotifRead}
          onInspect={openInspector}
        />
      );
    }
    if (route === "/profile") {
      return (
        <ProfilePage
          user={user}
          hostels={hostels}
          onSwitchDemoRole={switchDemoRole}
          onLogout={handleLogout}
        />
      );
    }

    if (user.role === "STUDENT") {
      const page =
        route === "/report"
          ? "report"
          : route === "/my-issues"
          ? "my-issues"
          : "nearby";
      return (
        <StudentPortal
          user={user}
          hostels={hostels}
          activePage={page}
          onNavigate={navigate}
          onInspect={openInspector}
        />
      );
    }

    if (user.role === "WARDEN") {
      const page =
        route === "/duplicates"
          ? "duplicates"
          : route === "/analytics"
          ? "analytics"
          : "triage";
      return <WardenPortal activePage={page} onInspect={openInspector} />;
    }

    return <StaffPortal onInspect={openInspector} />;
  }

  return (
    <>
      <LiquidCursor />
      <div className="ambient-canvas" aria-hidden="true">
        <div className="ambient-grid" />
        <div className="ambient-orb one" />
        <div className="ambient-orb two" />
      </div>

      <div className="app-shell">
        <header className="topbar">
          <div
            className="brand-wrap is-clickable"
            onClick={() =>
              navigate(user ? defaultRouteForRole(user.role) : "/")
            }
          >
            <div className="brand-mark">SK</div>
            <div>
              <div className="brand-title">
                SISKANRI
                {api.isDemoMode() && (
                  <span className="status-pill AWAITING_VERIFICATION">
                    <span className="status-dot" />
                    UI PREVIEW MODE
                  </span>
                )}
              </div>
              <div className="brand-sub">
                One Platform · Multiple Hostels · Verified Solutions
              </div>
            </div>
          </div>

          {!user ? (
            <div className="row">
              <MomentumButton variant="ghost" onClick={() => navigate("/login")}>
                Sign In
              </MomentumButton>
              <MomentumButton variant="secondary" onClick={() => navigate("/register")}>
                Register
              </MomentumButton>
              <MomentumButton
                variant="primary"
                onClick={() => switchDemoRole("kaustubh@siskanri.edu")}
              >
                ✦ Preview UI
              </MomentumButton>
            </div>
          ) : (
            <div className="row">
              <span className="status-pill RESOLVED">
                <span className="status-dot" />
                {user.role}
              </span>
              <span className="muted">{user.full_name}</span>
              <MomentumButton
                variant="secondary"
                onClick={() => navigate("/notifications")}
              >
                Alerts ({unreadCount})
              </MomentumButton>
              <MomentumButton variant="ghost" onClick={handleLogout}>
                Logout
              </MomentumButton>
            </div>
          )}
        </header>

        {loading ? (
          <div className="container">
            <LiquidCard>
              <p className="muted">Initializing Siskanri workspace...</p>
            </LiquidCard>
          </div>
        ) : !user ? (
          route === "/login" ? (
            <LoginPage onNavigate={navigate} onAuthSuccess={handleAuthSuccess} />
          ) : route === "/register" ? (
            <RegisterPage
              hostels={hostels}
              onNavigate={navigate}
              onAuthSuccess={handleAuthSuccess}
            />
          ) : (
            <LandingPage
              onNavigate={navigate}
              onPreviewRole={switchDemoRole}
            />
          )
        ) : (
          <div className="workspace-layout">
            {renderNavLinks()}
            <main>{renderAuthedView()}</main>
          </div>
        )}
      </div>

      <IssueDrawer
        issue={selectedIssue}
        onClose={() => setSelectedIssue(null)}
      />
    </>
  );
}
