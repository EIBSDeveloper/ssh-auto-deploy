import React from 'react';
import {
  Store,
  Tag,
  ShoppingCart,
  Settings,
  RotateCw,
  LogOut,
  Shield,
  Building2,
} from 'lucide-react';

interface TopNavbarProps {
  activeTab: 'purchases' | 'sales' | 'settings';
  setActiveTab: (tab: 'purchases' | 'sales' | 'settings') => void;
  onRefresh: () => void;
  isRefreshing?: boolean;
  currentUserRole?: 'admin' | 'sales' | null;
  onLogout?: () => void;
}

export const TopNavbar: React.FC<TopNavbarProps> = ({
  activeTab,
  setActiveTab,
  onRefresh,
  isRefreshing = false,
  currentUserRole = 'admin',
  onLogout,
}) => {
  return (
    <header className="bg-[#04402a] text-white border-b border-[#033221] px-5 py-3 sticky top-0 z-30 shadow-md">
      <div className="max-w-[1560px] mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        
        {/* Left Brand Area */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#008f5a] border-2 border-emerald-300/40 flex items-center justify-center shrink-0 shadow-inner overflow-hidden">
            <svg viewBox="0 0 32 32" className="w-7 h-7" fill="none">
              <path
                d="M16 3C8.82 3 3 8.82 3 16c0 6.5 4.75 11.9 11 12.87V29h4v-0.13c6.25-0.97 11-6.37 11-12.87 0-7.18-5.82-13-13-13z"
                fill="#10b981"
              />
              <ellipse cx="16" cy="14" rx="9" ry="8" fill="#ecfdf5" />
              <ellipse cx="16" cy="14" rx="7" ry="6" fill="#6ee7b7" />
              <ellipse cx="16" cy="14" rx="4.5" ry="3.5" fill="#047857" />
              <circle cx="14" cy="12" r="1.5" fill="#ffffff" />
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-white text-sm sm:text-base tracking-tight truncate">
                Siva Tender Coconut Commission Mandi
              </span>
              <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider ${currentUserRole === 'admin' ? 'bg-amber-400 text-amber-950' : 'bg-emerald-500 text-white'}`}>
                {currentUserRole === 'admin' ? 'Admin' : 'Sales'}
              </span>
            </div>
            <p className="text-[11px] text-emerald-200/90 font-['Noto_Sans_Tamil',sans-serif]">
              சிவா இளநீர் கமிஷன் மண்டி • Pollachi Grove Belt
            </p>
          </div>
        </div>

        {/* Center Navigation Menu (Moved from Sidebar) */}
        <nav className="flex items-center gap-2 bg-[#033422] p-1.5 rounded-2xl border border-[#065337] overflow-x-auto">
          {/* Sales Management Tab */}
          <button
            onClick={() => setActiveTab('sales')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'sales'
                ? 'bg-[#009b63] text-white shadow-sm'
                : 'text-emerald-200 hover:text-white hover:bg-[#065337]'
            }`}
          >
            <Tag className="w-4 h-4" />
            <span>Sales Management</span>
          </button>

          {/* Purchase Management Tab (Admin Only) */}
          {currentUserRole === 'admin' && (
            <button
              onClick={() => setActiveTab('purchases')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'purchases'
                  ? 'bg-[#009b63] text-white shadow-sm'
                  : 'text-emerald-200 hover:text-white hover:bg-[#065337]'
              }`}
            >
              <ShoppingCart className="w-4 h-4" />
              <span>Purchase Management</span>
            </button>
          )}

          {/* Settings & Grades Tab (Admin Only) */}
          {currentUserRole === 'admin' && (
            <button
              onClick={() => setActiveTab('settings')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'settings'
                  ? 'bg-[#009b63] text-white shadow-sm'
                  : 'text-emerald-200 hover:text-white hover:bg-[#065337]'
              }`}
            >
              <Settings className="w-4 h-4" />
              <span>Settings & Grades</span>
            </button>
          )}
        </nav>

        {/* Right side: Refresh & Logout */}
        <div className="flex items-center gap-2.5 shrink-0 self-end md:self-center">
          <button
            onClick={onRefresh}
            className="p-2 text-emerald-200 hover:text-white hover:bg-[#065337] rounded-xl transition-colors cursor-pointer"
            title="Refresh Data"
          >
            <RotateCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-emerald-400' : ''}`} />
          </button>

          {onLogout && (
            <button
              onClick={onLogout}
              className="px-3 py-2 bg-emerald-950/80 hover:bg-rose-950/80 text-emerald-200 hover:text-rose-100 text-xs font-semibold rounded-xl border border-emerald-800 flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Logout / Switch User"
            >
              <LogOut className="w-3.5 h-3.5 text-rose-400" />
              <span>Logout</span>
            </button>
          )}
        </div>

      </div>
    </header>
  );
};
