import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Users,
  UserCheck,
  CalendarDays,
  Clock,
  CalendarRange,
  Timer,
  FileText,
  CreditCard,
  BarChart3,
  Settings as SettingsIcon,
  Sparkles,
  ChevronDown,
  ChevronRight,
  LogOut,
  FileCheck,
} from 'lucide-react';
import { getCurrentUser, getEmployees } from '../services/storageService';
import { User } from '../types';

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  onLogout?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentTab, setCurrentTab, onLogout }) => {
  const isInvoicesFamily = currentTab === 'invoices' || currentTab === 'payments';
  const [invoicesExpanded, setInvoicesExpanded] = useState<boolean>(true);
  const [currentUser, setCurrentUser] = useState<User | null>(getCurrentUser());
  const [visaAlertCount, setVisaAlertCount] = useState<number>(0);

  useEffect(() => {
    const handleAuth = () => {
      setCurrentUser(getCurrentUser());
    };
    const checkVisaAlerts = () => {
      try {
        const emps = getEmployees();
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const alerts = emps.filter((e) => {
          if (!e.visaExpiryDate) return false;
          const exp = new Date(e.visaExpiryDate);
          exp.setHours(0, 0, 0, 0);
          const days = Math.ceil((exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
          return days <= 30; // Expired or expiring within 30 days
        }).length;
        setVisaAlertCount(alerts);
      } catch (err) {
        console.error(err);
      }
    };

    checkVisaAlerts();
    window.addEventListener('jfs_auth_changed', handleAuth);
    window.addEventListener('jfs_data_updated', handleAuth);
    window.addEventListener('jfs_data_updated', checkVisaAlerts);
    return () => {
      window.removeEventListener('jfs_auth_changed', handleAuth);
      window.removeEventListener('jfs_data_updated', handleAuth);
      window.removeEventListener('jfs_data_updated', checkVisaAlerts);
    };
  }, []);

  // Auto-expand if currentTab is switched to an invoice sub-item from anywhere
  useEffect(() => {
    if (isInvoicesFamily) {
      setInvoicesExpanded(true);
    }
  }, [isInvoicesFamily]);

  const topNavItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'quotations', label: 'Quotations', icon: FileCheck },
    { id: 'clients', label: 'Clients', icon: Users },
    { id: 'bookings', label: 'Service Bookings', icon: CalendarDays },
    { id: 'daily-roster', label: 'Daily Roster', icon: Clock },
    { id: 'weekly-roster', label: 'Weekly Roster', icon: CalendarRange },
    { id: 'work-hours', label: 'Work Hours', icon: Timer },
  ];

  const bottomNavItems = [
    { id: 'employees', label: 'Employees', icon: UserCheck },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
  ];

  const invoiceSubItems = [
    { id: 'invoices', label: 'All Invoices', icon: FileText },
    { id: 'payments', label: 'Payments', icon: CreditCard },
  ];

  return (
    <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col shrink-0 border-r border-slate-800 shadow-xl">
      {/* Brand Header */}
      <div className="p-5 border-b border-slate-800 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-teal-500 flex items-center justify-center text-white shadow-lg shadow-blue-500/25">
          <Sparkles className="w-5 h-5" />
        </div>
        <div>
          <h1 className="font-bold text-white tracking-tight text-base">JFS Operations</h1>
          <p className="text-xs text-slate-400">Facility & Cleaning Mgmt</p>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {topNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setCurrentTab(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? 'bg-gradient-to-r from-blue-600 to-teal-600 text-white shadow-md shadow-blue-500/20'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-slate-400'}`} />
              <span>{item.label}</span>
            </button>
          );
        })}

        {/* Invoices Group with Nested Payments */}
        <div className="pt-0.5">
          <button
            onClick={() => {
              setInvoicesExpanded(!invoicesExpanded);
              if (!isInvoicesFamily) {
                setCurrentTab('invoices');
              }
            }}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
              isInvoicesFamily
                ? 'bg-slate-800/90 text-white'
                : 'text-slate-400 hover:bg-slate-800/60 hover:text-white'
            }`}
          >
            <div className="flex items-center gap-3">
              <FileText className={`w-5 h-5 ${isInvoicesFamily ? 'text-blue-400' : 'text-slate-400'}`} />
              <span className="font-semibold">Invoices</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300">
                Billing
              </span>
              {invoicesExpanded ? (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              ) : (
                <ChevronRight className="w-4 h-4 text-slate-400" />
              )}
            </div>
          </button>

          {/* Nested Sub-Items (All Invoices & Payments) */}
          {invoicesExpanded && (
            <div className="mt-1 ml-4 pl-3 border-l-2 border-slate-700/60 space-y-1">
              {invoiceSubItems.map((subItem) => {
                const SubIcon = subItem.icon;
                const isSubActive = currentTab === subItem.id;
                return (
                  <button
                    key={subItem.id}
                    onClick={() => setCurrentTab(subItem.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                      isSubActive
                        ? 'bg-blue-600 text-white font-semibold shadow-sm shadow-blue-500/25'
                        : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <SubIcon className={`w-4 h-4 ${isSubActive ? 'text-white' : 'text-slate-400'}`} />
                      <span>{subItem.label}</span>
                    </div>
                    {isSubActive && (
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Bottom items: Employees, Reports, Settings */}
        {bottomNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setCurrentTab(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? 'bg-gradient-to-r from-blue-600 to-teal-600 text-white shadow-md shadow-blue-500/20'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-slate-400'}`} />
              <span className="flex-1 text-left">{item.label}</span>
              {item.id === 'employees' && visaAlertCount > 0 && (
                <span
                  title={`${visaAlertCount} employee visa(s) expired or expiring within 30 days`}
                  className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-rose-500/25 text-rose-300 border border-rose-500/40 flex items-center gap-1"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse" />
                  {visaAlertCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer User Info & Logout */}
      <div className="p-3 border-t border-slate-800 space-y-2">
        {currentUser && (
          <div className="flex items-center justify-between bg-slate-800/60 p-2 rounded-xl border border-slate-700/50">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={currentUser.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80'}
                alt={currentUser.name}
                className="w-7 h-7 rounded-lg object-cover ring-1 ring-slate-600"
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-200 truncate">{currentUser.name}</p>
                <p className="text-[10px] text-teal-400 font-medium truncate">{currentUser.role}</p>
              </div>
            </div>

            {onLogout && (
              <button
                onClick={onLogout}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-700/60 transition-colors shrink-0"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        )}

        <div className="px-1 text-[11px] text-slate-500 flex items-center justify-between">
          <span className="font-semibold text-slate-400">JFS Operations</span>
          <span>v2.4 Cloud</span>
        </div>
      </div>
    </aside>
  );
};
