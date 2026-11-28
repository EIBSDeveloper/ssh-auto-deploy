/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { TopNavbar } from './components/TopNavbar';
import { KPICards } from './components/KPICards';
import { PurchasesSheet } from './components/PurchasesSheet';
import { VendorsDirectoryView } from './components/VendorsDirectoryView';
import { SalesManagementView } from './components/SalesManagementView';
import { SettingsView } from './components/SettingsView';
import { LoginView } from './components/LoginView';
import { PurchaseSlipModal } from './components/PurchaseSlipModal';
import { NewPurchaseModal } from './components/NewPurchaseModal';
import { SettlePaymentModal } from './components/SettlePaymentModal';
import { NewSaleModal } from './components/NewSaleModal';
import { VendorAdvanceModal } from './components/VendorAdvanceModal';

import {
  initialCustomers,
  initialMandiSettings,
  initialPurchases,
  initialSales,
  initialVendors,
  initialVendorAdvances,
} from './data/mockData';
import { Customer, MandiSettings, PurchaseEntry, SaleEntry, Vendor, VendorAdvance } from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<'purchases' | 'sales' | 'settings'>('purchases');
  const [currentSubView, setCurrentSubView] = useState<'sheet' | 'vendors'>('sheet');
  const [selectedVendorId, setSelectedVendorId] = useState<string | null>(null);
  const [currentUserRole, setCurrentUserRole] = useState<'admin' | 'sales' | null>(null);

  // Core Datasets
  const [purchases, setPurchases] = useState<PurchaseEntry[]>(initialPurchases);
  const [vendors, setVendors] = useState<Vendor[]>(initialVendors);
  const [vendorAdvances, setVendorAdvances] = useState<VendorAdvance[]>(initialVendorAdvances);
  const [customers, setCustomers] = useState<Customer[]>(initialCustomers);
  const [sales, setSales] = useState<SaleEntry[]>(initialSales);
  const [settings, setSettings] = useState<MandiSettings>(initialMandiSettings);

  // Modals state
  const [selectedSlipPurchase, setSelectedSlipPurchase] = useState<PurchaseEntry | null>(null);
  const [showNewPurchaseModal, setShowNewPurchaseModal] = useState(false);
  const [editingPurchase, setEditingPurchase] = useState<PurchaseEntry | null>(null);
  const [highlightedPurchaseId, setHighlightedPurchaseId] = useState<string | null>(null);
  const [newPurchaseDefaultVendorId, setNewPurchaseDefaultVendorId] = useState<string | undefined>();
  const [showAdvanceModal, setShowAdvanceModal] = useState(false);
  const [advanceTargetVendorId, setAdvanceTargetVendorId] = useState<string | undefined>();
  const [showNewSaleModal, setShowNewSaleModal] = useState(false);
  const [newSaleDefaultCustomerId, setNewSaleDefaultCustomerId] = useState<string | undefined>();
  const [showSettleModal, setShowSettleModal] = useState(false);
  const [settleTargetPurchase, setSettleTargetPurchase] = useState<PurchaseEntry | null>(null);

  const [isRefreshing, setIsRefreshing] = useState(false);

  // Handle Refresh
  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
    }, 600);
  };

  // Next invoice number
  const nextInvoiceNo = `PUR-2026-${String(purchases.length + 1).padStart(3, '0')}`;

  // Handle new purchase save or update
  const handleSavePurchase = (newEntry: PurchaseEntry) => {
    const isExisting = purchases.some((p) => p.id === newEntry.id);
    if (isExisting) {
      setPurchases((prev) =>
        prev.map((p) => (p.id === newEntry.id ? newEntry : p))
      );
    } else {
      setPurchases([newEntry, ...purchases]);

      // Update vendor aggregate
      setVendors((prev) =>
        prev.map((v) => {
          if (v.id === newEntry.vendorId) {
            return {
              ...v,
              totalNutsSupplied: v.totalNutsSupplied + newEntry.totalNutsCount,
              totalGrossEarned: v.totalGrossEarned + newEntry.grossAmount,
              totalSettled: v.totalSettled + newEntry.paidAmount,
              outstandingBalance: v.outstandingBalance + newEntry.pendingAmount,
              totalEntriesCount: v.totalEntriesCount + 1,
            };
          }
          return v;
        })
      );
    }

    // Direct user right into the sheet view to see the newly generated bill!
    setActiveTab('purchases');
    setCurrentSubView('sheet');
    setShowNewPurchaseModal(false);
    setEditingPurchase(null);
    setHighlightedPurchaseId(newEntry.id);
    setSelectedSlipPurchase(null);
  };

  // Handle edit purchase
  const handleEditPurchase = (purchase: PurchaseEntry) => {
    if (purchase.entryStatus === 'SUBMITTED') {
      alert('இந்த பில் ஏற்கனவே சமர்ப்பிக்கப்பட்டு பூட்டப்பட்டுள்ளது. இதை திருத்த முடியாது.\n(This purchase entry has been submitted and locked. It cannot be edited.)');
      return;
    }
    setEditingPurchase(purchase);
    setShowNewPurchaseModal(true);
  };

  // Handle settlement
  const handleConfirmSettlement = (
    purchaseId: string,
    settleAmount: number,
    mode: 'CASH' | 'NEFT' | 'UPI' | 'CHEQUE',
    ref: string
  ) => {
    let targetVendorId = '';

    setPurchases((prev) =>
      prev.map((p) => {
        if (p.id === purchaseId) {
          targetVendorId = p.vendorId;
          const newPaid = p.paidAmount + settleAmount;
          const newPending = Math.max(0, p.netPayable - newPaid);
          const newStatus: 'PAID' | 'PARTIAL' | 'UNPAID' =
            newPending <= 0.05 ? 'PAID' : 'PARTIAL';

          return {
            ...p,
            paidAmount: newPaid,
            pendingAmount: newPending <= 0.05 ? 0 : newPending,
            status: newStatus,
            paymentMode: mode,
            paymentRef: ref,
          };
        }
        return p;
      })
    );

    if (targetVendorId) {
      setVendors((prev) =>
        prev.map((v) => {
          if (v.id === targetVendorId) {
            return {
              ...v,
              totalSettled: v.totalSettled + settleAmount,
              outstandingBalance: Math.max(0, v.outstandingBalance - settleAmount),
            };
          }
          return v;
        })
      );
    }

    setShowSettleModal(false);
    setSettleTargetPurchase(null);
  };

  // Handle Delete Purchase
  const handleDeletePurchase = (id: string) => {
    const item = purchases.find((p) => p.id === id);
    if (!item) return;

    if (confirm(`Are you sure you want to delete invoice ${item.invoiceNo}?`)) {
      setPurchases((prev) => prev.filter((p) => p.id !== id));
      setVendors((prev) =>
        prev.map((v) => {
          if (v.id === item.vendorId) {
            return {
              ...v,
              totalNutsSupplied: Math.max(0, v.totalNutsSupplied - item.totalNutsCount),
              totalGrossEarned: Math.max(0, v.totalGrossEarned - item.grossAmount),
              totalSettled: Math.max(0, v.totalSettled - item.paidAmount),
              outstandingBalance: Math.max(0, v.outstandingBalance - item.pendingAmount),
              totalEntriesCount: Math.max(0, v.totalEntriesCount - 1),
            };
          }
          return v;
        })
      );
    }
  };

  // Handle Add Vendor
  const handleAddVendor = (newVendorData: Omit<Vendor, 'id'>) => {
    const newVendor: Vendor = {
      ...newVendorData,
      id: `VEND-${String(vendors.length + 1).padStart(3, '0')}`,
    };
    setVendors([...vendors, newVendor]);
  };

  // Handle Save Vendor Advance
  const handleSaveVendorAdvance = (
    newAdvanceData: Omit<VendorAdvance, 'id' | 'advanceNo' | 'createdAt'>
  ) => {
    const newAdvance: VendorAdvance = {
      ...newAdvanceData,
      id: `ADV-${Date.now()}`,
      advanceNo: `ADV-2026-${String(vendorAdvances.length + 1).padStart(3, '0')}`,
      createdAt: new Date().toISOString(),
    };

    setVendorAdvances([newAdvance, ...vendorAdvances]);

    // Update vendor advanceHeld
    setVendors((prev) =>
      prev.map((v) => {
        if (v.id === newAdvanceData.vendorId) {
          return {
            ...v,
            advanceHeld: v.advanceHeld + newAdvanceData.amount,
          };
        }
        return v;
      })
    );
    setShowAdvanceModal(false);
  };

  // Handle Add Customer
  const handleAddCustomer = (newCustomerData: Omit<Customer, 'id'>) => {
    const newCustomer: Customer = {
      ...newCustomerData,
      id: `CUST-${String(customers.length + 1).padStart(3, '0')}`,
    };
    setCustomers([...customers, newCustomer]);
  };

  // Handle Record Customer Payment
  const handleRecordCustomerPayment = (
    saleId: string,
    amount: number,
    mode: 'CASH' | 'NEFT' | 'UPI' | 'CHEQUE' = 'NEFT',
    ref: string = ''
  ) => {
    let customerIdToUpdate = '';
    setSales((prev) =>
      prev.map((s) => {
        if (s.id === saleId) {
          customerIdToUpdate = s.customerId || '';
          const newReceived = s.receivedAmount + amount;
          const newPending = Math.max(0, s.netReceivable - newReceived);
          return {
            ...s,
            receivedAmount: newReceived,
            pendingAmount: newPending,
            status: newPending <= 0.05 ? 'PAID' : 'PARTIAL',
            paymentMode: mode,
            paymentRef: ref || s.paymentRef,
          };
        }
        return s;
      })
    );

    if (customerIdToUpdate) {
      setCustomers((prev) =>
        prev.map((c) => {
          if (c.id === customerIdToUpdate) {
            return {
              ...c,
              totalPaid: c.totalPaid + amount,
              outstandingBalance: Math.max(0, c.outstandingBalance - amount),
            };
          }
          return c;
        })
      );
    }
  };

  const createDraftPurchaseFromSale = (sale: SaleEntry): PurchaseEntry => {
    const defaultVendor = vendors[0] || { id: 'VEND-001', name: 'P. Palanisamy', village: 'Vettaikaranpudur' };
    const net = Math.max(0, sale.grossAmount - sale.mandiCommission - (sale.loadingCoolie || 0));
    return {
      id: `PUR-DRAFT-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      invoiceNo: `PUR-2026-${String(purchases.length + 1).padStart(3, '0')}`,
      date: sale.date,
      vendorId: defaultVendor.id,
      vendorName: defaultVendor.name,
      vendorLocation: defaultVendor.village || sale.buyerCity,
      totalNutsCount: sale.totalNuts,
      grossAmount: sale.grossAmount,
      commissionRatePercent: settings.defaultCommissionPercent || 10,
      commissionAmount: sale.mandiCommission,
      otherDeductions: 0,
      treeCuttingDeduction: 0,
      loadingDeduction: sale.loadingCoolie || 0,
      advanceDeduction: 0,
      entryStatus: 'DRAFT', // Draft awaiting admin bill generation
      netPayable: net,
      paidAmount: 0,
      pendingAmount: net,
      status: 'UNPAID',
      notes: `Unbilled draft from Sale Dispatch ${sale.invoiceNo} to ${sale.buyerName} (${sale.buyerCity})`,
    };
  };

  // Handle Save New Sale
  const handleSaveSale = (newSale: SaleEntry) => {
    setSales([newSale, ...sales]);
    const draftPurchase = createDraftPurchaseFromSale(newSale);
    setPurchases((prev) => [draftPurchase, ...prev]);

    if (newSale.customerId) {
      setCustomers((prev) =>
        prev.map((c) => {
          if (c.id === newSale.customerId) {
            return {
              ...c,
              totalNutsPurchased: c.totalNutsPurchased + newSale.totalNuts,
              totalPurchasedValue: c.totalPurchasedValue + newSale.netReceivable,
              totalPaid: c.totalPaid + newSale.receivedAmount,
              outstandingBalance: c.outstandingBalance + newSale.pendingAmount,
              totalOrdersCount: c.totalOrdersCount + 1,
            };
          }
          return c;
        })
      );
    }
    setShowNewSaleModal(false);
  };

  const handleSaveBatchSales = (newSales: SaleEntry[]) => {
    setSales([...newSales, ...sales]);
    const draftPurchases = newSales.map((s) => createDraftPurchaseFromSale(s));
    setPurchases((prev) => [...draftPurchases, ...prev]);
  };

  // Open Settle Modal for specific purchase
  const handleTriggerSettle = (purchase: PurchaseEntry) => {
    setSettleTargetPurchase(purchase);
    setShowSettleModal(true);
  };

  // Open Ledger for specific vendor
  const handleOpenLedgerForVendor = (vendorId: string) => {
    setSelectedVendorId(vendorId);
    setCurrentSubView('vendors');
    setActiveTab('purchases');
  };

  // Pending purchases list for the settle modal
  const pendingPurchasesList = purchases.filter(
    (p) => p.status === 'PARTIAL' || p.status === 'UNPAID'
  );

  if (!currentUserRole) {
    return <LoginView settings={settings} onLogin={(role) => {
      setCurrentUserRole(role);
      setActiveTab(role === 'sales' ? 'sales' : 'purchases');
    }} />;
  }

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-[#f8fafc] text-slate-900 font-sans antialiased">
      {/* Top Header with Navigation Menu */}
      <TopNavbar
        activeTab={activeTab}
        setActiveTab={(tab) => {
          if (currentUserRole === 'sales' && tab !== 'sales') {
            alert('Sales login is restricted to Sales & Billing module only.\n(அனுமதி மறுக்கப்பட்டது: விற்பனை மற்றும் பில்லிங் பகுதி மட்டும்)');
            return;
          }
          setActiveTab(tab);
          if (tab === 'purchases') {
            setCurrentSubView('sheet');
          }
        }}
        onRefresh={handleRefresh}
        isRefreshing={isRefreshing}
        currentUserRole={currentUserRole}
        onLogout={() => setCurrentUserRole(null)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">

        {/* Scrollable Viewport */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-7">
          <div className="max-w-[1560px] mx-auto space-y-6">
            {/* Purchase Management Tab */}
            {activeTab === 'purchases' && (
              <>
                {/* 4 Metric KPI Cards from screenshot */}
                <KPICards purchases={purchases} />

                {/* Subview 1: Purchases Sheet (Exact match to screenshot) */}
                {currentSubView === 'sheet' && (
                  <PurchasesSheet
                    purchases={purchases}
                    vendors={vendors}
                    currentSubView={currentSubView}
                    setCurrentSubView={setCurrentSubView}
                    onOpenNewPurchase={() => {
                      setEditingPurchase(null);
                      setNewPurchaseDefaultVendorId(undefined);
                      setShowNewPurchaseModal(true);
                    }}
                    onOpenVendorAdvanceModal={() => {
                      setAdvanceTargetVendorId(undefined);
                      setShowAdvanceModal(true);
                    }}
                    onSelectSlip={(purchase) => setSelectedSlipPurchase(purchase)}
                    onSelectLedger={(vendorId) => handleOpenLedgerForVendor(vendorId)}
                    onSettlePayment={handleTriggerSettle}
                    onDeletePurchase={handleDeletePurchase}
                    onEditPurchase={handleEditPurchase}
                    highlightedPurchaseId={highlightedPurchaseId}
                    onClearHighlight={() => setHighlightedPurchaseId(null)}
                  />
                )}

                {/* Subview 2: Vendors Directory & Ledger Statement (Integrated) */}
                {currentSubView === 'vendors' && (
                  <VendorsDirectoryView
                    vendors={vendors}
                    purchases={purchases}
                    vendorAdvances={vendorAdvances}
                    selectedVendorId={selectedVendorId}
                    onSelectVendor={(id) => setSelectedVendorId(id)}
                    onBackToSheet={() => setCurrentSubView('sheet')}
                    onAddVendor={handleAddVendor}
                    onOpenNewPurchaseForVendor={(vendorId) => {
                      setEditingPurchase(null);
                      setNewPurchaseDefaultVendorId(vendorId);
                      setShowNewPurchaseModal(true);
                    }}
                    onOpenAdvanceModal={(vendorId) => {
                      setAdvanceTargetVendorId(vendorId);
                      setShowAdvanceModal(true);
                    }}
                  />
                )}
              </>
            )}

            {/* Sales Management Tab */}
            {activeTab === 'sales' && (
              <SalesManagementView
                sales={sales}
                customers={customers}
                vendors={vendors}
                purchases={purchases}
                settings={settings}
                currentUserRole={currentUserRole}
                onOpenNewSale={(defaultCustId) => {
                  setNewSaleDefaultCustomerId(defaultCustId);
                  setShowNewSaleModal(true);
                }}
                onAddCustomer={handleAddCustomer}
                onRecordCustomerPayment={handleRecordCustomerPayment}
                onSaveBatchSales={handleSaveBatchSales}
                onSwitchToPurchases={() => {
                  setActiveTab('purchases');
                  setCurrentSubView('sheet');
                }}
                onOpenNewPurchaseModal={(vendorId) => {
                  setActiveTab('purchases');
                  setCurrentSubView('sheet');
                  setEditingPurchase(null);
                  setNewPurchaseDefaultVendorId(vendorId);
                  setShowNewPurchaseModal(true);
                }}
              />
            )}

            {/* Settings & Grades Tab */}
            {activeTab === 'settings' && (
              <SettingsView
                settings={settings}
                onSaveSettings={(newSettings) => setSettings(newSettings)}
              />
            )}
          </div>
        </main>
      </div>

      {/* MODALS */}
      {/* 1. Procurement Slip Modal */}
      {selectedSlipPurchase && (
        <PurchaseSlipModal
          purchase={selectedSlipPurchase}
          settings={settings}
          onClose={() => setSelectedSlipPurchase(null)}
        />
      )}

      {/* 2. New Purchase Entry Modal */}
      {showNewPurchaseModal && (
        <NewPurchaseModal
          vendors={vendors}
          purchases={purchases}
          vendorAdvances={vendorAdvances}
          nextInvoiceNo={nextInvoiceNo}
          defaultVendorId={newPurchaseDefaultVendorId}
          initialEntry={editingPurchase}
          onClose={() => {
            setShowNewPurchaseModal(false);
            setEditingPurchase(null);
          }}
          onSave={handleSavePurchase}
          onAddVendor={handleAddVendor}
        />
      )}

      {/* 3. Settle Payment Modal */}
      {showSettleModal && (
        <SettlePaymentModal
          purchase={settleTargetPurchase}
          pendingPurchases={pendingPurchasesList}
          onClose={() => {
            setShowSettleModal(false);
            setSettleTargetPurchase(null);
          }}
          onConfirmSettlement={handleConfirmSettlement}
        />
      )}

      {/* 4. New Sale / Lorry Dispatch Modal */}
      {showNewSaleModal && (
        <NewSaleModal
          customers={customers}
          settings={settings}
          defaultCustomerId={newSaleDefaultCustomerId}
          onClose={() => {
            setShowNewSaleModal(false);
            setNewSaleDefaultCustomerId(undefined);
          }}
          onSave={handleSaveSale}
        />
      )}

      {/* 5. Vendor Advance Disbursement Modal */}
      {showAdvanceModal && (
        <VendorAdvanceModal
          vendors={vendors}
          purchases={purchases}
          vendorAdvances={vendorAdvances}
          initialVendorId={advanceTargetVendorId}
          onClose={() => {
            setShowAdvanceModal(false);
            setAdvanceTargetVendorId(undefined);
          }}
          onSaveAdvance={handleSaveVendorAdvance}
        />
      )}
    </div>
  );
}
