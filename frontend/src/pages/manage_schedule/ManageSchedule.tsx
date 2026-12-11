import { Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useEffect, useState, useCallback } from 'react';
import { setPageTitle } from '../../store/themeConfigSlice';
import Button from '../../components/Buttons';
import IconPlus from '../../components/Icon/IconPlus';
import IconMapPin from '../../components/Icon/IconMapPin';
import StatusBadge from '../../components/StatusBadge';
import IconUsersGroup from '../../components/Icon/IconUsersGroup';
import IconMenuCalendar from '../../components/Icon/Menu/IconMenuCalendar';
import IconPencil from '../../components/Icon/IconPencil';
import IconEye from '../../components/Icon/IconEye';
import IconCalendar from '../../components/Icon/IconCalendar';
import IconPlayerPause from '../../components/Icon/IconPlayerPause';
import IconPlayerPlay from '../../components/Icon/IconPlayerPlay';
import IconTarget from '../../components/Icon/IconTarget'; // Add this icon
import Tooltip from '../../components/Tooltip';
import SearchBar from '../../components/SearchBar';
import IconSearch from '../../components/Icon/IconSearch';
import IconRefresh from '../../components/Icon/IconRefresh';
import IconChevronLeft from '../../components/Icon/IconChevronLeft';
import IconChevronRight from '../../components/Icon/IconChevronRight';
import AddBatch from '../../modals/manage_batch/AddBatch';
import EditBatch from '../../modals/manage_batch/EditBatch';
import KPITargetModal from '../../modals/manage_batch/KPITargetModal'; // Add this
import api from '../../api/axios';
import { toast } from 'react-toastify';
import { encodeId } from '../../utils/hashId';
import { useAuth } from '../../hooks/useAuth';

// Interface for Batch data
interface BatchData {
    id: number;
    batch_name: string;
    batch_code: string;
    course_id: number;
    course_name?: string;
    batch_mode: string;
    room_id: number;
    name?: string;
    room_no?: string;
    start_date: string;
    end_date: string;
    start_time: string;
    end_time: string;
    capacity: number;
    trainer_id: number;
    trainer_name?: string;
    co_trainer?: number;
    co_trainer_name?: string;
    support_staff?: number;
    support_staff_name?: string;
    status: number | string;
    enrolled_count?: number;
    is_pause?: number;
    kpi_target_month?: number; // Add this
    kpi_target_month_end?: string; // Add this
    course?: {
        id: number;
        course_name: string;
    };
    trainer?: {
        id: number;
        staff_name: string;
    };
    room?: {
        id: number;
        room_name: string;
        name: string;
        room_no: string;
    };
}

interface PaginationData {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number;
    to: number;
}

// Skeleton Card Component
const SkeletonCard = () => (
    <div className="rounded-md p-5 border animate-pulse">
        <div className="flex justify-between items-start mb-4">
            <div className="flex items-center gap-3">
                <div className="bg-gray-200 p-3 rounded-lg w-12 h-12"></div>
                <div>
                    <div className="h-5 w-40 bg-gray-200 rounded mb-2"></div>
                    <div className="h-3 w-24 bg-gray-200 rounded"></div>
                </div>
            </div>
            <div className="flex items-center gap-3">
                <div className="h-6 w-20 bg-gray-200 rounded-full"></div>
                <div className="h-8 w-8 bg-gray-200 rounded"></div>
            </div>
        </div>
        <div className="flex items-center gap-2 border-b py-2 mb-2">
            <div className="h-4 w-32 bg-gray-200 rounded"></div>
        </div>
        <div className="space-y-2 mb-4">
            <div className="flex items-center gap-2">
                <div className="h-4 w-4 bg-gray-200 rounded"></div>
                <div className="h-4 w-20 bg-gray-200 rounded"></div>
            </div>
            <div className="flex items-center gap-2">
                <div className="h-4 w-4 bg-gray-200 rounded"></div>
                <div className="h-4 w-40 bg-gray-200 rounded"></div>
            </div>
        </div>
        <div className="h-10 w-full bg-gray-200 rounded-md"></div>
    </div>
);

const ManageSchedule = () => {
    const dispatch = useDispatch();
    const { hasPermission, hasAnyPermission, getMenuActions } = useAuth();

    // State management
    const [batches, setBatches] = useState<BatchData[]>([]);
    const [pagination, setPagination] = useState<PaginationData>({
        current_page: 1,
        last_page: 1,
        per_page: 25,
        total: 0,
        from: 1,
        to: 1,
    });
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout | null>(null);

    // Modal states
    const [open, setOpen] = useState(false);
    const [editOpen, setEditOpen] = useState(false);
    const [editData, setEditData] = useState<any>(null);
    const [kpiOpen, setKpiOpen] = useState(false);
    const [kpiData, setKpiData] = useState<BatchData | null>(null);

    // Add to your component:
    const [pauseModalOpen, setPauseModalOpen] = useState(false);
    const [playModalOpen, setPlayModalOpen] = useState(false);
    const [selectedBatch, setSelectedBatch] = useState<BatchData | null>(null);
    const [pausedSchedules, setPausedSchedules] = useState<any[]>([]);
    const [updatingSchedules, setUpdatingSchedules] = useState(false);

    useEffect(() => {
        dispatch(setPageTitle('Manage Schedule'));
    }, [dispatch]);

    // Fetch batches from API
    const fetchBatches = useCallback(async (page = 1, search = searchTerm, perPage?: number) => {
        setLoading(true);
        try {
            const params: any = {
                page,
                per_page: perPage || pagination.per_page,
            };

            if (search) params.search = search;

            const response = await api.get('/batch/lists', { params });

            if (response.data.status === 200 || response.data.status === true) {
                const responseData = response.data.data;
                setBatches(responseData.data || []);
                setPagination({
                    current_page: responseData.current_page,
                    last_page: responseData.last_page,
                    per_page: responseData.per_page,
                    total: responseData.total,
                    from: responseData.from,
                    to: responseData.to,
                });
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to fetch batches');
        } finally {
            setLoading(false);
        }
    }, [pagination.per_page]);

    // Initial fetch
    useEffect(() => {
        fetchBatches();
    }, []);

    // Search with debounce
    const handleSearch = (value: string) => {
        setSearchTerm(value);

        if (searchTimeout) {
            clearTimeout(searchTimeout);
        }

        const timeout = setTimeout(() => {
            fetchBatches(1, value);
        }, 500);

        setSearchTimeout(timeout);
    };

    const formatTime = (time: string | undefined | null): string => {
        if (!time) return 'N/A';

        const date = new Date(`1970-01-01T${time}`);
        return date.toLocaleTimeString([], {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true,
        });
    };

    // Status change handler
    const handleStatusChange = async (batchId: number, newStatus: string) => {
        try {
            const statusMap: Record<string, number> = {
                'active': 0,
                'inactive': 1,
                'completed': 2,
            };

            const statusValue = statusMap[newStatus.toLowerCase()] ?? 0;

            const response = await api.put(`/batch/update-status/${batchId}`, {
                status: statusValue
            });

            if (response.data.status) {
                toast.success('Status updated successfully');
                fetchBatches();
            }
        } catch (error: any) {
            console.error('Error updating status:', error);
            toast.error(error.response?.data?.message || 'Failed to update status');
        }
    };

    // Pagination
    const handlePageChange = (page: number) => {
        if (page < 1 || page > pagination.last_page) return;
        fetchBatches(page, searchTerm);
    };

    // Per page change
    const handlePerPageChange = (newPerPage: number) => {
        setPagination(prev => ({ ...prev, per_page: newPerPage }));
        fetchBatches(1, searchTerm, newPerPage);
    };

    // Format date
    const formatDate = (dateStr: string) => {
        if (!dateStr) return '';
        const date = new Date(dateStr);
        const day = String(date.getDate()).padStart(2, '0');
        const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        const month = monthNames[date.getMonth()];
        const year = date.getFullYear();
        return `${day}-${month}-${year}`;
    };

    // Get status label
    const getStatusLabel = (status: number | string): string => {
        const statusMap: Record<string, string> = {
            '0': 'Active',
            '1': 'Inactive',
            '2': 'Completed',
            'active': 'Active',
            'inactive': 'Inactive',
            'completed': 'Completed',
        };
        return statusMap[status?.toString()] || 'Unknown';
    };

    // Get batch mode color
    const getBatchModeColor = (mode: string): string => {
        if (!mode) return 'bg-gray-100 text-gray-700';
        const lower = mode.toLowerCase();
        if (lower === 'online') return 'bg-blue-100 text-blue-700';
        if (lower === 'offline') return 'bg-green-100 text-green-700';
        if (lower === 'hybrid') return 'bg-purple-100 text-purple-700';
        return 'bg-gray-100 text-gray-700';
    };

    // Handle KPI button click
    const handleKpiClick = (batch: BatchData) => {
        setKpiData(batch);
        setKpiOpen(true);
    };

    // Handle KPI save
    const handleKpiSave = async (batchId: number, kpiTargetMonth: number, kpiTargetMonthEnd: string) => {
        try {
            const response = await api.put(`/batch/update-kpi/${batchId}`, {
                kpi_target_month: kpiTargetMonth,
                kpi_target_month_end: kpiTargetMonthEnd
            });

            if (response.data.status) {
                toast.success('KPI Target updated successfully');
                fetchBatches();
                setKpiOpen(false);
                setKpiData(null);
            }
        } catch (error: any) {
            console.error('Error updating KPI:', error);
            toast.error(error.response?.data?.message || 'Failed to update KPI target');
        }
    };

    // Handle Pause Click
    const handlePauseClick = (batch: BatchData) => {
        setSelectedBatch(batch);
        setPauseModalOpen(true);
    };

    // Handle Play/Resume Click
    const handlePlayClick = async (batch: BatchData) => {
        try {
            setLoading(true);
            // Fetch paused schedules for this batch
            const response = await api.get(`/batch/paused-schedules/${batch.id}`);

            if (response.data.status) {
                setPausedSchedules(response.data.data || []);
                setSelectedBatch(batch);
                setPlayModalOpen(true);
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to fetch paused schedules');
        } finally {
            setLoading(false);
        }
    };

    // Confirm Pause
    const confirmPause = async () => {
        if (!selectedBatch) return;

        try {
            setLoading(true);
            const response = await api.post(`/batch/pause/${selectedBatch.id}`);

            if (response.data.status) {
                toast.success(response.data.message);
                setPauseModalOpen(false);
                setSelectedBatch(null);
                fetchBatches(pagination.current_page, searchTerm);
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to pause batch');
        } finally {
            setLoading(false);
        }
    };

    // Confirm Play/Resume
    const confirmPlay = async (updatedSchedules: any[]) => {
        if (!selectedBatch) return;

        try {
            setUpdatingSchedules(true);
            const response = await api.post(`/batch/play/${selectedBatch.id}`, {
                schedules: updatedSchedules
            });

            if (response.data.status) {
                toast.success(response.data.message);
                setPlayModalOpen(false);
                setSelectedBatch(null);
                setPausedSchedules([]);
                fetchBatches(pagination.current_page, searchTerm);
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to resume batch');
        } finally {
            setUpdatingSchedules(false);
        }
    };

    return (
        <>
            {/* Header */}
            <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
                <ul className="flex space-x-2 items-center">
                    <li>
                        <Link to="/manage_schedule" className="text-primary text-lg hover:underline">
                            Manage Schedule
                        </Link>
                    </li>
                    <li className="before:content-['/'] ml-2">
                        <span>Manage Training</span>
                    </li>
                </ul>
                <div className="flex items-center gap-3">
                    {hasPermission('schedule.create') && (
                        <Button
                            icon={<IconPlus />}
                            iconPosition="left"
                            onClick={() => setOpen(true)}
                            className="whitespace-nowrap"
                        >
                            Add Schedule
                        </Button>
                    )}
                </div>
            </div>

            <div className="pt-2">
                <div className="p-4 rounded-xl shadow-md bg-white w-full max-w-full overflow-hidden">
                    {/* Search Bar */}
                    <div className="flex justify-between items-center gap-4 mb-4">
                        <div className="w-full max-w-full">
                            <SearchBar
                                placeholder="Search by Batch name, Course..."
                                onSearch={(val: string) => {
                                    setSearchTerm(val);
                                    handleSearch(val);
                                }}
                            />
                        </div>
                    </div>

                    {/* Batch Cards Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
                        {/* Skeleton Loading */}
                        {loading && Array.from({ length: 6 }).map((_, index) => (
                            <SkeletonCard key={`skeleton-${index}`} />
                        ))}

                        {/* Batch Cards */}
                        {!loading && batches.map((batch) => (
                            <div
                                key={batch.id}
                                className="rounded-md p-5 border relative hover:shadow-md transition-shadow duration-300"
                            >
                                {/* Card Header */}
                                <div className="flex justify-between items-start mb-4">
                                    <div className="flex items-center gap-3">
                                        <div className="bg-pink-100 text-primary p-3 rounded-lg">
                                            <IconMenuCalendar />
                                        </div>
                                        <div>
                                            <h3 className="font-semibold text-lg text-gray-900">
                                                {batch.batch_name}
                                            </h3>
                                            <span className="text-xs text-gray-500">
                                                {batch.course?.course_name || 'N/A'}
                                            </span>
                                            {batch.batch_code && (
                                                <span className="text-xs text-gray-400 ml-2">
                                                    ({batch.batch_code})
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex items-center justify-end gap-2">

                                        {/* Pause/Play Button */}
                                        {hasPermission('schedule.pause') && (
                                            <button
                                                onClick={() => {
                                                    if (batch.is_pause == 1) {
                                                        // If paused, show play/resume modal
                                                        handlePlayClick(batch);
                                                    } else {
                                                        // If active, show pause confirmation
                                                        handlePauseClick(batch);
                                                    }
                                                }}
                                                className={`p-1.5 rounded-md hover:bg-primary/10 transition-colors relative group ${
                                                    batch.is_pause == 1 ? 'text-green-500 hover:text-green-600' : 'text-yellow-500 hover:text-yellow-600'
                                                }`}
                                                title={batch.is_pause == 1 ? "Resume Batch" : "Pause Batch"}
                                            >
                                                {batch.is_pause == 1 ? (
                                                    <IconPlayerPlay className="w-5 h-5" />
                                                ) : (
                                                    <IconPlayerPause className="w-5 h-5" />
                                                )}
                                                {batch.is_pause == 1 && (
                                                    <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                                                )}
                                            </button>
                                        )}
                                        {/* KPI Target Icon */}
                                        {hasPermission('schedule.target')&& (
                                        <button
                                            onClick={() => handleKpiClick(batch)}
                                            className="p-1.5 rounded-md hover:bg-primary/10 transition-colors relative group"
                                            title="Set KPI Target"
                                        >
                                            <IconTarget className="w-5 h-5 text-gray-500 group-hover:text-primary transition-colors" />

                                            <span
                                                className={`absolute -top-1 -right-1 w-2 h-2 rounded-full ${
                                                    batch.kpi_target_month ? 'bg-green-500' : 'bg-red-500'
                                                }`}
                                            ></span>
                                        </button>
                                        )}

                                        <StatusBadge
                                            initialStatus={getStatusLabel(batch.status).toUpperCase()}
                                            onChange={(newStatus: string) => {
                                                handleStatusChange(batch.id, newStatus.toLowerCase());
                                            }}
                                        />

                                        {hasPermission('schedule.edit') && batch.start_date && new Date(batch.start_date) >= new Date(new Date().toDateString()) && (
                                            <Button
                                                variant='secondary'
                                                onClick={() => {
                                                    setEditData(batch);
                                                    setEditOpen(true);
                                                }}
                                                className="!p-2"
                                            >
                                                <IconPencil className="w-4 h-4" />
                                            </Button>
                                        )}
                                    </div>
                                </div>

                                {/* Enrollment Count */}
                                <div className="flex items-center gap-2 border-b py-2 mb-3">
                                    <IconUsersGroup className="w-5 h-5 text-gray-900" />
                                    <span className="text-black text-sm">
                                        Enrollment:
                                        <span className='text-success font-bold ml-1'>
                                            {batch.enrolled_count ?? 0}/{batch.capacity}
                                        </span>
                                    </span>
                                    {batch.kpi_target_month && (
                                        <span className="ml-auto text-md text-gray-900">
                                            KPI Target : {batch.kpi_target_month} month
                                        </span>
                                    )}
                                </div>

                                {/* Details */}
                                <div className="space-y-2 text-sm text-gray-600 mb-4">
                                    {/* Room */}
                                    <div className="flex items-center gap-2">
                                        <IconMapPin className="w-5 h-5 text-gray-900" />
                                        <span className="text-black">
                                            Room:
                                            <span className='font-semibold ml-1'>
                                                {batch.room?.name || batch.room?.room_name || batch.room_no || 'N/A'}
                                            </span>

                                            <span className='font-semibold ml-1'>
                                               ({formatTime(batch.start_time)} - {formatTime(batch.end_time)})
                                            </span>
                                        </span>
                                    </div>

                                    {/* Dates */}
                                    <div className="flex items-center gap-2">
                                        <IconCalendar className="w-5 h-5 text-gray-900" />
                                        <div className="text-black text-sm">
                                            Date:
                                            <Tooltip content="Start Date" placement='bottom'>
                                                <span className='font-semibold ml-1'>
                                                    {batch.start_date && formatDate(batch.start_date)}
                                                </span>
                                            </Tooltip>
                                            <span className="mx-1">-</span>
                                            <Tooltip content="End Date" placement='bottom'>
                                                <span className='text-danger font-semibold'>
                                                    {batch.end_date && formatDate(batch.end_date)}
                                                </span>
                                            </Tooltip>
                                        </div>
                                    </div>

                                    {/* Trainer */}
                                    {batch.trainer && (
                                        <div className="flex items-center gap-2">
                                            <IconUsersGroup className="w-5 h-5 text-gray-900" />
                                            <span className="text-black text-sm">
                                                Trainer:
                                                <span className='font-semibold ml-1'>
                                                    {batch.trainer.staff_name || batch.trainer_name || 'N/A'}
                                                </span>
                                            </span>
                                        </div>
                                    )}
                                </div>

                                {/* View Button */}
                                {hasPermission('schedule.view') && (
                                <Link
                                    to={`/schedule_view/${encodeId(batch.id)}`}
                                    className="w-full bg-secondary hover:bg-gray-300 hover:text-black rounded-md py-2 text-sm font-medium text-white flex justify-center items-center gap-2 transition-colors"
                                >
                                    <IconEye className="w-5 h-5" />
                                    View
                                </Link>
                                )}
                            </div>
                        ))}
                    </div>

                    {/* Empty State */}
                    {!loading && batches.length === 0 && (
                        <div className="text-center py-16">
                            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <IconMenuCalendar className="w-10 h-10 text-gray-400" />
                            </div>
                            <h3 className="text-lg font-medium text-gray-600 mb-2">No Batches Found</h3>
                            <p className="text-gray-400 mb-6">
                                {searchTerm
                                    ? 'No batches match your search criteria.'
                                    : 'Start by adding your first batch schedule.'}
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {/* Pagination */}
            {!loading && batches.length > 0 && (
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
                                        for (let i = 1; i <= totalPages; i++) {
                                            pages.push(i);
                                        }
                                    } else {
                                        pages.push(1);

                                        if (currentPage > 4) {
                                            pages.push(-1);
                                        }

                                        const start = Math.max(2, currentPage - 1);
                                        const end = Math.min(totalPages - 1, currentPage + 1);

                                        for (let i = start; i <= end; i++) {
                                            pages.push(i);
                                        }

                                        if (currentPage < totalPages - 3) {
                                            pages.push(-1);
                                        }

                                        pages.push(totalPages);
                                    }

                                    return pages.map((page, index) => {
                                        if (page === -1) {
                                            return (
                                                <span
                                                    key={`ellipsis-${index}`}
                                                    className="w-9 h-9 flex items-center border rounded-full justify-center text-gray-400"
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

            {/* Loading Indicator */}
            {loading && batches.length > 0 && (
                <div className="flex justify-center mt-4">
                    <div className="flex items-center gap-2 text-gray-500">
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary"></div>
                        <span className="text-sm">Loading...</span>
                    </div>
                </div>
            )}

            {/* Modals */}
            <AddBatch
                open={open}
                onClose={() => setOpen(false)}
                onSave={(data: any) => {
                    setOpen(false);
                    fetchBatches(1, searchTerm);
                }}
            />

            <EditBatch
                open={editOpen}
                onClose={() => {
                    setEditOpen(false);
                    setEditData(null);
                }}
                onSave={(data: any) => {
                    setEditOpen(false);
                    setEditData(null);
                    fetchBatches(pagination.current_page, searchTerm);
                }}
                data={editData}
            />

            <KPITargetModal
                open={kpiOpen}
                onClose={() => {
                    setKpiOpen(false);
                    setKpiData(null);
                }}
                onSave={handleKpiSave}
                data={kpiData}
            />

            {/* Pause Confirmation Modal */}
            {pauseModalOpen && selectedBatch && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
                    <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="bg-yellow-100 p-3 rounded-full">
                                <IconPlayerPause className="w-6 h-6 text-yellow-600" />
                            </div>
                            <h3 className="text-lg font-semibold">Pause Batch</h3>
                        </div>

                        <p className="text-gray-600 mb-2">
                            Are you sure you want to pause <strong>{selectedBatch.batch_name}</strong>?
                        </p>
                        <p className="text-sm text-gray-500 mb-6">
                            This will pause all remaining schedules for this batch.
                            You can resume them later.
                        </p>

                        <div className="flex justify-end gap-3">
                            <Button
                                variant='secondary'
                                onClick={() => {
                                    setPauseModalOpen(false);
                                    setSelectedBatch(null);
                                }}
                            >
                                Cancel
                            </Button>
                            <Button
                                variant='primary'
                                onClick={confirmPause}
                            >
                                Yes, Pause Batch
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            {/* Play/Reschedule Modal */}
            {playModalOpen && selectedBatch && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
                    <div className="bg-white rounded-lg p-6 w-full max-w-3xl mx-4 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center gap-3 mb-4 sticky top-0 bg-white pt-2 pb-4 border-b">
                            <div className="bg-green-100 p-3 rounded-full">
                                <IconPlayerPlay className="w-6 h-6 text-green-600" />
                            </div>
                            <div>
                                <h3 className="text-lg font-semibold">Resume Batch</h3>
                                <p className="text-sm text-gray-500">
                                    {selectedBatch.batch_name} - {pausedSchedules.length} paused schedule(s)
                                </p>
                            </div>
                        </div>

                        <div className="mt-4">
                            <p className="text-sm text-gray-600 mb-4">
                                Update the dates for the paused schedules below:
                            </p>

                            <div className="space-y-3">
                                {pausedSchedules.map((schedule, index) => (
                                    <div key={schedule.id} className="border rounded-lg p-3">
                                        <div className="flex flex-wrap items-center gap-2 mb-2">
                                            <span className="text-sm font-medium">
                                                Schedule #{index + 1}
                                            </span>
                                            <span className="text-xs bg-gray-100 px-2 py-0.5 rounded">
                                                {schedule.course?.course_name || 'N/A'}
                                            </span>
                                            {schedule.module && (
                                                <span className="text-xs bg-blue-100 px-2 py-0.5 rounded">
                                                    {schedule.module.module_name}
                                                </span>
                                            )}
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1">
                                                    Date
                                                </label>
                                                <input
                                                    type="date"
                                                    defaultValue={schedule.date}
                                                    className="w-full border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                                                    onChange={(e) => {
                                                        const newSchedules = [...pausedSchedules];
                                                        newSchedules[index].date = e.target.value;
                                                        setPausedSchedules(newSchedules);
                                                    }}
                                                    min={new Date().toISOString().split('T')[0]}
                                                />
                                            </div>
                                            <div className="grid grid-cols-2 gap-2">
                                                <div>
                                                    <label className="block text-xs font-medium text-gray-700 mb-1">
                                                        Start Time
                                                    </label>
                                                    <input
                                                        type="time"
                                                        defaultValue={schedule.start_time ? new Date(schedule.start_time).toTimeString().slice(0, 5) : ''}
                                                        className="w-full border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                                                        onChange={(e) => {
                                                            const newSchedules = [...pausedSchedules];
                                                            newSchedules[index].start_time = e.target.value;
                                                            setPausedSchedules(newSchedules);
                                                        }}
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-medium text-gray-700 mb-1">
                                                        End Time
                                                    </label>
                                                    <input
                                                        type="time"
                                                        defaultValue={schedule.end_time ? new Date(schedule.end_time).toTimeString().slice(0, 5) : ''}
                                                        className="w-full border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                                                        onChange={(e) => {
                                                            const newSchedules = [...pausedSchedules];
                                                            newSchedules[index].end_time = e.target.value;
                                                            setPausedSchedules(newSchedules);
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        {schedule.staff && (
                                            <div className="mt-2 text-xs text-gray-500">
                                                Staff: {schedule.staff.staff_name || 'N/A'}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="sticky bottom-0 bg-white pt-4 pb-2 mt-6 border-t flex justify-end gap-3">
                            <Button
                              variant='secondary'
                                onClick={() => {
                                    setPlayModalOpen(false);
                                    setSelectedBatch(null);
                                    setPausedSchedules([]);
                                }}
                            >
                                Cancel
                            </Button>
                            <Button
                            variant='primary'
                                onClick={() => confirmPlay(pausedSchedules)}
                            >
                                <IconPlayerPlay className="w-4 h-4 mr-2" />
                                Resume Schedule
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default ManageSchedule;
