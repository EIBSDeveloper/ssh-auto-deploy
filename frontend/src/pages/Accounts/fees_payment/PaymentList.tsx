import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useEffect, useState } from 'react';
import { setPageTitle } from '../../../store/themeConfigSlice';
import Button from '../../../components/Buttons';
import Avatar from '../../../components/Avatar';
import MonthPicker from '../../../components/MonthPicker';
import IconPlus from '../../../components/Icon/IconPlus';
import CollectFee from '../../../modals/manage_student/CollectFee';
import IconDownload from '../../../components/Icon/IconDownload';
import IconPrinter from '../../../components/Icon/IconPrinter';
import MiniDashboard from '../../../components/MiniDashboard';
import IconCashBanknotes from '../../../components/Icon/IconCashBanknotes';
import IconInfoCircle from '../../../components/Icon/IconInfoCircle';
import IconOverdue from '../../../components/Icon/IconOverdue';
import IconOverall from '../../../components/Icon/IconOverall';
import IconChevronLeft from '../../../components/Icon/IconChevronLeft';
import IconChevronRight from '../../../components/Icon/IconChevronRight';
import api from '../../../api/axios';
import { toast } from 'react-toastify';
import config from '../../../config';
import user from '../../../assets/images/auth/user.png';
import { useAuth } from '../../../hooks/useAuth';

const PaymentList = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    useEffect(() => {
        dispatch(setPageTitle('Fees & Payment'));
    }, [dispatch]);

    const { hasPermission, hasAnyPermission, getMenuActions } = useAuth();
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [transactions, setTransactions] = useState([]);
    const [selectedMonth, setSelectedMonth] = useState('current_month');
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [activeFilter, setActiveFilter] = useState('');
    const [pagination, setPagination] = useState({
        current_page: 1,
        per_page: 25,
        total: 0,
        last_page: 1,
        from: 0,
        to: 0
    });
    const [dashboardTotals, setDashboardTotals] = useState({
        total_collected: 0,
        total_upcoming: 0,
        total_overdue: 0,
        over_all: 0
    });

    // Debounce search
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
        }, 500);
        return () => clearTimeout(timer);
    }, [search]);

    // Fetch data when filters change
    useEffect(() => {
        fetchPaymentData();
    }, [debouncedSearch, selectedMonth, activeFilter, pagination.current_page, pagination.per_page]);

    const fetchPaymentData = async () => {
        setLoading(true);
        try {
            const response = await api.get('/accounts/payment-list', {
                params: {
                    search: debouncedSearch,
                    month: selectedMonth,
                    filter_type: activeFilter,
                    page: pagination.current_page,
                    per_page: pagination.per_page
                }
            });

            if (response.data.status === true) {
                setTransactions(response.data.data.transactions || []);
                setDashboardTotals(response.data.data.dashboard);
                setPagination(response.data.data.pagination);
            }
        } catch (error) {
            console.error('Error fetching data:', error);
            toast.error('Failed to fetch payment data');
        } finally {
            setLoading(false);
        }
    };

    const handleSave = (data: any) => {
        console.log("Saved:", data);
        fetchPaymentData();
    };

    const handleDownload = async (row: any) => {
        try {
            const response = await api.get(`/invoice/${row.receipt_no}/download`, {
                responseType: 'blob'
            });

            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `invoice_${row.receipt_no}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);

            toast.success('Invoice downloaded successfully');
        } catch (error) {
            console.error('Error downloading invoice:', error);
            toast.error('Failed to download invoice');
        }
    };

    const handlePrint = (row: any) => {
        window.open(`/payment_receipt?invoice_no=${row.receipt_no}`, '_blank');
    };

    const handleMonthChange = (date: Date | null) => {
        const formatted = date
            ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
            : "";

        setSelectedMonth(formatted);
        setPagination(prev => ({ ...prev, current_page: 1 }));
    };

    const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSearch(e.target.value);
        setPagination(prev => ({ ...prev, current_page: 1 }));
    };

    const handleFilterClick = (filter: string) => {
        setActiveFilter(activeFilter === filter ? '' : filter);
        setPagination(prev => ({ ...prev, current_page: 1 }));
    };

    const handlePageChange = (page: number) => {
        setPagination(prev => ({ ...prev, current_page: page }));
    };

    const handlePerPageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const newPerPage = parseInt(e.target.value);
        setPagination(prev => ({ ...prev, per_page: newPerPage, current_page: 1 }));
    };

    const formatDate = (dateStr: string) => {
        if (!dateStr) return '-';
        const date = new Date(dateStr);
        const day = String(date.getDate()).padStart(2, '0');
        const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        const month = monthNames[date.getMonth()];
        const year = date.getFullYear();
        return `${day}-${month}-${year}`;
    };

    const getStatusStyle = (status: string) => {
        const styles: any = {
            paid: "bg-green-100 text-green-600",
            completed: "bg-green-100 text-green-600",
            upcoming: "bg-yellow-100 text-yellow-600",
            overdue: "bg-red-100 text-red-600"
        };
        return styles[status] || "bg-gray-100 text-gray-600";
    };

    // ==========================================
    // Build dashboardData with permission checks
    // ==========================================
    const dashboardData = [];

    // 1. Total Collected - Requires permission
    if (hasPermission('fees_payments.total_collection')) {
        dashboardData.push({
            title: "Total Collected",
            value: `₹ ${dashboardTotals.total_collected?.toLocaleString() || 0}`,
            subtitle: "All payments received",
            icon: <IconCashBanknotes />,
            bgColor: "bg-green-100",
            iconColor: "text-green-600",
            filterKey: "collected"
        });
    }

    // 2. Total Upcoming - Requires permission
    if (hasPermission('fees_payments.total_upcoming')) {
        dashboardData.push({
            title: "Total Upcoming",
            value: `₹ ${dashboardTotals.total_upcoming?.toLocaleString() || 0}`,
            subtitle: "Outstanding fees",
            icon: <IconInfoCircle />,
            bgColor: "bg-red-100",
            iconColor: "text-red-600",
            filterKey: "upcoming"
        });
    }

    // 3. Overdue - Requires permission
    if (hasPermission('fees_payments.overdue')) {
        dashboardData.push({
            title: "Overdue",
            value: `₹ ${dashboardTotals.total_overdue?.toLocaleString() || 0}`,
            subtitle: "Overdue Payments",
            icon: <IconOverdue />,
            bgColor: "bg-blue-100",
            iconColor: "text-blue-600",
            filterKey: "overdue"
        });
    }

    // 4. Over All - Always shown (no permission check)
    if (hasPermission('fees_payments.overall')) {
        dashboardData.push({
            title: "Over All",
            value: `₹ ${dashboardTotals.over_all?.toLocaleString() || 0}`,
            subtitle: "Total Lifetime Collection",
            icon: <IconOverall />,
            bgColor: "bg-blue-100",
            iconColor: "text-blue-600",
            filterKey: "all"
        });
    }

    // Skeleton Loader Component
    const SkeletonRow = () => (
        <tr className="animate-pulse">
            <td className="px-4 py-3"><div className="h-4 bg-gray-200 rounded w-24"></div></td>
            <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-gray-200 rounded-full"></div>
                    <div><div className="h-4 bg-gray-200 rounded w-32 mb-1"></div><div className="h-3 bg-gray-200 rounded w-20"></div></div>
                </div>
            </td>
            <td className="px-4 py-3"><div className="h-4 bg-gray-200 rounded w-20"></div></td>
            <td className="px-4 py-3"><div className="h-4 bg-gray-200 rounded w-16"></div></td>
            <td className="px-4 py-3"><div className="h-4 bg-gray-200 rounded w-24"></div></td>
            <td className="px-4 py-3"><div className="h-6 bg-gray-200 rounded w-16"></div></td>
            <td className="px-4 py-3"><div className="flex gap-2"><div className="w-8 h-8 bg-gray-200 rounded"></div><div className="w-8 h-8 bg-gray-200 rounded"></div></div></td>
        </tr>
    );

    const storageBaseUrl = config.storageUrl;

    const getImageUrl = (imagePath: string | null): string => {
        if (!imagePath) return user;
        if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
            return imagePath;
        }
        return `${storageBaseUrl}/${imagePath}`;
    };

    return (
        <>
            <div className="flex items-center justify-between gap-2 mb-2">
                <ul className="flex space-x-2 items-center">
                    <li>
                        <Link to="/fees_payemnts" className="text-primary text-lg hover:underline">
                            Fees & Payment
                        </Link>
                    </li>
                    <li className="before:content-['/'] ml-2">
                        <span>Manage Accounts</span>
                    </li>
                </ul>
                <div className="flex items-center justify-end gap-2 mb-2">
                    {hasPermission('fees_payments.create') && (
                        <Button
                            icon={<IconPlus />}
                            iconPosition="left"
                            onClick={() => setOpen(true)}
                        >
                            Collect Fee
                        </Button>
                    )}
                </div>
            </div>

            <div className="">
                <div className="p-4 rounded-xl shadow-md bg-white w-full max-w-full overflow-hidden">
                    <div className="space-y-4">
                        {/* Dashboard Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            {dashboardData.map((item, index) => (
                                <div
                                    key={index}
                                    onClick={() => handleFilterClick(item.filterKey)}
                                    className={`p-4 rounded-xl bg-white border flex items-start gap-4 cursor-pointer transition-all ${
                                        activeFilter === item.filterKey
                                            ? 'ring-2 ring-primary ring-offset-2'
                                            : 'hover:shadow-md'
                                    }`}
                                >
                                    <div
                                        className={`p-3 rounded-lg ${item.bgColor || "bg-gray-100"} ${item.iconColor || "text-black"}`}
                                    >
                                        {item.icon}
                                    </div>
                                    <div>
                                        <div className="text-sm text-gray-800">{item.title}</div>
                                        <div className="text-xl font-semibold">{item.value}</div>
                                        {item.subtitle && (
                                            <div className="text-xs text-gray-400">
                                                {item.subtitle}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Filters */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Select Month
                                </label>
                                <MonthPicker
                                    value={selectedMonth}
                                    onChange={handleMonthChange}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Search
                                </label>
                                <div className="relative">
                                    <input
                                        type="text"
                                        placeholder="Search by name or ID..."
                                        value={search}
                                        onChange={handleSearch}
                                        className="px-4 py-2 pl-10 border rounded-md w-full focus:outline-none focus:ring-2 focus:ring-primary"
                                    />
                                    <svg className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                    </svg>
                                </div>
                            </div>
                        </div>

                        {/* Custom Table */}
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-b">
                                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Invoice No</th>
                                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Student</th>
                                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Amount</th>
                                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Method</th>
                                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Paid Date</th>
                                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Status</th>
                                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loading ? (
                                        Array(10).fill(0).map((_, i) => <SkeletonRow key={i} />)
                                    ) : transactions.length > 0 ? (
                                        transactions.map((row: any) => (
                                            <tr key={row.id} className="border-b hover:bg-gray-50">
                                                <td className="px-4 py-3 text-xs font-semibold">{row.receipt_no}</td>
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center gap-3">
                                                        <Avatar src={getImageUrl(row.student?.avatar)} size="sm" />
                                                        <div>
                                                            <div className="text-sm font-semibold">{row.student?.name}</div>
                                                            <div className="text-xs text-gray-500">{row.student?.std_id}</div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 font-semibold text-green-600">₹ {row.amount?.toLocaleString()}</td>
                                                <td className="px-4 py-3">
                                                    <span className="px-2 py-1 text-xs rounded bg-blue-100 text-blue-600 font-medium">{row.method}</span>
                                                </td>
                                                <td className="px-4 py-3 text-sm">{formatDate(row.date)}</td>
                                                <td className="px-4 py-3">
                                                    <span className={`px-2 py-1 text-xs font-semibold rounded capitalize ${getStatusStyle(row.status)}`}>
                                                        {row.status}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="flex gap-2">
                                                        {row.status === 'paid' ? (
                                                            <>
                                                                {hasPermission('fees_payments.receipt') && (
                                                                    <button
                                                                        onClick={() => handlePrint(row)}
                                                                        className="text-gray-500 hover:text-blue-600 transition-colors"
                                                                    >
                                                                        <IconPrinter />
                                                                    </button>
                                                                )}
                                                            </>
                                                        ) : (
                                                            'Not Generate'
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan={7} className="px-4 py-8 text-center text-gray-500">No transactions found</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        {!loading && transactions.length > 0 && (
                            <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mt-6 pt-4 border-t">
                                <div className="text-sm text-gray-600">
                                    Showing {((pagination.current_page - 1) * pagination.per_page) + 1} to{' '}
                                    {Math.min(pagination.current_page * pagination.per_page, pagination.total)} of{' '}
                                    {pagination.total} entries
                                    <select
                                        value={pagination.per_page}
                                        onChange={handlePerPageChange}
                                        className="ml-3 px-2 py-1 border rounded-md text-sm"
                                    >
                                        <option value={10}>10</option>
                                        <option value={25}>25</option>
                                        <option value={50}>50</option>
                                        <option value={100}>100</option>
                                    </select>
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => handlePageChange(pagination.current_page - 1)}
                                        disabled={pagination.current_page === 1}
                                        className="w-8 h-8 flex items-center justify-center border rounded-full disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                                    >
                                        <IconChevronLeft className="w-4 h-4" />
                                    </button>
                                    <div className="flex gap-1">
                                        {(() => {
                                            const pages = [];
                                            const maxVisible = 5;
                                            let startPage = Math.max(1, pagination.current_page - Math.floor(maxVisible / 2));
                                            let endPage = Math.min(pagination.last_page, startPage + maxVisible - 1);
                                            if (endPage - startPage + 1 < maxVisible) startPage = Math.max(1, endPage - maxVisible + 1);
                                            for (let i = startPage; i <= endPage; i++) pages.push(i);
                                            return pages.map((pageNum) => (
                                                <button
                                                    key={pageNum}
                                                    onClick={() => handlePageChange(pageNum)}
                                                    className={`w-8 h-8 flex items-center justify-center border rounded-full transition-colors ${
                                                        pagination.current_page === pageNum
                                                            ? 'bg-primary text-white border-primary'
                                                            : 'hover:bg-gray-50'
                                                    }`}
                                                >
                                                    {pageNum}
                                                </button>
                                            ));
                                        })()}
                                    </div>
                                    <button
                                        onClick={() => handlePageChange(pagination.current_page + 1)}
                                        disabled={pagination.current_page === pagination.last_page}
                                        className="w-8 h-8 flex items-center justify-center border rounded-full hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        <IconChevronRight className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <CollectFee
                open={open}
                onClose={() => setOpen(false)}
                onSave={handleSave}
            />
        </>
    );
};

export default PaymentList;
