import React, { useState } from 'react';
import {
  Users,
  Search,
  Plus,
  Phone,
  MapPin,
  Truck,
  BookOpen,
  ShieldCheck,
  Building,
  CreditCard,
  ArrowRight,
} from 'lucide-react';
import { Customer } from '../types';

interface CustomerListViewProps {
  customers: Customer[];
  onSelectCustomer: (id: string) => void;
  onAddCustomer: (customer: Omit<Customer, 'id'>) => void;
  onOpenNewSaleForCustomer: (customerId: string) => void;
}

export const CustomerListView: React.FC<CustomerListViewProps> = ({
  customers,
  onSelectCustomer,
  onAddCustomer,
  onOpenNewSaleForCustomer,
}) => {
  const [search, setSearch] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);

  // New Customer Form State
  const [name, setName] = useState('');
  const [tamilName, setTamilName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('+91 ');
  const [city, setCity] = useState('Bengaluru (K.R. Market)');
  const [marketLocation, setMarketLocation] = useState('');
  const [gstin, setGstin] = useState('');
  const [creditLimit, setCreditLimit] = useState(500000);

  const filteredCustomers = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.city.toLowerCase().includes(search.toLowerCase()) ||
      c.contactPerson.toLowerCase().includes(search.toLowerCase()) ||
      c.phone.includes(search)
  );

  const formatINR = (val: number): string => `₹${Math.round(val).toLocaleString('en-IN')}`;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !city) return;

    onAddCustomer({
      name: name.toUpperCase(),
      tamilName: tamilName || name,
      contactPerson,
      phone,
      city,
      marketLocation: marketLocation || `${city} Wholesale Yard`,
      gstin,
      creditLimit,
      totalNutsPurchased: 0,
      totalPurchasedValue: 0,
      totalPaid: 0,
      outstandingBalance: 0,
      totalOrdersCount: 0,
    });

    setName('');
    setTamilName('');
    setContactPerson('');
    setPhone('+91 ');
    setMarketLocation('');
    setGstin('');
    setShowAddModal(false);
  };

  const totalBilledAll = customers.reduce((sum, c) => sum + c.totalPurchasedValue, 0);
  const totalPaidAll = customers.reduce((sum, c) => sum + c.totalPaid, 0);
  const totalDueAll = customers.reduce((sum, c) => sum + c.outstandingBalance, 0);
  const totalNutsAll = customers.reduce((sum, c) => sum + c.totalNutsPurchased, 0);

  return (
    <div className="space-y-4">
      {/* Top Search & Add Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-center shrink-0">
            <Users className="w-4 h-4 text-emerald-700" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Registered Wholesale Buyers List ({customers.length} Merchants)
            </h3>
            <p className="text-[11px] text-slate-500 font-medium">
              Wholesale merchant directory, credit limits, and dispatch records.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search merchant name, city..."
              className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs w-60 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className="bg-[#009b63] hover:bg-[#008756] text-white px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer active:scale-95"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>+ Add New Customer</span>
          </button>
        </div>
      </div>

      {/* Customer List Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[920px]">
            <thead>
              <tr className="border-b border-slate-200 bg-[#f8fafc] text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3 px-4">Merchant Name & City</th>
                <th className="py-3 px-4">Contact & Phone</th>
                <th className="py-3 px-4 text-center">Shipments</th>
                <th className="py-3 px-4 text-right">Credit Limit</th>
                <th className="py-3 px-4 text-right">Total Purchased</th>
                <th className="py-3 px-4 text-right text-emerald-700">Total Paid</th>
                <th className="py-3 px-4 text-right text-amber-800 font-bold">Pending Due</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    No wholesale customers found matching search.
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((cust) => {
                  return (
                    <tr
                      key={cust.id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center text-xs shrink-0">
                            {cust.name.charAt(0)}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 flex items-center gap-1.5">
                              <span>{cust.name}</span>
                              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            </div>
                            <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                              <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                              <span>{cust.city}</span>
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-mono text-slate-800 font-medium">{cust.phone}</div>
                        {cust.contactPerson && (
                          <div className="text-[11px] text-slate-400">{cust.contactPerson}</div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-center font-mono font-bold text-slate-700">
                        <span className="bg-slate-100 px-2 py-0.5 rounded text-[11px]">
                          {cust.totalOrdersCount}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono text-slate-700">
                        {formatINR(cust.creditLimit)}
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900">
                        {cust.totalNutsPurchased.toLocaleString()} <span className="text-[10px] text-slate-400 font-normal">nuts</span>
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono font-semibold text-emerald-700">
                        {formatINR(cust.totalPaid)}
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono font-bold">
                        <span
                          className={`px-2 py-1 rounded-lg text-xs ${
                            cust.outstandingBalance > 0
                              ? 'bg-amber-100 text-amber-900 font-extrabold'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {cust.outstandingBalance > 0 ? formatINR(cust.outstandingBalance) : '₹0'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => onSelectCustomer(cust.id)}
                            className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                            title="View Customer Ledger"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                            <span>Ledger</span>
                          </button>
                          <button
                            onClick={() => onOpenNewSaleForCustomer(cust.id)}
                            className="px-2.5 py-1.5 bg-[#009b63] hover:bg-[#008756] text-white rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors shadow-xs"
                            title="Dispatch new lorry to this buyer"
                          >
                            <Truck className="w-3.5 h-3.5" />
                            <span>Dispatch</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            <tfoot>
              <tr className="bg-[#f8fafc] font-bold border-t-2 border-slate-200 text-slate-900 text-xs">
                <td colSpan={4} className="py-3.5 px-4 uppercase">Total All Merchants</td>
                <td className="py-3.5 px-4 text-right font-mono">{totalNutsAll.toLocaleString()} nuts</td>
                <td className="py-3.5 px-4 text-right font-mono text-emerald-700">{formatINR(totalPaidAll)}</td>
                <td className="py-3.5 px-4 text-right font-mono text-amber-800">{formatINR(totalDueAll)}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Add New Customer Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900 mb-1">
              Add Wholesale Coconut Customer
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Register a wholesale merchant or interstate mandi buyer.
            </p>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Business / Firm Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. SRI VINAYAKA COCONUTS"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full text-xs p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  வணிக பெயர் (தமிழ்) / Tamil Name
                </label>
                <input
                  type="text"
                  placeholder="எ.கா. ஸ்ரீ விநாயகர் இளநீர் வர்த்தகம்"
                  value={tamilName}
                  onChange={(e) => setTamilName(e.target.value)}
                  className="w-full text-xs p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 font-['Noto_Sans_Tamil',sans-serif]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Contact Person
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Ramesh"
                    value={contactPerson}
                    onChange={(e) => setContactPerson(e.target.value)}
                    className="w-full text-xs p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full text-xs p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Market Location / City *
                </label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full text-xs p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 font-medium"
                >
                  <option value="Bengaluru (K.R. Market)">Bengaluru (K.R. Market)</option>
                  <option value="Chennai (Koyambedu)">Chennai (Koyambedu)</option>
                  <option value="Kochi (Ernakulam)">Kochi (Ernakulam)</option>
                  <option value="Mumbai (Vashi)">Mumbai (Vashi)</option>
                  <option value="Coimbatore (Gandhipuram)">Coimbatore (Gandhipuram)</option>
                  <option value="Madurai (Mattuthavani)">Madurai (Mattuthavani)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  GSTIN (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. 29AAAAA0000A1Z5"
                  value={gstin}
                  onChange={(e) => setGstin(e.target.value)}
                  className="w-full text-xs p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 font-mono"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold cursor-pointer shadow-xs"
                >
                  Save Wholesale Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
