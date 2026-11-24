import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { Dashboard } from './components/Dashboard';
import { Clients } from './components/Clients';
import { Employees } from './components/Employees';
import { Bookings } from './components/Bookings';
import { DailyRoster } from './components/DailyRoster';
import { WeeklyRoster } from './components/WeeklyRoster';
import { WorkHours } from './components/WorkHours';
import { Invoices } from './components/Invoices';
import { Payments } from './components/Payments';
import { Reports } from './components/Reports';
import { Settings } from './components/Settings';
import { Quotations } from './components/Quotations';
import { Login } from './components/Login';
import { LoadingOverlay } from './components/LoadingSpinner';
import { RosterProvider } from './context/RosterContext';
import { getCurrentUser, logoutUser } from './services/storageService';
import { User } from './types';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(getCurrentUser());
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [authLoading, setAuthLoading] = useState<boolean>(false);
  const [loadingMessage, setLoadingMessage] = useState<string>('Loading...');

  useEffect(() => {
    const handleAuthChange = () => {
      setCurrentUser(getCurrentUser());
    };
    window.addEventListener('jfs_auth_changed', handleAuthChange);
    return () => window.removeEventListener('jfs_auth_changed', handleAuthChange);
  }, []);

  const handleLoginSuccess = (user: User) => {
    setLoadingMessage(`Welcome back, ${user.name}`);
    setAuthLoading(true);
    setTimeout(() => {
      setCurrentUser(user);
      setAuthLoading(false);
    }, 600);
  };

  const handleLogout = async () => {
    setLoadingMessage('Signing out of JFS Operations...');
    setAuthLoading(true);
    await logoutUser();
    setTimeout(() => {
      setCurrentUser(null);
      setAuthLoading(false);
    }, 400);
  };

  if (!currentUser) {
    return (
      <>
        {authLoading && (
          <LoadingOverlay message={loadingMessage} subMessage="Secure Authentication Gateway" />
        )}
        <Login onLoginSuccess={handleLoginSuccess} />
      </>
    );
  }

  return (
    <RosterProvider>
      <div className="flex h-screen bg-slate-100 font-sans overflow-hidden relative">
        {authLoading && (
          <LoadingOverlay message={loadingMessage} subMessage="Synchronizing Console Workspace" />
        )}

        {/* Sidebar Navigation */}
        <Sidebar currentTab={currentTab} setCurrentTab={setCurrentTab} onLogout={handleLogout} />

        {/* Main App Window */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <Header currentTab={currentTab} user={currentUser} onLogout={handleLogout} />

          <main className="flex-1 overflow-y-auto">
            {currentTab === 'dashboard' && <Dashboard />}
            {currentTab === 'quotations' && <Quotations onNavigateTab={setCurrentTab} />}
            {currentTab === 'clients' && <Clients />}
            {currentTab === 'employees' && <Employees />}
            {currentTab === 'bookings' && <Bookings />}
            {currentTab === 'daily-roster' && <DailyRoster />}
            {currentTab === 'weekly-roster' && <WeeklyRoster />}
            {currentTab === 'work-hours' && <WorkHours />}
            {currentTab === 'invoices' && <Invoices onNavigateTab={setCurrentTab} />}
            {currentTab === 'payments' && <Payments onNavigateTab={setCurrentTab} />}
            {currentTab === 'reports' && <Reports />}
            {currentTab === 'settings' && <Settings />}
          </main>
        </div>
      </div>
    </RosterProvider>
  );
}
