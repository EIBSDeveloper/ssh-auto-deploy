import React from 'react';
import { X, Printer } from 'lucide-react';
import { PurchaseEntry, MandiSettings } from '../types';

interface PurchaseSlipModalProps {
  purchase: PurchaseEntry | null;
  settings: MandiSettings;
  onClose: () => void;
}

export const PurchaseSlipModal: React.FC<PurchaseSlipModalProps> = ({
  purchase,
  settings,
  onClose,
}) => {
  if (!purchase) return null;

  const handlePrint = () => {
    window.print();
  };

  const formatINR = (val: number): string => {
    return Math.round(val || 0).toLocaleString('en-IN');
  };

  const vadagai = purchase.rentVadagai ?? 5000;
  const kaiyil = purchase.inHandKaiyil ?? purchase.advanceDeduction ?? 0;
  const commission = purchase.commissionAmount ?? 0;
  const irakkuKooli = purchase.irakkuKooli ?? purchase.loadingDeduction ?? 700;
  const melpadi = purchase.melpadi ?? 100;
  const motthaSelavu = vadagai + kaiyil + commission + irakkuKooli + melpadi;

  const meetham = Math.max(0, purchase.grossAmount - motthaSelavu);
  const munIruppu = purchase.munIruppu ?? 0;
  const munBaaki = purchase.munBaaki ?? 0;
  const meethamIruppu = Math.max(0, meetham + munIruppu - munBaaki);
  const varavu = purchase.paidAmount ?? 0;
  const bakkiIruppu = Math.max(0, meethamIruppu - varavu);

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-3 md:p-6 overflow-y-auto font-['Noto_Sans_Tamil',sans-serif]">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-5 md:p-6 shadow-2xl border border-slate-200 relative my-6">
        {/* Top Controls - Tamil Only */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 print:hidden">
          <div className="flex items-center gap-2">
            <span className="bg-emerald-100 text-emerald-900 text-xs font-bold px-3 py-1 rounded-full">
              கொள்முதல் ரசீது எண்: {purchase.invoiceNo}
            </span>
            <span
              className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                purchase.status === 'PAID'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                  : 'bg-amber-50 text-amber-800 border border-amber-300'
              }`}
            >
              {purchase.status === 'PAID' ? 'பட்டுவாடா முடிந்தது' : 'நிலுவை உள்ளது'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="bg-[#007a4d] hover:bg-[#006841] text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>ரசீது அச்சிடுக</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Slip Content */}
        <div className="mt-4 border-2 border-emerald-700 rounded-xl p-5 bg-[#fdfffe] text-slate-900 shadow-xs">
          {/* Slip Header */}
          <div className="text-center pb-3 border-b-2 border-emerald-800">
            <div className="inline-flex items-center justify-center gap-2 mb-1">
              <div className="w-8 h-8 rounded-full bg-emerald-700 text-white flex items-center justify-center font-bold text-sm">
                சி
              </div>
              <h1 className="text-xl font-extrabold text-emerald-950">
                {settings.tamilMandiName || 'சிவா இளநீர் கமிஷன் மண்டி'}
              </h1>
            </div>
            <p className="text-xs text-slate-600 font-medium">
              {settings.address} · கைபேசி: {settings.phone}
            </p>
            <div className="mt-1 flex items-center justify-center gap-2 text-[11px] text-emerald-800 font-bold">
              <span>மண்டி பதிவு எண்: PLY-CMD-042/2026</span>
              <span>·</span>
              <span>இளநீர் கொள்முதல் பட்டுவாடா பில்</span>
            </div>
          </div>

          {/* Meta Details Row */}
          <div className="grid grid-cols-2 gap-4 py-3 border-b border-slate-200 text-xs">
            <div>
              <div className="text-slate-500 text-[11px] font-semibold">விவசாயி பெயர்:</div>
              <div className="font-bold text-slate-900 text-sm">
                {purchase.vendorName}
              </div>
              <div className="text-slate-600 mt-0.5">
                தோட்டம் / ஊர்: {purchase.vendorLocation}
              </div>
              {purchase.vendorPhone && (
                <div className="text-slate-500 font-mono text-[11px]">கைபேசி: {purchase.vendorPhone}</div>
              )}
            </div>

            <div className="text-right">
              <div className="text-slate-500 text-[11px] font-semibold">ரசீது எண்:</div>
              <div className="font-bold font-mono text-emerald-800 text-sm">
                {purchase.invoiceNo}
              </div>
              <div className="text-slate-600 font-mono text-xs mt-0.5">
                தேதி: {purchase.date}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                கொள்முதல் வகை: <strong className="text-slate-800">தோட்ட வெட்டு</strong>
              </div>
            </div>
          </div>

          {/* Itemized Nuts Table */}
          <div className="my-3">
            <table className="w-full text-xs text-left border-collapse border border-slate-300">
              <thead className="bg-[#f0fbf7] font-bold text-slate-800">
                <tr>
                  <th className="p-2 border border-slate-300 text-center font-mono w-28">எண்ணிக்கை (காய்)</th>
                  <th className="p-2 border border-slate-300">இளநீர் வகை / தரம்</th>
                  <th className="p-2 border border-slate-300 text-right font-mono w-28">விலை / காய் (₹)</th>
                  <th className="p-2 border border-slate-300 text-right font-mono w-32">தொகை (₹)</th>
                </tr>
              </thead>
              <tbody>
                {purchase.grades && purchase.grades.length > 0 ? (
                  purchase.grades.map((grade) => (
                    <tr key={grade.id} className="border-b border-slate-200">
                      <td className="p-2 border border-slate-300 text-center font-mono">{grade.count.toLocaleString()}</td>
                      <td className="p-2 border border-slate-300 font-medium">{grade.name}</td>
                      <td className="p-2 border border-slate-300 text-right font-mono">₹{grade.ratePerNut}</td>
                      <td className="p-2 border border-slate-300 text-right font-mono font-bold">₹{grade.amount.toLocaleString()}</td>
                    </tr>
                  ))
                ) : (
                  <tr className="border-b border-slate-200">
                    <td className="p-2 border border-slate-300 text-center font-mono font-bold">
                      {purchase.totalNutsCount.toLocaleString()}
                    </td>
                    <td className="p-2 border border-slate-300 font-medium">
                      பொள்ளாச்சி இளநீர் காய்
                    </td>
                    <td className="p-2 border border-slate-300 text-right font-mono">
                      ₹{(purchase.grossAmount / (purchase.totalNutsCount || 1)).toFixed(2)}
                    </td>
                    <td className="p-2 border border-slate-300 text-right font-mono font-bold">
                      ₹{formatINR(purchase.grossAmount)}
                    </td>
                  </tr>
                )}
                <tr className="bg-emerald-50 font-bold border-t border-slate-300">
                  <td className="p-2 border border-slate-300 text-center font-mono text-emerald-950">
                    {purchase.totalNutsCount.toLocaleString()} காய்
                  </td>
                  <td className="p-2 border border-slate-300 text-emerald-950">மொத்த காய்கள்</td>
                  <td className="p-2 border border-slate-300 text-right font-mono"></td>
                  <td className="p-2 border border-slate-300 text-right font-mono text-emerald-950 font-extrabold">
                    ₹{formatINR(purchase.grossAmount)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* EXACT TWO-COLUMN BILL LAYOUT FROM USER IMAGE */}
          <div className="border-2 border-emerald-700 rounded-lg p-3 bg-white">
            <div className="grid grid-cols-2 gap-4 text-xs font-mono">
              {/* Left Column */}
              <div className="space-y-1.5 border-r border-emerald-300 pr-3">
                <div className="flex justify-between items-center py-0.5 border-b border-emerald-100">
                  <span className="font-bold text-slate-800 font-sans">வாடகை</span>
                  <span className="font-bold text-slate-900">₹{formatINR(vadagai)}</span>
                </div>
                <div className="flex justify-between items-center py-0.5 border-b border-emerald-100">
                  <span className="font-bold text-slate-800 font-sans">கையில்</span>
                  <span className="font-bold text-slate-900">{kaiyil > 0 ? `₹${formatINR(kaiyil)}` : '—'}</span>
                </div>
                <div className="flex justify-between items-center py-0.5 border-b border-emerald-100">
                  <span className="font-bold text-slate-800 font-sans">கமிஷன்</span>
                  <span className="font-bold text-slate-900">₹{formatINR(commission)}</span>
                </div>
                <div className="flex justify-between items-center py-0.5 border-b border-emerald-100">
                  <span className="font-bold text-slate-800 font-sans">இறக்கு கூலி</span>
                  <span className="font-bold text-slate-900">₹{formatINR(irakkuKooli)}</span>
                </div>
                <div className="flex justify-between items-center py-0.5 border-b border-emerald-100">
                  <span className="font-bold text-slate-800 font-sans">மேல்படி</span>
                  <span className="font-bold text-slate-900">₹{formatINR(melpadi)}</span>
                </div>
                <div className="flex justify-between items-center pt-1.5 font-extrabold text-rose-700 border-t border-emerald-300 font-sans">
                  <span>மொத்த செலவு</span>
                  <span className="font-mono">₹{formatINR(motthaSelavu)}</span>
                </div>
              </div>

              {/* Right Column */}
              <div className="space-y-1.5 pl-1">
                <div className="flex justify-between items-center py-0.5 border-b border-emerald-100">
                  <span className="font-bold text-slate-800 font-sans">மொத்த செலவு</span>
                  <span className="font-bold text-slate-900">₹{formatINR(motthaSelavu)}</span>
                </div>
                <div className="flex justify-between items-center py-0.5 border-b border-emerald-100">
                  <span className="font-bold text-slate-800 font-sans">மீதம்</span>
                  <span className="font-bold text-emerald-800">₹{formatINR(meetham)}</span>
                </div>
                <div className="flex justify-between items-center py-0.5 border-b border-emerald-100">
                  <span className="font-bold text-slate-800 font-sans">முன் இருப்பு</span>
                  <span className="font-bold text-slate-700">{munIruppu > 0 ? `₹${formatINR(munIruppu)}` : '—'}</span>
                </div>
                <div className="flex justify-between items-center py-0.5 border-b border-emerald-100">
                  <span className="font-bold text-slate-800 font-sans">முன்பாக்கி</span>
                  <span className="font-bold text-slate-700">{munBaaki > 0 ? `₹${formatINR(munBaaki)}` : '—'}</span>
                </div>
                <div className="flex justify-between items-center pt-1 font-extrabold text-emerald-950 border-t border-emerald-300 font-sans">
                  <span>மீதம் / இருப்பு</span>
                  <span className="font-mono text-sm text-emerald-900">₹{formatINR(meethamIruppu)}</span>
                </div>
                <div className="flex justify-between items-center py-0.5 font-bold text-slate-800 font-sans">
                  <span>தேதி - வரவு</span>
                  <span className="font-mono text-emerald-800">₹{formatINR(varavu)}</span>
                </div>
                <div className="flex justify-between items-center py-0.5 font-extrabold font-sans border-t border-slate-200">
                  <span className="text-slate-800">பாக்கி / இருப்பு</span>
                  <span className={`font-mono ${bakkiIruppu > 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                    ₹{formatINR(bakkiIruppu)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Note if any */}
          {purchase.notes && (
            <div className="mt-2.5 text-[11px] text-slate-600 bg-slate-50 p-2 border border-slate-200 rounded font-medium">
              குறிப்பு: {purchase.notes}
            </div>
          )}

          {/* Signatures */}
          <div className="grid grid-cols-2 gap-8 mt-6 pt-4 border-t border-slate-300 text-xs text-center">
            <div>
              <div className="h-8 border-b border-dashed border-slate-400 mb-1"></div>
              <div className="font-bold text-slate-800">விவசாயி கையொப்பம்</div>
            </div>

            <div>
              <div className="h-8 border-b border-dashed border-slate-400 mb-1"></div>
              <div className="font-bold text-slate-800">மண்டி உரிமையாளர் கையொப்பம்</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
