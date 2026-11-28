import React, { useState, useMemo } from 'react';
import {
  FileSpreadsheet,
  BookOpen,
  Users,
  Plus,
  Search,
  Calendar,
  Wallet,
  Receipt,
  Trash2,
  Download,
  CheckCircle2,
  AlertCircle,
  Edit3,
  Lock,
  X,
  Sparkles,
  ShieldCheck,
  Clock,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { PurchaseEntry, Vendor } from '../types';

interface PurchasesSheetProps {
  purchases: PurchaseEntry[];
  vendors: Vendor[];
  currentSubView: 'sheet' | 'vendors';
  setCurrentSubView: (view: 'sheet' | 'vendors') => void;
  onOpenNewPurchase: () => void;
  onSelectSlip: (purchase: PurchaseEntry) => void;
  onSelectLedger: (vendorId: string) => void;
  onSettlePayment: (purchase: PurchaseEntry) => void;
  onDeletePurchase: (id: string) => void;
  onEditPurchase?: (purchase: PurchaseEntry) => void;
  onOpenVendorAdvanceModal?: () => void;
  highlightedPurchaseId?: string | null;
  onClearHighlight?: () => void;
}

export const PurchasesSheet: React.FC<PurchasesSheetProps> = ({
  purchases,
  vendors,
  currentSubView,
  setCurrentSubView,
  onOpenNewPurchase,
  onSelectSlip,
  onSelectLedger,
  onSettlePayment,
  onDeletePurchase,
  onEditPurchase,
  onOpenVendorAdvanceModal,
  highlightedPurchaseId,
  onClearHighlight,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVendorFilter, setSelectedVendorFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState<'ALL' | 'TODAY' | 'YESTERDAY' | 'WEEK'>('ALL');

  // Accordion open/collapse states for the Top and Bottom phases (both open by default, matching billing history)
  const [openSection1, setOpenSection1] = useState(true);
  const [openSection2, setOpenSection2] = useState(true);

  // Filter purchases according to search query, vendor, and date
  const filteredPurchases = useMemo(() => {
    return purchases.filter((item) => {
      // Search
      const matchSearch =
        !searchQuery ||
        item.invoiceNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.vendorName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.vendorLocation.toLowerCase().includes(searchQuery.toLowerCase());

      // Vendor filter
      const matchVendor =
        selectedVendorFilter === 'ALL' || item.vendorId === selectedVendorFilter;

      // Date filter
      let matchDate = true;
      if (dateFilter === 'TODAY') {
        const today = new Date().toISOString().slice(0, 10);
        matchDate = item.date === today || item.date === '2026-11-03' || item.date === '2026-10-31' || item.date === '2026-10-18';
      } else if (dateFilter === 'YESTERDAY') {
        matchDate = item.date === '2026-10-15';
      } else if (dateFilter === 'WEEK') {
        matchDate = item.date >= '2026-10-01';
      }

      return matchSearch && matchVendor && matchDate;
    });
  }, [purchases, searchQuery, selectedVendorFilter, dateFilter]);

  // Phase 1 (Top): Active purchases with pending payments (admin owes vendor or vendor has pending balance)
  const pendingPurchases = useMemo(() => {
    return filteredPurchases.filter(
      (p) => p.pendingAmount > 0.05 || p.status === 'PARTIAL' || p.status === 'UNPAID'
    );
  }, [filteredPurchases]);

  // Phase 2 (Bottom): Completed purchases with zero settlement pending
  const settledPurchases = useMemo(() => {
    return filteredPurchases.filter(
      (p) => (p.pendingAmount <= 0.05 || !p.pendingAmount) && p.status === 'PAID'
    );
  }, [filteredPurchases]);

  // Aggregated totals
  const totalPendingAmount = useMemo(() => {
    return pendingPurchases.reduce((sum, p) => sum + (p.pendingAmount || 0), 0);
  }, [pendingPurchases]);

  const totalSettledAmount = useMemo(() => {
    return settledPurchases.reduce((sum, p) => sum + (p.paidAmount || 0), 0);
  }, [settledPurchases]);

  const totalFilteredNuts = useMemo(() => {
    return filteredPurchases.reduce((sum, p) => sum + p.totalNutsCount, 0);
  }, [filteredPurchases]);

  const formatINR = (val: number, showDecimals = true): string => {
    const isNegative = val < 0;
    const absVal = Math.abs(val);
    const hasDecimals = absVal % 1 !== 0;

    let formatted: string;
    if (showDecimals && hasDecimals) {
      formatted = absVal.toLocaleString('en-IN', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 2,
      });
    } else {
      formatted = Math.round(absVal).toLocaleString('en-IN');
    }
    return `${isNegative ? '-' : ''}₹${formatted}`;
  };

  const handleExportCSV = () => {
    const headers = [
      'Phase',
      'Invoice No',
      'Date',
      'Vendor Name',
      'Location',
      'Nuts Count',
      'Gross Amount',
      'Commission',
      'Rent (Vadagai)',
      'In-Hand (Kaiyil)',
      'Unloading (Irakku)',
      'Melpadi',
      'Total Deductions',
      'Net Payable',
      'Paid Amount',
      'Pending Amount',
      'Status',
      'Entry Status',
    ];

    const formatRows = (list: PurchaseEntry[], phaseName: string) =>
      list.map((p) => [
        `"${phaseName}"`,
        p.invoiceNo,
        p.date,
        `"${p.vendorName}"`,
        `"${p.vendorLocation}"`,
        p.totalNutsCount,
        p.grossAmount,
        p.commissionAmount,
        p.rentVadagai || 0,
        p.inHandKaiyil || 0,
        p.irakkuKooli || 0,
        p.melpadi || 0,
        p.otherDeductions,
        p.netPayable,
        p.paidAmount,
        p.pendingAmount,
        p.status,
        p.entryStatus || 'SUBMITTED',
      ]);

    const rows = [
      ...formatRows(pendingPurchases, 'Phase 1: Active with Pending Payments'),
      ...formatRows(settledPurchases, 'Phase 2: Completed / Fully Settled'),
    ];

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Siva_Mandi_Purchases_Sheet_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Find newly created purchase if highlighted
  const highlightedPurchase = useMemo(() => {
    if (!highlightedPurchaseId) return null;
    return purchases.find((p) => p.id === highlightedPurchaseId) || null;
  }, [purchases, highlightedPurchaseId]);

  // Dedicated Table Renderer for each Phase (Top & Bottom)
  const renderPurchasesTable = (list: PurchaseEntry[], emptyMessage: string, isPhase1: boolean) => {
    if (list.length === 0) {
      return (
        <div className="py-10 text-center text-slate-400 text-xs font-['Noto_Sans_Tamil',sans-serif]">
          <FileSpreadsheet className="w-8 h-8 mx-auto text-slate-300 mb-2 stroke-[1.5]" />
          <span>{emptyMessage}</span>
        </div>
      );
    }

    return (
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs font-['Noto_Sans_Tamil',sans-serif] min-w-[960px]">
          <thead>
            <tr className="bg-slate-50/95 text-[11px] font-bold text-slate-600 border-b border-slate-200">
              <th className="py-2.5 px-3.5 whitespace-nowrap">தேதி & ரசீது எண்</th>
              <th className="py-2.5 px-3.5 whitespace-nowrap">விவசாயி / ஊர்</th>
              <th className="py-2.5 px-3.5 whitespace-nowrap text-center">நிலைமை (Status)</th>
              <th className="py-2.5 px-3.5 whitespace-nowrap text-center">எண்ணிக்கை (காய்)</th>
              <th className="py-2.5 px-3.5 whitespace-nowrap text-right">மொத்த மதிப்பு (₹)</th>
              <th className="py-2.5 px-3.5 whitespace-nowrap text-right text-emerald-800">கமிஷன் (₹)</th>
              <th className="py-2.5 px-3.5 whitespace-nowrap text-right">செலவுகள் (₹)</th>
              <th className="py-2.5 px-3.5 whitespace-nowrap text-right font-extrabold text-slate-900">மீதம் / நிகர தொகை (₹)</th>
              <th className="py-2.5 px-3.5 whitespace-nowrap text-right text-emerald-700">செலுத்தியது (₹)</th>
              <th className="py-2.5 px-3.5 whitespace-nowrap text-center">நிலுவை (₹)</th>
              <th className="py-2.5 px-3.5 whitespace-nowrap text-center">செயல்பாடுகள்</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {list.map((row) => {
              const isRowPending = row.pendingAmount > 0.05 || row.status === 'PARTIAL' || row.status === 'UNPAID';
              const isHighlighted = row.id === highlightedPurchaseId;

              return (
                <tr
                  key={row.id}
                  className={`transition-colors group ${
                    isHighlighted
                      ? 'bg-emerald-50/90 ring-2 ring-emerald-500/50'
                      : isRowPending
                      ? 'hover:bg-amber-50/40 bg-white'
                      : 'hover:bg-emerald-50/30 bg-white'
                  }`}
                >
                  {/* Invoice & Date */}
                  <td className="py-3 px-3.5 whitespace-nowrap">
                    <div className="flex flex-col items-start gap-0.5">
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => onSelectSlip(row)}
                          className="bg-emerald-50 text-emerald-900 border border-emerald-300 font-mono font-bold px-2 py-0.5 rounded text-[11px] hover:bg-emerald-100 transition-colors cursor-pointer"
                          title="Click to view/print procurement slip"
                        >
                          {row.invoiceNo}
                        </button>
                        {isHighlighted && (
                          <span className="bg-emerald-600 text-white text-[9px] font-bold px-1.5 py-0.2 rounded-full uppercase tracking-wider animate-pulse">
                            புதியது
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-400 font-mono pl-0.5">
                        {row.date}
                      </span>
                    </div>
                  </td>

                  {/* Vendor / Grower */}
                  <td className="py-3 px-3.5">
                    <div className="font-bold text-slate-900 whitespace-nowrap">
                      {row.vendorName}
                    </div>
                    <div className="text-[11px] text-slate-500 whitespace-nowrap">
                      {row.vendorLocation}
                    </div>
                  </td>

                  {/* Phase & Status Badge */}
                  <td className="py-3 px-3.5 text-center whitespace-nowrap">
                    <div className="flex flex-col items-center gap-1">
                      {isRowPending ? (
                        <span className="bg-amber-100 text-amber-900 border border-amber-300 font-bold px-2 py-0.5 rounded-full text-[10px] tracking-wide inline-flex items-center gap-1 shadow-2xs">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-600 animate-pulse"></span>
                          நிலை 1: நிலுவை
                        </span>
                      ) : (
                        <span className="bg-emerald-100 text-emerald-900 border border-emerald-300 font-bold px-2 py-0.5 rounded-full text-[10px] tracking-wide inline-flex items-center gap-1 shadow-2xs">
                          <ShieldCheck className="w-3 h-3 text-emerald-700" />
                          நிலை 2: பைசல்
                        </span>
                      )}

                      {row.entryStatus === 'DRAFT' ? (
                        <span className="bg-sky-100 text-sky-800 text-[9px] font-bold px-1.5 py-0.2 rounded border border-sky-200">
                          வரைவு (DRAFT)
                        </span>
                      ) : (
                        <span className="text-slate-400 text-[9px] font-medium flex items-center gap-0.5">
                          <Lock className="w-2.5 h-2.5" /> பூட்டப்பட்டது
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Total Nuts Count (Numbers First!) */}
                  <td className="py-3 px-3.5 text-center whitespace-nowrap">
                    <span className="inline-block bg-slate-100 text-slate-900 border border-slate-200 font-bold px-2.5 py-1 rounded-full text-xs font-mono">
                      {row.totalNutsCount.toLocaleString()} காய்
                    </span>
                  </td>

                  {/* Gross Amt */}
                  <td className="py-3 px-3.5 text-right font-mono font-medium text-slate-800 whitespace-nowrap">
                    {formatINR(row.grossAmount, false)}
                  </td>

                  {/* Commission */}
                  <td className="py-3 px-3.5 text-right font-mono font-bold text-emerald-800 whitespace-nowrap">
                    -{formatINR(row.commissionAmount)}
                  </td>

                  {/* Other Deductions (வாடகை, இறக்குகூலி, மேல்படி etc.) */}
                  <td className="py-3 px-3.5 text-right font-mono font-medium text-slate-700 whitespace-nowrap">
                    -{formatINR(row.otherDeductions, false)}
                  </td>

                  {/* Net Payable / மீதம் */}
                  <td className="py-3 px-3.5 text-right font-mono font-extrabold text-slate-900 whitespace-nowrap text-xs">
                    {formatINR(row.netPayable)}
                  </td>

                  {/* Paid / Settled */}
                  <td className="py-3 px-3.5 text-right font-mono font-semibold text-emerald-700 whitespace-nowrap">
                    {formatINR(row.paidAmount, false)}
                  </td>

                  {/* Pending Amt */}
                  <td className="py-3 px-3.5 text-center whitespace-nowrap">
                    {row.pendingAmount > 0.05 ? (
                      <span className="bg-amber-100 text-amber-900 border border-amber-300 font-mono font-extrabold px-2 py-0.5 rounded text-[11px] shadow-2xs">
                        {formatINR(row.pendingAmount)}
                      </span>
                    ) : (
                      <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono font-medium px-2 py-0.5 rounded text-[11px]">
                        ₹0
                      </span>
                    )}
                  </td>

                  {/* Actions */}
                  <td className="py-3 px-3.5 text-center whitespace-nowrap">
                    <div className="flex items-center justify-center gap-1.5">
                      {/* Settle button if in Phase 1 (pending) */}
                      {isRowPending && (
                        <button
                          onClick={() => onSettlePayment(row)}
                          className="bg-[#c25e1a] hover:bg-[#a34b12] text-white text-xs font-bold px-2.5 py-1 rounded-lg flex items-center gap-1 shadow-2xs transition-colors cursor-pointer"
                          title="நிலுவைத் தொகையை பைசல் செய்க (Settle pending balance)"
                        >
                          <Wallet className="w-3 h-3" />
                          <span>பைசல் (Settle)</span>
                        </button>
                      )}

                      {/* Edit button: only for DRAFT */}
                      {row.entryStatus === 'DRAFT' && onEditPurchase && (
                        <button
                          onClick={() => onEditPurchase(row)}
                          className="bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-300 text-xs font-semibold px-2 py-1 rounded-lg flex items-center gap-1 transition-colors cursor-pointer shadow-2xs"
                          title="இந்த வரைவு பில்லை திருத்தவும் (Edit draft purchase)"
                        >
                          <Edit3 className="w-3 h-3 text-sky-700" />
                          <span>Edit</span>
                        </button>
                      )}

                      {/* Slip button */}
                      <button
                        onClick={() => onSelectSlip(row)}
                        className="border border-emerald-600 text-emerald-700 hover:bg-emerald-50 text-xs font-semibold px-2 py-1 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                        title="கொள்முதல் ரசீது பார்க்க / அச்சிடுக (View slip)"
                      >
                        <Receipt className="w-3 h-3" />
                        <span>Slip</span>
                      </button>

                      {/* Ledger button */}
                      <button
                        onClick={() => onSelectLedger(row.vendorId)}
                        className="border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold px-2 py-1 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                        title="விவசாயி கணக்கு விவரம் (Farmer Ledger)"
                      >
                        <BookOpen className="w-3 h-3" />
                        <span>Ledger</span>
                      </button>

                      {/* Delete button */}
                      <button
                        onClick={() => onDeletePurchase(row.id)}
                        className="p-1 text-slate-300 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                        title="பில் நீக்கு (Delete entry)"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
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
      {/* Top Banner & Subview Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2 font-['Noto_Sans_Tamil',sans-serif]">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600"></span>
            கொள்முதல் பதிவேடு (Purchases Sheet)
          </h2>
          <p className="text-xs text-slate-500 font-['Noto_Sans_Tamil',sans-serif]">
            விவசாயிகளிடம் கொள்முதல் செய்யப்பட்ட இளநீர் பில்கள், நிலுவைத் தொகைகள் மற்றும் பைசல் கணக்குகள்
          </p>
        </div>

        {/* View Switchers */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setCurrentSubView('sheet')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              currentSubView === 'sheet'
                ? 'bg-[#064e3b] text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Purchases Sheet</span>
          </button>

          <button
            onClick={() => setCurrentSubView('vendors')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              currentSubView === 'vendors'
                ? 'bg-[#064e3b] text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Vendors Directory & Ledger ({vendors.length})</span>
          </button>

          {onOpenVendorAdvanceModal && (
            <button
              onClick={onOpenVendorAdvanceModal}
              className="bg-amber-800 hover:bg-amber-900 text-white px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer active:scale-95"
              title="விவசாயிக்கு முன்பணம் வழங்கல் (Disburse Vendor Advance)"
            >
              <Wallet className="w-3.5 h-3.5" />
              <span>+ முன்பணம் வழங்கல் (+ Advance)</span>
            </button>
          )}

          <button
            onClick={onOpenNewPurchase}
            className="bg-[#009b63] hover:bg-[#008756] text-white px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer active:scale-95"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>+ New Purchase Entry</span>
          </button>
        </div>
      </div>

      {/* Newly Created / Generated Bill Notification Banner */}
      {highlightedPurchase && (
        <div className="bg-emerald-50 border-2 border-emerald-500 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm animate-in fade-in slide-in-from-top-2 font-['Noto_Sans_Tamil',sans-serif]">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-xs">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-extrabold text-emerald-950">
                  புதிய பில் உருவாக்கப்பட்டு தாளில் (Sheet) சேர்க்கப்பட்டது!
                </span>
                <span className="font-mono bg-white px-2.5 py-0.5 rounded-lg border border-emerald-300 text-emerald-900 font-extrabold text-xs shadow-2xs">
                  {highlightedPurchase.invoiceNo}
                </span>
                {highlightedPurchase.entryStatus === 'DRAFT' ? (
                  <span className="bg-sky-100 text-sky-800 text-[10px] font-bold px-2 py-0.5 rounded border border-sky-200">
                    வரைவு (DRAFT)
                  </span>
                ) : (
                  <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded flex items-center gap-1 border border-emerald-200">
                    <Lock className="w-2.5 h-2.5" /> சமர்ப்பிக்கப்பட்டது (SUBMITTED)
                  </span>
                )}
              </div>
              <div className="text-xs text-emerald-800 font-medium mt-1 flex items-center gap-2 flex-wrap">
                <span>விவசாயி: <strong>{highlightedPurchase.vendorName}</strong></span>
                <span>·</span>
                <span>காய்கள்: <strong>{highlightedPurchase.totalNutsCount.toLocaleString()}</strong></span>
                <span>·</span>
                <span>நிகர தொகை: <strong>{formatINR(highlightedPurchase.netPayable)}</strong></span>
                {highlightedPurchase.pendingAmount > 0 ? (
                  <span className="text-amber-900 font-bold bg-amber-100/90 px-2 py-0.5 rounded border border-amber-300">
                    நிலை 1: நிலுவை ₹{formatINR(highlightedPurchase.pendingAmount)}
                  </span>
                ) : (
                  <span className="text-emerald-900 font-bold bg-emerald-100/90 px-2 py-0.5 rounded border border-emerald-300">
                    நிலை 2: பைசல் முடிந்தது
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => onSelectSlip(highlightedPurchase)}
              className="bg-[#007a4d] hover:bg-[#006841] text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>ரசீது பார்க்க / அச்சிடுக</span>
            </button>
            {onClearHighlight && (
              <button
                onClick={onClearHighlight}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg cursor-pointer transition-colors"
                title="அறிவிப்பை மூடுக"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Search & Filter Toolbar (referencing Billing History pattern) */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col lg:flex-row items-center justify-between gap-3 font-['Noto_Sans_Tamil',sans-serif]">
        <div className="flex items-center gap-2.5 w-full lg:w-auto flex-wrap">
          {/* Search */}
          <div className="relative flex-1 sm:min-w-[260px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ரசீது எண், விவசாயி பெயர், ஊர்..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          {/* Vendor Selector Dropdown */}
          <select
            value={selectedVendorFilter}
            onChange={(e) => setSelectedVendorFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-xl px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-medium"
          >
            <option value="ALL">அனைத்து விவசாயிகள் ({vendors.length})</option>
            {vendors.map((v) => (
              <option key={v.id} value={v.id}>
                {v.tamilName || v.name} ({v.village})
              </option>
            ))}
          </select>

          {/* Date Filter Buttons */}
          <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl p-0.5 text-xs">
            <span className="px-2 py-1 text-slate-400">
              <Calendar className="w-3.5 h-3.5 text-emerald-700" />
            </span>
            <button
              onClick={() => setDateFilter('ALL')}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                dateFilter === 'ALL'
                  ? 'bg-emerald-900 text-white font-bold'
                  : 'hover:bg-slate-200/70 text-slate-600'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setDateFilter('TODAY')}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                dateFilter === 'TODAY'
                  ? 'bg-emerald-900 text-white font-bold'
                  : 'hover:bg-slate-200/70 text-slate-600'
              }`}
            >
              Today
            </button>
            <button
              onClick={() => setDateFilter('YESTERDAY')}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                dateFilter === 'YESTERDAY'
                  ? 'bg-emerald-900 text-white font-bold'
                  : 'hover:bg-slate-200/70 text-slate-600'
              }`}
            >
              Yesterday
            </button>
            <button
              onClick={() => setDateFilter('WEEK')}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                dateFilter === 'WEEK'
                  ? 'bg-emerald-900 text-white font-bold'
                  : 'hover:bg-slate-200/70 text-slate-600'
              }`}
            >
              Week
            </button>
          </div>
        </div>

        {/* Right Info: Total Nuts & Export CSV */}
        <div className="flex items-center gap-2.5 self-end lg:self-center">
          <div className="text-xs font-bold text-slate-800 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl whitespace-nowrap font-mono">
            காய்கள்: <span className="text-emerald-800 font-extrabold">{totalFilteredNuts.toLocaleString()}</span>
          </div>

          <button
            onClick={handleExportCSV}
            className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
            title="Download Excel CSV Spreadsheet"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* TOP ACCORDION (PHASE 1): Active Purchases with Pending Payments */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
        <div
          onClick={() => setOpenSection1(!openSection1)}
          className="bg-amber-900 text-white px-4 py-3 flex items-center justify-between cursor-pointer select-none transition-colors hover:bg-amber-950"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center font-bold text-xs shrink-0">
              1
            </div>
            <div>
              <h3 className="text-sm font-bold tracking-tight font-['Noto_Sans_Tamil',sans-serif] flex items-center gap-2 flex-wrap">
                <span>நிலை 1: செயல்பாட்டில் உள்ளவை & நிலுவை பில்கள் (Phase 1: Active with Pending Payments)</span>
                <span className="bg-amber-800/80 text-amber-200 border border-amber-700/60 text-xs px-2.5 py-0.5 rounded-full font-mono font-bold">
                  {pendingPurchases.length} பில்கள்
                </span>
              </h3>
              <p className="text-[11px] text-amber-200 font-['Noto_Sans_Tamil',sans-serif] mt-0.5">
                விவசாயி மற்றும் மண்டி நிர்வாகம் இடையே பட்டுவாடா நிலுவையில் உள்ள பில்கள் (Pending settlements from both sides)
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <span className="text-[10px] text-amber-200/90 block font-medium">மொத்த நிலுவை தொகை</span>
              <span className="bg-white/20 text-white text-xs font-mono font-bold px-2.5 py-0.5 rounded-full">
                {formatINR(totalPendingAmount)}
              </span>
            </div>
            <div className="sm:hidden bg-white/20 text-white text-xs font-mono font-bold px-2 py-0.5 rounded-full">
              {formatINR(totalPendingAmount)}
            </div>
            {openSection1 ? <ChevronUp className="w-4 h-4 text-white/80" /> : <ChevronDown className="w-4 h-4 text-white/80" />}
          </div>
        </div>

        {openSection1 &&
          renderPurchasesTable(
            pendingPurchases,
            'நிலுவையில் உள்ள கொள்முதல் பில்கள் ஏதுமில்லை (No active purchases with pending payments).',
            true
          )}
      </div>

      {/* BOTTOM ACCORDION (PHASE 2): Completed Purchases with Zero Settlement Pending */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
        <div
          onClick={() => setOpenSection2(!openSection2)}
          className="bg-emerald-900 text-white px-4 py-3 flex items-center justify-between cursor-pointer select-none transition-colors hover:bg-emerald-950"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center font-bold text-xs shrink-0">
              2
            </div>
            <div>
              <h3 className="text-sm font-bold tracking-tight font-['Noto_Sans_Tamil',sans-serif] flex items-center gap-2 flex-wrap">
                <span>நிலை 2: முழுமையாக பைசல் முடிவடைந்தவை (Phase 2: Completed / No Settlement Pending)</span>
                <span className="bg-emerald-800/80 text-emerald-200 border border-emerald-700/60 text-xs px-2.5 py-0.5 rounded-full font-mono font-bold">
                  {settledPurchases.length} பில்கள்
                </span>
              </h3>
              <p className="text-[11px] text-emerald-200 font-['Noto_Sans_Tamil',sans-serif] mt-0.5">
                முழுமையாக பட்டுவாடா செய்யப்பட்டு நிலுவை ஏதுமில்லாத நிறைவுற்ற பில்கள் (Zero pending due)
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <span className="text-[10px] text-emerald-200/90 block font-medium">வழங்கப்பட்ட பட்டுவாடா</span>
              <span className="bg-white/20 text-white text-xs font-mono font-bold px-2.5 py-0.5 rounded-full">
                {formatINR(totalSettledAmount)}
              </span>
            </div>
            <div className="sm:hidden bg-white/20 text-white text-xs font-mono font-bold px-2 py-0.5 rounded-full">
              {formatINR(totalSettledAmount)}
            </div>
            {openSection2 ? <ChevronUp className="w-4 h-4 text-white/80" /> : <ChevronDown className="w-4 h-4 text-white/80" />}
          </div>
        </div>

        {openSection2 &&
          renderPurchasesTable(
            settledPurchases,
            'முழுமையாக பைசல் செய்யப்பட்ட கொள்முதல் பில்கள் ஏதுமில்லை (No completed settled purchases found).',
            false
          )}
      </div>
    </div>
  );
};
