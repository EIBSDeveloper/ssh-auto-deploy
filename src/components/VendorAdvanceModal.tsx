import React, { useState } from 'react';
import {
  X,
  Wallet,
  Calendar,
  Building2,
  CreditCard,
  FileText,
  AlertCircle,
  CheckCircle2,
  DollarSign,
  ArrowRight,
} from 'lucide-react';
import { Vendor, VendorAdvance, PurchaseEntry } from '../types';

interface VendorAdvanceModalProps {
  vendors: Vendor[];
  purchases: PurchaseEntry[];
  vendorAdvances: VendorAdvance[];
  initialVendorId?: string;
  onClose: () => void;
  onSaveAdvance: (advance: Omit<VendorAdvance, 'id' | 'advanceNo' | 'createdAt'>) => void;
}

export const VendorAdvanceModal: React.FC<VendorAdvanceModalProps> = ({
  vendors,
  purchases,
  vendorAdvances,
  initialVendorId,
  onClose,
  onSaveAdvance,
}) => {
  const [vendorId, setVendorId] = useState<string>(
    initialVendorId && vendors.some((v) => v.id === initialVendorId)
      ? initialVendorId
      : vendors[0]?.id || ''
  );
  const [date, setDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [amount, setAmount] = useState<string>('25000');
  const [paymentMode, setPaymentMode] = useState<'CASH' | 'NEFT' | 'UPI' | 'CHEQUE'>('CASH');
  const [referenceNo, setReferenceNo] = useState<string>('');
  const [notes, setNotes] = useState<string>('தோப்பு பராமரிப்பு & இளநீர் வெட்டு முன்பணம்');

  const selectedVendor = vendors.find((v) => v.id === vendorId) || vendors[0];

  // Calculate current historical ledger position for this vendor
  const vendorPurchases = purchases.filter((p) => p.vendorId === vendorId);
  const currentPendingBillDues = vendorPurchases.reduce((sum, p) => sum + (p.pendingAmount || 0), 0);
  const currentExistingAdvances = vendorAdvances
    .filter((a) => a.vendorId === vendorId)
    .reduce((sum, a) => sum + (a.amount || 0), 0);

  const numericAmount = Number(amount) || 0;
  const newProjectedAdvance = currentExistingAdvances + numericAmount;

  const formatINR = (val: number): string => {
    return `₹${Math.round(val).toLocaleString('en-IN')}`;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vendorId || numericAmount <= 0) return;

    onSaveAdvance({
      vendorId,
      vendorName: selectedVendor?.name || '',
      vendorVillage: selectedVendor?.village || '',
      date,
      amount: numericAmount,
      paymentMode,
      referenceNo: referenceNo.trim() || `${paymentMode}-${Math.floor(100000 + Math.random() * 900000)}`,
      notes: notes.trim(),
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150 my-6">
        {/* Modal Header */}
        <div className="bg-amber-900 text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center text-amber-200 shadow-2xs">
              <Wallet className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold font-['Noto_Sans_Tamil',sans-serif] tracking-tight">
                விவசாயிக்கு முன்பணம் வழங்கல் (Vendor Advance)
              </h2>
              <p className="text-xs text-amber-200/90 font-['Noto_Sans_Tamil',sans-serif]">
                மண்டி நிர்வாகம் சார்பில் விவசாயிக்கு வழங்கப்படும் முன்பணம் மற்றும் பேரேடு பதிவு
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
            title="மூடுக (Close)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 font-['Noto_Sans_Tamil',sans-serif]">
          {/* Vendor Selection */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              விவசாயி தேர்வு (Select Coconut Farmer / Vendor) <span className="text-rose-500">*</span>
            </label>
            <select
              value={vendorId}
              onChange={(e) => setVendorId(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600"
              required
            >
              {vendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.tamilName ? `${v.tamilName} (${v.name})` : v.name} — {v.village} ({v.phone})
                </option>
              ))}
            </select>
          </div>

          {/* Current Ledger Summary Pill Card */}
          {selectedVendor && (
            <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3 text-xs space-y-2">
              <div className="flex items-center justify-between text-amber-950 font-bold border-b border-amber-200/60 pb-1.5">
                <span>விவசாயி தற்போதைய கணக்கு விவரம்:</span>
                <span className="font-mono text-slate-700">{selectedVendor.village}</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
                <div className="bg-white/80 p-2 rounded-lg border border-amber-100">
                  <span className="text-slate-500 block">முந்தைய பில் நிலுவை</span>
                  <span className="font-mono font-bold text-rose-700 text-xs">
                    {formatINR(currentPendingBillDues)}
                  </span>
                </div>
                <div className="bg-white/80 p-2 rounded-lg border border-amber-100">
                  <span className="text-slate-500 block">முன்பணம் இருப்பு</span>
                  <span className="font-mono font-bold text-amber-800 text-xs">
                    {formatINR(currentExistingAdvances)}
                  </span>
                </div>
                <div className="bg-white/80 p-2 rounded-lg border border-amber-100 col-span-2 sm:col-span-1">
                  <span className="text-slate-500 block">புதிய முன்பணத்திற்குப் பின்</span>
                  <span className="font-mono font-extrabold text-emerald-800 text-xs">
                    {formatINR(newProjectedAdvance)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Amount & Date in 2 columns */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                வழங்கப்படும் முன்பணத் தொகை (Advance Amount ₹) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-xs">
                  ₹
                </span>
                <input
                  type="number"
                  min="1"
                  step="100"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="25000"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-8 pr-3 py-2 text-sm font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                வழங்கிய தேதி (Disbursement Date) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600 cursor-pointer"
                  required
                />
              </div>
            </div>
          </div>

          {/* Payment Mode Selection */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              பட்டுவாடா முறை (Payment Mode)
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[
                { id: 'CASH', label: 'CASH / ரொக்கம்' },
                { id: 'UPI', label: 'UPI / ஜி-பே' },
                { id: 'NEFT', label: 'NEFT / வங்கி' },
                { id: 'CHEQUE', label: 'காசோலை' },
              ].map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setPaymentMode(mode.id as any)}
                  className={`py-2 px-2 rounded-xl text-center text-xs font-bold transition-all cursor-pointer border ${
                    paymentMode === mode.id
                      ? 'bg-amber-800 text-white border-amber-900 shadow-2xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          {/* Reference No & Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                பரிவர்த்தனை குறிப்பு / எண் (Ref / UTR / Cheque No.)
              </label>
              <input
                type="text"
                value={referenceNo}
                onChange={(e) => setReferenceNo(e.target.value)}
                placeholder="எ.கா: UPI-984421 அல்லது ரொக்கம்"
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                முன்பணக் குறிப்பு / நோட்ஸ் (Purpose / Reason)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="தோப்பு முன்பணம் / அறுவடை முன்பணம்"
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600"
              />
            </div>
          </div>

          {/* Notice info */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-600 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              இந்த முன்பணம் விவசாயியின் பேரேட்டில் பற்று (Debit) வைக்கப்படும். அடுத்த முறை புதிய கொள்முதல் பில் தயாரிக்கும் போது இந்தத் தொகை தானாகவே முந்தைய இருப்பாக கணக்கிடப்படும்.
            </span>
          </div>

          {/* Modal Actions */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 text-slate-700 hover:bg-slate-100 rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              ரத்து செய்க (Cancel)
            </button>
            <button
              type="submit"
              disabled={numericAmount <= 0}
              className="px-5 py-2 bg-amber-800 hover:bg-amber-900 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>முன்பணத்தை பதிவு செய்க (Save Advance)</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
