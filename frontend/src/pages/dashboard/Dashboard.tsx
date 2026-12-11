// app/dashboard/page.tsx
"use client";

import React, { useState } from "react";
import Tabs from "../../components/Tabs";
import IconLayoutGrid from "../../components/Icon/IconLayoutGrid";
import IconTarget from "../../components/Icon/IconTarget";
import IconOpenBook from "../../components/Icon/IconOpenBook";
import IconBriefCase from "../../components/Icon/IconBriefCase";
import IconUsers from "../../components/Icon/IconUsers";
import Overview from "./Overview";
import Marketing from "./Marketing";
import Academic from "./Academic";
import Placement from "./Placement";
import Teams from "./Teams";
import MonthPicker from "../../components/MonthPicker";
import { useAuth } from '../../hooks/useAuth';


export type TabItem = {
  id: string;
  label: string;
  icon: React.ReactNode;
};
export default function Dashboard() {
  const [activeTab, setActiveTab] = useState("overview");
  const [selectedMonth, setSelectedMonth] = useState<Date>(new Date());
  const { hasPermission, hasAnyPermission, getMenuActions } = useAuth();

const dashboardTabs: TabItem[] = [
  ...(hasPermission('dashboard.overview')
    ? [{ id: "overview", label: "Overview", icon: <IconLayoutGrid /> }]
    : []),
  ...(hasPermission('dashboard.marketing')
    ? [{ id: "marketing", label: "Marketing & Funnel", icon: <IconTarget /> }]
    : []),
  ...(hasPermission('dashboard.academic')
    ? [{ id: "academic", label: "Academic Ops", icon: <IconOpenBook /> }]
    : []),
  ...(hasPermission('dashboard.placement')
    ? [{ id: "placement", label: "Placement Talent", icon: <IconBriefCase /> }]
    : []),
  ...(hasPermission('dashboard.team')
    ? [{ id: "team", label: "Teams", icon: <IconUsers /> }]
    : []),
];

  return (
    <div className="p-2 space-y-6">
      <div className="bg-gradient-to-r from-[#020617] via-[#0F172B] to-[#F65F77]/70 rounded-lg p-6 text-white shadow-lg">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-pink-500 flex items-center justify-center text-white text-xl">
              ✨
            </div>
            <div>
              <h2 className="text-xl font-semibold">CEO Command Deck</h2>
              <p className="text-xs text-gray-300">
                ALL CENTERS COMMAND OVERVIEW
              </p>
            </div>
          </div>
          <div className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-medium">
            ● ACTIVE OPS
          </div>
        </div>
        <div className="flex justify-between">
          <Tabs
            tabs={dashboardTabs}
            defaultTab="overview"
            onChange={(tab) => setActiveTab(tab)}
          />
          <div>
            <MonthPicker
              value={selectedMonth}
              onChange={(date) => setSelectedMonth(date ?? new Date())}
            />
          </div>
        </div>
      </div>
      <div>

        {hasPermission('dashboard.overview') && activeTab === "overview" && (
          <Overview selectedMonth={selectedMonth} />
        )}

        {hasPermission('dashboard.marketing') && activeTab === "marketing" && (
          <Marketing selectedMonth={selectedMonth} />
        )}
         {hasPermission('dashboard.academic') && activeTab === "academic" && (
          <Academic selectedMonth={selectedMonth} />
        )}
         {hasPermission('dashboard.placement') && activeTab === "placement" && (
          <Placement selectedMonth={selectedMonth} />
        )}
          {hasPermission('dashboard.team') && activeTab === "team" && (
          <Teams selectedMonth={selectedMonth} />
        )}
      </div>
    </div>
  );
}
