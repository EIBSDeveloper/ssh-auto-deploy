// src/modals/manage_staff/AddMonthlyKPI.tsx

import { useFormik } from "formik";
import * as Yup from "yup";
import Modal from "../../components/Modals";
import api from "../../api/axios";
import { toast } from "react-toastify";
import { useState, useEffect } from "react";
import MonthPicker from "../../components/MonthPicker";
import IconTarget from "../../components/Icon/IconTarget";
import IconBuilding from "../../components/Icon/IconBuilding";

interface Props {
    open: boolean;
    onClose: () => void;
    onSave: () => void;
    staffId?: number;
    staffName?: string;
}

interface BatchKPI {
    id: number;
    batch_name: string;
    batch_code: string;
    start_date: string;
    end_date: string;
    kpi_target_month: number;
    kpi_target_month_end: string;
    enrolled_count: number;
    capacity: number;
    target: number;
    achieved_value: number;
    is_achieved: boolean;
    remaining: number;
    kpi_id: number | null;
    has_kpi: boolean;
    weightage?: number;
    benchmark?: number;
}

interface KPIItem {
    id: number | null;
    metric_name: string;
    target: string | number;
    weightage: string | number;
    benchmark: string | number;
    achieved_value: string | number;
    achieved_notes: string;
    is_dynamic?: boolean;
    type?: string;
    batch_id?: number;
    is_achieved?: boolean;
    enrolled_count?: number;
    capacity?: number;
    kpi_target_month_end?: string;
    batch_code?: string;
}

const AddMonthlyKPI = ({ open, onClose, onSave, staffId, staffName }: Props) => {
    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(false);
    const [selectedMonth, setSelectedMonth] = useState<Date>(new Date());
    const [kpis, setKpis] = useState<KPIItem[]>([]);
    const [department, setDepartment] = useState('');
    const [kraTitle, setKraTitle] = useState('');
    const [kraWeightage, setKraWeightage] = useState(0);

    const fetchMonthlyKPIs = async (date: Date) => {
        if (!staffId) return;

        setFetching(true);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');

        try {
            const response = await api.get(`/staff/view/${staffId}?month=${year}-${month}`);

            if (response.data.status) {
                const staffData = response.data.data;
                setDepartment(staffData.department);

                // Get all KRAs
                const allKras = staffData.kras || [];

                // DEBUG: Log what we have
                console.log('All KRAs:', allKras);

                // Just use the first KRA that has KPIs
                const kraToUse = allKras.find((k: any) => k.kpis && k.kpis.length > 0);

                if (kraToUse) {
                    setKraTitle(kraToUse.kra_title);
                    setKraWeightage(kraToUse.weightage);

                    const kpiList: KPIItem[] = [];

                    // Process each KPI
                    kraToUse.kpis?.forEach((kpi: any) => {
                        console.log('Processing KPI:', kpi);

                        // Check if this is a dynamic batch list KPI
                        if (kpi.is_dynamic && kpi.type === 'batch_list' && kpi.batches && kpi.batches.length > 0) {
                            // Add each batch as a separate KPI row
                            kpi.batches.forEach((batch: BatchKPI) => {
                                kpiList.push({
                                    id: batch.kpi_id || null,
                                    metric_name: batch.batch_name,
                                    target: batch.target || 0,
                                    weightage: batch.weightage || 0,
                                    benchmark: batch.benchmark || 80,
                                    achieved_value: batch.achieved_value || 0,
                                    achieved_notes: batch.is_achieved ? 'Achieved' : 'In Progress',
                                    is_dynamic: true,
                                    type: 'batch_item',
                                    batch_id: batch.id,
                                    is_achieved: batch.is_achieved || false,
                                    enrolled_count: batch.enrolled_count || 0,
                                    capacity: batch.capacity || 0,
                                    kpi_target_month_end: batch.kpi_target_month_end || '',
                                    batch_code: batch.batch_code || '',
                                });
                            });
                        } else {
                            // Regular KPI (including the batch list header if it has no batches)
                            kpiList.push({
                                id: kpi.id || null,
                                metric_name: kpi.metric_name,
                                target: kpi.target || '',
                                weightage: kpi.weightage || '',
                                benchmark: kpi.benchmark || '',
                                achieved_value: kpi.achieved_value || '',
                                achieved_notes: kpi.achieved_notes || '',
                                is_dynamic: kpi.is_dynamic || false,
                                type: kpi.type || '',
                            });
                        }
                    });

                    console.log('Final KPI List:', kpiList);
                    setKpis(kpiList);
                } else {
                    console.log('No KRA found with KPIs');
                }
            }
        } catch (error) {
            console.error('Failed to fetch KPIs:', error);
            toast.error('Failed to load KPI data');
        } finally {
            setFetching(false);
        }
    };

    useEffect(() => {
        if (open && staffId) {
            fetchMonthlyKPIs(selectedMonth);
        }
    }, [open, staffId, selectedMonth]);

    const handleMonthChange = (date: Date | null) => {
        if (date) {
            setSelectedMonth(date);
        }
    };

    const handleSubmit = async () => {
        if (!staffId) {
            toast.error('Staff ID is missing');
            return;
        }

        // Validate that all required fields are filled
        const hasEmptyFields = kpis.some(kpi => {
            if (kpi.is_dynamic && kpi.type === 'batch_item' && kpi.is_achieved) {
                return false;
            }
            return kpi.target === '' || kpi.target === null ||
                   kpi.weightage === '' || kpi.weightage === null ||
                   kpi.benchmark === '' || kpi.benchmark === null;
        });

        if (hasEmptyFields) {
            toast.error('Please fill in Target, Weightage, and Benchmark for all KPIs');
            return;
        }

        // Validate weightage sum is 100
        const totalWeightage = kpis.reduce((sum, kpi) => {
            return sum + (parseFloat(kpi.weightage as string) || 0);
        }, 0);

        if (totalWeightage !== 100) {
            toast.error(`Total weightage should be 100%. Current total: ${totalWeightage}%`);
            return;
        }

        setLoading(true);
        try {
            const kpiData: any[] = [];

            kpis.forEach(kpi => {
                if (kpi.is_dynamic && kpi.type === 'batch_item') {
                    kpiData.push({
                        metric_name: 'Batch List',
                        batch_id: kpi.batch_id,
                        target: parseFloat(kpi.target as string) || 0,
                        weightage: parseFloat(kpi.weightage as string) || 0,
                        benchmark: parseInt(kpi.benchmark as string) || 80,
                        achieved_value: parseFloat(kpi.achieved_value as string) || 0,
                        achieved_notes: kpi.achieved_notes || (kpi.is_achieved ? 'Achieved' : 'In Progress')
                    });
                } else {
                    kpiData.push({
                        metric_name: kpi.metric_name,
                        target: parseFloat(kpi.target as string) || 0,
                        weightage: parseInt(kpi.weightage as string) || 0,
                        benchmark: parseInt(kpi.benchmark as string) || 80,
                        achieved_value: parseFloat(kpi.achieved_value as string) || 0,
                        achieved_notes: kpi.achieved_notes || ''
                    });
                }
            });

            const response = await api.post(`/staff/save-static-kpi-targets/${staffId}`, {
                month: selectedMonth.getMonth() + 1,
                year: selectedMonth.getFullYear(),
                kpis: kpiData
            });

            if (response.data.status) {
                toast.success('KPI targets saved successfully');
                onSave();
                onClose();
            }
        } catch (error: any) {
            console.error('Failed to save KPIs:', error);
            toast.error(error.response?.data?.message || 'Failed to save KPI targets');
        } finally {
            setLoading(false);
        }
    };

    const updateKpiValue = (index: number, field: string, value: any) => {
        const updatedKpis = [...kpis];
        updatedKpis[index] = { ...updatedKpis[index], [field]: value };
        setKpis(updatedKpis);
    };

    const totalWeightage = kpis.reduce((sum, kpi) => {
        return sum + (parseFloat(kpi.weightage as string) || 0);
    }, 0);

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={`Set Monthly KPI Targets - ${staffName || 'Staff'}`}
            maxWidth="max-w-3xl"
            footer={
                <>
                    <button
                        onClick={onClose}
                        className="btn btn-outline-danger"
                        type="button"
                        disabled={loading}
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleSubmit}
                        className="btn btn-primary"
                        type="button"
                        disabled={loading}
                    >
                        {loading ? 'Saving...' : 'Save KPI Targets'}
                    </button>
                </>
            }
        >
            <div className="space-y-4">
                {/* Month/Year Selection */}
                <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
                    <div className="flex items-center justify-between">
                        <label className="text-sm font-medium text-blue-700">
                            Select Month/Year <span className="text-red-500">*</span>
                        </label>
                        <MonthPicker
                            value={selectedMonth}
                            onChange={handleMonthChange}
                        />
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                        {kpis.some(k => k.target && k.target !== '0') ? 'Editing targets for' : 'Setting targets for'}: {selectedMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}
                    </p>
                </div>

                {/* KRA Header */}
                <div className="bg-gradient-to-r from-rose-50 to-pink-50 p-3 rounded-lg border border-rose-200">
                    <div className="flex items-center gap-2">
                        <div className="p-1.5 bg-rose-100 rounded-lg">
                            <IconTarget className="w-4 h-4 text-rose-600" />
                        </div>
                        <div>
                            <h3 className="font-semibold text-sm text-rose-700">{kraTitle || 'Sales Performance'}</h3>
                            <div className="flex items-center gap-3 text-xs text-gray-500">
                                <span className="flex items-center gap-1">
                                    <IconBuilding className="w-3 h-3" />
                                    {department}
                                </span>
                                <span>Weightage: {kraWeightage}%</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* KPIs Table */}
                {fetching ? (
                    <div className="text-center py-6">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto"></div>
                        <p className="mt-2 text-xs text-gray-500">Loading KPIs...</p>
                    </div>
                ) : (
                    <div className="max-h-[450px] overflow-y-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-gray-100 sticky top-0">
                                <tr>
                                    <th className="px-3 py-2 text-left text-xs font-semibold">KPI Metric</th>
                                    <th className="px-3 py-2 text-left text-xs font-semibold w-24">Target</th>
                                    <th className="px-3 py-2 text-left text-xs font-semibold w-24">Weight %</th>
                                    <th className="px-3 py-2 text-left text-xs font-semibold w-24">Benchmark %</th>
                                    <th className="px-3 py-2 text-left text-xs font-semibold w-28">Set Value</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {kpis.length > 0 ? (
                                    kpis.map((kpi, index) => {
                                        const isBatch = kpi.is_dynamic && kpi.type === 'batch_item';
                                        const isAchieved = isBatch && kpi.is_achieved;

                                        return (
                                            <tr
                                                key={kpi.metric_name + (kpi.batch_id || '')}
                                                className={`${isAchieved ? 'bg-green-50' : 'hover:bg-gray-50'}`}
                                            >
                                                <td className="px-3 py-2">
                                                    <div className={isAchieved ? 'text-gray-600' : 'text-gray-900'}>
                                                        <span className="text-md font-bold">
                                                            {kpi.metric_name}
                                                        </span>
                                                        {isBatch && kpi.batch_code && (
                                                            <span className="text-xs text-gray-400 ml-2">
                                                                ({kpi.batch_code})
                                                            </span>
                                                        )}
                                                        {/* {isBatch && kpi.is_achieved && (
                                                            <span className="ml-2 text-xs text-green-600">✓ Achieved</span>
                                                        )} */}
                                                        {isBatch && kpi.enrolled_count !== undefined && (
                                                            <div className="text-xs text-gray-500 font-normal mt-0.5">
                                                                Enrolled: {kpi.enrolled_count}/{kpi.capacity} |
                                                                KPI End: {kpi.kpi_target_month_end}
                                                            </div>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-3 py-2">
                                                    <input
                                                        type="number"
                                                        step="any"
                                                        min="0"
                                                        value={kpi.target}
                                                        onChange={(e) => updateKpiValue(index, 'target', e.target.value)}
                                                        className="form-input w-24 text-md py-1"
                                                        placeholder="0"
                                                        // disabled={isAchieved}
                                                    />
                                                </td>
                                                <td className="px-3 py-2">
                                                    <input
                                                        type="number"
                                                        step="1"
                                                        min="0"
                                                        max="100"
                                                        value={kpi.weightage}
                                                        onChange={(e) => updateKpiValue(index, 'weightage', e.target.value)}
                                                        className="form-input w-20 text-md py-1"
                                                        placeholder="%"
                                                        // disabled={isAchieved}
                                                    />
                                                </td>
                                                <td className="px-3 py-2">
                                                    <input
                                                        type="number"
                                                        step="1"
                                                        min="0"
                                                        max="100"
                                                        value={kpi.benchmark}
                                                        onChange={(e) => updateKpiValue(index, 'benchmark', e.target.value)}
                                                        className="form-input w-20 text-md py-1"
                                                        placeholder="%"
                                                        // disabled={isAchieved}
                                                    />
                                                </td>
                                                <td className="px-3 py-2">
                                                    <div className="flex items-center gap-1">
                                                        <input
                                                            type="number"
                                                            step="any"
                                                            min="0"
                                                            value={kpi.achieved_value}
                                                            onChange={(e) => updateKpiValue(index, 'achieved_value', e.target.value)}
                                                            className="form-input w-28 text-md py-1"
                                                            placeholder="Set value"
                                                            // disabled={isAchieved}
                                                        />
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan={5} className="text-center py-4 text-gray-500">
                                            No KPIs available for this department
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                            {kpis.length > 0 && (
                                <tfoot className="bg-gray-50 sticky bottom-0">
                                    <tr>
                                        <td className="px-3 py-2 text-xs font-semibold">Total</td>
                                        <td className="px-3 py-2"></td>
                                        <td className="px-3 py-2">
                                            <span className={`text-xs font-semibold ${totalWeightage === 100 ? 'text-green-600' : 'text-red-600'}`}>
                                                {totalWeightage}%
                                            </span>
                                        </td>
                                        <td className="px-3 py-2"></td>
                                        <td className="px-3 py-2"></td>
                                    </tr>
                                </tfoot>
                            )}
                        </table>
                    </div>
                )}

                {/* Warning Message */}
                {kpis.length > 0 && totalWeightage !== 100 && (
                    <div className="bg-red-50 p-2 rounded-lg border border-red-200">
                        <p className="text-xs text-red-600">
                            ⚠️ Total weightage must be 100%. Current: {totalWeightage}%
                        </p>
                    </div>
                )}
            </div>
        </Modal>
    );
};

export default AddMonthlyKPI;
