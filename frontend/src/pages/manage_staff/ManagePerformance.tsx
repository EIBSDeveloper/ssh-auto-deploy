// src/pages/manage_staff/ManagePerformance.tsx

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
import user from '../../assets/images/auth/user.png';
import Avatar from '../../components/Avatar';
import IconStar from '../../components/Icon/IconStar';
import IconPencil from '../../components/Icon/IconPencil';
import IconRating from '../../components/Icon/IconRating';
import IconSearch from '../../components/Icon/IconSearch';
import IconChevronLeft from '../../components/Icon/IconChevronLeft';
import IconChevronRight from '../../components/Icon/IconChevronRight';
import IconRefresh from '../../components/Icon/IconRefresh';
import AddReview from '../../modals/manage_staff/AddReview';
import StaffPerformance from '../../modals/manage_staff/StaffPerformance';
import Badge from '../../components/Badge';
import IconListCheck from '../../components/Icon/IconListCheck';
import MonthPicker from '../../components/MonthPicker';
import api from '../../api/axios';
import { toast } from 'react-toastify';
import config from '../../config';
import IconEye from '../../components/Icon/IconEye';

interface KPIItem {
    id: number | null;
    metric_name: string;
    target: string | number;
    weightage: string | number;
    benchmark: string | number;
    achieved_value: string | number;
    achieved_notes: string;
    is_dynamic?: boolean;
    type?: string;
    batch_id?: number;
    is_achieved?: boolean;
    enrolled_count?: number;
    capacity?: number;
    kpi_target_month_end?: string;
    batch_code?: string;
    target_score?: number;
    actual_current?: string | number;
    actual_score?: number;
    actual_weightage?: number;
}

interface StaffPerformanceData {
    id: number;
    name: string;
    email: string;
    phone: string;
    avatar: string;
    role: string;
    department: string;
    rating: number;
    overall_score: number;
    total_incentive: number;
    incentive_eligible: boolean;
    review: {
        id: number;
        rating: number;
        comment: string;
        incentive: number;
        created_at: string;
    } | null;
    kpis: KPIItem[];
    summary: {
        total_kpis: number;
        total_weightage: number;
        average_score: number;
    } | null;
}

interface PaginationData {
    current_page: number;
    per_page: number;
    total: number;
    last_page: number;
    from: number;
    to: number;
}

const ManagePerformance = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    useEffect(() => {
        dispatch(setPageTitle('Manage Performance'));
    }, [dispatch]);

    const [staffData, setStaffData] = useState<StaffPerformanceData[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [selectedMonth, setSelectedMonth] = useState<Date>(new Date());
    const [pagination, setPagination] = useState<PaginationData>({
        current_page: 1,
        per_page: 10,
        total: 0,
        last_page: 1,
        from: 0,
        to: 0
    });
    const [open, setOpen] = useState(false);
    const [editOpen, setEditOpen] = useState(false);
    const [selectedStaff, setSelectedStaff] = useState<any>(null);

    const storageBaseUrl = config.storageUrl;

    const getImageUrl = (imagePath: string | null): string => {
        if (!imagePath) return user;
        if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
            return imagePath;
        }
        return `${storageBaseUrl}/${imagePath}`;
    };

    // Debounce search
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchTerm);
        }, 500);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    // Fetch performance data
    const fetchPerformanceData = useCallback(async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams({
                page: pagination.current_page.toString(),
                per_page: pagination.per_page.toString(),
                search: debouncedSearch,
                month: `${selectedMonth.getFullYear()}-${String(selectedMonth.getMonth() + 1).padStart(2, '0')}`
            });

            const response = await api.get(`/staff/performance?${params}`);

            if (response.data.status) {
                setStaffData(response.data.data.data);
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
            console.error('Failed to fetch performance data:', error);
            toast.error('Failed to load performance data');
        } finally {
            setLoading(false);
        }
    }, [pagination.current_page, pagination.per_page, debouncedSearch, selectedMonth]);

    useEffect(() => {
        fetchPerformanceData();
    }, [fetchPerformanceData]);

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
        fetchPerformanceData();
    };

    const handleSaveReview = async (data: any) => {
        try {
            const response = await api.post('/staff/review', {
                staff_id: data.staff_id,
                rating: data.rating,
                comment: data.comment,
                incentive: data.incentive || 0,
                month_year: selectedMonth.toISOString().split('T')[0].slice(0, 7)
            });

            if (response.data.status) {
                toast.success('Review added successfully');
                fetchPerformanceData();
                return true;
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to add review');
            return false;
        }
    };

    const handleUpdateReview = async (reviewId: number, data: any) => {
        try {
            const response = await api.put(`/staff/review/${reviewId}`, {
                rating: data.rating,
                comment: data.comment,
                incentive: data.incentive || 0
            });

            if (response.data.status) {
                toast.success('Review updated successfully');
                fetchPerformanceData();
                return true;
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to update review');
            return false;
        }
    };

    const tabData = [
        { id: 'directory', label: 'Directory', icon: <IconUser />, path: '/manage_staff' },
        { id: 'attendance', label: 'Attendance', icon: <IconCalendar />, path: '/manage_attendance' },
        { id: 'payroll', label: 'Payroll', icon: <IconCashBanknotes />, path: '/manage_payroll' },
        { id: 'performance', label: 'Performance', icon: <IconAward />, path: '/manage_performance' },
        { id: 'roles', label: 'Roles & Privileges', icon: <IconLock />, path: '/manage_user_role' },
    ];

    // Skeleton Card Component
    const SkeletonCard = () => (
        <div className="bg-white rounded-xl border shadow-sm p-5 animate-pulse">
            <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-gray-200 rounded-full"></div>
                    <div>
                        <div className="h-4 bg-gray-200 rounded w-32 mb-2"></div>
                        <div className="h-3 bg-gray-200 rounded w-24"></div>
                    </div>
                </div>
                <div className="w-16 h-8 bg-gray-200 rounded"></div>
            </div>
            <div className="mt-4">
                <div className="h-2 bg-gray-200 rounded-full"></div>
            </div>
            <div className="mt-4">
                <div className="h-20 bg-gray-200 rounded"></div>
            </div>
        </div>
    );

    // Group KPIs by dynamic/static for display
    const groupKPIs = (kpis: KPIItem[]) => {
        const staticKpis = kpis.filter(k => !k.is_dynamic);
        const batchKpis = kpis.filter(k => k.is_dynamic && k.type === 'batch_item');

        return {
            staticKpis,
            batchKpis,
            hasBatchKpis: batchKpis.length > 0
        };
    };

    return (
        <>
            <ul className="flex space-x-2 items-center">
                <li>
                    <Link to="/manage_performance" className="text-primary text-lg hover:underline">
                        Manage Performance
                    </Link>
                </li>
                <li className="before:content-['/'] ml-2">
                    <span>Staff Performance</span>
                </li>
            </ul>
            <div className="pt-4">
                <div className="p-4 rounded-xl shadow-md bg-white w-full max-w-full overflow-hidden">
                    <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
                        <Tabs
                            tabs={tabData}
                            defaultTab="performance"
                            onChange={(tabId) => {
                                const selectedTab = tabData.find(t => t.id === tabId);
                                if (selectedTab?.path) {
                                    navigate(selectedTab.path);
                                }
                            }}
                        />
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                            <MonthPicker
                                value={selectedMonth}
                                onChange={(date) => {
                                    setSelectedMonth(date ?? new Date());
                                    setPagination(prev => ({ ...prev, current_page: 1 }));
                                }}
                            />
                            <Button
                                variant="secondary"
                                onClick={() => navigate('/staff_performance_list')}
                            >
                                <IconListCheck />
                            </Button>

                        </div>
                    </div>

                    {/* Search Bar */}
                    <div className="flex justify-between items-center mb-4 gap-4 flex-wrap">
                        <div className="flex-1 min-w-[250px]">
                            <div className="relative">
                                <input
                                    type="text"
                                    placeholder="Search by Staff Name, Role..."
                                    value={searchTerm}
                                    onChange={(e) => handleSearch(e.target.value)}
                                    className="w-full border rounded-lg px-4 py-2 pl-10 focus:outline-none focus:ring-2 focus:ring-primary"
                                />
                                <IconSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                            </div>
                        </div>
                    </div>

                    {/* Staff Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {loading ? (
                            Array.from({ length: pagination.per_page }).map((_, index) => (
                                <SkeletonCard key={index} />
                            ))
                        ) : staffData.length === 0 ? (
                            <div className="col-span-2 text-center py-8 text-gray-500">
                                No staff performance data found
                            </div>
                        ) : (
                            staffData.map((staff) => {
                                const score = staff.overall_score || 0;
                                const { staticKpis, batchKpis, hasBatchKpis } = groupKPIs(staff.kpis || []);

                                return (
                                    <div key={staff.id} className="bg-white rounded-xl border shadow-sm p-5">
                                        <div className="flex items-start justify-between">
                                            <div className="flex items-center gap-3">
                                                <Avatar src={getImageUrl(staff.avatar)} size="md" />
                                                <div>
                                                    <div className="font-semibold text-sm">{staff.name}</div>
                                                    <div className="text-xs text-gray-500">{staff.role}</div>
                                                    <div className="text-xs text-gray-400">{staff.department}</div>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <Button
                                                    variant="primary"
                                                    onClick={() => {
                                                        setSelectedStaff(staff);
                                                        setEditOpen(true);
                                                    }}
                                                >
                                                    <IconEye />
                                                </Button>
                                            </div>
                                        </div>

                                        {/* Score and Incentive */}
                                        {/* <div className="mt-3 flex items-center justify-between">
                                            <div>
                                                <span className="text-xs text-gray-500">Performance Score</span>
                                                <div className="text-lg font-bold text-primary">{score}%</div>
                                            </div>
                                            <div className="text-right">
                                                <span className="text-xs text-gray-500">Incentive</span>
                                                <div className="text-lg font-bold text-green-600">
                                                    ₹ {staff.total_incentive?.toLocaleString() || 0}
                                                </div>
                                                {staff.incentive_eligible && (
                                                    <Badge color="success" className="text-xs">Eligible</Badge>
                                                )}
                                            </div>
                                        </div> */}

                                        {/* Progress Bar */}
                                        <div className="mt-2">
                                            <div className="w-full bg-gray-200 rounded-full h-2">
                                                <div
                                                    className={`h-2 rounded-full ${score >= 70 ? 'bg-green-500' : score >= 50 ? 'bg-yellow-500' : 'bg-red-500'}`}
                                                    style={{ width: `${Math.min(score, 100)}%` }}
                                                />
                                            </div>
                                        </div>

                                        {/* KPIs Section */}
                                        <div className="mt-4">
                                            <div className="text-dark text-sm font-medium mb-2">Key Performance Indicators</div>
                                            <div className="flex flex-col overflow-y-auto max-h-[200px] space-y-2">
                                                {/* Static KPIs */}
                                                {staticKpis.map((kpi) => {
                                                    const targetValue = parseFloat(kpi.target as string) || 0;
                                                    const actualValue = parseFloat(kpi.achieved_value as string) || 0;
                                                    const achievementPercent = targetValue > 0 ? (actualValue / targetValue) * 100 : 0;

                                                    return (
                                                        <div key={kpi.id || kpi.metric_name} className="bg-gray-100 rounded-md p-3">
                                                            <div className="flex justify-between text-xs">
                                                                <span className="text-dark text-xs font-semibold">{kpi.metric_name}</span>
                                                                <div className="flex gap-2">
                                                                    <span className="text-success text-sm font-bold">{actualValue}</span>
                                                                    <span>/</span>
                                                                    <span className="text-dark text-sm font-semibold">{targetValue}</span>
                                                                    <span className={`text-sm font-semibold ${achievementPercent >= 80 ? 'text-green-600' : achievementPercent >= 50 ? 'text-yellow-600' : 'text-red-600'}`}>
                                                                        {Math.round(achievementPercent)}%
                                                                    </span>
                                                                </div>
                                                            </div>
                                                            <div className="w-full bg-gray-200 rounded-full h-1 mt-1">
                                                                <div
                                                                    className={`h-1 rounded-full ${achievementPercent >= 80 ? 'bg-green-500' : achievementPercent >= 50 ? 'bg-yellow-500' : 'bg-red-500'}`}
                                                                    style={{ width: `${Math.min(achievementPercent, 100)}%` }}
                                                                />
                                                            </div>
                                                        </div>
                                                    );
                                                })}

                                                {/* Batch KPIs - grouped under Batch List */}
                                                {hasBatchKpis && (
                                                    <div className="bg-blue-50 rounded-md p-3 border border-blue-200">
                                                        <div className="text-dark text-xs font-semibold mb-2">Batch List</div>
                                                        {batchKpis.map((kpi) => {
                                                            const targetValue = parseFloat(kpi.target as string) || 0;
                                                            const actualValue = parseFloat(kpi.achieved_value as string) || 0;
                                                            const achievementPercent = targetValue > 0 ? (actualValue / targetValue) * 100 : 0;
                                                            const isAchieved = kpi.is_achieved || false;

                                                            return (
                                                                <div key={kpi.batch_id || kpi.metric_name} className="flex justify-between items-center py-1 border-b border-blue-100 last:border-0">
                                                                    <div className="flex items-center gap-2">
                                                                        <span className="text-xs text-gray-700">{kpi.metric_name}</span>
                                                                        {kpi.batch_code && (
                                                                            <span className="text-xs text-gray-400">({kpi.batch_code})</span>
                                                                        )}
                                                                        {isAchieved && (
                                                                            <Badge color="success" className="text-xs">✓</Badge>
                                                                        )}
                                                                    </div>
                                                                    <div className="flex gap-2 text-xs">
                                                                        <span className="text-success font-semibold">{actualValue}</span>
                                                                        <span>/</span>
                                                                        <span className="text-dark font-semibold">{targetValue}</span>
                                                                        <span className={`font-semibold ${isAchieved ? 'text-green-600' : 'text-yellow-600'}`}>
                                                                            {isAchieved ? '✓' : `${Math.round(achievementPercent)}%`}
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                )}

                                                {/* {!staticKpis.length && !hasBatchKpis && (
                                                    <div className="text-center text-gray-400 text-sm py-2">
                                                        No KPIs set for this staff
                                                    </div>
                                                )} */}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>

                    {/* Pagination */}
                    {!loading && staffData.length > 0 && (
                        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mt-6 pt-4 border-t">
                            <div className="text-sm text-gray-600">
                                Showing <strong>{pagination.from}</strong> to <strong>{pagination.to}</strong> of{' '}
                                <strong>{pagination.total}</strong> entries
                            </div>
                            <div className="flex items-center gap-4">
                                <div className="flex items-center gap-2">
                                    <span className="text-sm text-gray-600">Show</span>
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
                                        className="w-9 h-9 flex items-center justify-center border rounded-full disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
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
                                                                : 'border hover:bg-gray-50'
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
                                        className="w-9 h-9 flex items-center justify-center border rounded-full disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                                    >
                                        <IconChevronRight className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <StaffPerformance
                open={editOpen}
                onClose={() => {
                    setEditOpen(false);
                    setSelectedStaff(null);
                }}
                onSave={(data) => handleUpdateReview(selectedStaff?.review?.id, data)}
                data={selectedStaff}
            />
        </>
    );
};

export default ManagePerformance;
