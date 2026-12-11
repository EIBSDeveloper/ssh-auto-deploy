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
import IconRating from '../../components/Icon/IconRating';
import IconStar from '../../components/Icon/IconStar';
import IconLayout from '../../components/Icon/IconLayout';
import IconSearch from '../../components/Icon/IconSearch';
import IconChevronLeft from '../../components/Icon/IconChevronLeft';
import IconChevronRight from '../../components/Icon/IconChevronRight';
import IconRefresh from '../../components/Icon/IconRefresh';
import MonthPicker from '../../components/MonthPicker';
import AddReview from '../../modals/manage_staff/AddReview';
import api from '../../api/axios';
import { toast } from 'react-toastify';
import config from '../../config';

interface PerformanceData {
    id: number;
    name: string;
    email: string;
    phone: string;
    avatar: string;
    role: string;
    department: string;
    performanceScore: number;
    incentive: number;
    rating: number;
    review: string;
    overall_score: number;
}

interface PaginationData {
    current_page: number;
    per_page: number;
    total: number;
    last_page: number;
    from: number;
    to: number;
}

const StaffPerformance = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    useEffect(() => {
        dispatch(setPageTitle('Staff Performance'));
    }, [dispatch]);
    const [open, setOpen] = useState(false);
    const [staffData, setStaffData] = useState<PerformanceData[]>([]);
    const [performanceData, setPerformanceData] = useState<PerformanceData[]>([]);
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
                const transformedData = response.data.data.data.map((staff: any) => ({
                    id: staff.id,
                    name: staff.name,
                    email: staff.email,
                    phone: staff.phone,
                    avatar: getImageUrl(staff.avatar),
                    role: staff.role,
                    department: staff.department,
                    performanceScore: staff.overall_score || 0,
                    incentive: staff.review?.incentive || 0,
                    rating: staff.review?.rating || staff.rating || 0,
                    review: staff.review?.comment || 'No review yet',
                    overall_score: staff.overall_score || 0
                }));

                setPerformanceData(transformedData);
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

    // Get score color
    const getScoreColor = (score: number) => {
        if (score >= 90) return "bg-green-100 text-green-600";
        if (score >= 75) return "bg-blue-100 text-blue-600";
        if (score >= 60) return "bg-yellow-100 text-yellow-600";
        return "bg-red-100 text-red-600";
    };

    const tabData = [
        { id: 'directory', label: 'Directory', icon: <IconUser />, path: '/manage_staff' },
        { id: 'attendance', label: 'Attendance', icon: <IconCalendar />, path: '/manage_attendance' },
        { id: 'payroll', label: 'Payroll', icon: <IconCashBanknotes />, path: '/manage_payroll' },
        { id: 'performance', label: 'Performance', icon: <IconAward />, paths: ['/manage_performance', '/staff_performance_list']},
        { id: 'roles', label: 'Roles & Privileges', icon: <IconLock />, path: '/manage_user_role' },
    ];

    // Skeleton Row Component
    const SkeletonRow = () => (
        <tr className="animate-pulse border-b border-gray-100">
            <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
                    <div>
                        <div className="h-4 bg-gray-200 rounded w-32 mb-2"></div>
                        <div className="h-3 bg-gray-200 rounded w-20"></div>
                    </div>
                </div>
             </td>
            <td className="px-4 py-3">
                <div className="h-6 bg-gray-200 rounded w-16"></div>
             </td>
            <td className="px-4 py-3">
                <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-gray-200 rounded"></div>
                    <div className="h-4 bg-gray-200 rounded w-12"></div>
                </div>
             </td>
            <td className="px-4 py-3">
                <div className="h-6 bg-gray-200 rounded w-24"></div>
             </td>
            <td className="px-4 py-3">
                <div className="h-4 bg-gray-200 rounded w-40"></div>
             </td>
         </tr>
    );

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

    return (
        <>
            <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                <ul className="flex space-x-2 items-center">
                    <li>
                        <Link to="/staff_performance_list" className="text-primary text-lg hover:underline">
                            Staff Performance
                        </Link>
                    </li>
                    <li className="before:content-['/'] ml-2">
                        <span>Performance List</span>
                    </li>
                </ul>
            </div>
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
                                onClick={() => navigate('/manage_performance')}
                            >
                                <IconLayout />
                            </Button>

                        </div>
                    </div>

                    {/* Search Bar */}
                    <div className="flex justify-between items-center mb-4 gap-4 flex-wrap">
                        <div className="flex-1 min-w-[250px]">
                            <div className="relative">
                                <input
                                    type="text"
                                    placeholder="Search by Staff Name, Role, Department..."
                                    value={searchTerm}
                                    onChange={(e) => handleSearch(e.target.value)}
                                    className="w-full border rounded-lg px-4 py-2 pl-10 focus:outline-none focus:ring-2 focus:ring-primary"
                                />
                                <IconSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                            </div>
                        </div>
                    </div>

                    {/* Table */}
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-gray-50 border-b border-gray-200">
                                <tr>
                                    <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Staff</th>
                                    <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Score</th>
                                    <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Rating</th>
                                    <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Incentive</th>
                                    <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Review</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {loading ? (
                                    Array.from({ length: pagination.per_page }).map((_, index) => (
                                        <SkeletonRow key={index} />
                                    ))
                                ) : performanceData.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="text-center py-8 text-gray-500">
                                            No performance data found
                                        </td>
                                    </tr>
                                ) : (
                                    performanceData.map((staff) => (
                                        <tr key={staff.id} className="hover:bg-gray-50 transition-colors">
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-3">
                                                    <Avatar src={staff.avatar} size="md" />
                                                    <div>
                                                        <div className="font-bold text-md">{staff.name}</div>
                                                        <div className="text-xs text-gray-500">{staff.role}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className={`px-2 py-1 rounded-md text-xs font-semibold ${getScoreColor(staff.performanceScore)}`}>
                                                    {staff.performanceScore}%
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-1">
                                                    <IconStar className="text-yellow-400 w-4 h-4" />
                                                    <span className="text-md font-bold">{staff.rating}</span>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className="bg-emerald-100 text-emerald-600 px-2 py-1 rounded-md text-xs font-semibold">
                                                    ₹ {staff.incentive.toLocaleString()}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="text-md text-gray-900 max-w-[300px] truncate" title={staff.review}>
                                                    {staff.review}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {!loading && performanceData.length > 0 && (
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

              <AddReview
                open={open}
                onClose={() => setOpen(false)}
                onSave={handleSaveReview}
                staffList={staffData}
                selectedMonth={selectedMonth}
            />
        </>
    );
};

export default StaffPerformance;
