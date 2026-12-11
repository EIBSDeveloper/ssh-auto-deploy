import Tabs from '../../components/Tabs';
import IconUser from '../../components/Icon/IconUser';
import IconCalendar from '../../components/Icon/IconCalendar';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useEffect, useState, useCallback } from 'react';
import { setPageTitle } from '../../store/themeConfigSlice';
import IconLock from '../../components/Icon/IconLock';
import IconAward from '../../components/Icon/IconAward';
import IconCashBanknotes from '../../components/Icon/IconCashBanknotes';
import Button from '../../components/Buttons';
import Avatar from '../../components/Avatar';
import IconCreditCard from '../../components/Icon/IconCreditCard';
import MonthPicker from '../../components/MonthPicker';
import IconChevronLeft from '../../components/Icon/IconChevronLeft';
import IconChevronRight from '../../components/Icon/IconChevronRight';
import IconSearch from '../../components/Icon/IconSearch';
import IconExport from '../../components/Icon/IconExport';
import IconPencil from '../../components/Icon/IconPencil';
import IconLoader from '../../components/Icon/IconLoader';
import api from '../../api/axios';
import { toast } from 'react-toastify';
import config from '../../config';
import * as XLSX from 'xlsx';
import { useAuth } from '../../hooks/useAuth';

type PayrollStatus = "draft" | "generated" | "paid";
interface PayrollRecord {
    id: number;
    staff_id: number;
    name: string;
    avatar: string | null;
    role: string;
    department: string;
    present_days: number;
    absent_days: number;
    base_salary: number;
    deduction: number;
    incentive: number;
    calculated_incentive: number;
    performance_score: number;
    increment: number;
    net_payable: number;
    payroll_id: number | null;
    payroll_status: PayrollStatus;
    is_locked: boolean;
    status: 'draft' | 'generated' | 'paid';
}

interface PaginationData {
    current_page: number;
    per_page: number;
    total: number;
    last_page: number;
    from: number;
    to: number;
}

const ManagePayroll = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    useEffect(() => {
        dispatch(setPageTitle('Manage Payroll'));
    }, [dispatch]);
    const { hasPermission, hasAnyPermission, getMenuActions } = useAuth();
    const [selectedMonth, setSelectedMonth] = useState<Date>(new Date());
    const [loading, setLoading] = useState(true);
    const [payrollData, setPayrollData] = useState<PayrollRecord[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [pagination, setPagination] = useState<PaginationData>({
        current_page: 1,
        per_page: 25,
        total: 0,
        last_page: 1,
        from: 0,
        to: 0
    });
    const [editingCell, setEditingCell] = useState<{
        rowId: number;
        field: string;
    } | null>(null);
    const [tempValue, setTempValue] = useState<string>('');
    const [updatingIncentive, setUpdatingIncentive] = useState(false);
    const [generatingPayroll, setGeneratingPayroll] = useState(false);
    const [payrollStatus, setPayrollStatus] = useState<string>('draft');
    const [showPayrollConfirmation, setShowPayrollConfirmation] = useState(false);

    const handleGeneratePayrollClick = () => {
        setShowPayrollConfirmation(true);
    };

    const handleConfirmPayroll = async () => {
        setShowPayrollConfirmation(false);
        await handleGeneratePayroll();
    };

    const tabData = [
        { id: 'directory', label: 'Directory', icon: <IconUser />, path: '/manage_staff' },
        { id: 'attendance', label: 'Attendance', icon: <IconCalendar />, path: '/manage_attendance' },
        { id: 'payroll', label: 'Payroll', icon: <IconCashBanknotes />, path: '/manage_payroll' },
        { id: 'performance', label: 'Performance', icon: <IconAward />, path: '/manage_performance' },
        { id: 'roles', label: 'Roles & Privileges', icon: <IconLock />, path: '/manage_user_role' },
    ];

    const fetchPayroll = useCallback(async () => {
        setLoading(true);
        try {
             const month = `${selectedMonth.getFullYear()}-${String(
                                selectedMonth.getMonth() + 1
                            ).padStart(2, '0')}`;
            const response = await api.get(`${config.apiUrl}/payroll/list`, {
                params: {
                    month: month,
                    page: pagination.current_page,
                    per_page: pagination.per_page,
                    search: searchTerm,
                }
            });

            if (response.data.status) {
                setPayrollData(response.data.data.data);
                // Check if any record has status 'generated' or 'paid'
                const hasGenerated = response.data.data.data.some((record: PayrollRecord) =>
                    record.payroll_status === 'generated' || record.payroll_status === 'paid'
                );
                setPayrollStatus(hasGenerated ? 'generated' : 'draft');
                setPagination({
                    current_page: response.data.data.current_page,
                    per_page: response.data.data.per_page,
                    total: response.data.data.total,
                    last_page: response.data.data.last_page,
                    from: response.data.data.from,
                    to: response.data.data.to
                });
            }
        } catch (error: any) {
            console.error('Error fetching payroll:', error);
            toast.error(error.response?.data?.message || 'Failed to fetch payroll data');
        } finally {
            setLoading(false);
        }
    }, [selectedMonth, pagination.current_page, pagination.per_page, searchTerm]);

    useEffect(() => {
        fetchPayroll();
    }, [fetchPayroll]);

    const handlePageChange = (page: number) => {
        setPagination(prev => ({ ...prev, current_page: page }));
    };

    const handlePerPageChange = (perPage: number) => {
        setPagination(prev => ({ ...prev, per_page: perPage, current_page: 1 }));
    };

    const handleIncentiveUpdate = async (staffId: number, incentive: number) => {
        setUpdatingIncentive(true);
        try {
            const month = `${selectedMonth.getFullYear()}-${String(
                                selectedMonth.getMonth() + 1
                            ).padStart(2, '0')}`;
            const response = await api.post(`${config.apiUrl}/payroll/incentive-update`, {
                staff_id: staffId,
                month: month,
                incentive: incentive
            });

            if (response.data.status) {
                toast.success('Incentive updated successfully');
                fetchPayroll(); // Refresh data
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to update incentive');
        } finally {
            setUpdatingIncentive(false);
        }
    };

    const handleGeneratePayroll = async () => {
        setGeneratingPayroll(true);
        try {
             const month = `${selectedMonth.getFullYear()}-${String(
                                selectedMonth.getMonth() + 1
                            ).padStart(2, '0')}`;
            const response = await api.post(`${config.apiUrl}/payroll/generate`, {
                month: month
            });

            if (response.data.status) {
                toast.success('Payroll generated successfully');
                fetchPayroll(); // Refresh data
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to generate payroll');
        } finally {
            setGeneratingPayroll(false);
        }
    };

    const handleExport = () => {
        try {
            const exportData = payrollData.map(record => ({
                'Staff ID': record.staff_id,
                'Name': record.name,
                'Role': record.role,
                'Department': record.department,
                'Present Days': record.present_days,
                'Absent Days': record.absent_days,
                'Base Salary': record.base_salary,
                'Deduction': record.deduction,
                'Incentive': record.incentive,
                'Net Payable': record.net_payable,
                'Status': record.status
            }));

            const ws = XLSX.utils.json_to_sheet(exportData);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, 'Payroll');

             const month = `${selectedMonth.getFullYear()}-${String(
                                selectedMonth.getMonth() + 1
                            ).padStart(2, '0')}`;
            XLSX.writeFile(wb, `payroll_${month}.xlsx`);

            toast.success('Payroll exported successfully');
        } catch (error) {
            toast.error('Failed to export payroll');
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent, rowId: number, field: string) => {
        if (e.key === 'Enter') {
            const newValue = Number(tempValue);
            if (isNaN(newValue) || newValue < 0) {
                toast.error('Please enter a valid number');
                return;
            }

            // Update locally first for immediate feedback
            setPayrollData(prev =>
                prev.map(row =>
                    row.staff_id === rowId
                        ? {
                            ...row,
                            [field]: newValue,
                            net_payable: num(row.base_salary) + num(row.increment) + (field === 'incentive' ? newValue : num(row.incentive)) - (field === 'deduction' ? newValue : num(row.deduction))
                          }
                        : row
                )
            );

            // Send API request to update incentive
            if (field === 'incentive') {
                handleIncentiveUpdate(rowId, newValue);
            }

            setEditingCell(null);
        } else if (e.key === 'Escape') {
            setEditingCell(null);
        }
    };

    const renderEditableCell = (row: PayrollRecord, field: string, value: number, colorClass: string) => {
        const isEditing = editingCell?.rowId === row.staff_id && editingCell?.field === field;

        // If payroll is locked, show only the value without edit option
        if (row.is_locked) {
            return (
                <div className="group flex items-center gap-2">
                    <span className={`px-2 py-1 rounded-md text-xs font-semibold ${colorClass}`}>
                        ₹ {value.toLocaleString()}
                    </span>
                </div>
            );
        }

        return (
            <div className="group flex items-center gap-2">
                {isEditing ? (
                    <input
                        type="number"
                        value={tempValue}
                        autoFocus
                        onChange={(e) => setTempValue(e.target.value)}
                        onKeyDown={(e) => handleKeyDown(e, row.staff_id, field)}
                        className="form-input w-24 px-2 py-1 text-sm border rounded focus:outline-none focus:ring-2 focus:ring-primary"
                        min="0"
                        disabled={updatingIncentive}
                    />
                ) : (
                    <>
                        <span className={`px-2 py-1 rounded-md text-xs font-semibold ${colorClass}`}>
                            ₹ {value.toLocaleString()}
                        </span>
                        {field === 'incentive' && (
                            <span
                                className="opacity-0 group-hover:opacity-100 cursor-pointer transition-opacity"
                                onClick={() => {
                                    setEditingCell({ rowId: row.staff_id, field });
                                    setTempValue(String(value));
                                }}
                            >
                                <IconPencil className="w-4 h-4 text-gray-500 hover:text-primary" />
                            </span>
                        )}
                    </>
                )}
            </div>
        );
    };
    // Check if any record is locked (payroll is generated)
    const isPayrollLocked = payrollData.some(record => record.is_locked === true) || payrollStatus === 'generated';
    const num = (v: any) => Number(v ?? 0);
    const payrollColumns = [
        {
            accessor: "staff",
            title: "Staff",
            render: (row: PayrollRecord) => (
                <div className="flex items-center gap-3">
                    {row?.avatar ? (
                        <Avatar src={row.avatar} size="md" />
                    ) : (
                        <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center font-bold text-gray-600">
                            {row?.name?.[0]?.toUpperCase()}
                        </div>
                    )}
                    <div>
                        <div className="text-sm font-semibold">{row.name}</div>
                        <div className="text-xs text-gray-500">{row.role}</div>
                    </div>
                </div>
            ),
        },
        {
            accessor: "present_days",
            title: "Present",
            render: (row: PayrollRecord) => (
                <span className="px-2 py-1 rounded-md text-xs font-semibold bg-green-100 text-green-600">
                    {row.present_days}
                </span>
            ),
        },
        {
            accessor: "absent_days",
            title: "Absent",
            render: (row: PayrollRecord) => (
                <span className="px-2 py-1 rounded-md text-xs font-semibold bg-red-100 text-red-600">
                    {row.absent_days}
                </span>
            ),
        },
        {
            accessor: "base_salary",
            title: "Base Salary",
            render: (row: PayrollRecord) => (
                <span className="text-sm font-medium">
                    ₹ {row.base_salary.toLocaleString()}
                </span>
            ),
        },
        {
            accessor: "deduction",
            title: "Deduction",
            render: (row: PayrollRecord) => (
                <span className="px-2 py-1 rounded-md text-xs font-semibold bg-red-100 text-red-600">
                    ₹ {row.deduction.toLocaleString()}
                </span>
            ),
        },
        {
            accessor: "incentive",
            title: "Incentive",
            render: (row: PayrollRecord) =>
                renderEditableCell(row, "incentive", row.incentive, "bg-emerald-100 text-emerald-600"),
        },
        {
            accessor: "net_payable",
            title: "Net Payable",
            render: (row: PayrollRecord) => {
                const total =  num(row.base_salary)  +  num(row.increment) + num(row.incentive) - num(row.deduction);
                return (
                    <span className="text-sm font-semibold text-primary">
                        ₹ {total.toLocaleString()}
                    </span>
                );
            },
        },
        {
            accessor: "status",
            title: "Status",
            render: (row: PayrollRecord) => {
                const statusColors = {
                    draft: 'bg-gray-100 text-gray-600',
                    generated: 'bg-blue-100 text-blue-600',
                    paid: 'bg-green-100 text-green-600'
                };
                return (
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold capitalize ${statusColors[row.payroll_status]}`}>
                        {row.payroll_status}
                    </span>
                );
            },
        },
    ];

    // Skeleton loading component
    const SkeletonLoader = () => (
        <div className="animate-pulse">
            <div className="space-y-4">
                {[...Array(5)].map((_, index) => (
                    <div key={index} className="flex items-center gap-4 p-4 border-b">
                        <div className="flex items-center gap-3 flex-1">
                            <div className="w-10 h-10 rounded-full bg-gray-200"></div>
                            <div className="space-y-2">
                                <div className="h-4 w-32 bg-gray-200 rounded"></div>
                                <div className="h-3 w-24 bg-gray-200 rounded"></div>
                            </div>
                        </div>
                        <div className="h-6 w-16 bg-gray-200 rounded"></div>
                        <div className="h-6 w-16 bg-gray-200 rounded"></div>
                        <div className="h-6 w-20 bg-gray-200 rounded"></div>
                        <div className="h-6 w-20 bg-gray-200 rounded"></div>
                        <div className="h-6 w-20 bg-gray-200 rounded"></div>
                        <div className="h-6 w-24 bg-gray-200 rounded"></div>
                        <div className="h-6 w-16 bg-gray-200 rounded"></div>
                    </div>
                ))}
            </div>
        </div>
    );

    return (
        <>
            <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                <ul className="flex space-x-2 items-center">
                    <li>
                        <Link to="/manage_payroll" className="text-primary text-lg hover:underline">
                            Manage Payroll
                        </Link>
                    </li>
                    <li className="before:content-['/'] ml-2">
                        <span>Payroll List</span>
                    </li>
                </ul>
                <div className="flex items-center justify-end gap-2">
                    <span>
                        <MonthPicker
                            value={selectedMonth}
                            onChange={(date) => {
                                setSelectedMonth(date ?? new Date());
                                setPagination(prev => ({ ...prev, current_page: 1 }));
                            }}
                        />
                    </span>
                    {hasPermission('staff.payroll') && !isPayrollLocked && (
                        <Button
                            icon={generatingPayroll ? <IconLoader className="animate-spin" /> : <IconCreditCard />}
                            iconPosition="left"
                            onClick={handleGeneratePayrollClick}
                            disabled={generatingPayroll}
                        >
                            {generatingPayroll ? 'Generating...' : 'Run Payroll'}
                        </Button>
                    )}
                    <Button
                        variant='secondary'
                        icon={<IconExport />}
                        iconPosition='left'
                        onClick={handleExport}
                        disabled={loading || payrollData.length === 0}
                    >
                        Export
                    </Button>
                </div>
            </div>
            <div className="pt-4">
                <div className="p-4 rounded-xl shadow-md bg-white w-full max-w-full overflow-hidden">
                    <div className="flex items-center justify-between gap-4 mb-4 flex-wrap">
                        <Tabs
                            tabs={tabData}
                            defaultTab="payroll"
                            onChange={(tabId) => {
                                const selectedTab = tabData.find(t => t.id === tabId);
                                if (selectedTab?.path) {
                                    navigate(selectedTab.path);
                                }
                            }}
                        />
                        <div className="relative">
                            <input
                                type="text"
                                placeholder="Search staff..."
                                value={searchTerm}
                                onChange={(e) => {
                                    setSearchTerm(e.target.value);
                                    setPagination(prev => ({ ...prev, current_page: 1 }));
                                }}
                                className="form-input pl-10 pr-4 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                            />
                            <IconSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                        </div>
                    </div>

                    {loading ? (
                        <SkeletonLoader />
                    ) : (
                        <>
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead>
                                        <tr className="border-b">
                                            {payrollColumns.map((col, index) => (
                                                <th key={index} className="text-left p-4 text-sm font-semibold text-gray-600 whitespace-nowrap">
                                                    {col.title}
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {payrollData.length > 0 ? (
                                            payrollData.map((row) => (
                                                <tr key={row.staff_id} className="border-b hover:bg-gray-50 transition-colors">
                                                    {payrollColumns.map((col, colIndex) => (
                                                        <td key={colIndex} className="p-4">
                                                            {col.render(row)}
                                                        </td>
                                                    ))}
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan={payrollColumns.length} className="text-center py-8 text-gray-500">
                                                    No payroll records found for this month
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            {/* Pagination */}
                            {!loading && payrollData.length > 0 && (
                                <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mt-6 pt-4 border-t">
                                    <div className="text-sm text-gray-600">
                                        Showing <strong>{pagination.from}</strong> to <strong>{pagination.to}</strong> of{' '}
                                        <strong>{pagination.total}</strong> entries
                                    </div>

                                    <div className="flex items-center gap-4">
                                        <div className="flex items-center gap-2">
                                            <select
                                                value={pagination.per_page}
                                                onChange={(e) => handlePerPageChange(Number(e.target.value))}
                                                className="border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                                            >
                                                <option value="10">10</option>
                                                <option value="25">25</option>
                                                <option value="50">50</option>
                                                <option value="100">100</option>
                                            </select>
                                        </div>

                                        <div className="flex gap-2 items-center">
                                            <button
                                                onClick={() => handlePageChange(pagination.current_page - 1)}
                                                disabled={pagination.current_page === 1}
                                                className="w-9 h-9 flex items-center justify-center border rounded-full disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
                                            >
                                                <IconChevronLeft className="w-4 h-4" />
                                            </button>

                                            <div className="flex gap-1">
                                                {(() => {
                                                    const pages: number[] = [];
                                                    const totalPages = pagination.last_page;
                                                    const currentPage = pagination.current_page;

                                                    if (totalPages <= 7) {
                                                        for (let i = 1; i <= totalPages; i++) pages.push(i);
                                                    } else {
                                                        pages.push(1);
                                                        if (currentPage > 4) pages.push(-1);
                                                        const start = Math.max(2, currentPage - 1);
                                                        const end = Math.min(totalPages - 1, currentPage + 1);
                                                        for (let i = start; i <= end; i++) pages.push(i);
                                                        if (currentPage < totalPages - 3) pages.push(-1);
                                                        pages.push(totalPages);
                                                    }

                                                    return pages.map((page, index) => {
                                                        if (page === -1) {
                                                            return <span key={`ellipsis-${index}`} className="w-9 h-9 flex items-center justify-center text-gray-400">...</span>;
                                                        }
                                                        return (
                                                            <button
                                                                key={page}
                                                                onClick={() => handlePageChange(page)}
                                                                className={`w-9 h-9 flex items-center justify-center border rounded-full text-sm font-medium transition-colors ${
                                                                    pagination.current_page === page
                                                                        ? 'bg-primary text-white shadow-md'
                                                                        : 'hover:bg-gray-50'
                                                                }`}
                                                            >
                                                                {page}
                                                            </button>
                                                        );
                                                    });
                                                })()}
                                            </div>

                                            <button
                                                onClick={() => handlePageChange(pagination.current_page + 1)}
                                                disabled={pagination.current_page === pagination.last_page}
                                                className="w-9 h-9 flex items-center justify-center border rounded-full disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
                                            >
                                                <IconChevronRight className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>

            {/* Payroll Confirmation Modal */}
            {showPayrollConfirmation && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
                    <div className="bg-white rounded-xl shadow-xl max-w-md w-full mx-4">
                        {/* Header */}
                        <div className="p-6 border-b border-gray-200">
                            <div className="flex items-center gap-3">
                                <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center">
                                    <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                    </svg>
                                </div>
                                <div>
                                    <h3 className="text-xl font-semibold text-gray-900">Run Payroll</h3>
                                    <p className="text-sm text-gray-500">Please review before proceeding</p>
                                </div>
                            </div>
                        </div>

                        {/* Body */}
                        <div className="p-6">
                            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
                                <div className="flex items-start gap-2">
                                    <svg className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                    <div className="text-sm text-yellow-800">
                                        <p className="font-medium">⚠️ Important Notice</p>
                                        <p className="mt-1">
                                            This action can only be performed once per payroll period.
                                            Please verify all calculations before proceeding.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-3 text-sm">
                                <div className="flex items-center gap-2 text-gray-600">
                                    <svg className="w-4 h-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                    <span>Verify all employee attendance records</span>
                                </div>
                                <div className="flex items-center gap-2 text-gray-600">
                                    <svg className="w-4 h-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                    <span>Check overtime and leave calculations</span>
                                </div>
                                <div className="flex items-center gap-2 text-gray-600">
                                    <svg className="w-4 h-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                    <span>Confirm deductions and bonuses are correct</span>
                                </div>
                                <div className="flex items-center gap-2 text-gray-600">
                                    <svg className="w-4 h-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                    <span className="font-medium text-red-600">This action cannot be undone</span>
                                </div>
                            </div>

                            <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                                <p className="text-xs text-gray-500">
                                    <span className="font-medium">Month:</span> {selectedMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}
                                </p>
                                <p className="text-xs text-gray-500 mt-1">
                                    <span className="font-medium">Staff Records:</span> {payrollData.length} employees
                                </p>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="p-6 border-t border-gray-200 bg-gray-50 rounded-b-xl">
                            <div className="flex justify-end gap-3">
                                <button
                                    onClick={() => setShowPayrollConfirmation(false)}
                                    className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleConfirmPayroll}
                                    disabled={generatingPayroll}
                                    className="px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {generatingPayroll ? (
                                        <>
                                            <IconLoader className="animate-spin w-4 h-4" />
                                            Generating...
                                        </>
                                    ) : (
                                        <>
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                            Confirm & Run Payroll
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default ManagePayroll;
