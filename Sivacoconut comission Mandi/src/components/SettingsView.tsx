import React, { useState } from 'react';
import { Settings, Save, CheckCircle2, Store, TreePine, Plus, Trash2, Tag } from 'lucide-react';
import { MandiSettings, ProductGradeSetting } from '../types';

interface SettingsViewProps {
  settings: MandiSettings;
  onSaveSettings: (settings: MandiSettings) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onSaveSettings,
}) => {
  const [formData, setFormData] = useState<MandiSettings>(settings);
  const [savedToast, setSavedToast] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(formData);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 3000);
  };

  const handleAddProductGrade = () => {
    const nextIdx = (formData.productGrades?.length || 0) + 1;
    const newGrade: ProductGradeSetting = {
      id: `p_${Date.now()}`,
      name: `Product ${nextIdx}`,
      tamilName: 'புதிய ரகம்',
      defaultRate: 35.0,
      badge: 'Standard',
    };
    setFormData({
      ...formData,
      productGrades: [...(formData.productGrades || []), newGrade],
    });
  };

  const handleUpdateProductGrade = (id: string, field: keyof ProductGradeSetting, value: any) => {
    setFormData({
      ...formData,
      productGrades: formData.productGrades.map((g) =>
        g.id === id ? { ...g, [field]: value } : g
      ),
    });
  };

  const handleDeleteProductGrade = (id: string) => {
    if (formData.productGrades.length <= 1) return;
    setFormData({
      ...formData,
      productGrades: formData.productGrades.filter((g) => g.id !== id),
    });
  };

  return (
    <div className="space-y-4 max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between pb-1">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-center shrink-0 shadow-xs mt-0.5">
            <Settings className="w-5 h-5 text-emerald-700" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              Settings & Coconut Grades / அமைப்புகள் & கிரேடுகள்
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              Configure Mandi commission rules, tree cutting deductions, product rates, and simple Tamil names.
            </p>
          </div>
        </div>

        {savedToast && (
          <div className="bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1.5 animate-fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
            <span>Settings Saved Successfully!</span>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Product Grades & Rates Settings Card */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Tag className="w-4 h-4 text-emerald-700" />
              <span>Coconut Product Grades & Rates (இளநீர் ரகங்கள் & விலைகள்)</span>
            </h3>
            <button
              type="button"
              onClick={handleAddProductGrade}
              className="px-3 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Add Product</span>
            </button>
          </div>

          <p className="text-xs text-slate-500">
            Manage the 6 primary product names, simple Tamil names, and default rates. Updating rates here will instantly update them across sales allocation and dropdowns.
          </p>

          <div className="space-y-2.5">
            {formData.productGrades?.map((grade) => (
              <div
                key={grade.id}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs"
              >
                <div className="sm:col-span-2">
                  <label className="block text-[10px] text-slate-400 font-bold uppercase">
                    Product Code
                  </label>
                  <input
                    type="text"
                    value={grade.name}
                    onChange={(e) => handleUpdateProductGrade(grade.id, 'name', e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded p-1.5 font-bold font-mono text-slate-900"
                  />
                </div>

                <div className="sm:col-span-5">
                  <label className="block text-[10px] text-emerald-800 font-bold uppercase font-['Noto_Sans_Tamil',sans-serif]">
                    Tamil Name (எளிய தமிழ் பெயர்)
                  </label>
                  <input
                    type="text"
                    value={grade.tamilName}
                    onChange={(e) => handleUpdateProductGrade(grade.id, 'tamilName', e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded p-1.5 font-semibold font-['Noto_Sans_Tamil',sans-serif] text-slate-900"
                    placeholder="எ.கா. முதல் தரம் - பெரிய காய்"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-[10px] text-slate-400 font-bold uppercase">
                    Default Rate (₹ / Nut)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={grade.defaultRate}
                    onChange={(e) => handleUpdateProductGrade(grade.id, 'defaultRate', Number(e.target.value))}
                    className="w-full bg-white border border-slate-200 rounded p-1.5 font-mono font-bold text-emerald-800 text-sm"
                  />
                </div>

                <div className="sm:col-span-2 flex items-end justify-end gap-1 pt-4 sm:pt-0">
                  {formData.productGrades.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleDeleteProductGrade(grade.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                      title="Remove product"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Mandi Profile */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-2">
            <Store className="w-4 h-4 text-emerald-700" />
            <span>Mandi Identity & Contact Details</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Mandi Name (English)
              </label>
              <input
                type="text"
                value={formData.mandiName}
                onChange={(e) => setFormData({ ...formData, mandiName: e.target.value })}
                className="w-full p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 font-medium"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                மண்டி பெயர் (தமிழ்) / Tamil Name
              </label>
              <input
                type="text"
                value={formData.tamilMandiName}
                onChange={(e) => setFormData({ ...formData, tamilMandiName: e.target.value })}
                className="w-full p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 font-['Noto_Sans_Tamil',sans-serif]"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Proprietor / Managing Partner
              </label>
              <input
                type="text"
                value={formData.proprietor}
                onChange={(e) => setFormData({ ...formData, proprietor: e.target.value })}
                className="w-full p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Primary Contact Phone
              </label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 font-mono"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">
                Mandi Address & Grove Yard
              </label>
              <input
                type="text"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="w-full p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500"
              />
            </div>
          </div>
        </div>

        {/* Mandi Standard Rates & Deduction Rules */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-2">
            <TreePine className="w-4 h-4 text-emerald-700" />
            <span>Standard Commission & Tree Cutting Deductions Rules</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="bg-purple-50/60 border border-purple-100 p-3 rounded-xl">
              <label className="block font-bold text-purple-900 mb-1">
                Default Mandi Commission (%)
              </label>
              <input
                type="number"
                step="0.1"
                value={formData.defaultCommissionPercent}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    defaultCommissionPercent: Number(e.target.value),
                  })
                }
                className="w-full p-2 bg-white border border-purple-200 rounded-lg font-mono font-bold text-purple-800"
              />
            </div>

            <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl">
              <label className="block font-bold text-slate-800 mb-1">
                Tree Cutting Coolie (₹ / Nut)
              </label>
              <input
                type="number"
                step="0.25"
                value={formData.standardCuttingPerNut}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    standardCuttingPerNut: Number(e.target.value),
                  })
                }
                className="w-full p-2 bg-white border border-slate-200 rounded-lg font-mono font-bold text-slate-800"
              />
            </div>

            <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl">
              <label className="block font-bold text-slate-800 mb-1">
                Loading & Yard Coolie (₹ / Nut)
              </label>
              <input
                type="number"
                step="0.25"
                value={formData.standardLoadingPerNut}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    standardLoadingPerNut: Number(e.target.value),
                  })
                }
                className="w-full p-2 bg-white border border-slate-200 rounded-lg font-mono font-bold text-slate-800"
              />
            </div>
          </div>
        </div>

        {/* Save button */}
        <div className="flex justify-end">
          <button
            type="submit"
            className="px-5 py-2.5 bg-[#009b63] hover:bg-[#008756] text-white rounded-lg text-xs font-semibold flex items-center gap-2 shadow-sm cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save Settings Changes</span>
          </button>
        </div>
      </form>
    </div>
  );
};
