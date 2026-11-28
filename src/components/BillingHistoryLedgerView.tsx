import React, { useState } from 'react';
import {
  Truck,
  Search,
  Calendar,
  Printer,
  CreditCard,
  Download,
  CheckCircle2,
  Clock,
  AlertCircle,
  Tag,
  MapPin,
  Building2,
  X,
  ChevronDown,
  ChevronUp,
  FileText,
  CheckCircle,
  Plus,
} from 'lucide-react';
import { SaleEntry, Customer, Vendor } from '../types';

interface BillingHistoryLedgerViewProps {
  sales: SaleEntry[];
  customers: Customer[];
  vendors: Vendor[];
  onRecordCustomerPayment: (saleId: string, amount: number, mode?: 'CASH' | 'NEFT' | 'UPI' | 'CHEQUE', ref?: string) => void;
  onPrintChallan: (sale: SaleEntry) => void;
  onSwitchToPurchases?: () => void;
  onOpenNewPurchaseModal?: () => void;
}

export const BillingHistoryLedgerView: React.FC<BillingHistoryLedgerViewProps> = ({
  sales,
  customers,
  vendors,
  onRecordCustomerPayment,
  onPrintChallan,
  onSwitchToPurchases,
  onOpenNewPurchaseModal,
}) => {
  const [search, setSearch] = useState('');
  
  // Determine default latest date from sales or today
  const latestDate = sales.length > 0
    ? sales.reduce((latest, s) => (s.date > latest ? s.date : latest), sales[0].date)
    : new Date().toISOString().slice(0, 10);

  const [filterDate, setFilterDate] = useState<string>(latestDate);

  // Accordion open/collapse state for the 3 groups
  const [openSection1, setOpenSection1] = useState(true);
  const [openSection2, setOpenSection2] = useState(true);
  const [openSection3, setOpenSection3] = useState(false);

  // Payment Modal State
  const [selectedSaleForPayment, setSelectedSaleForPayment] = useState<SaleEntry | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentMode, setPaymentMode] = useState<'CASH' | 'NEFT' | 'UPI' | 'CHEQUE'>('NEFT');
  const [paymentRef, setPaymentRef] = useState('');

  // Filter sales by search query
  const searchedSales = sales.filter((s) => {
    return (
      s.invoiceNo.toLowerCase().includes(search.toLowerCase()) ||
      s.buyerName.toLowerCase().includes(search.toLowerCase()) ||
      s.buyerCity.toLowerCase().includes(search.toLowerCase()) ||
      s.vehicleNo.toLowerCase().includes(search.toLowerCase())
    );
  });

  // Group 1: Bills that happened on the current/selected billing date
  const currentBillingDateSales = searchedSales.filter((s) => !filterDate || s.date === filterDate);

  // Group 2 & 3: Dispatches where customers did NOT buy on the current billing date
  const pastSales = searchedSales.filter((s) => !filterDate || s.date !== filterDate);

  // Group 2: Didn't buy on current billing date AND has pending payment
  const pastPendingSales = pastSales.filter((s) => s.pendingAmount > 0);

  // Group 3: Didn't buy on current billing date AND completed all payment (fully paid)
  const pastSettledSales = pastSales.filter((s) => s.pendingAmount <= 0);

  const formatINR = (val: number): string => {
    return `₹${val.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const handleOpenPaymentModal = (sale: SaleEntry) => {
    setSelectedSaleForPayment(sale);
    setPaymentAmount(sale.pendingAmount > 0 ? sale.pendingAmount : sale.netReceivable);
    setPaymentMode('NEFT');
    setPaymentRef(`PAY-${Math.floor(100000 + Math.random() * 900000)}`);
  };

  const handleConfirmPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSaleForPayment) return;
    if (paymentAmount <= 0) return;

    onRecordCustomerPayment(selectedSaleForPayment.id, paymentAmount, paymentMode, paymentRef);
    setSelectedSaleForPayment(null);
  };

  const handleExportCSV = () => {
    const headers = [
      'Category',
      'Date',
      'Invoice No',
      'Buyer Name',
      'Destination',
      'Vendor Source',
      'Total Nuts',
      'Selling Rate',
      'Gross Amount',
      'Commission',
      'Net Receivable',
      'Received',
      'Pending',
      'Status',
    ];
    
    const formatRows = (list: SaleEntry[], cat: string) =>
      list.map((s) => [
        `"${cat}"`,
        s.date,
        s.invoiceNo,
        `"${s.buyerName}"`,
        `"${s.buyerCity}"`,
        `"${s.vehicleNo}"`,
        s.totalNuts,
        s.ratePerNut,
        s.grossAmount,
        s.mandiCommission,
        s.netReceivable,
        s.receivedAmount,
        s.pendingAmount,
        s.status,
      ]);

    const rows = [
      ...formatRows(currentBillingDateSales, 'Current Billing Date'),
      ...formatRows(pastPendingSales, 'Past Inactive - Pending Payment'),
      ...formatRows(pastSettledSales, 'Past Inactive - Completed Payment'),
    ];

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Siva_Mandi_Billing_History_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Render Table for a given list of sales
  const renderSalesTable = (list: SaleEntry[], emptyMessage: string) => {
    if (list.length === 0) {
      return (
        <div className="py-8 text-center text-slate-400 text-xs">
          <Truck className="w-6 h-6 mx-auto text-slate-300 mb-1.5 stroke-[1.5]" />
          <span>{emptyMessage}</span>
        </div>
      );
    }

    return (
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[920px]">
          <thead>
            <tr className="border-b border-slate-200 bg-[#f8fafc] text-[11px] font-bold text-slate-600 uppercase tracking-wider">
              <th className="py-2.5 px-3.5">Date & Invoice</th>
              <th className="py-2.5 px-3.5">Buyer & Destination</th>
              <th className="py-2.5 px-3.5">Vendor Source</th>
              <th className="py-2.5 px-3.5 text-right">Total Nuts</th>
              <th className="py-2.5 px-3.5 text-right">Rate</th>
              <th className="py-2.5 px-3.5 text-right">Net Receivable</th>
              <th className="py-2.5 px-3.5 text-right">Received</th>
              <th className="py-2.5 px-3.5 text-right">Pending Due</th>
              <th className="py-2.5 px-3.5 text-center">Status</th>
              <th className="py-2.5 px-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs font-medium text-slate-700">
            {list.map((sale) => {
              const isPaid = sale.status === 'PAID';
              const isPartial = sale.status === 'PARTIAL';
              return (
                <tr key={sale.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-3.5">
                    <div className="font-mono font-bold text-slate-900">{sale.invoiceNo}</div>
                    <div className="text-[11px] text-slate-400 font-mono mt-0.5">{sale.date}</div>
                  </td>
                  <td className="py-3 px-3.5">
                    <div className="font-bold text-slate-900">{sale.buyerName}</div>
                    <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                      <span>{sale.buyerCity}</span>
                    </div>
                  </td>
                  <td className="py-3 px-3.5">
                    <div className="text-slate-800 font-medium truncate max-w-[160px]">{sale.vehicleNo}</div>
                    <div className="text-[10px] text-slate-400 font-mono">Commission Sale</div>
                  </td>
                  <td className="py-3 px-3.5 text-right font-mono font-bold text-emerald-900">
                    {sale.totalNuts.toLocaleString()} <span className="text-[10px] font-normal text-slate-500">nos</span>
                  </td>
                  <td className="py-3 px-3.5 text-right font-mono text-slate-800">
                    ₹{sale.ratePerNut.toFixed(2)}
                  </td>
                  <td className="py-3 px-3.5 text-right font-mono font-bold text-slate-900">
                    {formatINR(sale.netReceivable)}
                  </td>
                  <td className="py-3 px-3.5 text-right font-mono text-emerald-700 font-semibold">
                    {formatINR(sale.receivedAmount)}
                  </td>
                  <td className={`py-3 px-3.5 text-right font-mono font-bold ${sale.pendingAmount > 0 ? 'text-rose-600' : 'text-slate-400'}`}>
                    {formatINR(sale.pendingAmount)}
                  </td>
                  <td className="py-3 px-3.5 text-center">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        isPaid
                          ? 'bg-emerald-100 text-emerald-800'
                          : isPartial
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {isPaid ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                      <span>{sale.status}</span>
                    </span>
                  </td>
                  <td className="py-3 px-3.5 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => onPrintChallan(sale)}
                        className="p-1.5 text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                        title="Print Delivery Challan & Gate Pass"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                      {sale.pendingAmount > 0 && (
                        <button
                          onClick={() => handleOpenPaymentModal(sale)}
                          className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-[11px] font-semibold flex items-center gap-1 shadow-2xs cursor-pointer transition-colors"
                          title="Record Customer Payment (Full or Partial)"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          <span>Payment</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Nilai 1 Purchase Entry & Billing Connection Banner */}
      <div className="bg-emerald-900 text-white p-3.5 rounded-2xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-emerald-800 text-emerald-200 flex items-center justify-center font-bold text-xs shrink-0 border border-emerald-700">
            நிலை 1
          </div>
          <div>
            <div className="font-bold text-emerald-100 flex items-center gap-1.5">
              <span>Billing History & Purchases Sheet (Nilai 1) Connected</span>
            </div>
            <p className="text-[11px] text-emerald-300 font-medium mt-0.5">
              Admin can generate or manage pending purchase entries for vendor arrivals directly from here.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {onSwitchToPurchases && (
            <button
              onClick={onSwitchToPurchases}
              className="px-3 py-1.5 bg-emerald-800 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer border border-emerald-700"
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Purchases Sheet (Nilai 1)</span>
            </button>
          )}
          {onOpenNewPurchaseModal && (
            <button
              onClick={onOpenNewPurchaseModal}
              className="px-3.5 py-1.5 bg-white text-emerald-900 hover:bg-emerald-50 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>+ Generate Purchase Entry</span>
            </button>
          )}
        </div>
      </div>

      {/* Search & Date Filter Toolbar */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col lg:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2 w-full lg:w-auto flex-wrap">
          <div className="relative flex-1 sm:min-w-[260px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by invoice, buyer name, city..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs">
            <Calendar className="w-3.5 h-3.5 text-emerald-700" />
            <span className="text-slate-500 font-medium">Current Date:</span>
            <input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="bg-transparent font-mono font-bold text-slate-800 focus:outline-none cursor-pointer"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 self-end lg:self-center">
          <button
            onClick={handleExportCSV}
            className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* ACCORDION GROUP 1: Current Billing Date Dispatches */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
        <div
          onClick={() => setOpenSection1(!openSection1)}
          className="bg-emerald-900 text-white px-4 py-3 flex items-center justify-between cursor-pointer select-none transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center font-bold text-xs">
              1
            </div>
            <div>
              <h3 className="text-sm font-bold tracking-tight font-['Noto_Sans_Tamil',sans-serif]">
                தற்போதைய பில்லிங் தேதி விநியோகங்கள் (Current Billing Date Dispatches) ({currentBillingDateSales.length})
              </h3>
              <p className="text-[11px] text-emerald-200 font-['Noto_Sans_Tamil',sans-serif]">
                தேர்ந்தெடுக்கப்பட்ட தேதிக்கான பில்கள் மற்றும் விநியோகங்கள்: {filterDate || 'selected date'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="bg-white/20 text-white text-xs font-mono font-bold px-2.5 py-0.5 rounded-full">
              {formatINR(currentBillingDateSales.reduce((sum, s) => sum + s.netReceivable, 0))}
            </span>
            {openSection1 ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>
        </div>

        {openSection1 && renderSalesTable(currentBillingDateSales, `No dispatches recorded for ${filterDate || 'selected date'}.`)}
      </div>

      {/* ACCORDION GROUP 2: Inactive / Didn't buy on current date + Pending Payment */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
        <div
          onClick={() => setOpenSection2(!openSection2)}
          className="bg-amber-900 text-white px-4 py-3 flex items-center justify-between cursor-pointer select-none transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center font-bold text-xs">
              2
            </div>
            <div>
              <h3 className="text-sm font-bold tracking-tight font-['Noto_Sans_Tamil',sans-serif]">
                முந்தைய நிலுவைத் தொகைகள் - புதிய கொள்முதல் இல்லை (Pending Past Dues) ({pastPendingSales.length})
              </h3>
              <p className="text-[11px] text-amber-200 font-['Noto_Sans_Tamil',sans-serif]">
                தற்போதைய தேதியில் வாங்காத மற்றும் நிலுவை உள்ள வாடிக்கையாளர்கள்
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="bg-white/20 text-white text-xs font-mono font-bold px-2.5 py-0.5 rounded-full">
              Pending: {formatINR(pastPendingSales.reduce((sum, s) => sum + s.pendingAmount, 0))}
            </span>
            {openSection2 ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>
        </div>

        {openSection2 && renderSalesTable(pastPendingSales, 'No past pending dues from inactive customers.')}
      </div>

      {/* ACCORDION GROUP 3: Inactive / Didn't buy on current date + Completed All Payment */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
        <div
          onClick={() => setOpenSection3(!openSection3)}
          className="bg-slate-800 text-white px-4 py-3 flex items-center justify-between cursor-pointer select-none transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center font-bold text-xs">
              3
            </div>
            <div>
              <h3 className="text-sm font-bold tracking-tight font-['Noto_Sans_Tamil',sans-serif]">
                முடிக்கப்பட்ட முந்தைய கணக்குகள் - முழுமையாக செலுத்தப்பட்டது (Settled Past History) ({pastSettledSales.length})
              </h3>
              <p className="text-[11px] text-slate-300 font-['Noto_Sans_Tamil',sans-serif]">
                தற்போதைய தேதியில் வாங்காத மற்றும் முழுமையாக பணம் செலுத்தியவர்கள்
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="bg-white/20 text-slate-200 text-xs font-mono font-bold px-2.5 py-0.5 rounded-full">
              {formatINR(pastSettledSales.reduce((sum, s) => sum + s.netReceivable, 0))}
            </span>
            {openSection3 ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>
        </div>

        {openSection3 && renderSalesTable(pastSettledSales, 'No settled past history from inactive customers.')}
      </div>

      {/* Record Payment Modal */}
      {selectedSaleForPayment && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-emerald-700" />
                <h3 className="text-base font-bold text-slate-900">
                  Record Customer Payment
                </h3>
              </div>
              <button
                onClick={() => setSelectedSaleForPayment(null)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmPayment} className="space-y-4 mt-4">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Invoice No:</span>
                  <span className="font-mono font-bold text-slate-900">{selectedSaleForPayment.invoiceNo}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Buyer Name:</span>
                  <span className="font-bold text-slate-900">{selectedSaleForPayment.buyerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Net Receivable:</span>
                  <span className="font-mono font-bold text-emerald-900">{formatINR(selectedSaleForPayment.netReceivable)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Already Received:</span>
                  <span className="font-mono text-emerald-700">{formatINR(selectedSaleForPayment.receivedAmount)}</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-slate-200">
                  <span className="text-slate-500 font-semibold">Pending Balance Due:</span>
                  <span className="font-mono font-bold text-rose-600">{formatINR(selectedSaleForPayment.pendingAmount)}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Payment Amount (₹) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  min="1"
                  max={selectedSaleForPayment.pendingAmount}
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
                <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1">
                  <span>Enter full or partial payment amount</span>
                  <button
                    type="button"
                    onClick={() => setPaymentAmount(selectedSaleForPayment.pendingAmount)}
                    className="text-emerald-700 font-bold hover:underline cursor-pointer"
                  >
                    Pay Full Due
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Payment Mode
                  </label>
                  <select
                    value={paymentMode}
                    onChange={(e: any) => setPaymentMode(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none cursor-pointer"
                  >
                    <option value="NEFT">NEFT / RTGS</option>
                    <option value="UPI">UPI / GPay / PhonePe</option>
                    <option value="CASH">Cash</option>
                    <option value="CHEQUE">Cheque</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Reference / UTR No.
                  </label>
                  <input
                    type="text"
                    value={paymentRef}
                    onChange={(e) => setPaymentRef(e.target.value)}
                    placeholder="UTR / Txn ID"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-800 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedSaleForPayment(null)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-semibold shadow-xs cursor-pointer"
                >
                  Confirm Payment & Update Ledger
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
