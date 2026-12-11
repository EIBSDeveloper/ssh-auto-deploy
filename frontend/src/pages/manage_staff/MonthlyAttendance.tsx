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
import IconListCheck from '../../components/Icon/IconListCheck';
import MonthPicker from '../../components/MonthPicker';
import IconSearch from '../../components/Icon/IconSearch';
import IconChevronLeft from '../../components/Icon/IconChevronLeft';
import IconChevronRight from '../../components/Icon/IconChevronRight';
import api from '../../api/axios';
import config from '../../config';

interface AttendanceRecord {
    in: string | null;
    out: string | null;
    status: 'Present' | 'Absent' | 'Late' | 'Half Day';
}

interface StaffMonthly {
    id: number;
    name: string;
    avatar: string;
    role: string;
    department: string;
    attendance: Record<string, AttendanceRecord | null>;
}

interface PaginationData {
    current_page: number;
    per_page: number;
    total: number;
    last_page: number;
    from: number;
    to: number;
}

const MonthlyAttendance = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    useEffect(() => {
        dispatch(setPageTitle('Manage Monthly Attendance'));
    }, [dispatch]);

    const [staffData, setStaffData] = useState<StaffMonthly[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedMonth, setSelectedMonth] = useState<Date>(new Date());
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [selectedDepartment, setSelectedDepartment] = useState('');
    const [departments, setDepartments] = useState<{ id: number; name: string }[]>([]);
    const [pagination, setPagination] = useState<PaginationData>({
        current_page: 1,
        per_page: 25,
        total: 0,
        last_page: 1,
        from: 0,
        to: 0
    });
    const [monthInfo, setMonthInfo] = useState({
        year: new Date().getFullYear(),
        month: new Date().getMonth() + 1,
        days_in_month: 30,
        month_name: ''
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

    // Fetch departments
    const fetchDepartments = useCallback(async () => {
        try {
            const response = await api.get('/staff-attendance/departments');
            if (response.data.status) {
                setDepartments(response.data.data);
            }
        } catch (error) {
            console.error('Failed to fetch departments:', error);
        }
    }, []);

    // Fetch monthly attendance data
    const fetchAttendance = useCallback(async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams({
                year: selectedMonth.getFullYear().toString(),
                month: (selectedMonth.getMonth() + 1).toString(),
                page: pagination.current_page.toString(),
                per_page: pagination.per_page.toString(),
                search: debouncedSearch,
                ...(selectedDepartment && { department_id: selectedDepartment })
            });

            const response = await api.get(`/staff-attendance/monthly?${params}`);

            if (response.data.status) {
                const staffWithImages = response.data.data.data.map((staff: any) => ({
                    ...staff,
                    avatar: getImageUrl(staff.avatar)
                }));
                setStaffData(staffWithImages);
                setPagination({
                    current_page: response.data.data.current_page,
                    per_page: response.data.data.per_page,
                    total: response.data.data.total,
                    last_page: response.data.data.last_page,
                    from: response.data.data.from,
                    to: response.data.data.to
                });
                setMonthInfo(response.data.month_info);
            }
        } catch (error) {
            console.error('Failed to fetch monthly attendance:', error);
        } finally {
            setLoading(false);
        }
    }, [selectedMonth, pagination.current_page, pagination.per_page, debouncedSearch, selectedDepartment]);

    useEffect(() => {
        fetchDepartments();
    }, [fetchDepartments]);

    useEffect(() => {
        fetchAttendance();
    }, [fetchAttendance]);

    const handlePageChange = (page: number) => {
        if (page >= 1 && page <= pagination.last_page) {
            setPagination(prev => ({ ...prev, current_page: page }));
        }
    };

    const handlePerPageChange = (perPage: number) => {
        setPagination(prev => ({ ...prev, per_page: perPage, current_page: 1 }));
    };

    const isWeekend = (year: number, month: number, day: number): boolean => {
        const d = new Date(year, month - 1, day);
        return d.getDay() === 0 || d.getDay() === 6;
    };

    // Skeleton Loader Component
    const SkeletonTable = () => (
        <div className="animate-pulse">
            <div className="overflow-x-auto">
                <table className="min-w-max border text-xs">
                    <thead>
                        <tr className="bg-gray-100">
                            <th className="p-3 text-left min-w-[200px]">Staff</th>
                            {Array.from({ length: 7 }).map((_, i) => (
                                <th key={i} className="p-2 text-center min-w-[100px]">
                                    <div className="h-8 bg-gray-200 rounded"></div>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {Array.from({ length: 5 }).map((_, i) => (
                            <tr key={i} className="border-t">
                                <td className="p-3">
                                    <div className="flex items-center gap-2">
                                        <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
                                        <div className="space-y-2">
                                            <div className="h-4 bg-gray-200 rounded w-24"></div>
                                            <div className="h-3 bg-gray-200 rounded w-16"></div>
                                        </div>
                                    </div>
                                </td>
                                {Array.from({ length: 7 }).map((_, j) => (
                                    <td key={j} className="text-center p-2">
                                        <div className="h-12 bg-gray-200 rounded"></div>
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );

    const tabData = [
        { id: 'directory', label: 'Directory', icon: <IconUser />, path: '/manage_staff' },
        { id: 'attendance', label: 'Attendance', icon: <IconCalendar />, path: '/manage_monthly_attendance' },
        { id: 'payroll', label: 'Payroll', icon: <IconCashBanknotes />, path: '/manage_payroll' },
        { id: 'performance', label: 'Performance', icon: <IconAward />, path: '/manage_performance' },
        { id: 'roles', label: 'Roles & Privileges', icon: <IconLock />, path: '/manage_user_role' },
    ];

    return (
        <>
            <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                <ul className="flex space-x-2 items-center">
                    <li>
                        <Link to="/manage_monthly_attendance" className="text-primary text-lg hover:underline">
                            Manage Monthly Attendance
                        </Link>
                    </li>
                    <li className="before:content-['/'] ml-2">
                        <span>Monthly View</span>
                    </li>
                </ul>
                <div className="flex items-center justify-end gap-2">
                    <Button variant="secondary" onClick={() => navigate('/manage_attendance')}>
                        <IconListCheck /> Daily View
                    </Button>
                </div>
            </div>

            <div className="pt-4">
                <div className="p-4 rounded-xl shadow-md bg-white w-full max-w-full overflow-hidden">
                    <div className="flex items-center justify-between gap-4 mb-4 flex-wrap">
                        <Tabs
                            tabs={tabData}
                            defaultTab="attendance"
                            onChange={(tabId) => {
                                const selectedTab = tabData.find(t => t.id === tabId);
                                if (selectedTab?.path) {
                                    navigate(selectedTab.path);
                                }
                            }}
                        />
                    </div>

                    {/* Filters */}
                    <div className="flex flex-wrap gap-4 mb-6">
                        <div className="flex-1 min-w-[200px]">
                            <MonthPicker
                                value={selectedMonth}
                                onChange={(date) => {
                                    setSelectedMonth(date ?? new Date());
                                    setPagination(prev => ({ ...prev, current_page: 1 }));
                                }}
                            />
                        </div>

                        <div className="flex-1 min-w-[250px]">
                            <div className="relative">
                                <input
                                    type="text"
                                    placeholder="Search staff..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="w-full border rounded-lg px-4 py-2 pl-10 focus:outline-none focus:ring-2 focus:ring-primary"
                                />
                                <IconSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                            </div>
                        </div>


                    </div>

                    {loading ? (
                        <SkeletonTable />
                    ) : (
                        <>
                            <div className="overflow-x-auto">
                                <table className="min-w-max border text-xs">
                                    <thead>
                                        <tr className="bg-gray-100">
                                            <th className="p-3 text-left min-w-[220px] sticky left-0 bg-white z-20">Staff</th>
                                            {Array.from({ length: monthInfo.days_in_month }, (_, i) => i + 1).map((day) => {
                                                const isWeekendDay = isWeekend(monthInfo.year, monthInfo.month, day);
                                                return (
                                                    <th
                                                        key={day}
                                                        className={`p-2 text-center min-w-[100px] ${isWeekendDay ? 'bg-gray-100 text-gray-400' : ''}`}
                                                    >
                                                        {`${String(day).padStart(2, '0')} / ${String(monthInfo.month).padStart(2, '0')}`}
                                                    </th>
                                                );
                                            })}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {staffData.map((staff) => (
                                            <tr key={staff.id} className="border-t hover:bg-gray-50">
                                                <td className="p-3 sticky left-0 bg-white z-10">
                                                    <div className="flex items-center gap-2">
                                                        <Avatar src={staff.avatar} size="sm" />
                                                        <div>
                                                            <div className="font-semibold text-sm">{staff.name}</div>
                                                            <div className="text-gray-400 text-xs">{staff.role}</div>
                                                            <div className="text-gray-400 text-xs">{staff.department}</div>
                                                        </div>
                                                    </div>
                                                </td>
                                                {Array.from({ length: monthInfo.days_in_month }, (_, i) => i + 1).map((day) => {
                                                    const dateKey = `${monthInfo.year}-${String(monthInfo.month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                                                    const record = staff.attendance?.[dateKey];
                                                    const isWeekendDay = isWeekend(monthInfo.year, monthInfo.month, day);

                                                    return (
                                                        <td
                                                            key={day}
                                                            className={`text-center p-2 ${isWeekendDay ? 'bg-gray-50' : ''}`}
                                                        >
                                                            {record ? (
                                                                <div className="flex flex-col items-center text-xs">
                                                                    <span className={`font-semibold ${
                                                                        record.status === 'Present' ? 'text-green-600' :
                                                                        record.status === 'Late' ? 'text-yellow-600' :
                                                                        record.status === 'Half Day' ? 'text-blue-600' :
                                                                        'text-red-600'
                                                                    }`}>
                                                                        {record.status === 'Present' ? 'P' :
                                                                         record.status === 'Late' ? 'L' :
                                                                         record.status === 'Half Day' ? 'H' : 'A'}
                                                                    </span>
                                                                    {record.in && (
                                                                        <span className="text-green-600 text-xs">{record.in}</span>
                                                                    )}
                                                                    {record.out && (
                                                                        <span className="text-red-500 text-xs">{record.out}</span>
                                                                    )}
                                                                </div>
                                                            ) : (
                                                                <span className="text-gray-300">—</span>
                                                            )}
                                                        </td>
                                                    );
                                                })}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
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
        </>
    );
};

export default MonthlyAttendance;
