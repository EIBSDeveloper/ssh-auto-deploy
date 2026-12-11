import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";

import PageLoader from "@/components/common/spinner-loader";
import { api } from "@/lib/api";
import { connectRealtime, reconnectRealtime } from "@/lib/realtime";
import { useBreakpoint } from "@/hooks/useBreakpoint";
import { Header } from "./Header";
import { Sidebar, type SidebarPermission, type SidebarState, type SidebarUser } from "./Sidebar";
import { sidebarSections } from "./sidebarConfig";

interface CurrentProfile {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    avatarUrl?: string;
    mustChangePassword?: boolean;
  };
  permissions: SidebarPermission[];
}

/**
 * Responsive shell and permission boundary.
 * The backend is authoritative; the sidebar and client route guard consume the
 * same permission snapshot returned from /auth/me. API middleware still checks
 * every operation independently.
 */
export function AppLayout() {
  const breakpoint = useBreakpoint();
  const { pathname } = useLocation();

  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [profile, setProfile] = useState<CurrentProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState("");
  const [sidebarCounts, setSidebarCounts] = useState<Record<string, number>>({});

  const loadProfile = useCallback(async () => {
    setProfileLoading(true);
    setProfileError("");
    try {
      const result = await api.get<CurrentProfile>("/auth/me");
      setProfile(result);
    } catch (error) {
      setProfile(null);
      setProfileError(error instanceof Error ? error.message : "Unable to load account permissions.");
    } finally {
      setProfileLoading(false);
    }
  }, []);

  const loadSidebarCounts = useCallback(async () => {
    try {
      const result = await api.get<Record<string, number>>("/sidebar/counts");
      setSidebarCounts(result || {});
    } catch {
      // Counts are supplementary UI data; permissioned routes remain authoritative.
    }
  }, []);

  useEffect(() => {
    void loadProfile();
    void loadSidebarCounts();
    const socket = connectRealtime();
    const onResourceChanged = (event: { resource?: string }) => {
      if (["roles", "users", "permissions"].includes(event.resource || "")) {
        void loadProfile();
        void loadSidebarCounts();
        // A user/role permission update changes authorized Socket.IO rooms.
        // Reconnect so the server re-evaluates current database grants.
        reconnectRealtime();
      }
      if (["work-orders", "qa-queue", "inspections", "packing-garments", "cartons"].includes(event.resource || "")) {
        void loadSidebarCounts();
      }
    };
    socket?.on("resource:changed", onResourceChanged);
    socket?.on("sidebar:refresh", loadSidebarCounts);
    const interval = window.setInterval(() => void loadSidebarCounts(), 30000);
    return () => {
      socket?.off("resource:changed", onResourceChanged);
      socket?.off("sidebar:refresh", loadSidebarCounts);
      window.clearInterval(interval);
    };
  }, [loadProfile, loadSidebarCounts]);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname, breakpoint]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  const overlay = breakpoint !== "desktop" && drawerOpen;
  useEffect(() => {
    document.body.classList.toggle("no-scroll", overlay);
    return () => document.body.classList.remove("no-scroll");
  }, [overlay]);

  let sidebarState: SidebarState;
  let mainOffset: "full" | "rail" | "none";
  if (breakpoint === "desktop") {
    sidebarState = collapsed ? "rail" : "expanded";
    mainOffset = collapsed ? "rail" : "full";
  } else if (breakpoint === "tablet") {
    sidebarState = drawerOpen ? "expanded" : "rail";
    mainOffset = "rail";
  } else {
    sidebarState = drawerOpen ? "expanded" : "hidden";
    mainOffset = "none";
  }

  const handleToggle = () => {
    if (breakpoint === "desktop") setCollapsed((value) => !value);
    else setDrawerOpen((value) => !value);
  };

  const availableItems = useMemo(() => {
    const grants = new Map<string, Record<string, boolean | undefined>>(
      (profile?.permissions || []).map((permission) => [permission.module, permission.actions]),
    );
    return sidebarSections.flatMap((section) => section.items).filter((item) => {
      const actions = grants.get(item.permissionKey);
      return actions?.view === true || actions?.manage === true;
    });
  }, [profile]);

  const routeItem = sidebarSections
    .flatMap((section) => section.items)
    .filter((item) => pathname === item.to || pathname.startsWith(`${item.to}/`))
    .sort((a, b) => b.to.length - a.to.length)[0];
  const routeAllowed = !routeItem || availableItems.some((item) => item.permissionKey === routeItem.permissionKey);

  if (profileLoading) return <PageLoader />;
  if (profileError || !profile) {
    const handleSignIn = () => {
      window.location.assign("/login");
    };

    return (
      <div
        role="alert"
        style={{
          minHeight: "100vh",
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "32px 20px",
          boxSizing: "border-box",
          background:
            "radial-gradient(circle at 15% 10%, rgba(30, 64, 175, 0.08), transparent 32%), linear-gradient(135deg, #f6f8fc 0%, #eef2f7 100%)",
          color: "#10233f",
          fontFamily:
            "Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: 760,
            position: "relative",
            overflow: "hidden",
            border: "1px solid #e1e7ef",
            borderRadius: 24,
            background: "rgba(255, 255, 255, 0.96)",
            boxShadow:
              "0 24px 70px rgba(15, 35, 63, 0.12), 0 4px 18px rgba(15, 35, 63, 0.05)",
          }}
        >
          <div
            style={{
              height: 7,
              background:
                "linear-gradient(90deg, #0f2747 0%, #173d69 48%, #2563eb 100%)",
            }}
          />

          <div
            style={{
              position: "absolute",
              width: 260,
              height: 260,
              borderRadius: "50%",
              background: "rgba(37, 99, 235, 0.06)",
              right: -130,
              top: -130,
              pointerEvents: "none",
            }}
          />

          <div
            style={{
              position: "absolute",
              width: 180,
              height: 180,
              borderRadius: "50%",
              background: "rgba(15, 39, 71, 0.04)",
              left: -90,
              bottom: -100,
              pointerEvents: "none",
            }}
          />

          <div style={{ padding: "44px 46px 40px", position: "relative" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
                marginBottom: 34,
              }}
            >
              <div
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: 14,
                  display: "grid",
                  placeItems: "center",
                  background: "#102b4c",
                  color: "#ffffff",
                  fontSize: 18,
                  fontWeight: 800,
                  letterSpacing: "-0.04em",
                  boxShadow: "0 8px 22px rgba(16, 43, 76, 0.22)",
                }}
              >
                PA
              </div>

              <div>
                <div
                  style={{
                    fontSize: 15,
                    lineHeight: 1.2,
                    fontWeight: 800,
                    color: "#102b4c",
                    letterSpacing: "-0.01em",
                  }}
                >
                  Penguin Apparel RMS
                </div>
                <div
                  style={{
                    marginTop: 4,
                    fontSize: 12,
                    color: "#7b8797",
                    fontWeight: 500,
                  }}
                >
                  Production Management System
                </div>
              </div>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "auto minmax(0, 1fr)",
                gap: 24,
                alignItems: "start",
              }}
            >
              <div
                style={{
                  width: 58,
                  height: 58,
                  borderRadius: 18,
                  display: "grid",
                  placeItems: "center",
                  background: "#eef4ff",
                  border: "1px solid #d9e6ff",
                  color: "#2459a6",
                  fontSize: 25,
                  fontWeight: 700,
                }}
                aria-hidden="true"
              >
                !
              </div>

              <div>
                <h1
                  style={{
                    margin: 0,
                    fontSize: "clamp(24px, 4vw, 34px)",
                    lineHeight: 1.15,
                    letterSpacing: "-0.035em",
                    fontWeight: 800,
                    color: "#10233f",
                  }}
                >
                  Unable to load your access profile
                </h1>

                <p
                  style={{
                    margin: "12px 0 0",
                    maxWidth: 580,
                    fontSize: 15,
                    lineHeight: 1.7,
                    color: "#657286",
                  }}
                >
                  Your session may have expired or your access profile could not
                  be verified. Sign in again to securely refresh your permissions.
                </p>

                <div
                  style={{
                    marginTop: 20,
                    padding: "13px 15px",
                    borderRadius: 12,
                    border: "1px solid #e7ebf1",
                    background: "#f8fafc",
                    color: "#687588",
                    fontSize: 12,
                    lineHeight: 1.55,
                  }}
                >
                  <strong style={{ color: "#34445a" }}>Access status:</strong>{" "}
                  {profileError || "Your session could not be verified."}
                </div>

                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 12,
                    marginTop: 26,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => void loadProfile()}
                    style={{
                      minHeight: 44,
                      padding: "0 18px",
                      borderRadius: 10,
                      border: "1px solid #d9e1eb",
                      background: "#ffffff",
                      color: "#173657",
                      fontSize: 14,
                      fontWeight: 700,
                      cursor: "pointer",
                      boxShadow: "0 2px 6px rgba(15, 35, 63, 0.04)",
                    }}
                  >
                    Retry access
                  </button>

                  <button
                    type="button"
                    onClick={handleSignIn}
                    style={{
                      minHeight: 44,
                      padding: "0 20px",
                      borderRadius: 10,
                      border: "1px solid #102b4c",
                      background: "#102b4c",
                      color: "#ffffff",
                      fontSize: 14,
                      fontWeight: 700,
                      cursor: "pointer",
                      boxShadow: "0 8px 18px rgba(16, 43, 76, 0.18)",
                    }}
                  >
                    Sign in again
                  </button>
                </div>
              </div>
            </div>

            <div
              style={{
                marginTop: 34,
                paddingTop: 18,
                borderTop: "1px solid #edf0f4",
                display: "flex",
                justifyContent: "space-between",
                gap: 16,
                flexWrap: "wrap",
                color: "#8a95a5",
                fontSize: 11,
                fontWeight: 500,
              }}
            >
              <span>Secure access • Permission controlled</span>
              <span>Penguin Apparel RMS</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!routeAllowed) {
    const fallbackPath = availableItems[0]?.to;
    return fallbackPath ? <Navigate to={fallbackPath} replace /> : (
      <div className="app-content" role="alert" style={{ padding: 32 }}>
        <h2>No application modules assigned</h2>
        <p>Your account does not currently have access to any RMS module. Contact the Super Admin.</p>
      </div>
    );
  }

  const sidebarUser: SidebarUser = {
    name: profile.user.name,
    email: profile.user.email,
    role: profile.user.role,
    avatarUrl: profile.user.avatarUrl,
  };

  return (
    <div className="app-shell">
      <Sidebar
        state={sidebarState}
        overlay={overlay}
        onClose={() => setDrawerOpen(false)}
        user={sidebarUser}
        permissions={profile.permissions}
        counts={sidebarCounts}
      />

      {overlay && (
        <div className="app-backdrop" onClick={() => setDrawerOpen(false)} aria-hidden="true" />
      )}

      <div className="app-main" data-offset={mainOffset}>
        <Header onToggleSidebar={handleToggle} showLogo={breakpoint === "mobile"} />
        <main className="app-content">
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
