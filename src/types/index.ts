export interface CoconutGradeItem {
  id: string;
  name: string; // e.g., 'Grade A - Big Nut (பெரிய காய்)', 'Grade B - Medium (நடுத்தர காய்)', 'Chippi / Small'
  count: number;
  ratePerNut: number;
  amount: number;
}

export interface PurchaseDeduction {
  type: 'tree_cutting' | 'loading_coolie' | 'advance_adjusted' | 'transport' | 'other';
  label: string;
  amount: number;
}

export interface PurchaseEntry {
  id: string;
  invoiceNo: string; // e.g. "PUR-2026-031"
  date: string; // "2026-10-18"
  vendorId: string;
  vendorName: string; // e.g. "P. Palanisamy"
  vendorLocation: string; // e.g. "Vettaikaranpudur"
  vendorPhone?: string;
  totalNutsCount: number;
  grossAmount: number;
  commissionRatePercent: number; // e.g. 10% or mandi rate
  commissionAmount: number; // e.g. 15511.6
  otherDeductions: number; // e.g. 15567
  treeCuttingDeduction: number;
  loadingDeduction: number;
  advanceDeduction: number;
  rentVadagai?: number; // வாடகை
  inHandKaiyil?: number; // கையில்
  irakkuKooli?: number; // இறக்கு கூலி
  melpadi?: number; // மேல்படி
  munIruppu?: number; // முன் இருப்பு
  munBaaki?: number; // முன்பாக்கி
  entryStatus?: 'DRAFT' | 'SUBMITTED'; // 'DRAFT' can be edited, 'SUBMITTED' is locked and cannot be edited
  netPayable: number;
  paidAmount: number;
  pendingAmount: number;
  status: 'PAID' | 'PARTIAL' | 'UNPAID';
  paymentMode?: 'CASH' | 'NEFT' | 'UPI' | 'CHEQUE';
  paymentRef?: string;
  notes?: string;
  grades?: CoconutGradeItem[];
}

export interface Vendor {
  id: string;
  name: string;
  tamilName?: string;
  village: string;
  district: string;
  phone: string;
  totalNutsSupplied: number;
  totalGrossEarned: number;
  totalSettled: number;
  outstandingBalance: number;
  advanceHeld: number;
  totalEntriesCount: number;
  treesCount?: number;
}

export interface VendorAdvance {
  id: string;
  advanceNo: string; // e.g. "ADV-2026-001"
  vendorId: string;
  vendorName: string;
  vendorVillage?: string;
  date: string;
  amount: number;
  paymentMode: 'CASH' | 'NEFT' | 'UPI' | 'CHEQUE';
  referenceNo?: string;
  notes?: string;
  createdAt: string;
}

export interface Customer {
  id: string;
  name: string;
  tamilName?: string;
  contactPerson: string;
  phone: string;
  city: string; // Bengaluru, Chennai, Kochi, Mumbai, Hyderabad
  marketLocation: string; // e.g. K.R. Market Yard, Koyambedu Wholesale Mandi
  gstin?: string;
  totalNutsPurchased: number;
  totalPurchasedValue: number;
  totalPaid: number;
  outstandingBalance: number;
  creditLimit: number;
  totalOrdersCount: number;
}

export interface SaleProductGradeItem {
  productId: string;
  name: string;
  qty: number;
  rate: number;
}

export interface SaleEntry {
  id: string;
  invoiceNo: string;
  date: string;
  customerId?: string;
  buyerName: string;
  buyerCity: string; // Chennai, Bengaluru, Kochi, Mumbai
  vehicleNo: string;
  driverName?: string;
  productGrade?: string; // e.g. 'Grade A - Big Nut', 'Standard Poly', 'Special Sevvilaneer', etc.
  grades?: SaleProductGradeItem[];
  totalNuts: number;
  ratePerNut: number;
  grossAmount: number;
  mandiCommission: number;
  loadingCoolie: number;
  netReceivable: number;
  receivedAmount: number;
  pendingAmount: number;
  status: 'PAID' | 'PARTIAL' | 'UNPAID';
  paymentMode?: 'CASH' | 'NEFT' | 'UPI' | 'CHEQUE';
  paymentRef?: string;
}

export interface ProductGradeSetting {
  id: string;
  name: string;
  tamilName: string;
  defaultRate: number;
  badge?: string;
}

export interface MandiSettings {
  mandiName: string;
  tamilMandiName: string;
  proprietor: string;
  phone: string;
  address: string;
  defaultCommissionPercent: number;
  standardCuttingPerNut: number;
  standardLoadingPerNut: number;
  activeSeason: string;
  productGrades: ProductGradeSetting[];
}
