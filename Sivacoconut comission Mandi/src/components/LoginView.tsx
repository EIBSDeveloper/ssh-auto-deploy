import React, { useState } from 'react';
import { Shield, Tag, Building2, Lock, User, ArrowRight, AlertCircle } from 'lucide-react';
import { MandiSettings } from '../types';

interface LoginViewProps {
  settings: MandiSettings;
  onLogin: (role: 'admin' | 'sales') => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ settings, onLogin }) => {
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanUser = userId.trim().toLowerCase();
    const cleanPass = password.trim();

    if (cleanUser === 'admin' && cleanPass === 'siva123') {
      onLogin('admin');
    } else if (cleanUser === 'sales' && cleanPass === 'sales123') {
      onLogin('sales');
    } else if (cleanUser === 'siva' && cleanPass === 'admin') {
      onLogin('admin');
    } else {
      setError('Invalid User ID or Password. Try demo buttons below.');
    }
  };

  const fillDemoAdmin = () => {
    setUserId('admin');
    setPassword('siva123');
    setError('');
  };

  const fillDemoSales = () => {
    setUserId('sales');
    setPassword('sales123');
    setError('');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-[#064e3b] to-emerald-950 flex items-center justify-center p-4 font-['Plus_Jakarta_Sans',sans-serif]">
      <div className="w-full max-w-md bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 overflow-hidden p-8 space-y-6">
        
        {/* Mandi Header */}
        <div className="text-center space-y-2">
          <div className="w-16 h-16 rounded-2xl bg-emerald-900 text-emerald-100 flex items-center justify-center mx-auto shadow-lg border border-emerald-700/50">
            <Building2 className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
              {settings.mandiName}
            </h1>
            <p className="text-xs text-emerald-800 font-semibold font-['Noto_Sans_Tamil',sans-serif]">
              {settings.tamilMandiName}
            </p>
          </div>
          <p className="text-xs text-slate-500 pt-1">
            Tender Coconut Commission Mandi ERP & Billing System
          </p>
        </div>

        {/* Login Form */}
        <form onSubmit={handleLoginSubmit} className="space-y-4 pt-2">
          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 px-3 py-2.5 rounded-xl text-xs flex items-center gap-2 font-medium">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 block">User ID</label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                placeholder="Enter user id (e.g. admin or sales)"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-3.5 py-2.5 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 block">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="password"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-3.5 py-2.5 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-[#047857] hover:bg-[#065f46] text-white py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md cursor-pointer active:scale-98"
          >
            <span>Login to Mandi ERP</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Quick Demo Credentials Bar */}
        <div className="border-t border-slate-100 pt-4 space-y-2">
          <p className="text-[11px] font-bold text-slate-400 text-center uppercase tracking-wider">
            Quick Demo Credentials
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={fillDemoAdmin}
              className="p-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 rounded-xl text-xs font-semibold flex flex-col items-center justify-center transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-1 font-bold">
                <Shield className="w-3.5 h-3.5 text-emerald-700" />
                <span>Admin Login</span>
              </div>
              <span className="text-[10px] text-emerald-700/80 font-mono mt-0.5">admin / siva123</span>
            </button>

            <button
              type="button"
              onClick={fillDemoSales}
              className="p-2 bg-slate-50 hover:bg-slate-100 text-slate-800 border border-slate-200 rounded-xl text-xs font-semibold flex flex-col items-center justify-center transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-1 font-bold">
                <Tag className="w-3.5 h-3.5 text-slate-600" />
                <span>Sales Login</span>
              </div>
              <span className="text-[10px] text-slate-500 font-mono mt-0.5">sales / sales123</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
