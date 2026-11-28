import React, { useState } from 'react';
import { X, Wallet, Check, AlertCircle } from 'lucide-react';
import { PurchaseEntry, Vendor } from '../types';

interface SettlePaymentModalProps {
  purchase?: PurchaseEntry | null;
  pendingPurchases: PurchaseEntry[];
  onClose: () => void;
  onConfirmSettlement: (
    purchaseId: string,
    settleAmount: number,
    mode: 'CASH' | 'NEFT' | 'UPI' | 'CHEQUE',
    ref: string
  ) => void;
}

export const SettlePaymentModal: React.FC<SettlePaymentModalProps> = ({
  purchase,
  pendingPurchases,
  onClose,
  onConfirmSettlement,
}) => {
  const [selectedId, setSelectedId] = useState<string>(
    purchase?.id || pendingPurchases[0]?.id || ''
  );

  const activePurchase =
    pendingPurchases.find((p) => p.id === selectedId) || purchase || pendingPurchases[0];

  const [settleAmount, setSettleAmount] = useState<number>(
    activePurchase ? activePurchase.pendingAmount : 0
  );
  const [paymentMode, setPaymentMode] = useState<'CASH' | 'NEFT' | 'UPI' | 'CHEQUE'>('NEFT');
  const [paymentRef, setPaymentRef] = useState('');

  const formatINR = (val: number): string => {
    return `₹${val.toLocaleString('en-IN')}`;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePurchase || settleAmount <= 0) return;

    onConfirmSettlement(
      activePurchase.id,
      settleAmount,
      paymentMode,
      paymentRef || `${paymentMode}-SETTLE-${Date.now().toString().slice(-4)}`
    );
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-800 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Settle Outstanding Due / பட்டுவாடா
              </h2>
              <p className="text-xs text-slate-500">
                Record farmer payout and mark invoice settled.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {pendingPurchases.length === 0 && !purchase ? (
          <div className="py-6 text-center text-xs text-slate-500">
            <AlertCircle className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
            No pending bills found. All farmer invoices are fully settled!
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Select Invoice & Farmer
              </label>
              <select
                value={activePurchase?.id}
                onChange={(e) => {
                  setSelectedId(e.target.value);
                  const p = pendingPurchases.find((x) => x.id === e.target.value);
                  if (p) setSettleAmount(p.pendingAmount);
                }}
                className="w-full text-xs p-2 bg-slate-50 border border-slate-200 rounded-lg font-medium text-slate-900"
              >
                {pendingPurchases.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.invoiceNo} — {p.vendorName} (Due: ₹{p.pendingAmount})
                  </option>
                ))}
              </select>
            </div>

            {activePurchase && (
              <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3 text-xs space-y-1">
                <div className="flex justify-between text-slate-600">
                  <span>Farmer Grove:</span>
                  <span className="font-semibold text-slate-800">
                    {activePurchase.vendorName} ({activePurchase.vendorLocation})
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Harvest Date:</span>
                  <span className="font-mono">{activePurchase.date}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Total Net Payable:</span>
                  <span className="font-mono">{formatINR(activePurchase.netPayable)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Already Settled:</span>
                  <span className="font-mono text-emerald-700">
                    {formatINR(activePurchase.paidAmount)}
                  </span>
                </div>
                <div className="flex justify-between text-amber-900 font-bold pt-1 border-t border-amber-200">
                  <span>Outstanding Balance:</span>
                  <span className="font-mono text-sm">{formatINR(activePurchase.pendingAmount)}</span>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Settlement Amount (₹) *
              </label>
              <input
                type="number"
                step="0.1"
                required
                min="0.1"
                max={activePurchase ? activePurchase.pendingAmount : 999999}
                value={settleAmount}
                onChange={(e) => setSettleAmount(Number(e.target.value))}
                className="w-full text-xs p-2.5 bg-white border border-slate-200 rounded-lg font-mono font-bold text-slate-900 focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Payment Mode
                </label>
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value as any)}
                  className="w-full text-xs p-2 bg-white border border-slate-200 rounded-lg font-semibold"
                >
                  <option value="CASH">CASH (ரொக்கம்)</option>
                  <option value="NEFT">NEFT / RTGS</option>
                  <option value="UPI">UPI (GPay / PhonePe)</option>
                  <option value="CHEQUE">CHEQUE</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Bank Reference / UTR
                </label>
                <input
                  type="text"
                  placeholder="e.g. UTR-9821034"
                  value={paymentRef}
                  onChange={(e) => setPaymentRef(e.target.value)}
                  className="w-full text-xs p-2 bg-white border border-slate-200 rounded-lg font-mono"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-[#c25e1a] hover:bg-[#a34b12] text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Check className="w-4 h-4 stroke-[2.5]" />
                <span>Confirm Settlement</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
