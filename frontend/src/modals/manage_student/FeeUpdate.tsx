// FeeUpdate.tsx
import { useFormik } from "formik";
import * as Yup from "yup";
import Modal from "../../components/Modals";
import Datepicker from "../../components/Datepicker";
import IconMail from "../../components/Icon/IconMail";
import IconPhone from "../../components/Icon/IconPhone";
import IconPlus from "../../components/Icon/IconPlus";
import IconX from "../../components/Icon/IconX";
import IconEdit from "../../components/Icon/IconEdit";
import IconEye from "../../components/Icon/IconEye";
import React, { useState, useMemo, useEffect } from "react";
import IconCashBanknotes from "../../components/Icon/IconCashBanknotes";
import api from '../../api/axios';
import { toast } from 'react-toastify';

interface Props {
    open: boolean;
    onClose: () => void;
    onSave: (data: any) => void;
    data: any;
    editMode?: boolean;  // Add this
    scheduleId?: number | null;  // Add this
}

interface Installment {
    id?: number;
    date?: Date;
    due_date?: string;
    amount: number;
    paid_amount?: number;
    installment_status?: string;
    is_paid?: boolean;
}

interface FeeSchedule {
    id: number;
    total_amount: number;
    total_payable: number;
    schedule_status: string;
    created_at: string;
    installments: Installment[];
}

const FeeUpdate = ({ open, onClose, onSave, data }: Props) => {
    const student = data;
    const [loading, setLoading] = useState(false);
    const [schedules, setSchedules] = useState<FeeSchedule[]>([]);
    const [selectedSchedule, setSelectedSchedule] = useState<FeeSchedule | null>(null);
    const [viewMode, setViewMode] = useState<'list' | 'edit'>('list');
    const [isFetching, setIsFetching] = useState(false);

    // Convert to number safely
    const balanceAmount = Number(student?.balance_amount || student?.balanceAmount || 0);
    const totalFees = Number(student?.total_fees || student?.totalFee || 0);
    const paidAmount = totalFees - balanceAmount;

    // Fetch schedules when modal opens
    useEffect(() => {
        if (open && student?.id) {
            fetchSchedules();
        }
    }, [open, student?.id]);

    const fetchSchedules = async () => {
        setIsFetching(true);
        try {
            const response = await api.get(`/fee-management/student/${student.id}`);
            if (response.data.status) {
                setSchedules(response.data.data);
                setViewMode('list');
                setSelectedSchedule(null);
            }
        } catch (error) {
            console.error('Error fetching schedules:', error);
            toast.error('Failed to fetch fee schedules');
        } finally {
            setIsFetching(false);
        }
    };

    const handleEditSchedule = (schedule: FeeSchedule) => {
        setSelectedSchedule(schedule);
        setViewMode('edit');
        // Populate form with schedule data
        const installments = schedule.installments.map((inst: any) => ({
            id: inst.id,
            date: inst.due_date ? new Date(inst.due_date) : undefined,
            due_date: inst.due_date,
            amount: Number(inst.amount),
            paid_amount: Number(inst.paid_amount || 0),
            installment_status: inst.installment_status,
            is_paid: inst.installment_status === 'paid' || inst.paid_amount >= inst.amount
        }));
        formik.setFieldValue("installments", installments);
    };

    // ==========================================
    // FORMIK
    // ==========================================
    const formik = useFormik<any>({
        enableReinitialize: true,
        initialValues: {
            installments: [] as Installment[],
        },
        validationSchema: Yup.object({
            installments: Yup.array()
                .of(
                    Yup.object({
                        date: Yup.date()
                            .required("Date is required")
                            .typeError("Invalid date"),
                        amount: Yup.number()
                            .required("Amount is required")
                            .min(1, "Amount must be at least ₹1")
                            .typeError("Invalid amount"),
                    })
                )
                .min(1, "At least one installment is required"),
        }),
        onSubmit: async (values) => {
            const validInstallments = values.installments.filter(
                (inst: Installment) => inst.amount > 0 && inst.date
            );

            if (validInstallments.length === 0) {
                toast.warning('Please add at least one installment with date and amount');
                return;
            }

            // Check if any paid installments are being modified
            const paidInstallments = values.installments.filter(
                (inst: Installment) => inst.is_paid || inst.installment_status === 'paid'
            );
            if (paidInstallments.length > 0) {
                toast.error('Cannot modify paid installments');
                return;
            }

            const missingDates = values.installments.some((inst: Installment) => inst.amount > 0 && !inst.date);
            if (missingDates) {
                toast.warning('All installments with amount must have a date');
                return;
            }

            const missingAmounts = values.installments.some((inst: Installment) => inst.date && (!inst.amount || inst.amount <= 0));
            if (missingAmounts) {
                toast.warning('All installments with date must have an amount');
                return;
            }

            const totalAmount = validInstallments.reduce((sum: number, inst: Installment) => sum + inst.amount, 0);

            if (totalAmount > balanceAmount) {
                toast.error(`Total (₹${totalAmount.toLocaleString()}) cannot exceed balance (₹${balanceAmount.toLocaleString()})`);
                return;
            }

            if (totalAmount <= 0) {
                toast.warning('Total installment amount must be greater than ₹0');
                return;
            }

            setLoading(true);

            try {
                let response;

                if (selectedSchedule) {
                    // UPDATE existing schedule
                    const updatePayload = {
                        schedule_id: selectedSchedule.id,
                        student_id: student?.id,
                        training_id: student?.training_id,
                        batch_id: student?.batch_id,
                        total_amount: totalFees,
                        installments: validInstallments.map((inst: Installment) => ({
                            id: inst.id || null,
                            due_date: inst.date instanceof Date
                                ? inst.date.toISOString().split('T')[0]
                                : inst.date,
                            amount: inst.amount,
                        })),
                    };

                    response = await api.put('/fee-management/schedule', updatePayload);
                } else {
                    // CREATE new schedule
                    const payload = {
                        student_id: student?.id,
                        training_id: student?.training_id,
                        batch_id: student?.batch_id,
                        total_amount: totalFees,
                        installments: validInstallments.map((inst: Installment) => ({
                            due_date: inst.date instanceof Date
                                ? inst.date.toISOString().split('T')[0]
                                : inst.date,
                            amount: inst.amount,
                        })),
                    };

                    response = await api.post('/fee-management/create', payload);
                }

                if (response.data.status) {
                    toast.success(selectedSchedule ? 'Fee schedule updated successfully' : 'Fee schedule created successfully');
                    // Refresh the list
                    await fetchSchedules();
                    // Reset edit mode
                    setViewMode('list');
                    setSelectedSchedule(null);
                    formik.resetForm();
                    onSave(response.data.data);
                } else {
                    toast.error(response.data.message || 'Failed to process fee schedule');
                }
            } catch (error: any) {
                console.error('Error processing fee schedule:', error);
                toast.error(error.response?.data?.message || 'Failed to process fee schedule');
            } finally {
                setLoading(false);
            }
        },
    });

    // ==========================================
    // FUNCTIONS
    // ==========================================

    const addInstallment = () => {
        // Check if there are any paid installments
        const hasPaid = formik.values.installments.some(
            (inst: Installment) => inst.is_paid || inst.installment_status === 'paid'
        );
        if (hasPaid) {
            toast.warning('Cannot add new installments when there are paid installments');
            return;
        }
        const updated = [...formik.values.installments, { date: undefined, amount: 0 }];
        formik.setFieldValue("installments", updated);
    };

    const totalCustom = useMemo(() => {
        return (formik.values.installments || []).reduce(
            (sum: number, i: Installment) => sum + Number(i.amount || 0),
            0
        );
    }, [formik.values.installments]);

    const allInstallmentsValid = useMemo(() => {
        const installments = formik.values.installments || [];
        if (installments.length === 0) return false;
        return installments.every((inst: Installment) => {
            if (inst.is_paid || inst.installment_status === 'paid') {
                return true;
            }
            return inst.date && inst.amount > 0;
        });
    }, [formik.values.installments]);

    const isTotalExact = totalCustom === balanceAmount;
    const isTotalOver = totalCustom > balanceAmount;

    const canSave = useMemo(() => {
        const installments = formik.values.installments || [];
        if (installments.length === 0) return false;
        if (loading) return false;
        if (totalCustom <= 0) return false;
        if (totalCustom > balanceAmount) return false;
        if (!allInstallmentsValid) return false;
        return true;
    }, [formik.values.installments, totalCustom, balanceAmount, allInstallmentsValid, loading]);

    const handleSave = () => {
        const installments = formik.values.installments || [];

        if (installments.length === 0) {
            toast.warning('Please add at least one installment');
            return;
        }

        if (totalCustom <= 0) {
            toast.warning('Please enter installment amounts');
            return;
        }

        if (totalCustom > balanceAmount) {
            toast.error(`Total (₹${totalCustom.toLocaleString()}) exceeds balance (₹${balanceAmount.toLocaleString()})`);
            return;
        }

        if (!allInstallmentsValid) {
            toast.warning('Please fill in all dates and amounts for each installment');
            return;
        }

        formik.submitForm();
    };

    const handleBackToList = () => {
        setViewMode('list');
        setSelectedSchedule(null);
        formik.resetForm();
    };

    // ==========================================
    // RENDER - Schedule List View
    // ==========================================
    const renderScheduleList = () => (
        <div className="space-y-4">
            {/* Student Info Card */}
            <div className="bg-gray-50 rounded-lg p-4 border">
                <h3 className="text-black font-semibold text-base mb-2">
                    {student?.student_name || student?.name || "Student"}
                </h3>
                <div className="flex justify-between text-sm text-gray-600 mb-3">
                    <span className="flex items-center gap-2">
                        <IconMail className="w-4 h-4" />
                        {student?.student_email || student?.email || "-"}
                    </span>
                    <span className="flex items-center gap-2">
                        <IconPhone className="w-4 h-4" />
                        {student?.student_mobile || student?.phone || "-"}
                    </span>
                </div>

                <div className="grid grid-cols-3 gap-3 bg-white rounded-lg p-3">
                    <div className="text-center">
                        <div className="text-xs text-gray-500 mb-1">Total Fees</div>
                        <div className="text-blue-600 font-bold text-lg">
                            ₹{totalFees.toLocaleString()}
                        </div>
                    </div>
                    <div className="text-center">
                        <div className="text-xs text-gray-500 mb-1">Paid</div>
                        <div className="text-green-600 font-bold text-lg">
                            ₹{paidAmount.toLocaleString()}
                        </div>
                    </div>
                    <div className="text-center">
                        <div className="text-xs text-gray-500 mb-1">Balance</div>
                        <div className="text-red-600 font-bold text-lg">
                            ₹{balanceAmount.toLocaleString()}
                        </div>
                    </div>
                </div>
            </div>

            {/* Create New Schedule Button */}
            {schedules.length === 0 && (
                <button
                    onClick={() => {
                        setSelectedSchedule(null);
                        setViewMode('edit');
                        formik.resetForm();
                    }}
                    className="w-full py-4 border-2 border-dashed border-primary rounded-lg text-primary hover:bg-primary/5 transition-colors"
                >
                    <IconPlus className="w-5 h-5 inline mr-2" />
                    Create New Fee Schedule
                </button>
            )}

            {/* Schedules List */}
            {isFetching ? (
                <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
                    <p className="mt-4 text-gray-500">Loading schedules...</p>
                </div>
            ) : schedules.length === 0 ? (
                <div className="text-center py-12 text-gray-400 border-2 border-dashed rounded-lg">
                    <IconCashBanknotes className="w-16 h-16 mx-auto mb-3 opacity-50" />
                    <p className="text-lg font-medium">No Fee Schedules Found</p>
                    <p className="text-sm mt-1">Click the button above to create a new schedule</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {schedules.map((schedule) => {
                        const totalInstallments = schedule.installments?.length || 0;
                        const paidInstallments = schedule.installments?.filter(
                            (inst: Installment) => inst.installment_status === 'paid'
                        ).length || 0;
                        const isCompleted = schedule.schedule_status === 'completed';
                        const isPending = schedule.schedule_status === 'pending';

                        return (
                            <div key={schedule.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                                <div className="flex justify-between items-start">
                                    <div>
                                        <div className="flex items-center gap-3">
                                            <h4 className="font-semibold text-gray-800">
                                                Schedule #{schedule.id}
                                            </h4>
                                            <span className={`text-xs px-2 py-1 rounded-full ${
                                                isCompleted ? 'bg-green-100 text-green-700' :
                                                isPending ? 'bg-yellow-100 text-yellow-700' :
                                                'bg-blue-100 text-blue-700'
                                            }`}>
                                                {schedule.schedule_status || 'pending'}
                                            </span>
                                        </div>
                                        <div className="text-sm text-gray-500 mt-1">
                                            Created: {new Date(schedule.created_at).toLocaleDateString()}
                                        </div>
                                        <div className="flex gap-4 mt-2 text-sm">
                                            <span>
                                                Total: <strong>₹{Number(schedule.total_amount).toLocaleString()}</strong>
                                            </span>
                                            <span>
                                                Installments: <strong>{totalInstallments}</strong>
                                            </span>
                                            <span>
                                                Paid: <strong>{paidInstallments}/{totalInstallments}</strong>
                                            </span>
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => handleEditSchedule(schedule)}
                                            className="p-2 hover:bg-primary/10 rounded-lg transition-colors"
                                            title="Edit Schedule"
                                            disabled={isCompleted}
                                        >
                                            <IconEdit className={`w-5 h-5 ${isCompleted ? 'text-gray-400' : 'text-primary'}`} />
                                        </button>
                                    </div>
                                </div>

                                {/* Installment preview */}
                                {schedule.installments && schedule.installments.length > 0 && (
                                    <div className="mt-3 border-t pt-3">
                                        <div className="grid grid-cols-3 gap-2 text-xs">
                                            {schedule.installments.slice(0, 3).map((inst: Installment, idx: number) => (
                                                <div key={idx} className="bg-gray-50 p-2 rounded">
                                                    <div className="text-gray-500">
                                                        {inst.due_date ? new Date(inst.due_date).toLocaleDateString() : 'N/A'}
                                                    </div>
                                                    <div className="font-semibold">
                                                        ₹{Number(inst.amount).toLocaleString()}
                                                    </div>
                                                    <div className={`text-xs ${
                                                        inst.installment_status === 'paid' ? 'text-green-600' :
                                                        inst.installment_status === 'partial' ? 'text-yellow-600' :
                                                        'text-gray-400'
                                                    }`}>
                                                        {inst.installment_status || 'pending'}
                                                    </div>
                                                </div>
                                            ))}
                                            {schedule.installments.length > 3 && (
                                                <div className="bg-gray-50 p-2 rounded flex items-center justify-center text-gray-500">
                                                    +{schedule.installments.length - 3} more
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );

    // ==========================================
    // RENDER - Edit View
    // ==========================================
    const renderEditView = () => (
        <div className="space-y-4">
            {/* Back Button */}
            <button
                onClick={handleBackToList}
                className="text-primary hover:text-primary-dark flex items-center gap-2 text-sm"
            >
                ← Back to Schedules
            </button>

            {/* Student Info Card */}
            <div className="bg-gray-50 rounded-lg p-4 border">
                <h3 className="text-black font-semibold text-base mb-2">
                    {student?.student_name || student?.name || "Student"}
                </h3>
                <div className="flex justify-between text-sm text-gray-600 mb-3">
                    <span className="flex items-center gap-2">
                        <IconMail className="w-4 h-4" />
                        {student?.student_email || student?.email || "-"}
                    </span>
                    <span className="flex items-center gap-2">
                        <IconPhone className="w-4 h-4" />
                        {student?.student_mobile || student?.phone || "-"}
                    </span>
                </div>

                <div className="grid grid-cols-3 gap-3 bg-white rounded-lg p-3">
                    <div className="text-center">
                        <div className="text-xs text-gray-500 mb-1">Total Fees</div>
                        <div className="text-blue-600 font-bold text-lg">
                            ₹{totalFees.toLocaleString()}
                        </div>
                    </div>
                    <div className="text-center">
                        <div className="text-xs text-gray-500 mb-1">Paid</div>
                        <div className="text-green-600 font-bold text-lg">
                            ₹{paidAmount.toLocaleString()}
                        </div>
                    </div>
                    <div className="text-center">
                        <div className="text-xs text-gray-500 mb-1">Balance</div>
                        <div className="text-red-600 font-bold text-lg">
                            ₹{balanceAmount.toLocaleString()}
                        </div>
                    </div>
                </div>
            </div>

            {/* Installments Section */}
            <div className="border rounded-lg p-4">
                <div className="flex justify-between items-center mb-3">
                    <h4 className="font-medium text-gray-700">
                        {selectedSchedule ? 'Edit Installments' : 'New Installments'}
                        {totalCustom > 0 && (
                            <span className="text-xs text-gray-400 ml-2">
                                ({formik.values.installments.length} added)
                            </span>
                        )}
                    </h4>
                    <button
                        type="button"
                        className="btn btn-sm btn-primary flex items-center gap-1"
                        onClick={addInstallment}
                        disabled={formik.values.installments.some((inst: Installment) => inst.is_paid)}
                    >
                        <IconPlus className="w-4 h-4" />
                        Add Installment
                    </button>
                </div>

                {(formik.values.installments || []).length === 0 ? (
                    <div className="text-center py-8 text-gray-400 border-2 border-dashed rounded-lg">
                        <IconCashBanknotes className="w-12 h-12 mx-auto mb-2 opacity-50" />
                        <p>No installments added yet</p>
                        <p className="text-xs">Click "Add Installment" to start</p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        <div className="grid grid-cols-12 gap-3 text-xs text-gray-500 font-medium px-2 pb-2 border-b">
                            <div className="col-span-1">#</div>
                            <div className="col-span-4">Due Date *</div>
                            <div className="col-span-4">Amount *</div>
                            <div className="col-span-3 text-right">Action</div>
                        </div>

                        {(formik.values.installments || []).map(
                            (item: Installment, index: number) => {
                                const isPaid = item.is_paid || item.installment_status === 'paid';
                                return (
                                    <div
                                        key={index}
                                        className={`grid grid-cols-12 gap-3 items-center rounded-lg p-3 transition-colors ${
                                            isPaid
                                                ? 'bg-green-50 border border-green-200'
                                                : item.amount > balanceAmount
                                                    ? 'bg-red-50 border border-red-200'
                                                    : 'bg-gray-50 hover:bg-gray-100'
                                        }`}
                                    >
                                        <div className="col-span-1 text-sm text-gray-500">{index + 1}</div>
                                        <div className="col-span-4">
                                            <Datepicker
                                                value={item.date ?? undefined}
                                                onChange={(date) => {
                                                    const updated = [...formik.values.installments];
                                                    let normalizedDate: Date | undefined;
                                                    if (date instanceof Date) {
                                                        normalizedDate = date;
                                                    } else if (Array.isArray(date) && date[0] instanceof Date) {
                                                        normalizedDate = date[0];
                                                    }
                                                    updated[index].date = normalizedDate;
                                                    formik.setFieldValue("installments", updated);
                                                }}
                                                placeholder="Select date"
                                                disabled={isPaid}
                                            />
                                            {item.amount > 0 && !item.date && !isPaid && (
                                                <p className="text-red-500 text-xs mt-1">Date required</p>
                                            )}
                                            {isPaid && (
                                                <p className="text-green-600 text-xs mt-1">✓ Paid</p>
                                            )}
                                        </div>
                                        <div className="col-span-4">
                                            <div className="relative">
                                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">₹</span>
                                                <input
                                                    type="number"
                                                    placeholder="0.00"
                                                    value={item.amount || ''}
                                                    onChange={(e) => {
                                                        if (isPaid) return;
                                                        const updated = [...formik.values.installments];
                                                        updated[index].amount = Number(e.target.value);
                                                        formik.setFieldValue("installments", updated);
                                                    }}
                                                    className={`form-input w-full pl-7 text-right ${
                                                        isPaid ? 'bg-gray-100 cursor-not-allowed' :
                                                        item.amount > balanceAmount ? 'border-red-300' : ''
                                                    }`}
                                                    disabled={isPaid}
                                                />
                                            </div>
                                            {!isPaid && item.amount > balanceAmount && (
                                                <p className="text-red-500 text-xs mt-1">Exceeds balance!</p>
                                            )}
                                            {isPaid && (
                                                <p className="text-xs text-green-600 mt-1">
                                                    Paid: ₹{Number(item.paid_amount || 0).toLocaleString()}
                                                </p>
                                            )}
                                        </div>
                                        <div className="col-span-3 flex justify-end">
                                            {!isPaid && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        const updated = formik.values.installments.filter((_: any, i: number) => i !== index);
                                                        formik.setFieldValue("installments", updated);
                                                    }}
                                                    className="text-red-500 hover:text-red-700 hover:bg-red-50 p-2 rounded-full"
                                                >
                                                    <IconX className="w-4 h-4" />
                                                </button>
                                            )}
                                            {isPaid && (
                                                <span className="text-xs text-green-600 px-2 py-1 bg-green-100 rounded-full">
                                                    Locked
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                );
                            }
                        )}

                        {/* Total Summary */}
                        <div className="flex justify-between items-center pt-3 border-t mt-3">
                            <div className="text-sm text-gray-600">
                                {formik.values.installments.length} installment(s)
                                {selectedSchedule && (
                                    <span className="text-xs text-gray-400 ml-2">
                                        (Paid installments cannot be modified)
                                    </span>
                                )}
                            </div>
                            <div className="flex items-center gap-3">
                                <span className="text-sm text-gray-500">Total:</span>
                                <span className={`text-lg font-bold ${
                                    isTotalOver ? 'text-red-600' : isTotalExact ? 'text-green-600' : 'text-orange-600'
                                }`}>
                                    ₹{totalCustom.toLocaleString()}
                                </span>
                                <span className="text-sm text-gray-400">/ ₹{balanceAmount.toLocaleString()}</span>
                            </div>
                        </div>

                        {/* Progress Bar */}
                        <div className="w-full bg-gray-200 rounded-full h-2.5">
                            <div
                                className={`h-2.5 rounded-full transition-all ${
                                    isTotalOver ? 'bg-red-500' : isTotalExact ? 'bg-green-500' : 'bg-orange-500'
                                }`}
                                style={{ width: `${Math.min((totalCustom / balanceAmount) * 100, 100)}%` }}
                            />
                        </div>

                        {/* Messages */}
                        {isTotalOver && (
                            <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 p-3 rounded border border-red-200">
                                <span>⚠️</span>
                                <div>
                                    <strong>Cannot save:</strong> Exceeds by ₹{(totalCustom - balanceAmount).toLocaleString()}
                                </div>
                            </div>
                        )}
                        {!isTotalOver && totalCustom < balanceAmount && totalCustom > 0 && (
                            <div className="flex items-center gap-2 text-orange-600 text-sm bg-orange-50 p-3 rounded border border-orange-200">
                                <span>⚠️</span>
                                <div>Remaining: ₹{(balanceAmount - totalCustom).toLocaleString()}</div>
                            </div>
                        )}
                        {isTotalExact && totalCustom > 0 && (
                            <div className="flex items-center gap-2 text-green-600 text-sm bg-green-50 p-3 rounded border border-green-200">
                                <span>✓</span>
                                <div><strong>Ready to save!</strong></div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );

    // ==========================================
    // MAIN RENDER
    // ==========================================
    return (
        <Modal
            open={open}
            onClose={onClose}
            title={viewMode === 'list' ? 'Fee Schedules' : (selectedSchedule ? 'Edit Schedule' : 'Create Schedule')}
            maxWidth="max-w-4xl"
            footer={
                viewMode === 'edit' ? (
                    <>
                        <button
                            onClick={handleBackToList}
                            className="btn btn-outline-secondary"
                            type="button"
                            disabled={loading}
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleSave}
                            disabled={!canSave}
                            className={`btn btn-primary disabled:opacity-50`}
                            type="button"
                        >
                            {loading ? (
                                <span className="flex items-center gap-2">
                                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                                    </svg>
                                    {selectedSchedule ? 'Updating...' : 'Saving...'}
                                </span>
                            ) : (
                                selectedSchedule ? 'Update Schedule' : 'Save Schedule'
                            )}
                        </button>
                    </>
                ) : (
                    <button
                        onClick={onClose}
                        className="btn btn-outline-danger"
                        type="button"
                    >
                        Close
                    </button>
                )
            }
        >
            {viewMode === 'list' ? renderScheduleList() : renderEditView()}
        </Modal>
    );
};

export default FeeUpdate;
