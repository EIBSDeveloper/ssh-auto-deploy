import {
  LayoutDashboard,
  ShoppingCart,
  QrCode,
  Wrench,
  ClipboardCheck,
  PackageCheck,
  ChartNoAxesColumn,
  Database,
  Users,
  Settings,
  type LucideIcon,
} from "lucide-react";

import sidebarModuleManifest from "@shared/sidebar-modules.json";
import { ROUTES } from "@/routes/routePaths";

export interface SidebarPermissionDefinition {
  key: string;
  name: string;
  description: string;
  category: string;
  section: string;
  sortOrder: number;
  superAdminOnly?: boolean;
}

export interface NavItem {
  permissionKey: string;
  label: string;
  to: string;
  icon: LucideIcon;
  badge?: number;
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

const sidebarUi: Record<string, { to: string; icon: LucideIcon; badge?: number }> = {
  dashboard: { to: ROUTES.app.dashboard, icon: LayoutDashboard },
  "purchase-orders": { to: ROUTES.app.purchaseOrders, icon: ShoppingCart },
  "qr-rework": { to: ROUTES.app.qrRework, icon: QrCode },
  "station-management": { to: ROUTES.app.stationManagement, icon: Wrench },
  "qa-inspection": { to: ROUTES.app.qaInspection, icon: ClipboardCheck },
  packing: { to: ROUTES.app.packingDispatch, icon: PackageCheck },
  reports: { to: ROUTES.app.reportsAnalytics, icon: ChartNoAxesColumn },
  "master-data": { to: ROUTES.app.masterData, icon: Database },
  "user-management": { to: ROUTES.app.usersRoles, icon: Users },
  settings: { to: ROUTES.app.settings, icon: Settings },
};

export const sidebarPermissionDefinitions = sidebarModuleManifest as SidebarPermissionDefinition[];

const grouped = new Map<string, NavItem[]>();
for (const module of sidebarPermissionDefinitions) {
  const ui = sidebarUi[module.key];
  if (!ui) {
    throw new Error(`Sidebar module "${module.key}" is missing its route/icon registration in sidebarConfig.ts.`);
  }
  const items = grouped.get(module.section) ?? [];
  items.push({ permissionKey: module.key, label: module.name, to: ui.to, icon: ui.icon, badge: ui.badge });
  grouped.set(module.section, items);
}

export const sidebarSections: NavSection[] = [...grouped.entries()].map(([title, items]) => ({
  title,
  items: items.sort((a, b) => {
    const left = sidebarPermissionDefinitions.find((module) => module.key === a.permissionKey)?.sortOrder ?? 0;
    const right = sidebarPermissionDefinitions.find((module) => module.key === b.permissionKey)?.sortOrder ?? 0;
    return left - right;
  }),
}));

export function getSidebarIcon(moduleKey: string): LucideIcon | undefined {
  return sidebarUi[moduleKey]?.icon;
}
