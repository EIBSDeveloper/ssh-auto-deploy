"use client";

import React, { useState, useEffect } from "react";
import IconUsers from "../../components/Icon/IconUsers";
import IconAcademicCap from "../../components/Icon/IconAcademicCap";
import IconTarget from "../../components/Icon/IconTarget";
import IconOpenBook from "../../components/Icon/IconOpenBook";
import IconCashBanknotes from "../../components/Icon/IconCashBanknotes";
import IconTrendingUp from "../../components/Icon/IconTrendingUp";
import IconPulse from "../../components/Icon/IconPulse";
import IconAward from "../../components/Icon/IconAward";
import IconCaretRight from "../../components/Icon/IconCaretRight";
import IconUser from "../../components/Icon/IconUser";
import IconBuilding from "../../components/Icon/IconBuilding";
import IconBriefCase from "../../components/Icon/IconBriefCase";
import IconLock from "../../components/Icon/IconLock";
import IconBookmark from "../../components/Icon/IconBookmark";
import IconBook from "../../components/Icon/IconBook";
import IconCash from "../../components/Icon/IconCash"; // Import this
import IconExpense from "../../components/Icon/IconExpense"; // Import this
import IconMonitorDollar from "../../components/Icon/IconMonitorDollar"; // Import this
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import api from "../../api/axios";
import {
  SkeletonCard,
  SkeletonChart,
  SkeletonAttendance,
  SkeletonList,
  SkeletonTable,
} from "../../components/Skeleton/Skeleton";

interface OverviewProps {
  selectedMonth: Date;
}

export default function OverviewDashboard({ selectedMonth }: OverviewProps) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboardData = async () => {
    setLoading(true);
    setError(null);
    try {
      const year = selectedMonth.getFullYear();
      const month = selectedMonth.getMonth() + 1;

      const response = await api.get("/dashboard/overview", {
        params: { year, month },
      });

      if (response.data.success) {
        setData(response.data.data);
      } else {
        setError("Failed to fetch dashboard data");
      }
    } catch (err: any) {
      setError(err.response?.data?.message || "Error loading dashboard");
      console.error("Dashboard fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [selectedMonth]);

  const formatCurrency = (amount: number) => {
    if (amount >= 100000) {
      return `₹${(amount / 100000).toFixed(1)}L`;
    } else if (amount >= 1000) {
      return `₹${(amount / 1000).toFixed(1)}k`;
    }
    return `₹${amount}`;
  };

  const formatGrowth = (growth: number) => {
    return growth >= 0 ? `+${growth}%` : `${growth}%`;
  };

  const getGrowthColor = (growth: number) => {
    return growth >= 0 ? "text-green-600 bg-green-100" : "text-red-600 bg-red-100";
  };

  if (error) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <p className="text-red-500 mb-2">⚠️ {error}</p>
          <button
            onClick={fetchDashboardData}
            className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const cardConfigs = [
    {
      title: "TOTAL SOURCED LEADS",
      value: data?.cards?.total_leads?.current ?? 0,
      sub: "Lifetime prospects logged",
      icon: <IconUsers />,
      iconBg: "bg-blue-100 text-blue-600",
      color: "text-blue-600",
      growth: formatGrowth(data?.cards?.total_leads?.growth ?? 0),
    },
    {
      title: "ACTIVE ENROLLED STUDENTS",
      value: data?.cards?.active_students?.current ?? 0,
      sub: "Active cohort tracking",
      icon: <IconAcademicCap />,
      iconBg: "bg-pink-100 text-pink-600",
      color: "text-pink-600",
      growth: formatGrowth(data?.cards?.active_students?.growth ?? 0),
    },
    {
      title: "FUNNEL CONVERSION",
      value: `${data?.cards?.conversion_rate?.current ?? 0}%`,
      sub: "Lead-to-student ratio",
      icon: <IconTarget />,
      iconBg: "bg-purple-100 text-purple-600",
      color: "text-purple-600",
      growth: formatGrowth(data?.cards?.conversion_rate?.growth ?? 0),
    },
    {
      title: "ONGOING BATCHES",
      value: data?.cards?.ongoing_batches?.current ?? 0,
      sub: "Total running modules",
      icon: <IconBook />,
      iconBg: "bg-indigo-100 text-indigo-600",
      color: "text-indigo-600",
      growth: formatGrowth(data?.cards?.ongoing_batches?.growth ?? 0),
    },
    {
      title: "NEW BATCHES",
      value: data?.cards?.new_batches?.current ?? 0,
      sub: "New batches started",
      icon: <IconBookmark />,
      iconBg: "bg-yellow-100 text-yellow-600",
      color: "text-yellow-600",
      growth: formatGrowth(data?.cards?.new_batches?.growth ?? 0),
    },
    {
      title: "COMPLETED BATCHES",
      value: data?.cards?.completed_batches?.current ?? 0,
      sub: "Total completed batches",
      icon: <IconOpenBook />,
      iconBg: "bg-orange-100 text-orange-600",
      color: "text-orange-600",
      growth: formatGrowth(data?.cards?.completed_batches?.growth ?? 0),
    },
    {
      title: "SALES REVENUE COLLECTED",
      value: formatCurrency(data?.cards?.sales_revenue?.current ?? 0),
      sub: "Total receipts audited",
      icon: <IconUser />,
      iconBg: "bg-rose-100 text-rose-600",
      color: "text-rose-600",
      growth: formatGrowth(data?.cards?.sales_revenue?.growth ?? 0),
    },
    {
      title: "TUITION REVENUE COLLECTED",
      value: formatCurrency(data?.cards?.tuition_revenue?.current ?? 0),
      sub: "Total receipts audited",
      icon: <IconCashBanknotes />,
      iconBg: "bg-emerald-100 text-emerald-600",
      color: "text-emerald-600",
      growth: formatGrowth(data?.cards?.tuition_revenue?.growth ?? 0),
    },
  ];

  // New financial cards
  const financialCards = [
    {
      title: "TOTAL REVENUE",
      value: formatCurrency(data?.cards?.total_revenue?.current ?? 0),
      sub: "Total revenue overall",
      color: "text-cyan-600",
      icon: <IconCash />,
      iconBg: "bg-cyan-100 text-cyan-600",
      growth: formatGrowth(data?.cards?.total_revenue?.growth ?? 0),
    },
    {
      title: "TOTAL EXPENSE",
      value: formatCurrency(data?.cards?.total_expense?.current ?? 0),
      sub: "Total expense monthly",
      color: "text-sky-600",
      icon: <IconExpense />,
      iconBg: "bg-sky-100 text-sky-600",
      growth: formatGrowth(data?.cards?.total_expense?.growth ?? 0),
    },
    {
      title: "NET PROFIT",
      value: formatCurrency(data?.cards?.net_profit?.current ?? 0),
      sub: "Net profit value",
      color: "text-amber-600",
      icon: <IconMonitorDollar />,
      iconBg: "bg-amber-100 text-amber-600",
      growth: formatGrowth(data?.cards?.net_profit?.growth ?? 0),
    },
  ];

  return (
    <div className="space-y-3">
      {/* Cards Grid - First Row (8 cards) */}
      <div className="grid grid-cols-4 gap-4">
        {loading
          ? [...Array(8)].map((_, i) => <SkeletonCard key={i} />)
          : cardConfigs.map((card, i) => (
              <div
                key={i}
                className="bg-white p-4 rounded-lg shadow-sm border flex flex-col gap-3"
              >
                <div className="flex justify-between items-center">
                  <div className={`p-2 rounded-lg ${card.iconBg}`}>
                    <div className="text-lg">{card.icon}</div>
                  </div>
                  <div
                    className={`flex items-center gap-1 text-xs px-2 py-1 rounded-full ${getGrowthColor(
                      (data?.cards?.[
                        Object.keys(data.cards || {})[i]
                      ]?.growth) ?? 0
                    )}`}
                  >
                    <IconTrendingUp className="text-xs" />
                    {card.growth}
                  </div>
                </div>
                <div>
                  <p className="text-xs text-gray-600 font-semibold">
                    {card.title}
                  </p>
                  <h3 className={`text-xl font-bold ${card.color}`}>
                    {card.value}
                  </h3>
                  <p className="text-xs text-gray-500">{card.sub}</p>
                </div>
              </div>
            ))}
      </div>

      {/* Financial Cards Row (3 cards) */}
      <div className="grid grid-cols-3 gap-4">
        {loading
          ? [...Array(3)].map((_, i) => <SkeletonCard key={i} />)
          : financialCards.map((card, i) => (
              <div
                key={i}
                className="bg-white p-4 rounded-lg shadow-sm border flex flex-col gap-3"
              >
                <div className="flex justify-between items-center">
                    <div className={`p-2 rounded-lg ${card.iconBg}`}>
                        <div className="text-lg">{card.icon}</div>
                    </div>
                    <div
                        className={`flex items-center gap-1 text-xs px-2 py-1 rounded-full ${getGrowthColor(
                        parseFloat(card.growth.replace('+', '').replace('%', '')) || 0
                        )}`}
                    >
                        <IconTrendingUp className="text-xs" />
                        {card.growth}
                    </div>
                    </div>
                <div>
                  <p className="text-xs text-gray-600 font-semibold">
                    {card.title}
                  </p>
                  <h3 className={`text-xl font-bold ${card.color}`}>
                    {card.value}
                  </h3>
                  <p className="text-xs text-gray-500">{card.sub}</p>
                </div>
              </div>
            ))}
      </div>

      {/* Chart and Attendance */}
      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-2">
          {loading ? (
            <SkeletonChart />
          ) : (
            <div className="bg-white rounded-xl shadow p-4">
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-sm font-semibold">
                  Growth & Conversion Velocity
                </h3>
                <span className="text-[10px] bg-purple-100 text-purple-600 px-2 py-1 rounded-full">
                  PERFORMANCE INDEX
                </span>
              </div>
              <div className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={data?.chart_data || []}>
                    <defs>
                      <linearGradient
                        id="revenueGradient"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop offset="0%" stopColor="#10b981" stopOpacity={0.4} />
                        <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                    <YAxis yAxisId="left" tick={{ fontSize: 12 }} />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      tick={{ fontSize: 12 }}
                    />
                    <Tooltip />
                    <Area
                      yAxisId="right"
                      type="monotone"
                      dataKey="revenue"
                      stroke="#10b981"
                      fill="url(#revenueGradient)"
                      strokeWidth={2}
                    />
                    <Bar
                      yAxisId="left"
                      dataKey="leads"
                      fill="#3b82f6"
                      barSize={28}
                      radius={[8, 8, 0, 0]}
                    />
                    <Line
                      yAxisId="left"
                      type="monotone"
                      dataKey="enrollments"
                      stroke="#ec4899"
                      strokeWidth={2}
                      dot={{ r: 4, strokeWidth: 2 }}
                      activeDot={{ r: 6 }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
              <div className="flex justify-center gap-6 mt-3 text-xs font-medium">
                <div className="flex items-center gap-2 text-pink-500">
                  <span className="w-2.5 h-2.5 rounded-full bg-pink-500"></span>
                  Enrollments
                </div>
                <div className="flex items-center gap-2 text-blue-500">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
                  Leads
                </div>
                <div className="flex items-center gap-2 text-emerald-500">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                  Revenue
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Attendance & Ratings */}
        <div>
          {loading ? (
            <SkeletonAttendance />
          ) : (
            <div className="bg-white rounded-xl shadow p-4 space-y-4">
              <h3 className="text-sm font-semibold">Operational Vitals</h3>
              <div>
                <div className="flex justify-between gap-3 mb-4">
                  <div className="flex justify-start items-center gap-2">
                    <IconPulse />
                    <p className="text-xs text-gray-800 font-semibold">
                      COACHED ATTENDANCE
                    </p>
                  </div>
                  <div className="flex items-center gap-1 text-xs bg-green-100 text-green-600 px-2 py-1 rounded-full">
                    <IconTrendingUp className="text-xs" />
                    {data?.attendance?.percentage || 0}% Present
                  </div>
                </div>
                <div className="grid grid-cols-2 text-sm my-4 gap-3">
                  <div className="flex flex-col items-center gap-1 justify-center bg-gray-100 rounded-lg p-2">
                    <span className="text-2xl text-emerald-700 font-bold">
                      {data?.attendance?.present || 0}
                    </span>
                    <span>Present</span>
                  </div>
                  <div className="flex flex-col items-center gap-1 justify-center bg-gray-100 rounded-lg p-2">
                    <span className="text-2xl text-red-400 font-bold">
                      {data?.attendance?.absent || 0}
                    </span>
                    <span>Absent</span>
                  </div>
                </div>
                <div className="w-full h-2 bg-red-500 rounded mt-2 overflow-hidden">
                  <div
                    className="bg-emerald-500 h-2"
                    style={{
                      width: `${data?.attendance?.percentage || 0}%`,
                    }}
                  />
                </div>
              </div>
              <div className="bg-gray-100 p-4 flex justify-between gap-3">
                <div className="flex flex-col gap-2">
                  <p className="text-xs text-gray-500 font-semibold">
                    RATINGS AVERAGE
                  </p>
                  <div className="flex items-center justify-start gap-2">
                    <h3 className="text-xl font-bold">
                      {data?.ratings?.overall || 0}
                    </h3>
                    <span>/</span>
                    <span className="text-lg font-medium text-gray-500">
                      5.0
                    </span>
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-end gap-2">
                    <div className="flex items-center gap-1 text-yellow-400">
                      {[1, 2, 3, 4, 5].map((star, i) => (
                        <svg
                          key={i}
                          xmlns="http://www.w3.org/2000/svg"
                          fill={
                            i < Math.floor(data?.ratings?.overall || 0)
                              ? "currentColor"
                              : "none"
                          }
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          className="w-4 h-4"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={
                              i < Math.floor(data?.ratings?.overall || 0)
                                ? 0
                                : 1.5
                            }
                            d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l2.036 6.26a1 1 0 00.95.69h6.585c.969 0 1.371 1.24.588 1.81l-5.329 3.873a1 1 0 00-.364 1.118l2.036 6.26c.3.921-.755 1.688-1.54 1.118l-5.329-3.873a1 1 0 00-1.175 0l-5.329 3.873c-.784.57-1.838-.197-1.539-1.118l2.035-6.26a1 1 0 00-.364-1.118L2.34 11.687c-.783-.57-.38-1.81.588-1.81h6.585a1 1 0 00.95-.69l2.036-6.26z"
                          />
                        </svg>
                      ))}
                    </div>
                  </div>
                  <p className="text-xs text-gray-500 font-semibold">
                    Verified Reviews
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Placements and Interviews */}
      <div className="grid grid-cols-2 gap-4">
        {loading ? (
          <>
            <SkeletonList count={5} />
            <SkeletonList count={5} />
          </>
        ) : (
          <>
            <div className="bg-white rounded-xl shadow p-4">
              <div className="flex items-center justify-between gap-5 mb-5">
                <div className="flex items-center justify-start gap-2">
                  <IconAward className="text-amber-500" />
                  <h3 className="text-sm font-semibold">
                    CEO Honors Desk: Latest Placements
                  </h3>
                </div>
                <div className="flex items-center justify-end gap-1 text-primary">
                  <span className="text-primary font-semibold">Latest 5</span>
                </div>
              </div>
              <div className="space-y-3">
                {data?.latest_placements?.length > 0 ? (
                  data.latest_placements.map((item: any, i: number) => (
                    <div
                      key={i}
                      className="flex justify-between items-center border-b pb-2"
                    >
                      <div className="flex flex-row items-center justify-start gap-2">
                        <span className="bg-pink-200 rounded-lg p-2">
                          <IconUser className="text-primary" />
                        </span>
                        <div className="flex flex-col gap-0">
                          <span className="text-sm font-medium">
                            {item.name}
                          </span>
                          <span className="text-xs text-gray-500 font-semibold">
                            {item.role}
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-col gap-0 items-end">
                        <span className="text-emerald-600 text-xs font-bold">
                          {item.salary}
                        </span>
                        <span className="text-gray-400 text-xs font-bold">
                          {item.company}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-gray-500 text-center py-4">
                    No placements data available
                  </p>
                )}
              </div>
            </div>

            <div className="bg-white rounded-xl shadow p-4">
              <div className="flex items-center justify-between gap-5 mb-5">
                <div className="flex items-center justify-start gap-2">
                  <IconBriefCase className="text-red-500" />
                  <h3 className="text-sm font-semibold">
                    Recruiter Pipeline Schedule
                  </h3>
                </div>
                <div className="flex items-center justify-end gap-1 text-primary">
                  <span className="text-primary font-semibold">Latest 5</span>
                  <IconCaretRight />
                </div>
              </div>
              <div className="space-y-3">
                {data?.latest_interviews?.length > 0 ? (
                  data.latest_interviews.map((item: any, i: number) => (
                    <div
                      key={i}
                      className="flex justify-between items-center border-b pb-2"
                    >
                      <div className="flex flex-row items-center justify-start gap-2">
                        <span className="bg-pink-200 rounded-lg p-2">
                          <IconBuilding className="text-primary" />
                        </span>
                        <div className="flex flex-col gap-0">
                          <span className="text-sm font-medium">
                            {item.company}
                          </span>
                          <span className="text-xs text-gray-500 font-semibold">
                            {item.job_role} • {item.salary}
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-col gap-0 items-end">
                        <span className="text-gray-600 text-xs font-bold">
                          {item.date}
                        </span>
                        <span className="text-gray-400 text-xs font-bold">
                          {item.time}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-gray-500 text-center py-4">
                    No interviews scheduled
                  </p>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Branch Comparison */}
      <div className="bg-gradient-to-r from-[#060b1f] via-[#0c1330] to-[#121a3b] rounded-lg p-8 text-white shadow-2xl">
        {loading ? (
          <SkeletonTable />
        ) : (
          <>
            <div className="flex items-start justify-between mb-10">
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-pink-500/20 border border-pink-500/20 flex items-center justify-center">
                    <IconLock />
                  </div>
                  <span className="uppercase tracking-[3px] text-xs text-gray-300 font-bold">
                    Executive Briefing Desk
                  </span>
                </div>
                <span className="text-gray-400 text-sm">
                  Side-by-side strategic analysis across operating center branches
                </span>
              </div>
              <div className="bg-gray-700/50 border border-gray-600 text-xs px-5 py-2 rounded-full font-black tracking-wider">
                FY{selectedMonth.getFullYear()} Auditing Cycle
              </div>
            </div>

            <div className="overflow-x-auto">
              <div className="min-w-max">
                {/* Table Header */}
                <div
                  className="flex border-b border-white/5 bg-white/[0.02] sticky top-0 z-10"
                >
                  {/* First column - Operational Dimension (Sticky) */}
                  <div className="sticky left-0 bg-[#0c1330] z-20 w-[250px] flex-shrink-0 px-6 py-4">
                    <div className="text-[11px] uppercase tracking-[2px] font-bold text-slate-500">
                      Operational Dimension
                    </div>
                  </div>

                  {/* Branch columns */}
                  {data?.branch_comparison?.map((branch: any, idx: number) => (
                    <div
                      key={idx}
                      className="text-center px-6 py-4 flex-shrink-0 w-[180px]"
                    >
                      <div className="text-[11px] uppercase tracking-[2px] font-bold text-slate-500">
                        {branch.branch_code} - {branch.branch_name}
                      </div>
                    </div>
                  ))}

                  {/* Last column - Delta (Sticky) */}
                  <div className="sticky right-0 bg-[#0c1330] z-20 w-[200px] flex-shrink-0 px-6 py-4 text-right">
                    <div className="text-[11px] uppercase tracking-[2px] font-bold text-slate-500">
                      Delta / Leading
                    </div>
                  </div>
                </div>

                {/* Table Body */}
                {[
                  {
                    label: "Sourced leads count",
                    key: "leads",
                    color: "text-pink-400",
                    dot: "bg-pink-500",
                    format: (val: any) => val,
                  },
                  {
                    label: "Enrolled active cohort",
                    key: "students",
                    color: "text-violet-400",
                    dot: "bg-violet-500",
                    format: (val: any) => val,
                  },
                  {
                    label: "Lead-to-student conversions",
                    key: "conversion",
                    color: "text-emerald-400",
                    dot: "bg-emerald-500",
                    format: (val: any) => `${val}%`,
                  },
                  {
                    label: "Simulated attendance rate",
                    key: "attendance",
                    color: "text-amber-400",
                    dot: "bg-amber-400",
                    format: (val: any) => `${val}%`,
                  },
                  {
                    label: "Average learner rating",
                    key: "rating",
                    color: "text-cyan-400",
                    dot: "bg-cyan-400",
                    format: (val: any) => `${val} / 5.0`,
                  },
                  {
                    label: "Placed student highlights",
                    key: "placements",
                    color: "text-slate-400",
                    dot: "bg-indigo-500",
                    format: (val: any) => `${val} Students`,
                  },
                ].map((item, index) => {
                  // Find branch with highest value for this metric
                  const branches = data?.branch_comparison || [];
                  const maxBranch = branches.reduce((max: any, branch: any) => {
                    return (branch[item.key] || 0) > (max[item.key] || 0) ? branch : max;
                  }, branches[0] || {});

                  const minBranch = branches.reduce((min: any, branch: any) => {
                    return (branch[item.key] || 0) < (min[item.key] || 0) ? branch : min;
                  }, branches[0] || {});

                  const delta = (maxBranch[item.key] || 0) - (minBranch[item.key] || 0);
                  const isTie = delta === 0;

                  return (
                    <div
                      key={index}
                      className="flex border-b border-white/5 last:border-none hover:bg-white/[0.02] transition-all duration-200"
                    >
                      {/* First column - Label (Sticky) */}
                      <div className="sticky left-0 bg-gradient-to-r from-[#0c1330] to-[#0c1330]/95 z-10 w-[250px] flex-shrink-0 px-6 py-6 flex items-center gap-3">
                        <div className={`w-2.5 h-2.5 rounded-full ${item.dot} flex-shrink-0`} />
                        <span className="text-[15px] font-medium text-slate-200">
                          {item.label}
                        </span>
                      </div>

                      {/* Branch values */}
                      {branches.map((branch: any, idx: number) => (
                        <div key={idx} className="text-center px-6 py-6 w-[180px] flex-shrink-0">
                          <span className="text-[15px] font-black tracking-wide text-white">
                            {item.format(branch[item.key] || 0)}
                          </span>
                          {branch === maxBranch && branches.length > 1 && !isTie && (
                            <div className="text-[10px] text-green-400 mt-1">▲ Top</div>
                          )}
                        </div>
                      ))}

                      {/* Last column - Delta (Sticky) */}
                      <div className="sticky right-0 bg-gradient-to-l from-[#0c1330] to-[#0c1330]/95 z-10 w-[200px] flex-shrink-0 px-6 py-6 text-right">
                        {isTie ? (
                          <span className="text-[15px] font-black text-slate-400">
                            No delta (Even)
                          </span>
                        ) : (
                          <span className={`text-[15px] font-black ${item.color}`}>
                            {maxBranch.branch_name} (+{delta})
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
