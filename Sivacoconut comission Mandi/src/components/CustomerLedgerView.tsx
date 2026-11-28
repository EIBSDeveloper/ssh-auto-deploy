import React, { useState } from 'react';
import {
  BookOpen,
  ArrowLeft,
  Printer,
  Calendar,
  Truck,
  Phone,
  MapPin,
  CheckCircle,
  Clock,
  CreditCard,
  PlusCircle,
  Building,
  X,
} from 'lucide-react';
import { Customer, SaleEntry } from '../types';

interface CustomerLedgerViewProps {
  customers: Customer[];
  sales: SaleEntry[];
  selectedCustomerId: string | null;
  onSelectCustomer: (id: string) => void;
  onBackToSales: () => void;
  onOpenNewSaleForCustomer: (customerId: string) => void;
  onRecordCustomerPayment: (
    saleId: string,
    amount: number,
    mode: 'CASH' | 'NEFT' | 'UPI' | 'CHEQUE',
    ref: string
  ) => void;
}

export const CustomerLedgerView: React.FC<CustomerLedgerViewProps> = ({
  customers,
  sales,
  selectedCustomerId,
  onSelectCustomer,
  onBackToSales,
  onOpenNewSaleForCustomer,
  onRecordCustomerPayment,
}) => {
  const currentCustomerId = selectedCustomerId || customers[0]?.id || '';
  const currentCustomer = customers.find((c) => c.id === currentCustomerId) || customers[0];

  // Match sales either by customerId or by matching name
  const customerSales = sales
    .filter(
      (s) =>
        s.customerId === currentCustomer?.id ||
        s.buyerName.toUpperCase() === currentCustomer?.name.toUpperCase()
    )
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // Running balance calculation
  let runningBal = 0;
  const ledgerRows = customerSales.map((s) => {
    runningBal += s.pendingAmount;
    return {
      ...s,
      runningBalance: runningBal,
    };
  });

  const totalNuts = customerSales.reduce((acc, s) => acc + s.totalNuts, 0);
  const totalBilled = customerSales.reduce((acc, s) => acc + s.netReceivable, 0);
  const totalReceived = customerSales.reduce((acc, s) => acc + s.receivedAmount, 0);
  const totalOutstanding = customerSales.reduce((acc, s) => acc + s.pendingAmount, 0);

  const [selectedSaleForPayment, setSelectedSaleForPayment] = useState<SaleEntry | null>(null);

  const formatINR = (val: number): string => `₹${Math.round(val).toLocaleString('en-IN')}`;

  const handlePrint = () => {
    window.print();
  };

  const RecordPaymentModal: React.FC<{
    sale: SaleEntry;
    onClose: () => void;
    onConfirm: (saleId: string, amount: number, mode: 'CASH' | 'NEFT' | 'UPI' | 'CHEQUE', ref: string) => void;
  }> = ({ sale, onClose, onConfirm }) => {
    const [amount, setAmount] = useState<number>(sale.pendingAmount || 0);
    const [mode, setMode] = useState<'CASH' | 'NEFT' | 'UPI' | 'CHEQUE'>('NEFT');
    const [ref, setRef] = useState('');

    const remainingBalance = Math.max(0, sale.pendingAmount - amount);

    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (amount <= 0) return;
      onConfirm(sale.id, amount, mode, ref);
      onClose();
    };

    return (
      <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div className="flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-emerald-700" />
              <h3 className="text-base font-bold text-slate-900">Record Payment</h3>
            </div>
            <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1">
              <div className="flex justify-between font-mono">
                <span className="text-slate-500">Invoice No:</span>
                <span className="font-bold text-emerald-800">{sale.invoiceNo}</span>
              </div>
              <div className="flex justify-between font-mono">
                <span className="text-slate-500">Buyer Name:</span>
                <span className="font-bold text-slate-900">{sale.buyerName}</span>
              </div>
              <div className="flex justify-between font-mono pt-1 border-t border-slate-200">
                <span className="text-slate-500">Total Billed:</span>
                <span className="font-bold text-slate-900">₹{sale.netReceivable.toLocaleString()}</span>
              </div>
              <div className="flex justify-between font-mono">
                <span className="text-slate-500">Already Received:</span>
                <span className="font-semibold text-emerald-700">₹{sale.receivedAmount.toLocaleString()}</span>
              </div>
              <div className="flex justify-between font-mono text-sm pt-1 border-t border-slate-200 font-bold text-amber-800">
                <span>Pending Due:</span>
                <span>₹{sale.pendingAmount.toLocaleString()}</span>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Payment Type *</label>
              <div className="grid grid-cols-4 gap-2">
                {(['CASH', 'NEFT', 'UPI', 'CHEQUE'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    className={`py-2 text-xs font-bold rounded-lg border cursor-pointer transition-colors ${
                      mode === m
                        ? 'bg-emerald-700 text-white border-emerald-700 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-bold text-slate-700">Payment Amount (₹) *</label>
                <button
                  type="button"
                  onClick={() => setAmount(sale.pendingAmount)}
                  className="text-[11px] text-emerald-700 font-bold hover:underline cursor-pointer"
                >
                  Pay Full Amount (₹{sale.pendingAmount})
                </button>
              </div>
              <input
                type="number"
                step="1"
                min="1"
                max={sale.pendingAmount}
                required
                value={amount}
                onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-sm font-mono font-bold text-slate-900 focus:outline-none focus:border-emerald-600"
              />
            </div>

            <div className="bg-emerald-50/70 p-3 rounded-xl border border-emerald-200 font-mono text-xs space-y-1">
              <div className="flex justify-between text-slate-600">
                <span>Payment Type:</span>
                <span className="font-bold text-emerald-900">{mode}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Remaining Balance After Payment:</span>
                <span className={`font-bold ${remainingBalance > 0 ? 'text-amber-800' : 'text-emerald-800'}`}>
                  ₹{remainingBalance.toLocaleString()} {remainingBalance === 0 ? '(Fully Paid)' : '(Partial Due)'}
                </span>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Reference / Transaction ID (Optional)</label>
              <input
                type="text"
                placeholder="e.g. UTR-99482103 or Cash Receipt #12"
                value={ref}
                onChange={(e) => setRef(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-mono text-xs text-slate-900"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <CheckCircle className="w-3.5 h-3.5" />
                <span>Confirm & Update Ledger</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Top Header & Selector */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={onBackToSales}
            className="p-2 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600 transition-colors cursor-pointer"
            title="Back to Sales Sheet"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-emerald-700 inline" />
              Customer Ledger Statement
            </h2>
            <p className="text-xs text-slate-500">
              Wholesale buyer dispatch billing, lorry freight, payment logs, and running receivables balance.
            </p>
          </div>
        </div>

        {/* Customer Selector & Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={currentCustomer?.id}
            onChange={(e) => onSelectCustomer(e.target.value)}
            className="bg-white border border-slate-300 text-slate-800 text-xs font-semibold rounded-lg px-3 py-1.5 focus:ring-2 focus:ring-emerald-500"
          >
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} - {c.city}
              </option>
            ))}
          </select>

          <button
            onClick={handlePrint}
            className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-slate-500" />
            <span>Print Statement</span>
          </button>

          <button
            onClick={() => onOpenNewSaleForCustomer(currentCustomer.id)}
            className="px-3 py-1.5 bg-[#009b63] text-white rounded-lg text-xs font-semibold hover:bg-[#008756] flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>+ Record Sale</span>
          </button>
        </div>
      </div>

      {/* Customer Profile Card */}
      {currentCustomer && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Buyer Details */}
            <div className="md:col-span-1 border-r border-slate-100 pr-4">
              <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider bg-emerald-50 px-2 py-0.5 rounded">
                Verified Wholesale Merchant
              </span>
              <h3 className="text-base font-bold text-slate-900 mt-1">
                {currentCustomer.name}
              </h3>
              {currentCustomer.tamilName && (
                <p className="text-xs text-slate-500 font-['Noto_Sans_Tamil',sans-serif]">
                  {currentCustomer.tamilName}
                </p>
              )}
              <div className="mt-2 text-xs text-slate-500 space-y-1">
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  <span>{currentCustomer.marketLocation}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{currentCustomer.phone}</span>
                </div>
                {currentCustomer.gstin && (
                  <div className="text-[11px] font-mono text-slate-600">
                    GSTIN: {currentCustomer.gstin}
                  </div>
                )}
              </div>
            </div>

            {/* Stat 1: Dispatched Nuts */}
            <div className="bg-slate-50/70 rounded-lg p-3.5 border border-slate-100 flex flex-col justify-between">
              <span className="text-xs text-slate-500 font-medium">Total Nuts Dispatched</span>
              <div className="text-xl font-bold text-slate-900 font-mono">
                {totalNuts.toLocaleString()} nuts
              </div>
              <span className="text-[11px] text-slate-500">
                {customerSales.length} Lorry Shipments
              </span>
            </div>

            {/* Stat 2: Total Received */}
            <div className="bg-emerald-50/50 rounded-lg p-3.5 border border-emerald-100/70 flex flex-col justify-between">
              <span className="text-xs text-emerald-800 font-medium">Total Payments Collected</span>
              <div className="text-xl font-bold text-emerald-700 font-mono">
                {formatINR(totalReceived)}
              </div>
              <div className="flex items-center gap-1 text-[11px] text-emerald-700">
                <CheckCircle className="w-3 h-3" />
                <span>Billed Value: {formatINR(totalBilled)}</span>
              </div>
            </div>

            {/* Stat 3: Outstanding Receivables */}
            <div className="bg-amber-50/60 rounded-lg p-3.5 border border-amber-100 flex flex-col justify-between">
              <span className="text-xs text-amber-800 font-medium">Pending Receivables</span>
              <div className="text-xl font-bold text-amber-700 font-mono">
                {formatINR(totalOutstanding)}
              </div>
              <div className="flex items-center gap-1 text-[11px] text-amber-800">
                <Clock className="w-3 h-3" />
                <span>Credit Limit: {formatINR(currentCustomer.creditLimit)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Ledger Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
            Statement of Wholesale Dispatches & Collections
          </h3>
          <span className="text-xs font-medium text-slate-600">
            Total Invoiced: <strong>{formatINR(totalBilled)}</strong> | Pending Due: <strong className="text-amber-800">{formatINR(totalOutstanding)}</strong>
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100/70 text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-3">Invoice / Challan #</th>
                <th className="py-2.5 px-3">Vehicle / Transport #</th>
                <th className="py-2.5 px-3 text-center">Nuts Count</th>
                <th className="py-2.5 px-3 text-right">Selling Rate</th>
                <th className="py-2.5 px-3 text-right font-bold">Debit / Billed (₹)</th>
                <th className="py-2.5 px-3 text-right font-bold text-emerald-700">Credit / Received (₹)</th>
                <th className="py-2.5 px-3 text-right font-mono font-bold text-amber-800">Due Balance (₹)</th>
                <th className="py-2.5 px-3 text-center">Status</th>
                <th className="py-2.5 px-3 text-center">Payment Info</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ledgerRows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-6 text-center text-slate-400">
                    No dispatches recorded yet for this customer.
                  </td>
                </tr>
              ) : (
                ledgerRows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-mono text-slate-600 whitespace-nowrap">
                      {row.date}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-medium text-emerald-800 whitespace-nowrap">
                      {row.invoiceNo}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-800">
                      <div>{row.vehicleNo}</div>
                      {row.driverName && (
                        <div className="text-[10px] text-slate-400">{row.driverName}</div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono font-semibold">
                      {row.totalNuts.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono">₹{row.ratePerNut}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                      {formatINR(row.netReceivable)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-semibold text-emerald-700">
                      {formatINR(row.receivedAmount)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-amber-800">
                      {row.pendingAmount > 0 ? formatINR(row.pendingAmount) : '₹0'}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          row.status === 'PAID'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono text-[11px] text-slate-500">
                      <div className="flex flex-col items-center gap-1">
                        <span>{row.paymentMode || 'NEFT'}</span>
                        {row.pendingAmount > 0 && (
                          <button
                            onClick={() => setSelectedSaleForPayment(row)}
                            className="px-2 py-0.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded text-[10px] font-semibold cursor-pointer shadow-2xs"
                          >
                            + Record Payment
                          </button>
                        )}
                        {row.paymentRef && (
                          <div className="text-[10px] text-slate-400">{row.paymentRef}</div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot>
              <tr className="bg-slate-100 font-bold border-t-2 border-slate-300 text-slate-900 text-xs">
                <td colSpan={3} className="py-3 px-3 uppercase">Total</td>
                <td className="py-3 px-3 text-center font-mono">{totalNuts.toLocaleString()} nuts</td>
                <td></td>
                <td className="py-3 px-3 text-right font-mono text-slate-900">{formatINR(totalBilled)}</td>
                <td className="py-3 px-3 text-right font-mono text-emerald-800">{formatINR(totalReceived)}</td>
                <td className="py-3 px-3 text-right font-mono text-amber-800">{formatINR(totalOutstanding)}</td>
                <td colSpan={2}></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Record Payment Modal */}
      {selectedSaleForPayment && (
        <RecordPaymentModal
          sale={selectedSaleForPayment}
          onClose={() => setSelectedSaleForPayment(null)}
          onConfirm={(saleId, amount, mode, ref) => {
            onRecordCustomerPayment(saleId, amount, mode, ref);
            setSelectedSaleForPayment(null);
          }}
        />
      )}
    </div>
  );
};
