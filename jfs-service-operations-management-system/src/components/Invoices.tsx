import React, { useState, useEffect } from 'react';
import {
  FileText,
  Plus,
  Printer,
  Download,
  CheckCircle2,
  DollarSign,
  Search,
  X,
} from 'lucide-react';
import {
  getInvoices,
  saveInvoices,
  getClients,
  getBookings,
  getCompanySettings,
  addAuditLog,
} from '../services/storageService';
import { Invoice, Client, ServiceBooking, CompanySettings } from '../types';

interface InvoicesProps {
  onNavigateTab?: (tab: string) => void;
}

export const Invoices: React.FC<InvoicesProps> = ({ onNavigateTab }) => {
  const [invoices, setInvoices] = useState<Invoice[]>(getInvoices());
  const [clients, setClients] = useState<Client[]>(getClients());
  const [bookings, setBookings] = useState<ServiceBooking[]>(getBookings());
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const settings: CompanySettings = getCompanySettings();

  // Create invoice form
  const [targetClientId, setTargetClientId] = useState(clients[0]?.id || '');
  const [selectedBookingId, setSelectedBookingId] = useState('');

  useEffect(() => {
    const handleUpdate = () => {
      setInvoices(getInvoices());
      setClients(getClients());
      setBookings(getBookings());
    };
    window.addEventListener('jfs_data_updated', handleUpdate);
    return () => window.removeEventListener('jfs_data_updated', handleUpdate);
  }, []);

  const handleGenerateInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    const cli = clients.find((c) => c.id === targetClientId);
    const bk = bookings.find((b) => b.id === selectedBookingId);

    const subtotal = bk ? bk.serviceCharge : 1500;
    const discount = subtotal * 0.05; // 5% discount example
    const total = subtotal - discount;

    const id = 'inv-' + Math.random().toString(36).substring(2, 9);
    const invoiceNumber = settings.invoicePrefix + Math.floor(1000 + Math.random() * 9000);

    const newInvoice: Invoice = {
      id,
      invoiceNumber,
      clientId: targetClientId,
      clientName: cli ? (cli.companyName || `${cli.firstName} ${cli.lastName}`) : 'Client',
      clientBillingAddress: cli?.billingAddress || 'Doha, Qatar',
      invoiceDate: new Date().toISOString().split('T')[0],
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      status: 'Issued',
      items: [
        {
          id: 'ii-' + Math.random().toString(36).substring(2, 9),
          bookingId: bk?.id,
          description: bk ? `${bk.serviceType} at ${bk.locationDetails}` : 'Facility cleaning service',
          serviceDate: bk ? bk.serviceDate : new Date().toISOString().split('T')[0],
          actualHoursOrQuantity: bk?.expectedDurationHours || 6,
          agreedRate: bk ? bk.agreedRateSnapshot : 100,
          discount,
          tax: 0,
          amount: total,
        },
      ],
      subtotal,
      discountTotal: discount,
      taxTotal: 0,
      advancePaymentApplied: 0,
      previousOutstanding: 0,
      totalAmount: total,
      amountPaid: 0,
      balanceDue: total,
      notes: 'Please remit payment within 30 days via bank transfer.',
      createdAt: new Date().toISOString().split('T')[0],
    };

    const updated = [newInvoice, ...invoices];
    saveInvoices(updated);
    addAuditLog('Create Invoice', `Generated invoice ${invoiceNumber} for ${newInvoice.clientName}`, 'Invoice', id);
    setShowCreateModal(false);
  };

  return (
    <div className="p-8 space-y-6 bg-slate-50/50 min-h-full">
      {/* Sub-navigation tabs: All Invoices & Payments */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl">
          <button
            className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-white text-blue-600 shadow-xs flex items-center gap-2"
          >
            <FileText className="w-3.5 h-3.5 text-blue-600" />
            <span>All Invoices</span>
            <span className="ml-1 px-1.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold">
              {invoices.length}
            </span>
          </button>
          {onNavigateTab && (
            <button
              onClick={() => onNavigateTab('payments')}
              className="px-4 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 transition-all flex items-center gap-2"
            >
              <DollarSign className="w-3.5 h-3.5 text-slate-500" />
              <span>Payments & Collections</span>
            </button>
          )}
        </div>
      </div>

      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Invoice Management</h2>
          <p className="text-sm text-slate-500 mt-0.5">Generate, approve, and track client billing statements and payments.</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2.5 rounded-xl text-sm shadow-md shadow-blue-500/20 transition-all flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>Create Invoice</span>
        </button>
      </div>

      {/* Invoice Detail View or Table */}
      {selectedInvoice ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xl p-8 max-w-4xl mx-auto space-y-8">
          {/* Invoice Header */}
          <div className="flex items-center justify-between border-b border-slate-200 pb-6">
            <div>
              <h3 className="text-xl font-bold text-slate-900">{settings.companyName}</h3>
              <p className="text-xs text-slate-500 mt-0.5">{settings.address}</p>
              <p className="text-xs text-slate-500">{settings.contactNumber} | {settings.email}</p>
            </div>
            <div className="text-right">
              <h2 className="text-2xl font-extrabold text-blue-600 tracking-tight">{selectedInvoice.invoiceNumber}</h2>
              <p className="text-xs text-slate-500 mt-1">Date: {selectedInvoice.invoiceDate}</p>
              <p className="text-xs text-slate-500">Due Date: {selectedInvoice.dueDate}</p>
            </div>
          </div>

          {/* Client Bill To */}
          <div className="grid grid-cols-2 gap-6 bg-slate-50 p-5 rounded-2xl border border-slate-100">
            <div>
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Billed To:</h4>
              <p className="text-base font-bold text-slate-900">{selectedInvoice.clientName}</p>
              <p className="text-xs text-slate-600 mt-0.5">{selectedInvoice.clientBillingAddress}</p>
            </div>
            <div className="text-right">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Status:</h4>
              <span className="inline-block bg-blue-50 text-blue-700 text-xs font-semibold px-3 py-1 rounded-full">
                {selectedInvoice.status}
              </span>
            </div>
          </div>

          {/* Line Items Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-100/75 text-[11px] font-semibold text-slate-600 uppercase">
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4">Service Date</th>
                  <th className="py-3 px-4 text-right">Hours / Qty</th>
                  <th className="py-3 px-4 text-right">Rate</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {selectedInvoice.items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-4 px-4 font-semibold text-slate-900">{item.description}</td>
                    <td className="py-4 px-4">{item.serviceDate}</td>
                    <td className="py-4 px-4 text-right">{item.actualHoursOrQuantity}</td>
                    <td className="py-4 px-4 text-right">{settings.currency} {item.agreedRate}</td>
                    <td className="py-4 px-4 text-right font-bold text-slate-900">{settings.currency} {item.amount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="flex justify-end pt-4 border-t border-slate-200">
            <div className="w-72 space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal:</span>
                <span className="font-semibold">{settings.currency} {selectedInvoice.subtotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Discount:</span>
                <span className="font-semibold">-{settings.currency} {selectedInvoice.discountTotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-slate-900 pt-2 border-t border-slate-200">
                <span>Total Amount Due:</span>
                <span className="text-blue-600">{settings.currency} {selectedInvoice.balanceDue.toLocaleString()}</span>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-6 border-t border-slate-100">
            <button
              onClick={() => setSelectedInvoice(null)}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200"
            >
              Back to Invoices
            </button>
            <button
              onClick={() => window.print()}
              className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 shadow-md shadow-blue-500/20"
            >
              <Printer className="w-4 h-4" /> Print / PDF
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                  <th className="py-3 px-6">Invoice Number</th>
                  <th className="py-3 px-6">Client Name</th>
                  <th className="py-3 px-6">Invoice Date</th>
                  <th className="py-3 px-6">Due Date</th>
                  <th className="py-3 px-6">Total Amount</th>
                  <th className="py-3 px-6">Balance Due</th>
                  <th className="py-3 px-6">Status</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-4 px-6 font-mono font-bold text-blue-600">{inv.invoiceNumber}</td>
                    <td className="py-4 px-6 font-bold text-slate-900">{inv.clientName}</td>
                    <td className="py-4 px-6 text-slate-600">{inv.invoiceDate}</td>
                    <td className="py-4 px-6 text-slate-600">{inv.dueDate}</td>
                    <td className="py-4 px-6 font-bold text-slate-900">
                      {settings.currency} {inv.totalAmount.toLocaleString()}
                    </td>
                    <td className="py-4 px-6 font-bold text-rose-600">
                      {settings.currency} {inv.balanceDue.toLocaleString()}
                    </td>
                    <td className="py-4 px-6">
                      <span
                        className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${
                          inv.status === 'Paid'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-blue-50 text-blue-700'
                        }`}
                      >
                        {inv.status}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right">
                      <button
                        onClick={() => setSelectedInvoice(inv)}
                        className="bg-blue-50 text-blue-600 hover:bg-blue-100 font-semibold px-3 py-1.5 rounded-xl text-xs transition-colors"
                      >
                        View Invoice
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Invoice Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">Generate Client Invoice</h3>
              <button onClick={() => setShowCreateModal(false)} className="p-1 rounded-lg text-slate-400 hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleGenerateInvoice} className="space-y-4 pt-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Select Client</label>
                <select
                  value={targetClientId}
                  onChange={(e) => setTargetClientId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                >
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.companyName || `${c.firstName} ${c.lastName}`}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Approved Completed Booking</label>
                <select
                  value={selectedBookingId}
                  onChange={(e) => setSelectedBookingId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                >
                  <option value="">-- Select Completed Booking --</option>
                  {bookings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.bookingCode} - {b.clientName} ({b.serviceType} - {b.serviceDate})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-xl text-sm font-medium shadow-md shadow-blue-500/20"
                >
                  Generate Invoice
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
