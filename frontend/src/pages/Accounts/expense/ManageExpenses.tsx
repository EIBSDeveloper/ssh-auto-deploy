import IconPlus from "../../../components/Icon/IconPlus";
import Button from "../../../components/Buttons";
import { Link } from "react-router-dom";
import { useState, useEffect, useCallback } from "react";
import AddExpense from "../../../modals/manage_expense/AddExpense";
import Badge from "../../../components/Badge";
import Dropdown from "../../../components/Dropdown";
import IconCaretDown from "../../../components/Icon/IconCaretDown";
import MiniDashboard from "../../../components/MiniDashboard";
import IconCalendar from "../../../components/Icon/IconCalendar";
import IconLayoutGrid from "../../../components/Icon/IconLayoutGrid";
import IconArrowLeft from "../../../components/Icon/IconArrowLeft";
import EditExpense from "../../../modals/manage_expense/EditExpense";
import IconHorizontalDots from "../../../components/Icon/IconHorizontalDots";
import IconPencil from "../../../components/Icon/IconPencil";
import IconChevronLeft from '../../../components/Icon/IconChevronLeft';
import IconChevronRight from '../../../components/Icon/IconChevronRight';
import IconTrash from '../../../components/Icon/IconTrash';
import IconFile from '../../../components/Icon/IconFile';
import api from '../../../api/axios';
import { toast } from 'react-toastify';
import debounce from 'lodash/debounce';
import { useAuth } from '../../../hooks/useAuth';

type StatusType = "Paid" | "Pending" | "Requested";
type StatusValue = 1 | 2 | 3;

interface ExpenseRow {
    id: number;
    expense_name: string;
    category: string;
    category_name: string;
    amount: number;
    date: string;
    status: StatusValue;
    status_text: string;
    description?: string;
    documents?: any[];
    document?: string;
    document_name?: string;
    document_url?: string;
}

interface PaginationData {
    current_page: number;
    per_page: number;
    total: number;
    last_page: number;
    from: number;
    to: number;
}

interface DashboardTotals {
    total_expense: number;
    total_paid: number;
    total_pending: number;
}

function ManageExpense() {
    const [open, setOpen] = useState(false);
    const [editOpen, setEditOpen] = useState(false);
    const [editData, setEditData] = useState<any>(null);
    const [editId, setEditId] = useState<number>();
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [filterType, setFilterType] = useState("");
    const [expenses, setExpenses] = useState<ExpenseRow[]>([]);
    const [pagination, setPagination] = useState<PaginationData>({
        current_page: 1,
        per_page: 10,
        total: 0,
        last_page: 1,
        from: 0,
        to: 0
    });
    const { hasPermission, hasAnyPermission, getMenuActions } = useAuth();
    const [dashboardTotals, setDashboardTotals] = useState<DashboardTotals>({
        total_expense: 0,
        total_paid: 0,
        total_pending: 0,
    });
    const [activeDashboardCard, setActiveDashboardCard] = useState<string>("");
    const [expandedDocs, setExpandedDocs] = useState<number[]>([]);

    // Status mappings
    const statusColors: Record<StatusValue, "success" | "warning" | "info"> = {
        1: "success", // Paid
        2: "warning", // Pending
        3: "info",    // Requested
    };

    const statusTransitions: Record<StatusValue, StatusValue[]> = {
        1: [],           // Paid - no transitions
        2: [1, 3],       // Pending -> Paid or Requested
        3: [2, 1],       // Requested -> Pending or Paid
    };

    const statusLabels: Record<StatusValue, string> = {
        1: "Paid",
        2: "Pending",
        3: "Requested",
    };

    // Fetch expenses from API
    const fetchExpenses = useCallback(async () => {
        setLoading(true);
        try {
            const response = await api.get('/expenses/list', {
                params: {
                    search: search,
                    per_page: pagination.per_page,
                    page: pagination.current_page,
                    filter_type: filterType
                }
            });

            if (response.data.status) {
                setExpenses(response.data.data);
                setPagination(prev => ({
                    ...prev,
                    ...response.data.pagination
                }));
                if (response.data.dashboard_totals) {
                    setDashboardTotals(response.data.dashboard_totals);
                }
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to fetch expenses');
        } finally {
            setLoading(false);
        }
    }, [search, pagination.per_page, pagination.current_page, filterType]);

    useEffect(() => {
        fetchExpenses();
    }, [fetchExpenses]);

    // Debounced search
    const debouncedSearch = useCallback(
        debounce((value: string) => {
            setSearch(value);
            setPagination(prev => ({ ...prev, current_page: 1 }));
        }, 500),
        []
    );

    const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
        debouncedSearch(e.target.value);
    };

    const handleFilterChange = (type: string) => {
        setFilterType(type);
        setPagination(prev => ({ ...prev, current_page: 1 }));
    };

    // Dashboard card click handler with border highlighting
    const handleDashboardClick = (type: string) => {
        setActiveDashboardCard(type);
        let filterValue = "";
        if (type === "paid") filterValue = "paid";
        else if (type === "pending") filterValue = "pending";
        else filterValue = "";
        setFilterType(filterValue);
        setPagination(prev => ({ ...prev, current_page: 1 }));
    };

    const handlePageChange = (page: number) => {
        setPagination(prev => ({ ...prev, current_page: page }));
    };

    const handlePerPageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setPagination(prev => ({
            ...prev,
            per_page: Number(e.target.value),
            current_page: 1
        }));
    };

    // Toggle document expansion
    const toggleDocs = (id: number) => {
        setExpandedDocs(prev =>
            prev.includes(id)
                ? prev.filter(docId => docId !== id)
                : [...prev, id]
        );
    };

    // Get all documents for an expense (including legacy)
    const getAllDocuments = (expense: any) => {
        const docs = [];
        if (expense.documents && expense.documents.length > 0) {
            docs.push(...expense.documents);
        }
        // Check for legacy document
        if (expense.document && !expense.documents?.some((d: any) => d.document_path === expense.document)) {
            docs.push({
                id: 0,
                document_name: expense.document_name || 'Document',
                document_path: expense.document,
                document_url: expense.document_url,
                file_size: 0,
                is_legacy: true,
                is_primary: true
            });
        }
        return docs;
    };

    const formatFileSize = (bytes: number) => {
        if (!bytes || bytes === 0) return 'Unknown size';
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    };

    // Add/Edit/Save handlers
    const handleAddSave = async (data: any) => {
        try {
            let response;

            if (data instanceof FormData) {
                response = await api.post('/expenses/add', data, {
                    headers: {
                        'Content-Type': 'multipart/form-data',
                    },
                });
            } else {
                response = await api.post('/expenses/add', {
                    expense_name: data.expense_name,
                    category: data.category,
                    amount: data.amount,
                    date: data.start_date,
                    description: data.description,
                    student_name: data.student_name,
                });
            }

            if (response.data.status) {
                toast.success('Expense added successfully');
                setOpen(false);
                fetchExpenses();
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to add expense');
        }
    };

    const handleEditSave = async (data: any) => {
        try {
            let response;

            if (data instanceof FormData) {
                response = await api.post('/expenses/update', data, {
                    headers: {
                        'Content-Type': 'multipart/form-data',
                    },
                });
            } else {
                response = await api.post('/expenses/update', {
                    id: editId,
                    expense_name: data.expense_name,
                    category: data.category,
                    amount: data.amount,
                    date: data.start_date,
                    description: data.description
                });
            }

            if (response.data.status) {
                toast.success('Expense updated successfully');
                setEditOpen(false);
                fetchExpenses();
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to update expense');
        }
    };

    const handleStatusChange = async (id: number, newStatus: StatusValue) => {
        try {
            const response = await api.post('/expenses/status-update', {
                id: id,
                status: newStatus
            });

            if (response.data.status) {
                toast.success('Status updated successfully');
                fetchExpenses();
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to update status');
        }
    };

    const handleDelete = async (id: number) => {
        if (window.confirm('Are you sure you want to delete this expense?')) {
            try {
                const response = await api.post('/expenses/delete', { id });
                if (response.data.status) {
                    toast.success('Expense deleted successfully');
                    fetchExpenses();
                }
            } catch (error: any) {
                toast.error(error.response?.data?.message || 'Failed to delete expense');
            }
        }
    };

    const handleDeleteDocument = async (docId: number, expenseId: number) => {
        if (!window.confirm('Are you sure you want to delete this document?')) return;

        try {
            const response = await api.delete(`/expenses/documents/${docId}`);
            if (response.data.status) {
                toast.success('Document deleted successfully');
                fetchExpenses();
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to delete document');
        }
    };

    // Custom Table Component
    const CustomTable = () => (
        <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-gray-500">
                <thead className="text-xs text-gray-700 bg-gray-50">
                    <tr>
                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Expense</th>
                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Category</th>
                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Amount</th>
                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Date</th>
                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Status</th>
                        {/* <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Documents</th> */}
                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {expenses.map((row) => {
                        const docs = getAllDocuments(row);
                        const isExpanded = expandedDocs.includes(row.id);

                        return (
                            <tr key={row.id} className="bg-white border-b hover:bg-gray-50">
                                <td className="px-6 py-4 font-medium text-gray-900">
                                    {row.expense_name}
                                </td>
                                <td className="px-6 py-4">
                                    <span className="bg-gray-100 text-gray-600 px-3 py-1 rounded-md text-xs">
                                        {row.category_name}
                                    </span>
                                </td>
                                <td className="px-6 py-4 font-medium text-gray-900">
                                    ₹ {row.amount.toLocaleString('en-IN')}
                                </td>
                                <td className="px-6 py-4">
                                    {row.date}
                                </td>
                                <td className="px-6 py-4">
                                    {(() => {
                                        const availableStatuses = statusTransitions[row.status];
                                        if (availableStatuses.length === 0) {
                                            return (
                                                <Badge
                                                    color={statusColors[row.status]}
                                                    variant="outline"
                                                    className="text-xs"
                                                    rounded
                                                >
                                                    {statusLabels[row.status]}
                                                </Badge>
                                            );
                                        }
                                        return (
                                            <Dropdown
                                                btnClassName="cursor-pointer"
                                                placement="bottom-end"
                                                button={
                                                    <Badge
                                                        color={statusColors[row.status]}
                                                        variant="outline"
                                                        className="text-xs flex items-center gap-1 cursor-pointer"
                                                        rounded
                                                    >
                                                        {statusLabels[row.status]}
                                                        <IconCaretDown className="w-3 h-3" />
                                                    </Badge>
                                                }
                                            >
                                                <ul className="text-dark !py-0 text-xs min-w-[100px]">
                                                    {availableStatuses.map((statusValue) => (
                                                        <li
                                                            key={statusValue}
                                                            className="cursor-pointer px-3 py-2 hover:bg-gray-100 transition-colors"
                                                            onMouseDown={(e) => {
                                                                e.preventDefault();
                                                                handleStatusChange(row.id, statusValue);
                                                            }}
                                                        >
                                                            <Badge
                                                                color={statusColors[statusValue]}
                                                                variant="outline"
                                                                className="text-xs w-full justify-start"
                                                                rounded
                                                            >
                                                                {statusLabels[statusValue]}
                                                            </Badge>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </Dropdown>
                                        );
                                    })()}
                                </td>
                                {/* <td className="px-6 py-4">
                                    {docs.length > 0 ? (
                                        <div>
                                            <button
                                                onClick={() => toggleDocs(row.id)}
                                                className="flex items-center gap-1 text-blue-600 hover:text-blue-800 text-sm"
                                            >
                                                <IconFile className="w-4 h-4" />
                                                <span>{docs.length} file(s)</span>
                                                <svg
                                                    className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                                                    fill="none"
                                                    stroke="currentColor"
                                                    viewBox="0 0 24 24"
                                                >
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                                </svg>
                                            </button>
                                            {isExpanded && (
                                                <div className="mt-2 space-y-1 max-h-32 overflow-y-auto">
                                                    {docs.map((doc: any, idx: number) => (
                                                        <div key={doc.id || idx} className="flex items-center justify-between p-1 bg-gray-50 rounded text-xs">
                                                            <span className="truncate flex-1">{doc.document_name}</span>
                                                            <div className="flex items-center gap-1 flex-shrink-0 ml-2">
                                                                {doc.document_url && (
                                                                    <a
                                                                        href={doc.document_url}
                                                                        target="_blank"
                                                                        rel="noopener noreferrer"
                                                                        className="text-blue-600 hover:text-blue-800"
                                                                    >
                                                                        Download
                                                                    </a>
                                                                )}
                                                                {!doc.is_legacy && doc.id > 0 && hasPermission('expenses.edit') && (
                                                                    <button
                                                                        onClick={() => handleDeleteDocument(doc.id, row.id)}
                                                                        className="text-red-500 hover:text-red-700"
                                                                    >
                                                                        <IconTrash className="w-3 h-3" />
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <span className="text-gray-400 text-sm">No files</span>
                                    )}
                                </td> */}
                                <td className="px-6 py-4">
                                    <Dropdown
                                        btnClassName="cursor-pointer"
                                        placement="bottom-start"
                                        button={<IconHorizontalDots className="w-5 h-5" />}
                                    >
                                        <ul className="text-dark dark:text-white-dark !py-0">
                                            {hasPermission('expenses.edit') && (
                                                <li
                                                    className="hover:bg-primary hover:text-white cursor-pointer"
                                                    onMouseDown={(e) => {
                                                        e.preventDefault();
                                                        setEditData(row);
                                                        setEditOpen(true);
                                                        setEditId(row.id);
                                                    }}
                                                >
                                                    <div className="flex gap-3 items-center px-3 py-2">
                                                        <IconPencil className="w-4 h-4" />
                                                        <span className="text-sm">Edit</span>
                                                    </div>
                                                </li>
                                            )}
                                            {hasPermission('expenses.delete') && (
                                                <li
                                                    className="hover:bg-red-600 hover:text-white cursor-pointer"
                                                    onMouseDown={(e) => {
                                                        e.preventDefault();
                                                        handleDelete(row.id);
                                                    }}
                                                >
                                                    <div className="flex gap-3 items-center px-3 py-2">
                                                        <IconTrash className="w-4 h-4" />
                                                        <span className="text-sm">Delete</span>
                                                    </div>
                                                </li>
                                            )}
                                        </ul>
                                    </Dropdown>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );

    // Dashboard cards with click handlers and border highlighting
    const DashboardCard = ({ title, value, icon, bgColor, iconColor, filterValue, cardKey }: any) => (
        <div
            onClick={() => handleDashboardClick(cardKey)}
            className={`bg-white rounded-lg shadow-sm p-4 flex items-center border justify-between cursor-pointer transition-all duration-200 ${
                activeDashboardCard === cardKey
                    ? 'ring-2 ring-primary ring-offset-2 shadow-md'
                    : 'hover:shadow-md'
            }`}
        >
            <div className={`${bgColor} p-3 rounded-full ${iconColor}`}>
                {icon}
            </div>
            <div>
                <p className="text-gray-500 text-sm">{title}</p>
                <p className="text-2xl font-bold mt-1">{value}</p>
            </div>
        </div>
    );

    // Dashboard data with click handlers
    const dashboardCards = [
        {
            title: "Total Expenses",
            value: `₹ ${dashboardTotals.total_expense.toLocaleString('en-IN')}`,
            icon: <IconLayoutGrid className="w-5 h-5" />,
            bgColor: "bg-pink-100",
            iconColor: "text-primary",
            filterValue: "",
            cardKey: "total"
        },
        {
            title: "Paid Payments",
            value: `₹ ${dashboardTotals.total_paid.toLocaleString('en-IN')}`,
            icon: <IconArrowLeft className="w-5 h-5" />,
            bgColor: "bg-green-100",
            iconColor: "text-green-600",
            filterValue: "paid",
            cardKey: "paid"
        },
        {
            title: "Pending Payments",
            value: `₹ ${dashboardTotals.total_pending.toLocaleString('en-IN')}`,
            icon: <IconCalendar className="w-5 h-5" />,
            bgColor: "bg-red-100",
            iconColor: "text-red-600",
            filterValue: "pending",
            cardKey: "pending"
        },
    ];

    // Skeleton Loader for Table
    const SkeletonLoader = () => (
        <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-gray-500">
                <thead className="text-xs text-gray-700 bg-gray-50">
                    <tr>
                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Expense</th>
                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Category</th>
                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Amount</th>
                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Date</th>
                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Status</th>
                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Documents</th>
                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {[1, 2, 3, 4, 5].map((i) => (
                        <tr key={i} className="bg-white border-b animate-pulse">
                            <td className="px-6 py-4">
                                <div className="h-4 bg-gray-200 rounded w-32"></div>
                            </td>
                            <td className="px-6 py-4">
                                <div className="h-6 bg-gray-200 rounded w-20"></div>
                            </td>
                            <td className="px-6 py-4">
                                <div className="h-4 bg-gray-200 rounded w-24"></div>
                            </td>
                            <td className="px-6 py-4">
                                <div className="h-4 bg-gray-200 rounded w-28"></div>
                            </td>
                            <td className="px-6 py-4">
                                <div className="h-6 bg-gray-200 rounded w-16"></div>
                            </td>
                            <td className="px-6 py-4">
                                <div className="h-4 bg-gray-200 rounded w-20"></div>
                            </td>
                            <td className="px-6 py-4">
                                <div className="w-8 h-8 bg-gray-200 rounded"></div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );

    return (
        <>
            <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
                <ul className="flex space-x-2 items-center">
                    <li>
                        <Link to="/manage_expense" className="text-primary text-lg hover:underline">
                            Expense Management
                        </Link>
                    </li>
                    <li className="before:content-['/'] ml-2">
                        <span>Manage Expenses</span>
                    </li>
                </ul>
                {hasPermission('expenses.create') && (
                    <Button icon={<IconPlus />} iconPosition="left" onClick={() => setOpen(true)}>
                        Add Expense
                    </Button>
                )}
            </div>

            <div className="pt-4">
                <div className="p-4 rounded-xl shadow-md bg-white w-full max-w-full overflow-hidden">
                    <div className="grid grid-cols-12 gap-4">
                        {/* Dashboard Cards */}
                        <div className="col-span-12">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                {dashboardCards.map((card, index) => (
                                    <DashboardCard key={index} {...card} />
                                ))}
                            </div>
                        </div>

                        {/* Search and Filter Section */}
                        <div className="col-span-12 flex flex-col sm:flex-row justify-end gap-4 px-4 mt-4">
                            <div className="relative w-full sm:w-80">
                                <input
                                    type="text"
                                    placeholder="Search by name, category..."
                                    onChange={handleSearch}
                                    className="px-4 py-2 pl-10 border rounded-md w-full focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                                />
                                <svg className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                            </div>
                        </div>

                        {/* Custom Table with Loading State */}
                        <div className="col-span-12">
                            {loading ? <SkeletonLoader /> : <CustomTable />}
                        </div>

                        {/* Pagination */}
                        {!loading && expenses.length > 0 && (
                            <div className="col-span-12 flex flex-col sm:flex-row justify-between items-center gap-4 mt-4 pt-4 border-t px-4">
                                <div className="text-sm text-gray-600 flex items-center gap-3">
                                    <span>
                                        Showing {pagination.from} to {pagination.to} of {pagination.total} entries
                                    </span>
                                    <div className="flex items-center gap-2">
                                        <span className="text-gray-600">Show:</span>
                                        <select
                                            value={pagination.per_page}
                                            onChange={handlePerPageChange}
                                            className="px-2 py-1 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                                        >
                                            <option value={10}>10</option>
                                            <option value={25}>25</option>
                                            <option value={50}>50</option>
                                            <option value={100}>100</option>
                                        </select>
                                    </div>
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => handlePageChange(pagination.current_page - 1)}
                                        disabled={pagination.current_page === 1}
                                        className="w-8 h-8 flex items-center justify-center border rounded-full disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
                                    >
                                        <IconChevronLeft className="w-4 h-4" />
                                    </button>
                                    <div className="flex gap-1">
                                        {(() => {
                                            const pages = [];
                                            const maxVisible = 5;
                                            let startPage = Math.max(1, pagination.current_page - Math.floor(maxVisible / 2));
                                            let endPage = Math.min(pagination.last_page, startPage + maxVisible - 1);
                                            if (endPage - startPage + 1 < maxVisible) {
                                                startPage = Math.max(1, endPage - maxVisible + 1);
                                            }
                                            for (let i = startPage; i <= endPage; i++) pages.push(i);
                                            return pages.map((pageNum) => (
                                                <button
                                                    key={pageNum}
                                                    onClick={() => handlePageChange(pageNum)}
                                                    className={`w-8 h-8 flex items-center justify-center border rounded-full transition-all duration-200 ${
                                                        pagination.current_page === pageNum
                                                            ? 'bg-primary text-white border-primary shadow-sm'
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
                                        className="w-8 h-8 flex items-center justify-center border rounded-full hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                    >
                                        <IconChevronRight className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        )}

                        {!loading && expenses.length === 0 && (
                            <div className="col-span-12 text-center py-8 text-gray-500">
                                <div className="flex flex-col items-center gap-2">
                                    <svg className="w-12 h-12 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                    </svg>
                                    <p>No expenses found</p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <AddExpense
                open={open}
                onClose={() => setOpen(false)}
                onSave={handleAddSave}
            />

            <EditExpense
                open={editOpen}
                onClose={() => setEditOpen(false)}
                onSave={handleEditSave}
                data={editData}
                id={editId}
            />
        </>
    );
}

export default ManageExpense;
