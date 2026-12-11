import Button from "../../components/Buttons";
import { Link } from "react-router-dom";
import IconPlus from "../../components/Icon/IconPlus";
import { useState, useEffect } from "react";
import Tabs from "../../components/Tabs";
import { useNavigate } from "react-router-dom";
import Dropdown from "../../components/Dropdown";
import Badge from "../../components/Badge";
import IconCaretDown from "../../components/Icon/IconCaretDown";
import AssignTicket from "../../modals/manage_inventory/manage_ticket/AssignTicket";
import Avatar from "../../components/Avatar";
import user from '../../assets/images/auth/user.png';
import IconBox from "../../components/Icon/IconBox";
import IconTickCircle from "../../components/Icon/IconTickCircle";
import IconLoader from "../../components/Icon/IconLoader";
import IconAssign from "../../components/Icon/IconAssign";
import IconCaretUp from "../../components/Icon/IconCaretUp";
import IconChevronLeft from "../../components/Icon/IconChevronLeft";
import IconChevronRight from "../../components/Icon/IconChevronRight";
import api from '../../api/axios';
import { toast } from 'react-toastify';
import config from '../../config';
type StatusType = "Raised" | "Assigned" | "Inprogress" | "Resolved";

type AssetRow = {
    id: string;
    staff_name?: string;
    asset?: string;
    ticket: string;
    reason: string;
    date: string;
    assigned_to?: string;
    staff_pic?: string;
    assigned_by?: string;
    department?: string;
    avatar?: any;
    status: StatusType;
    ticket_name?: string;
    type?: string;
    created_by?: string;
    created_at?: string;
}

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
    raised: number;
    assigned: number;
    inprogress: number;
    resolved: number;
}

function ManageTickets() {
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(true);
    const [tickets, setTickets] = useState<AssetRow[]>([]);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('');
    const [categoryFilter, setCategoryFilter] = useState<string>('');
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
        raised: 0,
        assigned: 0,
        inprogress: 0,
        resolved: 0
    });
    const [statusModalOpen, setStatusModalOpen] = useState(false);
    const [selectedRow, setSelectedRow] = useState<AssetRow | null>(null);

    const navigate = useNavigate();

    // const tabData = [
    //     { id: 'Stock', label: 'Stock', path: '/manage_inventory' },
    //     { id: 'Stock In / Out', label: 'Stock In / Out', path: '/manage_stock_in_out' },
    //     { id: 'Assets', label: 'Assets', path: '/manage_inventory_asset' },
    //     { id: 'Tickets', label: 'Tickets', path: '/manage_tickets' },
    //     { id: 'Task', label: 'Task', path: '/manage_task' },
    // ];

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
            if (categoryFilter) params.category = categoryFilter;

            const response = await api.get('/tickets/list', { params });

            if (response.data.status === 200) {
                const { data } = response.data;
                setTickets(data.items);
                setPagination({
                    current_page: data.current_page,
                    last_page: data.last_page,
                    per_page: data.per_page,
                    total: data.total,
                    next_page_url: data.next_page_url,
                    prev_page_url: data.prev_page_url
                });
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
            const response = await api.get('/tickets/stats');
            if (response.data.status === 200) {
                setDashboardStats(response.data.data);
            }
        } catch (error) {
            console.error('Error fetching stats:', error);
        }
    };

    useEffect(() => {
        fetchTickets();
    }, [pagination.current_page, perPage, statusFilter, categoryFilter]);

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

    const handleStatusChange = async (id: string, newStatus: StatusType) => {
        if (newStatus === "Assigned") {
            const row = tickets.find((item) => item.id === id);
            setSelectedRow(row || null);
            setStatusModalOpen(true);
            return;
        }

        try {
            const response = await api.put(`/tickets/${id}/status`, { status: newStatus });
            if (response.data.status === 200) {
                toast.success(`Ticket status updated to ${newStatus}`);
                fetchTickets();
                fetchDashboardStats(); // Refresh stats
            }
        } catch (error) {
            console.error('Error updating status:', error);
            toast.error('Failed to update ticket status');
        }
    };

    const handleAssignSubmit = async (data: any) => {
        try {
            const response = await api.post(`/tickets/${selectedRow?.id}/assign`, {
                staff_id: data.staff_id,
                department: data.department_id
            });

            if (response.data.status === 200) {
                toast.success('Ticket assigned successfully');
                setStatusModalOpen(false);
                fetchTickets();
                fetchDashboardStats(); // Refresh stats
            }
        } catch (error) {
            console.error('Error assigning ticket:', error);
            toast.error('Failed to assign ticket');
        }
    };

    const statusColors: Record<StatusType, "primary" | "info" | "success" | "danger" | "warning" | "secondary"> = {
        Raised: "info",
        Assigned: "danger",
        Inprogress: "warning",
        Resolved: "success",
    };

    const statusTransitions: Record<StatusType, StatusType[]> = {
        Raised: ["Assigned"],
        Assigned: ["Inprogress", "Resolved"],
        Inprogress: ["Resolved"],
        Resolved: [],
    };

    const statusList: StatusType[] = ["Raised", "Assigned", "Inprogress", "Resolved"];
    const storageBaseUrl = config.storageUrl; // e.g., "http://192.168.3.100:8009/storage/"


        // Helper function to get the full image URL
        const getImageUrl = (imagePath: string | null): string => {
            if (!imagePath) return user; // Return default user image

            // If it's already a full URL (http/https), return as is
            if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
                return imagePath;
            }

            // If it's a relative path, prepend storage URL
            return `${storageBaseUrl}/${imagePath}`;
        };

    // Mini Dashboard Component with click handlers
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
                    <IconBox className="w-5 h-5" />
                </div>
                <div>
                    <div className="text-sm text-gray-800">Total Tickets</div>
                    <div className="text-xl font-semibold">{dashboardStats.total}</div>
                </div>
            </div>

            <div
                onClick={() => handleDashboardFilter('raised', 'Raised')}
                className={`p-4 rounded-xl border flex items-start gap-4 cursor-pointer transition-all ${
                    activeFilter === 'raised'
                        ? 'bg-blue-50 border-blue-500 shadow-md'
                        : 'bg-white border-gray-200 hover:shadow-md'
                }`}
            >
                <div className="p-3 rounded-lg bg-blue-100 text-blue-600">
                    <IconCaretUp className="w-5 h-5" />
                </div>
                <div>
                    <div className="text-sm text-gray-800">Raised</div>
                    <div className="text-xl font-semibold">{dashboardStats.raised}</div>
                </div>
            </div>

            <div
                onClick={() => handleDashboardFilter('assigned', 'Assigned')}
                className={`p-4 rounded-xl border flex items-start gap-4 cursor-pointer transition-all ${
                    activeFilter === 'assigned'
                        ? 'bg-red-50 border-red-500 shadow-md'
                        : 'bg-white border-gray-200 hover:shadow-md'
                }`}
            >
                <div className="p-3 rounded-lg bg-red-100 text-red-600">
                    <IconAssign className="w-5 h-5" />
                </div>
                <div>
                    <div className="text-sm text-gray-800">Assigned</div>
                    <div className="text-xl font-semibold">{dashboardStats.assigned}</div>
                </div>
            </div>

            <div
                onClick={() => handleDashboardFilter('inprogress', 'Inprogress')}
                className={`p-4 rounded-xl border flex items-start gap-4 cursor-pointer transition-all ${
                    activeFilter === 'inprogress'
                        ? 'bg-yellow-50 border-yellow-500 shadow-md'
                        : 'bg-white border-gray-200 hover:shadow-md'
                }`}
            >
                <div className="p-3 rounded-lg bg-yellow-100 text-yellow-600">
                    <IconLoader className="w-5 h-5" />
                </div>
                <div>
                    <div className="text-sm text-gray-800">In Progress</div>
                    <div className="text-xl font-semibold">{dashboardStats.inprogress}</div>
                </div>
            </div>

            <div
                onClick={() => handleDashboardFilter('resolved', 'Resolved')}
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
        </div>
    );
    const formatDate = (value?: string | Date) => {
        if (!value) return '';
        return new Date(value).toISOString().split('T')[0];
    };
    // Custom Table Component
    const CustomTable = () => (
        <div className="overflow-x-auto">
            <table className="w-full">
                <thead className="bg-gray-50 border-b">
                    <tr>
                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Ticket</th>
                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Assets / Staff</th>
                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Reason</th>
                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Date</th>
                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Assigned To</th>
                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Status</th>
                    </tr>
                </thead>
                <tbody>
                    {tickets.map((row) => (
                        <tr key={row.id} className="border-b hover:bg-gray-50 transition-colors">
                            <td className="px-4 py-3">
                                <div className="flex items-start flex-col">
                                    <div className="font-semibold text-sm">{row.ticket_name || row.ticket}</div>
                                    {/* <div className="text-xs text-gray-500">{row.type}</div> */}
                                </div>
                            </td>
                            <td className="px-4 py-3">
                                <div className="flex items-start flex-col">
                                    {row.asset ?
                                        <div className="text-sm">{row.asset}</div> :
                                        <div className="text-sm">{row.staff_name || 'N/A'}</div>
                                    }
                                </div>
                            </td>
                            <td className="px-4 py-3">
                                <div className="text-sm max-w-xs truncate" title={row.reason}>
                                    {row.reason}
                                </div>
                            </td>
                            <td className="px-4 py-3">
                                <div className="font-semibold text-sm">
                                    {formatDate(row.created_at || row.date)}
                                </div>
                            </td>
                            <td className="px-4 py-3">
                                {!row.assigned_to ?
                                    <i className="text-gray-400">Not Yet Assigned</i> :
                                    <div className="flex items-center gap-2">
                                        <Avatar  src={getImageUrl(row.staff_pic ?? null)} size="md" />
                                        <div>
                                            <div className="text-sm">{row.assigned_to}</div>
                                        </div>
                                    </div>
                                }
                            </td>
                            <td className="px-4 py-3">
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
                                                {row.status}
                                            </Badge>
                                        );
                                    }

                                    return (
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
                                                        {row.status}
                                                        <IconCaretDown />
                                                    </Badge>
                                                }
                                            >
                                                <ul className="text-dark !py-0 text-xs">
                                                    {availableStatuses.map((item) => (
                                                        <li
                                                            key={item}
                                                            className="cursor-pointer px-2 py-1 hover:bg-gray-100"
                                                            onMouseDown={(e) => {
                                                                e.preventDefault();
                                                                handleStatusChange(row.id, item);
                                                            }}
                                                        >
                                                            <Badge
                                                                color={statusColors[item]}
                                                                variant="outline"
                                                                className="text-xs w-full justify-start"
                                                                rounded
                                                            >
                                                                {item}
                                                            </Badge>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </Dropdown>
                                        </div>
                                    );
                                })()}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );

    // Table Skeleton Loader
    const TableSkeleton = () => (
        <tr className="animate-pulse border-b">
            <td className="px-4 py-3">
                <div className="h-4 w-32 bg-gray-200 rounded mb-2"></div>
                <div className="h-3 w-24 bg-gray-200 rounded"></div>
            </td>
            <td className="px-4 py-3">
                <div className="h-4 w-20 bg-gray-200 rounded"></div>
            </td>
            <td className="px-4 py-3">
                <div className="h-4 w-48 bg-gray-200 rounded"></div>
            </td>
            <td className="px-4 py-3">
                <div className="h-4 w-24 bg-gray-200 rounded"></div>
            </td>
            <td className="px-4 py-3">
                <div className="h-4 w-28 bg-gray-200 rounded"></div>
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
        setCategoryFilter('');
        setActiveFilter('all');
        setPagination(prev => ({ ...prev, current_page: 1 }));
    };

    return (
        <>
            <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                <ul className="flex space-x-2 items-center">
                    <li>
                        <Link to="/manage_inventory" className="text-primary text-lg hover:underline">
                            Inventory Management
                        </Link>
                    </li>
                </ul>
            </div>

            {/* <Tabs
                tabs={tabData}
                defaultTab="Tickets"
                onChange={(tabId) => {
                    const selectedTab = tabData.find(t => t.id === tabId);
                    if (selectedTab?.path) {
                        navigate(selectedTab.path);
                    }
                }}
            /> */}

            <div className="pt-4">
                <div className="p-4 rounded-xl shadow-md bg-white w-full max-w-full overflow-hidden">
                    <div className="grid grid-cols-12">
                        <div className="col-span-12">
                            <MiniDashboardComponent />
                        </div>

                        {/* Filters */}
                        <div className="col-span-12 mt-4 mb-4">
                            <div className="flex flex-wrap gap-4 items-center justify-between">
                                <div className="flex gap-2 flex-wrap">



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
                                <p className="text-gray-500">No tickets found</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <AssignTicket
                open={statusModalOpen}
                onClose={() => setStatusModalOpen(false)}
                onSave={handleAssignSubmit}
                data={selectedRow}
            />
        </>
    );
}

export default ManageTickets;
