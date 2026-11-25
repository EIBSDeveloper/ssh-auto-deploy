import React, { useState, useEffect } from 'react';
import {
  Users,
  UserCheck,
  CalendarDays,
  CheckCircle,
  Clock,
  DollarSign,
  TrendingUp,
  AlertCircle,
  Briefcase,
  ArrowUpRight,
  FileCheck,
} from 'lucide-react';
import {
  getClients,
  getEmployees,
  getBookings,
  getWorkLogs,
  getInvoices,
  getPayments,
  getCompanySettings,
  getQuotations,
} from '../services/storageService';
import { Client, Employee, ServiceBooking, WorkLog, Invoice, Payment, CompanySettings, Quotation } from '../types';

export const Dashboard: React.FC = () => {
  const [clients, setClients] = useState<Client[]>(getClients());
  const [employees, setEmployees] = useState<Employee[]>(getEmployees());
  const [bookings, setBookings] = useState<ServiceBooking[]>(getBookings());
  const [workLogs, setWorkLogs] = useState<WorkLog[]>(getWorkLogs());
  const [invoices, setInvoices] = useState<Invoice[]>(getInvoices());
  const [payments, setPayments] = useState<Payment[]>(getPayments());
  const [quotations, setQuotations] = useState<Quotation[]>(getQuotations());
  const [settings, setSettings] = useState<CompanySettings>(getCompanySettings());
  const [dateFilter, setDateFilter] = useState('today');

  useEffect(() => {
    const handleUpdate = () => {
      setClients(getClients());
      setEmployees(getEmployees());
      setBookings(getBookings());
      setWorkLogs(getWorkLogs());
      setInvoices(getInvoices());
      setPayments(getPayments());
      setQuotations(getQuotations());
      setSettings(getCompanySettings());
    };
    window.addEventListener('jfs_data_updated', handleUpdate);
    return () => window.removeEventListener('jfs_data_updated', handleUpdate);
  }, []);

  const todayStr = new Date().toISOString().split('T')[0];

  // Calculations
  const activeClientsCount = clients.filter((c) => c.status === 'Active').length;
  const activeEmployeesCount = employees.filter((e) => e.status === 'Active').length;
  const todayBookings = bookings.filter((b) => b.serviceDate === todayStr);
  const completedTodayCount = todayBookings.filter((b) => b.status === 'Completed' || b.status === 'Approved' || b.status === 'Invoiced').length;
  const workingEmployeesCount = employees.filter((e) => e.availabilityStatus === 'Assigned').length;
  const availableEmployeesCount = employees.filter((e) => e.availabilityStatus === 'Available').length;

  const totalInvoiced = invoices.reduce((acc, inv) => acc + inv.totalAmount, 0);
  const totalCollected = payments.reduce((acc, p) => acc + p.amount, 0);
  const outstandingBalance = invoices.reduce((acc, inv) => acc + inv.balanceDue, 0);
  const overdueCount = invoices.filter((inv) => inv.status === 'Overdue' || (inv.status === 'Issued' && inv.dueDate < todayStr)).length;
  const openQuotesCount = quotations.filter((q) => q.status === 'Open').length;
  const quotationPipelineTotal = quotations.filter((q) => q.status === 'Open' || q.status === 'Won').reduce((acc, q) => acc + q.totalAmount, 0);

  const expiredVisasCount = employees.filter((e) => {
    if (!e.visaExpiryDate) return false;
    const exp = new Date(e.visaExpiryDate);
    exp.setHours(0, 0, 0, 0);
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return exp.getTime() < now.getTime();
  }).length;

  const expiringSoonVisasCount = employees.filter((e) => {
    if (!e.visaExpiryDate) return false;
    const exp = new Date(e.visaExpiryDate);
    exp.setHours(0, 0, 0, 0);
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const diffDays = Math.ceil((exp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return diffDays >= 0 && diffDays <= 30;
  }).length;

  return (
    <div className="p-8 space-y-8 bg-slate-50/50 min-h-full">
      {/* Top Bar with Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Operations Dashboard</h2>
          <p className="text-sm text-slate-500 mt-0.5">Real-time overview of field services, staffing, and revenue.</p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm text-slate-700 shadow-xs focus:outline-none focus:border-blue-500 font-medium"
          >
            <option value="today">Today ({todayStr})</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
          </select>
          <button className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2 rounded-xl text-sm shadow-md shadow-blue-500/20 transition-all flex items-center gap-2">
            <ArrowUpRight className="w-4 h-4" />
            <span>Export Report</span>
          </button>
        </div>
      </div>

      {/* Summary Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Active Clients */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active Clients</p>
            <h3 className="text-3xl font-bold text-slate-900 mt-2">{activeClientsCount}</h3>
            <p className="text-xs text-teal-600 font-medium mt-1">+{clients.length} Total registered</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
        </div>

        {/* Active Employees */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active Staff</p>
            <h3 className="text-3xl font-bold text-slate-900 mt-2">{activeEmployeesCount}</h3>
            {expiredVisasCount > 0 ? (
              <p className="text-xs text-rose-600 font-semibold mt-1 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                {expiredVisasCount} Visa Expired
              </p>
            ) : expiringSoonVisasCount > 0 ? (
              <p className="text-xs text-amber-600 font-semibold mt-1 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                {expiringSoonVisasCount} Visa Expiring Soon
              </p>
            ) : (
              <p className="text-xs text-blue-600 font-medium mt-1">{workingEmployeesCount} on duty today</p>
            )}
          </div>
          <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center">
            <UserCheck className="w-6 h-6" />
          </div>
        </div>

        {/* Today's Services */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Today's Services</p>
            <h3 className="text-3xl font-bold text-slate-900 mt-2">{todayBookings.length}</h3>
            <p className="text-xs text-emerald-600 font-medium mt-1">{completedTodayCount} Completed</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <CalendarDays className="w-6 h-6" />
          </div>
        </div>

        {/* Outstanding Balance */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Outstanding Balance</p>
            <h3 className="text-3xl font-bold text-slate-900 mt-2">
              {settings.currency} {outstandingBalance.toLocaleString()}
            </h3>
            <p className="text-xs text-amber-600 font-medium mt-1">{overdueCount} overdue invoices</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Secondary Financial & Sales Metrics Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-gradient-to-br from-blue-900 to-slate-900 text-white p-6 rounded-2xl shadow-lg flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400 uppercase font-semibold">Total Revenue Collected</p>
            <h4 className="text-2xl font-bold mt-1">
              {settings.currency} {totalCollected.toLocaleString()}
            </h4>
            <p className="text-xs text-teal-400 mt-1">From {payments.length} payment records</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-teal-400">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400 uppercase font-semibold">Total Invoiced Amount</p>
            <h4 className="text-2xl font-bold text-slate-900 mt-1">
              {settings.currency} {totalInvoiced.toLocaleString()}
            </h4>
            <p className="text-xs text-blue-600 mt-1">{invoices.length} invoices generated</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
            <Briefcase className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400 uppercase font-semibold">Quotation Leads</p>
            <h4 className="text-2xl font-bold text-slate-900 mt-1">
              {settings.currency} {quotationPipelineTotal.toLocaleString()}
            </h4>
            <p className="text-xs text-indigo-600 mt-1">{openQuotesCount} active open proposals</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
            <FileCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400 uppercase font-semibold">Staff Availability</p>
            <h4 className="text-2xl font-bold text-slate-900 mt-1">
              {availableEmployeesCount} Available
            </h4>
            <p className="text-xs text-emerald-600 mt-1">{workingEmployeesCount} on duty today</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
            <CheckCircle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* A. Today's Service Schedule Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Today's Service Schedule</h3>
            <p className="text-xs text-slate-500 mt-0.5">Active service assignments for {todayStr}</p>
          </div>
          <span className="bg-blue-50 text-blue-600 font-semibold text-xs px-3 py-1 rounded-full">
            {todayBookings.length} Bookings Today
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/75 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                <th className="py-3 px-6">Time</th>
                <th className="py-3 px-6">Client</th>
                <th className="py-3 px-6">Location</th>
                <th className="py-3 px-6">Assigned Employee</th>
                <th className="py-3 px-6">Service Type</th>
                <th className="py-3 px-6">Charge</th>
                <th className="py-3 px-6">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
              {todayBookings.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400 text-xs">
                    No service bookings scheduled for today.
                  </td>
                </tr>
              ) : (
                todayBookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3.5 px-6 font-medium text-slate-900 flex items-center gap-2">
                      <Clock className="w-4 h-4 text-blue-500" />
                      <span>
                        {b.startTime} - {b.endTime}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 font-semibold text-slate-900">{b.clientName}</td>
                    <td className="py-3.5 px-6 text-slate-600">{b.locationDetails}</td>
                    <td className="py-3.5 px-6">
                      <div className="flex flex-wrap gap-1">
                        {b.assignedEmployeeName ? (
                          <span className="bg-slate-100 text-slate-700 text-xs px-2 py-0.5 rounded-md font-medium">
                            {b.assignedEmployeeName}
                          </span>
                        ) : (
                          <span className="text-slate-400 text-xs italic">Unassigned</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-6 font-medium text-slate-800">{b.serviceType}</td>
                    <td className="py-3.5 px-6 font-semibold text-slate-900">
                      {settings.currency} {b.serviceCharge.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-6">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                          b.status === 'Completed' || b.status === 'Approved'
                            ? 'bg-emerald-50 text-emerald-700'
                            : b.status === 'In Progress'
                            ? 'bg-blue-50 text-blue-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            b.status === 'Completed' || b.status === 'Approved'
                              ? 'bg-emerald-500'
                              : b.status === 'In Progress'
                              ? 'bg-blue-500'
                              : 'bg-amber-500'
                          }`}
                        />
                        {b.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Two Column Grid: Employee Availability & Recent Invoices */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Employee Availability */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Employee Availability</h3>
              <p className="text-xs text-slate-500">Current duty status of field personnel</p>
            </div>
            <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-lg">
              {employees.length} Total Staff
            </span>
          </div>
          <div className="space-y-3">
            {employees.map((emp) => (
              <div key={emp.id} className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50/50">
                <div className="flex items-center gap-3">
                  <img
                    src={emp.profilePhoto || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80'}
                    alt={emp.name}
                    className="w-10 h-10 rounded-xl object-cover"
                  />
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">{emp.name}</h4>
                    <p className="text-xs text-slate-500">{emp.jobRole}</p>
                  </div>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    emp.availabilityStatus === 'Available'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : emp.availabilityStatus === 'Assigned'
                      ? 'bg-blue-50 text-blue-700 border border-blue-200'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {emp.availabilityStatus}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Invoices & Outstanding */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Recent Invoices</h3>
              <p className="text-xs text-slate-500">Latest billing statements and status</p>
            </div>
            <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg">
              {invoices.length} Invoices
            </span>
          </div>
          <div className="space-y-3">
            {invoices.map((inv) => (
              <div key={inv.id} className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50/50">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900">{inv.invoiceNumber}</span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-md font-medium ${
                        inv.status === 'Paid'
                          ? 'bg-emerald-50 text-emerald-700'
                          : inv.status === 'Issued'
                          ? 'bg-blue-50 text-blue-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {inv.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{inv.clientName}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-slate-900">
                    {settings.currency} {inv.totalAmount.toLocaleString()}
                  </p>
                  <p className="text-[11px] text-slate-400">Due: {inv.dueDate}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
