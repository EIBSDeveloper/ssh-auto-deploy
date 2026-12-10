import type { ReactNode } from "react";
import { ShieldCheck } from "lucide-react";
import { getSidebarIcon } from "@/layouts/sidebarConfig";

// Permission labels/modules are API data. Reuse the sidebar's icon registry;
// this file intentionally does not maintain a second static module catalogue.
export function getModuleIcon(moduleKey: string): ReactNode {
  const Icon = getSidebarIcon(moduleKey) || ShieldCheck;
  return <Icon size={16} />;
}
