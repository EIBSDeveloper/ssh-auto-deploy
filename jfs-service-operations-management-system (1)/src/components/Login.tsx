import React, { useState } from 'react';
import {
  Sparkles,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  AlertCircle,
  Building2,
  KeyRound,
  UserCheck,
  CalendarCheck,
  Receipt,
  Users,
} from 'lucide-react';
import { loginUser, DEMO_USERS, DemoUserAccount } from '../services/storageService';
import { User } from '../types';
import { LoadingIcon } from './LoadingSpinner';

interface LoginProps {
  onLoginSuccess: (user: User) => void;
}

export const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState('admin@jfsservices.qa');
  const [password, setPassword] = useState('password123');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showForgotModal, setShowForgotModal] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsLoading(true);

    try {
      const authenticatedUser = await loginUser(email, password);
      onLoginSuccess(authenticatedUser);
    } catch (err: any) {
      setErrorMessage(err.message || 'Authentication failed. Please verify your credentials.');
      setIsLoading(false);
    }
  };

  const handleSelectDemoAccount = async (account: DemoUserAccount) => {
    setEmail(account.user.email);
    setPassword(account.password);
    setErrorMessage(null);
    setIsLoading(true);

    try {
      const authenticatedUser = await loginUser(account.user.email, account.password);
      onLoginSuccess(authenticatedUser);
    } catch (err: any) {
      setErrorMessage(err.message || 'Login failed.');
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-4 sm:p-6 lg:p-8 relative overflow-hidden font-sans">
      {/* Background ambient lighting effects for light theme */}
      <div className="absolute top-1/4 -left-32 w-96 h-96 bg-blue-100/60 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 -right-32 w-96 h-96 bg-teal-100/60 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-0 inset-x-0 h-40 bg-gradient-to-b from-blue-50/60 to-transparent pointer-events-none" />

      {/* Main Container - 12 columns split */}
      <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 bg-white border border-slate-200 rounded-3xl shadow-xl shadow-slate-200/70 overflow-hidden z-10">
        
        {/* LEFT SECTION: Enterprise Showcase & Platform Info (5 cols on desktop, order-2 on mobile) */}
        <div className="lg:col-span-5 bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 p-8 sm:p-10 flex flex-col justify-between relative overflow-hidden text-white order-2 lg:order-1">
          <div className="absolute -right-16 -top-16 w-56 h-56 bg-blue-500/15 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute -left-16 -bottom-16 w-56 h-56 bg-teal-500/10 rounded-full blur-2xl pointer-events-none" />

          <div className="space-y-6 relative z-10">
            {/* Top Badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/15 border border-blue-400/30 text-blue-300 text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
              <span>Enterprise Grade Security</span>
            </div>

            {/* Main Headline */}
            <div>
              <h3 className="text-2xl font-bold text-white tracking-tight leading-snug">
                Complete Operations & Billing Command Center
              </h3>
              <p className="text-xs text-slate-300 mt-2.5 leading-relaxed">
                Empowering facility teams with live weekly roster scheduling, daily dispatch tracking,
                invoicing, and payment collection automation.
              </p>
            </div>

            {/* Platform Feature Cards */}
            <div className="space-y-3 pt-2">
              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 flex items-center gap-3 backdrop-blur-xs">
                <div className="w-9 h-9 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
                  <CalendarCheck className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white">Daily & Weekly Roster Sync</h4>
                  <p className="text-[11px] text-slate-300">Live work order and client assignments</p>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 flex items-center gap-3 backdrop-blur-xs">
                <div className="w-9 h-9 rounded-xl bg-teal-500/20 text-teal-400 flex items-center justify-center shrink-0">
                  <Receipt className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white">Invoices & Collections</h4>
                  <p className="text-[11px] text-slate-300">Total, paid, and pending balance tracking</p>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 flex items-center gap-3 backdrop-blur-xs">
                <div className="w-9 h-9 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white">Multi-Role Access Control</h4>
                  <p className="text-[11px] text-slate-300">Admin, Operations, Finance & Supervisor</p>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Security Badges */}
          <div className="pt-6 mt-6 border-t border-white/10 text-[11px] text-slate-400 space-y-1 relative z-10">
            <div className="flex items-center justify-between">
              <span>Security Standard</span>
              <span className="font-mono text-xs text-teal-400 font-medium">TLS 1.3 / AES-256</span>
            </div>
            <p>JFS Enterprise Operations v2.4 • Doha, Qatar</p>
          </div>
        </div>

        {/* RIGHT SECTION: Sign In Console (7 cols on desktop, order-1 on mobile) */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between bg-white order-1 lg:order-2">
          <div>
            {/* Brand Header */}
            <div className="flex items-center gap-3 mb-6">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-blue-600 to-teal-500 flex items-center justify-center text-white shadow-lg shadow-blue-500/25">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h1 className="font-extrabold text-slate-900 text-lg tracking-tight">JFS Operations</h1>
                <p className="text-xs text-slate-500">Facility & Cleaning Management Cloud</p>
              </div>
            </div>

            <div className="mb-6">
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Sign In to Console</h2>
              <p className="text-xs text-slate-500 mt-1">
                Enter your work credentials or choose a pre-configured demo account below.
              </p>
            </div>

            {/* Error Message */}
            {errorMessage && (
              <div className="mb-5 p-3.5 bg-rose-50 border border-rose-200 rounded-2xl flex items-center gap-2.5 text-rose-700 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Sign In Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Email Field */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                  Work Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@jfsservices.qa"
                    disabled={isLoading}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-hidden focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 transition-all disabled:opacity-50"
                  />
                </div>
              </div>

              {/* Password Field */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(true)}
                    className="text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline transition-colors"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    disabled={isLoading}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-10 pr-11 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-hidden focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 transition-all disabled:opacity-50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Remember Me */}
              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-slate-300 bg-white text-blue-600 focus:ring-blue-500/30"
                  />
                  <span className="text-xs text-slate-600">Keep me signed in for 30 days</span>
                </label>
              </div>

              {/* Submit Button with Loading Icon */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full mt-2 bg-gradient-to-r from-blue-600 to-teal-600 hover:from-blue-700 hover:to-teal-700 text-white font-semibold py-3 px-4 rounded-xl text-sm shadow-md shadow-blue-500/20 hover:shadow-lg hover:shadow-blue-500/30 transition-all flex items-center justify-center gap-2.5 disabled:opacity-70 disabled:cursor-not-allowed group cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <LoadingIcon size="sm" variant="white" />
                    <span>Authenticating credentials...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In to Console</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Quick Demo Accounts Header */}
          <div className="mt-6 pt-5 border-t border-slate-200">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                1-Click Quick Demo Sign In
              </span>
              <span className="text-[10px] text-teal-700 font-semibold bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200">
                Instant Access
              </span>
            </div>

            {/* Quick Demo Buttons Row 1 */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {DEMO_USERS.slice(0, 3).map((account) => (
                <button
                  key={account.user.id}
                  type="button"
                  onClick={() => handleSelectDemoAccount(account)}
                  disabled={isLoading}
                  className="p-2.5 rounded-xl bg-slate-50 hover:bg-blue-50/80 border border-slate-200 hover:border-blue-300 text-left transition-all group disabled:opacity-50 cursor-pointer shadow-2xs"
                >
                  <div className="flex items-center gap-2">
                    <img
                      src={account.user.avatar}
                      alt={account.user.name}
                      className="w-7 h-7 rounded-lg object-cover ring-1 ring-slate-200 group-hover:ring-blue-300"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-800 truncate group-hover:text-blue-700 transition-colors">
                        {account.user.name.split(' ')[0]}
                      </p>
                      <p className="text-[10px] text-slate-500 truncate">{account.user.role}</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>

            {/* Quick Demo Buttons Row 2 for Supervisor and Employee */}
            <div className="grid grid-cols-2 gap-2 mt-2">
              {DEMO_USERS.slice(3, 5).map((account) => (
                <button
                  key={account.user.id}
                  type="button"
                  onClick={() => handleSelectDemoAccount(account)}
                  disabled={isLoading}
                  className="p-2.5 rounded-xl bg-slate-50 hover:bg-blue-50/80 border border-slate-200 hover:border-blue-300 text-left transition-all group disabled:opacity-50 cursor-pointer shadow-2xs"
                >
                  <div className="flex items-center gap-2">
                    <img
                      src={account.user.avatar}
                      alt={account.user.name}
                      className="w-7 h-7 rounded-lg object-cover ring-1 ring-slate-200 group-hover:ring-blue-300"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-800 truncate group-hover:text-blue-700 transition-colors">
                        {account.user.name.split(' ')[0]}
                      </p>
                      <p className="text-[10px] text-slate-500 truncate">{account.user.role}</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

      </div>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 text-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-base">Account Security Recovery</h3>
                <p className="text-xs text-slate-500">Password Reset Instructions</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              In this demo environment, passwords for all standard accounts are set to{' '}
              <span className="font-mono text-blue-700 font-bold bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                password123
              </span>
              . You can also click any of the 1-click demo buttons on the right side of the console to sign in immediately.
            </p>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setShowForgotModal(false)}
                className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl text-xs font-semibold transition-all shadow-sm"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
