import { useEffect, useState, useCallback } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { setPageTitle } from "../../../store/themeConfigSlice";
import { Link } from "react-router-dom";
import IconIncoming from "../../../components/Icon/IconIncoming";
import IconReject from "../../../components/Icon//IconReject";
import IconOutgoing from "../../../components/Icon/IconOutgoing";
import IconNotAnswer from "../../../components/Icon/IconNotAnswer";
import IconMissed from "../../../components/Icon/IconMissed";
import IconCall from "../../../components/Icon/IconCall";
import Accordian from "../../../components/Accordian";
import IconClock from "../../../components/Icon/IconClock";
import IconMenuBuilding from "../../../components/Icon/Menu/IconMenuBuilding";
import IconChevronLeft from "../../../components/Icon/IconChevronLeft";
import IconChevronRight from "../../../components/Icon/IconChevronRight";
import IconFilter from "../../../components/Icon/IconFilter";
import IconX from "../../../components/Icon/IconX";
import api from '../../../api/axios';
import { toast } from 'react-toastify';

interface CallLog {
    id: string;
    lead_id: string;
    lead_name: string;
    lead_mobile: string;
    call_date: string;
    call_duration: string;
    call_type: string;
    status: number;
    call_number: string;
    staff_name?: string;
    department_id?: number;
    department_name?: string;
}

interface DashboardStats {
    total: number;
    outgoing: number;
    incoming: number;
    missed: number;
    rejected: number;
    not_answered: number;
}

interface PaginationData {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    next_page: string | null;
    prev_page: string | null;
}

interface Department {
    id: number;
    name: string;
    staff: StaffMember[];
}

interface StaffMember {
    id: number;
    staff_name: string;
}

function CallLog() {
    const dispatch = useDispatch();

    useEffect(() => {
        dispatch(setPageTitle('Call Log'));
    }, [dispatch]);

    // State variables
    const [callLogs, setCallLogs] = useState<CallLog[]>([]);
    const [dashboardStats, setDashboardStats] = useState<DashboardStats>({
        total: 0,
        outgoing: 0,
        incoming: 0,
        missed: 0,
        rejected: 0,
        not_answered: 0
    });
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [perPage, setPerPage] = useState(25);
    const [pagination, setPagination] = useState<PaginationData>({
        current_page: 1,
        last_page: 1,
        per_page: 25,
        total: 0,
        next_page: null,
        prev_page: null
    });
    const [callTypeFilter, setCallTypeFilter] = useState<string>("all");
    const [selectedCall, setSelectedCall] = useState<CallLog | null>(null);
    const [previousCalls, setPreviousCalls] = useState<any[]>([]);
    const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout | null>(null);
    const [showFilters, setShowFilters] = useState(false);

    // ==========================================
    // NEW: Department and Staff States
    // ==========================================
    const [departments, setDepartments] = useState<Department[]>([]);
    const [staffList, setStaffList] = useState<StaffMember[]>([]);
    const [filteredStaff, setFilteredStaff] = useState<StaffMember[]>([]);

    const [filters, setFilters] = useState({
        department_id: '',
        staff_id: '',
        date_from: '',
        date_to: '',
    });

    // ==========================================
    // NEW: Fetch Departments and Staff
    // ==========================================
    const fetchDepartmentsAndStaff = async () => {
        try {
            const response = await api.get('/tasks/departments-with-staff');
            if (response.data.status === 200) {
                setDepartments(response.data.data);
                const allStaff = response.data.data.flatMap((dept: any) => dept.staff || []);
                setStaffList(allStaff);
                setFilteredStaff(allStaff);
            }
        } catch (error) {
            console.error('Error fetching departments:', error);
        }
    };

    // ==========================================
    // NEW: Handle Department Change - Filter Staff
    // ==========================================
    const handleDepartmentChange = (departmentId: string) => {
        setFilters(prev => ({ ...prev, department_id: departmentId, staff_id: '' }));

        if (departmentId) {
            const selectedDept = departments.find(d => d.id.toString() === departmentId);
            setFilteredStaff(selectedDept?.staff || []);
        } else {
            setFilteredStaff(staffList);
        }
    };

    // Fetch call logs from API
    const fetchCallLogs = useCallback(async () => {
        setLoading(true);
        try {
            const params: any = {
                page: pagination.current_page,
                per_page: perPage,
            };

            if (search) {
                params.search = search;
            }

            if (callTypeFilter !== "all") {
                params.call_type = callTypeFilter;
            }

            // ==========================================
            // NEW: Add filters to params
            // ==========================================
            if (filters.department_id) {
                params.department_id = filters.department_id;
            }
            if (filters.staff_id) {
                params.staff_id = filters.staff_id;
            }
            if (filters.date_from) {
                params.date_from = filters.date_from;
            }
            if (filters.date_to) {
                params.date_to = filters.date_to;
            }

            const response = await api.get('/lead/call-log/list', { params });

            if (response.data.status === 200) {
                setCallLogs(response.data.data.leads);
                setDashboardStats(response.data.data.dashboard);
                setPagination({
                    current_page: response.data.data.current_page,
                    last_page: response.data.data.last_page,
                    per_page: response.data.data.per_page,
                    total: response.data.data.total,
                    next_page: response.data.data.next_page,
                    prev_page: response.data.data.prev_page
                });
            }
        } catch (error) {
            console.error("Error fetching call logs:", error);
            toast.error("Failed to fetch call logs");
        } finally {
            setLoading(false);
        }
    }, [pagination.current_page, perPage, search, callTypeFilter, filters]);

    // Fetch previous call history for selected lead
    const fetchPreviousCallHistory = useCallback(async (leadId: string) => {
        try {
            const response = await api.get('/lead/call-log/previous', {
                params: { lead_id: leadId, limit: 5 }
            });
            if (response.data.status === 200) {
                setPreviousCalls(response.data.data);
            }
        } catch (error) {
            console.error("Error fetching previous calls:", error);
        }
    }, []);

    useEffect(() => {
        fetchCallLogs();
        fetchDepartmentsAndStaff();
    }, [fetchCallLogs]);

    // Handle view call details
    const handleViewCallDetails = (call: CallLog) => {
        setSelectedCall(call);
        if (call.lead_id) {
            fetchPreviousCallHistory(call.lead_id);
        }
    };

    // Handle page change
    const handlePageChange = (page: number) => {
        setPagination(prev => ({ ...prev, current_page: page }));
    };

    // Handle per page change
    const handlePerPageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const newPerPage = Number(e.target.value);
        setPerPage(newPerPage);
        setPagination(prev => ({ ...prev, current_page: 1, per_page: newPerPage }));
    };

    // Handle search with debounce
    const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setSearch(value);
        setPagination(prev => ({ ...prev, current_page: 1 }));

        if (searchTimeout) {
            clearTimeout(searchTimeout);
        }

        const timeout = setTimeout(() => {
            // Search will trigger via useEffect
        }, 500);
        setSearchTimeout(timeout);
    };

    // Handle call type filter from dashboard clicks
    const handleCallTypeFilter = (type: string) => {
        setCallTypeFilter(type);
        setPagination(prev => ({ ...prev, current_page: 1 }));
        setSelectedCall(null);
        setPreviousCalls([]);
    };

    // ==========================================
    // NEW: Handle filter change
    // ==========================================
    const handleFilterChange = (key: string, value: string) => {
        setFilters(prev => ({ ...prev, [key]: value }));
    };

    // ==========================================
    // NEW: Apply filters
    // ==========================================
    const applyFilters = () => {
        setShowFilters(false);
        setPagination(prev => ({ ...prev, current_page: 1 }));
        fetchCallLogs();
    };

    // ==========================================
    // NEW: Clear filters
    // ==========================================
    const clearFilters = () => {
        setFilters({
            department_id: '',
            staff_id: '',
            date_from: '',
            date_to: '',
        });
        setFilteredStaff(staffList);
        setPagination(prev => ({ ...prev, current_page: 1 }));
        fetchCallLogs();
    };

    // Get call type color class
    const getCallTypeClass = (callType: string) => {
        switch (callType?.toLowerCase()) {
            case "missed":
                return "text-red-500 bg-red-50";
            case "incoming":
                return "text-green-500 bg-green-50";
            case "rejected":
                return "text-orange-500 bg-orange-50";
            case "outgoing":
                return "text-blue-500 bg-blue-50";
            case "not_answered":
                return "text-gray-500 bg-gray-50";
            default:
                return "text-gray-500 bg-gray-50";
        }
    };

    // Get border highlight class for dashboard stats
    const getDashboardBorderClass = (type: string) => {
        if (!selectedCall) return "";
        if (selectedCall.call_type?.toLowerCase() === type.toLowerCase()) {
            return "border-2 border-blue-500 shadow-lg transform scale-105 transition-all duration-200";
        }
        return "";
    };

    // Format call type display
    const formatCallType = (callType: string) => {
        if (!callType) return "Unknown";
        return callType.charAt(0).toUpperCase() + callType.slice(1);
    };

    // Skeleton Loader Component
    const CallLogSkeleton = () => (
        <tr className="animate-pulse border-b">
            <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                    <div>
                        <div className="h-4 w-32 bg-gray-200 rounded mb-2"></div>
                        <div className="h-3 w-40 bg-gray-200 rounded"></div>
                    </div>
                </div>
            </td>
            <td className="px-4 py-3">
                <div className="h-6 w-24 bg-gray-200 rounded"></div>
            </td>
            <td className="px-4 py-3">
                <div className="h-4 w-28 bg-gray-200 rounded"></div>
            </td>
            <td className="px-4 py-3">
                <div className="h-4 w-32 bg-gray-200 rounded mb-2"></div>
                <div className="h-3 w-20 bg-gray-200 rounded"></div>
            </td>
        </tr>
    );

    // Dashboard Stats Skeleton
    const DashboardStatsSkeleton = () => (
        <div className="grid grid-cols-12 gap-4">
            {[...Array(6)].map((_, index) => (
                <div key={index} className="col-span-4">
                    <div className="bg-gray-50 p-3 rounded-md animate-pulse">
                        <div className="flex flex-col items-center gap-1 justify-center">
                            <div className="w-5 h-5 bg-gray-200 rounded-full"></div>
                            <div className="h-3 w-16 bg-gray-200 rounded"></div>
                            <div className="h-6 w-8 bg-gray-200 rounded"></div>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );

    // Contact Details Skeleton
    const ContactDetailsSkeleton = () => (
        <div className="grid grid-cols-12 gap-4 animate-pulse">
            <div className="col-span-12">
                <div className="h-4 w-32 bg-gray-200 rounded"></div>
            </div>
            <div className="col-span-12">
                <hr className="p-0" />
            </div>
            <div className="col-span-12">
                <div className="grid grid-cols-12">
                    <div className="col-span-2">
                        <div className="bg-gray-200 rounded-md" style={{ width: "40px", height: "40px" }}></div>
                    </div>
                    <div className="col-span-10">
                        <div className="h-4 w-36 bg-gray-200 rounded mb-2"></div>
                        <div className="h-3 w-28 bg-gray-200 rounded"></div>
                    </div>
                </div>
            </div>
            <div className="col-span-6">
                <div className="bg-gray-50 p-3 rounded">
                    <div className="h-3 w-20 bg-gray-200 rounded mb-2"></div>
                    <div className="h-4 w-24 bg-gray-200 rounded"></div>
                </div>
            </div>
            <div className="col-span-6">
                <div className="bg-gray-50 p-3 rounded">
                    <div className="h-3 w-20 bg-gray-200 rounded mb-2"></div>
                    <div className="h-4 w-32 bg-gray-200 rounded"></div>
                </div>
            </div>
        </div>
    );

    return (
        <>
            <ul className="flex space-x-2 items-center">
                <li>
                    <Link to="/manage_call_log" className="text-primary text-lg hover:underline">
                        Call Logs
                    </Link>
                </li>
                <li className="before:content-['/'] ml-2">
                    <span>Lead & Marketing</span>
                </li>
            </ul>

            <div className="grid grid-cols-12 gap-6">
                {/* Main Table Section */}
                <div className="col-span-8">
                    {/* ========================================== */}
                    {/* Search and Filter Bar */}
                    {/* ========================================== */}
                    <div className="flex flex-col sm:flex-row justify-end items-start sm:items-center gap-4 mb-4">
                        <div className="relative w-full">
                            <input
                                type="text"
                                placeholder="Search by name, mobile or number..."
                                value={search}
                                onChange={handleSearch}
                                className="w-full px-4 py-2 pl-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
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
                        <div className="flex gap-2 flex-shrink-0">
                            <button
                                onClick={() => setShowFilters(!showFilters)}
                                className="px-3 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 transition-colors flex items-center gap-2"
                            >
                                <IconFilter className="w-4 h-4" />
                                Filters
                                {(filters.department_id || filters.staff_id || filters.date_from || filters.date_to) && (
                                    <span className="ml-1 px-1.5 py-0.5 bg-primary text-white text-xs rounded-full">
                                        {Object.values(filters).filter(v => v).length}
                                    </span>
                                )}
                            </button>
                            {(filters.department_id || filters.staff_id || filters.date_from || filters.date_to) && (
                                <button
                                    onClick={clearFilters}
                                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 transition-colors flex items-center gap-2"
                                >
                                    <IconX className="w-4 h-4" />
                                    Clear
                                </button>
                            )}
                        </div>
                    </div>

                    {/* ========================================== */}
                    {/* Filter Panel */}
                    {/* ========================================== */}
                    {showFilters && (
                        <div className="mb-4 p-4 bg-gray-50 rounded-lg border">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                {/* Department Filter */}
                                <div>
                                    <label className="block text-sm font-medium mb-1">Department</label>
                                    <select
                                        className="w-full p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-white"
                                        value={filters.department_id}
                                        onChange={(e) => {
                                            const value = e.target.value;
                                            handleFilterChange('department_id', value);
                                            handleDepartmentChange(value);
                                        }}
                                    >
                                        <option value="">All Departments</option>
                                        {departments.map((dept) => (
                                            <option key={dept.id} value={dept.id}>
                                                {dept.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {/* Staff Filter */}
                                <div>
                                    <label className="block text-sm font-medium mb-1">Staff</label>
                                    <select
                                        className="w-full p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-white"
                                        value={filters.staff_id}
                                        onChange={(e) => handleFilterChange('staff_id', e.target.value)}
                                    >
                                        <option value="">All Staff</option>
                                        {filteredStaff.map((staff) => (
                                            <option key={staff.id} value={staff.id}>
                                                {staff.staff_name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {/* Date From */}
                                <div>
                                    <label className="block text-sm font-medium mb-1">Date From</label>
                                    <input
                                        type="date"
                                        className="w-full p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-white"
                                        value={filters.date_from}
                                        onChange={(e) => handleFilterChange('date_from', e.target.value)}
                                    />
                                </div>

                                {/* Date To */}
                                <div>
                                    <label className="block text-sm font-medium mb-1">Date To</label>
                                    <input
                                        type="date"
                                        className="w-full p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-white"
                                        value={filters.date_to}
                                        onChange={(e) => handleFilterChange('date_to', e.target.value)}
                                    />
                                </div>
                            </div>
                            <div className="mt-4 flex justify-end">
                                <button
                                    onClick={applyFilters}
                                    className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors"
                                >
                                    Apply Filters
                                </button>
                            </div>
                        </div>
                    )}

                    <div className="p-4 rounded-xl shadow-md bg-white w-full max-w-full overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Mobile / Lead Name</th>
                                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Call Type</th>
                                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Date & Time</th>
                                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Sales Person / Duration</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loading ? (
                                        <>
                                            <CallLogSkeleton />
                                            <CallLogSkeleton />
                                            <CallLogSkeleton />
                                            <CallLogSkeleton />
                                            <CallLogSkeleton />
                                        </>
                                    ) : callLogs.length === 0 ? (
                                        <tr>
                                            <td colSpan={4} className="text-center py-8 text-gray-500">
                                                No call logs found
                                            </td>
                                        </tr>
                                    ) : (
                                        callLogs.map((call) => (
                                            <tr
                                                key={call.id}
                                                className={`border-b hover:bg-gray-50 cursor-pointer transition-all duration-200 ${
                                                    selectedCall?.id === call.id ? 'bg-blue-50 border-l-4 border-l-blue-500' : ''
                                                }`}
                                                onClick={() => handleViewCallDetails(call)}
                                            >
                                                <td className="px-4 py-3">
                                                    <div>
                                                        <div className="font-semibold text-sm">{call.lead_mobile}</div>
                                                        <div className="text-xs text-gray-500">{call.lead_name}</div>
                                                        {call.department_name && (
                                                            <div className="text-xs text-blue-500 mt-0.5">{call.department_name}</div>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className={`font-medium rounded-sm px-3 w-fit text-sm ${getCallTypeClass(call.call_type)}`}>
                                                        {formatCallType(call.call_type)}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="font-semibold text-sm">{call.call_date}</div>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="font-semibold text-sm">{call.staff_name || "N/A"}</div>
                                                    <div className="text-xs text-gray-500">{call.call_duration}</div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        {!loading && callLogs.length > 0 && (
                            <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mt-6 pt-4 border-t">
                                <div className="text-sm text-gray-600">
                                    Showing {((pagination.current_page - 1) * pagination.per_page) + 1} to{' '}
                                    {Math.min(pagination.current_page * pagination.per_page, pagination.total)} of{' '}
                                    {pagination.total} entries
                                    <select
                                        value={perPage}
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

                                            for (let i = startPage; i <= endPage; i++) {
                                                pages.push(i);
                                            }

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
                                        className="w-8 h-8 flex items-center justify-center border rounded-full hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        <IconChevronRight className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Right Sidebar */}
                <div className="col-span-4">
                    <div className="grid grid-cols-12 gap-6">
                        {/* Contact Details Section */}
                        <div className="col-span-12">
                            <div className="p-4 rounded-xl shadow-md bg-white w-full max-w-full overflow-hidden" style={{ minHeight: "200px" }}>
                                {loading ? (
                                    <ContactDetailsSkeleton />
                                ) : selectedCall ? (
                                    <div className="grid grid-cols-12 gap-4">
                                        <div className="col-span-12">
                                            <label className="text-gray-600 font-semibold">Contact Details</label>
                                        </div>
                                        <div className="col-span-12">
                                            <hr className="p-0" />
                                        </div>
                                        <div className="col-span-12">
                                            <div className="grid grid-cols-12">
                                                <div className="col-span-2 flex items-center justify-start">
                                                    <span className="bg-gray-100 flex items-center justify-center rounded-md" style={{ width: "40px", height: "40px" }}>
                                                        <IconMenuBuilding className="w-5 h-5" />
                                                    </span>
                                                </div>
                                                <div className="col-span-10">
                                                    <div className="flex flex-col items-start justify-start">
                                                        <label className="text-black font-semibold mb-0">{selectedCall.lead_name}</label>
                                                        <label className="text-pink-400 font-semibold mb-0">{selectedCall.lead_mobile}</label>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="col-span-6">
                                            <div className="bg-gray-50 p-2 flex flex-col rounded ps-4">
                                                <label className="text-gray-400 font-semibold mb-0 text-xs">Call Number</label>
                                                <label className="text-black font-semibold mb-0 text-sm">{selectedCall.call_number}</label>
                                            </div>
                                        </div>
                                        <div className="col-span-6">
                                            <div className="bg-gray-50 p-2 flex flex-col rounded ps-4">
                                                <label className="text-gray-400 font-semibold mb-0 text-xs">Sales Person</label>
                                                <label className="text-black font-semibold mb-0 text-sm">{selectedCall.staff_name || "N/A"}</label>
                                            </div>
                                        </div>
                                        <div className="col-span-6">
                                            <div className="bg-gray-50 p-2 flex flex-col rounded ps-4">
                                                <label className="text-gray-400 font-semibold mb-0 text-xs">Date</label>
                                                <label className="text-black font-semibold mb-0 text-sm">{selectedCall.call_date}</label>
                                            </div>
                                        </div>
                                        <div className="col-span-6">
                                            <div className="bg-gray-50 p-2 flex flex-col rounded ps-4">
                                                <label className="text-gray-400 font-semibold mb-0 text-xs">Call Duration</label>
                                                <label className="text-black font-semibold mb-0 text-sm">{selectedCall.call_duration}</label>
                                            </div>
                                        </div>
                                        <div className="col-span-12">
                                            <div className="bg-gray-50 p-2 flex flex-col rounded ps-4">
                                                <label className="text-gray-400 font-semibold mb-0 text-xs">Call Type</label>
                                                <label className={`font-semibold mb-0 text-sm ${getCallTypeClass(selectedCall.call_type)}`}>
                                                    {formatCallType(selectedCall.call_type)}
                                                </label>
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="flex items-center justify-center h-full">
                                        <label className="text-gray-500 text-center">
                                            Click on any Mobile Number or Company Name to view full call details.
                                        </label>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Dashboard Stats Section - Clickable */}
                        <div className="col-span-12">
                            <div className="p-4 rounded-xl shadow-md bg-white w-full max-w-full overflow-hidden" style={{ minHeight: "260px" }}>
                                {loading ? (
                                    <DashboardStatsSkeleton />
                                ) : (
                                    <div className="grid grid-cols-12 gap-4">
                                        <div className="col-span-4">
                                            <div
                                                className={`bg-red-50 p-3 rounded-md transition-all duration-200 cursor-pointer hover:shadow-md ${getDashboardBorderClass("missed")}`}
                                                onClick={() => handleCallTypeFilter("missed")}
                                            >
                                                <div className="flex flex-col items-center gap-1 justify-center">
                                                    <IconMissed className="w-5 h-5 text-red-500" />
                                                    <label className="text-red-500 mb-0 text-sm">Missed</label>
                                                    <label className="text-black text-xl mb-0 font-semibold">{dashboardStats.missed}</label>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="col-span-4">
                                            <div
                                                className={`bg-green-50 p-3 rounded-md transition-all duration-200 cursor-pointer hover:shadow-md ${getDashboardBorderClass("incoming")}`}
                                                onClick={() => handleCallTypeFilter("incoming")}
                                            >
                                                <div className="flex flex-col items-center gap-1 justify-center">
                                                    <IconIncoming className="w-5 h-5 text-green-500" />
                                                    <label className="text-green-500 mb-0 text-sm">Incoming</label>
                                                    <label className="text-black text-xl mb-0 font-semibold">{dashboardStats.incoming}</label>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="col-span-4">
                                            <div
                                                className={`bg-blue-50 p-3 rounded-md transition-all duration-200 cursor-pointer hover:shadow-md ${getDashboardBorderClass("outgoing")}`}
                                                onClick={() => handleCallTypeFilter("outgoing")}
                                            >
                                                <div className="flex flex-col items-center gap-1 justify-center">
                                                    <IconOutgoing className="w-5 h-5 text-blue-500" />
                                                    <label className="text-blue-500 mb-0 text-sm">Outgoing</label>
                                                    <label className="text-black text-xl mb-0 font-semibold">{dashboardStats.outgoing}</label>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="col-span-4">
                                            <div
                                                className={`bg-orange-50 p-3 rounded-md transition-all duration-200 cursor-pointer hover:shadow-md ${getDashboardBorderClass("rejected")}`}
                                                onClick={() => handleCallTypeFilter("rejected")}
                                            >
                                                <div className="flex flex-col items-center gap-1 justify-center">
                                                    <IconReject className="w-5 h-5 text-orange-500" />
                                                    <label className="text-orange-500 mb-0 text-sm">Rejected</label>
                                                    <label className="text-black text-xl mb-0 font-semibold">{dashboardStats.rejected}</label>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="col-span-4">
                                            <div
                                                className={`bg-gray-50 p-3 rounded-md transition-all duration-200 cursor-pointer hover:shadow-md ${getDashboardBorderClass("not_answered")}`}
                                                onClick={() => handleCallTypeFilter("not_answered")}
                                            >
                                                <div className="flex flex-col items-center gap-1 justify-center">
                                                    <IconNotAnswer className="w-5 h-5 text-gray-500" />
                                                    <label className="text-gray-500 mb-0 text-sm text-nowrap">Not Answered</label>
                                                    <label className="text-black text-xl mb-0 font-semibold">{dashboardStats.not_answered}</label>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="col-span-4">
                                            <div
                                                className={`bg-cyan-50 p-3 rounded-md transition-all duration-200 cursor-pointer hover:shadow-md ${getDashboardBorderClass("all")}`}
                                                onClick={() => handleCallTypeFilter("all")}
                                            >
                                                <div className="flex flex-col items-center gap-1 justify-center">
                                                    <IconCall className="w-5 h-5 text-cyan-500" />
                                                    <label className="text-cyan-500 mb-0 text-sm">Total</label>
                                                    <label className="text-black text-xl mb-0 font-semibold">{dashboardStats.total}</label>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Previous Call History Accordion */}
                        <div className="col-span-12">
                            <div className="shadow-md rounded-lg">
                                <Accordian items={[{
                                    id: "1",
                                    icon: <IconClock className="w-5 h-5" />,
                                    title: <label className="text-black mb-0">Previous Call History</label>,
                                    content: (
                                        <div className="p-1 text-gray-700">
                                            <div className="grid grid-cols-1 gap-3 md:grid-cols-1 pe-3" style={{ overflow: "auto", maxHeight: "315px" }}>
                                                {loading ? (
                                                    <>
                                                        <div className="animate-pulse">
                                                            <div className="flex items-center justify-between gap-5">
                                                                <div>
                                                                    <div className="h-4 w-24 bg-gray-200 rounded mb-2"></div>
                                                                    <div className="h-3 w-32 bg-gray-200 rounded"></div>
                                                                </div>
                                                                <div>
                                                                    <div className="h-4 w-20 bg-gray-200 rounded mb-2"></div>
                                                                    <div className="h-3 w-16 bg-gray-200 rounded"></div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <div className="animate-pulse">
                                                            <div className="flex items-center justify-between gap-5">
                                                                <div>
                                                                    <div className="h-4 w-24 bg-gray-200 rounded mb-2"></div>
                                                                    <div className="h-3 w-32 bg-gray-200 rounded"></div>
                                                                </div>
                                                                <div>
                                                                    <div className="h-4 w-20 bg-gray-200 rounded mb-2"></div>
                                                                    <div className="h-3 w-16 bg-gray-200 rounded"></div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </>
                                                ) : previousCalls.length > 0 ? (
                                                    previousCalls.map((call, idx) => (
                                                        <div key={idx}>
                                                            <div className="flex items-center justify-between gap-5">
                                                                <div className="flex flex-col items-start gap-0">
                                                                    <span className={`text-md font-semibold ${
                                                                        call.call_type === 'missed' ? 'text-red-600' : 'text-black'
                                                                    }`}>
                                                                        {formatCallType(call.call_type)} Call
                                                                    </span>
                                                                    <span className="text-xs text-gray-600 font-semibold">
                                                                        {call.call_date}
                                                                    </span>
                                                                </div>
                                                                <div className="flex flex-col items-center gap-0">
                                                                    <span className="text-indigo-500 font-bold text-md">
                                                                        {call.call_duration}
                                                                    </span>
                                                                    <span className="text-sm text-black font-semibold">
                                                                        {call.lead_name}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                            {idx < previousCalls.length - 1 && <hr className="my-2" />}
                                                        </div>
                                                    ))
                                                ) : (
                                                    <div className="text-center text-gray-500 py-4">
                                                        No previous call history found
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    ),
                                    defaultOpen: false,
                                }]} />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

export default CallLog;
