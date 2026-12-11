// src/modals/manage_batch/KPITargetModal.tsx
import React, { useState, useEffect } from 'react';
import Modal from '../../components/Modals';
import IconCalendar from '../../components/Icon/IconCalendar';
import IconTarget from '../../components/Icon/IconTarget';

interface BatchData {
    id: number;
    batch_name: string;
    start_date: string;
    kpi_target_month?: number;
    kpi_target_month_end?: string;
}

interface Props {
    open: boolean;
    onClose: () => void;
    onSave: (batchId: number, kpiTargetMonth: number, kpiTargetMonthEnd: string) => void;
    data: BatchData | null;
}

const KPITargetModal = ({ open, onClose, onSave, data }: Props) => {
    const [kpiTargetMonth, setKpiTargetMonth] = useState<number>(1);
    const [kpiTargetMonthEnd, setKpiTargetMonthEnd] = useState<string>('');
    const [startDate, setStartDate] = useState<string>('');

    useEffect(() => {
        if (data) {
            setStartDate(data.start_date || '');
            setKpiTargetMonth(data.kpi_target_month || 1);

            // Calculate end date based on start date and KPI target month
            calculateEndDate(data.start_date, data.kpi_target_month || 1);
        }
    }, [data]);

    const calculateEndDate = (start: string, months: number) => {
        if (!start) return;

        const date = new Date(start);
        date.setMonth(date.getMonth() + months);

        // Format as DD-MM-YYYY
        const day = String(date.getDate()).padStart(2, '0');
        const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        const month = monthNames[date.getMonth()];
        const year = date.getFullYear();
        setKpiTargetMonthEnd(`${day}-${month}-${year}`);
    };

    const handleMonthChange = (value: number) => {
        setKpiTargetMonth(value);
        calculateEndDate(startDate, value);
    };

    const handleSubmit = () => {
        if (!data) return;

        // Convert end date back to YYYY-MM-DD format for backend
        const endDateParts = kpiTargetMonthEnd.split('-');
        const monthMap: Record<string, number> = {
            'Jan': 0, 'Feb': 1, 'Mar': 2, 'Apr': 3, 'May': 4, 'Jun': 5,
            'Jul': 6, 'Aug': 7, 'Sep': 8, 'Oct': 9, 'Nov': 10, 'Dec': 11
        };
        const endDate = new Date(
            parseInt(endDateParts[2]),
            monthMap[endDateParts[1]],
            parseInt(endDateParts[0])
        );
        const formattedEndDate = endDate.toISOString().split('T')[0];

        onSave(data.id, kpiTargetMonth, formattedEndDate);
    };

    const monthOptions = Array.from({ length: 12 }, (_, i) => i + 1);

    return (
        <Modal
            open={open}
            onClose={onClose}
            title="Set Month KPI Target"
            maxWidth="max-w-lg"
            footer={
                <>
                    <button
                        type="button"
                        className="btn btn-outline-danger"
                        onClick={onClose}
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={handleSubmit}
                    >
                        Save KPI Target
                    </button>
                </>
            }
        >
            <div className="space-y-6">
                {/* Batch Info */}
                <div className="p-4 bg-gray-50 rounded-lg">
                    <h4 className="font-semibold text-gray-700">Batch: {data?.batch_name}</h4>
                </div>

                {/* Start Date - Read Only */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                        Batch Started At
                    </label>
                    <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg border border-gray-200">
                        <IconCalendar className="w-5 h-5 text-gray-400" />
                        <span className="font-medium">
                            {startDate ? formatDate(startDate) : 'N/A'}
                        </span>
                    </div>
                </div>

                {/* KPI Target Month - Dropdown */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                        Batch KPI Target (Months) <span className="text-red-500">*</span>
                    </label>
                    <select
                        value={kpiTargetMonth}
                        onChange={(e) => handleMonthChange(parseInt(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                        {monthOptions.map((month) => (
                            <option key={month} value={month}>
                                {month} month{month > 1 ? 's' : ''}
                            </option>
                        ))}
                    </select>
                    <p className="text-xs text-gray-400 mt-1">
                        Select the number of months for KPI target
                    </p>
                </div>

                {/* End Date - Auto Calculated */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                        End of the Month (Auto Calculated)
                    </label>
                    <div className="flex items-center gap-2 p-3 bg-green-50 rounded-lg border border-green-200">
                        <IconTarget className="w-5 h-5 text-green-600" />
                        <span className="font-medium text-green-700">
                            {kpiTargetMonthEnd || 'N/A'}
                        </span>
                    </div>
                    <p className="text-xs text-gray-400 mt-1">
                        This is automatically calculated based on the start date and selected months
                    </p>
                </div>

                {/* Info Box */}
                <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <div className="flex items-start gap-3">
                        <div className="text-blue-600 text-lg">ℹ️</div>
                        <div className="text-sm text-blue-800">
                            <p className="font-medium">About KPI Target</p>
                            <p className="mt-1 text-blue-700">
                                The KPI target month determines the duration for performance tracking.
                                The end date is automatically calculated from the batch start date.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </Modal>
    );
};

// Helper function to format date
const formatDate = (dateStr: string) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const day = String(date.getDate()).padStart(2, '0');
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const month = monthNames[date.getMonth()];
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
};

export default KPITargetModal;
