import React, { useState, useEffect } from 'react';
import {
  FileCheck,
  Plus,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowRight,
  UserCheck,
  CalendarCheck,
  DollarSign,
  Building,
  User as UserIcon,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Eye,
  Trash2,
  Printer,
  Sparkles,
  ChevronDown,
  Layers,
  FileSpreadsheet,
  AlertCircle,
  ExternalLink,
  Shield,
  HelpCircle,
  X,
  FileText,
  Users,
} from 'lucide-react';
import {
  getQuotations,
  saveQuotations,
  convertQuotationToCustomer,
  getCompanySettings,
  addAuditLog,
} from '../services/storageService';
import {
  Quotation,
  QuotationItem,
  QuotationStatus,
  ClientCategory,
  ShiftType,
  RecurrenceType,
  CompanySettings,
} from '../types';

interface QuotationsProps {
  onNavigateTab?: (tab: string) => void;
}

export const Quotations: React.FC<QuotationsProps> = ({ onNavigateTab }) => {
  const [quotations, setQuotations] = useState<Quotation[]>(getQuotations());
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [previewQuote, setPreviewQuote] = useState<Quotation | null>(null);
  const [convertTargetQuote, setConvertTargetQuote] = useState<Quotation | null>(null);
  const [successBanner, setSuccessBanner] = useState<{
    message: string;
    clientName: string;
    clientId: string;
    bookingCode: string;
    bookingId: string;
  } | null>(null);

  const settings: CompanySettings = getCompanySettings();

  useEffect(() => {
    const handleUpdate = () => {
      setQuotations(getQuotations());
    };
    window.addEventListener('jfs_data_updated', handleUpdate);
    return () => window.removeEventListener('jfs_data_updated', handleUpdate);
  }, []);

  // Form State for creating a new quotation
  const [formCategory, setFormCategory] = useState<ClientCategory>('Company');
  const [formLeadName, setFormLeadName] = useState('');
  const [formCompanyName, setFormCompanyName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('+974 ');
  const [formLocation, setFormLocation] = useState('');
  const [formCity, setFormCity] = useState('Doha');
  const [formServiceType, setFormServiceType] = useState('Deep Commercial Cleaning');
  const [formShift, setFormShift] = useState<ShiftType>('Forenoon');
  const [formRecurrence, setFormRecurrence] = useState<RecurrenceType>('Weekly');
  const [formWeeklyDay, setFormWeeklyDay] = useState('Sunday');
  const [formDurationHours, setFormDurationHours] = useState(6);
  const [formEstimatedStartDate, setFormEstimatedStartDate] = useState(
    new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0]
  );
  const [formValidUntil, setFormValidUntil] = useState(
    new Date(Date.now() + 86400000 * 16).toISOString().split('T')[0]
  );
  const [formNotes, setFormNotes] = useState('');
  const [formTerms, setFormTerms] = useState(
    'Payment Net 30 days upon monthly invoice. All cleaning materials and machinery supplied by JFS Services W.L.L.'
  );
  const [formStatus, setFormStatus] = useState<QuotationStatus>('Open');

  // Dynamic Line items
  const [lineItems, setLineItems] = useState<
    Array<{
      id: string;
      description: string;
      serviceType: string;
      quantity: number;
      unit: string;
      unitPrice: number;
      discount: number;
      amount: number;
    }>
  >([
    {
      id: 'item-1',
      description: 'Comprehensive Commercial Deep Sanitization & Dusting',
      serviceType: 'Deep Commercial Cleaning',
      quantity: 4,
      unit: 'Visits',
      unitPrice: 850,
      discount: 0,
      amount: 3400,
    },
  ]);

  const resetForm = () => {
    setFormCategory('Company');
    setFormLeadName('');
    setFormCompanyName('');
    setFormEmail('');
    setFormPhone('+974 ');
    setFormLocation('');
    setFormCity('Doha');
    setFormServiceType('Deep Commercial Cleaning');
    setFormShift('Forenoon');
    setFormRecurrence('Weekly');
    setFormWeeklyDay('Sunday');
    setFormDurationHours(6);
    setFormEstimatedStartDate(new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0]);
    setFormValidUntil(new Date(Date.now() + 86400000 * 16).toISOString().split('T')[0]);
    setFormNotes('');
    setFormStatus('Open');
    setLineItems([
      {
        id: 'item-1',
        description: 'Comprehensive Commercial Deep Sanitization & Dusting',
        serviceType: 'Deep Commercial Cleaning',
        quantity: 4,
        unit: 'Visits',
        unitPrice: 850,
        discount: 0,
        amount: 3400,
      },
    ]);
  };

  const handleAddLineItem = () => {
    const newItem = {
      id: `item-${Date.now()}`,
      description: 'Additional Facility Service / Floor Care',
      serviceType: formServiceType,
      quantity: 1,
      unit: 'Visits',
      unitPrice: 600,
      discount: 0,
      amount: 600,
    };
    setLineItems([...lineItems, newItem]);
  };

  const handleUpdateLineItem = (index: number, field: string, val: any) => {
    const updated = [...lineItems];
    const item = { ...updated[index], [field]: val };
    const qty = Number(item.quantity) || 0;
    const price = Number(item.unitPrice) || 0;
    const disc = Number(item.discount) || 0;
    item.amount = Math.max(0, qty * price - disc);
    updated[index] = item;
    setLineItems(updated);
  };

  const handleRemoveLineItem = (index: number) => {
    if (lineItems.length === 1) return;
    setLineItems(lineItems.filter((_, i) => i !== index));
  };

  const subtotal = lineItems.reduce((acc, curr) => acc + (curr.amount || 0), 0);
  const totalAmount = subtotal;

  const handleCreateQuotation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formLeadName.trim() || !formLocation.trim()) {
      alert('Please fill in the Lead Name and Service Location.');
      return;
    }

    const nextNumber = `QT-2026-${String(quotations.length + 1).padStart(3, '0')}`;
    const newQuote: Quotation = {
      id: `qt-${Date.now()}`,
      quotationNumber: nextNumber,
      leadName: formLeadName.trim(),
      companyName: formCategory === 'Company' ? formCompanyName.trim() : undefined,
      category: formCategory,
      email: formEmail.trim() || 'info@client.qa',
      phone: formPhone.trim(),
      serviceLocation: formLocation.trim(),
      city: formCity.trim(),
      serviceType: formServiceType,
      shift: formShift,
      recurrence: formRecurrence,
      weeklyDay: formRecurrence === 'Weekly' ? formWeeklyDay : undefined,
      expectedDurationHours: Number(formDurationHours) || 4,
      estimatedStartDate: formEstimatedStartDate,
      validUntil: formValidUntil,
      items: lineItems.map((item) => ({
        id: item.id,
        description: item.description,
        serviceType: item.serviceType,
        quantity: Number(item.quantity) || 1,
        unit: item.unit,
        unitPrice: Number(item.unitPrice) || 0,
        discount: Number(item.discount) || 0,
        amount: Number(item.amount) || 0,
      })),
      subtotal,
      discountTotal: 0,
      taxPercentage: 0,
      taxTotal: 0,
      totalAmount,
      status: formStatus,
      notes: formNotes.trim(),
      terms: formTerms.trim(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const updated = [newQuote, ...quotations];
    saveQuotations(updated);
    addAuditLog(
      'Create Quotation',
      `Created new quotation ${newQuote.quotationNumber} for lead ${newQuote.leadName} (${newQuote.totalAmount} QAR)`,
      'Quotation',
      newQuote.id
    );

    setShowCreateModal(false);
    resetForm();
  };

  // Change Quotation Status
  const handleStatusChange = (quoteId: string, newStatus: QuotationStatus) => {
    const updated = quotations.map((q) => {
      if (q.id === quoteId) {
        return {
          ...q,
          status: newStatus,
          updatedAt: new Date().toISOString(),
        };
      }
      return q;
    });
    saveQuotations(updated);
    addAuditLog('Update Quotation Status', `Changed quotation status to ${newStatus}`, 'Quotation', quoteId);
  };

  // Convert Quotation to Customer & Booking
  const handleConfirmConvert = () => {
    if (!convertTargetQuote) return;
    try {
      const result = convertQuotationToCustomer(convertTargetQuote.id);
      setSuccessBanner({
        message: `Successfully converted Quotation ${convertTargetQuote.quotationNumber}! Client and Service Booking are now active.`,
        clientName: result.client.companyName || `${result.client.firstName} ${result.client.lastName}`,
        clientId: result.client.id,
        bookingCode: result.booking.bookingCode,
        bookingId: result.booking.id,
      });
      setConvertTargetQuote(null);
      if (previewQuote && previewQuote.id === convertTargetQuote.id) {
        setPreviewQuote(result.quotation);
      }
    } catch (err: any) {
      alert(`Conversion error: ${err.message}`);
    }
  };

  const handleDeleteQuotation = (id: string, quoteNumber: string) => {
    if (confirm(`Are you sure you want to delete quotation ${quoteNumber}?`)) {
      const updated = quotations.filter((q) => q.id !== id);
      saveQuotations(updated);
      addAuditLog('Delete Quotation', `Deleted quotation ${quoteNumber}`, 'Quotation', id);
      if (previewQuote?.id === id) setPreviewQuote(null);
    }
  };

  // Metrics calculation
  const totalPipelineValue = quotations.reduce((acc, q) => acc + q.totalAmount, 0);
  const openQuotations = quotations.filter((q) => q.status === 'Open');
  const openValue = openQuotations.reduce((acc, q) => acc + q.totalAmount, 0);
  const wonQuotations = quotations.filter((q) => q.status === 'Won' || q.status === 'Converted');
  const wonValue = wonQuotations.reduce((acc, q) => acc + q.totalAmount, 0);
  const convertedQuotations = quotations.filter((q) => q.status === 'Converted');
  const rejectedQuotations = quotations.filter((q) => q.status === 'Rejected');
  const rejectedValue = rejectedQuotations.reduce((acc, q) => acc + q.totalAmount, 0);

  // Filtered list
  const filteredQuotations = quotations.filter((q) => {
    const matchesSearch =
      q.quotationNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      q.leadName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (q.companyName && q.companyName.toLowerCase().includes(searchQuery.toLowerCase())) ||
      q.serviceLocation.toLowerCase().includes(searchQuery.toLowerCase()) ||
      q.email.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;
    if (statusFilter === 'All') return true;
    return q.status.toLowerCase() === statusFilter.toLowerCase();
  });

  const getStatusBadge = (status: QuotationStatus) => {
    switch (status) {
      case 'Open':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            <span>Open Proposal</span>
          </span>
        );
      case 'Won':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            <span>Won / Accepted</span>
          </span>
        );
      case 'Converted':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Converted to Customer</span>
          </span>
        );
      case 'Rejected':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <XCircle className="w-3.5 h-3.5 text-rose-600" />
            <span>Rejected / Lost</span>
          </span>
        );
      case 'Draft':
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
            <FileSpreadsheet className="w-3.5 h-3.5 text-slate-500" />
            <span>Draft</span>
          </span>
        );
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Top Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-teal-500 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
              <FileCheck className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Quotations & Leads</h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Manage sales leads, customize itemized service quotes, track proposal status (Open, Won, Rejected), and convert won leads directly into Active Clients & Scheduled Service Bookings.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              resetForm();
              setShowCreateModal(true);
            }}
            className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-teal-600 hover:from-blue-700 hover:to-teal-700 text-white font-semibold px-4 py-2.5 rounded-xl text-sm shadow-md shadow-blue-500/20 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Quotation / Lead</span>
          </button>
        </div>
      </div>

      {/* Success Banner upon conversion */}
      {successBanner && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-emerald-800 shadow-sm animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-sm text-emerald-900">{successBanner.message}</p>
              <p className="text-xs text-emerald-700 mt-0.5">
                Client: <span className="font-semibold">{successBanner.clientName}</span> • Booking Ref:{' '}
                <span className="font-semibold font-mono">{successBanner.bookingCode}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            {onNavigateTab && (
              <>
                <button
                  onClick={() => onNavigateTab('clients')}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition-colors flex items-center gap-1.5"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Go to Clients</span>
                </button>
                <button
                  onClick={() => onNavigateTab('bookings')}
                  className="px-3 py-1.5 rounded-lg bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100 text-xs font-semibold shadow-xs transition-colors flex items-center gap-1.5"
                >
                  <CalendarCheck className="w-3.5 h-3.5" />
                  <span>View Booking</span>
                </button>
              </>
            )}
            <button
              onClick={() => setSuccessBanner(null)}
              className="p-1.5 text-emerald-600 hover:text-emerald-800 rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Pipeline */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Pipeline</p>
            <h3 className="text-xl font-extrabold text-slate-800 mt-1">
              QAR {totalPipelineValue.toLocaleString()}
            </h3>
            <p className="text-[11px] text-slate-500 mt-1 font-medium">{quotations.length} total quotations</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>

        {/* Open Leads */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Open Proposals</p>
            <h3 className="text-xl font-extrabold text-amber-600 mt-1">
              QAR {openValue.toLocaleString()}
            </h3>
            <p className="text-[11px] text-slate-500 mt-1 font-medium">{openQuotations.length} awaiting decision</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        {/* Won & Converted */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Won & Converted</p>
            <h3 className="text-xl font-extrabold text-emerald-600 mt-1">
              QAR {wonValue.toLocaleString()}
            </h3>
            <p className="text-[11px] text-slate-500 mt-1 font-medium">
              {wonQuotations.length} won ({convertedQuotations.length} active clients)
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        {/* Rejected / Lost */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Rejected Proposals</p>
            <h3 className="text-xl font-extrabold text-rose-600 mt-1">
              QAR {rejectedValue.toLocaleString()}
            </h3>
            <p className="text-[11px] text-slate-500 mt-1 font-medium">{rejectedQuotations.length} lost proposals</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <XCircle className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Search & Status Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search quote #, lead, company, email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:bg-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          {[
            { id: 'All', label: 'All', count: quotations.length },
            { id: 'Open', label: 'Open', count: openQuotations.length },
            { id: 'Won', label: 'Won', count: quotations.filter((q) => q.status === 'Won').length },
            { id: 'Converted', label: 'Converted', count: convertedQuotations.length },
            { id: 'Rejected', label: 'Rejected', count: rejectedQuotations.length },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                  statusFilter === tab.id ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Quotations Main Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {filteredQuotations.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-slate-800 text-base">No Quotations Found</h4>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              {searchQuery || statusFilter !== 'All'
                ? 'Try adjusting your search criteria or status filter.'
                : 'Click "New Quotation / Lead" above to create your first client proposal.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4">Quote Ref</th>
                  <th className="py-3 px-4">Lead & Prospect</th>
                  <th className="py-3 px-4">Service & Schedule</th>
                  <th className="py-3 px-4">Quote Amount</th>
                  <th className="py-3 px-4">Status & Action</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredQuotations.map((quote) => {
                  const isConverted = quote.status === 'Converted';
                  return (
                    <tr key={quote.id} className="hover:bg-slate-50/60 transition-colors group">
                      {/* Quote Ref */}
                      <td className="py-3.5 px-4 font-mono">
                        <button
                          onClick={() => setPreviewQuote(quote)}
                          className="font-bold text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-1.5"
                        >
                          <span>{quote.quotationNumber}</span>
                          <Eye className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100" />
                        </button>
                        <span className="text-[10px] text-slate-400 block mt-0.5">
                          Valid until: {quote.validUntil}
                        </span>
                      </td>

                      {/* Lead / Prospect Info */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                              quote.category === 'Company'
                                ? 'bg-indigo-50 text-indigo-600 border border-indigo-200'
                                : 'bg-teal-50 text-teal-600 border border-teal-200'
                            }`}
                          >
                            {quote.category === 'Company' ? (
                              <Building className="w-4 h-4" />
                            ) : (
                              <UserIcon className="w-4 h-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 truncate">
                              {quote.companyName ? quote.companyName : quote.leadName}
                            </p>
                            <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                              {quote.companyName && (
                                <span className="font-medium text-slate-700">Contact: {quote.leadName}</span>
                              )}
                              <span>• {quote.phone}</span>
                            </div>
                            <p className="text-[10px] text-slate-400 truncate flex items-center gap-1 mt-0.5">
                              <MapPin className="w-3 h-3 shrink-0" />
                              <span>
                                {quote.serviceLocation}, {quote.city}
                              </span>
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Service & Schedule */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-1">
                          <span className="inline-block px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-semibold text-[11px]">
                            {quote.serviceType}
                          </span>
                          <p className="text-[11px] text-slate-600 font-medium flex items-center gap-1.5">
                            <Calendar className="w-3 h-3 text-slate-400" />
                            <span>
                              {quote.recurrence}
                              {quote.weeklyDay ? ` (${quote.weeklyDay}s)` : ''} • {quote.shift}
                            </span>
                          </p>
                        </div>
                      </td>

                      {/* Amount */}
                      <td className="py-3.5 px-4 font-mono">
                        <p className="font-extrabold text-slate-900 text-sm">
                          QAR {quote.totalAmount.toLocaleString()}
                        </p>
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          {quote.items.length} item{quote.items.length > 1 ? 's' : ''} (Net Total)
                        </p>
                      </td>

                      {/* Status & Change Dropdown */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-2">
                          <div>{getStatusBadge(quote.status)}</div>

                          {/* Quick Status Selector */}
                          {!isConverted && (
                            <div className="flex items-center gap-1.5">
                              <label className="text-[10px] text-slate-400 font-medium">Status:</label>
                              <select
                                value={quote.status}
                                onChange={(e) => handleStatusChange(quote.id, e.target.value as QuotationStatus)}
                                className="text-[11px] font-semibold bg-slate-50 border border-slate-200 rounded-md px-1.5 py-0.5 text-slate-700 focus:outline-hidden focus:border-blue-500 cursor-pointer"
                              >
                                <option value="Open">Keep Open</option>
                                <option value="Won">Set Won</option>
                                <option value="Rejected">Set Rejected</option>
                                <option value="Draft">Draft</option>
                              </select>
                            </div>
                          )}

                          {/* Conversion details if converted */}
                          {isConverted && (
                            <div className="text-[10px] text-slate-500 space-y-0.5">
                              <p>
                                Active Client:{' '}
                                <span className="font-semibold text-slate-700">{quote.convertedClientName}</span>
                              </p>
                              <p>
                                Booking Code:{' '}
                                <span className="font-semibold text-blue-700 font-mono">
                                  {quote.convertedBookingCode}
                                </span>
                              </p>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Action Buttons */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {/* Convert to Customer Button */}
                          {!isConverted ? (
                            <button
                              onClick={() => setConvertTargetQuote(quote)}
                              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-semibold text-xs shadow-xs hover:shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
                              title="Convert Won lead into an Active Client and generate a Service Booking"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>Convert to Customer</span>
                            </button>
                          ) : (
                            <div className="flex items-center gap-1">
                              {onNavigateTab && (
                                <button
                                  onClick={() => onNavigateTab('clients')}
                                  className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 text-[11px] font-medium flex items-center gap-1"
                                  title="View in Clients module"
                                >
                                  <span>Client</span>
                                  <ExternalLink className="w-3 h-3" />
                                </button>
                              )}
                              {onNavigateTab && (
                                <button
                                  onClick={() => onNavigateTab('bookings')}
                                  className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 text-[11px] font-medium flex items-center gap-1"
                                  title="View in Service Bookings module"
                                >
                                  <span>Booking</span>
                                  <ExternalLink className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          )}

                          {/* Preview PDF */}
                          <button
                            onClick={() => setPreviewQuote(quote)}
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                            title="Preview Quotation Sheet"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {/* Delete */}
                          <button
                            onClick={() => handleDeleteQuotation(quote.id, quote.quotationNumber)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Delete Quotation"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CREATE QUOTATION / LEAD MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-3xl w-full my-8 overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-lg">Create New Quotation & Lead</h3>
                  <p className="text-xs text-slate-500">
                    Capture prospect details, schedule preferences, and create an itemized proposal.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <form onSubmit={handleCreateQuotation} className="p-6 overflow-y-auto space-y-6 flex-1 text-xs">
              {/* SECTION 1: Lead / Prospect Profile */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2">
                  <Building className="w-4 h-4 text-blue-600" />
                  <span>1. Lead & Company Information</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Client Category</label>
                    <div className="flex rounded-xl bg-slate-100 p-1">
                      <button
                        type="button"
                        onClick={() => setFormCategory('Company')}
                        className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                          formCategory === 'Company' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600'
                        }`}
                      >
                        Company / Commercial
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormCategory('Individual')}
                        className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                          formCategory === 'Individual' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600'
                        }`}
                      >
                        Individual / Residential
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Contact Person / Lead Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Nasser Al-Mana"
                      value={formLeadName}
                      onChange={(e) => setFormLeadName(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 placeholder-slate-400 focus:bg-white focus:border-blue-600 focus:outline-hidden"
                    />
                  </div>

                  {formCategory === 'Company' && (
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Company Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required={formCategory === 'Company'}
                        placeholder="e.g. Al-Mana Automotive W.L.L."
                        value={formCompanyName}
                        onChange={(e) => setFormCompanyName(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 placeholder-slate-400 focus:bg-white focus:border-blue-600 focus:outline-hidden"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Contact Phone / WhatsApp <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="+974 5588 9911"
                      value={formPhone}
                      onChange={(e) => setFormPhone(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 placeholder-slate-400 focus:bg-white focus:border-blue-600 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Email Address</label>
                    <input
                      type="email"
                      placeholder="client@domain.qa"
                      value={formEmail}
                      onChange={(e) => setFormEmail(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 placeholder-slate-400 focus:bg-white focus:border-blue-600 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">City / Municipality</label>
                    <select
                      value={formCity}
                      onChange={(e) => setFormCity(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:bg-white focus:border-blue-600 focus:outline-hidden"
                    >
                      <option value="Doha">Doha</option>
                      <option value="West Bay, Doha">West Bay, Doha</option>
                      <option value="The Pearl, Doha">The Pearl, Doha</option>
                      <option value="Lusail">Lusail</option>
                      <option value="Al Wakrah">Al Wakrah</option>
                      <option value="Al Rayyan">Al Rayyan</option>
                      <option value="Umm Salal">Umm Salal</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-700 mb-1">
                      Service Location / Facility Address <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Building, Street, Landmark, Zone (e.g. Tower 4, Floor 12, Majlis Al Taawon St)"
                      value={formLocation}
                      onChange={(e) => setFormLocation(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 placeholder-slate-400 focus:bg-white focus:border-blue-600 focus:outline-hidden"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 2: Service & Schedule Details */}
              <div className="space-y-4 pt-2">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2">
                  <CalendarCheck className="w-4 h-4 text-teal-600" />
                  <span>2. Proposed Service & Schedule</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Primary Service Type</label>
                    <select
                      value={formServiceType}
                      onChange={(e) => setFormServiceType(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:bg-white focus:border-blue-600 focus:outline-hidden"
                    >
                      <option value="Deep Commercial Cleaning">Deep Commercial Cleaning</option>
                      <option value="Residential Deep Sanitization">Residential Deep Sanitization</option>
                      <option value="Facade & Window Cleaning">Facade & Window Cleaning</option>
                      <option value="Post-Construction Cleaning">Post-Construction Cleaning</option>
                      <option value="Floor Scrubbing & Polishing">Floor Scrubbing & Polishing</option>
                      <option value="Kitchen & Hospitality Cleaning">Kitchen & Hospitality Cleaning</option>
                      <option value="Industrial Scrubbing">Industrial Scrubbing</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Recurring Frequency</label>
                    <select
                      value={formRecurrence}
                      onChange={(e) => setFormRecurrence(e.target.value as RecurrenceType)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:bg-white focus:border-blue-600 focus:outline-hidden"
                    >
                      <option value="One-time">One-time Service</option>
                      <option value="Daily">Daily</option>
                      <option value="Weekly">Weekly</option>
                      <option value="Bi-Weekly">Bi-Weekly</option>
                      <option value="Monthly">Monthly</option>
                      <option value="On-call">On-call</option>
                    </select>
                  </div>

                  {formRecurrence === 'Weekly' && (
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Weekly Service Day</label>
                      <select
                        value={formWeeklyDay}
                        onChange={(e) => setFormWeeklyDay(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:bg-white focus:border-blue-600 focus:outline-hidden"
                      >
                        <option value="Sunday">Sunday</option>
                        <option value="Monday">Monday</option>
                        <option value="Tuesday">Tuesday</option>
                        <option value="Wednesday">Wednesday</option>
                        <option value="Thursday">Thursday</option>
                        <option value="Saturday">Saturday</option>
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Shift</label>
                    <select
                      value={formShift}
                      onChange={(e) => setFormShift(e.target.value as ShiftType)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:bg-white focus:border-blue-600 focus:outline-hidden"
                    >
                      <option value="Forenoon">Forenoon (08:00 - 14:00)</option>
                      <option value="Afternoon">Afternoon (14:00 - 18:00)</option>
                      <option value="Full Day">Full Day (08:00 - 16:00)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Est. Duration (Hours)</label>
                    <input
                      type="number"
                      min={1}
                      max={24}
                      value={formDurationHours}
                      onChange={(e) => setFormDurationHours(Number(e.target.value))}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:bg-white focus:border-blue-600 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Estimated Start Date</label>
                    <input
                      type="date"
                      value={formEstimatedStartDate}
                      onChange={(e) => setFormEstimatedStartDate(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:bg-white focus:border-blue-600 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Quote Valid Until</label>
                    <input
                      type="date"
                      value={formValidUntil}
                      onChange={(e) => setFormValidUntil(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:bg-white focus:border-blue-600 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Initial Status</label>
                    <select
                      value={formStatus}
                      onChange={(e) => setFormStatus(e.target.value as QuotationStatus)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:bg-white focus:border-blue-600 focus:outline-hidden font-semibold"
                    >
                      <option value="Open">Open Proposal (Active)</option>
                      <option value="Won">Won (Agreed)</option>
                      <option value="Draft">Draft (In Progress)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* SECTION 3: Line Items */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4 text-indigo-600" />
                    <span>3. Quotation Line Items & Pricing</span>
                  </h4>
                  <button
                    type="button"
                    onClick={handleAddLineItem}
                    className="text-xs text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Item</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {lineItems.map((item, idx) => (
                    <div
                      key={item.id}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-12 gap-2 items-center"
                    >
                      <div className="col-span-12 sm:col-span-5">
                        <label className="block text-[10px] text-slate-500 font-semibold mb-0.5">Description</label>
                        <input
                          type="text"
                          required
                          value={item.description}
                          onChange={(e) => handleUpdateLineItem(idx, 'description', e.target.value)}
                          className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-hidden focus:border-blue-500"
                        />
                      </div>

                      <div className="col-span-4 sm:col-span-2">
                        <label className="block text-[10px] text-slate-500 font-semibold mb-0.5">Qty</label>
                        <input
                          type="number"
                          min={1}
                          value={item.quantity}
                          onChange={(e) => handleUpdateLineItem(idx, 'quantity', e.target.value)}
                          className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1.5 text-xs text-slate-800 focus:outline-hidden focus:border-blue-500"
                        />
                      </div>

                      <div className="col-span-4 sm:col-span-2">
                        <label className="block text-[10px] text-slate-500 font-semibold mb-0.5">Unit Price (QAR)</label>
                        <input
                          type="number"
                          min={0}
                          value={item.unitPrice}
                          onChange={(e) => handleUpdateLineItem(idx, 'unitPrice', e.target.value)}
                          className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1.5 text-xs text-slate-800 font-mono focus:outline-hidden focus:border-blue-500"
                        />
                      </div>

                      <div className="col-span-3 sm:col-span-2">
                        <label className="block text-[10px] text-slate-500 font-semibold mb-0.5">Amount (QAR)</label>
                        <div className="py-1.5 px-2 bg-slate-100 rounded-lg font-mono font-bold text-slate-800 text-xs">
                          {item.amount.toLocaleString()}
                        </div>
                      </div>

                      <div className="col-span-1 flex items-center justify-end pt-3 sm:pt-0">
                        {lineItems.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveLineItem(idx)}
                            className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Totals Summary */}
                <div className="flex justify-end pt-2">
                  <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl min-w-64 space-y-1.5 text-right font-mono">
                    <div className="flex justify-between text-xs text-slate-600">
                      <span>Subtotal:</span>
                      <span className="font-semibold">QAR {subtotal.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-xs text-slate-600">
                      <span>Tax / VAT (0%):</span>
                      <span className="font-semibold">QAR 0</span>
                    </div>
                    <div className="flex justify-between text-sm font-extrabold text-blue-700 border-t border-slate-200 pt-1.5">
                      <span>Total Proposal:</span>
                      <span>QAR {totalAmount.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* SECTION 4: Notes & Terms */}
              <div className="space-y-4 pt-2">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2">
                  <FileText className="w-4 h-4 text-slate-600" />
                  <span>4. Notes & Agreement Terms</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Proposal / Client Notes</label>
                    <textarea
                      rows={2}
                      placeholder="Special client requirements, preferred supervisor, site access notes..."
                      value={formNotes}
                      onChange={(e) => setFormNotes(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 placeholder-slate-400 focus:bg-white focus:border-blue-600 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Terms of Service</label>
                    <textarea
                      rows={2}
                      value={formTerms}
                      onChange={(e) => setFormTerms(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:bg-white focus:border-blue-600 focus:outline-hidden"
                    />
                  </div>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-teal-600 hover:from-blue-700 hover:to-teal-700 text-white font-bold shadow-md shadow-blue-500/25 transition-all cursor-pointer flex items-center gap-2"
                >
                  <FileCheck className="w-4 h-4" />
                  <span>Save & Issue Quotation</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONVERT TO CUSTOMER CONFIRMATION MODAL */}
      {convertTargetQuote && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/25 shrink-0">
                <UserCheck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 text-lg">Convert Lead to Customer</h3>
                <p className="text-xs text-slate-500">
                  Quotation Ref: <span className="font-mono font-bold text-slate-800">{convertTargetQuote.quotationNumber}</span>
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs text-slate-700">
              <p className="font-bold text-slate-900">This action will automatically:</p>
              <ul className="space-y-1.5 list-disc pl-4 text-slate-600">
                <li>
                  Create an active <span className="font-semibold text-slate-900">Client profile</span> for{' '}
                  <span className="font-bold text-blue-700">
                    {convertTargetQuote.companyName || convertTargetQuote.leadName}
                  </span>{' '}
                  with service agreements and primary location.
                </li>
                <li>
                  Generate a scheduled <span className="font-semibold text-slate-900">Service Booking</span> (
                  {convertTargetQuote.serviceType}, {convertTargetQuote.recurrence}, shift {convertTargetQuote.shift}).
                </li>
                <li>
                  Mark quotation status as <span className="font-bold text-emerald-600">Converted</span> and record a system audit log.
                </li>
              </ul>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs">
              <span className="text-emerald-800 font-medium">Contract Value</span>
              <span className="font-mono font-extrabold text-emerald-700 text-sm">
                QAR {convertTargetQuote.totalAmount.toLocaleString()}
              </span>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setConvertTargetQuote(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmConvert}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold shadow-md shadow-emerald-500/25 transition-all cursor-pointer flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Confirm & Convert Now</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FORMAL PRINTABLE QUOTATION SHEET PREVIEW MODAL */}
      {previewQuote && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-3xl w-full my-8 overflow-hidden flex flex-col max-h-[92vh]">
            {/* Action Bar */}
            <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-slate-700 text-xs">{previewQuote.quotationNumber}</span>
                {getStatusBadge(previewQuote.status)}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <Printer className="w-3.5 h-3.5 text-slate-500" />
                  <span>Print / PDF</span>
                </button>
                {previewQuote.status !== 'Converted' && (
                  <button
                    onClick={() => {
                      setConvertTargetQuote(previewQuote);
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-2xs"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Convert to Customer</span>
                  </button>
                )}
                <button
                  onClick={() => setPreviewQuote(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Printable Document Content */}
            <div className="p-8 overflow-y-auto space-y-6 text-slate-800 text-xs font-sans print:p-0">
              {/* Document Header */}
              <div className="flex items-start justify-between border-b-2 border-slate-800 pb-5">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600 to-teal-500 flex items-center justify-center text-white">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <h2 className="text-xl font-black text-slate-900 tracking-tight">JFS SERVICES W.L.L.</h2>
                  </div>
                  <p className="text-[11px] text-slate-500">Commercial & Residential Facility Management</p>
                  <p className="text-[10px] text-slate-400">Grand Hamad Street, P.O. Box 2411, Doha, Qatar</p>
                  <p className="text-[10px] text-slate-400">CR No: 118492 • Contact: +974 4455 6677</p>
                </div>

                <div className="text-right space-y-1">
                  <span className="inline-block px-3 py-1 bg-slate-900 text-white font-bold text-xs uppercase tracking-wider rounded">
                    Service Quotation
                  </span>
                  <p className="font-mono font-bold text-slate-900 text-sm mt-1">{previewQuote.quotationNumber}</p>
                  <p className="text-[11px] text-slate-500">
                    Date: {new Date(previewQuote.createdAt).toISOString().split('T')[0]}
                  </p>
                  <p className="text-[11px] text-slate-500">Valid Until: {previewQuote.validUntil}</p>
                </div>
              </div>

              {/* Prepared For & Service Details */}
              <div className="grid grid-cols-2 gap-6 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div className="space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Quotation Prepared For</p>
                  <h4 className="font-bold text-slate-900 text-sm">
                    {previewQuote.companyName ? previewQuote.companyName : previewQuote.leadName}
                  </h4>
                  {previewQuote.companyName && (
                    <p className="text-slate-600">Attn: {previewQuote.leadName}</p>
                  )}
                  <p className="text-slate-600">Phone: {previewQuote.phone}</p>
                  <p className="text-slate-600">Email: {previewQuote.email}</p>
                  <p className="text-slate-600">
                    Location: {previewQuote.serviceLocation}, {previewQuote.city}
                  </p>
                </div>

                <div className="space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Service Parameters</p>
                  <p className="text-slate-700">
                    <span className="font-semibold">Service Type:</span> {previewQuote.serviceType}
                  </p>
                  <p className="text-slate-700">
                    <span className="font-semibold">Recurrence:</span> {previewQuote.recurrence}
                    {previewQuote.weeklyDay ? ` (${previewQuote.weeklyDay}s)` : ''}
                  </p>
                  <p className="text-slate-700">
                    <span className="font-semibold">Shift:</span> {previewQuote.shift} (Approx. {previewQuote.expectedDurationHours} hrs/visit)
                  </p>
                  <p className="text-slate-700">
                    <span className="font-semibold">Estimated Start:</span> {previewQuote.estimatedStartDate}
                  </p>
                </div>
              </div>

              {/* Table of Items */}
              <div>
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-300 text-[10px] font-bold text-slate-600 uppercase tracking-wider">
                      <th className="py-2.5 px-3">#</th>
                      <th className="py-2.5 px-3">Service Description</th>
                      <th className="py-2.5 px-3 text-center">Qty</th>
                      <th className="py-2.5 px-3 text-center">Unit</th>
                      <th className="py-2.5 px-3 text-right">Unit Price (QAR)</th>
                      <th className="py-2.5 px-3 text-right">Total (QAR)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {previewQuote.items.map((item, idx) => (
                      <tr key={item.id}>
                        <td className="py-2.5 px-3 font-mono text-slate-400">{idx + 1}</td>
                        <td className="py-2.5 px-3">
                          <p className="font-bold text-slate-900">{item.description}</p>
                          <p className="text-[10px] text-slate-500">{item.serviceType}</p>
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono">{item.quantity}</td>
                        <td className="py-2.5 px-3 text-center text-slate-500">{item.unit}</td>
                        <td className="py-2.5 px-3 text-right font-mono">{item.unitPrice.toLocaleString()}</td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                          {item.amount.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Subtotal & Total */}
                <div className="flex justify-end pt-3">
                  <div className="w-64 space-y-1.5 font-mono text-xs">
                    <div className="flex justify-between py-1 border-b border-slate-200 text-slate-600">
                      <span>Subtotal:</span>
                      <span>QAR {previewQuote.subtotal.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-200 text-slate-600">
                      <span>Tax / VAT (0%):</span>
                      <span>QAR 0</span>
                    </div>
                    <div className="flex justify-between py-1.5 font-extrabold text-slate-900 text-sm">
                      <span>Net Total:</span>
                      <span className="text-blue-600">QAR {previewQuote.totalAmount.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Notes & Terms */}
              <div className="space-y-3 pt-2 border-t border-slate-200 text-[11px]">
                {previewQuote.notes && (
                  <div>
                    <span className="font-bold text-slate-900 block mb-0.5">Special Instructions / Scope:</span>
                    <p className="text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                      {previewQuote.notes}
                    </p>
                  </div>
                )}
                {previewQuote.terms && (
                  <div>
                    <span className="font-bold text-slate-900 block mb-0.5">Terms & Conditions:</span>
                    <p className="text-slate-500 leading-relaxed">{previewQuote.terms}</p>
                  </div>
                )}
              </div>

              {/* Signatures */}
              <div className="pt-8 grid grid-cols-2 gap-12 text-[11px] text-slate-500">
                <div className="border-t border-slate-300 pt-2 text-center">
                  <p className="font-bold text-slate-800">Authorized Signature & Seal</p>
                  <p>JFS Services Operations Management</p>
                </div>
                <div className="border-t border-slate-300 pt-2 text-center">
                  <p className="font-bold text-slate-800">Client Acceptance & Signature</p>
                  <p>{previewQuote.companyName || previewQuote.leadName}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
