import { Link, useNavigate } from "react-router-dom";
import Button from "../../components/Buttons";
import IconPlus from "../../components/Icon/IconPlus";
import { useState, useEffect, useCallback } from "react";
import Tabs from "../../components/Tabs";
import AddInterview from "../../modals/manage_placement/AddInterview";
import Tooltip from "../../components/Tooltip";
import IconBuilding from "../../components/Icon/IconBuilding";
import IconClock from "../../components/Icon/IconClock";
import IconCalendar from "../../components/Icon/IconCalendar";
import IconMapPin from "../../components/Icon/IconMapPin";
import user from '../../assets/images/auth/user.png';
import IconPencil from "../../components/Icon/IconPencil";
import IconSchedule from "../../components/Icon/IconShedule";
import IconChevronLeft from "../../components/Icon/IconChevronLeft";
import IconChevronRight from "../../components/Icon/IconChevronRight";
import IconSearch from "../../components/Icon/IconSearch";
import IconRefresh from "../../components/Icon/IconRefresh";
import EditInterview from "../../modals/manage_placement/EditInterview";
import StudentInterview from "../../modals/manage_placement/StudentInterview";
import api from '../../api/axios';
import { toast } from 'react-toastify';
import config from '../../config';
import { useAuth } from '../../hooks/useAuth';

interface Interview {
    id: number;
    company_name: string;
    job_role: string;
    date: string;
    time: string;
    address: string;
    package: string;
    description: string;
    status: number;
    status_text: string;
    status_color: string;
    shortlisted_count: number;
    shortlisted_students: Array<{
        id: number;
        name: string;
        email: string;
        phone: string;
        avatar: string;
        status: string;
        selected_date: string | null;
    }>;
}

interface PaginationData {
    current_page: number;
    per_page: number;
    total: number;
    last_page: number;
    from: number;
    to: number;
}

function ManagePlacement() {
    const navigate = useNavigate();
    const [addOpen, setAddOpen] = useState(false);
    const [editOpen, setEditOpen] = useState(false);
    const [viewOpen, setViewOpen] = useState(false);
    const [selectedInterview, setSelectedInterview] = useState<any>(null);
    const [interviews, setInterviews] = useState<Interview[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [pagination, setPagination] = useState<PaginationData>({
        current_page: 1,
        per_page: 10,
        total: 0,
        last_page: 1,
        from: 0,
        to: 0
    });
   const { hasPermission, hasAnyPermission, getMenuActions } = useAuth();
    const tabData = [
        { id: 'Manage Interview', label: 'Manage Interview', path: '/manage_placements' },
        { id: 'Alumni', label: 'Alumni', path: '/manage_alumni' },
        { id: 'Placed Student', label: 'Placed Student', path: '/manage_placed_student' },
    ];

    // Debounce search
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchTerm);
        }, 500);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    // Fetch interviews
    const fetchInterviews = useCallback(async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams({
                page: pagination.current_page.toString(),
                per_page: pagination.per_page.toString(),
                search: debouncedSearch
            });

            const response = await api.get(`/placement/interviews?${params}`);

            if (response.data.status) {
                setInterviews(response.data.data.data);
                setPagination({
                    current_page: response.data.data.current_page,
                    per_page: response.data.data.per_page,
                    total: response.data.data.total,
                    last_page: response.data.data.last_page,
                    from: response.data.data.from,
                    to: response.data.data.to
                });
            }
        } catch (error) {
            console.error('Failed to fetch interviews:', error);
            toast.error('Failed to load interviews');
        } finally {
            setLoading(false);
        }
    }, [pagination.current_page, pagination.per_page, debouncedSearch]);

    useEffect(() => {
        fetchInterviews();
    }, [fetchInterviews]);

    const handlePageChange = (page: number) => {
        if (page >= 1 && page <= pagination.last_page) {
            setPagination(prev => ({ ...prev, current_page: page }));
        }
    };

    const handlePerPageChange = (perPage: number) => {
        setPagination(prev => ({ ...prev, per_page: perPage, current_page: 1 }));
    };

    const handleSearch = (val: string) => {
        setSearchTerm(val);
        setPagination(prev => ({ ...prev, current_page: 1 }));
    };

    const handleRefresh = () => {
        setSearchTerm('');
        setDebouncedSearch('');
        setPagination(prev => ({ ...prev, current_page: 1 }));
        fetchInterviews();
    };

    const handleEdit = (item: Interview) => {
        setSelectedInterview(item);
        setEditOpen(true);
    };

    const handleView = (item: Interview) => {
        setSelectedInterview(item);
        setViewOpen(true);
    };

    const handleSave = (updatedItem: any) => {
        fetchInterviews(); // Refresh the list
    };

    // Skeleton Loader Component
    const SkeletonCard = () => (
        <div className="col-span-12 animate-pulse">
            <div className="p-4 border rounded-xl">
                <div className="grid grid-cols-12">
                    <div className="col-span-8 border-e pe-3">
                        <div className="grid grid-cols-12 gap-4">
                            <div className="col-span-8">
                                <div className="flex items-center gap-4">
                                    <div className="p-2 rounded-xl bg-gray-200 w-10 h-10"></div>
                                    <div className="flex flex-col gap-2">
                                        <div className="h-5 bg-gray-200 rounded w-48"></div>
                                        <div className="h-4 bg-gray-200 rounded w-32"></div>
                                    </div>
                                </div>
                            </div>
                            <div className="col-span-4 flex items-center justify-end">
                                <div className="h-6 bg-gray-200 rounded w-20"></div>
                            </div>
                            <div className="col-span-12">
                                <div className="grid grid-cols-12 gap-3">
                                    <div className="col-span-4">
                                        <div className="flex items-center gap-2">
                                            <div className="w-4 h-4 bg-gray-200 rounded"></div>
                                            <div className="h-4 bg-gray-200 rounded w-24"></div>
                                        </div>
                                    </div>
                                    <div className="col-span-4">
                                        <div className="flex items-center gap-2">
                                            <div className="w-4 h-4 bg-gray-200 rounded"></div>
                                            <div className="h-4 bg-gray-200 rounded w-24"></div>
                                        </div>
                                    </div>
                                    <div className="col-span-4">
                                        <div className="flex items-center gap-2">
                                            <div className="w-4 h-4 bg-gray-200 rounded"></div>
                                            <div className="h-4 bg-gray-200 rounded w-32"></div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="col-span-4">
                        <div className="grid grid-cols-12 ps-3">
                            <div className="col-span-6">
                                <div className="h-4 bg-gray-200 rounded w-32 mb-2"></div>
                                <div className="flex items-center gap-2">
                                    {[1, 2, 3, 4].map((i) => (
                                        <div key={i} className="w-8 h-8 bg-gray-200 rounded-full"></div>
                                    ))}
                                </div>
                            </div>
                            <div className="col-span-6 flex flex-col items-end">
                                <div className="flex gap-2 items-center">
                                    <div className="h-4 bg-gray-200 rounded w-16"></div>
                                    <div className="h-4 bg-gray-200 rounded w-16"></div>
                                </div>
                                <div className="flex gap-3 mt-2">
                                    <div className="w-5 h-5 bg-gray-200 rounded"></div>
                                    <div className="w-5 h-5 bg-gray-200 rounded"></div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );

    return (
        <>
            <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                <ul className="flex space-x-2 items-center">
                    <li>
                        <Link to="/manage_placements" className="text-primary text-lg hover:underline">
                            Manage Placement
                        </Link>
                    </li>
                </ul>
                 {hasPermission('placements.create') && (
                    <Button
                        icon={<IconPlus />}
                        iconPosition="left"
                        onClick={() => setAddOpen(true)}
                    >
                        Schedule Interview
                    </Button>
                  )}
            </div>

            <Tabs
                tabs={tabData}
                defaultTab="Manage Interview"
                onChange={(tabId) => {
                    const selectedTab = tabData.find(t => t.id === tabId);
                    if (selectedTab?.path) {
                        navigate(selectedTab.path);
                    }
                }}
            />

            <div className="pt-4">
                <div className="p-4 rounded-xl bg-white w-full max-w-full overflow-hidden">
                    {/* Search Bar with Custom Design */}
                    <div className="flex justify-between items-center mb-4 gap-4 flex-wrap">
                        <div className="flex-1 min-w-[250px]">
                            <div className="relative">
                                <input
                                    type="text"
                                    placeholder="Search by Company Name, Job Role, Date..."
                                    value={searchTerm}
                                    onChange={(e) => handleSearch(e.target.value)}
                                    className="w-full border rounded-lg px-4 py-2 pl-10 focus:outline-none focus:ring-2 focus:ring-primary"
                                />
                                <IconSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                            </div>
                        </div>

                    </div>

                    {/* Interviews Grid */}
                    <div className="grid grid-cols-12 gap-3">
                        {loading ? (
                            // Show skeleton loading
                            Array.from({ length: pagination.per_page }).map((_, index) => (
                                <SkeletonCard key={index} />
                            ))
                        ) : interviews.length === 0 ? (
                            <div className="col-span-12 text-center py-8 text-gray-500">
                                No interviews found
                            </div>
                        ) : (
                            interviews.map((interview) => (
                                <div key={interview.id} className="col-span-12">
                                    <div className="p-4 border rounded-xl hover:shadow-lg transition-shadow">
                                        <div className="grid grid-cols-12">
                                            <div className="col-span-8 border-e pe-3">
                                                <div className="grid grid-cols-12 gap-4">
                                                    <div className="col-span-8">
                                                        <div className='flex items-center gap-4'>
                                                            <div className='p-2 rounded-xl bg-[#FCE7F3] text-primary'>
                                                                <IconBuilding />
                                                            </div>
                                                            <div className='flex flex-col'>
                                                                <label className='font-semibold text-base mb-0'>
                                                                    {interview.company_name}
                                                                </label>
                                                                <label className='text-sm mb-0 text-pink-500'>
                                                                    {interview.job_role}
                                                                </label>
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="col-span-4 flex items-center justify-end">
                                                        <span className={`px-3 rounded py-1 text-xs font-medium ${interview.status_color}`}>
                                                            {interview.status_text}
                                                        </span>
                                                    </div>
                                                    <div className="col-span-12">
                                                        <div className="grid grid-cols-12 gap-3">
                                                            <div className="col-span-4">
                                                                <div className="flex items-center gap-2">
                                                                    <IconCalendar className="w-4 h-4 text-gray-400"/>
                                                                    <label className="text-gray-600 mb-0 text-sm">
                                                                        {interview.date}
                                                                    </label>
                                                                </div>
                                                            </div>
                                                            <div className="col-span-4">
                                                                <div className="flex items-center gap-2">
                                                                    <IconClock className="w-4 h-4 text-gray-400"/>
                                                                    <label className="text-gray-600 mb-0 text-sm">
                                                                        {interview.time}
                                                                    </label>
                                                                </div>
                                                            </div>
                                                            <div className="col-span-4">
                                                                <div className="flex items-center gap-2">
                                                                    <span style={{flexShrink: "0"}}>
                                                                        <IconMapPin className="w-4 h-4 text-gray-400" />
                                                                    </span>
                                                                    <Tooltip content={interview.address}>
                                                                        <span className="text-gray-600 mb-0 truncate text-sm cursor-help">
                                                                            {interview.address}
                                                                        </span>
                                                                    </Tooltip>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="col-span-4">
                                                <div className="grid grid-cols-12 ps-3">
                                                    <div className="col-span-6">
                                                        <label className="text-gray-700 text-sm font-medium">
                                                            Shortlisted Students
                                                        </label>
                                                        <div className="flex items-center justify-start -space-x-2 gap-1 rtl:space-x-reverse text-white mt-2">
                                                            {interview.shortlisted_students && interview.shortlisted_students.length > 0 ? (
                                                                interview.shortlisted_students.slice(0, 4).map((student, idx) => (
                                                                    <img
                                                                        key={student.id}
                                                                        className="w-8 h-8 rounded-full border-2 border-white object-cover ring-2 ring-white relative transition-all duration-300 hover:translate-x-1"
                                                                        src={student.avatar || user}
                                                                        alt={student.name}
                                                                        title={student.name}
                                                                    />
                                                                ))
                                                            ) : (
                                                                <span className="text-gray-400 text-xs">No shortlisted students</span>
                                                            )}
                                                            {interview.shortlisted_count > 4 && (
                                                                <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-xs font-medium text-gray-600 border-2 border-white">
                                                                    +{interview.shortlisted_count - 4}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <div className="col-span-6 flex flex-col items-end">
                                                        <div className="flex gap-2 items-center">
                                                            <label className="text-gray-500 text-sm">Package :</label>
                                                            <label className="text-black font-semibold">{interview.package} LPA</label>
                                                        </div>
                                                        <div className="flex items-center gap-3 mt-2">
                                                            {hasPermission('placements.edit') && (
                                                                <button
                                                                    type="button"
                                                                    className="text-gray-600 hover:text-primary transition-colors"
                                                                    onClick={() => handleEdit(interview)}
                                                                    title="Edit Interview"
                                                                >
                                                                    <IconPencil className="w-5 h-5" />
                                                                </button>
                                                            )}
                                                            {hasPermission('placements.student') && (
                                                            <button
                                                                type="button"
                                                                className="text-gray-600 hover:text-primary transition-colors"
                                                                onClick={() => handleView(interview)}
                                                                title="Manage Students"
                                                            >
                                                                <IconSchedule className="w-5 h-5" />
                                                            </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    {/* Pagination */}
                    {!loading && interviews.length > 0 && (
                        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mt-6 pt-4 border-t">
                            {/* Left side - Showing entries */}
                            <div className="text-sm text-gray-600">
                                Showing <strong>{pagination.from}</strong> to <strong>{pagination.to}</strong> of{' '}
                                <strong>{pagination.total}</strong> entries
                            </div>

                            {/* Right side - Per page and pagination */}
                            <div className="flex items-center gap-4 flex-wrap justify-center">
                                {/* Per Page Selector */}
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

                                {/* Pagination Controls */}
                                <div className="flex gap-2 items-center">
                                    <button
                                        onClick={() => handlePageChange(pagination.current_page - 1)}
                                        disabled={pagination.current_page === 1}
                                        className="w-9 h-9 flex items-center justify-center border rounded-full disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
                                    >
                                        <IconChevronLeft className="w-4 h-4" />
                                    </button>

                                    {/* Page Numbers */}
                                    <div className="flex gap-1">
                                        {(() => {
                                            const pages: number[] = [];
                                            const totalPages = pagination.last_page;
                                            const currentPage = pagination.current_page;

                                            if (totalPages <= 7) {
                                                for (let i = 1; i <= totalPages; i++) {
                                                    pages.push(i);
                                                }
                                            } else {
                                                pages.push(1);
                                                if (currentPage > 4) pages.push(-1);
                                                const start = Math.max(2, currentPage - 1);
                                                const end = Math.min(totalPages - 1, currentPage + 1);
                                                for (let i = start; i <= end; i++) {
                                                    pages.push(i);
                                                }
                                                if (currentPage < totalPages - 3) pages.push(-1);
                                                pages.push(totalPages);
                                            }

                                            return pages.map((page, index) => {
                                                if (page === -1) {
                                                    return (
                                                        <span
                                                            key={`ellipsis-${index}`}
                                                            className="w-9 h-9 flex items-center justify-center text-gray-400"
                                                        >
                                                            ...
                                                        </span>
                                                    );
                                                }
                                                return (
                                                    <button
                                                        key={page}
                                                        onClick={() => handlePageChange(page)}
                                                        className={`w-9 h-9 flex items-center justify-center border rounded-full text-sm font-medium transition-colors ${
                                                            pagination.current_page === page
                                                                ? 'bg-primary text-white shadow-md shadow-primary/30'
                                                                : 'border hover:bg-gray-50 hover:border-primary/50'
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
                </div>
            </div>

            {/* Modals */}
            <AddInterview
                open={addOpen}
                onClose={() => setAddOpen(false)}
                onSave={handleSave}
            />

            <EditInterview
                open={editOpen}
                onClose={() => setEditOpen(false)}
                onSave={handleSave}
                editData={selectedInterview}
            />

            <StudentInterview
                open={viewOpen}
                onClose={() => setViewOpen(false)}
                onSave={handleSave}
                viewdata={selectedInterview}
            />
        </>
    );
}

export default ManagePlacement;
