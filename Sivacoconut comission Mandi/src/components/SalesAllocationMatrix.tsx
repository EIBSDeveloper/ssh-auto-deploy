import React, { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Plus,
  ArrowRight,
  Download,
  Trash2,
  Save,
  Check,
  RotateCcw,
  Lock,
  ShieldCheck,
  X,
  MapPin,
  Phone,
  AlertCircle,
  TreePine,
  Calendar,
  CreditCard,
} from 'lucide-react';
import { Customer, MandiSettings, PurchaseEntry, SaleEntry, Vendor } from '../types';
import { initialCustomers } from '../data/mockData';

export interface VendorCardItem {
  id: string;
  vendorId?: string;
  name: string;
  tamilName?: string;
  tag: string;
  gstin: string;
  village?: string;
  phone?: string;
  isConfirmed: boolean; // Once confirmed, it is locked and NOT editable!
}

export interface ProductGradeOption {
  key: string;
  name: string;
  tamilName: string;
  category: string;
  defaultRate: number;
  badge: string;
  description: string;
  colorScheme: {
    bg: string;
    border: string;
    text: string;
    accent: string;
  };
}

export const MANDI_PRODUCT_GRADES: ProductGradeOption[] = [
  {
    key: 'A_GRADE_RAW',
    name: 'A-Grade Raw (Big Nut)',
    tamilName: 'முதல் தரம் - பெரிய காய்',
    category: 'Premium Export',
    defaultRate: 45.0,
    badge: '500ml+ Water',
    description: 'Large mature tender nut, high sweetness & water volume',
    colorScheme: {
      bg: 'bg-blue-50/70',
      border: 'border-blue-200',
      text: 'text-blue-900',
      accent: 'bg-blue-600',
    },
  },
  {
    key: 'STD_POLY',
    name: 'Standard Poly (Medium Nut)',
    tamilName: 'நடுத்தர காய் - பாலி',
    category: 'Commercial Wholesale',
    defaultRate: 38.0,
    badge: '350ml-450ml',
    description: 'Regular green tender coconut for city retail stalls',
    colorScheme: {
      bg: 'bg-emerald-50/70',
      border: 'border-emerald-200',
      text: 'text-emerald-900',
      accent: 'bg-emerald-600',
    },
  },
  {
    key: 'BULK_GRAIN',
    name: 'Bulk Grain (Export Wholesale)',
    tamilName: 'மொத்த ஏற்றுமதி தரம்',
    category: 'Interstate Bulk',
    defaultRate: 40.0,
    badge: 'Sorted Grade',
    description: 'Bulk packed and calibrated for interstate transport',
    colorScheme: {
      bg: 'bg-amber-50/70',
      border: 'border-amber-200',
      text: 'text-amber-900',
      accent: 'bg-amber-600',
    },
  },
  {
    key: 'CHIPPI_SMALL',
    name: 'Chippi / Small Nut',
    tamilName: 'சிப்பி காய் - சிறியது',
    category: 'Economy Wholesale',
    defaultRate: 28.0,
    badge: '250ml Water',
    description: 'Small compact tender nut, fast turnaround',
    colorScheme: {
      bg: 'bg-purple-50/70',
      border: 'border-purple-200',
      text: 'text-purple-900',
      accent: 'bg-purple-600',
    },
  },
  {
    key: 'SEVVILANEER_ORANGE',
    name: 'Special Orange / Sevvilaneer',
    tamilName: 'செவ்விளநீர் (Orange King)',
    category: 'Speciality Organic',
    defaultRate: 55.0,
    badge: 'High Electrolyte',
    description: 'Sweet orange tender coconut, medicinal & premium retail',
    colorScheme: {
      bg: 'bg-orange-50/70',
      border: 'border-orange-200',
      text: 'text-orange-900',
      accent: 'bg-orange-500',
    },
  },
  {
    key: 'SEMI_TENDER',
    name: 'Semi-Tender Malai Nut',
    tamilName: 'வழுக்கை காய் (Soft Pulp)',
    category: 'Pulp & Shake Grade',
    defaultRate: 35.0,
    badge: 'Soft Malai',
    description: 'Tender coconut with edible soft jelly cream / malai',
    colorScheme: {
      bg: 'bg-teal-50/70',
      border: 'border-teal-200',
      text: 'text-teal-900',
      accent: 'bg-teal-600',
    },
  },
  {
    key: 'GIRI_COPRA',
    name: 'Giri / Copra Selection',
    tamilName: 'கிரி கொப்பரை காய்',
    category: 'Oil & Food Grade',
    defaultRate: 32.0,
    badge: 'Hard Kernel',
    description: 'Mature thick kernel nut for secondary processing',
    colorScheme: {
      bg: 'bg-indigo-50/70',
      border: 'border-indigo-200',
      text: 'text-indigo-900',
      accent: 'bg-indigo-600',
    },
  },
];

export const DEFAULT_6_PRODUCTS: AllocationProduct[] = [
  {
    id: 'p1',
    gradeKey: 'A_GRADE_RAW',
    title: 'Product 1',
    subtitle: 'A-Grade Raw',
    tamilName: 'முதல் தரம் - பெரிய காய்',
    defaultRate: 45.0,
    badge: '500ml+ Water',
  },
  {
    id: 'p2',
    gradeKey: 'STD_POLY',
    title: 'Product 2',
    subtitle: 'Standard Poly',
    tamilName: 'நடுத்தர காய் - பாலி',
    defaultRate: 38.0,
    badge: '350ml-450ml',
  },
  {
    id: 'p3',
    gradeKey: 'BULK_GRAIN',
    title: 'Product 3',
    subtitle: 'Bulk Grain',
    tamilName: 'மொத்த ஏற்றுமதி தரம்',
    defaultRate: 40.0,
    badge: 'Sorted Grade',
  },
  {
    id: 'p4',
    gradeKey: 'CHIPPI_SMALL',
    title: 'Product 4',
    subtitle: 'Chippi / Small Nut',
    tamilName: 'சிப்பி காய் - சிறியது',
    defaultRate: 28.0,
    badge: '250ml Water',
  },
  {
    id: 'p5',
    gradeKey: 'SEVVILANEER_ORANGE',
    title: 'Product 5',
    subtitle: 'Special Orange / Sevvilaneer',
    tamilName: 'செவ்விளநீர் (Orange King)',
    defaultRate: 55.0,
    badge: 'High Electrolyte',
  },
  {
    id: 'p6',
    gradeKey: 'SEMI_TENDER',
    title: 'Product 6',
    subtitle: 'Semi-Tender Malai Nut',
    tamilName: 'வழுக்கை காய் (Soft Pulp)',
    defaultRate: 35.0,
    badge: 'Soft Malai',
  },
];

export interface AllocationProduct {
  id: string;
  gradeKey?: string;
  title: string;
  subtitle: string;
  tamilName?: string;
  defaultRate?: number;
  badge?: string;
}

export interface CustomerRowData {
  id: string;
  customerId?: string;
  customerCode: string;
  name: string;
  city?: string;
  avatarLetter: string;
  avatarColor: string;
  isConfirmed: boolean; // Once confirmed, it is locked and NOT editable!
  products: {
    [productId: string]: {
      qty: number;
      rate: number;
    };
  };
}

interface SalesAllocationMatrixProps {
  vendors?: Vendor[];
  customers?: Customer[];
  purchases?: PurchaseEntry[];
  settings?: MandiSettings;
  allocationDate?: string;
  onAllocationDateChange?: (date: string) => void;
  onCloseAndSaveSales?: (newSales: SaleEntry[]) => void;
  onSwitchToHistory?: () => void;
  isHistoryMode?: boolean;
  sales?: SaleEntry[];
  onRecordCustomerPayment?: (saleId: string, amount: number, mode?: 'CASH' | 'NEFT' | 'UPI' | 'CHEQUE', ref?: string) => void;
}

export const SalesAllocationMatrix: React.FC<SalesAllocationMatrixProps> = ({
  vendors: mandiVendors = [],
  customers = [],
  purchases = [],
  settings,
  allocationDate: propAllocationDate,
  onAllocationDateChange,
  onCloseAndSaveSales,
  onSwitchToHistory,
  isHistoryMode = false,
  sales = [],
  onRecordCustomerPayment,
}) => {
  const customerList = customers && customers.length > 0 ? customers : initialCustomers;

  const [allocationDate, setAllocationDate] = useState<string>(
    propAllocationDate || new Date().toISOString().slice(0, 10)
  );

  React.useEffect(() => {
    if (propAllocationDate) {
      setAllocationDate(propAllocationDate);
    }
  }, [propAllocationDate]);

  // Vendor cards synchronized with purchases on allocationDate
  const [vendorCards, setVendorCards] = useState<VendorCardItem[]>(() => {
    const datePurchases = (purchases || []).filter((p) => p.date === allocationDate);
    if (datePurchases.length > 0) {
      return datePurchases.map((p) => {
        const v = mandiVendors.find((mv) => mv.id === p.vendorId);
        return {
          id: `v-date-${p.id}`,
          vendorId: p.vendorId,
          name: p.vendorName,
          tamilName: v?.tamilName || '',
          tag: 'Active Supply',
          gstin: `${p.invoiceNo} · ${p.totalNutsCount} nuts`,
          village: p.vendorLocation,
          phone: v?.phone || '',
          isConfirmed: true,
        };
      });
    }
    return [];
  });

  React.useEffect(() => {
    const datePurchases = (purchases || []).filter((p) => p.date === allocationDate);
    if (datePurchases.length > 0) {
      const cards: VendorCardItem[] = datePurchases.map((p) => {
        const v = mandiVendors.find((mv) => mv.id === p.vendorId);
        return {
          id: `v-date-${p.id}`,
          vendorId: p.vendorId,
          name: p.vendorName,
          tamilName: v?.tamilName || '',
          tag: 'Active Supply',
          gstin: `${p.invoiceNo} · ${p.totalNutsCount} nuts`,
          village: p.vendorLocation,
          phone: v?.phone || '',
          isConfirmed: true,
        };
      });
      setVendorCards(cards);
      if (cards[0]) {
        setActiveVendorId(cards[0].id);
      }
    } else {
      setVendorCards([]);
      setActiveVendorId('');
    }
  }, [allocationDate, purchases, mandiVendors]);

  const [activeVendorId, setActiveVendorId] = useState<string>(() => vendorCards[0]?.id || '');

  // Modal State for Choosing and Confirming Purchase Vendor
  const [showChooseVendorModal, setShowChooseVendorModal] = useState(false);
  const [selectedMandiVendorId, setSelectedMandiVendorId] = useState<string>(
    mandiVendors[0]?.id || 'CUSTOM'
  );
  const [customVendorName, setCustomVendorName] = useState('');
  const [customGstin, setCustomGstin] = useState('');
  const [vendorTag, setVendorTag] = useState<'Active' | 'Regular' | 'Wholesale' | 'Grove Harvest'>('Active');
  const [confirmNoticeAccepted, setConfirmNoticeAccepted] = useState(true);
  const [showLockedToast, setShowLockedToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  // Product Columns initialized to 6 default product grades
  const default6Products: AllocationProduct[] = [
    {
      id: 'p1',
      gradeKey: 'A_GRADE_RAW',
      title: 'Product 1',
      subtitle: 'A-Grade Raw',
      tamilName: 'முதல் தரம் - பெரிய காய்',
      defaultRate: 45.0,
      badge: '500ml+ Water',
    },
    {
      id: 'p2',
      gradeKey: 'STD_POLY',
      title: 'Product 2',
      subtitle: 'Standard Poly',
      tamilName: 'நடுத்தர காய் - பாலி',
      defaultRate: 38.0,
      badge: '350ml-450ml',
    },
    {
      id: 'p3',
      gradeKey: 'BULK_GRAIN',
      title: 'Product 3',
      subtitle: 'Bulk Grain',
      tamilName: 'மொத்த ஏற்றுமதி தரம்',
      defaultRate: 40.0,
      badge: 'Sorted Grade',
    },
    {
      id: 'p4',
      gradeKey: 'CHIPPI_SMALL',
      title: 'Product 4',
      subtitle: 'Chippi / Small Nut',
      tamilName: 'சிப்பி காய் - சிறியது',
      defaultRate: 28.0,
      badge: '250ml Water',
    },
    {
      id: 'p5',
      gradeKey: 'SEVVILANEER_ORANGE',
      title: 'Product 5',
      subtitle: 'Special Orange / Sevvilaneer',
      tamilName: 'செவ்விளநீர் (Orange King)',
      defaultRate: 55.0,
      badge: 'High Electrolyte',
    },
    {
      id: 'p6',
      gradeKey: 'SEMI_TENDER',
      title: 'Product 6',
      subtitle: 'Semi-Tender Malai Nut',
      tamilName: 'வழுக்கை காய் (Soft Pulp)',
      defaultRate: 35.0,
      badge: 'Soft Malai',
    },
  ];

  const [products, setProducts] = useState<AllocationProduct[]>(() => {
    if (settings?.productGrades && settings.productGrades.length > 0) {
      const mapped = settings.productGrades.map((g, idx) => ({
        id: g.id || `p${idx + 1}`,
        gradeKey: g.id || `p${idx + 1}`,
        title: g.name,
        subtitle: g.name,
        tamilName: g.tamilName,
        defaultRate: g.defaultRate,
        badge: g.badge || 'Grade',
      }));
      if (mapped.length < 6) {
        const existingKeys = new Set(mapped.map((m) => m.gradeKey || ''));
        const extra = default6Products.filter((d) => !existingKeys.has(d.gradeKey || ''));
        return [...mapped, ...extra].slice(0, 6);
      }
      return mapped;
    }
    return default6Products;
  });

  const availableGrades = settings?.productGrades && settings.productGrades.length > 0
    ? settings.productGrades.map((g) => ({
        key: g.id,
        name: g.name,
        tamilName: g.tamilName,
        category: 'Mandi Grade',
        defaultRate: g.defaultRate,
        badge: g.badge || 'Grade',
        description: g.tamilName,
      }))
    : MANDI_PRODUCT_GRADES;

  // Modal State for Adding a New Product Type / Grade Column
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [newProductGradeKey, setNewProductGradeKey] = useState<string>('CHIPPI_SMALL');
  const [newProductTitle, setNewProductTitle] = useState('');
  const [newProductCustomSubtitle, setNewProductCustomSubtitle] = useState('');
  const [newProductDefaultRate, setNewProductDefaultRate] = useState<number>(28.0);

  // Customer Rows initialized to empty as requested
  const [rows, setRows] = useState<CustomerRowData[]>(() => {
    try {
      localStorage.removeItem('siva_mandi_daily_allocation_matrix');
    } catch (e) {}
    return [];
  });

  // Payment Modal State in SalesAllocationMatrix
  const [selectedSaleForPayment, setSelectedSaleForPayment] = useState<SaleEntry | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentMode, setPaymentMode] = useState<'CASH' | 'NEFT' | 'UPI' | 'CHEQUE'>('NEFT');
  const [paymentRef, setPaymentRef] = useState('');

  const handleOpenMatrixPaymentModal = (row: CustomerRowData) => {
    let targetSale = sales.find(
      (s) =>
        s.date === allocationDate &&
        (s.id === row.id || s.customerId === row.customerId || s.buyerName.toLowerCase() === row.name.toLowerCase())
    );

    if (!targetSale) {
      let totalRowNuts = 0;
      let totalRowGross = 0;
      const productGradesList: any[] = [];
      const productSummaryParts: string[] = [];

      products.forEach((p) => {
        const cell = row.products[p.id];
        if (cell && cell.qty > 0) {
          const sub = cell.qty * cell.rate;
          totalRowNuts += cell.qty;
          totalRowGross += sub;
          productGradesList.push({
            productId: p.id,
            name: p.title,
            qty: cell.qty,
            rate: cell.rate,
          });
          productSummaryParts.push(`${p.title} (${cell.qty} nos @ ₹${cell.rate})`);
        }
      });

      if (totalRowNuts === 0) {
        setToastMessage('Please enter quantities in the matrix before recording payment.');
        setShowLockedToast(true);
        setTimeout(() => setShowLockedToast(false), 2500);
        return;
      }

      const avgRate = totalRowNuts > 0 ? totalRowGross / totalRowNuts : 38.0;
      const commission = Math.round(totalRowGross * 0.05);
      const loading = totalRowNuts * 1.0;
      const netRec = totalRowGross + loading;

      targetSale = {
        id: `sale-matrix-${Date.now()}`,
        invoiceNo: `SAL-2026-${String(Math.floor(100 + Math.random() * 900))}`,
        date: allocationDate,
        customerId: row.customerId !== 'CUSTOM' ? row.customerId : undefined,
        buyerName: row.name.toUpperCase(),
        buyerCity: row.city || 'Pollachi / Regional Market',
        vehicleNo: `${activeVendor.name} (Allocation Matrix)`,
        driverName: 'Mandi Direct Dispatch',
        productGrade: productSummaryParts.join(', ') || 'Mixed Grades',
        grades: productGradesList,
        totalNuts: totalRowNuts,
        ratePerNut: Number(avgRate.toFixed(2)),
        grossAmount: totalRowGross,
        mandiCommission: commission,
        loadingCoolie: loading,
        netReceivable: netRec,
        receivedAmount: 0,
        pendingAmount: netRec,
        status: 'UNPAID',
        paymentMode: 'NEFT',
        paymentRef: `MATRIX-${Math.floor(100000 + Math.random() * 900000)}`,
      };

      onCloseAndSaveSales?.([targetSale]);
    }

    setSelectedSaleForPayment(targetSale);
    setPaymentAmount(targetSale.pendingAmount > 0 ? targetSale.pendingAmount : targetSale.netReceivable);
    setPaymentMode('NEFT');
    setPaymentRef(`PAY-${Math.floor(100000 + Math.random() * 900000)}`);
  };

  const handleConfirmMatrixPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSaleForPayment) return;
    if (paymentAmount <= 0) return;

    onRecordCustomerPayment?.(selectedSaleForPayment.id, paymentAmount, paymentMode, paymentRef);
    setSelectedSaleForPayment(null);
    setToastMessage(`Payment of ₹${paymentAmount.toLocaleString('en-IN')} recorded successfully.`);
    setShowLockedToast(true);
    setTimeout(() => setShowLockedToast(false), 3000);
  };

  const [taxRatePercent] = useState<number>(5);
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Active vendor object
  const activeVendor = vendorCards.find((v) => v.id === activeVendorId) || vendorCards[0] || {
    id: 'none',
    name: 'Select Purchase Vendor',
    tag: 'Required',
    gstin: 'Click + New above to choose vendor',
    isConfirmed: false,
  };

  const isSalesClosedForVendor = React.useMemo(() => {
    if (!sales || !activeVendor || !activeVendor.name) return false;
    return sales.some(
      (s) =>
        s.date === allocationDate &&
        s.vehicleNo.toLowerCase().includes(activeVendor.name.toLowerCase())
    );
  }, [sales, allocationDate, activeVendor]);

  const closedSalesRows: CustomerRowData[] = React.useMemo(() => {
    if (!sales || !isSalesClosedForVendor) return [];
    const dateSales = sales.filter(
      (s) =>
        s.date === allocationDate &&
        s.vehicleNo.toLowerCase().includes(activeVendor.name.toLowerCase())
    );
    return dateSales.map((s, idx) => {
      const productCells: { [prodId: string]: { qty: number; rate: number } } = {};
      if (s.grades && s.grades.length > 0) {
        s.grades.forEach((g) => {
          productCells[g.productId] = { qty: g.qty, rate: g.rate };
        });
      } else {
        if (products[0]) {
          productCells[products[0].id] = { qty: s.totalNuts, rate: s.ratePerNut };
        }
      }
      return {
        id: s.id,
        customerId: s.customerId,
        customerCode: s.invoiceNo,
        name: s.buyerName,
        city: s.buyerCity,
        avatarLetter: (s.buyerName || 'C').charAt(0).toUpperCase(),
        avatarColor: 'bg-emerald-100 text-emerald-700',
        isConfirmed: true,
        products: productCells,
      };
    });
  }, [sales, isSalesClosedForVendor, allocationDate, activeVendor, products]);

  const historyRows: CustomerRowData[] = [];
  const activeRows = isHistoryMode ? historyRows : (isSalesClosedForVendor ? closedSalesRows : rows);

  // Handle vendor card click
  const handleSelectVendorCard = (vendor: VendorCardItem) => {
    setActiveVendorId(vendor.id);
    if (!['v-1', 'v-2', 'v-3'].includes(vendor.id)) {
      setRows([]);
      setProducts(DEFAULT_6_PRODUCTS); // Show 6 default products by default
    }
    if (vendor.isConfirmed) {
      setToastMessage(`Vendor "${vendor.name}" is confirmed & locked. Details cannot be edited.`);
      setShowLockedToast(true);
      setTimeout(() => setShowLockedToast(false), 3000);
    }
  };

  // Handle Confirm New Purchase Vendor
  const handleConfirmVendor = (e: React.FormEvent) => {
    e.preventDefault();

    let name = '';
    let tamilName = '';
    let gstin = '';
    let village = '';
    let phone = '';
    let vendorIdRef: string | undefined = undefined;

    if (selectedMandiVendorId !== 'CUSTOM') {
      const found = mandiVendors.find((v) => v.id === selectedMandiVendorId);
      if (found) {
        name = found.name;
        tamilName = found.tamilName || '';
        gstin = `Reg: PLY-FARM-${found.id.slice(-3)}`;
        village = found.village;
        phone = found.phone;
        vendorIdRef = found.id;
      }
    } else {
      if (!customVendorName.trim()) return;
      name = customVendorName.trim();
      gstin = customGstin.trim() || `GSTIN: ${Math.floor(10 + Math.random() * 89)}AABC${Math.floor(1000 + Math.random() * 9000)}`;
    }

    const newVendorCard: VendorCardItem = {
      id: `v-${Date.now()}`,
      vendorId: vendorIdRef,
      name,
      tamilName,
      tag: vendorTag,
      gstin,
      village,
      phone,
      isConfirmed: true, // ONCE CONFIRMED, IT CANNOT BE EDITED
    };

    setVendorCards((prev) => [
      ...prev.map((v) => ({ ...v, tag: v.tag === 'Active' ? 'Regular' : v.tag })),
      newVendorCard,
    ]);
    setActiveVendorId(newVendorCard.id);
    setRows([]);
    setProducts(DEFAULT_6_PRODUCTS); // Show 6 default products by default
    setShowChooseVendorModal(false);
    setCustomVendorName('');
    setCustomGstin('');

    setToastMessage(`Vendor "${name}" has been confirmed and locked successfully.`);
    setShowLockedToast(true);
    setTimeout(() => setShowLockedToast(false), 3500);
  };

  // Update cell
  const handleCellChange = (
    rowId: string,
    productId: string,
    field: 'qty' | 'rate',
    value: string
  ) => {
    if (isSalesClosedForVendor || isHistoryMode) {
      setToastMessage('Sales are closed for this vendor on this date. Matrix is locked & un-editable.');
      setShowLockedToast(true);
      setTimeout(() => setShowLockedToast(false), 2500);
      return;
    }
    const num = parseFloat(value) || 0;
    setRows((prev) =>
      prev.map((r) => {
        if (r.id === rowId) {
          const currentProd = r.products[productId] || { qty: 0, rate: 0 };
          return {
            ...r,
            products: {
              ...r.products,
              [productId]: {
                ...currentProd,
                [field]: num,
              },
            },
          };
        }
        return r;
      })
    );
  };

  // Add customer row from Customer List (Draft mode, requiring confirm & lock)
  const handleAddRow = () => {
    if (isSalesClosedForVendor || isHistoryMode) {
      setToastMessage('Sales are closed for this vendor on this date. Matrix is locked & un-editable.');
      setShowLockedToast(true);
      setTimeout(() => setShowLockedToast(false), 2500);
      return;
    }
    const nextIndex = rows.length + 1;
    const colors = [
      'bg-amber-100 text-amber-700',
      'bg-rose-100 text-rose-700',
      'bg-indigo-100 text-indigo-700',
      'bg-teal-100 text-teal-700',
      'bg-cyan-100 text-cyan-700',
      'bg-emerald-100 text-emerald-700',
    ];

    // Pick first customer from customerList that isn't already added
    const availableCust =
      customerList.find((c) => !rows.some((r) => r.customerId === c.id || r.name.toLowerCase() === c.name.toLowerCase())) ||
      customerList[0];

    const customerName = availableCust ? availableCust.name : `Wholesale Customer ${nextIndex}`;
    const customerCode = availableCust ? `#${availableCust.id.toUpperCase()}` : `#CUST-${110 + nextIndex}`;
    const customerCity = availableCust?.city || '';
    const customerId = availableCust?.id;
    const avatarLetter = (customerName || 'C').charAt(0).toUpperCase();

    const initialProducts: { [id: string]: { qty: number; rate: number } } = {};
    products.forEach((p) => {
      initialProducts[p.id] = { qty: 0, rate: p.defaultRate || 40.0 };
    });

    const newRow: CustomerRowData = {
      id: `row-${Date.now()}`,
      customerId,
      customerCode,
      name: customerName,
      city: customerCity,
      avatarLetter,
      avatarColor: colors[nextIndex % colors.length],
      isConfirmed: false, // In draft state until confirmed and locked!
      products: initialProducts,
    };

    setRows((prev) => [...prev, newRow]);
  };

  // Handle Customer selection in draft row dropdown
  const handleCustomerSelect = (rowId: string, selectedVal: string) => {
    if (selectedVal === 'CUSTOM') {
      setRows((prev) =>
        prev.map((r) =>
          r.id === rowId
            ? {
                ...r,
                customerId: 'CUSTOM',
                name: '',
                city: '',
                customerCode: `#CUST-${Math.floor(100 + Math.random() * 900)}`,
                avatarLetter: '?',
              }
            : r
        )
      );
      return;
    }

    const found = customerList.find((c) => c.id === selectedVal);
    if (found) {
      setRows((prev) =>
        prev.map((r) =>
          r.id === rowId
            ? {
                ...r,
                customerId: found.id,
                name: found.name,
                city: found.city,
                customerCode: `#${found.id.toUpperCase()}`,
                avatarLetter: (found.name.charAt(0) || 'C').toUpperCase(),
              }
            : r
        )
      );
    }
  };

  // Handle custom name input
  const handleCustomNameChange = (rowId: string, nameVal: string) => {
    setRows((prev) =>
      prev.map((r) =>
        r.id === rowId
          ? {
              ...r,
              name: nameVal,
              avatarLetter: (nameVal.trim().charAt(0) || '?').toUpperCase(),
            }
          : r
      )
    );
  };

  // Confirm & Lock customer row
  const handleConfirmCustomerRow = (rowId: string) => {
    const target = rows.find((r) => r.id === rowId);
    if (!target) return;

    if (!target.name || !target.name.trim()) {
      setToastMessage('Please select or enter a valid customer name.');
      setShowLockedToast(true);
      setTimeout(() => setShowLockedToast(false), 2500);
      return;
    }

    setRows((prev) =>
      prev.map((r) => (r.id === rowId ? { ...r, isConfirmed: true } : r))
    );

    setToastMessage(`Customer "${target.name}" confirmed & locked! Selection cannot be changed.`);
    setShowLockedToast(true);
    setTimeout(() => setShowLockedToast(false), 3000);
  };

  // Delete row
  const handleDeleteRow = (rowId: string) => {
    if (isSalesClosedForVendor || isHistoryMode) {
      setToastMessage('Sales are closed for this vendor on this date. Matrix is locked & un-editable.');
      setShowLockedToast(true);
      setTimeout(() => setShowLockedToast(false), 2500);
      return;
    }
    if (rows.length <= 1) return;
    setRows(rows.filter((r) => r.id !== rowId));
  };

  const handleOpenAddProductModal = () => {
    if (isSalesClosedForVendor || isHistoryMode) {
      setToastMessage('Sales are closed for this vendor on this date. Matrix is locked & un-editable.');
      setShowLockedToast(true);
      setTimeout(() => setShowLockedToast(false), 2500);
      return;
    }
    const nextProdIdx = products.length + 1;
    // Suggest first grade not already selected
    const unusedGrade =
      availableGrades.find((g) => !products.some((p) => p.gradeKey === g.key)) ||
      availableGrades[0];

    setNewProductGradeKey(unusedGrade.key);
    setNewProductTitle(`Product ${nextProdIdx}`);
    setNewProductCustomSubtitle(unusedGrade.name);
    setNewProductDefaultRate(unusedGrade.defaultRate);
    setShowAddProductModal(true);
  };

  // Add a new product type/grade column to matrix
  const handleAddProductColumn = (e: React.FormEvent) => {
    e.preventDefault();
    const selectedGrade = availableGrades.find((g) => g.key === newProductGradeKey);
    const newId = `p_${Date.now()}`;
    const title = newProductTitle.trim() || `Type Product ${products.length + 1}`;
    const subtitle =
      newProductGradeKey === 'CUSTOM'
        ? newProductCustomSubtitle.trim() || 'Custom Grade'
        : selectedGrade?.name || 'Standard Nut';
    const tamilName = selectedGrade?.tamilName || '';
    const badge = selectedGrade?.badge || 'Mandi Grade';
    const defaultRate = Number(newProductDefaultRate) || 35.0;

    const newProd: AllocationProduct = {
      id: newId,
      gradeKey: newProductGradeKey,
      title,
      subtitle,
      tamilName,
      defaultRate,
      badge,
    };

    setProducts((prev) => [...prev, newProd]);

    // Initialize the new product column for all existing customer rows
    setRows((prev) =>
      prev.map((r) => ({
        ...r,
        products: {
          ...r.products,
          [newId]: { qty: 0, rate: defaultRate },
        },
      }))
    );

    setShowAddProductModal(false);
    setToastMessage(`Added "${title} (${subtitle})" column to allocation matrix!`);
    setShowLockedToast(true);
    setTimeout(() => setShowLockedToast(false), 3000);
  };

  // Change product grade on existing column via dropdown
  const handleProductGradeChange = (prodId: string, newGradeKey: string) => {
    const selectedGrade = availableGrades.find((g) => g.key === newGradeKey);
    if (!selectedGrade) return;

    setProducts((prev) =>
      prev.map((p) =>
        p.id === prodId
          ? {
              ...p,
              gradeKey: newGradeKey,
              subtitle: selectedGrade.name,
              tamilName: selectedGrade.tamilName,
              badge: selectedGrade.badge,
              defaultRate: selectedGrade.defaultRate,
            }
          : p
      )
    );

    // If existing rows have 0 rate for this product, auto-fill with the grade's benchmark rate
    setRows((prev) =>
      prev.map((r) => {
        const currentProdCell = r.products[prodId];
        if (currentProdCell && currentProdCell.rate === 0) {
          return {
            ...r,
            products: {
              ...r.products,
              [prodId]: {
                ...currentProdCell,
                rate: selectedGrade.defaultRate,
              },
            },
          };
        }
        return r;
      })
    );

    setToastMessage(`Column updated to Grade: "${selectedGrade.name}" (${selectedGrade.tamilName})`);
    setShowLockedToast(true);
    setTimeout(() => setShowLockedToast(false), 3000);
  };

  const handleProductDefaultRateChange = (prodId: string, val: string) => {
    const newRate = parseFloat(val) || 0;
    setProducts((prev) =>
      prev.map((p) => (p.id === prodId ? { ...p, defaultRate: newRate } : p))
    );
  };

  // Delete a product column from matrix
  const handleDeleteProductColumn = (prodId: string) => {
    if (products.length <= 1) {
      setToastMessage('At least one product column must be retained in the matrix.');
      setShowLockedToast(true);
      setTimeout(() => setShowLockedToast(false), 3000);
      return;
    }

    const removedProd = products.find((p) => p.id === prodId);
    setProducts((prev) => prev.filter((p) => p.id !== prodId));
    setRows((prev) =>
      prev.map((r) => {
        const copy = { ...r.products };
        delete copy[prodId];
        return { ...r, products: copy };
      })
    );

    setToastMessage(`Removed product column "${removedProd?.title || prodId}".`);
    setShowLockedToast(true);
    setTimeout(() => setShowLockedToast(false), 2500);
  };

  // Reset to original preset
  const handleReset = () => {
    setProducts([
      {
        id: 'p1',
        gradeKey: 'A_GRADE_RAW',
        title: 'Product 1',
        subtitle: 'A-Grade Raw',
        tamilName: 'முதல் தரம் - பெரிய காய்',
        defaultRate: 45.0,
        badge: '500ml+ Water',
      },
      {
        id: 'p2',
        gradeKey: 'STD_POLY',
        title: 'Product 2',
        subtitle: 'Standard Poly',
        tamilName: 'நடுத்தர காய் - பாலி',
        defaultRate: 38.0,
        badge: '350ml-450ml',
      },
      {
        id: 'p3',
        gradeKey: 'BULK_GRAIN',
        title: 'Product 3',
        subtitle: 'Bulk Grain',
        tamilName: 'மொத்த ஏற்றுமதி தரம்',
        defaultRate: 40.0,
        badge: 'Sorted Grade',
      },
    ]);

    setRows([
      {
        id: 'row-1',
        customerCode: '#CUST-101',
        name: 'Rajesh Kumar',
        city: 'Coimbatore',
        avatarLetter: 'R',
        avatarColor: 'bg-blue-100 text-blue-700',
        isConfirmed: true,
        products: {
          p1: { qty: 120, rate: 45.0 },
          p2: { qty: 50, rate: 38.0 },
          p3: { qty: 0, rate: 0 },
        },
      },
      {
        id: 'row-2',
        customerCode: '#CUST-104',
        name: 'Metro Stores',
        city: 'Bengaluru',
        avatarLetter: 'M',
        avatarColor: 'bg-emerald-100 text-emerald-700',
        isConfirmed: true,
        products: {
          p1: { qty: 200, rate: 45.0 },
          p2: { qty: 0, rate: 0 },
          p3: { qty: 75, rate: 40.0 },
        },
      },
      {
        id: 'row-3',
        customerCode: '#CUST-109',
        name: 'Anand Agency',
        city: 'Chennai',
        avatarLetter: 'A',
        avatarColor: 'bg-purple-100 text-purple-700',
        isConfirmed: true,
        products: {
          p1: { qty: 80, rate: 45.0 },
          p2: { qty: 110, rate: 38.0 },
          p3: { qty: 40, rate: 40.0 },
        },
      },
    ]);
  };

  const handleClearAll = () => {
    if (confirm('Are you sure you want to clear all data in the allocation matrix?')) {
      setRows([]);
      try {
        localStorage.removeItem('siva_mandi_daily_allocation_matrix');
      } catch (e) {}
      setToastMessage('Allocation matrix cleared successfully.');
      setShowLockedToast(true);
      setTimeout(() => setShowLockedToast(false), 2500);
    }
  };

  // Save Allocation Batch Handler
  const handleSaveAllocationBatch = () => {
    try {
      localStorage.setItem('siva_mandi_daily_allocation_matrix', JSON.stringify(rows));
      setToastMessage('Allocation batch saved successfully! Shown daily until you click Sales Closed.');
      setShowLockedToast(true);
      setTimeout(() => setShowLockedToast(false), 3000);
    } catch (e) {
      setToastMessage('Error saving batch.');
      setShowLockedToast(true);
      setTimeout(() => setShowLockedToast(false), 2500);
    }
  };

  // Handle Sales Closed Confirmation button
  const handleCloseSalesConfirmation = () => {
    const newSales: SaleEntry[] = [];
    rows.forEach((row, idx) => {
      let totalRowNuts = 0;
      let totalRowGross = 0;
      const productSummaryParts: string[] = [];

      products.forEach((p) => {
        const cell = row.products[p.id];
        if (cell && cell.qty > 0) {
          totalRowNuts += cell.qty;
          const lineAmt = cell.qty * cell.rate;
          totalRowGross += lineAmt;
          productSummaryParts.push(`${p.title} (${cell.qty} nos @ ₹${cell.rate})`);
        }
      });

      if (totalRowNuts > 0) {
        const productGradesList: any[] = [];
        products.forEach((p) => {
          const cell = row.products[p.id];
          if (cell && cell.qty > 0) {
            productGradesList.push({
              productId: p.id,
              name: p.title,
              qty: cell.qty,
              rate: cell.rate,
            });
          }
        });

        const avgRate = totalRowNuts > 0 ? totalRowGross / totalRowNuts : 38.0;
        const commission = Math.round(totalRowGross * 0.05);
        const loading = totalRowNuts * 1.0;
        const netRec = totalRowGross + loading;

        const newSale: SaleEntry = {
          id: `sale-matrix-${Date.now()}-${idx}`,
          invoiceNo: `SAL-2026-${String(Math.floor(100 + Math.random() * 900))}`,
          date: allocationDate,
          customerId: row.customerId !== 'CUSTOM' ? row.customerId : undefined,
          buyerName: row.name.toUpperCase(),
          buyerCity: row.city || 'Pollachi / Regional Market',
          vehicleNo: `${activeVendor.name} (Allocation Matrix)`,
          driverName: 'Mandi Direct Dispatch',
          productGrade: productSummaryParts.join(', ') || 'Mixed Grades',
          grades: productGradesList,
          totalNuts: totalRowNuts,
          ratePerNut: Number(avgRate.toFixed(2)),
          grossAmount: totalRowGross,
          mandiCommission: commission,
          loadingCoolie: loading,
          netReceivable: netRec,
          receivedAmount: netRec,
          pendingAmount: 0,
          status: 'PAID',
          paymentMode: 'NEFT',
          paymentRef: `MATRIX-${Math.floor(100000 + Math.random() * 900000)}`,
        };
        newSales.push(newSale);
      }
    });

    if (newSales.length === 0) {
      setToastMessage('No nut quantities allocated in matrix to close sales.');
      setShowLockedToast(true);
      setTimeout(() => setShowLockedToast(false), 2500);
      return;
    }

    if (confirm(`Confirm closing sales allocation for "${activeVendor.name}"? This will move ${newSales.length} dispatches to Sales History and reset allocation matrix fresh for the new day.`)) {
      onCloseAndSaveSales?.(newSales);

      // Clear draft allocation matrix from storage
      try {
        localStorage.removeItem('siva_mandi_daily_allocation_matrix');
      } catch (e) {}

      // Reset matrix rows to fresh (0 qty)
      setRows((prev) =>
        prev.map((r) => {
          const resetProds: any = {};
          products.forEach((p) => {
            resetProds[p.id] = { qty: 0, rate: p.defaultRate || 40.0 };
          });
          return { ...r, products: resetProds };
        })
      );

      onSwitchToHistory?.();
      setToastMessage(`Sales closed successfully! Moved to Sales History & matrix reset fresh.`);
      setShowLockedToast(true);
      setTimeout(() => setShowLockedToast(false), 3000);
    }
  };

  // Computations
  const colTotals: { [prodId: string]: { qty: number; amount: number } } = {};
  products.forEach((p) => {
    let q = 0;
    let amt = 0;
    activeRows.forEach((r: CustomerRowData) => {
      const cell = r.products[p.id];
      if (cell && cell.qty > 0) {
        q += cell.qty;
        amt += cell.qty * cell.rate;
      }
    });
    colTotals[p.id] = { qty: q, amount: amt };
  });

  const grossTotalQuantity = Object.values(colTotals).reduce((sum, c) => sum + c.qty, 0);
  const subtotalBeforeTax = Object.values(colTotals).reduce((sum, c) => sum + c.amount, 0);
  const taxesAmount = (subtotalBeforeTax * taxRatePercent) / 100;
  const grandTotal = subtotalBeforeTax + taxesAmount;

  const formatINR = (val: number, showDecimals = true): string => {
    if (showDecimals) {
      return `₹${val.toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
    }
    return `₹${Math.round(val).toLocaleString('en-IN')}`;
  };

  const handleExportCSV = () => {
    const headers = [
      'Customer Code',
      'Customer Name',
      ...products.flatMap((p) => [`${p.title} Qty`, `${p.title} Rate`, `${p.title} Amount`]),
      'Total Amount',
    ];

    const dataRows = rows.map((r) => {
      let rTotal = 0;
      const cells: any[] = [r.customerCode, `"${r.name}"`];
      products.forEach((p) => {
        const c = r.products[p.id] || { qty: 0, rate: 0 };
        const amt = c.qty * c.rate;
        rTotal += amt;
        cells.push(c.qty, c.rate, amt);
      });
      cells.push(rTotal);
      return cells;
    });

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...dataRows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Sales_Allocation_${activeVendor.name.replace(/\s+/g, '_')}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification when Locked Vendor is accessed */}
      {showLockedToast && (
        <div className="fixed top-20 right-8 z-50 bg-slate-900 text-white text-xs px-4 py-2.5 rounded-xl shadow-xl border border-slate-700 flex items-center gap-2 animate-fade-in">
          <Lock className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 1. TOP SECTION: PURCHASE VENDOR NAME */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-blue-600" />
            <h3 className="text-xs font-bold text-slate-700 tracking-wider uppercase flex items-center gap-2">
              <span>Purchase Vendor Name</span>
              <span className="text-[10px] text-slate-400 font-normal lowercase">
                (active source: <strong className="text-slate-800">{activeVendor.name}</strong>)
              </span>
            </h3>
          </div>
          <button
            onClick={() => setShowChooseVendorModal(true)}
            className="text-xs font-semibold text-blue-600 hover:text-blue-800 transition-colors cursor-pointer"
          >
            View All ({vendorCards.length + mandiVendors.length})
          </button>
        </div>

        {/* Horizontal Vendor Selector Cards */}
        <div className="flex items-center gap-3 overflow-x-auto pb-1">
          {vendorCards.map((vendor) => {
            const isSelected = activeVendorId === vendor.id;
            return (
              <div
                key={vendor.id}
                onClick={() => handleSelectVendorCard(vendor)}
                className={`relative min-w-[210px] sm:min-w-[230px] p-3.5 rounded-xl cursor-pointer transition-all duration-150 select-none ${
                  isSelected
                    ? 'border-2 border-blue-600 bg-white shadow-xs ring-2 ring-blue-500/10'
                    : 'border border-slate-200 bg-white hover:border-slate-300 shadow-2xs'
                }`}
              >
                {/* Top Badge & Status */}
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        isSelected
                          ? 'bg-blue-600 text-white'
                          : vendor.tag === 'Active'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {vendor.tag}
                    </span>

                    {/* Non-editable locked badge indicator */}
                    {vendor.isConfirmed && (
                      <span
                        className="text-[10px] text-slate-400 flex items-center gap-0.5 cursor-help"
                        title="Vendor details confirmed and locked (read-only)"
                      >
                        <Lock className="w-3 h-3 text-slate-400" />
                      </span>
                    )}
                  </div>

                  {isSelected && (
                    <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                  )}
                </div>

                {/* Vendor Name */}
                <h4 className="font-bold text-sm text-slate-900 truncate flex items-center gap-1">
                  <span>{vendor.name}</span>
                </h4>

                {/* Subtitle / GSTIN / Location */}
                <p className="text-[11px] text-slate-400 font-mono mt-0.5 truncate">
                  {vendor.village ? `${vendor.village} · ` : ''}
                  {vendor.gstin}
                </p>
              </div>
            );
          })}

          {/* + New Button: Opens choose vendor tab and confirm modal */}
          <button
            onClick={() => setShowChooseVendorModal(true)}
            className="border-2 border-dashed border-slate-300 hover:border-blue-500 bg-white hover:bg-blue-50/20 rounded-xl flex flex-col items-center justify-center p-3.5 min-w-[70px] h-[92px] text-slate-400 hover:text-blue-600 transition-all cursor-pointer shrink-0 shadow-2xs group"
            title="Choose and Confirm Purchase Vendor"
          >
            <Plus className="w-5 h-5 stroke-[2.5] group-hover:scale-110 transition-transform" />
            <span className="text-[11px] font-medium mt-1">New</span>
          </button>
        </div>
      </div>

      {/* 2. ALLOCATION MATRIX TABLE SECTION */}
      <div className="space-y-3">
        {/* Header Title & Hint */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <h3 className="font-bold text-base text-slate-900 tracking-tight">
              Billing Matrix
            </h3>
            <span className="bg-slate-100 text-slate-600 text-[11px] font-semibold px-2 py-0.5 rounded-full">
              {activeRows.length} Entries
            </span>

            {/* Allocation Date Picker */}
            <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-2.5 py-1 text-xs shadow-2xs">
              <Calendar className="w-3.5 h-3.5 text-emerald-700" />
              <span className="text-slate-500 font-medium">Date:</span>
              <input
                type="date"
                value={allocationDate}
                onChange={(e) => {
                  setAllocationDate(e.target.value);
                  try {
                    localStorage.setItem('siva_mandi_allocation_date', e.target.value);
                  } catch (err) {}
                }}
                className="bg-transparent font-mono font-bold text-slate-800 focus:outline-none cursor-pointer"
              />
            </div>

            <span className="text-xs text-slate-400 hidden xl:inline">
              · Source: <span className="font-semibold text-slate-700">{activeVendor.name}</span>
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {isHistoryMode ? (
              <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1.5 shadow-xs">
                <Lock className="w-3.5 h-3.5 text-emerald-700" />
                <span>Billing History (Completed Dispatches)</span>
              </span>
            ) : (
              <>
                <button
                  onClick={handleCloseSalesConfirmation}
                  className="px-3.5 py-1.5 bg-[#064e3b] hover:bg-emerald-900 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95 transition-all"
                  title="Confirm and close sales allocation, moving records to Sales History and resetting matrix"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Sales Closed / விற்பனை உறுதி</span>
                </button>

                <button
                  onClick={handleOpenAddProductModal}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95 transition-all"
                  title="Add a new coconut product grade column to matrix"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>+ Add Grade</span>
                </button>

                <button
                  onClick={handleReset}
                  className="text-xs text-slate-400 hover:text-slate-600 flex items-center gap-1 cursor-pointer transition-colors p-1"
                  title="Reset matrix to initial sample"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>

                <button
                  onClick={handleClearAll}
                  className="text-xs text-rose-500 hover:text-rose-700 flex items-center gap-1 cursor-pointer transition-colors p-1 font-semibold"
                  title="Clear all rows in allocation matrix"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear All</span>
                </button>
              </>
            )}
            <span className="text-xs text-slate-400 italic hidden sm:inline">
              Scroll → for more types
            </span>
          </div>
        </div>

        {/* Table Card */}
        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[760px]">
              {/* Product Group Headers */}
              <thead>
                <tr className="border-b border-slate-200 bg-[#f8fafc]">
                  <th className="py-2.5 px-4 w-[240px] bg-slate-100/70 align-bottom">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                        Coconut Grades
                      </span>
                    </div>
                  </th>
                  {products.map((p, idx) => {
                    const colorBorders = [
                      'border-t-blue-500',
                      'border-t-emerald-500',
                      'border-t-amber-500',
                      'border-t-purple-500',
                      'border-t-orange-500',
                      'border-t-teal-500',
                      'border-t-indigo-500',
                    ];
                    const topBorderColor = colorBorders[idx % colorBorders.length];
                    return (
                      <th
                        key={p.id}
                        colSpan={2}
                        className={`py-2 px-3 text-center border-l border-slate-200 border-t-3 ${topBorderColor} bg-white transition-colors`}
                      >
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <div className="font-bold text-xs text-slate-900 tracking-tight flex items-center gap-1">
                            <span>{p.title}</span>
                          </div>

                          <div className="flex items-center gap-1">
                            {p.badge && (
                              <span className="text-[9px] font-mono font-semibold px-1 py-0.2 rounded bg-slate-100 text-slate-600">
                                {p.badge}
                              </span>
                            )}
                            {products.length > 1 && (
                              <button
                                onClick={() => handleDeleteProductColumn(p.id)}
                                className="text-slate-300 hover:text-rose-500 p-0.5 rounded transition-colors cursor-pointer"
                                title="Remove this product column"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Grade Dropdown Selector */}
                        <div className="mt-1">
                          <select
                            value={p.gradeKey || ''}
                            onChange={(e) => handleProductGradeChange(p.id, e.target.value)}
                            className="w-full text-[11px] font-semibold bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 hover:border-blue-400 focus:border-blue-500 rounded py-1 px-1.5 text-slate-800 focus:outline-none cursor-pointer transition-colors shadow-2xs"
                            title="Choose Coconut Product Grade"
                          >
                            {availableGrades.map((g) => (
                              <option key={g.key} value={g.key}>
                                {g.name} · {g.tamilName.split('-')[0].trim()}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Tamil name & benchmark info */}
                        <div className="text-[10px] text-slate-500 font-normal mt-1 flex items-center justify-center gap-1 flex-wrap">
                          {p.tamilName && (
                            <span className="text-emerald-700 bg-emerald-50/80 px-1.5 py-0.2 rounded text-[10px] font-medium">
                              {p.tamilName}
                            </span>
                          )}
                          <span className="text-slate-500 flex items-center gap-0.5 font-semibold">
                            <span>Std: ₹</span>
                            <input
                              type="number"
                              step="0.5"
                              min="0"
                              value={p.defaultRate === 0 ? '' : p.defaultRate}
                              onChange={(e) => handleProductDefaultRateChange(p.id, e.target.value)}
                              className="w-12 bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 hover:border-blue-400 focus:border-blue-500 rounded px-1 py-0.5 text-center font-mono font-bold text-[10px] text-slate-900 focus:outline-none transition-colors shadow-2xs"
                              title="Edit standard default rate (applies when adding new customers)"
                            />
                          </span>
                        </div>
                      </th>
                    );
                  })}
                </tr>

                {/* Subcolumns: Customer Name | Nos (Qty) | Rate (₹) */}
                <tr className="border-b border-slate-200 bg-white text-[11px] font-semibold text-slate-500">
                  <th className="py-2.5 px-4 text-slate-700">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1 cursor-pointer select-none">
                        <span>Customer Name</span>
                        <span className="text-slate-400 text-[10px]">˅</span>
                      </div>
                      <span className="text-[10px] text-blue-600 bg-blue-50 font-normal px-1.5 py-0.5 rounded border border-blue-100 hidden sm:inline">
                        Customer List Dropdown
                      </span>
                    </div>
                  </th>

                  {products.map((p) => (
                    <React.Fragment key={p.id}>
                      <th className="py-2 px-1 text-center border-l border-slate-100 w-[100px]">
                        Nos (Qty)
                      </th>
                      <th className="py-2 px-1 text-center w-[100px]">
                        Rate (₹)
                      </th>
                    </React.Fragment>
                  ))}
                </tr>
              </thead>

              {/* Rows */}
              <tbody className="divide-y divide-slate-100 text-xs">
                {products.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-slate-500 bg-white">
                      <div className="flex flex-col items-center justify-center space-y-2">
                        <p className="text-sm font-semibold text-slate-800">No product columns added yet for this vendor.</p>
                        <p className="text-xs text-slate-400">Click "+ Add Grade" above to add product types dynamically based on availability.</p>
                      </div>
                    </td>
                  </tr>
                ) : activeRows.length === 0 ? (
                  <tr>
                    <td colSpan={products.length * 2 + 1} className="py-12 text-center text-slate-500 bg-white">
                      <div className="flex flex-col items-center justify-center space-y-2">
                        <p className="text-sm font-semibold text-slate-800">
                          {isHistoryMode ? 'No dispatches recorded for this vendor on this date.' : 'No customer allocation rows added yet.'}
                        </p>
                        <p className="text-xs text-slate-400">
                          {isHistoryMode ? 'Select another date or vendor tab above.' : 'Click "+ Add Customer Row" below to allocate quantities.'}
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  activeRows.map((row: CustomerRowData) => {
                    let rowTotalNuts = 0;
                    let rowTotalAmount = 0;
                    products.forEach((p) => {
                      const cell = row.products[p.id];
                      if (cell) {
                        rowTotalNuts += cell.qty;
                        rowTotalAmount += cell.qty * cell.rate;
                      }
                    });

                    return (
                      <tr key={row.id} className="hover:bg-slate-50/60 transition-colors group">
                        {/* Customer Cell: Dynamic Dropdown if draft, Locked Card if confirmed */}
                        <td className="py-3 px-4">
                          {row.isConfirmed ? (
                            /* Confirmed & Locked Customer Card */
                            <div className="flex items-center gap-2.5">
                              <div
                                className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${row.avatarColor}`}
                              >
                                {row.avatarLetter}
                              </div>
                              <div className="overflow-hidden min-w-0">
                                <div className="font-bold text-slate-900 truncate flex items-center gap-2">
                                  <span>{row.name}</span>
                                  {row.name && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleOpenMatrixPaymentModal(row);
                                      }}
                                      className="px-2 py-0.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-md text-[10px] font-semibold flex items-center gap-1 shadow-2xs cursor-pointer transition-colors"
                                      title="Record Customer Payment"
                                    >
                                      <CreditCard className="w-3 h-3" />
                                      <span>Payment</span>
                                    </button>
                                  )}
                                </div>
                                <div className="text-[10px] text-slate-400 font-mono flex items-center gap-1.5">
                                  <span>{row.customerCode}</span>
                                  <Lock className="w-3 h-3 text-slate-400 shrink-0" />
                                  {row.city && (
                                    <span className="text-slate-300">
                                      · {row.city.split('(')[0].trim()}
                                    </span>
                                  )}
                                </div>
                              </div>

                              {/* Number of nuts and total rate/amount */}
                              <div className="ml-auto text-right shrink-0 font-mono pl-2">
                                <div className="text-xs font-bold text-slate-900">{rowTotalNuts} nos</div>
                                <div className="text-[10px] text-slate-500 font-semibold">{formatINR(rowTotalAmount, false)}</div>
                              </div>
                            </div>
                          ) : (
                        /* Draft Row: Dropdown from Customer List + Confirm & Lock Button */
                        <div className="space-y-1.5 min-w-[210px] bg-blue-50/40 p-2 rounded-xl border border-blue-200">
                          <div className="flex items-center gap-2">
                            <div
                              className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[10px] shrink-0 ${row.avatarColor}`}
                            >
                              {row.avatarLetter}
                            </div>
                            <div className="flex-1 min-w-0">
                              <select
                                value={row.customerId || ''}
                                onChange={(e) => handleCustomerSelect(row.id, e.target.value)}
                                className="w-full bg-white border border-blue-400 focus:border-blue-600 rounded-md py-1 px-2 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500 transition-colors shadow-2xs"
                              >
                                <option value="" disabled>-- Select Customer from List --</option>
                                {customerList.map((c) => (
                                  <option key={c.id} value={c.id}>
                                    {c.name} · {c.city.split('(')[0].trim()} (#{c.id})
                                  </option>
                                ))}
                                <option value="CUSTOM">+ Enter Custom Client Name...</option>
                              </select>
                            </div>
                          </div>

                          {row.customerId === 'CUSTOM' && (
                            <input
                              type="text"
                              placeholder="Enter Customer / Client Name"
                              value={row.name}
                              onChange={(e) => handleCustomNameChange(row.id, e.target.value)}
                              className="w-full bg-white border border-slate-300 focus:border-blue-500 rounded px-2 py-1 text-xs text-slate-900 font-medium focus:outline-none"
                              autoFocus
                            />
                          )}

                          {/* Confirm & Lock and Cancel Actions */}
                          <div className="flex items-center justify-between gap-1.5 pt-0.5">
                            <button
                              type="button"
                              onClick={() => handleConfirmCustomerRow(row.id)}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold px-2.5 py-1 rounded-md flex items-center gap-1 cursor-pointer transition-colors shadow-xs active:scale-95"
                              title="Confirm customer selection and lock row from further edits"
                            >
                              <Lock className="w-3 h-3" />
                              <span>Confirm & Lock</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteRow(row.id)}
                              className="text-slate-400 hover:text-rose-600 text-[11px] font-medium px-1.5 py-0.5 rounded cursor-pointer transition-colors"
                              title="Cancel row"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </td>

                    {/* Product Cells */}
                    {products.map((p) => {
                      const item = row.products[p.id] || { qty: 0, rate: 0 };
                      const lineSubtotal = item.qty > 0 && item.rate > 0 ? item.qty * item.rate : 0;

                      if (isHistoryMode) {
                        return (
                          <React.Fragment key={p.id}>
                            <td className="py-2 px-1 text-center border-l border-slate-100 align-top">
                              <div className="font-mono font-medium text-slate-900">
                                {item.qty > 0 ? `${item.qty} nos` : '-'}
                              </div>
                              <div className="text-[10px] font-mono text-slate-400 text-right pr-0.5 mt-0.5 h-3">
                                {lineSubtotal > 0 ? formatINR(lineSubtotal) : '-'}
                              </div>
                            </td>
                            <td className="py-2 px-1 text-center align-top">
                              <div className="font-mono text-slate-600">
                                {item.rate > 0 ? `₹${item.rate}` : '-'}
                              </div>
                            </td>
                          </React.Fragment>
                        );
                      }

                      return (
                        <React.Fragment key={p.id}>
                          <td className="py-2 px-1 text-center border-l border-slate-100 align-top">
                            <input
                              type="number"
                              min="0"
                              placeholder="Nos"
                              value={item.qty === 0 ? '' : item.qty}
                              onChange={(e) =>
                                handleCellChange(row.id, p.id, 'qty', e.target.value)
                              }
                              className="w-full bg-[#f8fafc] hover:bg-white focus:bg-white border border-slate-200 focus:border-blue-500 rounded-md py-1 px-1 text-center font-mono font-medium text-xs text-slate-900 focus:outline-none transition-colors"
                            />
                            <div className="text-[10px] font-mono text-slate-400 text-right pr-0.5 mt-0.5 h-3">
                              {lineSubtotal > 0 ? formatINR(lineSubtotal) : '-'}
                            </div>
                          </td>

                          <td className="py-2 px-1 text-center align-top">
                            <input
                              type="number"
                              step="0.5"
                              min="0"
                              placeholder="Rate"
                              value={item.rate === 0 ? '' : item.rate}
                              onChange={(e) =>
                                handleCellChange(row.id, p.id, 'rate', e.target.value)
                              }
                              className="w-full bg-[#f8fafc] hover:bg-white focus:bg-white border border-slate-200 focus:border-blue-500 rounded-md py-1 px-1 text-center font-mono font-medium text-xs text-slate-900 focus:outline-none transition-colors"
                            />
                          </td>
                        </React.Fragment>
                      );
                    })}
                      </tr>
                    );
                  })
                )}
            </tbody>

              {/* Column Totals Footer */}
              <tfoot>
                <tr className="bg-[#f8fafc] border-t-2 border-slate-200 text-xs font-bold text-slate-900">
                  <td className="py-3 px-4">Column Totals</td>

                  {products.map((p) => {
                    const cTot = colTotals[p.id];
                    return (
                      <React.Fragment key={p.id}>
                        <td className="py-3 px-2 text-center border-l border-slate-200 font-mono">
                          {cTot.qty > 0 ? `${cTot.qty} nos` : '0 nos'}
                        </td>
                        <td className="py-3 px-2 text-right font-mono pr-3">
                          {cTot.amount > 0 ? formatINR(cTot.amount, false) : '₹0'}
                        </td>
                      </React.Fragment>
                    );
                  })}
                </tr>
              </tfoot>
            </table>
          </div>

          {/* MOBILE APP VIEW (Card-Based Layout for Mobile & Tablet Apps) */}
          <div className="block md:hidden divide-y divide-slate-100 bg-slate-50/60 p-3 space-y-3">
            <div className="bg-emerald-800 text-white p-3 rounded-xl flex items-center justify-between text-xs font-bold mb-2 shadow-xs">
              <span>Mobile App Billing Matrix</span>
              <span className="bg-emerald-700 px-2.5 py-0.5 rounded-full text-[10px]">{activeRows.length} Customers</span>
            </div>

            {activeRows.length === 0 ? (
              <div className="py-10 text-center text-slate-400 text-xs">
                No customer allocation rows added yet. Tap "+ Add Customer Row" below.
              </div>
            ) : (
              activeRows.map((row: CustomerRowData) => {
                let rowTotalNuts = 0;
                let rowTotalAmount = 0;
                products.forEach((p) => {
                  const cell = row.products[p.id];
                  if (cell) {
                    rowTotalNuts += cell.qty;
                    rowTotalAmount += cell.qty * cell.rate;
                  }
                });

                return (
                  <div key={row.id} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${row.avatarColor}`}>
                          {row.avatarLetter}
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900 text-sm">{row.name}</h4>
                          <p className="text-[11px] text-slate-500 font-medium">
                            {row.city ? `${row.city} · ` : ''}
                            <span className="font-mono text-emerald-700">{row.customerCode}</span>
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-mono font-extrabold text-emerald-900 text-xs">{rowTotalNuts.toLocaleString()} nuts</div>
                        <div className="font-mono text-xs font-bold text-slate-800">{formatINR(rowTotalAmount, false)}</div>
                      </div>
                    </div>

                    {/* Product Grades Mobile Card Grid */}
                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                      {products.map((p) => {
                        const cell = row.products[p.id] || { qty: 0, rate: p.defaultRate || 40 };
                        return (
                          <div key={p.id} className="bg-slate-50/80 border border-slate-200/90 rounded-xl p-2.5 space-y-1.5 shadow-2xs">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-bold text-slate-800 truncate">{p.title}</span>
                              <span className="text-[9px] bg-slate-200 text-slate-700 font-mono px-1 rounded">{p.badge}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <div className="flex-1">
                                <label className="text-[9px] text-slate-400 block font-semibold">Qty (Nos)</label>
                                <input
                                  type="number"
                                  min="0"
                                  value={cell.qty === 0 ? '' : cell.qty}
                                  onChange={(e) => handleCellChange(row.id, p.id, 'qty', e.target.value)}
                                  disabled={isSalesClosedForVendor || isHistoryMode}
                                  className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1.5 font-mono font-bold text-xs text-center text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                                  placeholder="0"
                                />
                              </div>
                              <div className="flex-1">
                                <label className="text-[9px] text-slate-400 block font-semibold">Rate (₹)</label>
                                <input
                                  type="number"
                                  step="0.5"
                                  min="0"
                                  value={cell.rate === 0 ? '' : cell.rate}
                                  onChange={(e) => handleCellChange(row.id, p.id, 'rate', e.target.value)}
                                  disabled={isSalesClosedForVendor || isHistoryMode}
                                  className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1.5 font-mono text-xs text-center text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                                  placeholder="0"
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Table Bottom Action Bar */}
          <div className="p-3.5 bg-white border-t border-slate-100 flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-3">
              {isHistoryMode ? (
                <span className="text-xs text-slate-500 font-medium flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Read-only Billing History Dispatches</span>
                </span>
              ) : (
                <>
                  <button
                    onClick={handleAddRow}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1.5 cursor-pointer transition-colors active:scale-95"
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>+ Add Customer Row</span>
                  </button>

                  <span className="text-slate-300">|</span>

                  <button
                    onClick={handleOpenAddProductModal}
                    className="text-xs font-semibold text-emerald-700 hover:text-emerald-900 flex items-center gap-1.5 cursor-pointer transition-colors active:scale-95"
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>+ Add Product Type / Grade</span>
                  </button>
                </>
              )}
            </div>

            <button
              onClick={handleExportCSV}
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-slate-400" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. GRAND TOTAL SUMMARY CARD AT BOTTOM */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pt-2">
        {/* Left helper info */}
        <div className="text-xs text-slate-500 max-w-md space-y-1">
          <div className="font-semibold text-slate-800 flex items-center gap-2">
            <span>Wholesale Dispatch Allocation Summary</span>
            <span className="bg-slate-100 text-slate-700 text-[10px] font-bold px-2 py-0.5 rounded flex items-center gap-1">
              <Lock className="w-3 h-3 text-slate-500" />
              <span>Vendor Locked</span>
            </span>
          </div>
          <p>
            Allocating from confirmed vendor: <strong className="text-slate-800">{activeVendor.name}</strong>.
            All quantities debited against this vendor batch are immutable and reflected in the customer ledgers.
          </p>

          <div className="pt-2 flex items-center gap-2">
            <button
              onClick={() => {
                setSavedSuccess(true);
                setTimeout(() => setSavedSuccess(false), 2500);
              }}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors active:scale-95"
            >
              {savedSuccess ? (
                <>
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                  <span>Allocation Saved & Locked!</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Allocation Batch</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right Summary Card matching screenshot */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs w-full sm:max-w-xs space-y-2.5">
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span>Gross Total Quantity:</span>
            <span className="font-mono font-semibold text-slate-900">
              {grossTotalQuantity} Units
            </span>
          </div>

          {/* Grade-wise Breakdown Chips */}
          <div className="pt-2 border-t border-slate-100 space-y-1.5">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Grade-wise Breakdown
            </div>
            <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
              {products.map((p) => {
                const t = colTotals[p.id] || { qty: 0, amount: 0 };
                return (
                  <div key={p.id} className="flex items-center justify-between text-[11px] text-slate-600">
                    <span className="truncate max-w-[150px] font-medium" title={`${p.title} - ${p.subtitle}`}>
                      {p.title} ({p.subtitle}):
                    </span>
                    <span className="font-mono text-slate-900 shrink-0">
                      {t.qty} nos · {formatINR(t.amount, false)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="border-t border-slate-200 pt-3 flex items-center justify-between">
            <span className="font-bold text-sm text-slate-900">Grand Total:</span>
            <span className="font-bold text-lg font-mono text-blue-700 tracking-tight">
              {formatINR(grandTotal)}
            </span>
          </div>
        </div>
      </div>

      {/* 4. MODAL: CHOOSE PURCHASE VENDOR & CONFIRM (BECOMES IMMUTABLE / NON-EDITABLE) */}
      {showChooseVendorModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-scale-up">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Select & Confirm Purchase Vendor
                  </h3>
                  <p className="text-xs text-slate-500">
                    Integrate farmer harvest lot or logistics vendor.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowChooseVendorModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmVendor} className="mt-4 space-y-4">
              {/* Radio tabs between Registered Mandi Vendors vs Custom Entity */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Choose Purchase Vendor Source *
                </label>
                <select
                  value={selectedMandiVendorId}
                  onChange={(e) => setSelectedMandiVendorId(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-900 focus:ring-1 focus:ring-blue-500"
                >
                  <optgroup label="Registered Coconut Farmers / Groves">
                    {mandiVendors.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name} — {v.village} ({v.phone})
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Other Corporate / Logistics Entities">
                    <option value="CUSTOM">+ Enter Custom Vendor / Harvest Lot</option>
                  </optgroup>
                </select>
              </div>

              {/* If Custom Entity entered */}
              {selectedMandiVendorId === 'CUSTOM' ? (
                <div className="space-y-3 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Vendor / Company Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Kaveri Agro Traders"
                      value={customVendorName}
                      onChange={(e) => setCustomVendorName(e.target.value)}
                      className="w-full bg-white p-2 border border-slate-200 rounded-lg font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      GSTIN / Reg Identifier
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. GSTIN: 33AABCT9981..."
                      value={customGstin}
                      onChange={(e) => setCustomGstin(e.target.value)}
                      className="w-full bg-white p-2 border border-slate-200 rounded-lg font-mono"
                    />
                  </div>
                </div>
              ) : (
                /* Display Selected Mandi Vendor Snapshot */
                (() => {
                  const currentMandiVendor = mandiVendors.find(
                    (v) => v.id === selectedMandiVendorId
                  );
                  if (!currentMandiVendor) return null;
                  return (
                    <div className="bg-blue-50/50 border border-blue-200/80 rounded-xl p-3 text-xs space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900 text-sm">
                          {currentMandiVendor.name}
                        </span>
                        <span className="bg-blue-100 text-blue-800 font-bold px-2 py-0.5 rounded text-[10px]">
                          Grove Grower
                        </span>
                      </div>
                      <div className="text-slate-600 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        <span>{currentMandiVendor.village}, {currentMandiVendor.district}</span>
                      </div>
                      <div className="text-slate-600 flex items-center gap-1 font-mono">
                        <Phone className="w-3 h-3 text-emerald-600" />
                        <span>{currentMandiVendor.phone}</span>
                      </div>
                      <div className="text-slate-500 text-[11px] pt-1 border-t border-blue-100 flex justify-between">
                        <span>Total Harvest History: {currentMandiVendor.totalNutsSupplied.toLocaleString()} nuts</span>
                        <span>{currentMandiVendor.treesCount} Trees in Grove</span>
                      </div>
                    </div>
                  );
                })()
              )}

              {/* Tag / Category */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Procurement Tag
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {(['Active', 'Regular', 'Wholesale', 'Grove Harvest'] as const).map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setVendorTag(tag)}
                      className={`py-1.5 text-xs font-semibold rounded-lg border cursor-pointer transition-colors ${
                        vendorTag === tag
                          ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>

              {/* Strict Non-Editable Confirmation Notice */}
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-amber-900 text-[11px] leading-relaxed">
                  <strong>Notice on Confirmation:</strong> Once you confirm, this vendor details
                  will be <strong>permanently locked</strong> and <strong>not editable</strong> in
                  order to preserve strict audit trails and ensure allocation stock integrity.
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowChooseVendorModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Confirm Vendor & Lock</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. MODAL: ADD PRODUCT TYPE & CHOOSE COCONUT GRADE */}
      {showAddProductModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-scale-up">
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold">
                  <TreePine className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Add Product Type & Grade Column
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Choose coconut grade from dropdown to add a new column to the sales allocation matrix.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowAddProductModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddProductColumn} className="mt-4 space-y-4">
              {/* Product Grade Selection Dropdown */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Choose Coconut Product Grade *
                </label>
                <select
                  value={newProductGradeKey}
                  onChange={(e) => {
                    const k = e.target.value;
                    setNewProductGradeKey(k);
                    const found = MANDI_PRODUCT_GRADES.find((g) => g.key === k);
                    if (found) {
                      setNewProductDefaultRate(found.defaultRate);
                      setNewProductCustomSubtitle(found.name);
                    }
                  }}
                  className="w-full bg-slate-50 border border-slate-300 focus:border-blue-600 rounded-xl py-2 px-3 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500 shadow-2xs cursor-pointer"
                >
                  {MANDI_PRODUCT_GRADES.map((g) => (
                    <option key={g.key} value={g.key}>
                      {g.name} — {g.tamilName} (Std: ₹{g.defaultRate}/nut)
                    </option>
                  ))}
                  <option value="CUSTOM">+ Custom Grade / Variety...</option>
                </select>
              </div>

              {/* Grade details preview card */}
              {(() => {
                const currentGrade = MANDI_PRODUCT_GRADES.find((g) => g.key === newProductGradeKey);
                if (!currentGrade) return null;
                return (
                  <div
                    className={`p-3 rounded-xl border ${currentGrade.colorScheme.bg} ${currentGrade.colorScheme.border} text-xs space-y-1`}
                  >
                    <div className="flex items-center justify-between font-bold text-slate-900">
                      <span>{currentGrade.name}</span>
                      <span className="text-[10px] font-mono bg-white px-2 py-0.5 rounded border border-slate-200">
                        {currentGrade.badge}
                      </span>
                    </div>
                    <div className="text-emerald-800 font-medium">
                      {currentGrade.tamilName} · Category: {currentGrade.category}
                    </div>
                    <p className="text-[11px] text-slate-600">
                      {currentGrade.description}
                    </p>
                  </div>
                );
              })()}

              {newProductGradeKey === 'CUSTOM' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Custom Grade Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Pollachi Special Extra Sweet"
                    value={newProductCustomSubtitle}
                    onChange={(e) => setNewProductCustomSubtitle(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>
              )}

              {/* Column Display Title & Benchmark Rate */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Column Header Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={`Type Product ${products.length + 1}`}
                    value={newProductTitle}
                    onChange={(e) => setNewProductTitle(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-500 font-mono"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">
                    e.g. Type Prod {products.length + 1}
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Default Benchmark Rate (₹/nut) *
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="1"
                    required
                    value={newProductDefaultRate}
                    onChange={(e) => setNewProductDefaultRate(parseFloat(e.target.value) || 0)}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-500 font-mono"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">
                    Standard selling benchmark rate
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowAddProductModal(false)}
                  className="px-3.5 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Product Column</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Payment Modal in Matrix */}
      {selectedSaleForPayment && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-emerald-700" />
                <h3 className="text-base font-bold text-slate-900">
                  Record Customer Payment
                </h3>
              </div>
              <button
                onClick={() => setSelectedSaleForPayment(null)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmMatrixPayment} className="space-y-4 mt-4">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Invoice No:</span>
                  <span className="font-mono font-bold text-slate-900">{selectedSaleForPayment.invoiceNo}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Buyer Name:</span>
                  <span className="font-bold text-slate-900">{selectedSaleForPayment.buyerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Net Receivable:</span>
                  <span className="font-mono font-bold text-emerald-900">₹{selectedSaleForPayment.netReceivable.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Already Received:</span>
                  <span className="font-mono text-emerald-700">₹{selectedSaleForPayment.receivedAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-slate-200">
                  <span className="text-slate-500 font-semibold">Pending Balance Due:</span>
                  <span className="font-mono font-bold text-rose-600">₹{selectedSaleForPayment.pendingAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Payment Amount (₹) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  min="1"
                  max={selectedSaleForPayment.pendingAmount}
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
                <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1">
                  <span>Enter full or partial payment amount</span>
                  <button
                    type="button"
                    onClick={() => setPaymentAmount(selectedSaleForPayment.pendingAmount)}
                    className="text-emerald-700 font-bold hover:underline cursor-pointer"
                  >
                    Pay Full Due
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Payment Mode
                  </label>
                  <select
                    value={paymentMode}
                    onChange={(e: any) => setPaymentMode(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none cursor-pointer"
                  >
                    <option value="NEFT">NEFT / RTGS</option>
                    <option value="UPI">UPI / GPay / PhonePe</option>
                    <option value="CASH">Cash</option>
                    <option value="CHEQUE">Cheque</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Reference / UTR No.
                  </label>
                  <input
                    type="text"
                    value={paymentRef}
                    onChange={(e) => setPaymentRef(e.target.value)}
                    placeholder="UTR / Txn ID"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-800 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedSaleForPayment(null)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-semibold shadow-xs cursor-pointer"
                >
                  Confirm Payment & Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
