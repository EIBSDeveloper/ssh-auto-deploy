import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  Plus,
  Phone,
  MapPin,
  TreePine,
  ArrowLeft,
  BookOpen,
  ShieldCheck,
  Printer,
  Calendar,
  CheckCircle,
  Clock,
  PlusCircle,
  Download,
  Info,
  Wallet,
  List,
} from 'lucide-react';
import { Vendor, PurchaseEntry, VendorAdvance } from '../types';

interface VendorsDirectoryViewProps {
  vendors: Vendor[];
  purchases: PurchaseEntry[];
  vendorAdvances: VendorAdvance[];
  selectedVendorId: string | null;
  onSelectVendor: (id: string) => void;
  onBackToSheet: () => void;
  onAddVendor: (vendor: Omit<Vendor, 'id'>) => void;
  onOpenNewPurchaseForVendor: (vendorId?: string) => void;
  onOpenAdvanceModal: (vendorId?: string) => void;
}

export const VendorsDirectoryView: React.FC<VendorsDirectoryViewProps> = ({
  vendors,
  purchases,
  vendorAdvances,
  selectedVendorId,
  onSelectVendor,
  onBackToSheet,
  onAddVendor,
  onOpenNewPurchaseForVendor,
  onOpenAdvanceModal,
}) => {
  const [search, setSearch] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  
  // View mode: 'list' for directory table view, 'ledger' for individual ledger book statement
  const [viewMode, setViewMode] = useState<'list' | 'ledger'>(selectedVendorId ? 'ledger' : 'list');
  const [activeVendorId, setActiveVendorId] = useState<string>(selectedVendorId || vendors[0]?.id || '');

  // Synchronize when a vendor is selected externally
  useEffect(() => {
    if (selectedVendorId) {
      setActiveVendorId(selectedVendorId);
      setViewMode('ledger');
    }
  }, [selectedVendorId]);

  // New Vendor Form State
  const [name, setName] = useState('');
  const [tamilName, setTamilName] = useState('');
  const [village, setVillage] = useState('');
  const [district, setDistrict] = useState('Pollachi Taluk');
  const [phone, setPhone] = useState('+91 ');
  const [treesCount, setTreesCount] = useState(250);
  const [advanceHeld, setAdvanceHeld] = useState(20000);

  const filteredVendors = vendors.filter(
    (v) =>
      v.name.toLowerCase().includes(search.toLowerCase()) ||
      v.village.toLowerCase().includes(search.toLowerCase()) ||
      v.phone.includes(search)
  );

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

  const handleSubmitNewVendor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !village) return;

    onAddVendor({
      name,
      tamilName: tamilName || name,
      village,
      district,
      phone,
      treesCount,
      advanceHeld,
      totalNutsSupplied: 0,
      totalGrossEarned: 0,
      totalSettled: 0,
      outstandingBalance: 0,
      totalEntriesCount: 0,
    });

    setName('');
    setTamilName('');
    setVillage('');
    setPhone('+91 ');
    setShowAddModal(false);
  };

  const handleOpenLedger = (vendorId: string) => {
    setActiveVendorId(vendorId);
    onSelectVendor(vendorId);
    setViewMode('ledger');
  };

  // Current Ledger Data if in ledger mode
  const currentVendor = vendors.find((v) => v.id === activeVendorId) || vendors[0];
  const vendorPurchases = purchases
    .filter((p) => p.vendorId === currentVendor?.id);

  const vendorAdvancesList = vendorAdvances
    .filter((a) => a.vendorId === currentVendor?.id);

  // Unified ledger timeline merging purchases and advance payments chronologically
  type UnifiedLedgerEntry =
    | {
        kind: 'PURCHASE';
        id: string;
        date: string;
        refNo: string;
        title: string;
        nutsCount: number;
        grossAmount: number;
        commissionAmount: number;
        otherDeductions: number;
        netPayable: number;
        paidAmount: number;
        pendingAmount: number;
        status: string;
        notes?: string;
      }
    | {
        kind: 'ADVANCE';
        id: string;
        date: string;
        refNo: string;
        title: string;
        nutsCount?: number;
        grossAmount?: number;
        commissionAmount?: number;
        otherDeductions?: number;
        netPayable: number;
        paidAmount: number;
        pendingAmount: number;
        status: string;
        paymentMode: string;
        notes?: string;
      };

  const rawEntries: UnifiedLedgerEntry[] = [
    ...vendorPurchases.map((p) => ({
      kind: 'PURCHASE' as const,
      id: p.id,
      date: p.date,
      refNo: p.invoiceNo,
      title: 'கொள்முதல் பில்',
      nutsCount: p.totalNutsCount,
      grossAmount: p.grossAmount,
      commissionAmount: p.commissionAmount,
      otherDeductions: p.otherDeductions,
      netPayable: p.netPayable,
      paidAmount: p.paidAmount,
      pendingAmount: p.pendingAmount,
      status: p.status,
      notes: p.notes,
    })),
    ...vendorAdvancesList.map((a) => ({
      kind: 'ADVANCE' as const,
      id: a.id,
      date: a.date,
      refNo: a.advanceNo,
      title: `முன்பணம் (${a.paymentMode})`,
      netPayable: a.amount,
      paidAmount: a.amount,
      pendingAmount: 0,
      status: 'ADVANCE',
      paymentMode: a.paymentMode,
      notes: a.notes || a.referenceNo,
    })),
  ].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  let runningBal = 0;
  const ledgerRows = rawEntries.map((item) => {
    if (item.kind === 'PURCHASE') {
      runningBal += item.pendingAmount;
    } else {
      runningBal -= item.paidAmount;
    }
    return {
      ...item,
      runningBalance: runningBal,
    };
  });

  const totalNuts = vendorPurchases.reduce((s, p) => s + p.totalNutsCount, 0);
  const totalGross = vendorPurchases.reduce((s, p) => s + p.grossAmount, 0);
  const totalCommission = vendorPurchases.reduce((s, p) => s + p.commissionAmount, 0);
  const totalTreeCutting = vendorPurchases.reduce((s, p) => s + p.treeCuttingDeduction, 0);
  const totalNet = vendorPurchases.reduce((s, p) => s + p.netPayable, 0);
  const totalSettled = vendorPurchases.reduce((s, p) => s + p.paidAmount, 0);
  const totalAdvancesGiven = vendorAdvancesList.reduce((s, a) => s + a.amount, 0);
  const currentOutstanding = vendorPurchases.reduce((s, p) => s + p.pendingAmount, 0);
  const netDuePosition = currentOutstanding - totalAdvancesGiven;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-4">
      {/* Header & Integrated Sub-Navigation */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={onBackToSheet}
            className="p-2 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600 transition-colors cursor-pointer"
            title="Back to Purchases Sheet"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <Users className="w-5 h-5 text-emerald-700 inline" />
              Vendors Directory & Ledger Statement / விவசாயி பட்டியல் மற்றும் பேரேடு
            </h2>
            <p className="text-xs text-slate-500">
              Integrated coconut grower directory, harvest records, cutting deductions, and account ledgers.
            </p>
          </div>
        </div>

        {/* View Mode Toggle & Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>விவசாயிகள் பட்டியல் (Table List)</span>
            </button>
            <button
              onClick={() => setViewMode('ledger')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                viewMode === 'ledger'
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>கணக்கு பேரேடு (Ledger Book)</span>
            </button>
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className="bg-[#009b63] hover:bg-[#008756] text-white px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer active:scale-95"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>+ புதிய விவசாயி சேர்க்க (Add Farmer)</span>
          </button>
        </div>
      </div>

      {/* VIEW MODE 1: DIRECTORY TABLE (LIST VIEW) */}
      {viewMode === 'list' && (
        <div className="space-y-4">
          {/* Summary KPI Strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                பதிவு பெற்ற விவசாயிகள்
              </span>
              <div className="text-xl font-bold text-slate-900 mt-1 flex items-baseline gap-1.5">
                <span>{vendors.length}</span>
                <span className="text-xs font-normal text-slate-500 font-['Noto_Sans_Tamil',sans-serif]">விவசாயிகள்</span>
              </div>
              <span className="text-[10px] text-emerald-700 font-medium">
                {vendors.reduce((s, v) => s + (v.treesCount || 0), 0).toLocaleString()} தென்னை மரங்கள்
              </span>
            </div>

            <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                மொத்த கொள்முதல் காய்
              </span>
              <div className="text-xl font-bold text-slate-900 mt-1 font-mono">
                {vendors.reduce((s, v) => s + v.totalNutsSupplied, 0).toLocaleString()}
              </div>
              <span className="text-[10px] text-slate-500 font-['Noto_Sans_Tamil',sans-serif]">
                மொத்த வரவு: {formatINR(vendors.reduce((s, v) => s + v.totalGrossEarned, 0), false)}
              </span>
            </div>

            <div className="bg-amber-50/70 p-3 rounded-xl border border-amber-200 shadow-2xs">
              <span className="text-[11px] font-bold text-amber-900 uppercase tracking-wider flex items-center gap-1">
                <Wallet className="w-3.5 h-3.5 text-amber-700" />
                <span>மொத்த முன்பணம் (Advance)</span>
              </span>
              <div className="text-xl font-bold text-amber-900 mt-1 font-mono">
                {formatINR(vendors.reduce((s, v) => s + (v.advanceHeld || 0), 0), false)}
              </div>
              <span className="text-[10px] text-amber-800 font-medium">
                {vendorAdvances.length} முன்பண பதிவுகள்
              </span>
            </div>

            <div className="bg-rose-50/70 p-3 rounded-xl border border-rose-200 shadow-2xs">
              <span className="text-[11px] font-bold text-rose-900 uppercase tracking-wider block">
                நிலுவை பாக்கி (Balance Due)
              </span>
              <div className="text-xl font-bold text-rose-800 mt-1 font-mono">
                {formatINR(vendors.reduce((s, v) => s + (v.outstandingBalance || 0), 0))}
              </div>
              <span className="text-[10px] text-rose-700 font-medium">
                விவசாயிகளுக்கு வழங்க வேண்டிய தொகை
              </span>
            </div>
          </div>

          {/* Search & Filter Bar */}
          <div className="bg-white p-3 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="விவசாயி பெயர் / ஊர் / தொலைபேசி எண் தேடுக (Search)..."
                className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
            <div className="text-xs text-slate-600 font-medium flex items-center gap-2">
              <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md font-mono text-[11px]">
                {filteredVendors.length} / {vendors.length} விவசாயிகள்
              </span>
              <span className="text-[11px] text-slate-400">
                (வரிசையில் உள்ள பேரேடு பட்டனை அழுத்தினால் விரிவான கணக்கு திறக்கும்)
              </span>
            </div>
          </div>

          {/* TABLE LIST VIEW */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-600 font-bold select-none">
                    <th className="py-3 px-3 text-center w-12">வ.எண்</th>
                    <th className="py-3 px-4 min-w-[200px]">விவசாயி விவரம் (Farmer Name)</th>
                    <th className="py-3 px-3.5 min-w-[150px]">ஊர் & வட்டம் (Village)</th>
                    <th className="py-3 px-3.5 min-w-[130px]">தொலைபேசி (Phone)</th>
                    <th className="py-3 px-3 text-center min-w-[90px]">மரங்கள் (Trees)</th>
                    <th className="py-3 px-3 text-right min-w-[110px]">கொள்முதல் காய்</th>
                    <th className="py-3 px-3 text-right min-w-[110px]">மொத்த வரவு</th>
                    <th className="py-3 px-3 text-right min-w-[110px]">முன்பணம்</th>
                    <th className="py-3 px-3.5 text-center min-w-[130px]">நிலுவை நிலை</th>
                    <th className="py-3 px-4 text-center min-w-[210px]">செயல்கள் (Actions)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-800">
                  {filteredVendors.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-12 text-center text-slate-400">
                        <Users className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                        <p className="text-sm font-medium">பொருத்தமான விவசாயிகள் இல்லை (No vendors found)</p>
                        <p className="text-xs text-slate-400 mt-1">வேறு வார்த்தைகளில் தேடவும் அல்லது புதிய விவசாயியை சேர்க்கவும்</p>
                      </td>
                    </tr>
                  ) : (
                    filteredVendors.map((vendor, index) => {
                      const hasPending = vendor.outstandingBalance > 1;
                      const hasAdvance = vendor.advanceHeld > 0;
                      return (
                        <tr
                          key={vendor.id}
                          className="hover:bg-emerald-50/40 transition-colors group"
                        >
                          {/* S.No */}
                          <td className="py-3 px-3 text-center font-mono text-slate-400 text-[11px]">
                            {index + 1}
                          </td>

                          {/* Farmer Name & Details */}
                          <td className="py-3 px-4">
                            <div className="flex items-start gap-2">
                              <button
                                onClick={() => handleOpenLedger(vendor.id)}
                                className="text-left group/name cursor-pointer"
                                title="கணக்கு பேரேடு திறக்க கிளிக் செய்க"
                              >
                                <div className="font-bold text-slate-900 group-hover/name:text-emerald-700 transition-colors flex items-center gap-1.5">
                                  <span>{vendor.name}</span>
                                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                </div>
                                <div className="text-xs text-emerald-800 font-['Noto_Sans_Tamil',sans-serif]">
                                  {vendor.tamilName}
                                </div>
                              </button>
                            </div>
                            <span className="inline-block mt-1 bg-slate-100 text-slate-600 text-[10px] font-medium px-1.5 py-0.5 rounded">
                              {vendor.totalEntriesCount} அறுவடை வரவுகள்
                            </span>
                          </td>

                          {/* Village & Taluk */}
                          <td className="py-3 px-3.5 text-slate-600">
                            <div className="flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span className="font-medium text-slate-800">{vendor.village}</span>
                            </div>
                            <div className="text-[11px] text-slate-400 pl-5">
                              {vendor.district}
                            </div>
                          </td>

                          {/* Phone */}
                          <td className="py-3 px-3.5">
                            <a
                              href={`tel:${vendor.phone}`}
                              className="font-mono text-xs text-slate-700 hover:text-emerald-700 flex items-center gap-1.5 transition-colors"
                            >
                              <Phone className="w-3 h-3 text-emerald-600 shrink-0" />
                              <span>{vendor.phone}</span>
                            </a>
                          </td>

                          {/* Trees Count */}
                          <td className="py-3 px-3 text-center font-mono">
                            <span className="inline-flex items-center gap-1 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded text-slate-700 text-xs font-semibold">
                              <TreePine className="w-3 h-3 text-emerald-600" />
                              <span>{vendor.treesCount || 0}</span>
                            </span>
                          </td>

                          {/* Total Nuts */}
                          <td className="py-3 px-3 text-right">
                            <div className="font-bold font-mono text-slate-900">
                              {vendor.totalNutsSupplied.toLocaleString()}
                            </div>
                            <div className="text-[10px] text-slate-400 font-['Noto_Sans_Tamil',sans-serif]">
                              காய் வரவு
                            </div>
                          </td>

                          {/* Gross Earned */}
                          <td className="py-3 px-3 text-right">
                            <div className="font-bold font-mono text-slate-900">
                              {formatINR(vendor.totalGrossEarned, false)}
                            </div>
                            <div className="text-[10px] text-emerald-700 font-mono">
                              செட்டில்: {formatINR(vendor.totalSettled, false)}
                            </div>
                          </td>

                          {/* Advance Held */}
                          <td className="py-3 px-3 text-right">
                            {hasAdvance ? (
                              <span className="inline-block px-2 py-0.5 rounded-md text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300 font-mono">
                                {formatINR(vendor.advanceHeld, false)}
                              </span>
                            ) : (
                              <span className="text-slate-400 font-mono text-xs">—</span>
                            )}
                          </td>

                          {/* Balance Due Status */}
                          <td className="py-3 px-3.5 text-center">
                            {hasPending ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-800 border border-rose-200 font-mono">
                                <Clock className="w-3 h-3 text-rose-600 shrink-0" />
                                <span>{formatINR(vendor.outstandingBalance)} நிலுவை</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                <CheckCircle className="w-3 h-3 text-emerald-600 shrink-0" />
                                <span>முடிந்தது</span>
                              </span>
                            )}
                          </td>

                          {/* Actions: Ledger, Advance, Harvest Bill */}
                          <td className="py-3 px-4 text-center">
                            <div className="flex items-center justify-center gap-1.5 flex-wrap">
                              {/* LEDGER BUTTON */}
                              <button
                                onClick={() => handleOpenLedger(vendor.id)}
                                className="px-2.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1 shadow-2xs transition-all cursor-pointer active:scale-95"
                                title="இந்த விவசாயியின் முழு கணக்கு பேரேட்டை திறக்கவும் (Open Ledger Statement)"
                              >
                                <BookOpen className="w-3.5 h-3.5" />
                                <span>பேரேடு (Ledger)</span>
                              </button>

                              {/* ADVANCE BUTTON */}
                              <button
                                onClick={() => onOpenAdvanceModal(vendor.id)}
                                className="px-2 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                                title="விவசாயிக்கு முன்பணம் வழங்கல் (Disburse Advance)"
                              >
                                <Wallet className="w-3.5 h-3.5 text-amber-700" />
                                <span>+ முன்பணம்</span>
                              </button>

                              {/* NEW PURCHASE BILL BUTTON */}
                              <button
                                onClick={() => onOpenNewPurchaseForVendor(vendor.id)}
                                className="px-2 py-1.5 bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 border border-slate-200 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                                title="புதிய கொள்முதல் பில் பதிவு (Add Harvest Purchase Entry)"
                              >
                                <Plus className="w-3 h-3 text-emerald-700" />
                                <span>+ பில்</span>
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

            {/* Table Footer */}
            <div className="p-3 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between text-xs text-slate-600 gap-2">
              <span className="font-medium">
                மொத்தம் <strong>{filteredVendors.length}</strong> விவசாயிகள் காட்டப்படுகிறார்கள்
              </span>
              <div className="flex items-center gap-4 text-[11px] font-mono text-slate-600">
                <span>மொத்த காய்: <strong>{vendors.reduce((s, v) => s + v.totalNutsSupplied, 0).toLocaleString()}</strong></span>
                <span>மொத்த முன்பணம்: <strong>{formatINR(vendors.reduce((s, v) => s + (v.advanceHeld || 0), 0), false)}</strong></span>
                <span>மொத்த நிலுவை: <strong className="text-rose-700">{formatINR(vendors.reduce((s, v) => s + (v.outstandingBalance || 0), 0))}</strong></span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW MODE 2: INDIVIDUAL LEDGER STATEMENT (LEDGER BOOK) */}
      {viewMode === 'ledger' && (
        <div className="space-y-4">
          {/* Vendor Selector & Actions Bar */}
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-center gap-3 flex-wrap">
              <button
                onClick={() => setViewMode('list')}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                title="விவசாயிகள் பட்டியல் அட்டவணைக்குத் திரும்பு (Back to Vendors List)"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-slate-600" />
                <span>← விவசாயிகள் பட்டியல் (Vendors List)</span>
              </button>

              <span className="text-xs font-bold text-slate-700 font-['Noto_Sans_Tamil',sans-serif]">
                விவசாயி கணக்கு தேர்வு:
              </span>
              <select
                value={currentVendor?.id}
                onChange={(e) => setActiveVendorId(e.target.value)}
                className="bg-slate-50 border border-slate-300 text-slate-900 text-xs font-bold rounded-lg px-3 py-1.5 focus:ring-2 focus:ring-emerald-500 cursor-pointer"
              >
                {vendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} - {v.village} ({v.phone})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={() => onOpenAdvanceModal(currentVendor?.id)}
                className="px-3 py-1.5 bg-amber-800 text-white rounded-lg text-xs font-semibold hover:bg-amber-900 flex items-center gap-1.5 cursor-pointer shadow-xs"
                title="விவசாயிக்கு முன்பணம் வழங்கல் (Disburse Vendor Advance)"
              >
                <Wallet className="w-3.5 h-3.5" />
                <span>+ முன்பணம் வழங்கல் (+ Advance)</span>
              </button>

              <button
                onClick={handlePrint}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-slate-500" />
                <span>Print Statement</span>
              </button>

              <button
                onClick={() => onOpenNewPurchaseForVendor(currentVendor?.id)}
                className="px-3 py-1.5 bg-[#009b63] text-white rounded-lg text-xs font-semibold hover:bg-[#008756] flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>+ Add Harvest Entry</span>
              </button>
            </div>
          </div>

          {/* Vendor Profile Cards */}
          {currentVendor && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
              <div className="grid grid-cols-1 md:grid-cols-5 gap-3.5">
                <div className="md:col-span-1 border-r border-slate-100 pr-3">
                  <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider bg-emerald-50 px-2 py-0.5 rounded">
                    Verified Coconut Grower
                  </span>
                  <h3 className="text-base font-bold text-slate-900 mt-1">
                    {currentVendor.name}
                  </h3>
                  <p className="text-xs text-slate-600 font-['Noto_Sans_Tamil',sans-serif]">
                    {currentVendor.tamilName}
                  </p>
                  <div className="mt-2 text-xs text-slate-500 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                      <span className="truncate">{currentVendor.village}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Phone className="w-3 h-3 text-emerald-600 shrink-0" />
                      <span className="font-mono text-slate-800">{currentVendor.phone}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-50/70 rounded-lg p-3 border border-slate-100 flex flex-col justify-between">
                  <span className="text-xs text-slate-500 font-medium">Total Nuts Supplied</span>
                  <div className="text-lg font-bold text-slate-900 font-mono">
                    {totalNuts.toLocaleString()} <span className="text-xs font-sans text-slate-500 font-normal">nuts</span>
                  </div>
                  <span className="text-[11px] text-slate-500">{vendorPurchases.length} Harvest Batches</span>
                </div>

                <div className="bg-emerald-50/50 rounded-lg p-3 border border-emerald-100/70 flex flex-col justify-between">
                  <span className="text-xs text-emerald-800 font-medium">Total Settled to Farmer</span>
                  <div className="text-lg font-bold text-emerald-700 font-mono">
                    {formatINR(totalSettled, false)}
                  </div>
                  <span className="text-[11px] text-emerald-700">Gross: {formatINR(totalGross, false)}</span>
                </div>

                {/* Advance Held Card */}
                <div className="bg-amber-50/70 rounded-lg p-3 border border-amber-200/80 flex flex-col justify-between">
                  <span className="text-xs text-amber-900 font-bold flex items-center gap-1">
                    <Wallet className="w-3.5 h-3.5 text-amber-700" />
                    <span>வழங்கப்பட்ட முன்பணம்</span>
                  </span>
                  <div className="text-lg font-bold text-amber-800 font-mono">
                    {formatINR(totalAdvancesGiven, false)}
                  </div>
                  <span className="text-[11px] text-amber-800/90 font-medium">
                    {vendorAdvancesList.length} முன்பண பதிவுகள்
                  </span>
                </div>

                {/* Outstanding Balance Owed */}
                <div className="bg-rose-50/50 rounded-lg p-3 border border-rose-100 flex flex-col justify-between">
                  <span className="text-xs text-rose-800 font-medium">நிகர நிலுவை (Due Balance)</span>
                  <div className="text-lg font-bold text-rose-700 font-mono">
                    {formatINR(currentOutstanding)}
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-rose-700">
                    <Clock className="w-3 h-3" />
                    <span>பில் நிலுவை</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Ledger Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between flex-wrap gap-2">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider font-['Noto_Sans_Tamil',sans-serif]">
                விவசாயி கணக்கு பேரேடு (Statement of Account & Advance Records)
              </h3>
              <div className="text-xs text-slate-500 flex items-center gap-2">
                <span>Commission: <strong className="text-purple-700">{formatINR(totalCommission)}</strong></span>
                <span>·</span>
                <span>Advances Given: <strong className="text-amber-800 font-bold">{formatINR(totalAdvancesGiven, false)}</strong></span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100/70 text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Ref / Voucher #</th>
                    <th className="py-2.5 px-3">விவரம் (Description)</th>
                    <th className="py-2.5 px-3 text-center">Nuts Count</th>
                    <th className="py-2.5 px-3 text-right">Gross Value</th>
                    <th className="py-2.5 px-3 text-right text-purple-700">Commission</th>
                    <th className="py-2.5 px-3 text-right font-bold">Net Payable</th>
                    <th className="py-2.5 px-3 text-right text-emerald-700 font-bold">Paid / Disbursed</th>
                    <th className="py-2.5 px-3 text-right font-mono font-bold text-amber-700">Due Balance</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ledgerRows.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-8 text-center text-slate-400">
                        இந்த விவசாயிக்கு கொள்முதல் அல்லது முன்பண பதிவுகள் ஏதுமில்லை.
                      </td>
                    </tr>
                  ) : (
                    ledgerRows.map((row) => (
                      <tr
                        key={row.id}
                        className={`transition-colors ${
                          row.kind === 'ADVANCE'
                            ? 'bg-amber-50/50 hover:bg-amber-50/80'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-2.5 px-3 font-mono text-slate-600 whitespace-nowrap">
                          {row.date}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-medium whitespace-nowrap">
                          {row.kind === 'ADVANCE' ? (
                            <span className="text-amber-900 bg-amber-100/80 px-2 py-0.5 rounded font-bold border border-amber-300">
                              {row.refNo}
                            </span>
                          ) : (
                            <span className="text-emerald-800 font-bold">{row.refNo}</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <div className="font-semibold text-slate-800">{row.title}</div>
                          {row.notes && (
                            <div className="text-[10px] text-slate-400 truncate max-w-[200px]">
                              {row.notes}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono font-semibold">
                          {row.nutsCount ? `${row.nutsCount.toLocaleString()} காய்` : '-'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-800">
                          {row.grossAmount ? formatINR(row.grossAmount, false) : '-'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-purple-700">
                          {row.commissionAmount ? `-${formatINR(row.commissionAmount)}` : '-'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                          {row.kind === 'PURCHASE' ? formatINR(row.netPayable) : '-'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-semibold text-emerald-700">
                          {formatINR(row.paidAmount, false)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-amber-800">
                          {row.kind === 'PURCHASE' ? formatINR(row.pendingAmount) : 'முன்பணம்'}
                        </td>
                        <td className="py-2.5 px-3 text-center whitespace-nowrap">
                          {row.kind === 'ADVANCE' ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-200 text-amber-900 border border-amber-300">
                              ADVANCE
                            </span>
                          ) : (
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                row.status === 'PAID'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {row.status}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-100 font-bold border-t-2 border-slate-300 text-slate-900 text-xs">
                    <td colSpan={3} className="py-3 px-3 uppercase">Total / முடிவு</td>
                    <td className="py-3 px-3 text-center font-mono">{totalNuts.toLocaleString()} nuts</td>
                    <td className="py-3 px-3 text-right font-mono">{formatINR(totalGross, false)}</td>
                    <td className="py-3 px-3 text-right font-mono text-purple-700">-{formatINR(totalCommission)}</td>
                    <td className="py-3 px-3 text-right font-mono text-slate-900">{formatINR(totalNet)}</td>
                    <td className="py-3 px-3 text-right font-mono text-emerald-800">
                      {formatINR(totalSettled + totalAdvancesGiven, false)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-amber-800">{formatINR(currentOutstanding)}</td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Add New Farmer Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900 mb-1">
              Add Coconut Grower / Farmer
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Register a new coconut grove owner to the Mandi ledger system.
            </p>

            <form onSubmit={handleSubmitNewVendor} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Farmer Full Name (English) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. S. Vellaisamy Gounder"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full text-xs p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  பெயர் (தமிழ்) / Tamil Name
                </label>
                <input
                  type="text"
                  placeholder="எ.கா. எஸ். வெள்ளைச்சாமி கவுண்டர்"
                  value={tamilName}
                  onChange={(e) => setTamilName(e.target.value)}
                  className="w-full text-xs p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 font-['Noto_Sans_Tamil',sans-serif]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Village / Farm Location *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Kottur Village"
                    value={village}
                    onChange={(e) => setVillage(e.target.value)}
                    className="w-full text-xs p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full text-xs p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Grove Coconut Trees Count
                  </label>
                  <input
                    type="number"
                    value={treesCount}
                    onChange={(e) => setTreesCount(Number(e.target.value))}
                    className="w-full text-xs p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Advance Payment Given (₹)
                  </label>
                  <input
                    type="number"
                    value={advanceHeld}
                    onChange={(e) => setAdvanceHeld(Number(e.target.value))}
                    className="w-full text-xs p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#009b63] hover:bg-[#008756] text-white rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Save Farmer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
