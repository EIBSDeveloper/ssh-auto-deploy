import React from 'react';
import { ShoppingCart, CheckCircle2, Clock, Percent } from 'lucide-react';
import { PurchaseEntry } from '../types';

interface KPICardsProps {
  purchases: PurchaseEntry[];
}

export const KPICards: React.FC<KPICardsProps> = ({ purchases }) => {
  // Compute dynamically from purchases
  const totalEntries = purchases.length;
  const grossSum = purchases.reduce((sum, p) => sum + p.grossAmount, 0);
  const netPayableSum = purchases.reduce((sum, p) => sum + p.netPayable, 0);
  const settledSum = purchases.reduce((sum, p) => sum + p.paidAmount, 0);
  const pendingSum = purchases.reduce((sum, p) => sum + p.pendingAmount, 0);
  const commissionSum = purchases.reduce((sum, p) => sum + p.commissionAmount, 0);

  const fullyPaidCount = purchases.filter((p) => p.status === 'PAID').length;
  const pendingCount = purchases.filter((p) => p.status === 'PARTIAL' || p.status === 'UNPAID').length;
  const settledPercent = netPayableSum > 0 ? Math.round((settledSum / netPayableSum) * 100) : 0;

  // Format currency with Indian grouping: e.g. ₹23,58,087.4
  const formatINR = (val: number, showDecimalsIfAny = true): string => {
    const isNegative = val < 0;
    const absVal = Math.abs(val);
    const hasDecimals = absVal % 1 !== 0;

    let formatted: string;
    if (showDecimalsIfAny && hasDecimals) {
      formatted = absVal.toLocaleString('en-IN', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 2,
      });
    } else {
      formatted = Math.round(absVal).toLocaleString('en-IN');
    }
    return `${isNegative ? '-' : ''}₹${formatted}`;
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {/* 1. TOTAL PURCHASE VALUE */}
      <div className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-xs hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-bold text-slate-700 tracking-wider uppercase">
            Total Purchase Value
          </span>
          <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <ShoppingCart className="w-4 h-4" />
          </div>
        </div>

        <div className="text-2xl font-bold text-slate-900 tracking-tight font-mono tabular-nums">
          {formatINR(netPayableSum)}
        </div>

        <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-slate-100 text-xs">
          <span className="text-slate-500 font-medium">
            Gross: {formatINR(grossSum, false)}
          </span>
          <span className="bg-slate-100 text-slate-700 font-semibold px-2 py-0.5 rounded text-[11px]">
            {totalEntries} Entries
          </span>
        </div>
      </div>

      {/* 2. COLLECTED / SETTLED AMOUNT */}
      <div className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-xs hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-bold text-emerald-800 tracking-wider uppercase">
            Collected / Settled Amount
          </span>
          <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>

        <div className="text-2xl font-bold text-emerald-700 tracking-tight font-mono tabular-nums">
          {formatINR(settledSum, false)}
        </div>

        <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-slate-100 text-xs">
          <span className="text-emerald-700 font-semibold">
            {settledPercent}% Settled
          </span>
          <span className="bg-emerald-100/80 text-emerald-800 font-semibold px-2 py-0.5 rounded text-[11px]">
            {fullyPaidCount} Fully Paid
          </span>
        </div>
      </div>

      {/* 3. PENDING BALANCE AMOUNT */}
      <div className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-xs hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-bold text-amber-800 tracking-wider uppercase">
            Pending Balance Amount
          </span>
          <div className="w-8 h-8 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-4 h-4" />
          </div>
        </div>

        <div className="text-2xl font-bold text-amber-700 tracking-tight font-mono tabular-nums">
          {formatINR(pendingSum)}
        </div>

        <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-slate-100 text-xs">
          <span className="text-slate-500 font-medium">
            Outstanding to Vendors
          </span>
          <span className="bg-amber-100 text-amber-900 font-semibold px-2 py-0.5 rounded text-[11px]">
            {pendingCount} Pending Bills
          </span>
        </div>
      </div>

      {/* 4. MY COMMISSION / OVERALL COMMISSION */}
      <div className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-xs hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-bold text-purple-800 tracking-wider uppercase">
            My Commission / Overall Commission
          </span>
          <div className="w-8 h-8 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center">
            <Percent className="w-4 h-4" />
          </div>
        </div>

        <div className="text-2xl font-bold text-purple-700 tracking-tight font-mono tabular-nums">
          {formatINR(commissionSum)}
        </div>

        <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-slate-100 text-xs">
          <span className="text-purple-700 font-medium">
            Mandi Comm Revenue
          </span>
          <span className="bg-purple-100 text-purple-900 font-semibold px-2 py-0.5 rounded text-[11px]">
            {totalEntries} Entries
          </span>
        </div>
      </div>
    </div>
  );
};
