import React, { useState, useMemo } from 'react';
import { X, Plus, Trash2, Calendar, Check, Save, Lock, Clock, Wallet, RotateCcw } from 'lucide-react';
import { PurchaseEntry, Vendor, VendorAdvance } from '../types';

interface NewPurchaseModalProps {
  vendors: Vendor[];
  nextInvoiceNo: string;
  defaultVendorId?: string;
  initialEntry?: PurchaseEntry | null;
  purchases?: PurchaseEntry[];
  vendorAdvances?: VendorAdvance[];
  onClose: () => void;
  onSave: (entry: PurchaseEntry) => void;
  onAddVendor?: (newVendorData: Omit<Vendor, 'id'>) => void;
}

interface LineItem {
  id: string;
  name: string;
  count: number;
  ratePerNut: number;
}

const TAMIL_NUT_GRADES = [
  { name: 'பெரிய காய் (முதல் தரம்) - ₹28', defaultRate: 28 },
  { name: 'நடுத்தர காய் (இரண்டாம் தரம்) - ₹22', defaultRate: 22 },
  { name: 'சிறிய காய் / ஜூஸ் காய் - ₹16', defaultRate: 16 },
  { name: 'பொள்ளாச்சி கிரீன் ஸ்பெஷல் - ₹32', defaultRate: 32 },
  { name: 'செவ்விளநீர் (ஆரஞ்சு கிங்) - ₹45', defaultRate: 45 },
  { name: 'வழுக்கை காய் - ₹30', defaultRate: 30 },
  { name: 'டைமண்ட் கட் ஏற்றுமதி காய் - ₹38', defaultRate: 38 },
];

export const NewPurchaseModal: React.FC<NewPurchaseModalProps> = ({
  vendors,
  nextInvoiceNo,
  defaultVendorId,
  initialEntry,
  purchases = [],
  vendorAdvances = [],
  onClose,
  onSave,
  onAddVendor,
}) => {
  const isEditing = !!initialEntry;
  const isLocked = initialEntry?.entryStatus === 'SUBMITTED';

  const defaultOrRamasamy =
    initialEntry?.vendorId ||
    defaultVendorId ||
    vendors.find((v) => v.name.includes('Ramasamy') || (v.tamilName && v.tamilName.includes('ராமசாமி')))?.[
      'id'
    ] ||
    vendors[0]?.id ||
    '';

  const [vendorId, setVendorId] = useState(defaultOrRamasamy);

  // Calculates previous unpaid bill dues and active advances for a given vendor
  const computeVendorPreviousLedger = (vId: string) => {
    const prevPurchases = purchases.filter(
      (p) => p.vendorId === vId && p.id !== initialEntry?.id
    );
    const pendingBillDues = prevPurchases.reduce((sum, p) => sum + (p.pendingAmount || 0), 0);
    const activeAdvances = vendorAdvances
      .filter((a) => a.vendorId === vId)
      .reduce((sum, a) => sum + (a.amount || 0), 0);

    return {
      pendingBillDues,
      activeAdvances,
      totalNetPreviousDue: pendingBillDues + activeAdvances,
    };
  };

  const initialLedger = computeVendorPreviousLedger(defaultOrRamasamy);
  const [date, setDate] = useState(initialEntry?.date || '2026-11-03');
  const [vehicleNo, setVehicleNo] = useState(
    initialEntry?.notes?.match(/வண்டி:\s*([^.[]+)/)?.[1]?.trim() || 'TN 38 CB 4589'
  );

  // Quick Add Vendor modal state
  const [showAddVendor, setShowAddVendor] = useState(false);
  const [newVendorName, setNewVendorName] = useState('');
  const [newVendorVillage, setNewVendorVillage] = useState('');
  const [newVendorPhone, setNewVendorPhone] = useState('');

  // Default or existing line items in Tamil
  const [lineItems, setLineItems] = useState<LineItem[]>(() => {
    if (initialEntry?.grades && initialEntry.grades.length > 0) {
      return initialEntry.grades.map((g, idx) => ({
        id: g.id || `item-${idx}`,
        name: g.name,
        count: g.count,
        ratePerNut: g.ratePerNut,
      }));
    }
    return [
      {
        id: '1',
        name: 'பெரிய காய் (முதல் தரம்) - ₹28',
        count: 0,
        ratePerNut: 28,
      },
      {
        id: '2',
        name: 'நடுத்தர காய் (இரண்டாம் தரம்) - ₹22',
        count: 0,
        ratePerNut: 22,
      },
      {
        id: '3',
        name: 'சிறிய காய் / ஜூஸ் காய் - ₹16',
        count: 0,
        ratePerNut: 16,
      },
      {
        id: '4',
        name: 'பொள்ளாச்சி கிரீன் ஸ்பெஷல் - ₹32',
        count: 0,
        ratePerNut: 32,
      },
    ];
  });

  // Expenses & Deductions fields matching the exact paper bill in the image:
  const [vadagai, setVadagai] = useState<number>(initialEntry?.rentVadagai ?? 5000);
  const [kaiyil, setKaiyil] = useState<number>(initialEntry?.inHandKaiyil ?? initialEntry?.advanceDeduction ?? 0);
  const [commissionPercent, setCommissionPercent] = useState<number>(initialEntry?.commissionRatePercent ?? 10);
  const [manualCommissionAmount, setManualCommissionAmount] = useState<number | null>(
    initialEntry?.commissionAmount ?? null
  );

  const [irakkuKooli, setIrakkuKooli] = useState<number>(
    initialEntry?.irakkuKooli ?? initialEntry?.loadingDeduction ?? 700
  );
  const [melpadi, setMelpadi] = useState<number>(initialEntry?.melpadi ?? 100);
  const [kaiKurippu, setKaiKurippu] = useState<string>(
    initialEntry?.notes?.match(/\[(.*?)\]/)?.[1] || 'கை : 40000'
  );

  // Right column fields matching the exact paper bill:
  // Auto-filled from previous ledger dues & advances!
  const [munIruppu, setMunIruppu] = useState<number>(
    initialEntry?.munIruppu ?? (initialLedger.activeAdvances > 0 && initialLedger.pendingBillDues === 0 ? initialLedger.activeAdvances : 0)
  );
  const [munBaaki, setMunBaaki] = useState<number>(
    initialEntry?.munBaaki ?? (initialLedger.totalNetPreviousDue > 0 ? initialLedger.totalNetPreviousDue : 0)
  );
  const [thethiVaravu, setThethiVaravu] = useState<number>(initialEntry?.paidAmount ?? 0);

  // Auto-fill previous balance when vendor changes
  const handleVendorSelect = (selectedId: string) => {
    if (isLocked) return;
    setVendorId(selectedId);
    const ledger = computeVendorPreviousLedger(selectedId);
    if (ledger.activeAdvances > 0 && ledger.pendingBillDues === 0) {
      setMunIruppu(ledger.activeAdvances);
      setMunBaaki(0);
    } else {
      setMunBaaki(ledger.totalNetPreviousDue);
      setMunIruppu(0);
    }
  };

  const handleSyncPreviousLedger = () => {
    if (isLocked) return;
    const ledger = computeVendorPreviousLedger(vendorId);
    if (ledger.activeAdvances > 0 && ledger.pendingBillDues === 0) {
      setMunIruppu(ledger.activeAdvances);
      setMunBaaki(0);
    } else {
      setMunBaaki(ledger.totalNetPreviousDue);
      setMunIruppu(0);
    }
  };

  const currentVendorLedger = computeVendorPreviousLedger(vendorId);

  // Computations
  const totalNuts = lineItems.reduce((sum, item) => sum + (Number(item.count) || 0), 0);
  const grossAmount = lineItems.reduce(
    (sum, item) => sum + (Number(item.count) || 0) * (Number(item.ratePerNut) || 0),
    0
  );

  // Commission calculated from total sale value (grossAmount) via %, or uses manual amount if edited
  const commissionAmount =
    manualCommissionAmount !== null
      ? manualCommissionAmount
      : Math.round((grossAmount * commissionPercent) / 100);

  const handleCommissionPercentChange = (val: string) => {
    if (isLocked) return;
    const num = val === '' ? 0 : Number(val) || 0;
    setCommissionPercent(num);
    setManualCommissionAmount(null); // Recalculate dynamically from total sale value
  };

  const handleCommissionAmountChange = (val: string) => {
    if (isLocked) return;
    const num = val === '' ? 0 : Number(val) || 0;
    setManualCommissionAmount(num);
    if (grossAmount > 0) {
      setCommissionPercent(Number(((num / grossAmount) * 100).toFixed(1)));
    }
  };

  // மொத்த செலவு (Total Expenses from left column)
  const motthaSelavu = vadagai + kaiyil + commissionAmount + irakkuKooli + melpadi;

  // மீதம் (Net Value = Gross - மொத்த செலவு)
  const meetham = Math.max(0, grossAmount - motthaSelavu);

  // மீதம் / இருப்பு (After prior advance/due adjustments)
  const meethamIruppu = Math.max(0, meetham + munIruppu - munBaaki);

  // பாக்கி / இருப்பு (Pending remaining balance after amount paid)
  const bakkiIruppu = Math.max(0, meethamIruppu - thethiVaravu);

  const selectedVendor = vendors.find((v) => v.id === vendorId) || vendors[0];

  const handleAddLineItem = () => {
    if (isLocked) return;
    const defaultGrade = TAMIL_NUT_GRADES[0];
    const newItem: LineItem = {
      id: `item-${Date.now()}`,
      name: defaultGrade.name,
      count: 0,
      ratePerNut: defaultGrade.defaultRate,
    };
    setLineItems([...lineItems, newItem]);
  };

  const handleRemoveLineItem = (id: string) => {
    if (isLocked || lineItems.length <= 1) return;
    setLineItems(lineItems.filter((item) => item.id !== id));
  };

  const handleGradeSelect = (id: string, selectedGradeName: string) => {
    if (isLocked) return;
    const matched = TAMIL_NUT_GRADES.find((g) => g.name === selectedGradeName);
    setLineItems(
      lineItems.map((item) => {
        if (item.id === id) {
          return {
            ...item,
            name: selectedGradeName,
            ratePerNut: matched ? matched.defaultRate : item.ratePerNut,
          };
        }
        return item;
      })
    );
  };

  const handleUpdateLineItem = (id: string, field: 'count' | 'ratePerNut', value: string) => {
    if (isLocked) return;
    setLineItems(
      lineItems.map((item) => {
        if (item.id === id) {
          return {
            ...item,
            [field]: value === '' ? 0 : Number(value) || 0,
          };
        }
        return item;
      })
    );
  };

  const handleQuickAddVendorSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVendorName.trim()) return;

    if (onAddVendor) {
      onAddVendor({
        name: newVendorName.trim(),
        tamilName: newVendorName.trim(),
        village: newVendorVillage.trim() || 'பொள்ளாச்சி',
        district: 'கோயம்புத்தூர்',
        phone: newVendorPhone.trim() || '98765 00000',
        totalNutsSupplied: 0,
        totalGrossEarned: 0,
        totalSettled: 0,
        outstandingBalance: 0,
        advanceHeld: 0,
        totalEntriesCount: 0,
      });
    }

    setShowAddVendor(false);
    setNewVendorName('');
    setNewVendorVillage('');
    setNewVendorPhone('');
  };

  // Handles Save (as Draft - can be edited) OR Submit (final - locked from editing)
  const handleAction = (targetStatus: 'DRAFT' | 'SUBMITTED') => {
    if (isLocked) return;

    if (targetStatus === 'SUBMITTED') {
      const confirmSubmit = window.confirm(
        'இந்த பில் சமர்ப்பிக்கப்பட்ட பிறகு திருத்த முடியாது. சமர்ப்பிக்கவா?\n\n(Once submitted, this purchase entry is locked and cannot be edited. Proceed to submit?)'
      );
      if (!confirmSubmit) return;
    }

    const paymentStatus: 'PAID' | 'PARTIAL' | 'UNPAID' =
      bakkiIruppu === 0 && meethamIruppu > 0
        ? 'PAID'
        : thethiVaravu > 0
        ? 'PARTIAL'
        : 'UNPAID';

    const entryToSave: PurchaseEntry = {
      id: initialEntry?.id || `p-${Date.now()}`,
      invoiceNo: initialEntry?.invoiceNo || nextInvoiceNo,
      date,
      vendorId: selectedVendor?.id || 'VEND-001',
      vendorName: selectedVendor?.tamilName || selectedVendor?.name || 'விவசாயி',
      vendorLocation: selectedVendor?.village || 'பொள்ளாச்சி',
      vendorPhone: selectedVendor?.phone || '',
      totalNutsCount: totalNuts,
      grossAmount,
      commissionRatePercent: commissionPercent,
      commissionAmount,
      otherDeductions: motthaSelavu - commissionAmount,
      treeCuttingDeduction: initialEntry?.treeCuttingDeduction || 0,
      loadingDeduction: irakkuKooli,
      advanceDeduction: kaiyil,
      rentVadagai: vadagai,
      inHandKaiyil: kaiyil,
      irakkuKooli: irakkuKooli,
      melpadi: melpadi,
      munIruppu: munIruppu,
      munBaaki: munBaaki,
      entryStatus: targetStatus,
      netPayable: meethamIruppu,
      paidAmount: thethiVaravu,
      pendingAmount: bakkiIruppu,
      status: paymentStatus,
      paymentMode: 'CASH',
      paymentRef: initialEntry?.paymentRef || `BILL-${Math.floor(100000 + Math.random() * 900000)}`,
      notes: `வண்டி: ${vehicleNo}. ${kaiKurippu ? `[${kaiKurippu}]` : ''}`,
      grades: lineItems.map((item, idx) => ({
        id: `g${idx + 1}`,
        name: item.name,
        count: item.count,
        ratePerNut: item.ratePerNut,
        amount: item.count * item.ratePerNut,
      })),
    };

    onSave(entryToSave);
  };

  const formatINR = (val: number): string => {
    return Math.round(val).toLocaleString('en-IN');
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-2 md:p-5 overflow-y-auto font-['Noto_Sans_Tamil',sans-serif]">
      <div className="bg-white rounded-2xl max-w-4xl w-full p-4 md:p-6 shadow-2xl border border-slate-200 my-auto">
        {/* Header - Only in Tamil */}
        <div className="flex items-start justify-between pb-3 border-b border-emerald-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-emerald-700 text-white flex items-center justify-center font-bold text-sm shadow-xs">
              சி
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base md:text-lg font-bold text-emerald-950">
                  {isEditing ? 'இளநீர் கொள்முதல் பில் திருத்தம்' : 'இளநீர் கொள்முதல் பில் பதிவு'}
                </h2>
                {isLocked ? (
                  <span className="bg-emerald-100 text-emerald-800 border border-emerald-300 text-[11px] font-bold px-2 py-0.5 rounded flex items-center gap-1">
                    <Lock className="w-3 h-3" /> சமர்ப்பிக்கப்பட்டது (Locked)
                  </span>
                ) : isEditing ? (
                  <span className="bg-sky-100 text-sky-800 border border-sky-300 text-[11px] font-bold px-2 py-0.5 rounded">
                    வரைவு (Draft)
                  </span>
                ) : null}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                விவசாயி தேர்வு, காய் தரம் & எண்ணிக்கை, கொள்முதல் ரசீது செலவுகள் மற்றும் பட்டுவாடா பதிவு
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Locked Warning Banner if Submitted */}
        {isLocked && (
          <div className="mt-3 bg-rose-50 border border-rose-300 rounded-xl p-3 text-xs text-rose-800 flex items-center gap-2 font-medium">
            <Lock className="w-4 h-4 text-rose-600 shrink-0" />
            <span>
              இந்த பில் ஏற்கனவே சமர்ப்பிக்கப்பட்டு பூட்டப்பட்டுள்ளது (Submitted). இதில் மாற்றங்கள் செய்ய முடியாது. (This purchase entry has been submitted and cannot be edited.)
            </span>
          </div>
        )}

        <div className="mt-3.5 space-y-4">
          {/* Top Info Bar - Pure Tamil */}
          <div className="bg-[#f0fbf7]/80 border border-[#a7f3d0] rounded-2xl p-3 md:p-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4">
              {/* விவசாயி தேர்வு */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-800">
                    விவசாயி பெயர்
                  </label>
                  {!isLocked && (
                    <button
                      type="button"
                      onClick={() => setShowAddVendor(true)}
                      className="text-emerald-700 hover:text-emerald-800 font-bold hover:underline cursor-pointer text-xs flex items-center gap-0.5"
                    >
                      + புதியவர் சேர்க்க
                    </button>
                  )}
                </div>
                <select
                  disabled={isLocked}
                  value={vendorId}
                  onChange={(e) => handleVendorSelect(e.target.value)}
                  className={`w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 shadow-2xs focus:outline-none focus:ring-1 focus:ring-emerald-500 ${
                    isLocked ? 'bg-slate-50 cursor-not-allowed opacity-80' : 'hover:border-slate-300'
                  }`}
                >
                  {vendors.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.tamilName || v.name} ({v.village})
                    </option>
                  ))}
                </select>
              </div>

              {/* அறுவடை தேதி */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  அறுவடை தேதி
                </label>
                <div className="relative">
                  <input
                    type="date"
                    disabled={isLocked}
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className={`w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-semibold text-slate-800 shadow-2xs focus:outline-none focus:ring-1 focus:ring-emerald-500 ${
                      isLocked ? 'bg-slate-50 cursor-not-allowed opacity-80' : 'hover:border-slate-300'
                    }`}
                  />
                  <Calendar className="w-4 h-4 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
                </div>
              </div>

              {/* வண்டி / லாரி எண் */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  வண்டி / லாரி எண்
                </label>
                <input
                  type="text"
                  disabled={isLocked}
                  value={vehicleNo}
                  onChange={(e) => setVehicleNo(e.target.value)}
                  placeholder="TN 38 CB 4589"
                  className={`w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-800 shadow-2xs uppercase tracking-wider focus:outline-none focus:ring-1 focus:ring-emerald-500 ${
                    isLocked ? 'bg-slate-50 cursor-not-allowed opacity-80' : 'hover:border-slate-300'
                  }`}
                />
              </div>
            </div>
          </div>

          {/* Coconut Grade / Product Details Section - Pure Tamil */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs md:text-sm font-bold text-slate-900">
                இளநீர் வகை & எண்ணிக்கை விவரங்கள்
              </h3>
              {!isLocked && (
                <button
                  type="button"
                  onClick={handleAddLineItem}
                  className="px-3.5 py-1.5 bg-[#007a4d] hover:bg-[#006841] text-white rounded-lg text-xs font-semibold flex items-center gap-1 shadow-xs cursor-pointer transition-colors"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>+ வகை / தரம் சேர்க்க</span>
                </button>
              )}
            </div>

            {/* Matrix Table */}
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#f8fafc] text-[11px] font-bold text-slate-700 border-b border-slate-200">
                    <th className="py-2.5 px-3 w-36 text-center">எண்ணிக்கை (காய்)</th>
                    <th className="py-2.5 px-3.5">வகை / தரம்</th>
                    <th className="py-2.5 px-3 w-32 text-center">விலை / காய் (₹)</th>
                    <th className="py-2.5 px-3 w-32 text-right">தொகை (₹)</th>
                    {!isLocked && <th className="py-2.5 px-2 w-10 text-center"></th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {lineItems.map((item) => {
                    const lineAmt = (Number(item.count) || 0) * (Number(item.ratePerNut) || 0);
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                        {/* 1. Numbers / Quantity (Nuts) Input */}
                        <td className="py-2 px-3 text-center">
                          <input
                            type="number"
                            disabled={isLocked}
                            min="0"
                            value={item.count}
                            onFocus={(e) => e.target.select()}
                            onChange={(e) => handleUpdateLineItem(item.id, 'count', e.target.value)}
                            className={`w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-mono font-medium text-center text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-500 ${
                              isLocked ? 'bg-slate-50 cursor-not-allowed opacity-80' : 'hover:border-slate-300'
                            }`}
                          />
                        </td>

                        {/* 2. Grade Dropdown in Tamil */}
                        <td className="py-2 px-3.5">
                          <select
                            disabled={isLocked}
                            value={item.name}
                            onChange={(e) => handleGradeSelect(item.id, e.target.value)}
                            className={`w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500 ${
                              isLocked ? 'bg-slate-50 cursor-not-allowed opacity-80' : 'hover:border-slate-300 cursor-pointer'
                            }`}
                          >
                            {TAMIL_NUT_GRADES.map((g) => (
                              <option key={g.name} value={g.name}>
                                {g.name}
                              </option>
                            ))}
                          </select>
                        </td>

                        {/* 3. Rate / Nut (₹) Input */}
                        <td className="py-2 px-3 text-center">
                          <input
                            type="number"
                            disabled={isLocked}
                            step="0.5"
                            min="0"
                            value={item.ratePerNut}
                            onFocus={(e) => e.target.select()}
                            onChange={(e) => handleUpdateLineItem(item.id, 'ratePerNut', e.target.value)}
                            className={`w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-mono font-medium text-center text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-500 ${
                              isLocked ? 'bg-slate-50 cursor-not-allowed opacity-80' : 'hover:border-slate-300'
                            }`}
                          />
                        </td>

                        {/* 4. Total Amount (₹) */}
                        <td className="py-2 px-3 text-right font-bold text-slate-900 text-xs font-mono pr-2">
                          ₹{formatINR(lineAmt)}
                        </td>

                        {/* 5. Delete Action */}
                        {!isLocked && (
                          <td className="py-2 px-2 text-center">
                            {lineItems.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveLineItem(item.id)}
                                className="p-1 text-slate-300 hover:text-rose-500 rounded cursor-pointer transition-colors"
                                title="நீக்கு"
                              >
                                <Trash2 className="w-4 h-4 stroke-[1.75]" />
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* Total Banner with Mint Green Background */}
              <div className="bg-[#e6f7ef] px-4 py-2.5 border-t border-[#a7f3d0] flex items-center justify-between text-xs font-bold text-emerald-950">
                <div className="flex items-center gap-1.5">
                  <span>மொத்த காய்கள்:</span>
                  <strong className="text-emerald-950 font-extrabold text-xs">
                    {totalNuts.toLocaleString()} காய்
                  </strong>
                </div>
                <div className="flex items-center gap-1.5">
                  <span>மொத்த மதிப்பு:</span>
                  <strong className="text-emerald-950 font-extrabold text-xs">
                    ₹{formatINR(grossAmount)}
                  </strong>
                </div>
              </div>
            </div>
          </div>

          {/* PREVIOUS PENDING & ADVANCE BANNER */}
          <div className="bg-amber-50/90 border border-amber-300 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-2xs">
            <div className="flex items-start sm:items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-amber-800 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs">
                <Wallet className="w-4 h-4" />
              </div>
              <div>
                <div className="font-extrabold text-amber-950 flex items-center gap-2 flex-wrap">
                  <span>விவசாயி முந்தைய நிலுவை & முன்பணம் (Previous Pending & Advance):</span>
                  <span className="font-mono text-amber-900 bg-white px-2 py-0.5 rounded border border-amber-300 font-bold">
                    {selectedVendor?.tamilName || selectedVendor?.name}
                  </span>
                </div>
                <div className="text-[11px] text-amber-800 font-medium flex items-center gap-2 flex-wrap mt-0.5">
                  <span>முந்தைய பில் நிலுவை: <strong>₹{formatINR(currentVendorLedger.pendingBillDues)}</strong></span>
                  <span>·</span>
                  <span>வழங்கப்பட்ட முன்பணம்: <strong>₹{formatINR(currentVendorLedger.activeAdvances)}</strong></span>
                  <span>·</span>
                  <span>மொத்த முந்தைய பாக்கி: <strong className="text-amber-950 font-extrabold">₹{formatINR(currentVendorLedger.totalNetPreviousDue)}</strong></span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-center">
              {!isLocked && (
                <button
                  type="button"
                  onClick={handleSyncPreviousLedger}
                  className="px-2.5 py-1 bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                  title="முந்தைய பேரேடு நிலுவையை மீண்டும் கணக்கிட்டு பில்லில் சேர்க்கவும்"
                >
                  <RotateCcw className="w-3 h-3 text-amber-700" />
                  <span>தானாக நிரப்புக (Sync)</span>
                </button>
              )}
              <span className="text-[11px] font-mono font-extrabold text-amber-900 bg-amber-200/80 px-2.5 py-1 rounded-lg border border-amber-300">
                முன்பாக்கி: ₹{formatINR(munBaaki)}
              </span>
            </div>
          </div>

          {/* LOWER SECTION: EXACT MATCH TO THE PAPER BILL FROM USER IMAGE */}
          <div className="bg-white border-2 border-emerald-600 rounded-2xl p-4 md:p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between border-b border-emerald-200 pb-2">
              <span className="font-bold text-xs md:text-sm text-emerald-900 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600"></span>
                கொள்முதல் ரசீது & கணக்கு விவரம் (கழிவுகள் மற்றும் பட்டுவாடா)
              </span>
              <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                மண்டி ரசீது எண்: {initialEntry?.invoiceNo || nextInvoiceNo}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 pt-1">
              {/* LEFT COLUMN: Exactly matching image */}
              <div className="space-y-2.5 text-xs">
                {/* 1. வாடகை */}
                <div className="flex items-center justify-between gap-3">
                  <label className="font-bold text-slate-800 text-xs w-28 shrink-0">
                    வாடகை
                  </label>
                  <div className="relative flex-1 max-w-[200px]">
                    <span className="absolute left-3 top-2 text-slate-400 font-mono text-xs">₹</span>
                    <input
                      type="number"
                      disabled={isLocked}
                      value={vadagai}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => setVadagai(Number(e.target.value) || 0)}
                      className={`w-full bg-[#f8fafc] border border-emerald-600/70 rounded-lg pl-7 pr-3 py-1.5 text-xs font-mono font-bold text-slate-900 text-right focus:outline-none ${
                        isLocked ? 'bg-slate-50 cursor-not-allowed opacity-80' : 'focus:border-emerald-600 focus:bg-white'
                      }`}
                    />
                  </div>
                </div>

                {/* 2. கையில் */}
                <div className="flex items-center justify-between gap-3">
                  <label className="font-bold text-slate-800 text-xs w-28 shrink-0">
                    கையில்
                  </label>
                  <div className="relative flex-1 max-w-[200px]">
                    <span className="absolute left-3 top-2 text-slate-400 font-mono text-xs">₹</span>
                    <input
                      type="number"
                      disabled={isLocked}
                      value={kaiyil}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => setKaiyil(Number(e.target.value) || 0)}
                      className={`w-full bg-[#f8fafc] border border-emerald-600/70 rounded-lg pl-7 pr-3 py-1.5 text-xs font-mono font-bold text-slate-900 text-right focus:outline-none ${
                        isLocked ? 'bg-slate-50 cursor-not-allowed opacity-80' : 'focus:border-emerald-600 focus:bg-white'
                      }`}
                    />
                  </div>
                </div>

                {/* 3. கமிஷன் (% மற்றும் கணக்கிடப்படும் தொகை) */}
                <div className="flex items-center justify-between gap-2">
                  <label className="font-bold text-slate-800 text-xs w-24 shrink-0">
                    கமிஷன்
                  </label>
                  <div className="flex items-center gap-1.5 flex-1 max-w-[210px] justify-end">
                    {/* % உள்ளீட்டுப் புலம் */}
                    <div className="relative w-20 shrink-0">
                      <input
                        type="number"
                        disabled={isLocked}
                        step="0.5"
                        min="0"
                        max="100"
                        value={commissionPercent}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => handleCommissionPercentChange(e.target.value)}
                        placeholder="10"
                        title="கமிஷன் விழுக்காடு (%)"
                        className={`w-full bg-[#f8fafc] border border-emerald-600/70 rounded-lg pl-2 pr-5 py-1.5 text-xs font-mono font-bold text-slate-900 text-right focus:outline-none ${
                          isLocked ? 'bg-slate-50 cursor-not-allowed opacity-80' : 'focus:border-emerald-600 focus:bg-white'
                        }`}
                      />
                      <span className="absolute right-2 top-1.5 text-emerald-800 font-bold text-xs pointer-events-none">
                        %
                      </span>
                    </div>

                    <span className="text-slate-400 font-bold text-xs">=</span>

                    {/* ₹ தொகை உள்ளீட்டுப் புலம் */}
                    <div className="relative flex-1">
                      <span className="absolute left-2.5 top-1.5 text-slate-400 font-mono text-xs">₹</span>
                      <input
                        type="number"
                        disabled={isLocked}
                        value={commissionAmount}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => handleCommissionAmountChange(e.target.value)}
                        title="மொத்த விற்பனை மதிப்பில் இருந்து கணக்கிடப்பட்ட கமிஷன் தொகை"
                        className={`w-full bg-[#f8fafc] border border-emerald-600/70 rounded-lg pl-6 pr-2.5 py-1.5 text-xs font-mono font-bold text-slate-900 text-right focus:outline-none ${
                          isLocked ? 'bg-slate-50 cursor-not-allowed opacity-80' : 'focus:border-emerald-600 focus:bg-white'
                        }`}
                      />
                    </div>
                  </div>
                </div>

                {/* 4. இறக்கு கூலி */}
                <div className="flex items-center justify-between gap-3">
                  <label className="font-bold text-slate-800 text-xs w-28 shrink-0">
                    இறக்கு கூலி
                  </label>
                  <div className="relative flex-1 max-w-[200px]">
                    <span className="absolute left-3 top-2 text-slate-400 font-mono text-xs">₹</span>
                    <input
                      type="number"
                      disabled={isLocked}
                      value={irakkuKooli}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => setIrakkuKooli(Number(e.target.value) || 0)}
                      className={`w-full bg-[#f8fafc] border border-emerald-600/70 rounded-lg pl-7 pr-3 py-1.5 text-xs font-mono font-bold text-slate-900 text-right focus:outline-none ${
                        isLocked ? 'bg-slate-50 cursor-not-allowed opacity-80' : 'focus:border-emerald-600 focus:bg-white'
                      }`}
                    />
                  </div>
                </div>

                {/* 5. மேல்படி */}
                <div className="flex items-center justify-between gap-3">
                  <label className="font-bold text-slate-800 text-xs w-28 shrink-0">
                    மேல்படி
                  </label>
                  <div className="relative flex-1 max-w-[200px]">
                    <span className="absolute left-3 top-2 text-slate-400 font-mono text-xs">₹</span>
                    <input
                      type="number"
                      disabled={isLocked}
                      value={melpadi}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => setMelpadi(Number(e.target.value) || 0)}
                      className={`w-full bg-[#f8fafc] border border-emerald-600/70 rounded-lg pl-7 pr-3 py-1.5 text-xs font-mono font-bold text-slate-900 text-right focus:outline-none ${
                        isLocked ? 'bg-slate-50 cursor-not-allowed opacity-80' : 'focus:border-emerald-600 focus:bg-white'
                      }`}
                    />
                  </div>
                </div>

                {/* 6. மொத்த செலவு (Left Column Total) */}
                <div className="flex items-center justify-between gap-3 pt-2 border-t border-emerald-300">
                  <label className="font-extrabold text-rose-800 text-xs w-28 shrink-0">
                    மொத்த செலவு
                  </label>
                  <div className="relative flex-1 max-w-[200px]">
                    <div className="w-full bg-rose-50 border border-rose-400 rounded-lg px-3 py-1.5 text-xs font-mono font-extrabold text-rose-700 text-right">
                      ₹{formatINR(motthaSelavu)}
                    </div>
                  </div>
                </div>

                {/* கை : 40000 / குறிப்பு */}
                <div className="flex items-center justify-between gap-3 pt-1">
                  <label className="font-semibold text-slate-600 text-xs w-28 shrink-0">
                    கை / குறிப்பு
                  </label>
                  <input
                    type="text"
                    disabled={isLocked}
                    value={kaiKurippu}
                    onChange={(e) => setKaiKurippu(e.target.value)}
                    placeholder="கை : 40000"
                    className={`flex-1 max-w-[200px] bg-white border border-slate-200 rounded-lg px-3 py-1 text-xs text-slate-800 ${
                      isLocked ? 'bg-slate-50 cursor-not-allowed opacity-80' : ''
                    }`}
                  />
                </div>
              </div>

              {/* RIGHT COLUMN: Exactly matching image */}
              <div className="space-y-2.5 text-xs">
                {/* 1. மொத்த செலவு */}
                <div className="flex items-center justify-between gap-3">
                  <label className="font-bold text-slate-800 text-xs w-32 shrink-0">
                    மொத்த செலவு
                  </label>
                  <div className="w-full max-w-[200px] bg-[#f8fafc] border border-emerald-600/70 rounded-lg px-3 py-1.5 text-xs font-mono font-bold text-slate-900 text-right">
                    ₹{formatINR(motthaSelavu)}
                  </div>
                </div>

                {/* 2. மீதம் */}
                <div className="flex items-center justify-between gap-3">
                  <label className="font-bold text-slate-800 text-xs w-32 shrink-0">
                    மீதம்
                  </label>
                  <div className="w-full max-w-[200px] bg-emerald-50 border border-emerald-600 rounded-lg px-3 py-1.5 text-xs font-mono font-extrabold text-emerald-900 text-right">
                    ₹{formatINR(meetham)}
                  </div>
                </div>

                {/* 3. முன் இருப்பு */}
                <div className="flex items-center justify-between gap-3">
                  <label className="font-bold text-slate-800 text-xs w-32 shrink-0">
                    முன் இருப்பு
                  </label>
                  <div className="relative flex-1 max-w-[200px]">
                    <span className="absolute left-3 top-2 text-slate-400 font-mono text-xs">₹</span>
                    <input
                      type="number"
                      disabled={isLocked}
                      value={munIruppu}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => setMunIruppu(Number(e.target.value) || 0)}
                      className={`w-full bg-[#f8fafc] border border-emerald-600/70 rounded-lg pl-7 pr-3 py-1.5 text-xs font-mono font-bold text-slate-900 text-right focus:outline-none ${
                        isLocked ? 'bg-slate-50 cursor-not-allowed opacity-80' : 'focus:border-emerald-600 focus:bg-white'
                      }`}
                    />
                  </div>
                </div>

                {/* 4. முன்பாக்கி */}
                <div className="flex items-center justify-between gap-3">
                  <label className="font-bold text-slate-800 text-xs w-32 shrink-0">
                    முன்பாக்கி
                  </label>
                  <div className="relative flex-1 max-w-[200px]">
                    <span className="absolute left-3 top-2 text-slate-400 font-mono text-xs">₹</span>
                    <input
                      type="number"
                      disabled={isLocked}
                      value={munBaaki}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => setMunBaaki(Number(e.target.value) || 0)}
                      className={`w-full bg-[#f8fafc] border border-emerald-600/70 rounded-lg pl-7 pr-3 py-1.5 text-xs font-mono font-bold text-slate-900 text-right focus:outline-none ${
                        isLocked ? 'bg-slate-50 cursor-not-allowed opacity-80' : 'focus:border-emerald-600 focus:bg-white'
                      }`}
                    />
                  </div>
                </div>

                {/* 5. மீதம் / இருப்பு */}
                <div className="flex items-center justify-between gap-3 pt-1 border-t border-emerald-200">
                  <label className="font-extrabold text-emerald-950 text-xs w-32 shrink-0">
                    மீதம் / இருப்பு
                  </label>
                  <div className="w-full max-w-[200px] bg-emerald-100 border-2 border-emerald-700 rounded-lg px-3 py-1.5 text-sm font-mono font-extrabold text-emerald-950 text-right">
                    ₹{formatINR(meethamIruppu)}
                  </div>
                </div>

                {/* 6. தேதி - வரவு */}
                <div className="flex items-center justify-between gap-3">
                  <label className="font-bold text-slate-800 text-xs w-32 shrink-0">
                    தேதி - வரவு
                  </label>
                  <div className="relative flex-1 max-w-[200px]">
                    <span className="absolute left-3 top-2 text-slate-400 font-mono text-xs">₹</span>
                    <input
                      type="number"
                      disabled={isLocked}
                      value={thethiVaravu}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => setThethiVaravu(Number(e.target.value) || 0)}
                      placeholder="செலுத்திய தொகை"
                      className={`w-full bg-amber-50 border-2 border-amber-500 rounded-lg pl-7 pr-3 py-1.5 text-xs font-mono font-extrabold text-amber-950 text-right focus:outline-none ${
                        isLocked ? 'bg-slate-50 border-slate-300 cursor-not-allowed opacity-80' : 'focus:border-amber-600'
                      }`}
                    />
                  </div>
                </div>

                {/* 7. பாக்கி / இருப்பு */}
                <div className="flex items-center justify-between gap-3">
                  <label className="font-bold text-slate-800 text-xs w-32 shrink-0">
                    பாக்கி / இருப்பு
                  </label>
                  <div className={`w-full max-w-[200px] rounded-lg px-3 py-1.5 text-xs font-mono font-extrabold text-right border ${bakkiIruppu > 0 ? 'bg-rose-50 border-rose-400 text-rose-700' : 'bg-emerald-50 border-emerald-400 text-emerald-800'}`}>
                    ₹{formatINR(bakkiIruppu)}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Actions: Cancel, Save, Submit */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-100">
            <div className="text-[11px] text-slate-500 font-medium w-full sm:w-auto text-center sm:text-left">
              {isLocked ? (
                <span className="text-rose-600 font-bold flex items-center justify-center sm:justify-start gap-1">
                  <Lock className="w-3.5 h-3.5" /> சமர்ப்பிக்கப்பட்ட பில் - திருத்த முடியாது (Submitted & Locked)
                </span>
              ) : (
                <span>
                  💡 <strong className="text-sky-800">சேமிக்க (Save)</strong>: வரைவாக சேமிக்கப்படும், பின்னர் திருத்தலாம். <br className="hidden md:inline" />
                  <strong className="text-emerald-800">சமர்ப்பிக்க (Submit)</strong>: சமர்ப்பிக்கப்பட்ட பின் திருத்த முடியாது.
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              {/* Cancel button */}
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer transition-colors"
              >
                {isLocked ? 'மூடுக (Close)' : 'ரத்து செய்க (Cancel)'}
              </button>

              {!isLocked && (
                <>
                  {/* Save button (Draft - can be edited) */}
                  <button
                    type="button"
                    onClick={() => handleAction('DRAFT')}
                    className="px-4 py-2.5 bg-sky-700 hover:bg-sky-800 text-white rounded-xl text-xs font-bold cursor-pointer shadow-xs flex items-center gap-1.5 transition-colors"
                    title="வரைவாக சேமிக்கவும் (பின்னர் திருத்தலாம்)"
                  >
                    <Save className="w-4 h-4 stroke-[2.2]" />
                    <span>சேமிக்க (Save)</span>
                  </button>

                  {/* Submit button (Final - cannot be edited) */}
                  <button
                    type="button"
                    onClick={() => handleAction('SUBMITTED')}
                    className="px-5 py-2.5 bg-[#007a4d] hover:bg-[#006841] text-white rounded-xl text-xs font-bold cursor-pointer shadow-sm flex items-center gap-1.5 transition-colors"
                    title="சமர்ப்பிக்கவும் (சமர்ப்பித்த பின் திருத்த முடியாது)"
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                    <span>சமர்ப்பிக்க (Submit)</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Quick Add Vendor Modal - Pure Tamil */}
        {showAddVendor && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-2xs flex items-center justify-center z-60 p-4 font-['Noto_Sans_Tamil',sans-serif]">
            <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-slate-200">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 mb-3">
                <h3 className="text-sm font-bold text-slate-900">
                  + புதிய விவசாயி சேர்க்க
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddVendor(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-md"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    விவசாயி பெயர் *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="எ.கா. கே. ராமசாமி கவுண்டர்"
                    value={newVendorName}
                    onChange={(e) => setNewVendorName(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-emerald-500 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    கிராமம் / தோட்டம்
                  </label>
                  <input
                    type="text"
                    placeholder="எ.கா. ஆனைமலை, பொள்ளாச்சி"
                    value={newVendorVillage}
                    onChange={(e) => setNewVendorVillage(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-emerald-500 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    கைபேசி எண்
                  </label>
                  <input
                    type="tel"
                    placeholder="எ.கா. 98422 12345"
                    value={newVendorPhone}
                    onChange={(e) => setNewVendorPhone(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-emerald-500 font-medium"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddVendor(false)}
                    className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg font-medium"
                  >
                    ரத்து செய்க
                  </button>
                  <button
                    type="button"
                    onClick={handleQuickAddVendorSubmit}
                    className="px-4 py-1.5 text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg shadow-xs"
                  >
                    விவசாயி சேர்க்க
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
