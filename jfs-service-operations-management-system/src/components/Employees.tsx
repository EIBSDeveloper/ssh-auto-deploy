import React, { useState, useEffect } from 'react';
import {
  Users,
  Plus,
  Search,
  Phone,
  Mail,
  Trash2,
  X,
  UserCheck,
  AlertTriangle,
  Clock,
  ShieldAlert,
  ShieldCheck,
  FileCheck2,
  Calendar,
  CreditCard,
  Edit,
  Eye,
  RefreshCw,
  CheckCircle2,
  Globe,
  Filter,
} from 'lucide-react';
import { getEmployees, saveEmployees, addAuditLog } from '../services/storageService';
import { Employee, EmployeeStatus, EmploymentType } from '../types';

export interface VisaStatusInfo {
  status: 'Expired' | 'Expiring Soon' | 'Expiring in 60d' | 'Valid' | 'Not Set';
  daysLeft: number;
  label: string;
  badgeClass: string;
  indicatorClass: string;
}

export const getVisaStatus = (expiryDate?: string): VisaStatusInfo => {
  if (!expiryDate) {
    return {
      status: 'Not Set',
      daysLeft: 9999,
      label: 'Not Configured',
      badgeClass: 'bg-slate-100 text-slate-600 border border-slate-200',
      indicatorClass: 'bg-slate-400',
    };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const exp = new Date(expiryDate);
  exp.setHours(0, 0, 0, 0);

  const diffTime = exp.getTime() - today.getTime();
  const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (daysLeft < 0) {
    const daysAgo = Math.abs(daysLeft);
    return {
      status: 'Expired',
      daysLeft,
      label: `Expired ${daysAgo} day${daysAgo === 1 ? '' : 's'} ago`,
      badgeClass: 'bg-rose-50 text-rose-700 border border-rose-300 font-bold',
      indicatorClass: 'bg-rose-500 animate-pulse',
    };
  } else if (daysLeft <= 30) {
    return {
      status: 'Expiring Soon',
      daysLeft,
      label: `Expires in ${daysLeft} day${daysLeft === 1 ? '' : 's'}`,
      badgeClass: 'bg-amber-50 text-amber-800 border border-amber-300 font-semibold',
      indicatorClass: 'bg-amber-500 animate-pulse',
    };
  } else if (daysLeft <= 60) {
    return {
      status: 'Expiring in 60d',
      daysLeft,
      label: `Expires in ${daysLeft} days`,
      badgeClass: 'bg-yellow-50 text-yellow-800 border border-yellow-300 font-medium',
      indicatorClass: 'bg-yellow-500',
    };
  } else {
    return {
      status: 'Valid',
      daysLeft,
      label: `Valid · ${daysLeft}d left`,
      badgeClass: 'bg-emerald-50 text-emerald-700 border border-emerald-300 font-medium',
      indicatorClass: 'bg-emerald-500',
    };
  }
};

export const Employees: React.FC = () => {
  const [employees, setEmployees] = useState<Employee[]>(getEmployees());
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [visaFilter, setVisaFilter] = useState<string>('All');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingEmp, setEditingEmp] = useState<Employee | null>(null);
  const [viewingEmp, setViewingEmp] = useState<Employee | null>(null);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  // Form State
  const defaultFormState: Partial<Employee> = {
    name: '',
    email: '',
    contactNumber: '+974 ',
    address: 'Doha, Qatar',
    jobRole: 'Cleaning Technician',
    employmentType: 'Full-Time',
    status: 'Active',
    availabilityStatus: 'Available',
    skills: ['General Cleaning'],
    weeklyWorkingDays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Sat'],
    weeklyOffDays: ['Fri'],
    remarks: '',
    // Visa
    qidNumber: '',
    visaNumber: '',
    visaType: 'Work Residence Permit',
    visaIssueDate: '',
    visaExpiryDate: '',
    // Passport
    passportNumber: '',
    passportCountry: 'Philippines',
    nationality: 'Filipino',
    passportIssueDate: '',
    passportExpiryDate: '',
  };

  const [formData, setFormData] = useState<Partial<Employee>>(defaultFormState);
  const [formTab, setFormTab] = useState<'general' | 'visa' | 'passport'>('general');

  useEffect(() => {
    const handleUpdate = () => setEmployees(getEmployees());
    window.addEventListener('jfs_data_updated', handleUpdate);
    return () => window.removeEventListener('jfs_data_updated', handleUpdate);
  }, []);

  // Compute Visa Expiry alerts
  const expiredEmployees = employees.filter((e) => getVisaStatus(e.visaExpiryDate).status === 'Expired');
  const expiringSoonEmployees = employees.filter((e) => getVisaStatus(e.visaExpiryDate).status === 'Expiring Soon');
  const expiring60dEmployees = employees.filter((e) => getVisaStatus(e.visaExpiryDate).status === 'Expiring in 60d');
  const validEmployees = employees.filter((e) => getVisaStatus(e.visaExpiryDate).status === 'Valid');

  const filteredEmployees = employees.filter((emp) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      emp.name.toLowerCase().includes(q) ||
      emp.email.toLowerCase().includes(q) ||
      emp.jobRole.toLowerCase().includes(q) ||
      emp.employeeId.toLowerCase().includes(q) ||
      (emp.qidNumber && emp.qidNumber.toLowerCase().includes(q)) ||
      (emp.visaNumber && emp.visaNumber.toLowerCase().includes(q)) ||
      (emp.passportNumber && emp.passportNumber.toLowerCase().includes(q)) ||
      (emp.passportCountry && emp.passportCountry.toLowerCase().includes(q));

    const matchesStatus = statusFilter === 'All' || emp.status === statusFilter;

    const visaStat = getVisaStatus(emp.visaExpiryDate).status;
    let matchesVisa = true;
    if (visaFilter === 'Expired') matchesVisa = visaStat === 'Expired';
    else if (visaFilter === 'ExpiringSoon') matchesVisa = visaStat === 'Expiring Soon';
    else if (visaFilter === 'Expiring60d') matchesVisa = visaStat === 'Expiring Soon' || visaStat === 'Expiring in 60d';
    else if (visaFilter === 'Valid') matchesVisa = visaStat === 'Valid';

    return matchesSearch && matchesStatus && matchesVisa;
  });

  const openAddModal = () => {
    setEditingEmp(null);
    setFormData(defaultFormState);
    setFormTab('general');
    setShowAddModal(true);
  };

  const openEditModal = (emp: Employee) => {
    setEditingEmp(emp);
    setFormData({ ...emp });
    setFormTab('general');
    setShowAddModal(true);
  };

  const handleSaveEmployee = (e: React.FormEvent) => {
    e.preventDefault();

    if (editingEmp) {
      // Edit existing employee
      const updatedList = employees.map((emp) => {
        if (emp.id === editingEmp.id) {
          return {
            ...emp,
            ...formData,
            skills: typeof formData.skills === 'string'
              ? (formData.skills as string).split(',').map((s) => s.trim()).filter(Boolean)
              : formData.skills || emp.skills,
          } as Employee;
        }
        return emp;
      });

      saveEmployees(updatedList);
      addAuditLog(
        'Update Employee',
        `Updated details and visa compliance for ${formData.name || editingEmp.name}`,
        'Employee',
        editingEmp.id
      );
    } else {
      // Create new employee
      const id = 'emp-' + Math.random().toString(36).substring(2, 9);
      const employeeId = 'JFS-E-' + Math.floor(100 + Math.random() * 900);
      const newEmployee: Employee = {
        id,
        employeeId,
        name: formData.name || 'New Employee',
        profilePhoto:
          formData.profilePhoto ||
          'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
        contactNumber: formData.contactNumber || '+974 0000 0000',
        email: formData.email || 'employee@jfsservices.qa',
        address: formData.address || 'Doha, Qatar',
        jobRole: formData.jobRole || 'Cleaning Technician',
        joiningDate: formData.joiningDate || new Date().toISOString().split('T')[0],
        employmentType: (formData.employmentType as EmploymentType) || 'Full-Time',
        status: (formData.status as EmployeeStatus) || 'Active',
        skills: typeof formData.skills === 'string'
          ? (formData.skills as string).split(',').map((s) => s.trim()).filter(Boolean)
          : formData.skills || ['General Cleaning'],
        weeklyWorkingDays: formData.weeklyWorkingDays || ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Sat'],
        weeklyOffDays: formData.weeklyOffDays || ['Fri'],
        availabilityStatus: 'Available',
        remarks: formData.remarks || '',

        // Qatar Visa Details
        qidNumber: formData.qidNumber || '',
        visaNumber: formData.visaNumber || '',
        visaType: formData.visaType || 'Work Residence Permit',
        visaIssueDate: formData.visaIssueDate || '',
        visaExpiryDate: formData.visaExpiryDate || '',

        // Passport Details
        passportNumber: formData.passportNumber || '',
        passportCountry: formData.passportCountry || 'Qatar',
        nationality: formData.nationality || '',
        passportIssueDate: formData.passportIssueDate || '',
        passportExpiryDate: formData.passportExpiryDate || '',
      };

      const updated = [newEmployee, ...employees];
      saveEmployees(updated);
      addAuditLog(
        'Create Employee',
        `Registered employee ${newEmployee.name} (${newEmployee.employeeId}) with Visa & Passport details`,
        'Employee',
        newEmployee.id
      );
    }

    setShowAddModal(false);
  };

  const deleteEmployee = (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete employee ${name}?`)) {
      const updated = employees.filter((e) => e.id !== id);
      saveEmployees(updated);
      addAuditLog('Delete Employee', `Deleted employee ${name}`, 'Employee', id);
    }
  };

  const handleQuickRenewVisa = (emp: Employee) => {
    const nextYear = new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 1);
    const newExpiry = nextYear.toISOString().split('T')[0];
    const today = new Date().toISOString().split('T')[0];

    const updated = employees.map((e) => {
      if (e.id === emp.id) {
        return {
          ...e,
          visaIssueDate: today,
          visaExpiryDate: newExpiry,
        };
      }
      return e;
    });

    saveEmployees(updated);
    addAuditLog(
      'Renew Visa',
      `Extended Qatar visa validity for ${emp.name} until ${newExpiry}`,
      'Employee',
      emp.id
    );

    if (viewingEmp && viewingEmp.id === emp.id) {
      setViewingEmp({
        ...viewingEmp,
        visaIssueDate: today,
        visaExpiryDate: newExpiry,
      });
    }
  };

  return (
    <div className="p-8 space-y-6 bg-slate-50/50 min-h-full">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Employee Management</h2>
            <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-700">
              {employees.length} Personnel
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage personnel, Qatar residency permits, visa expiry tracking, and passport compliance.
          </p>
        </div>
        <button
          onClick={openAddModal}
          className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2.5 rounded-xl text-sm shadow-md shadow-blue-500/20 transition-all flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>Register New Employee</span>
        </button>
      </div>

      {/* VISA EXPIRY NOTIFICATION BANNER */}
      {(expiredEmployees.length > 0 || expiringSoonEmployees.length > 0) && !bannerDismissed && (
        <div className="relative overflow-hidden rounded-2xl border border-rose-200 bg-gradient-to-r from-rose-50 via-amber-50 to-orange-50 p-5 shadow-xs transition-all">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-rose-500/25">
                <AlertTriangle className="w-6 h-6 animate-bounce" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-bold text-rose-950 text-base">
                    Visa Expiry & Legal Compliance Alert
                  </h3>
                  {expiredEmployees.length > 0 && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-600 text-white shadow-xs">
                      {expiredEmployees.length} Expired
                    </span>
                  )}
                  {expiringSoonEmployees.length > 0 && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500 text-white shadow-xs">
                      {expiringSoonEmployees.length} Expiring in ≤30 days
                    </span>
                  )}
                </div>
                <p className="text-xs text-rose-900/80 leading-relaxed max-w-3xl">
                  {expiredEmployees.length > 0 ? (
                    <>
                      <strong>Action Required:</strong> Immediate Qatar Ministry of Interior (MOI) renewal required for{' '}
                      <strong>{expiredEmployees.map((e) => e.name).join(', ')}</strong> to prevent residency fines and work suspension.{' '}
                    </>
                  ) : null}
                  {expiringSoonEmployees.length > 0 && (
                    <>
                      Upcoming renewals needed for{' '}
                      <strong>{expiringSoonEmployees.map((e) => `${e.name} (${getVisaStatus(e.visaExpiryDate).label})`).join(', ')}</strong>.
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {expiredEmployees.length > 0 && (
                <button
                  onClick={() => setVisaFilter(visaFilter === 'Expired' ? 'All' : 'Expired')}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-xs transition-all flex items-center gap-1.5"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>{visaFilter === 'Expired' ? 'Show All' : 'Filter Expired'}</span>
                </button>
              )}
              {expiringSoonEmployees.length > 0 && (
                <button
                  onClick={() => setVisaFilter(visaFilter === 'ExpiringSoon' ? 'All' : 'ExpiringSoon')}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white shadow-xs transition-all flex items-center gap-1.5"
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>{visaFilter === 'ExpiringSoon' ? 'Show All' : 'Filter Expiring Soon'}</span>
                </button>
              )}
              <button
                onClick={() => setBannerDismissed(true)}
                className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-200/50 transition-colors"
                title="Dismiss banner"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* KPI Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">Total Personnel</span>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{employees.length}</p>
          <span className="text-[11px] text-slate-500">Registered staff</span>
        </div>

        <div
          onClick={() => setVisaFilter(visaFilter === 'Expired' ? 'All' : 'Expired')}
          className={`p-4 rounded-2xl border shadow-xs cursor-pointer transition-all ${
            visaFilter === 'Expired'
              ? 'bg-rose-100 border-rose-400 ring-2 ring-rose-500/30'
              : expiredEmployees.length > 0
              ? 'bg-rose-50/70 border-rose-200 hover:bg-rose-100/60'
              : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-rose-700 uppercase flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
              Expired Visas
            </span>
            {expiredEmployees.length > 0 && (
              <span className="w-2 h-2 rounded-full bg-rose-600 animate-ping" />
            )}
          </div>
          <p className="text-2xl font-bold text-rose-700 mt-2">{expiredEmployees.length}</p>
          <span className="text-[11px] text-rose-600 font-medium">
            {expiredEmployees.length > 0 ? 'Urgent renewal needed' : 'Zero expired'}
          </span>
        </div>

        <div
          onClick={() => setVisaFilter(visaFilter === 'ExpiringSoon' ? 'All' : 'ExpiringSoon')}
          className={`p-4 rounded-2xl border shadow-xs cursor-pointer transition-all ${
            visaFilter === 'ExpiringSoon'
              ? 'bg-amber-100 border-amber-400 ring-2 ring-amber-500/30'
              : expiringSoonEmployees.length > 0
              ? 'bg-amber-50/70 border-amber-200 hover:bg-amber-100/60'
              : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-800 uppercase flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-amber-600" />
              Expiring ≤ 30 Days
            </span>
          </div>
          <p className="text-2xl font-bold text-amber-800 mt-2">{expiringSoonEmployees.length}</p>
          <span className="text-[11px] text-amber-700 font-medium">Due for renewal</span>
        </div>

        <div
          onClick={() => setVisaFilter(visaFilter === 'Expiring60d' ? 'All' : 'Expiring60d')}
          className={`p-4 rounded-2xl border shadow-xs cursor-pointer transition-all ${
            visaFilter === 'Expiring60d'
              ? 'bg-yellow-100 border-yellow-400 ring-2 ring-yellow-500/30'
              : 'bg-white border-slate-200 hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-yellow-800 uppercase">Expiring 31-60d</span>
            <Calendar className="w-3.5 h-3.5 text-yellow-600" />
          </div>
          <p className="text-2xl font-bold text-yellow-800 mt-2">{expiring60dEmployees.length}</p>
          <span className="text-[11px] text-yellow-700">Scheduled buffer</span>
        </div>

        <div
          onClick={() => setVisaFilter(visaFilter === 'Valid' ? 'All' : 'Valid')}
          className={`p-4 rounded-2xl border shadow-xs cursor-pointer transition-all ${
            visaFilter === 'Valid'
              ? 'bg-emerald-100 border-emerald-400 ring-2 ring-emerald-500/30'
              : 'bg-white border-slate-200 hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-800 uppercase flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              Valid Visas
            </span>
          </div>
          <p className="text-2xl font-bold text-emerald-800 mt-2">{validEmployees.length}</p>
          <span className="text-[11px] text-emerald-700">Fully compliant</span>
        </div>
      </div>

      {/* Search & Filter Controls */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Search */}
        <div className="relative flex-1 max-w-lg">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name, ID, QID, Visa #, Passport #, nationality..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-sm text-slate-700 focus:outline-none focus:border-blue-500"
          />
        </div>

        {/* Filters Group */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Visa Status Filter Dropdown / Pills */}
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl text-xs font-medium">
            <span className="text-slate-400 px-2 flex items-center gap-1">
              <Filter className="w-3 h-3" />
              Visa:
            </span>
            <button
              onClick={() => setVisaFilter('All')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                visaFilter === 'All' ? 'bg-white text-slate-900 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setVisaFilter('Expired')}
              className={`px-2.5 py-1.5 rounded-lg transition-all flex items-center gap-1 ${
                visaFilter === 'Expired'
                  ? 'bg-rose-600 text-white shadow-xs font-bold'
                  : 'text-rose-700 hover:bg-rose-50'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
              Expired ({expiredEmployees.length})
            </button>
            <button
              onClick={() => setVisaFilter('ExpiringSoon')}
              className={`px-2.5 py-1.5 rounded-lg transition-all flex items-center gap-1 ${
                visaFilter === 'ExpiringSoon'
                  ? 'bg-amber-600 text-white shadow-xs font-bold'
                  : 'text-amber-700 hover:bg-amber-50'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
              ≤30d ({expiringSoonEmployees.length})
            </button>
            <button
              onClick={() => setVisaFilter('Valid')}
              className={`px-2.5 py-1.5 rounded-lg transition-all ${
                visaFilter === 'Valid'
                  ? 'bg-emerald-600 text-white shadow-xs font-bold'
                  : 'text-emerald-700 hover:bg-emerald-50'
              }`}
            >
              Valid ({validEmployees.length})
            </button>
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:border-blue-500"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="On Leave">On Leave</option>
            <option value="Sick Leave">Sick Leave</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
      </div>

      {/* EMPLOYEES TABLE WITH VISA & PASSPORT DETAILS */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-5">Employee & QID</th>
                <th className="py-3 px-5">Job Role</th>
                <th className="py-3 px-5">Visa Details & Dates</th>
                <th className="py-3 px-5">Visa Status</th>
                <th className="py-3 px-5">Passport Details</th>
                <th className="py-3 px-5">Duty Status</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
              {filteredEmployees.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-14 text-center text-slate-400">
                    <Users className="w-10 h-10 mx-auto mb-2 text-slate-300 stroke-1" />
                    <p className="font-semibold text-slate-600">No employees match the filter criteria</p>
                    <p className="text-xs text-slate-400 mt-1">Try clearing your search query or visa filter.</p>
                  </td>
                </tr>
              ) : (
                filteredEmployees.map((emp) => {
                  const visaStatus = getVisaStatus(emp.visaExpiryDate);
                  return (
                    <tr
                      key={emp.id}
                      className={`hover:bg-slate-50/70 transition-colors ${
                        visaStatus.status === 'Expired'
                          ? 'bg-rose-50/30'
                          : visaStatus.status === 'Expiring Soon'
                          ? 'bg-amber-50/30'
                          : ''
                      }`}
                    >
                      {/* Name & Qatar ID */}
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3">
                          <img
                            src={emp.profilePhoto}
                            alt={emp.name}
                            className="w-10 h-10 rounded-xl object-cover shadow-xs border border-slate-200"
                          />
                          <div>
                            <p className="font-bold text-slate-900 leading-snug">{emp.name}</p>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-[11px] font-mono text-slate-400 font-medium">
                                {emp.employeeId}
                              </span>
                              {emp.qidNumber && (
                                <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded font-mono font-medium">
                                  QID: {emp.qidNumber}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Job Role */}
                      <td className="py-4 px-5">
                        <p className="font-semibold text-slate-800 text-sm">{emp.jobRole}</p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-[11px] text-slate-400">{emp.employmentType}</span>
                          <span className="text-slate-300">•</span>
                          <span className="text-[11px] text-slate-400">{emp.contactNumber}</span>
                        </div>
                      </td>

                      {/* Visa Details & Dates */}
                      <td className="py-4 px-5">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-semibold text-slate-900 font-mono">
                              {emp.visaNumber || 'Pending Visa #'}
                            </span>
                            {emp.visaType && (
                              <span className="text-[10px] px-1.5 py-0.2 rounded bg-blue-50 text-blue-700 font-medium">
                                {emp.visaType}
                              </span>
                            )}
                          </div>
                          <div className="text-xs space-y-0.5">
                            <div className="flex items-center gap-1 text-slate-500">
                              <span className="text-[10px] uppercase font-bold text-slate-400 w-12">Issue:</span>
                              <span className="font-mono text-slate-700">
                                {emp.visaIssueDate || 'Not specified'}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 text-slate-500">
                              <span className="text-[10px] uppercase font-bold text-slate-400 w-12">Expire:</span>
                              <span
                                className={`font-mono font-bold ${
                                  visaStatus.status === 'Expired'
                                    ? 'text-rose-600'
                                    : visaStatus.status === 'Expiring Soon'
                                    ? 'text-amber-700'
                                    : 'text-slate-800'
                                }`}
                              >
                                {emp.visaExpiryDate || 'Not specified'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Visa Status Badge */}
                      <td className="py-4 px-5">
                        <div className="space-y-1.5">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs ${visaStatus.badgeClass}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${visaStatus.indicatorClass}`} />
                            {visaStatus.status}
                          </span>
                          <p className="text-[11px] text-slate-500 font-medium">
                            {visaStatus.label}
                          </p>
                        </div>
                      </td>

                      {/* Passport Details */}
                      <td className="py-4 px-5">
                        <div className="space-y-1 text-xs">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-semibold text-slate-900">
                              {emp.passportNumber || 'No Passport'}
                            </span>
                            {emp.passportCountry && (
                              <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-100 text-slate-700 font-medium">
                                {emp.passportCountry}
                              </span>
                            )}
                          </div>
                          {emp.passportExpiryDate ? (
                            <p className="text-[11px] text-slate-500">
                              Exp: <span className="font-mono text-slate-700">{emp.passportExpiryDate}</span>
                            </p>
                          ) : (
                            <p className="text-[11px] text-slate-400 italic">No expiry set</p>
                          )}
                        </div>
                      </td>

                      {/* Duty Status */}
                      <td className="py-4 px-5">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${
                            emp.status === 'Active'
                              ? 'bg-emerald-50 text-emerald-700'
                              : emp.status === 'On Leave'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {emp.status}
                        </span>
                        <p className="text-[10px] text-slate-400 mt-0.5">{emp.availabilityStatus}</p>
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setViewingEmp(emp)}
                            className="p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                            title="View Visa & Passport Compliance"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => openEditModal(emp)}
                            className="p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors"
                            title="Edit Employee & Documents"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => deleteEmployee(emp.id, emp.name)}
                            className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 transition-colors"
                            title="Delete Employee"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD / EDIT EMPLOYEE MODAL WITH VISA & PASSPORT TABS */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    {editingEmp ? `Edit Employee - ${editingEmp.name}` : 'Register New Employee'}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Collect staff profile, Qatar residency permit (QID), visa, and passport dates.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Section Tabs */}
            <div className="flex items-center gap-2 border-b border-slate-100 pt-4 pb-2 shrink-0">
              <button
                type="button"
                onClick={() => setFormTab('general')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  formTab === 'general'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>1. Personal & Job</span>
              </button>
              <button
                type="button"
                onClick={() => setFormTab('visa')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  formTab === 'visa'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>2. Qatar Visa & QID</span>
                {formData.visaExpiryDate && (
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setFormTab('passport')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  formTab === 'passport'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>3. Passport Details</span>
              </button>
            </div>

            {/* Form Content */}
            <form onSubmit={handleSaveEmployee} className="space-y-4 pt-4 overflow-y-auto flex-1 pr-1">
              {/* TAB 1: GENERAL & JOB */}
              {formTab === 'general' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Maria Santos"
                      value={formData.name || ''}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                        Job Role *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Senior Cleaning Specialist"
                        value={formData.jobRole || ''}
                        onChange={(e) => setFormData({ ...formData, jobRole: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                        Employment Type
                      </label>
                      <select
                        value={formData.employmentType || 'Full-Time'}
                        onChange={(e) => setFormData({ ...formData, employmentType: e.target.value as EmploymentType })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-blue-500"
                      >
                        <option value="Full-Time">Full-Time</option>
                        <option value="Part-Time">Part-Time</option>
                        <option value="Contractor">Contractor</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                        Contact Number *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="+974 7711 8899"
                        value={formData.contactNumber || ''}
                        onChange={(e) => setFormData({ ...formData, contactNumber: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-blue-500 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="maria.s@jfsservices.qa"
                        value={formData.email || ''}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                        Status
                      </label>
                      <select
                        value={formData.status || 'Active'}
                        onChange={(e) => setFormData({ ...formData, status: e.target.value as EmployeeStatus })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-blue-500"
                      >
                        <option value="Active">Active</option>
                        <option value="On Leave">On Leave</option>
                        <option value="Sick Leave">Sick Leave</option>
                        <option value="Inactive">Inactive</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                        Residential Address in Qatar
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Al Mansoura, Doha"
                        value={formData.address || ''}
                        onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                      Skills & Capabilities (comma-separated)
                    </label>
                    <input
                      type="text"
                      placeholder="Deep Cleaning, Floor Polishing, High Glass Cleaning, Sanitization"
                      value={Array.isArray(formData.skills) ? formData.skills.join(', ') : (formData.skills || '')}
                      onChange={(e) => setFormData({ ...formData, skills: e.target.value as any })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              )}

              {/* TAB 2: QATAR VISA & QID (RESIDENCY) */}
              {formTab === 'visa' && (
                <div className="space-y-4">
                  <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 text-xs text-blue-900 flex items-start gap-2.5">
                    <CreditCard className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
                    <div>
                      <p className="font-semibold">Qatar Residency Permit & Visa Compliance</p>
                      <p className="text-blue-800/80 mt-0.5">
                        Dates are automatically monitored. If a visa expires or enters the 30-day renewal window, alerts are triggered for management.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                        Qatar ID (QID Number)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 28860801234 (11 Digits)"
                        value={formData.qidNumber || ''}
                        onChange={(e) => setFormData({ ...formData, qidNumber: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:border-blue-500"
                      />
                      <span className="text-[10px] text-slate-400">11-digit Qatar Resident ID</span>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                        Visa / RP Number
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. QA-RP-2024-881920"
                        value={formData.visaNumber || ''}
                        onChange={(e) => setFormData({ ...formData, visaNumber: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                      Visa Type
                    </label>
                    <select
                      value={formData.visaType || 'Work Residence Permit'}
                      onChange={(e) => setFormData({ ...formData, visaType: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-blue-500"
                    >
                      <option value="Work Residence Permit">Work Residence Permit (Company Sponsorship)</option>
                      <option value="Transferable Visa">Transferable Work Visa</option>
                      <option value="Business Visa">Business / Commercial Mission Visa</option>
                      <option value="Family Sponsorship">Family / Freelance Sponsorship (NOC)</option>
                      <option value="Temporary Work Permit">Temporary Work Permit</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase mb-1 flex items-center justify-between">
                        <span>Visa Issue Date</span>
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      </label>
                      <input
                        type="date"
                        value={formData.visaIssueDate || ''}
                        onChange={(e) => setFormData({ ...formData, visaIssueDate: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-blue-500 font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase mb-1 flex items-center justify-between">
                        <span>Visa Expiry Date *</span>
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      </label>
                      <input
                        type="date"
                        required
                        value={formData.visaExpiryDate || ''}
                        onChange={(e) => setFormData({ ...formData, visaExpiryDate: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-blue-500 font-mono"
                      />
                    </div>
                  </div>

                  {/* Live Status Preview */}
                  {formData.visaExpiryDate && (
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                      <span className="text-xs text-slate-600 font-medium">Calculated Visa Status:</span>
                      {(() => {
                        const previewStatus = getVisaStatus(formData.visaExpiryDate);
                        return (
                          <span
                            className={`px-3 py-1 rounded-lg text-xs font-bold ${previewStatus.badgeClass}`}
                          >
                            {previewStatus.status} • {previewStatus.label}
                          </span>
                        );
                      })()}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: PASSPORT DETAILS */}
              {formTab === 'passport' && (
                <div className="space-y-4">
                  <div className="p-3.5 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-700 flex items-start gap-2.5">
                    <Globe className="w-4 h-4 text-slate-600 mt-0.5 shrink-0" />
                    <div>
                      <p className="font-semibold">Passport & Nationality Information</p>
                      <p className="text-slate-500 mt-0.5">
                        Ensure passport validity exceeds 6 months for residency permit renewals with the Ministry.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                        Passport Number
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. P8492019A"
                        value={formData.passportNumber || ''}
                        onChange={(e) => setFormData({ ...formData, passportNumber: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:border-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                        Issuing Country / Nationality
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Philippines, India, Nepal, Kenya"
                        value={formData.passportCountry || ''}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            passportCountry: e.target.value,
                            nationality: e.target.value,
                          })
                        }
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase mb-1 flex items-center justify-between">
                        <span>Passport Issue Date</span>
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      </label>
                      <input
                        type="date"
                        value={formData.passportIssueDate || ''}
                        onChange={(e) => setFormData({ ...formData, passportIssueDate: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-blue-500 font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase mb-1 flex items-center justify-between">
                        <span>Passport Expiry Date</span>
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      </label>
                      <input
                        type="date"
                        value={formData.passportExpiryDate || ''}
                        onChange={(e) => setFormData({ ...formData, passportExpiryDate: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-blue-500 font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                      Internal Remarks / Notes
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Special clearances, NOC on file, MOI tracking notes..."
                      value={formData.remarks || ''}
                      onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              )}

              {/* Modal Footer Controls */}
              <div className="flex items-center justify-between pt-5 border-t border-slate-100 shrink-0">
                <div className="flex items-center gap-2">
                  {formTab !== 'general' && (
                    <button
                      type="button"
                      onClick={() => setFormTab(formTab === 'passport' ? 'visa' : 'general')}
                      className="px-3.5 py-2 rounded-xl text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200"
                    >
                      ← Previous
                    </button>
                  )}
                  {formTab !== 'passport' && (
                    <button
                      type="button"
                      onClick={() => setFormTab(formTab === 'general' ? 'visa' : 'passport')}
                      className="px-3.5 py-2 rounded-xl text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100"
                    >
                      Next Step →
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold shadow-md shadow-blue-500/20"
                  >
                    {editingEmp ? 'Save Changes' : 'Save & Register Employee'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW EMPLOYEE & COMPLIANCE MODAL */}
      {viewingEmp && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-6">
            {/* Header */}
            <div className="flex items-start justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <img
                  src={viewingEmp.profilePhoto}
                  alt={viewingEmp.name}
                  className="w-14 h-14 rounded-2xl object-cover shadow-sm border border-slate-200"
                />
                <div>
                  <h3 className="text-xl font-bold text-slate-900">{viewingEmp.name}</h3>
                  <p className="text-xs text-slate-500">
                    {viewingEmp.jobRole} • <span className="font-mono">{viewingEmp.employeeId}</span>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setViewingEmp(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Qatar RP Mockup Card */}
            {(() => {
              const statusInfo = getVisaStatus(viewingEmp.visaExpiryDate);
              return (
                <div
                  className={`p-5 rounded-2xl border transition-all ${
                    statusInfo.status === 'Expired'
                      ? 'bg-rose-50 border-rose-200'
                      : statusInfo.status === 'Expiring Soon'
                      ? 'bg-amber-50 border-amber-200'
                      : 'bg-gradient-to-br from-slate-900 to-blue-950 text-white border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <CreditCard
                        className={`w-5 h-5 ${
                          statusInfo.status === 'Expired' || statusInfo.status === 'Expiring Soon'
                            ? 'text-slate-800'
                            : 'text-blue-400'
                        }`}
                      />
                      <span
                        className={`text-xs font-bold tracking-wider uppercase ${
                          statusInfo.status === 'Expired' || statusInfo.status === 'Expiring Soon'
                            ? 'text-slate-800'
                            : 'text-slate-300'
                        }`}
                      >
                        State of Qatar • Residence Permit
                      </span>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${statusInfo.badgeClass}`}
                    >
                      {statusInfo.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-xs">
                    <div>
                      <p
                        className={`text-[10px] uppercase font-bold ${
                          statusInfo.status === 'Expired' || statusInfo.status === 'Expiring Soon'
                            ? 'text-slate-500'
                            : 'text-slate-400'
                        }`}
                      >
                        QID Number
                      </p>
                      <p className="text-sm font-mono font-bold mt-0.5">
                        {viewingEmp.qidNumber || 'Not set'}
                      </p>
                    </div>

                    <div>
                      <p
                        className={`text-[10px] uppercase font-bold ${
                          statusInfo.status === 'Expired' || statusInfo.status === 'Expiring Soon'
                            ? 'text-slate-500'
                            : 'text-slate-400'
                        }`}
                      >
                        Visa Number
                      </p>
                      <p className="text-sm font-mono font-bold mt-0.5">
                        {viewingEmp.visaNumber || 'Pending'}
                      </p>
                    </div>

                    <div>
                      <p
                        className={`text-[10px] uppercase font-bold ${
                          statusInfo.status === 'Expired' || statusInfo.status === 'Expiring Soon'
                            ? 'text-slate-500'
                            : 'text-slate-400'
                        }`}
                      >
                        Visa Issue Date
                      </p>
                      <p className="font-mono font-semibold mt-0.5">
                        {viewingEmp.visaIssueDate || 'Not specified'}
                      </p>
                    </div>

                    <div>
                      <p
                        className={`text-[10px] uppercase font-bold ${
                          statusInfo.status === 'Expired' || statusInfo.status === 'Expiring Soon'
                            ? 'text-slate-500'
                            : 'text-slate-400'
                        }`}
                      >
                        Visa Expiry Date
                      </p>
                      <p
                        className={`font-mono font-bold mt-0.5 ${
                          statusInfo.status === 'Expired'
                            ? 'text-rose-700'
                            : statusInfo.status === 'Expiring Soon'
                            ? 'text-amber-800'
                            : 'text-emerald-400'
                        }`}
                      >
                        {viewingEmp.visaExpiryDate || 'Not specified'}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-200/20 flex items-center justify-between text-xs">
                    <span
                      className={
                        statusInfo.status === 'Expired' || statusInfo.status === 'Expiring Soon'
                          ? 'text-slate-600'
                          : 'text-slate-400'
                      }
                    >
                      Type: <strong>{viewingEmp.visaType || 'Work Permit'}</strong>
                    </span>
                    <span className="font-semibold">{statusInfo.label}</span>
                  </div>
                </div>
              );
            })()}

            {/* Passport & Contact Breakdown */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3 text-xs text-slate-700">
              <h4 className="font-bold text-slate-900 flex items-center gap-1.5 uppercase text-[11px] tracking-wide">
                <Globe className="w-3.5 h-3.5 text-blue-600" />
                Passport & Travel Document
              </h4>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Passport Number</span>
                  <span className="font-mono font-bold text-slate-900">{viewingEmp.passportNumber || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Country / Nationality</span>
                  <span className="font-semibold text-slate-900">{viewingEmp.passportCountry || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Issue Date</span>
                  <span className="font-mono text-slate-700">{viewingEmp.passportIssueDate || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Expiry Date</span>
                  <span className="font-mono font-semibold text-slate-900">{viewingEmp.passportExpiryDate || 'N/A'}</span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => handleQuickRenewVisa(viewingEmp)}
                className="px-4 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-all flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Renew Visa (+1 Year)</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = viewingEmp;
                    setViewingEmp(null);
                    openEditModal(target);
                  }}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700"
                >
                  Edit Details
                </button>
                <button
                  type="button"
                  onClick={() => setViewingEmp(null)}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
