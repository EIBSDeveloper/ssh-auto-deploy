import React, { useState } from 'react';
import {
  Tag,
  Truck,
  Plus,
  Calendar,
  Building2,
  BookOpen,
} from 'lucide-react';
import { Customer, MandiSettings, PurchaseEntry, SaleEntry, Vendor } from '../types';
import { SalesAllocationMatrix } from './SalesAllocationMatrix';
import { BillingHistoryLedgerView } from './BillingHistoryLedgerView';
import { CustomerLedgerListView } from './CustomerLedgerListView';
import { CustomerLedgerView } from './CustomerLedgerView';

interface SalesManagementViewProps {
  sales: SaleEntry[];
  customers: Customer[];
  vendors: Vendor[];
  purchases: PurchaseEntry[];
  settings: MandiSettings;
  currentUserRole?: 'admin' | 'sales' | null;
  onOpenNewSale: (defaultCustomerId?: string) => void;
  onAddCustomer: (customer: Omit<Customer, 'id'>) => void;
  onRecordCustomerPayment: (saleId: string, amount: number, mode?: 'CASH' | 'NEFT' | 'UPI' | 'CHEQUE', ref?: string) => void;
  onSaveBatchSales: (newSales: SaleEntry[]) => void;
  onSwitchToPurchases?: () => void;
  onOpenNewPurchaseModal?: (vendorId?: string) => void;
}

export const SalesManagementView: React.FC<SalesManagementViewProps> = ({
  sales,
  customers,
  vendors,
  purchases,
  settings,
  currentUserRole = 'admin',
  onOpenNewSale,
  onAddCustomer,
  onRecordCustomerPayment,
  onSaveBatchSales,
  onSwitchToPurchases,
  onOpenNewPurchaseModal,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'sales' | 'history' | 'ledger'>('sales');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [globalFilterDate, setGlobalFilterDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [selectedSaleForChallan, setSelectedSaleForChallan] = useState<SaleEntry | null>(null);

  return (
    <div className="space-y-4">
      {/* Top Header & Sub-Module Tabs Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-1">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-center shrink-0 shadow-xs mt-0.5">
            <Truck className="w-5 h-5 text-emerald-700" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              Sales Management & Wholesale Dispatches (விற்பனை)
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              {currentUserRole === 'sales'
                ? 'Outbound tender coconut shipments and wholesale sales allocation.'
                : 'Outbound tender coconut shipments, billing history, and customer ledger statements.'}
            </p>
          </div>
        </div>

        {/* Sub-module tabs: Sales, Billing History (Admin Only), Customer Ledger (Admin Only) */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setActiveSubTab('sales')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeSubTab === 'sales'
                ? 'bg-[#064e3b] text-white shadow-xs'
                : 'bg-white border border-slate-200/90 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Tag className="w-3.5 h-3.5" />
            <span>Sales</span>
          </button>

          {currentUserRole === 'admin' && (
            <>
              <button
                onClick={() => setActiveSubTab('history')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                  activeSubTab === 'history'
                    ? 'bg-[#064e3b] text-white shadow-xs'
                    : 'bg-white border border-slate-200/90 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Truck className="w-3.5 h-3.5 text-emerald-700" />
                <span>Billing History ({sales.length})</span>
              </button>

              <button
                onClick={() => {
                  setSelectedCustomerId(null);
                  setActiveSubTab('ledger');
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                  activeSubTab === 'ledger'
                    ? 'bg-[#064e3b] text-white shadow-xs'
                    : 'bg-white border border-slate-200/90 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Customer Ledger</span>
              </button>
            </>
          )}

          <button
            onClick={() => onOpenNewSale()}
            className="bg-[#047857] hover:bg-[#065f46] text-white px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer active:scale-95"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>+ New Sale Dispatch</span>
          </button>
        </div>
      </div>

      {/* Clean & Minimal Date Filter Bar (Only in Sales) */}
      {activeSubTab === 'sales' && (
        <div className="bg-white border border-slate-200/90 p-3 rounded-xl shadow-2xs flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-700" />
            <span className="text-xs font-bold text-slate-700">Billing Date:</span>
            <input
              type="date"
              value={globalFilterDate}
              onChange={(e) => setGlobalFilterDate(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 font-mono font-semibold text-slate-800 text-xs focus:outline-none cursor-pointer"
            />
            {globalFilterDate && (
              <button
                onClick={() => setGlobalFilterDate('')}
                className="text-slate-400 hover:text-slate-600 font-semibold text-xs cursor-pointer ml-1"
              >
                Clear
              </button>
            )}
          </div>
          <button
            onClick={() => setGlobalFilterDate(new Date().toISOString().slice(0, 10))}
            className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
          >
            Today
          </button>
        </div>
      )}

      {/* SUB-MODULE 1: SALES (Allocation Matrix) */}
      {(activeSubTab === 'sales' || currentUserRole === 'sales') && (
        <SalesAllocationMatrix
          vendors={vendors}
          customers={customers}
          purchases={purchases}
          settings={settings}
          allocationDate={globalFilterDate}
          onAllocationDateChange={(date) => setGlobalFilterDate(date)}
          sales={sales}
          onCloseAndSaveSales={onSaveBatchSales}
          onSwitchToHistory={() => setActiveSubTab('history')}
          onRecordCustomerPayment={onRecordCustomerPayment}
        />
      )}

      {/* SUB-MODULE 2: BILLING HISTORY (Admin Only) */}
      {currentUserRole === 'admin' && activeSubTab === 'history' && (
        <BillingHistoryLedgerView
          sales={sales}
          customers={customers}
          vendors={vendors}
          onRecordCustomerPayment={onRecordCustomerPayment}
          onPrintChallan={(sale) => setSelectedSaleForChallan(sale)}
          onSwitchToPurchases={onSwitchToPurchases}
          onOpenNewPurchaseModal={onOpenNewPurchaseModal}
        />
      )}

      {/* SUB-MODULE 3: CUSTOMER LEDGER (Admin Only) */}
      {currentUserRole === 'admin' && activeSubTab === 'ledger' && (
        !selectedCustomerId ? (
          <CustomerLedgerListView
            customers={customers}
            sales={sales}
            onSelectCustomer={(id) => setSelectedCustomerId(id)}
            onAddCustomer={onAddCustomer}
            onOpenNewSaleForCustomer={(custId) => onOpenNewSale(custId)}
          />
        ) : (
          <CustomerLedgerView
            customers={customers}
            sales={sales}
            selectedCustomerId={selectedCustomerId}
            onSelectCustomer={(id) => setSelectedCustomerId(id)}
            onBackToSales={() => setSelectedCustomerId(null)}
            onOpenNewSaleForCustomer={(custId) => onOpenNewSale(custId)}
            onRecordCustomerPayment={onRecordCustomerPayment}
          />
        )
      )}
    </div>
  );
};
