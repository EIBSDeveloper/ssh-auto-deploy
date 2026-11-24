import React, { useState, useEffect, useMemo } from 'react';
import {
  CreditCard,
  Plus,
  DollarSign,
  Search,
  X,
  LayoutGrid,
  List,
  FileText,
  Printer,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  Wallet,
  Receipt,
  Building2,
  Banknote,
  Copy,
  Check,
  Filter,
  TrendingUp,
  AlertCircle,
  Calendar,
  Layers,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import {
  getPayments,
  savePayments,
  getClients,
  getInvoices,
  saveInvoices,
  getCompanySettings,
  addAuditLog,
} from '../services/storageService';
import { Payment, Client, Invoice, PaymentMethod, CompanySettings } from '../types';

interface PaymentsProps {
  onNavigateTab?: (tab: string) => void;
}

export const Payments: React.FC<PaymentsProps> = ({ onNavigateTab }) => {
  const [payments, setPayments] = useState<Payment[]>(getPayments());
  const [clients, setClients] = useState<Client[]>(getClients());
  const [invoices, setInvoices] = useState<Invoice[]>(getInvoices());
  const [viewMode, setViewMode] = useState<'card' | 'table'>('card');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMethodFilter, setSelectedMethodFilter] = useState<string>('all');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('all');

  const [showAddModal, setShowAddModal] = useState(false);
  const [receiptPayment, setReceiptPayment] = useState<Payment | null>(null);
  const [copiedRef, setCopiedRef] = useState<string | null>(null);

  const settings: CompanySettings = getCompanySettings();

  // Record Payment Form State
  const [targetClientId, setTargetClientId] = useState(clients[0]?.id || '');
  const [targetInvoiceId, setTargetInvoiceId] = useState('');
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Bank Transfer');
  const [transactionRef, setTransactionRef] = useState('');
  const [bankName, setBankName] = useState('Qatar National Bank');
  const [remarks, setRemarks] = useState('Invoice settlement payment');

  useEffect(() => {
    const handleUpdate = () => {
      setPayments(getPayments());
      setClients(getClients());
      setInvoices(getInvoices());
    };
    window.addEventListener('jfs_data_updated', handleUpdate);
    return () => window.removeEventListener('jfs_data_updated', handleUpdate);
  }, []);

  // Update target invoice and amount when client changes
  useEffect(() => {
    const clientInvoices = invoices.filter((i) => i.clientId === targetClientId);
    if (clientInvoices.length > 0) {
      setTargetInvoiceId(clientInvoices[0].id);
      setPaymentAmount(clientInvoices[0].balanceDue || clientInvoices[0].totalAmount);
    } else {
      setTargetInvoiceId('');
      setPaymentAmount(1500);
    }
  }, [targetClientId, invoices]);

  // When selected invoice changes, default to its balance due
  const handleInvoiceSelect = (invId: string) => {
    setTargetInvoiceId(invId);
    const inv = invoices.find((i) => i.id === invId);
    if (inv) {
      setPaymentAmount(inv.balanceDue > 0 ? inv.balanceDue : inv.totalAmount);
    }
  };

  // Top-level financial calculations
  const totalInvoiced = useMemo(() => {
    return invoices.reduce((sum, inv) => sum + (Number(inv.totalAmount) || 0), 0);
  }, [invoices]);

  const totalPaid = useMemo(() => {
    // Total payments recorded across the system
    return payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  }, [payments]);

  const totalPending = useMemo(() => {
    // Total pending balance across all invoices
    const invoicePending = invoices.reduce((sum, inv) => sum + (Number(inv.balanceDue) || 0), 0);
    return Math.max(0, invoicePending);
  }, [invoices]);

  const collectionRate = totalInvoiced > 0 ? Math.min(100, (totalPaid / totalInvoiced) * 100) : 0;

  // Filtered Payments list
  const filteredPayments = useMemo(() => {
    return payments.filter((p) => {
      // Find linked invoice to check status
      const linkedInvoice = invoices.find((inv) => inv.id === p.invoiceId);
      const isInvoiceFullyPaid = linkedInvoice ? linkedInvoice.balanceDue === 0 : true;

      // Method filter
      if (selectedMethodFilter !== 'all' && p.paymentMethod !== selectedMethodFilter) {
        return false;
      }

      // Status filter
      if (selectedStatusFilter === 'settled' && !isInvoiceFullyPaid) return false;
      if (selectedStatusFilter === 'partial' && (isInvoiceFullyPaid || !linkedInvoice || linkedInvoice.amountPaid === 0)) return false;
      if (selectedStatusFilter === 'pending' && (!linkedInvoice || linkedInvoice.balanceDue === 0)) return false;

      // Search filter
      if (searchTerm.trim() !== '') {
        const query = searchTerm.toLowerCase();
        const clientMatch = p.clientName.toLowerCase().includes(query);
        const codeMatch = p.paymentCode.toLowerCase().includes(query);
        const refMatch = p.transactionReference.toLowerCase().includes(query);
        const invMatch = linkedInvoice ? linkedInvoice.invoiceNumber.toLowerCase().includes(query) : false;
        const bankMatch = (p.bankName || '').toLowerCase().includes(query);
        return clientMatch || codeMatch || refMatch || invMatch || bankMatch;
      }

      return true;
    });
  }, [payments, invoices, selectedMethodFilter, selectedStatusFilter, searchTerm]);

  // Copy reference helper
  const handleCopyRef = (text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedRef(text);
    setTimeout(() => setCopiedRef(null), 2000);
  };

  // Open record payment modal with fresh transaction ref
  const handleOpenAddModal = () => {
    setTransactionRef('TRX-' + Math.floor(100000 + Math.random() * 900000));
    setShowAddModal(true);
  };

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    const cli = clients.find((c) => c.id === targetClientId);
    const inv = invoices.find((i) => i.id === targetInvoiceId);

    const id = 'pay-' + Math.random().toString(36).substring(2, 9);
    const paymentCode = 'JFS-PAY-' + Math.floor(5000 + Math.random() * 1000);

    const newPayment: Payment = {
      id,
      paymentCode,
      clientId: targetClientId,
      clientName: cli ? (cli.companyName || `${cli.firstName} ${cli.lastName}`) : 'Client',
      invoiceId: targetInvoiceId,
      paymentDate: new Date().toISOString().split('T')[0],
      amount: Number(paymentAmount),
      paymentMethod,
      transactionReference: transactionRef,
      bankName,
      remarks,
      recordedBy: 'Admin (Amina)',
      allocations: inv
        ? [{ invoiceId: inv.id, invoiceNumber: inv.invoiceNumber, allocatedAmount: Number(paymentAmount) }]
        : [],
    };

    // Update invoice balance due and status
    if (inv) {
      const newAmountPaid = (inv.amountPaid || 0) + Number(paymentAmount);
      const newBalanceDue = Math.max(0, inv.totalAmount - newAmountPaid);
      const newStatus = newBalanceDue === 0 ? 'Paid' : 'Partially Paid';

      const updatedInvoices = invoices.map((i) =>
        i.id === inv.id ? { ...i, amountPaid: newAmountPaid, balanceDue: newBalanceDue, status: newStatus as any } : i
      );
      saveInvoices(updatedInvoices);
    }

    const updatedPayments = [newPayment, ...payments];
    savePayments(updatedPayments);
    addAuditLog('Record Payment', `Recorded payment ${paymentCode} of ${paymentAmount} ${settings.currency}`, 'Payment', id);
    setShowAddModal(false);
  };

  const getMethodBadgeIcon = (method: PaymentMethod) => {
    switch (method) {
      case 'Bank Transfer':
        return <Building2 className="w-3.5 h-3.5" />;
      case 'Cash':
        return <Banknote className="w-3.5 h-3.5" />;
      case 'Card':
        return <CreditCard className="w-3.5 h-3.5" />;
      default:
        return <DollarSign className="w-3.5 h-3.5" />;
    }
  };

  return (
    <div className="p-8 space-y-6 bg-slate-50/50 min-h-full">
      {/* Sub-navigation tabs: All Invoices & Payments (Grouped Under Invoices) */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl">
          {onNavigateTab && (
            <button
              onClick={() => onNavigateTab('invoices')}
              className="px-4 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 transition-all flex items-center gap-2"
            >
              <FileText className="w-3.5 h-3.5 text-slate-500" />
              <span>All Invoices</span>
              <span className="px-1.5 py-0.5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-bold">
                {invoices.length}
              </span>
            </button>
          )}
          <button
            className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-white text-blue-600 shadow-xs flex items-center gap-2"
          >
            <CreditCard className="w-3.5 h-3.5 text-blue-600" />
            <span>Payments & Collections</span>
            <span className="px-1.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold">
              {payments.length}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {/* Card / Table View Toggle */}
          <div className="flex items-center bg-white border border-slate-200 rounded-xl p-1 shadow-2xs">
            <button
              onClick={() => setViewMode('card')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                viewMode === 'card'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
              title="Card View (Default)"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Card View</span>
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                viewMode === 'table'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
              title="Table View"
            >
              <List className="w-3.5 h-3.5" />
              <span>Table View</span>
            </button>
          </div>

          <button
            onClick={handleOpenAddModal}
            className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2 rounded-xl text-xs shadow-md shadow-blue-500/20 transition-all flex items-center gap-2"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Record Payment</span>
          </button>
        </div>
      </div>

      {/* Main Header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Payments & Receipts</h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Billing collections, bank transfers, reconciliation, and payment status overview.
        </p>
      </div>

      {/* 3 Prominent Summary Metric Cards: Total Amount, Paid Amount, Pending Amount */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Card 1: Total Amount */}
        <div className="bg-gradient-to-br from-blue-900 to-indigo-950 text-white rounded-2xl p-6 shadow-md shadow-blue-950/10 border border-blue-800/40 relative overflow-hidden">
          <div className="absolute -right-4 -bottom-4 w-28 h-28 bg-blue-500/10 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-200">
              Total Invoiced Amount
            </span>
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-400/20 flex items-center justify-center text-blue-300">
              <Receipt className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-3xl font-extrabold tracking-tight">
              {settings.currency} {totalInvoiced.toLocaleString()}
            </h3>
            <p className="text-xs text-blue-200/80 mt-1 flex items-center gap-1.5">
              <span>{invoices.length} billing statements generated</span>
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-blue-800/60 flex items-center justify-between text-[11px] text-blue-200/70">
            <span>Gross Contract Receivables</span>
            <span className="font-semibold text-blue-100">100% Base</span>
          </div>
        </div>

        {/* Card 2: Paid Amount */}
        <div className="bg-white rounded-2xl p-6 shadow-xs border border-emerald-200/80 hover:border-emerald-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Paid Amount (Collected)
            </span>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200/60 flex items-center justify-center text-emerald-600">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-3xl font-extrabold tracking-tight text-emerald-950">
              {settings.currency} {totalPaid.toLocaleString()}
            </h3>
            <p className="text-xs text-emerald-700 font-medium mt-1 flex items-center gap-1.5">
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
              <span>{collectionRate.toFixed(1)}% recovery of total invoiced</span>
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span>Reconciled Transactions</span>
            <span className="font-bold text-emerald-700">{payments.length} Payments</span>
          </div>
        </div>

        {/* Card 3: Pending Amount */}
        <div className="bg-white rounded-2xl p-6 shadow-xs border border-sky-200/80 hover:border-sky-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-sky-800">
              Pending Amount (Outstanding)
            </span>
            <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200/60 flex items-center justify-center text-sky-600">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-3xl font-extrabold tracking-tight text-slate-900">
              {settings.currency} {totalPending.toLocaleString()}
            </h3>
            <p className="text-xs text-sky-700 font-medium mt-1 flex items-center gap-1.5">
              <span className="inline-block w-2 h-2 rounded-full bg-sky-500" />
              <span>
                {totalInvoiced > 0 ? (100 - collectionRate).toFixed(1) : 0}% balance remaining
              </span>
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span>Outstanding Invoices</span>
            <span className="font-bold text-sky-800">
              {invoices.filter((i) => i.balanceDue > 0).length} Unsettled
            </span>
          </div>
        </div>
      </div>

      {/* Financial Health Progress Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-900">Collection Settlement Progress</h4>
            <p className="text-[11px] text-slate-500">
              {settings.currency} {totalPaid.toLocaleString()} collected of {settings.currency}{' '}
              {totalInvoiced.toLocaleString()} total billing
            </p>
          </div>
        </div>

        <div className="flex-1 max-w-md">
          <div className="flex justify-between text-[11px] font-semibold mb-1">
            <span className="text-emerald-700">Collected: {collectionRate.toFixed(1)}%</span>
            <span className="text-slate-500">
              Pending: {settings.currency} {totalPending.toLocaleString()}
            </span>
          </div>
          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden flex">
            <div
              className="bg-emerald-500 h-full rounded-l-full transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(0, collectionRate))}%` }}
            />
            <div
              className="bg-sky-400 h-full rounded-r-full transition-all duration-500"
              style={{ width: `${Math.max(0, 100 - collectionRate)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by client, payment ID, invoice, or bank ref..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-8 py-2 text-xs focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Filter Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Method Filter */}
          <div className="flex items-center gap-1.5 text-xs text-slate-600">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={selectedMethodFilter}
              onChange={(e) => setSelectedMethodFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-700 font-medium"
            >
              <option value="all">All Payment Methods</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Cash">Cash</option>
              <option value="Card">Card</option>
              <option value="Online Payment">Online Payment</option>
            </select>
          </div>

          {/* Status Filter */}
          <select
            value={selectedStatusFilter}
            onChange={(e) => setSelectedStatusFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-700 font-medium"
          >
            <option value="all">All Settlement Statuses</option>
            <option value="settled">Fully Settled (Paid)</option>
            <option value="partial">Partially Settled</option>
            <option value="pending">With Pending Balance</option>
          </select>

          {(searchTerm || selectedMethodFilter !== 'all' || selectedStatusFilter !== 'all') && (
            <button
              onClick={() => {
                setSearchTerm('');
                setSelectedMethodFilter('all');
                setSelectedStatusFilter('all');
              }}
              className="text-xs text-blue-600 hover:text-blue-800 font-semibold px-2 py-1"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Main View: Card View (Default) vs Table View */}
      {filteredPayments.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mx-auto mb-3">
            <CreditCard className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-800">No payment records found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            {searchTerm || selectedMethodFilter !== 'all' || selectedStatusFilter !== 'all'
              ? 'Try modifying your search or filter criteria to find payment records.'
              : 'Start by recording the first client payment or receipt collection.'}
          </p>
          <button
            onClick={handleOpenAddModal}
            className="mt-4 bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2 rounded-xl text-xs shadow-md shadow-blue-500/20 inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Record Payment</span>
          </button>
        </div>
      ) : viewMode === 'card' ? (
        /* CARD VIEW: Grid of rich payment cards */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPayments.map((p) => {
            const linkedInvoice = invoices.find((inv) => inv.id === p.invoiceId);
            const cardTotalAmount = linkedInvoice ? linkedInvoice.totalAmount : p.amount;
            const cardPaidAmount = linkedInvoice ? linkedInvoice.amountPaid || p.amount : p.amount;
            const cardPendingAmount = linkedInvoice ? linkedInvoice.balanceDue : 0;
            const isFullyPaid = cardPendingAmount === 0;

            const percentSettled =
              cardTotalAmount > 0 ? Math.min(100, Math.round((cardPaidAmount / cardTotalAmount) * 100)) : 100;

            // Client initials
            const clientInitials = p.clientName
              .split(' ')
              .map((n) => n[0])
              .filter(Boolean)
              .slice(0, 2)
              .join('')
              .toUpperCase();

            return (
              <div
                key={p.id}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-md hover:border-blue-300 transition-all flex flex-col justify-between overflow-hidden group"
              >
                {/* Card Header */}
                <div className="p-5 pb-4 border-b border-slate-100">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold text-xs flex items-center justify-center shadow-xs">
                        {clientInitials || 'CL'}
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900 text-sm leading-snug line-clamp-1 group-hover:text-blue-600 transition-colors">
                          {p.clientName}
                        </h4>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="font-mono text-[11px] font-semibold text-blue-600">
                            {p.paymentCode}
                          </span>
                          <span className="text-slate-300">•</span>
                          <span className="text-[11px] text-slate-500">{p.paymentDate}</span>
                        </div>
                      </div>
                    </div>

                    {/* Status Badge */}
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full shrink-0 ${
                        isFullyPaid
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60'
                          : 'bg-sky-50 text-sky-800 border border-sky-200/60'
                      }`}
                    >
                      {isFullyPaid ? (
                        <>
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>Fully Paid</span>
                        </>
                      ) : (
                        <>
                          <Clock className="w-3 h-3 text-sky-600" />
                          <span>Partially Paid</span>
                        </>
                      )}
                    </span>
                  </div>

                  {/* Associated Invoice & Payment Method Badges */}
                  <div className="mt-3 pt-3 border-t border-slate-100/80 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5 text-slate-600">
                      <FileText className="w-3.5 h-3.5 text-slate-400" />
                      <span className="text-[11px] text-slate-500">Invoice:</span>
                      <span className="font-mono text-xs font-semibold text-slate-800">
                        {linkedInvoice ? linkedInvoice.invoiceNumber : 'Direct Payment'}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg text-[11px] font-medium">
                      {getMethodBadgeIcon(p.paymentMethod)}
                      <span>{p.paymentMethod}</span>
                    </div>
                  </div>
                </div>

                {/* Card Body: The 3 User-Requested Amounts (Total, Paid, Pending) */}
                <div className="p-5 py-4 space-y-4">
                  {/* Financial Breakdown Grid */}
                  <div className="grid grid-cols-3 gap-2 bg-slate-50/80 p-3.5 rounded-xl border border-slate-100">
                    {/* Total Amount */}
                    <div className="text-left">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Total Amount
                      </span>
                      <span className="block text-xs sm:text-sm font-bold text-slate-900 mt-0.5">
                        {settings.currency} {cardTotalAmount.toLocaleString()}
                      </span>
                    </div>

                    {/* Paid Amount */}
                    <div className="text-center border-x border-slate-200/80 px-2">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                        Paid Amount
                      </span>
                      <span className="block text-xs sm:text-sm font-extrabold text-emerald-600 mt-0.5">
                        {settings.currency} {cardPaidAmount.toLocaleString()}
                      </span>
                    </div>

                    {/* Pending Amount */}
                    <div className="text-right">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-sky-800">
                        Pending Amount
                      </span>
                      <span
                        className={`block text-xs sm:text-sm font-bold mt-0.5 ${
                          cardPendingAmount === 0 ? 'text-slate-400' : 'text-sky-700'
                        }`}
                      >
                        {settings.currency} {cardPendingAmount.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {/* Progress Bar showing percentage settled */}
                  <div>
                    <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 mb-1">
                      <span>Invoice Settlement</span>
                      <span className="font-bold text-slate-700">{percentSettled}% Settled</span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isFullyPaid ? 'bg-emerald-500' : 'bg-blue-600'
                        }`}
                        style={{ width: `${percentSettled}%` }}
                      />
                    </div>
                  </div>

                  {/* Payment Meta Details */}
                  <div className="space-y-1.5 text-xs pt-1">
                    <div className="flex items-center justify-between text-slate-600">
                      <span className="text-[11px] text-slate-500">Transaction Ref:</span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[11px] text-slate-800 font-semibold">
                          {p.transactionReference}
                        </span>
                        <button
                          onClick={() => handleCopyRef(p.transactionReference)}
                          className="text-slate-400 hover:text-blue-600 transition-colors p-0.5"
                          title="Copy reference code"
                        >
                          {copiedRef === p.transactionReference ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    {p.bankName && (
                      <div className="flex items-center justify-between text-slate-600">
                        <span className="text-[11px] text-slate-500">Bank / Channel:</span>
                        <span className="text-[11px] font-medium text-slate-800">{p.bankName}</span>
                      </div>
                    )}

                    <div className="flex items-center justify-between text-slate-600">
                      <span className="text-[11px] text-slate-500">Recorded By:</span>
                      <span className="text-[11px] text-slate-600">{p.recordedBy}</span>
                    </div>

                    {p.remarks && (
                      <div className="mt-2 p-2 bg-slate-50 rounded-lg text-[11px] text-slate-600 italic line-clamp-1 border border-slate-100">
                        "{p.remarks}"
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Footer: Action Buttons */}
                <div className="p-4 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    onClick={() => setReceiptPayment(p)}
                    className="flex-1 bg-white hover:bg-slate-100 text-slate-700 font-semibold px-3 py-2 rounded-xl text-xs border border-slate-200 shadow-2xs transition-all flex items-center justify-center gap-1.5"
                  >
                    <Receipt className="w-3.5 h-3.5 text-slate-500" />
                    <span>View Receipt</span>
                  </button>

                  {cardPendingAmount > 0 && (
                    <button
                      onClick={() => {
                        setTargetClientId(p.clientId);
                        if (p.invoiceId) {
                          setTargetInvoiceId(p.invoiceId);
                          setPaymentAmount(cardPendingAmount);
                        }
                        handleOpenAddModal();
                      }}
                      className="flex-1 bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold px-3 py-2 rounded-xl text-xs border border-blue-200 transition-all flex items-center justify-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5 text-blue-600" />
                      <span>Collect Pending</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* TABLE VIEW (Alternative list view) */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                  <th className="py-3.5 px-6">Payment ID</th>
                  <th className="py-3.5 px-6">Client Name</th>
                  <th className="py-3.5 px-6">Linked Invoice</th>
                  <th className="py-3.5 px-6">Date & Method</th>
                  <th className="py-3.5 px-6 text-right">Total Amount</th>
                  <th className="py-3.5 px-6 text-right">Paid Amount</th>
                  <th className="py-3.5 px-6 text-right">Pending Amount</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
                {filteredPayments.map((p) => {
                  const linkedInvoice = invoices.find((inv) => inv.id === p.invoiceId);
                  const cardTotalAmount = linkedInvoice ? linkedInvoice.totalAmount : p.amount;
                  const cardPaidAmount = linkedInvoice ? linkedInvoice.amountPaid || p.amount : p.amount;
                  const cardPendingAmount = linkedInvoice ? linkedInvoice.balanceDue : 0;
                  const isFullyPaid = cardPendingAmount === 0;

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-4 px-6 font-mono font-bold text-blue-600 text-xs">
                        {p.paymentCode}
                      </td>
                      <td className="py-4 px-6 font-bold text-slate-900 text-xs">
                        {p.clientName}
                      </td>
                      <td className="py-4 px-6 font-mono text-xs text-slate-600">
                        {linkedInvoice ? linkedInvoice.invoiceNumber : 'Direct'}
                      </td>
                      <td className="py-4 px-6">
                        <div className="text-xs text-slate-800 font-medium">{p.paymentDate}</div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                          {getMethodBadgeIcon(p.paymentMethod)}
                          <span>{p.paymentMethod}</span>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-right font-semibold text-slate-900 text-xs">
                        {settings.currency} {cardTotalAmount.toLocaleString()}
                      </td>
                      <td className="py-4 px-6 text-right font-extrabold text-emerald-600 text-xs">
                        {settings.currency} {cardPaidAmount.toLocaleString()}
                      </td>
                      <td className="py-4 px-6 text-right font-bold text-sky-800 text-xs">
                        {settings.currency} {cardPendingAmount.toLocaleString()}
                      </td>
                      <td className="py-4 px-6">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                            isFullyPaid
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-sky-50 text-sky-800'
                          }`}
                        >
                          {isFullyPaid ? 'Settled' : 'Partial'}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <button
                          onClick={() => setReceiptPayment(p)}
                          className="bg-blue-50 text-blue-600 hover:bg-blue-100 font-semibold px-3 py-1.5 rounded-xl text-xs transition-colors"
                        >
                          Receipt
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                  <CreditCard className="w-4 h-4" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">Record Client Payment</h3>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRecordPayment} className="space-y-4 pt-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">
                  Client Account
                </label>
                <select
                  value={targetClientId}
                  onChange={(e) => setTargetClientId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                >
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.companyName || `${c.firstName} ${c.lastName}`}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">
                  Target Billing Invoice
                </label>
                <select
                  value={targetInvoiceId}
                  onChange={(e) => handleInvoiceSelect(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                >
                  {invoices
                    .filter((inv) => !targetClientId || inv.clientId === targetClientId)
                    .map((inv) => (
                      <option key={inv.id} value={inv.id}>
                        {inv.invoiceNumber} — Total: {settings.currency} {inv.totalAmount.toLocaleString()} | Due: {settings.currency} {inv.balanceDue.toLocaleString()}
                      </option>
                    ))}
                </select>
              </div>

              {/* Dynamic Invoice Snapshot in Modal */}
              {targetInvoiceId && (
                (() => {
                  const targetInv = invoices.find((i) => i.id === targetInvoiceId);
                  if (!targetInv) return null;
                  return (
                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 grid grid-cols-3 gap-2 text-center text-xs">
                      <div>
                        <span className="text-[10px] text-slate-500 uppercase font-semibold">Total Amount</span>
                        <p className="font-bold text-slate-800">{settings.currency} {targetInv.totalAmount.toLocaleString()}</p>
                      </div>
                      <div className="border-x border-slate-200">
                        <span className="text-[10px] text-emerald-700 uppercase font-semibold">Paid Amount</span>
                        <p className="font-bold text-emerald-600">{settings.currency} {(targetInv.amountPaid || 0).toLocaleString()}</p>
                      </div>
                      <div>
                        <span className="text-[10px] text-sky-800 uppercase font-semibold">Pending Amount</span>
                        <p className="font-bold text-sky-700">{settings.currency} {targetInv.balanceDue.toLocaleString()}</p>
                      </div>
                    </div>
                  );
                })()
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">
                    Payment Amount ({settings.currency})
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">
                    Payment Method
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  >
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cash">Cash</option>
                    <option value="Online Payment">Online Payment</option>
                    <option value="Card">Card</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">
                    Transaction Reference
                  </label>
                  <input
                    type="text"
                    required
                    value={transactionRef}
                    onChange={(e) => setTransactionRef(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-mono focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">
                    Bank / Channel
                  </label>
                  <input
                    type="text"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">
                  Settlement Remarks
                </label>
                <input
                  type="text"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-xl text-sm font-semibold shadow-md shadow-blue-500/20"
                >
                  Confirm & Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Official Payment Receipt / Voucher Modal */}
      {receiptPayment && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full p-8 shadow-2xl border border-slate-200 space-y-6 my-8">
            {/* Modal Top Actions */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Official Payment Receipt Voucher
                </span>
              </div>
              <button
                onClick={() => setReceiptPayment(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Receipt Printable Card */}
            <div className="bg-slate-50/70 p-6 rounded-2xl border border-slate-200/80 space-y-6">
              {/* Receipt Header */}
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-extrabold text-slate-900 text-base">{settings.companyName}</h3>
                  <p className="text-xs text-slate-500">{settings.address}</p>
                  <p className="text-xs text-slate-500">Contact: {settings.contactNumber}</p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-bold text-blue-600 block">{receiptPayment.paymentCode}</span>
                  <span className="text-xs text-slate-500 block">Date: {receiptPayment.paymentDate}</span>
                </div>
              </div>

              {/* Receipt Body */}
              <div className="bg-white p-4 rounded-xl border border-slate-200/60 space-y-3">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500 font-medium">Received From:</span>
                  <span className="font-bold text-slate-900">{receiptPayment.clientName}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500 font-medium">Payment Method:</span>
                  <span className="font-semibold text-slate-800">{receiptPayment.paymentMethod}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500 font-medium">Transaction Ref:</span>
                  <span className="font-mono font-semibold text-slate-800">
                    {receiptPayment.transactionReference}
                  </span>
                </div>
                {receiptPayment.bankName && (
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500 font-medium">Bank Channel:</span>
                    <span className="text-slate-800 font-medium">{receiptPayment.bankName}</span>
                  </div>
                )}
                {receiptPayment.invoiceId && (
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500 font-medium">Target Invoice:</span>
                    <span className="font-mono font-semibold text-blue-600">
                      {invoices.find((i) => i.id === receiptPayment.invoiceId)?.invoiceNumber ||
                        receiptPayment.invoiceId}
                    </span>
                  </div>
                )}
                <div className="pt-3 border-t border-slate-100 flex justify-between items-center text-sm">
                  <span className="font-bold text-slate-800">Amount Collected:</span>
                  <span className="text-xl font-extrabold text-emerald-600">
                    {settings.currency} {receiptPayment.amount.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Receipt Footer Sign-off */}
              <div className="pt-4 border-t border-slate-200 flex justify-between items-end text-xs text-slate-500">
                <div>
                  <p>Authorized Cashier / Officer:</p>
                  <p className="font-semibold text-slate-800 mt-1">{receiptPayment.recordedBy}</p>
                </div>
                <div className="text-right">
                  <div className="w-28 border-b border-slate-300 mb-1" />
                  <p className="text-[10px]">Authorized Signature / Stamp</p>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setReceiptPayment(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200"
              >
                Close
              </button>
              <button
                onClick={() => window.print()}
                className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 shadow-md shadow-blue-500/20"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print / Download Voucher</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
