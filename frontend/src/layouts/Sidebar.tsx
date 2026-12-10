
import { Link, NavLink, useNavigate } from "react-router-dom";
import { LogOut, UserRound, X } from "lucide-react";

import { Logo } from "@/components/common/Logo";
// import { CommonTooltip } from "@/components/common/ui/tooltip";
import { CommonTooltip } from "@/components/common/ui/tooltip";
import AuthenticatedImage from "@/components/common/AuthenticatedImage";


import { ROUTES } from "@/routes/routePaths";
import { removeToken } from "@/utils/token";
import { sidebarSections } from "./sidebarConfig";

export interface SidebarPermission {
  module: string;
  actions: Record<string, boolean | undefined>;
}

export type SidebarState = "expanded" | "rail" | "hidden";

export interface SidebarUser {
  name: string;
  role: string;
  email: string;
  avatarUrl?: string;
}

interface SidebarProps {
  state: SidebarState;
  overlay: boolean;
  onClose: () => void;
  onLogout?: () => void;
  user?: SidebarUser;
  permissions: SidebarPermission[];
  counts?: Record<string, number>;
}

export function Sidebar({
  state,
  overlay,
  onClose,
  onLogout,
  user,
  permissions,
  counts = {},
}: SidebarProps) {
  const navigate = useNavigate();

  const isRail = state === "rail";
  const allowedModules = new Set(
    permissions
      .filter((permission) => permission.actions?.view === true || permission.actions?.manage === true)
      .map((permission) => permission.module),
  );
  const visibleSections = sidebarSections
    .map((section) => ({ ...section, items: section.items.filter((item) => allowedModules.has(item.permissionKey)) }))
    .filter((section) => section.items.length > 0);
  const firstAllowedPath = visibleSections[0]?.items[0]?.to || ROUTES.app.dashboard;

  const handleLogout = () => {
    if (onLogout) {
      onLogout();
      return;
    }

    removeToken();
    navigate(ROUTES.auth.login, { replace: true });
  };

  return (
    <aside
      className="app-sidebar"
      data-state={state}
      data-overlay={overlay}
      aria-label="Main navigation"
    >
      {/* Brand */}
      <div className="app-sidebar__brand">
        <Link
          to={firstAllowedPath}
          className="app-sidebar__brand-link"
          aria-label="Go to dashboard"
        >
          <Logo showText={!isRail} />
        </Link>

        {overlay && (
          <button
            type="button"
            className="app-sidebar__close"
            onClick={onClose}
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav
        className="app-sidebar__nav"
        aria-label="Sidebar navigation"
      >
        {visibleSections.map((section) => (
          <div key={section.title} className="app-sidebar__group">
            <div className="app-sidebar__section">
              {section.title}
            </div>

            <div className="app-sidebar__items">
              {section.items.map(
                ({ permissionKey, label, to, icon: Icon, badge }) => {
                  const liveBadge = counts[permissionKey] ?? badge;
                  return (
                  <CommonTooltip
                    key={permissionKey}
                    content={label}
                    placement="right"
                    disabled={!isRail}
                  >
                    <NavLink
                      to={to}
                      onClick={overlay ? onClose : undefined}
                      aria-label={isRail ? label : undefined}
                      className={({ isActive }) =>
                        `app-nav__link${isActive ? " is-active" : ""}`
                      }
                    >
                      <span className="app-nav__icon">
                        <Icon size={19} strokeWidth={1.8} />
                      </span>

                      <span className="app-nav__label">
                        {label}
                      </span>

                      {liveBadge > 0 && (
                        <span
                          className="app-nav__badge"
                          aria-label={`${liveBadge} pending items`}
                        >
                          {liveBadge}
                        </span>
                      )}
                    </NavLink>
                  </CommonTooltip>
                  );
                }
              )}
            </div>
          </div>
        ))}
      </nav>

      {/* User profile */}
      <div className="app-sidebar__footer">
        <div className="app-sidebar__profile">
          <CommonTooltip
            content={user?.name || "Account"}
            placement="right"
            disabled={!isRail}
          >
            {/* <div className="app-sidebar__avatar">
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.name || "User avatar"}
                />
              ) : (
                <UserRound size={20} strokeWidth={1.8} />
              )}
            </div> */}
            <div className="app-sidebar__avatar">
              {user?.avatarUrl ? (
                <AuthenticatedImage
                  src={user.avatarUrl}
                  alt={user.name || "User avatar"}
                  refreshResources={["profile", "users"]}
                />
              ) : (
                <UserRound size={20} strokeWidth={1.8} />
              )}
            </div>
          </CommonTooltip>

          <div className="app-sidebar__user-details">
            <span className="app-sidebar__user-name">
              {user?.name || "Account"}
            </span>

            <span className="app-sidebar__user-email">
              {user?.email || ""}
            </span>
          </div>

          <CommonTooltip
            content="Logout"
            placement="right"
            disabled={!isRail}
          >
            <button
              type="button"
              className="app-sidebar__logout"
              onClick={handleLogout}
              aria-label="Logout"
            >
              <LogOut size={18} />
            </button>
          </CommonTooltip>
        </div>
      </div>
    </aside>
  );
}
