import React, { useState, useEffect } from 'react';
import { Search, Bell, Shield, User as UserIcon, ChevronDown, CheckCircle2, LogOut } from 'lucide-react';
import { User, UserRole } from '../types';
import { getCurrentUser, setCurrentUser, DEMO_USERS } from '../services/storageService';

interface HeaderProps {
  currentTab: string;
  user?: User | null;
  onLogout?: () => void;
  onSearchGlobal?: (query: string) => void;
}

export const Header: React.FC<HeaderProps> = ({ currentTab, user: propUser, onLogout, onSearchGlobal }) => {
  const [user, setUser] = useState<User>(propUser || getCurrentUser() || DEMO_USERS[0].user);
  const [showRoleDropdown, setShowRoleDropdown] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    if (propUser) {
      setUser(propUser);
    }
  }, [propUser]);

  useEffect(() => {
    const handleAuthChange = () => {
      const u = getCurrentUser();
      if (u) setUser(u);
    };
    window.addEventListener('jfs_auth_changed', handleAuthChange);
    window.addEventListener('jfs_data_updated', handleAuthChange);
    return () => {
      window.removeEventListener('jfs_auth_changed', handleAuthChange);
      window.removeEventListener('jfs_data_updated', handleAuthChange);
    };
  }, []);

  const roles: UserRole[] = ['Admin', 'Operations Manager', 'Accounts', 'Supervisor', 'Employee'];

  const handleRoleChange = (role: UserRole) => {
    const updated: User = { ...user, role };
    setCurrentUser(updated);
    setUser(updated);
    setShowRoleDropdown(false);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearchQuery(val);
    if (onSearchGlobal) onSearchGlobal(val);
  };

  const formattedTabName = currentTab
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between shrink-0 shadow-xs z-10">
      {/* Breadcrumbs & Title */}
      <div className="flex items-center gap-2">
        <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">JFS System</span>
        <span className="text-slate-300">/</span>
        <h2 className="text-lg font-bold text-slate-800">{formattedTabName}</h2>
      </div>

      {/* Search & Actions */}
      <div className="flex items-center gap-4">
        <div className="relative hidden md:block w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search clients, bookings, invoices..."
            value={searchQuery}
            onChange={handleSearchChange}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-1.5 text-sm text-slate-700 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
          />
        </div>

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative p-2 rounded-xl text-slate-600 hover:bg-slate-100 transition-colors"
            title="Notifications"
          >
            <Bell className="w-5 h-5" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-teal-500 animate-pulse" />
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-slate-200 py-3 z-50">
              <div className="px-4 pb-2 border-b border-slate-100 flex items-center justify-between">
                <h4 className="font-semibold text-slate-800 text-sm">System Notifications</h4>
                <span className="text-xs text-blue-600 font-medium">3 new</span>
              </div>
              <div className="divide-y divide-slate-50 max-h-72 overflow-y-auto">
                <div className="p-3 hover:bg-slate-50 transition-colors cursor-pointer text-xs">
                  <p className="font-medium text-slate-800">New Booking Assigned</p>
                  <p className="text-slate-500 mt-0.5">Al-Thani Group Holding booking scheduled for today.</p>
                  <span className="text-[10px] text-slate-400 mt-1 block">10 mins ago</span>
                </div>
                <div className="p-3 hover:bg-slate-50 transition-colors cursor-pointer text-xs">
                  <p className="font-medium text-slate-800">Payment Received</p>
                  <p className="text-slate-500 mt-0.5">QAR 3,500 received via Bank Transfer from Al-Thani.</p>
                  <span className="text-[10px] text-slate-400 mt-1 block">2 hours ago</span>
                </div>
                <div className="p-3 hover:bg-slate-50 transition-colors cursor-pointer text-xs">
                  <p className="font-medium text-slate-800">Service Approved</p>
                  <p className="text-slate-500 mt-0.5">Industrial Floor Scrubbing work log approved.</p>
                  <span className="text-[10px] text-slate-400 mt-1 block">Yesterday</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* User Profile & Role Selector */}
        <div className="relative flex items-center gap-2">
          <button
            onClick={() => setShowRoleDropdown(!showRoleDropdown)}
            className="flex items-center gap-3 pl-3 pr-2 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors"
          >
            <img
              src={user.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80'}
              alt={user.name}
              className="w-8 h-8 rounded-lg object-cover ring-1 ring-slate-200"
            />
            <div className="text-left hidden sm:block">
              <p className="text-xs font-semibold text-slate-800">{user.name}</p>
              <div className="flex items-center gap-1 text-[10px] text-blue-600 font-medium">
                <Shield className="w-3 h-3" />
                <span>{user.role}</span>
              </div>
            </div>
            <ChevronDown className="w-4 h-4 text-slate-400" />
          </button>

          {/* Quick Logout Button */}
          {onLogout && (
            <button
              onClick={onLogout}
              className="p-2 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors hidden sm:flex items-center justify-center border border-slate-200"
              title="Sign Out of Console"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}

          {showRoleDropdown && (
            <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50">
              {/* User Info Header */}
              <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-3">
                <img
                  src={user.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80'}
                  alt={user.name}
                  className="w-9 h-9 rounded-xl object-cover ring-1 ring-slate-200"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">{user.name}</p>
                  <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
                  <span className="inline-block mt-0.5 px-2 py-0.5 bg-blue-50 text-blue-700 text-[10px] font-semibold rounded-full">
                    {user.role}
                  </span>
                </div>
              </div>

              {/* Role Switcher */}
              <div className="px-3 pt-2 pb-1">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Switch Active Role</p>
              </div>
              <div className="py-1">
                {roles.map((r) => (
                  <button
                    key={r}
                    onClick={() => handleRoleChange(r)}
                    className={`w-full text-left px-4 py-2 text-xs flex items-center justify-between hover:bg-blue-50 transition-colors ${
                      user.role === r ? 'font-bold text-blue-600 bg-blue-50/50' : 'text-slate-700'
                    }`}
                  >
                    <span>{r}</span>
                    {user.role === r && <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />}
                  </button>
                ))}
              </div>

              {/* Sign Out / Logout Option */}
              {onLogout && (
                <div className="pt-1 mt-1 border-t border-slate-100 px-2">
                  <button
                    onClick={() => {
                      setShowRoleDropdown(false);
                      onLogout();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                  >
                    <LogOut className="w-4 h-4 text-rose-500" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
