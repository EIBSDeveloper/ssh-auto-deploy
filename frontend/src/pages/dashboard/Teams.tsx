"use client";

import React, { useState, useEffect } from "react";
import api from "../../api/axios";

interface TeamsProps {
  selectedMonth: Date;
}

interface StaffMember {
  id: string;
  name: string;
  avatar: string;
  role: string;
  activeStudents: number;
}

interface SalesStaff extends StaffMember {
  target: number;
  converted: number;
  missed: number;
  outgoing: number;
  incoming: number;
  notAnswered: number;
  rejected: number;
  assigned_leads: number;
}

interface TeamsData {
  staff: StaffMember[];
  salesStaff: SalesStaff[];
  callLogs: SalesStaff[];
}

// Skeleton Loading Component
const SkeletonRow = ({ columns = 4, hasAvatar = true }) => {
  return (
    <tr className="border-t">
      {Array.from({ length: columns }).map((_, idx) => (
        <td key={idx} className="py-3 px-2">
          <div className="animate-pulse flex items-center gap-2">
            {hasAvatar && idx === 0 && (
              <div className="w-8 h-8 rounded-md bg-gray-200 flex-shrink-0"></div>
            )}
            <div className="space-y-1 flex-1">
              <div className="h-3 bg-gray-200 rounded w-20"></div>
              {idx === 0 && <div className="h-2 bg-gray-200 rounded w-12"></div>}
            </div>
            {idx > 0 && idx < columns - 1 && (
              <div className="flex-1 flex justify-center">
                <div className="h-3 bg-gray-200 rounded w-8"></div>
              </div>
            )}
            {idx === columns - 1 && (
              <div className="flex-1 flex justify-center">
                <div className="h-3 bg-gray-200 rounded w-16"></div>
              </div>
            )}
          </div>
        </td>
      ))}
    </tr>
  );
};

const SkeletonTable = ({ rows = 5, columns = 4, hasAvatar = true }) => {
  return (
    <tbody>
      {Array.from({ length: rows }).map((_, idx) => (
        <SkeletonRow key={idx} columns={columns} hasAvatar={hasAvatar} />
      ))}
    </tbody>
  );
};

export default function Teams({ selectedMonth }: TeamsProps) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<TeamsData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const AVATAR_BG = [
    "bg-slate-800", "bg-[#ED2E26]", "bg-indigo-600",
    "bg-teal-600", "bg-violet-600", "bg-amber-600"
  ];

  // Fetch teams data from API
  useEffect(() => {
    const fetchTeamsData = async () => {
      try {
        setLoading(true);
        setError(null);

        const year = selectedMonth.getFullYear();
        const month = selectedMonth.getMonth() + 1;

        const response = await api.get('/dashboard/teams', {
          params: { year, month }
        });

        if (response.data.success) {
          setData(response.data.data);
        } else {
          setError('Failed to load teams data');
        }
      } catch (err: any) {
        console.error('Error fetching teams data:', err);
        setError(err.response?.data?.message || 'Error loading teams data');
      } finally {
        setLoading(false);
      }
    };

    fetchTeamsData();
  }, [selectedMonth]);

  // Helper function to get status style
  const getStatusStyle = (status: string) => {
    switch (status) {
      case "Completed":
        return "bg-emerald-100 text-emerald-600";
      case "Upcoming":
        return "bg-blue-100 text-blue-600";
      case "Pending":
        return "bg-gray-100 text-gray-500";
      default:
        return "bg-gray-100 text-gray-500";
    }
  };

  // Calculate total calls
  const totalCalls = (item: SalesStaff) =>
    item.outgoing + item.incoming + item.missed + item.notAnswered + item.rejected;

  // Render loading state
  if (loading) {
    return (
      <div className="space-y-3">
        {/* Staff vs Active Students Skeleton */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white rounded-xl p-5 shadow">
            <div className="flex flex-col mb-4">
              <div className="h-4 bg-gray-200 rounded w-48 animate-pulse"></div>
              <div className="h-3 bg-gray-200 rounded w-64 mt-1 animate-pulse"></div>
            </div>
            <table className="w-full text-sm">
              <thead className="text-gray-400 text-xs uppercase">
                <tr>
                  <th className="text-left py-2">Staff</th>
                  <th className="text-left py-2">Role</th>
                  <th className="text-center py-2">Active Students</th>
                </tr>
              </thead>
              <SkeletonTable rows={6} columns={3} hasAvatar={true} />
            </table>
          </div>

          {/* Conversions Based on Staff Skeleton */}
          <div className="bg-white rounded-xl p-5 shadow">
            <div className="flex flex-col mb-4">
              <div className="h-4 bg-gray-200 rounded w-48 animate-pulse"></div>
              <div className="h-3 bg-gray-200 rounded w-64 mt-1 animate-pulse"></div>
            </div>
            <table className="w-full text-sm">
              <thead className="text-gray-400 text-xs uppercase">
                <tr>
                  <th className="text-left py-2">Staff</th>
                  <th className="text-left py-2">Role</th>
                  <th className="text-center py-2">Converted</th>
                  <th className="text-center py-2">Assigned Leads</th>
                </tr>
              </thead>
              <SkeletonTable rows={6} columns={4} hasAvatar={true} />
            </table>
          </div>
        </div>

        {/* Call Logs Skeleton */}
        <div className="bg-white rounded-xl p-5 shadow">
          <div className="mb-4 flex flex-col">
            <div className="h-4 bg-gray-200 rounded w-32 animate-pulse"></div>
            <div className="h-3 bg-gray-200 rounded w-96 mt-1 animate-pulse"></div>
          </div>
          <table className="w-full text-sm">
            <thead className="text-gray-400 text-xs uppercase">
              <tr>
                <th className="text-left py-2">Staff</th>
                <th className="text-left py-2">Role</th>
                <th className="text-center py-2">Outgoing</th>
                <th className="text-center py-2">Incoming</th>
                <th className="text-center py-2">Missed</th>
                <th className="text-center py-2">Not Answered</th>
                <th className="text-center py-2">Rejected</th>
                <th className="text-center py-2">Total Calls</th>
              </tr>
            </thead>
            <SkeletonTable rows={6} columns={8} hasAvatar={true} />
          </table>
        </div>
      </div>
    );
  }

  // Render error state
  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
        <p className="text-red-600 font-medium">Error loading teams data</p>
        <p className="text-red-500 text-sm mt-1">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-3 px-4 py-2 bg-red-600 text-white rounded-lg text-sm hover:bg-red-700 transition-colors"
        >
          Retry
        </button>
      </div>
    );
  }

  // If no data, show empty state
  if (!data) {
    return (
      <div className="bg-gray-50 border border-gray-200 rounded-xl p-6 text-center">
        <p className="text-gray-500">No data available</p>
      </div>
    );
  }

  // Use API data or fallback to static data
  const staffData = data.staff || [];
  const salesData = data.salesStaff || [];
  const callLogsData = data.callLogs || [];

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-4">
        {/* Staff Vs Active Students */}
        <div className="bg-white rounded-xl p-5 shadow">
          <div className="flex flex-col mb-4">
            <h3 className="font-semibold text-sm">Staff Vs Active Students</h3>
            <span className="text-xs text-gray-400 font-medium">
              Count based on the active students by each trainer
            </span>
          </div>
          <table className="w-full text-sm">
            <thead className="text-gray-400 text-xs uppercase">
              <tr>
                <th className="text-left py-2">Staff</th>
                <th className="text-left py-2">Role</th>
                <th className="text-center py-2">Active Students</th>
              </tr>
            </thead>
            <tbody className="text-gray-700">
              {staffData.map((item: StaffMember, i: number) => (
                <tr key={item.id} className="border-t hover:bg-slate-50 transition-colors">
                  <td className="py-3">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-8 h-8 rounded-md flex items-center justify-center text-[10px] font-bold text-white flex-shrink-0 ${AVATAR_BG[i % AVATAR_BG.length]}`}>
                        {item.avatar}
                      </div>
                      <div>
                        <p className="font-bold text-slate-900 text-xs uppercase tracking-tight">{item.name}</p>
                        <p className="text-[10px] text-gray-400">{item.id}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3">
                    <span className="text-[9px] font-bold uppercase px-2 py-0.5 rounded border inline-block bg-rose-50 text-rose-500 border-rose-200">
                      {item.role}
                    </span>
                  </td>
                  <td className="py-3 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <span className={`text-xs font-bold ${
                        item.activeStudents >= 50 ? "text-emerald-600" :
                        item.activeStudents >= 30 ? "text-blue-600" : "text-slate-400"
                      }`}>
                        {item.activeStudents}
                      </span>
                      <div className="w-14 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#ED2E26] rounded-full"
                          style={{ width: `${Math.min((item.activeStudents / 70) * 100, 100)}%` }}
                        />
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Conversions Based on Staff */}
        <div className="bg-white rounded-xl p-5 shadow">
          <div className="flex flex-col mb-4">
            <h3 className="font-semibold text-sm">Conversions Based on Staff</h3>
            <span className="text-xs text-gray-400 font-medium">
              Customer conversion by each staff in sales, cre, hr, marketing, placement
            </span>
          </div>
          <table className="w-full text-sm">
            <thead className="text-gray-400 text-xs uppercase">
              <tr>
                <th className="text-left py-2 pr-4 whitespace-nowrap">Staff</th>
                <th className="text-left py-2 pr-4 whitespace-nowrap">Role</th>
                <th className="text-left py-2 pr-4 whitespace-nowrap">Target</th>
                <th className="text-center py-2 px-2 whitespace-nowrap">Converted</th>
                <th className="text-center py-2 px-2 whitespace-nowrap">Assigned Leads</th>
              </tr>
            </thead>
            <tbody className="text-gray-700">
              {salesData.map((item: SalesStaff, i: number) => (
                <tr key={item.id} className="border-t hover:bg-slate-50 transition-colors">
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-8 h-8 rounded-md flex items-center justify-center text-[10px] font-bold text-white flex-shrink-0 ${AVATAR_BG[i % AVATAR_BG.length]}`}>
                        {item.avatar}
                      </div>
                      <div>
                        <p className="font-bold text-slate-900 text-xs uppercase tracking-tight">{item.name}</p>
                        <p className="text-[10px] text-gray-400">{item.id}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 pr-4">
                    <span className="text-[9px] font-bold uppercase px-2 py-0.5 rounded border inline-block bg-gray-50 text-gray-500 border-gray-200 whitespace-nowrap">
                      {item.role}
                    </span>
                  </td>
                   <td className="py-3 px-2 text-center">
                    <div className="flex flex-col items-center gap-1">
                      <span className={`text-xs font-bold ${
                        item.target >= 40 ? "text-emerald-600" :
                        item.target >= 20 ? "text-blue-600" : "text-slate-400"
                      }`}>
                        {item.target}
                      </span>
                      <div className="w-12 h-1 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${Math.min((item.target / 60) * 100, 100)}%` }} />
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-2 text-center">
                    <div className="flex flex-col items-center gap-1">
                      <span className={`text-xs font-bold ${
                        item.converted >= 40 ? "text-emerald-600" :
                        item.converted >= 20 ? "text-blue-600" : "text-slate-400"
                      }`}>
                        {item.converted}
                      </span>
                      <div className="w-12 h-1 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${Math.min((item.converted / 60) * 100, 100)}%` }} />
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-2 text-center">
                    <div className="flex flex-col items-center gap-1">
                      <span className={`text-xs font-bold ${
                        item.assigned_leads >= 40 ? "text-emerald-600" :
                        item.assigned_leads >= 20 ? "text-blue-600" : "text-slate-400"
                      }`}>
                        {item.assigned_leads}
                      </span>
                      <div className="w-12 h-1 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${Math.min((item.assigned_leads / 60) * 100, 100)}%` }} />
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Call Logs */}
      <div className="bg-white rounded-xl p-5 shadow">
        <div className="mb-4 flex flex-col">
          <h3 className="font-semibold text-sm">Call Logs</h3>
          <span className="text-xs text-gray-400 font-medium">
            Count of missed, outgoing, incoming and not answered calls based on each sales staff
          </span>
        </div>
        <table className="w-full text-sm">
          <thead className="text-gray-400 text-xs uppercase">
            <tr>
              <th className="text-left py-2 pr-4 whitespace-nowrap">Staff</th>
              <th className="text-left py-2 pr-4 whitespace-nowrap">Role</th>
              <th className="text-center py-2 px-2 whitespace-nowrap">Outgoing</th>
              <th className="text-center py-2 px-2 whitespace-nowrap">Incoming</th>
              <th className="text-center py-2 px-2 whitespace-nowrap">Missed</th>
              <th className="text-center py-2 px-2 whitespace-nowrap">Not Answered</th>
              <th className="text-center py-2 px-2 whitespace-nowrap">Rejected</th>
              <th className="text-center py-2 px-2 whitespace-nowrap">Total Calls</th>
            </tr>
          </thead>
          <tbody className="text-gray-700">
            {callLogsData.map((item: SalesStaff, i: number) => {
              const total = totalCalls(item);
              return (
                <tr key={item.id} className="border-t hover:bg-slate-50 transition-colors">
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-8 h-8 rounded-md flex items-center justify-center text-[10px] font-bold text-white flex-shrink-0 ${AVATAR_BG[i % AVATAR_BG.length]}`}>
                        {item.avatar}
                      </div>
                      <div>
                        <p className="font-bold text-slate-900 text-xs uppercase tracking-tight">{item.name}</p>
                        <p className="text-[10px] text-gray-400">{item.id}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 pr-4">
                    <span className="text-[9px] font-bold uppercase px-2 py-0.5 rounded border inline-block bg-slate-50 text-slate-500 border-slate-200 whitespace-nowrap">
                      {item.role}
                    </span>
                  </td>
                  <td className="py-3 px-2 text-center">
                    <div className="flex flex-col items-center gap-1">
                      <span className="text-xs font-bold text-blue-600">{item.outgoing}</span>
                      <div className="w-12 h-1 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-400 rounded-full" style={{ width: `${Math.min((item.outgoing / 80) * 100, 100)}%` }} />
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-2 text-center">
                    <div className="flex flex-col items-center gap-1">
                      <span className="text-xs font-bold text-indigo-600">{item.incoming}</span>
                      <div className="w-12 h-1 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-indigo-400 rounded-full" style={{ width: `${Math.min((item.incoming / 70) * 100, 100)}%` }} />
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-2 text-center">
                    <div className="flex flex-col items-center gap-1">
                      <span className="text-xs font-bold text-[#ED2E26]">{item.missed}</span>
                      <div className="w-12 h-1 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-[#ED2E26] rounded-full" style={{ width: `${Math.min((item.missed / 40) * 100, 100)}%` }} />
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-2 text-center">
                    <div className="flex flex-col items-center gap-1">
                      <span className="text-xs font-bold text-amber-500">{item.notAnswered}</span>
                      <div className="w-12 h-1 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-amber-400 rounded-full" style={{ width: `${Math.min((item.notAnswered / 30) * 100, 100)}%` }} />
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-2 text-center">
                    <div className="flex flex-col items-center gap-1">
                      <span className="text-xs font-bold text-slate-500">{item.rejected}</span>
                      <div className="w-12 h-1 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-slate-300 rounded-full" style={{ width: `${Math.min((item.rejected / 15) * 100, 100)}%` }} />
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-2 text-center">
                    <span className="inline-flex items-center justify-center text-[11px] font-bold text-[#0F172A] bg-slate-100 rounded-full px-2.5 py-0.5 min-w-[2rem]">
                      {total}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
