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
import Datepicker from '../../components/Datepicker';
import IconAssign from '../../components/Icon/IconAssign';
import IconChevronLeft from '../../components/Icon/IconChevronLeft';
import IconChevronRight from '../../components/Icon/IconChevronRight';
import IconSearch from '../../components/Icon/IconSearch';
import api from '../../api/axios';
import { toast } from 'react-toastify';
import config from '../../config';
import SwapStaff from '../../modals/manage_staff/SwapStaff';
import UpdateAttendanceModal from '../../modals/manage_staff/UpdateAttendance';
import { useAuth } from '../../hooks/useAuth';
import IconEdit from '../../components/Icon/IconEdit';
interface StaffAttendance {
    id: number;
    name: string;
    avatar: string;
    role: string;
    department: string;
    class_count: number;
    todayStatus: 'Present' | 'Absent' | 'Late' | 'Half Day';
    punchIn: string | null;
    punchOut: string | null;
    attendance_id: number | null;
    has_attendance: boolean;
}

interface PaginationData {
    current_page: number;
    per_page: number;
    total: number;
    last_page: number;
    from: number;
    to: number;
}

interface UpdateData {
    id: number;
    staff_id: number;
    date: string;
    attendance: string;
    login_at: string | null;
    logout_at: string | null;
}

const ManageAttendance = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    useEffect(() => {
        dispatch(setPageTitle('Manage Attendance'));
    }, [dispatch]);
    const { hasPermission, hasAnyPermission, getMenuActions } = useAuth();
    const [staffData, setStaffData] = useState<StaffAttendance[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedDate, setSelectedDate] = useState<Date>(new Date());
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [selectedDepartment, setSelectedDepartment] = useState('');
    const [departments, setDepartments] = useState<{ id: number; name: string }[]>([]);
    const [statusFilter, setStatusFilter] = useState('all');
    const [updateModalOpen, setUpdateModalOpen] = useState(false);
    const [currentDate, setCurrentDate] = useState(new Date().toISOString().split('T')[0]);
    const [pagination, setPagination] = useState<PaginationData>({
        current_page: 1,
        per_page: 25,
        total: 0,
        last_page: 1,
        from: 0,
        to: 0
    });
    const [rescheduleModalOpen, setRescheduleModalOpen] = useState(false);
    const [selectedStaff, setSelectedStaff] = useState<StaffAttendance | null>(null);

     const handleUpdateAttendance = (staff: StaffAttendance) => {
        setSelectedStaff(staff);
        setUpdateModalOpen(true);
    };

    const handleAttendanceUpdated = (updatedData: UpdateData) => {
        // Refresh the attendance list
        fetchAttendance();
        // Optional: You can use updatedData if needed
        console.log('Updated attendance data:', updatedData);
    };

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

    // Fetch attendance data
    const fetchAttendance = useCallback(async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams({
                date: selectedDate.toISOString().split('T')[0],
                page: pagination.current_page.toString(),
                per_page: pagination.per_page.toString(),
                search: debouncedSearch,
                ...(selectedDepartment && { department_id: selectedDepartment }),
                ...(statusFilter !== 'all' && { status: statusFilter })
            });

            const response = await api.get(`/staff-attendance/daily?${params}`);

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
            }
        } catch (error) {
            console.error('Failed to fetch attendance:', error);
            toast.error('Failed to load attendance data');
        } finally {
            setLoading(false);
        }
    }, [selectedDate, pagination.current_page, pagination.per_page, debouncedSearch, selectedDepartment, statusFilter]);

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

    const handleReschedule = (staff: StaffAttendance) => {
        setSelectedStaff(staff);
        setRescheduleModalOpen(true);
    };

    // const handleSaveReschedule = async (data: any) => {
    //     try {
    //         const response = await api.post('/staff-attendance/reschedule', {
    //             staff_id: selectedStaff?.id,
    //             date: selectedDate.toISOString().split('T')[0],
    //             login_at: data.punchIn,
    //             logout_at: data.punchOut,
    //             attendance_type: data.status.toLowerCase()
    //         });

    //         if (response.data.status) {
    //             toast.success('Attendance rescheduled successfully');
    //             setRescheduleModalOpen(false);
    //             fetchAttendance(); // Refresh data
    //         }
    //     } catch (error) {
    //         console.error('Failed to reschedule:', error);
    //         toast.error('Failed to reschedule attendance');
    //     }
    // };

    const handleSaveReschedule = async (data: any) => {
        try {
            // Safely get the attendance status
            const attendanceStatus = data.status || data.attendance?.attendance;
            if (!attendanceStatus) {
                toast.error('Attendance status missing in response');
                return;
            }

            const response = await api.post('/staff-attendance/reschedule', {
                staff_id: selectedStaff?.id,
                date: selectedDate.toISOString().split('T')[0],
                login_at: data.punchIn,
                logout_at: data.punchOut,
                attendance_type: attendanceStatus.toLowerCase()
            });

            if (response.data.status) {
                toast.success('Attendance rescheduled successfully');
                setRescheduleModalOpen(false);
                fetchAttendance();
            }
        } catch (error) {
            console.error('Failed to reschedule:', error);
            toast.error('Failed to reschedule attendance');
        }
    };

    // Skeleton Loader Component
    const SkeletonRow = () => (
        <tr className="border-t animate-pulse">
            <td className="p-4">
                <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-gray-200 rounded-full"></div>
                    <div className="space-y-2">
                        <div className="h-4 bg-gray-200 rounded w-32"></div>
                        <div className="h-3 bg-gray-200 rounded w-24"></div>
                    </div>
                </div>
            </td>
            <td className="p-4">
                <div className="h-6 bg-gray-200 rounded w-20"></div>
            </td>
            <td className="p-4">
                <div className="h-4 bg-gray-200 rounded w-16"></div>
            </td>
            <td className="p-4">
                <div className="space-y-1">
                    <div className="h-4 bg-gray-200 rounded w-20"></div>
                    <div className="h-4 bg-gray-200 rounded w-20"></div>
                </div>
            </td>
            <td className="p-4">
                <div className="h-8 bg-gray-200 rounded w-8"></div>
            </td>
        </tr>
    );

    const tabData = [
        { id: 'directory', label: 'Directory', icon: <IconUser />, path: '/manage_staff' },
        { id: 'attendance', label: 'Attendance', icon: <IconCalendar />, path: '/manage_attendance' },
        { id: 'payroll', label: 'Payroll', icon: <IconCashBanknotes />, path: '/manage_payroll' },
        { id: 'performance', label: 'Performance', icon: <IconAward />, path: '/manage_performance' },
        { id: 'roles', label: 'Roles & Privileges', icon: <IconLock />, path: '/manage_user_role' },
    ];

    return (
        <>
            <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                <ul className="flex space-x-2 items-center">
                    <li>
                        <Link to="/manage_attendance" className="text-primary text-lg hover:underline">
                            Manage Attendance
                        </Link>
                    </li>
                    <li className="before:content-['/'] ml-2">
                        <span>Daily View</span>
                    </li>
                </ul>
                <div className="flex items-center justify-end gap-2">
                    <Button
                        variant="secondary"
                        onClick={() => navigate('/manage_monthly_attendance')}
                    >
                        <IconCalendar /> Monthly View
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
                            <Datepicker
                                value={selectedDate}
                                onChange={(date: Date | Date[] | null) => {
                                    if (date instanceof Date) {
                                        setSelectedDate(date);
                                        setPagination(prev => ({ ...prev, current_page: 1 }));
                                    }
                                }}
                                placeholder="Select date"
                            />
                        </div>

                        <div className="flex-1 min-w-[200px]">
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

                    {/* Table */}
                    <div className="overflow-x-auto">
                        <table className="w-full border text-sm">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Staff</th>
                                    <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Today's Status</th>
                                    <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Classes Count</th>
                                    <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Punch In / Out</th>
                                    <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    Array.from({ length: pagination.per_page }).map((_, index) => (
                                        <SkeletonRow key={index} />
                                    ))
                                ) : staffData.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="text-center py-8 text-gray-500">
                                            No staff records found
                                        </td>
                                    </tr>
                                ) : (
                                    staffData.map((staff) => (
                                        <tr key={staff.id} className="border-t hover:bg-gray-50 transition-colors">
                                            <td className="p-4">
                                                <div className="flex items-center gap-3">
                                                    <Avatar src={staff.avatar} size="md" />
                                                    <div>
                                                        <div className="font-semibold">{staff.name}</div>
                                                        <div className="text-xs text-gray-500">{staff.role}</div>
                                                    </div>
                                                </div>
                                            </td>

                                            <td className="p-4">
                                                <span className={`text-xs px-3 py-1 rounded-full font-semibold ${
                                                    staff.todayStatus === 'Present' ? 'bg-green-100 text-green-600' :
                                                    staff.todayStatus === 'Absent' ? 'bg-red-100 text-red-600' :
                                                    staff.todayStatus === 'Late' ? 'bg-yellow-100 text-yellow-600' :
                                                    'bg-blue-100 text-blue-600'
                                                }`}>
                                                    {staff.todayStatus}
                                                </span>
                                            </td>
                                             <td className="p-4">
                                                {staff.class_count > 0 ? (
                                                    <span className="inline-flex items-center justify-center px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-700">
                                                        {staff.class_count} {staff.class_count === 1 ? 'Class' : 'Classes'}
                                                    </span>
                                                ) : (
                                                    <span className="text-gray-400 text-xs">No classes</span>
                                                )}
                                            </td>
                                            <td className="p-4">
                                                <div className="flex flex-col gap-1">
                                                    <span className="text-green-600">
                                                        In: {staff.punchIn || '-'}
                                                    </span>
                                                    <span className="text-red-500">
                                                        Out: {staff.punchOut || '-'}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="p-4">
                                                {/* Reschedule button - only for absent staff with permission */}
                                                {staff.todayStatus === 'Absent' && hasPermission('staff.reschedule') && (
                                                    <button
                                                        onClick={() => handleReschedule(staff)}
                                                        className="text-primary hover:text-blue-700 transition-colors mr-2"
                                                        title="Reschedule Attendance"
                                                    >
                                                        <IconAssign className="w-5 h-5" />
                                                    </button>
                                                )}

                                                    <button
                                                        onClick={() => handleUpdateAttendance(staff)}
                                                        className="text-primary hover:text-blue-700 transition-colors"
                                                        title="Update Attendance"
                                                    >
                                                        <IconEdit className="w-5 h-5" />
                                                    </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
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
                </div>
            </div>

            <SwapStaff
                open={rescheduleModalOpen}
                onClose={() => setRescheduleModalOpen(false)}
                onSave={() => {
                    fetchAttendance(); // Just refresh the data
                    setRescheduleModalOpen(false); // Close modal (optional, since SwapStaff also calls onClose)
                }}
                staffName={selectedStaff?.name || ''}
                date={selectedDate}
                staffId={selectedStaff?.id}
            />
             {/* Modal */}
            <UpdateAttendanceModal
                open={updateModalOpen}
                onClose={() => {
                    setUpdateModalOpen(false);
                    setSelectedStaff(null);
                }}
                onUpdate={handleAttendanceUpdated}
                staff={selectedStaff}
                selectedDate={currentDate}
            />
        </>
    );
};

export default ManageAttendance;
