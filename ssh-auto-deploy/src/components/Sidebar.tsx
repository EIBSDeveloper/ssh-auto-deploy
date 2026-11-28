import React, { useState } from 'react';
import { ShoppingCart, Tag, Settings, Store, ChevronLeft, ChevronRight, LogOut, Shield } from 'lucide-react';

interface SidebarProps {
  activeTab: 'purchases' | 'sales' | 'settings';
  setActiveTab: (tab: 'purchases' | 'sales' | 'settings') => void;
  currentUserRole?: 'admin' | 'sales' | null;
  onLogout?: () => void;
  isMobileOpen?: boolean;
  setIsMobileOpen?: (open: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  currentUserRole = 'admin',
  onLogout,
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <aside
      className={`bg-[#04402a] text-white flex flex-col shrink-0 min-h-screen border-r border-[#033221] shadow-xl transition-all duration-300 relative ${
        isCollapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Brand Header */}
      <div className={`p-4 border-b border-[#065337] flex items-center ${isCollapsed ? 'justify-center' : 'justify-between gap-3'}`}>
        <div className="flex items-center gap-3 overflow-hidden">
          {/* Coconut Logo Icon */}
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

          {!isCollapsed && (
            <div className="overflow-hidden transition-all duration-200">
              <h1 className="text-sm font-bold tracking-tight text-white leading-tight truncate font-['Noto_Sans_Tamil',sans-serif]">
                சிவா இளநீர் க...
              </h1>
              <p className="text-[11px] font-medium text-emerald-200/90 truncate leading-tight">
                Siva Tender Coconut Mandi
              </p>
              <div className="flex items-center gap-1 mt-0.5">
                <span className={`text-[9px] px-1.5 py-0.2 rounded font-bold uppercase ${currentUserRole === 'admin' ? 'bg-amber-400 text-amber-950' : 'bg-emerald-500 text-white'}`}>
                  {currentUserRole === 'admin' ? 'Admin' : 'Sales Desk'}
                </span>
              </div>
            </div>
          )}
        </div>

        {!isCollapsed && (
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="p-1.5 rounded-lg bg-[#065337] text-emerald-200 hover:text-white hover:bg-[#008f5a] transition-colors shrink-0 cursor-pointer"
            title="Collapse Sidebar"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}
      </div>

      {isCollapsed && (
        <div className="px-2 py-2 border-b border-[#065337] flex justify-center">
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="p-2 rounded-lg bg-[#065337] text-emerald-200 hover:text-white hover:bg-[#008f5a] transition-colors cursor-pointer"
            title="Expand Sidebar"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Nav List */}
      <div className="p-3 space-y-2 flex-1">
        {/* Sales Management - Available to both Admin & Sales */}
        <button
          onClick={() => setActiveTab('sales')}
          title={isCollapsed ? "Sales Management" : undefined}
          className={`w-full text-left px-3.5 py-3 rounded-xl flex items-center gap-3 transition-all duration-150 cursor-pointer ${
            activeTab === 'sales'
              ? 'bg-[#009b63] text-white shadow-md font-semibold'
              : 'text-emerald-100 hover:bg-[#065337] hover:text-white'
          } ${isCollapsed ? 'justify-center px-2' : ''}`}
        >
          <div
            className={`p-1.5 rounded-lg ${
              activeTab === 'sales' ? 'bg-white/20' : 'bg-transparent text-emerald-300'
            }`}
          >
            <Tag className="w-5 h-5 shrink-0" />
          </div>
          {!isCollapsed && (
            <div className="leading-tight overflow-hidden">
              <div className="text-sm truncate">Sales Management</div>
              <div className="text-[11px] text-emerald-100/80 font-['Noto_Sans_Tamil',sans-serif] truncate">
                விற்பனை மேலாண்மை
              </div>
            </div>
          )}
        </button>

        {/* Purchase Management - Admin Only */}
        {currentUserRole === 'admin' && (
          <button
            onClick={() => setActiveTab('purchases')}
            title={isCollapsed ? "Purchase Management" : undefined}
            className={`w-full text-left px-3.5 py-3 rounded-xl flex items-center gap-3 transition-all duration-150 cursor-pointer ${
              activeTab === 'purchases'
                ? 'bg-[#009b63] text-white shadow-md font-semibold'
                : 'text-emerald-100 hover:bg-[#065337] hover:text-white'
            } ${isCollapsed ? 'justify-center px-2' : ''}`}
          >
            <div
              className={`p-1.5 rounded-lg ${
                activeTab === 'purchases' ? 'bg-white/20' : 'bg-transparent text-emerald-300'
              }`}
            >
              <ShoppingCart className="w-5 h-5 shrink-0" />
            </div>
            {!isCollapsed && (
              <div className="leading-tight overflow-hidden">
                <div className="text-sm truncate">Purchase Management</div>
                <div className="text-[11px] text-emerald-100/80 font-['Noto_Sans_Tamil',sans-serif] truncate">
                  கொள்முதல் மேலாண்மை
                </div>
              </div>
            )}
          </button>
        )}

        {/* Settings & Grades - Admin Only */}
        {currentUserRole === 'admin' && (
          <button
            onClick={() => setActiveTab('settings')}
            title={isCollapsed ? "Settings & Grades" : undefined}
            className={`w-full text-left px-3.5 py-3 rounded-xl flex items-center gap-3 transition-all duration-150 cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-[#009b63] text-white shadow-md font-semibold'
                : 'text-emerald-100 hover:bg-[#065337] hover:text-white'
            } ${isCollapsed ? 'justify-center px-2' : ''}`}
          >
            <div
              className={`p-1.5 rounded-lg ${
                activeTab === 'settings' ? 'bg-white/20' : 'bg-transparent text-emerald-300'
              }`}
            >
              <Settings className="w-5 h-5 shrink-0" />
            </div>
            {!isCollapsed && (
              <div className="leading-tight overflow-hidden">
                <div className="text-sm truncate">Settings & Grades</div>
                <div className="text-[11px] text-emerald-100/80 font-['Noto_Sans_Tamil',sans-serif] truncate">
                  அமைப்புகள் & கிரேடுகள்
                </div>
              </div>
            )}
          </button>
        )}
      </div>

      {/* Logout / Switch User */}
      {onLogout && (
        <div className="p-3 border-t border-[#065337]">
          <button
            onClick={onLogout}
            className={`w-full py-2.5 px-3 rounded-xl bg-emerald-950/60 hover:bg-rose-950/80 text-emerald-200 hover:text-rose-100 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer ${isCollapsed ? 'justify-center' : 'justify-start'}`}
            title="Switch User / Logout"
          >
            <LogOut className="w-4 h-4 text-rose-400 shrink-0" />
            {!isCollapsed && <span>Logout ({currentUserRole === 'admin' ? 'Admin' : 'Sales'})</span>}
          </button>
        </div>
      )}
    </aside>
  );
};
