import React, { useState } from 'react';
import { X, Truck, Check } from 'lucide-react';
import { Customer, MandiSettings, SaleEntry } from '../types';

interface NewSaleModalProps {
  customers: Customer[];
  settings?: MandiSettings;
  defaultCustomerId?: string;
  onClose: () => void;
  onSave: (sale: SaleEntry) => void;
}

export const NewSaleModal: React.FC<NewSaleModalProps> = ({
  customers,
  settings,
  defaultCustomerId,
  onClose,
  onSave,
}) => {
  const initialCustomer = customers.find((c) => c.id === defaultCustomerId) || customers[0];

  const productGrades = settings?.productGrades && settings.productGrades.length > 0
    ? settings.productGrades
    : [
        { id: 'p1', name: 'Product 1', tamilName: 'முதல் தரம் - பெரிய காய்', defaultRate: 45.0 },
        { id: 'p2', name: 'Product 2', tamilName: 'நடுத்தர காய் - பாலி', defaultRate: 38.0 },
        { id: 'p3', name: 'Product 3', tamilName: 'செவ்விளநீர்', defaultRate: 55.0 },
        { id: 'p4', name: 'Product 4', tamilName: 'மொத்த ஏற்றுமதி தரம்', defaultRate: 40.0 },
        { id: 'p5', name: 'Product 5', tamilName: 'சிப்பி காய்', defaultRate: 28.0 },
        { id: 'p6', name: 'Product 6', tamilName: 'வழுக்கை காய்', defaultRate: 35.0 },
      ];

  const defaultGrade = productGrades[0];

  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(
    initialCustomer ? initialCustomer.id : 'CUSTOM'
  );
  const [buyerName, setBuyerName] = useState(initialCustomer ? initialCustomer.name : '');
  const [buyerCity, setBuyerCity] = useState(
    initialCustomer ? initialCustomer.city : 'Bengaluru (K.R. Market)'
  );
  const [vehicleNo, setVehicleNo] = useState('TN 38 BH ');
  const [driverName, setDriverName] = useState('');
  const [productGrade, setProductGrade] = useState(`${defaultGrade.name} (${defaultGrade.tamilName})`);
  const [totalNuts, setTotalNuts] = useState(8000);
  const [ratePerNut, setRatePerNut] = useState(defaultGrade.defaultRate);
  const [mandiCommission, setMandiCommission] = useState(16000);
  const [loadingCoolie, setLoadingCoolie] = useState(8000);

  const grossAmount = Math.round(totalNuts * ratePerNut);
  const netReceivable = grossAmount + loadingCoolie;
  const [receivedAmount, setReceivedAmount] = useState(netReceivable);

  const pendingAmount = Math.max(0, netReceivable - receivedAmount);

  const handleCustomerSelectChange = (id: string) => {
    setSelectedCustomerId(id);
    if (id !== 'CUSTOM') {
      const found = customers.find((c) => c.id === id);
      if (found) {
        setBuyerName(found.name);
        setBuyerCity(found.city);
      }
    }
  };

  const handleProductGradeChange = (gradeName: string) => {
    const found = productGrades.find((g) => `${g.name} (${g.tamilName})` === gradeName);
    if (found) {
      setProductGrade(`${found.name} (${found.tamilName})`);
      setRatePerNut(found.defaultRate);
    } else {
      setProductGrade(gradeName);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!buyerName || totalNuts <= 0) return;

    const newSale: SaleEntry = {
      id: `sale-${Date.now()}`,
      invoiceNo: `SAL-2026-${Math.floor(100 + Math.random() * 900)}`,
      date: new Date().toISOString().slice(0, 10),
      customerId: selectedCustomerId !== 'CUSTOM' ? selectedCustomerId : undefined,
      buyerName: buyerName.toUpperCase(),
      buyerCity,
      vehicleNo: vehicleNo.toUpperCase(),
      driverName,
      productGrade,
      totalNuts,
      ratePerNut,
      grossAmount,
      mandiCommission,
      loadingCoolie,
      netReceivable,
      receivedAmount,
      pendingAmount,
      status: pendingAmount === 0 ? 'PAID' : receivedAmount > 0 ? 'PARTIAL' : 'UNPAID',
      paymentMode: 'NEFT',
      paymentRef: `NEFT-${Math.floor(100000 + Math.random() * 900000)}`,
    };

    onSave(newSale);
  };

  const formatINR = (val: number): string => `₹${Math.round(val).toLocaleString('en-IN')}`;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-800 flex items-center justify-center">
              <Truck className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                New Lorry Dispatch & Sale / லாரி ஏற்றுமதி
              </h2>
              <p className="text-xs text-slate-500">
                Record wholesale buyer dispatch, lorry vehicle details, and selling rate.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          {/* Customer selection dropdown */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Select Wholesale Customer / Merchant *
            </label>
            <select
              value={selectedCustomerId}
              onChange={(e) => handleCustomerSelectChange(e.target.value)}
              className="w-full text-xs p-2 bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-900 focus:ring-1 focus:ring-emerald-500"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} — {c.city}
                </option>
              ))}
              <option value="CUSTOM">+ Other / New Wholesale Buyer</option>
            </select>
          </div>

          {/* Product Type / Grade Dropdown from Settings */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Product Type & Coconut Grade (From Settings) / இளநீர் ரகம் *
            </label>
            <select
              value={productGrade}
              onChange={(e) => handleProductGradeChange(e.target.value)}
              className="w-full text-xs p-2 bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-900 focus:ring-1 focus:ring-emerald-500 cursor-pointer"
            >
              {productGrades.map((g) => {
                const label = `${g.name} (${g.tamilName}) · ₹${g.defaultRate}`;
                return (
                  <option key={g.id} value={`${g.name} (${g.tamilName})`}>
                    {label}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Wholesale Buyer Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. BALAJI TRADERS"
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                className="w-full text-xs p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Destination Market / City *
              </label>
              <input
                type="text"
                required
                value={buyerCity}
                onChange={(e) => setBuyerCity(e.target.value)}
                className="w-full text-xs p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Lorry Vehicle Number *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. TN 38 BH 4452"
                value={vehicleNo}
                onChange={(e) => setVehicleNo(e.target.value)}
                className="w-full text-xs p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Driver Name & Contact
              </label>
              <input
                type="text"
                placeholder="e.g. Selvam (+91 98421...)"
                value={driverName}
                onChange={(e) => setDriverName(e.target.value)}
                className="w-full text-xs p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                Total Nuts Count *
              </label>
              <input
                type="number"
                min="100"
                value={totalNuts}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setTotalNuts(val);
                  setLoadingCoolie(val * 1.0);
                  setMandiCommission(Math.round(val * 2.0));
                }}
                className="w-full bg-white border border-slate-200 rounded p-1.5 font-mono font-bold"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                Selling Rate / Nut (₹) *
              </label>
              <input
                type="number"
                step="0.5"
                value={ratePerNut}
                onChange={(e) => setRatePerNut(Number(e.target.value))}
                className="w-full bg-white border border-slate-200 rounded p-1.5 font-mono font-bold text-emerald-800"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                Gross Value
              </label>
              <div className="font-mono font-bold text-slate-900 text-sm mt-1">
                {formatINR(grossAmount)}
              </div>
            </div>
          </div>

          <div className="bg-emerald-900 text-white p-3.5 rounded-xl flex items-center justify-between">
            <div>
              <span className="text-[11px] text-emerald-200">TOTAL RECEIVABLE</span>
              <div className="text-xl font-bold font-mono">{formatINR(netReceivable)}</div>
            </div>
            <div className="text-right">
              <label className="text-[11px] text-emerald-200 block">Received Now (₹)</label>
              <input
                type="number"
                value={receivedAmount}
                onChange={(e) => setReceivedAmount(Number(e.target.value))}
                className="bg-white text-slate-900 font-mono font-bold text-xs p-1 rounded w-28 text-right"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 bg-[#047857] hover:bg-[#065f46] text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Check className="w-4 h-4" />
              <span>Record Sale Dispatch</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
