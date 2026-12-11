import Button from "../../components/Buttons";
import { Link } from "react-router-dom";
import IconPlus from "../../components/Icon/IconPlus";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Dropdown from "../../components/Dropdown";
import Badge from "../../components/Badge";
import IconCaretDown from "../../components/Icon/IconCaretDown";
import IconTickCircle from "../../components/Icon/IconTickCircle";
import IconLoader from "../../components/Icon/IconLoader";
import IconCaretUp from "../../components/Icon/IconCaretUp";
import IconChevronLeft from "../../components/Icon/IconChevronLeft";
import IconChevronRight from "../../components/Icon/IconChevronRight";
import IconTicket from "../../components/Icon/IconTicket";
import IconClock from "../../components/Icon/IconClock";
import IconInfoCircle from "../../components/Icon/IconInfoCircle";
import api from '../../api/axios';
import { toast } from 'react-toastify';
import config from '../../config';
import TicketProfileModal from '../../modals/manage_student/TicketProfileModal';
import AssignStaffModal from '../../modals/manage_student/AssignStaffModal';
import { TicketRow, ActivityLog, StatusType } from '../../modals/manage_student/types';

interface PaginationData {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    next_page_url: string | null;
    prev_page_url: string | null;
}

interface DashboardStats {
    total: number;
    open: number;
    in_progress: number;
    resolved: number;
    closed: number;
    by_priority?: {
        high: number;
        medium: number;
        low: number;
    };
}

function StudentTicketManagement() {
    const [loading, setLoading] = useState(true);
    const [tickets, setTickets] = useState<TicketRow[]>([]);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('');
    const [priorityFilter, setPriorityFilter] = useState<string>('');
    const [perPage, setPerPage] = useState(25);
    const [activeFilter, setActiveFilter] = useState<string>('all');
    const [pagination, setPagination] = useState<PaginationData>({
        current_page: 1,
        last_page: 1,
        per_page: 25,
        total: 0,
        next_page_url: null,
        prev_page_url: null
    });
    const [dashboardStats, setDashboardStats] = useState<DashboardStats>({
        total: 0,
        open: 0,
        in_progress: 0,
        resolved: 0,
        closed: 0,
        by_priority: { high: 0, medium: 0, low: 0 }
    });

    // Ticket Profile Modal states
    const [selectedTicket, setSelectedTicket] = useState<TicketRow | null>(null);
    const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
    const [showTicketModal, setShowTicketModal] = useState(false);
    const [loadingTicketDetails, setLoadingTicketDetails] = useState(false);

    // Assign Staff Modal states
    const [showAssignModal, setShowAssignModal] = useState(false);
    const [assignTicketId, setAssignTicketId] = useState<number | null>(null);

    const navigate = useNavigate();

    // Fetch tickets from API
    const fetchTickets = async () => {
        setLoading(true);
        try {
            const params: any = {
                page: pagination.current_page,
                per_page: perPage,
            };

            if (search) params.search = search;
            if (statusFilter) params.status = statusFilter;
            if (priorityFilter) params.priority_level = priorityFilter;

            const response = await api.get('/student-tickets/list', { params });

            if (response.data.status) {
                setTickets(response.data.data);
                setPagination(response.data.pagination);
            }
        } catch (error) {
            console.error('Error fetching tickets:', error);
            toast.error('Failed to fetch tickets');
        } finally {
            setLoading(false);
        }
    };

    // Fetch dashboard summary stats
    const fetchDashboardStats = async () => {
        try {
            const response = await api.get('/student-tickets/statistics');
            if (response.data.status) {
                setDashboardStats(response.data.data);
            }
        } catch (error) {
            console.error('Error fetching stats:', error);
        }
    };

    // Fetch ticket details with activity logs
    const fetchTicketDetails = async (ticketId: number) => {
        setLoadingTicketDetails(true);
        try {
            const response = await api.get(`/student-tickets/details/${ticketId}`);
            if (response.data.status) {
                setSelectedTicket(response.data.data.ticket);
                setActivityLogs(response.data.data.activity_logs || []);
                setShowTicketModal(true);
            }
        } catch (error) {
            console.error('Error fetching ticket details:', error);
            toast.error('Failed to fetch ticket details');
        } finally {
            setLoadingTicketDetails(false);
        }
    };

    useEffect(() => {
        fetchTickets();
    }, [pagination.current_page, perPage, statusFilter, priorityFilter]);

    useEffect(() => {
        const debounceSearch = setTimeout(() => {
            if (pagination.current_page === 1) {
                fetchTickets();
            } else {
                setPagination(prev => ({ ...prev, current_page: 1 }));
            }
        }, 500);

        return () => clearTimeout(debounceSearch);
    }, [search]);

    useEffect(() => {
        fetchDashboardStats();
    }, []);

    const handlePageChange = (page: number) => {
        setPagination(prev => ({ ...prev, current_page: page }));
    };

    const handlePerPageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const newPerPage = parseInt(e.target.value);
        setPerPage(newPerPage);
        setPagination(prev => ({ ...prev, current_page: 1, per_page: newPerPage }));
    };

    const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSearch(e.target.value);
    };

    const handleDashboardFilter = (filterType: string, statusValue: string = '') => {
        setActiveFilter(filterType);
        setStatusFilter(statusValue);
        setPagination(prev => ({ ...prev, current_page: 1 }));
    };

    const handleStatusChange = async (id: number, newStatus: StatusType, hasAssignedStaff: boolean) => {
        // Check if trying to change to resolved or closed without assigned staff
        if ((newStatus === 'resolved' || newStatus === 'closed') && !hasAssignedStaff) {
            toast.warning('Please assign a staff member before resolving or closing this ticket');
            return;
        }

        try {
            const response = await api.put(`/student-tickets/status/${id}`, { status: newStatus });
            if (response.data.status) {
                toast.success(`Ticket status updated to ${newStatus}`);
                fetchTickets();
                fetchDashboardStats();
            }
        } catch (error) {
            console.error('Error updating status:', error);
            toast.error('Failed to update ticket status');
        }
    };

    const statusColors: Record<StatusType, "primary" | "info" | "success" | "danger" | "warning" | "secondary"> = {
        open: "info",
        in_progress: "warning",
        resolved: "success",
        closed: "secondary",
    };

    const priorityColors: Record<string, "primary" | "info" | "success" | "danger" | "warning" | "secondary"> = {
        high: "danger",
        medium: "warning",
        low: "info",
    };

    const statusTransitions: Record<StatusType, StatusType[]> = {
        open: ["in_progress"],
        in_progress: ["resolved", "closed"],
        resolved: ["closed"],
        closed: [],
    };

    const getPriorityIcon = (priority: string) => {
        const icons: Record<string, string> = {
            high: '🔴',
            medium: '🟡',
            low: '🟢'
        };
        return icons[priority] || '🟡';
    };

    const getSupportIcon = (type: string) => {
        const icons: Record<string, string> = {
            call_back: '📞',
            whatsapp: '💬',
            in_person_meeting: '👤'
        };
        return icons[type] || '📌';
    };

    const getActionIcon = (action: string) => {
        const icons: Record<string, string> = {
            created: '🟢',
            assigned: '🔵',
            in_progress: '🟡',
            resolved: '✅',
            closed: '🔒',
            reopened: '🔄'
        };
        return icons[action] || '📌';
    };

    const getActionColor = (action: string) => {
        const colors: Record<string, string> = {
            created: 'text-green-600',
            assigned: 'text-blue-600',
            in_progress: 'text-yellow-600',
            resolved: 'text-green-700',
            closed: 'text-gray-600',
            reopened: 'text-purple-600'
        };
        return colors[action] || 'text-gray-500';
    };

    const formatDate = (value?: string | Date) => {
        if (!value) return '';
        return new Date(value).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    // Handle assign staff from modal
    const handleAssignStaff = (ticketId: number) => {
        setAssignTicketId(ticketId);
        setShowAssignModal(true);
    };

    // Handle staff assigned successfully
    const handleStaffAssigned = () => {
        fetchTickets();
        fetchDashboardStats();
        if (selectedTicket) {
            fetchTicketDetails(selectedTicket.id);
        }
    };

    // Mini Dashboard Component
    const MiniDashboardComponent = () => (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-4">
            <div
                onClick={() => handleDashboardFilter('all', '')}
                className={`p-4 rounded-xl border flex items-start gap-4 cursor-pointer transition-all ${
                    activeFilter === 'all'
                        ? 'bg-primary/10 border-primary shadow-md'
                        : 'bg-white border-gray-200 hover:shadow-md'
                }`}
            >
                <div className="p-3 rounded-lg bg-pink-100 text-primary">
                    <IconTicket className="w-5 h-5" />
                </div>
                <div>
                    <div className="text-sm text-gray-800">Total Tickets</div>
                    <div className="text-xl font-semibold">{dashboardStats.total}</div>
                </div>
            </div>

            <div
                onClick={() => handleDashboardFilter('open', 'open')}
                className={`p-4 rounded-xl border flex items-start gap-4 cursor-pointer transition-all ${
                    activeFilter === 'open'
                        ? 'bg-blue-50 border-blue-500 shadow-md'
                        : 'bg-white border-gray-200 hover:shadow-md'
                }`}
            >
                <div className="p-3 rounded-lg bg-blue-100 text-blue-600">
                    <IconCaretUp className="w-5 h-5" />
                </div>
                <div>
                    <div className="text-sm text-gray-800">Open</div>
                    <div className="text-xl font-semibold">{dashboardStats.open}</div>
                </div>
            </div>

            <div
                onClick={() => handleDashboardFilter('in_progress', 'in_progress')}
                className={`p-4 rounded-xl border flex items-start gap-4 cursor-pointer transition-all ${
                    activeFilter === 'in_progress'
                        ? 'bg-yellow-50 border-yellow-500 shadow-md'
                        : 'bg-white border-gray-200 hover:shadow-md'
                }`}
            >
                <div className="p-3 rounded-lg bg-yellow-100 text-yellow-600">
                    <IconLoader className="w-5 h-5" />
                </div>
                <div>
                    <div className="text-sm text-gray-800">In Progress</div>
                    <div className="text-xl font-semibold">{dashboardStats.in_progress}</div>
                </div>
            </div>

            <div
                onClick={() => handleDashboardFilter('resolved', 'resolved')}
                className={`p-4 rounded-xl border flex items-start gap-4 cursor-pointer transition-all ${
                    activeFilter === 'resolved'
                        ? 'bg-green-50 border-green-500 shadow-md'
                        : 'bg-white border-gray-200 hover:shadow-md'
                }`}
            >
                <div className="p-3 rounded-lg bg-green-100 text-green-600">
                    <IconTickCircle className="w-5 h-5" />
                </div>
                <div>
                    <div className="text-sm text-gray-800">Resolved</div>
                    <div className="text-xl font-semibold">{dashboardStats.resolved}</div>
                </div>
            </div>

            <div
                onClick={() => handleDashboardFilter('closed', 'closed')}
                className={`p-4 rounded-xl border flex items-start gap-4 cursor-pointer transition-all ${
                    activeFilter === 'closed'
                        ? 'bg-gray-50 border-gray-500 shadow-md'
                        : 'bg-white border-gray-200 hover:shadow-md'
                }`}
            >
                <div className="p-3 rounded-lg bg-gray-100 text-gray-600">
                    <IconClock className="w-5 h-5" />
                </div>
                <div>
                    <div className="text-sm text-gray-800">Closed</div>
                    <div className="text-xl font-semibold">{dashboardStats.closed}</div>
                </div>
            </div>
        </div>
    );

    // Custom Table Component
    const CustomTable = () => (
        <div className="overflow-x-auto">
            <table className="w-full">
                <thead className="bg-gray-50 border-b">
                    <tr>
                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Ticket</th>
                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Student</th>
                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Category</th>
                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Priority</th>
                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Support</th>
                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Assigned To</th>
                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Created</th>
                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Status</th>
                    </tr>
                </thead>
                <tbody>
                    {tickets.map((row) => {
                        const hasAssignedStaff = !!row.assigned_staff;
                        const availableStatuses = statusTransitions[row.status];

                        return (
                            <tr
                                key={row.id}
                                className="border-b hover:bg-gray-50 transition-colors cursor-pointer"
                                onClick={() => fetchTicketDetails(row.id)}
                            >
                                <td className="px-4 py-3">
                                    <div className="flex items-start flex-col">
                                        <div className="text-md text-gray-900 truncate max-w-[100px]" title={row.description}>
                                            #{row.id} - {row.description?.substring(0, 30)}...
                                        </div>
                                    </div>
                                </td>
                                <td className="px-4 py-3">
                                    <div className="flex items-start flex-col">
                                        <div className="text-sm font-medium">{row.student?.name || 'N/A'}</div>
                                        <div className="text-xs text-gray-500">{row.student?.std_id || row.student?.mobile || 'N/A'}</div>
                                    </div>
                                </td>
                                <td className="px-4 py-3">
                                    <div className="text-sm">{row.category?.name || 'N/A'}</div>
                                </td>
                                <td className="px-4 py-3">
                                    <Badge
                                        color={priorityColors[row.priority_level]}
                                        variant="outline"
                                        className="text-xs flex items-center gap-1"
                                        rounded
                                    >
                                        {getPriorityIcon(row.priority_level)} {row.priority_label || row.priority_level}
                                    </Badge>
                                </td>
                                <td className="px-4 py-3">
                                    <div className="text-sm flex items-center gap-1">
                                        {getSupportIcon(row.support_type)} {row.support_type_label || row.support_type}
                                    </div>
                                </td>
                                <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                                    {row.assigned_staff?.name ? (
                                        <Badge color="primary" variant="outline" className="text-xs">
                                            {row.assigned_staff.name}
                                        </Badge>
                                    ) : (
                                        <button
                                            onClick={() => handleAssignStaff(row.id)}
                                            className="text-primary hover:underline text-xs"
                                        >
                                            Assign Staff
                                        </button>
                                    )}
                                </td>
                                <td className="px-4 py-3">
                                    <div className="text-sm">{formatDate(row.created_at)}</div>
                                </td>
                                <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                                    {availableStatuses.length === 0 ? (
                                        <Badge
                                            color={statusColors[row.status]}
                                            variant="outline"
                                            className="text-xs"
                                            rounded
                                        >
                                            {row.status_label || row.status}
                                        </Badge>
                                    ) : (
                                        <div className="relative">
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
                                                        {row.status_label || row.status}
                                                        <IconCaretDown />
                                                    </Badge>
                                                }
                                            >
                                                <ul className="text-dark !py-0 text-xs">
                                                    {availableStatuses.map((item) => {
                                                        // Check if this status change requires staff assignment
                                                        const requiresStaff = item === 'resolved' || item === 'closed';
                                                        const isDisabled = requiresStaff && !hasAssignedStaff;

                                                        return (
                                                            <li
                                                                key={item}
                                                                className={`cursor-pointer px-2 py-1 hover:bg-gray-100 ${
                                                                    isDisabled ? 'opacity-50 cursor-not-allowed' : ''
                                                                }`}
                                                                onMouseDown={(e) => {
                                                                    e.preventDefault();
                                                                    if (!isDisabled) {
                                                                        handleStatusChange(row.id, item, hasAssignedStaff);
                                                                    } else {
                                                                        toast.warning(
                                                                            'Please assign a staff member before resolving or closing this ticket'
                                                                        );
                                                                    }
                                                                }}
                                                                title={isDisabled ? 'Staff assignment required' : ''}
                                                            >
                                                                <div className="flex items-center justify-between">
                                                                    <Badge
                                                                        color={statusColors[item]}
                                                                        variant="outline"
                                                                        className="text-xs w-full justify-start"
                                                                        rounded
                                                                    >
                                                                        {item.replace('_', ' ')}
                                                                    </Badge>
                                                                    {isDisabled && (
                                                                        <IconInfoCircle className="w-3 h-3 text-gray-400 ml-1" />
                                                                    )}
                                                                </div>
                                                            </li>
                                                        );
                                                    })}
                                                </ul>
                                            </Dropdown>
                                        </div>
                                    )}
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );

    // Table Skeleton Loader
    const TableSkeleton = () => (
        <tr className="animate-pulse border-b">
            <td className="px-4 py-3">
                <div className="h-4 w-16 bg-gray-200 rounded mb-2"></div>
                <div className="h-3 w-24 bg-gray-200 rounded"></div>
            </td>
            <td className="px-4 py-3">
                <div className="h-4 w-24 bg-gray-200 rounded mb-1"></div>
                <div className="h-3 w-16 bg-gray-200 rounded"></div>
            </td>
            <td className="px-4 py-3">
                <div className="h-4 w-20 bg-gray-200 rounded"></div>
            </td>
            <td className="px-4 py-3">
                <div className="h-5 w-16 bg-gray-200 rounded"></div>
            </td>
            <td className="px-4 py-3">
                <div className="h-4 w-20 bg-gray-200 rounded"></div>
            </td>
            <td className="px-4 py-3">
                <div className="h-4 w-24 bg-gray-200 rounded"></div>
            </td>
            <td className="px-4 py-3">
                <div className="h-4 w-24 bg-gray-200 rounded"></div>
            </td>
            <td className="px-4 py-3">
                <div className="h-5 w-20 bg-gray-200 rounded"></div>
            </td>
        </tr>
    );

    // Custom Pagination Component
    const PaginationComponent = () => {
        const pages = [];
        const maxVisible = 5;
        let startPage = Math.max(1, pagination.current_page - Math.floor(maxVisible / 2));
        let endPage = Math.min(pagination.last_page, startPage + maxVisible - 1);

        if (endPage - startPage + 1 < maxVisible) {
            startPage = Math.max(1, endPage - maxVisible + 1);
        }

        for (let i = startPage; i <= endPage; i++) {
            pages.push(i);
        }

        return (
            <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mt-6 pt-4 border-t">
                <div className="text-sm text-gray-600 flex items-center gap-3">
                    <span>
                        Showing {((pagination.current_page - 1) * pagination.per_page) + 1} to{' '}
                        {Math.min(pagination.current_page * pagination.per_page, pagination.total)} of{' '}
                        {pagination.total} entries
                    </span>
                    <select
                        value={perPage}
                        onChange={handlePerPageChange}
                        className="px-2 py-1 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary"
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
                        className="w-8 h-8 flex items-center justify-center border rounded-full disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
                    >
                        <IconChevronLeft className="w-4 h-4" />
                    </button>
                    <div className="flex gap-1">
                        {pages.map((pageNum) => (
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
                        ))}
                    </div>
                    <button
                        onClick={() => handlePageChange(pagination.current_page + 1)}
                        disabled={pagination.current_page === pagination.last_page}
                        className="w-8 h-8 flex items-center justify-center border rounded-full hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <IconChevronRight className="w-4 h-4" />
                    </button>
                </div>
            </div>
        );
    };

    // Clear all filters
    const clearFilters = () => {
        setSearch('');
        setStatusFilter('');
        setPriorityFilter('');
        setActiveFilter('all');
        setPagination(prev => ({ ...prev, current_page: 1 }));
    };

    return (
        <>
            <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                <ul className="flex space-x-2 items-center">
                    <li>
                        <Link to="/student_tickets" className="text-primary text-lg hover:underline">
                            Student Tickets
                        </Link>
                    </li>
                </ul>
            </div>

            <div className="pt-4">
                <div className="p-4 rounded-xl shadow-md bg-white w-full max-w-full overflow-hidden">
                    <div className="grid grid-cols-12">
                        <div className="col-span-12">
                            <MiniDashboardComponent />
                        </div>

                        {/* Priority Cards */}
                        {dashboardStats.by_priority && (
                            <div className="col-span-12 mt-2 mb-4">
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                    <div className="p-3 rounded-xl bg-red-50 border border-red-200">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <div className="text-sm text-gray-600">High Priority</div>
                                                <div className="text-xl font-semibold text-red-600">
                                                    {dashboardStats.by_priority.high}
                                                </div>
                                            </div>
                                            <span className="text-2xl">🔴</span>
                                        </div>
                                    </div>
                                    <div className="p-3 rounded-xl bg-yellow-50 border border-yellow-200">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <div className="text-sm text-gray-600">Medium Priority</div>
                                                <div className="text-xl font-semibold text-yellow-600">
                                                    {dashboardStats.by_priority.medium}
                                                </div>
                                            </div>
                                            <span className="text-2xl">🟡</span>
                                        </div>
                                    </div>
                                    <div className="p-3 rounded-xl bg-green-50 border border-green-200">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <div className="text-sm text-gray-600">Low Priority</div>
                                                <div className="text-xl font-semibold text-green-600">
                                                    {dashboardStats.by_priority.low}
                                                </div>
                                            </div>
                                            <span className="text-2xl">🟢</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Filters */}
                        <div className="col-span-12 mt-4 mb-4">
                            <div className="flex flex-wrap gap-4 items-center justify-between">
                                <div className="flex gap-2 flex-wrap">
                                    <select
                                        value={statusFilter}
                                        onChange={(e) => setStatusFilter(e.target.value)}
                                        className="px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                                    >
                                        <option value="">All Status</option>
                                        <option value="open">🟡 Open</option>
                                        <option value="in_progress">🔄 In Progress</option>
                                        <option value="resolved">✅ Resolved</option>
                                        <option value="closed">🔒 Closed</option>
                                    </select>

                                    <select
                                        value={priorityFilter}
                                        onChange={(e) => setPriorityFilter(e.target.value)}
                                        className="px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                                    >
                                        <option value="">All Priority</option>
                                        <option value="high">🔴 High</option>
                                        <option value="medium">🟡 Medium</option>
                                        <option value="low">🟢 Low</option>
                                    </select>

                                    {(statusFilter || priorityFilter || search) && (
                                        <button
                                            onClick={clearFilters}
                                            className="px-3 py-2 text-sm text-red-600 hover:text-red-700 border border-red-300 rounded-md hover:bg-red-50 transition-colors"
                                        >
                                            ✖ Clear Filters
                                        </button>
                                    )}
                                </div>

                                <div className="relative">
                                    <input
                                        type="text"
                                        placeholder="Search tickets..."
                                        value={search}
                                        onChange={handleSearch}
                                        className="px-4 py-2 pl-10 border rounded-md w-64 focus:outline-none focus:ring-2 focus:ring-primary"
                                    />
                                    <svg
                                        className="absolute left-3 top-2.5 w-4 h-4 text-gray-400"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                                        />
                                    </svg>
                                </div>
                            </div>
                        </div>

                        {/* Custom Table */}
                        <div className="col-span-12">
                            {loading ? (
                                <table className="w-full">
                                    <tbody>
                                        {[...Array(5)].map((_, index) => (
                                            <TableSkeleton key={index} />
                                        ))}
                                    </tbody>
                                </table>
                            ) : (
                                <CustomTable />
                            )}
                        </div>

                        {/* Custom Pagination */}
                        {!loading && tickets.length > 0 && (
                            <div className="col-span-12">
                                <PaginationComponent />
                            </div>
                        )}

                        {/* No Data Message */}
                        {!loading && tickets.length === 0 && (
                            <div className="col-span-12 text-center py-8">
                                <div className="text-6xl mb-4">📭</div>
                                <p className="text-gray-500 text-lg">No tickets found</p>
                                <p className="text-gray-400 text-sm mt-1">Try adjusting your filters</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Modals */}
            <TicketProfileModal
                selectedTicket={selectedTicket}
                activityLogs={activityLogs}
                showModal={showTicketModal}
                loading={loadingTicketDetails}
                onClose={() => {
                    setShowTicketModal(false);
                    setSelectedTicket(null);
                    setActivityLogs([]);
                }}
                onAssignStaff={handleAssignStaff}
                statusColors={statusColors}
                priorityColors={priorityColors}
                getPriorityIcon={getPriorityIcon}
                getSupportIcon={getSupportIcon}
                getActionIcon={getActionIcon}
                getActionColor={getActionColor}
                formatDate={formatDate}
            />

            <AssignStaffModal
                showModal={showAssignModal}
                ticketId={assignTicketId}
                onClose={() => {
                    setShowAssignModal(false);
                    setAssignTicketId(null);
                }}
                onAssign={handleStaffAssigned}
            />
        </>
    );
}

export default StudentTicketManagement;
