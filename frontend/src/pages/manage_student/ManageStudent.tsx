import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useEffect, useState, useCallback } from 'react';
import { setPageTitle } from '../../store/themeConfigSlice';
import Button from '../../components/Buttons';
import user from '../../assets/images/auth/user.png';
import Dropdown from '../../components/Dropdown';
import Badge from '../../components/Badge';
import Avatar from '../../components/Avatar';
import IconPlus from '../../components/Icon/IconPlus';
import IconMail from '../../components/Icon/IconMail';
import IconPhone from '../../components/Icon/IconPhone';
import IconHorizontalDots from '../../components/Icon/IconHorizontalDots';
import IconPencil from '../../components/Icon/IconPencil';
import IconTrashLines from '../../components/Icon/IconTrashLines';
import DeleteModal from '../../modals/DeleteModal';
import IconEye from '../../components/Icon/IconEye';
import IconUser from '../../components/Icon/IconUser';
import IconBook from '../../components/Icon/IconBook';
import IconCalendar from '../../components/Icon/IconCalendar';
import IconCreditCard from '../../components/Icon/IconCreditCard';
import IconChevronLeft from '../../components/Icon/IconChevronLeft';
import IconChevronRight from '../../components/Icon/IconChevronRight';
import IconFilter from '../../components/Icon/IconFilter';
import IconX from '../../components/Icon/IconX';
import IconSearch from '../../components/Icon/IconSearch';
import IconCaretDown from '../../components/Icon/IconCaretDown';
import AddStudent from '../../modals/manage_student/AddStudent';
import EditStudent from '../../modals/manage_student/EditStudent';
import FeeSchedule from '../../modals/manage_student/FeeSchedule';
import FeeUpdate from '../../modals/manage_student/FeeUpdate';
import AddSocialMediaLink from '../../modals/manage_student/AddSocialMediaLink';
import BatchExtended from '../../modals/manage_student/BatchExtended';
import IconLink from '../../components/Icon/IconLink';
import DropModal from '../../modals/manage_student/DropModal';
import api from '../../api/axios';
import { toast } from 'react-toastify';
import config from '../../config';
import { encodeId } from '../../utils/hashId';
import { useAuth } from '../../hooks/useAuth';
import AssignBatchModal from '../../modals/manage_student/AssignBatch';

// In your ManageStudent component, update the StudentData interface
interface StudentData {
    id: number;
    std_id: string;
    student_name: string;
    student_mobile: string;
    student_email: string;
    user_name: string;
    decode: string;
    status: string;
    enrollment_date: string;
    address: string;
    schedule: number;
    schedule_id?: number | null;  // Add this - for the schedule ID
    fee_schedule_id?: number | null;  // Add this - alternative name
    emergency_contact_name: string;
    emergency_contact_number: string;
    date_of_birth: string;
    created_at: string;
    profile_photo: string | null;
    course_name: string;
    batch_name: string;
    course_id: number | null;
    batch_id: number | null;
    total_fees: number;
    fees_paid: number;
    balance_amount: number;
    batch_over: boolean;
    is_absent: boolean;
    social_links?: any[];
    training_id?: number | null;  // Add this if needed

    // Add these for batch management
    trainings?: any[]; // Active trainings
    archived_trainings?: any[]; // Archived trainings
}
type SelectedStudent = {
  id: number;
  student_name: string;
  student_code: string;
  profile_photo: string | null;
};

interface PaginationData {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number;
    to: number;
}

interface Filters {
    status: string;
    course_id: string;
    batch_id: string;
    date_from: string;
    date_to: string;
}
interface SocialMediaData {
    id: number;
    student_name: string;
    student_code: string;
    profile_photo: string | null;
    social_links?: any[];
}

// types/student.ts or at the top of your component
type StatusType = "active" | "inactive" | "drop" | "completed";

const statusColors: Record<StatusType, "success" | "danger" | "warning" | "info" | "secondary"> = {
    active: "success",
    inactive: "danger",
    drop: "warning",
    completed: "info",
};

// Status list with conditions for when they can be changed
const getAvailableStatuses = (currentStatus: string, batchOver: boolean, isAbsent: boolean) => {
    const allStatuses: StatusType[] = ["active", "inactive"];

    // If status is "completed" or "drop", cannot change status
    if (currentStatus === "completed" || currentStatus === "drop") {
        return [];
    }

    // Filter out current status
    return allStatuses.filter(status => status !== currentStatus);
};

// Get the display status (if batch_over is true, show as completed)
const getDisplayStatus = (student: any) => {
    // If batch is over, always show as completed
    if (student.batch_over) {
        return "completed";
    }
    // Otherwise show the actual status
    return student.status;
};

const statusLabels: Record<StatusType, string> = {
    active: "Active",
    inactive: "Inactive",
    drop: "Drop Out",
    completed: "Completed",
};

const statusList: StatusType[] = ["active", "inactive", "drop", "completed"];

// Skeleton Row Component for Table
const SkeletonRow = () => (
    <tr className="animate-pulse border-b border-gray-100">
        <td className="px-4 py-3.5">
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
                <div>
                    <div className="h-4 w-32 bg-gray-200 rounded mb-2"></div>
                    <div className="h-3 w-20 bg-gray-200 rounded"></div>
                </div>
            </div>
        </td>
        <td className="px-4 py-3.5">
            <div className="space-y-2">
                <div className="h-4 w-28 bg-gray-200 rounded"></div>
                <div className="h-3 w-36 bg-gray-200 rounded"></div>
            </div>
        </td>
        <td className="px-4 py-3.5">
            <div className="space-y-2">
                <div className="h-4 w-24 bg-gray-200 rounded"></div>
                <div className="h-3 w-28 bg-gray-200 rounded"></div>
            </div>
        </td>
        <td className="px-4 py-3.5">
            <div className="space-y-2">
                <div className="h-4 w-32 bg-gray-200 rounded"></div>
                <div className="h-3 w-20 bg-gray-200 rounded"></div>
            </div>
        </td>
        <td className="px-4 py-3.5">
            <div className="h-6 w-24 bg-gray-200 rounded-full"></div>
        </td>
        <td className="px-4 py-3.5">
            <div className="flex gap-2">
                <div className="h-8 w-8 bg-gray-200 rounded"></div>
                <div className="h-8 w-8 bg-gray-200 rounded"></div>
            </div>
        </td>
    </tr>
);

const ManageStudent = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { hasPermission, hasAnyPermission, getMenuActions } = useAuth();

    // State management
    const [students, setStudents] = useState<StudentData[]>([]);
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
    const [showFilters, setShowFilters] = useState(false);
    const [refresh, setRefresh] = useState(false);
    const [filters, setFilters] = useState<Filters>({
        status: '',
        course_id: '',
        batch_id: '',
        date_from: '',
        date_to: '',
    });

    // Modal states
    const [open, setOpen] = useState(false);
    const [editOpen, setEditOpen] = useState(false);
    const [feeOpen, setFeeOpen] = useState(false);
    const [feeUpdateOpen, setFeeUpdateOpen] = useState(false);
    const [feeData, setFeeData] = useState<StudentData | null>(null);
    const [editMode, setEditMode] = useState(false);
    const [scheduleId, setScheduleId] = useState<number | null>(null);
    const [editData, setEditData] = useState<any>(null);
    const [openSocialMedia, setOpenSocialMedia] = useState(false);
    const [socialData, setSocialData] = useState<SocialMediaData | null>(null);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [extendedBatchOpen, setExtendedBatchOpen] = useState(false);
    const [deleteRow, setDeleteRow] = useState<any>(null);
    const [selectedStudent, setSelectedStudent] = useState<SelectedStudent | undefined>();
    // Dropdown options
    const [courseOptions, setCourseOptions] = useState<{ value: string; label: string }[]>([]);
    const [batchOptions, setBatchOptions] = useState<{ value: string; label: string }[]>([]);


    // Add this state near other modal states
    const [batchAssignOpen, setBatchAssignOpen] = useState(false);
    const [selectedStudentForBatch, setSelectedStudentForBatch] = useState<any>(null);

    // Add this handler
    const handleAssignBatch = (student: any) => {
        setSelectedStudentForBatch({
            id: student.id,
            student_name: student.student_name,
            std_id: student.std_id,
            course_category_id: student.course_category_id, // If available
            // Pass any other needed data
        });
        setBatchAssignOpen(true);
    };

    useEffect(() => {
        dispatch(setPageTitle('Manage Students'));
    }, [dispatch]);

    // Fetch students from API
    const fetchStudents = useCallback(async (page = 1, search = searchTerm, filterParams = filters) => {
        setLoading(true);
        try {
            const params: any = {
                page,
                per_page: pagination.per_page,
            };

            if (search) params.search = search;
            if (filterParams.status) params.status = filterParams.status;
            if (filterParams.course_id) params.course_id = filterParams.course_id;
            if (filterParams.batch_id) params.batch_id = filterParams.batch_id;
            if (filterParams.date_from) params.date_from = filterParams.date_from;
            if (filterParams.date_to) params.date_to = filterParams.date_to;

            const response = await api.get('/student/lists', { params });

            if (response.data.status) {
                setStudents(response.data.data.data || []);
                setPagination({
                    current_page: response.data.data.current_page,
                    last_page: response.data.data.last_page,
                    per_page: response.data.data.per_page,
                    total: response.data.data.total,
                    from: response.data.data.from,
                    to: response.data.data.to,
                });
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to fetch students');
        } finally {
            setLoading(false);
        }
    }, [searchTerm, filters, pagination.per_page]);

    // Fetch courses and batches for filters
    useEffect(() => {
        const fetchFilterOptions = async () => {
            try {
                const [courseRes, batchRes] = await Promise.all([
                    api.get('/student/course'),
                    api.get('/student/batch'),
                ]);

                if (courseRes.data.status) {
                    const courses = courseRes.data.data?.data || courseRes.data.data || [];
                    setCourseOptions(courses.map((c: any) => ({
                        value: c.id.toString(),
                        label: c.course_name || c.name,
                    })));
                }

                if (batchRes.data.status) {
                    const batches = batchRes.data.data?.data || batchRes.data.data || [];
                    setBatchOptions(batches.map((b: any) => ({
                        value: b.id.toString(),
                        label: b.batch_name || b.name,
                    })));
                }
            } catch (error) {
                console.error('Failed to fetch filter options:', error);
            }
        };

        fetchFilterOptions();
    }, []);

    // Initial fetch
    useEffect(() => {
        fetchStudents();
    }, [fetchStudents]);

    // Search with debounce
    const handleSearch = (value: string) => {
        setSearchTerm(value);

        if (searchTimeout) {
            clearTimeout(searchTimeout);
        }

        const timeout = setTimeout(() => {
            fetchStudents(1, value, filters);
        }, 500);

        setSearchTimeout(timeout);
    };

    // Handle filter change
    const handleFilterChange = (key: string, value: string) => {
        const newFilters = { ...filters, [key]: value };
        setFilters(newFilters);
    };


    // Clear filters
    const clearFilters = () => {
        const emptyFilters = {
            status: '',
            course_id: '',
            batch_id: '',
            date_from: '',
            date_to: '',
        };
        setFilters(emptyFilters);
        fetchStudents(1, searchTerm, emptyFilters);
        setShowFilters(false);
    };

    // Handle status change
    const handleStatusChange = async (id: number, newStatus: string) => {
        try {
            const response = await api.put(`/student/update-status/${id}`, {
                status: newStatus,
            });

            if (response.data.status) {
                toast.success('Status updated successfully');
                // Update local state
                setStudents(prev =>
                    prev.map(student =>
                        student.id === id ? { ...student, status: newStatus } : student
                    )
                );
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to update status');
        }
    };

    // Pagination
    const handlePageChange = (page: number) => {
        if (page < 1 || page > pagination.last_page) return;
        fetchStudents(page, searchTerm, filters);
    };

    // Delete student
    const handleDelete = async () => {
        if (!deleteRow) return;

        try {
            // const response = await api.delete(`/student/delete/${deleteRow.id}`);
            // if (response.data.status) {
                // toast.success('Student deleted successfully');
                // fetchStudents(pagination.current_page, searchTerm, filters);
                setDeleteOpen(false);
                setDeleteRow(null);
            // }
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to delete student');
        }
    };




    // At the top of your file or from a config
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

    const handleViewStudent = (studentId:any) => {
        const encodedId = encodeId(studentId);
        navigate(`/student_view/${encodedId}`);
    };
    const handleRefresh = () => {
        fetchStudents(); // Refresh the student list
    };

    return (
        <>


            {/* Header */}
            <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
                <ul className="flex space-x-2 items-center">
                    <li>
                        <Link to="/manage_student" className="text-primary text-lg hover:underline">
                            Manage Students
                        </Link>
                    </li>
                    <li className="before:content-['/'] ml-2">
                        <span>Manage Students List</span>
                    </li>
                </ul>
                <div className="flex items-center gap-3">
                        {hasPermission('students.create') && (

                        <Button
                            icon={<IconPlus />}
                            iconPosition="left"
                            onClick={() => setOpen(true)}
                            className="whitespace-nowrap"
                        >
                            Add Student
                        </Button>
                        )}
                </div>
            </div>

            {/* Table */}
            <div className="pt-2">
                <div className="p-4 rounded-xl shadow-md bg-white w-full max-w-full overflow-hidden">
                    {/* Search and Filter Bar */}
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
                        <div className="relative w-full sm:w-80">
                            <IconSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Search by name, email or mobile..."
                                value={searchTerm}
                                onChange={(e) => handleSearch(e.target.value)}
                                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                            />
                        </div>
                        <div className="flex gap-2">
                            <Button
                                variant="secondary"
                                icon={<IconFilter />}
                                onClick={() => setShowFilters(!showFilters)}
                            >
                                Filters
                                {Object.values(filters).some(v => v) && (
                                    <span className="ml-1 px-1.5 py-0.5 bg-primary text-white text-xs rounded-full">
                                        {Object.values(filters).filter(v => v).length}
                                    </span>
                                )}
                            </Button>
                            {Object.values(filters).some(v => v) && (
                                <Button
                                    variant="secondary"
                                    icon={<IconX />}
                                    onClick={clearFilters}
                                >
                                    Clear
                                </Button>
                            )}
                        </div>
                    </div>

                    {/* Filter Panel */}
                    {showFilters && (
                        <div className="mb-4 p-4 bg-gray-50 rounded-lg border animate-slideDown">
                            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
                                {/* <div>
                                    <label className="block text-sm font-medium mb-1">Status</label>
                                    <select
                                        className="w-full p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                        value={filters.status}
                                        onChange={(e) => handleFilterChange('status', e.target.value)}
                                    >
                                        <option value="">All Status</option>
                                        <option value="0">Active</option>
                                        <option value="1">Inactive</option>
                                        <option value="4">Drop</option>
                                    </select>
                                </div> */}
                                <div>
                                    <label className="block text-sm font-medium mb-1">Course</label>
                                    <select
                                        className="w-full p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                        value={filters.course_id}
                                        onChange={(e) => handleFilterChange('course_id', e.target.value)}
                                    >
                                        <option value="">All Courses</option>
                                        {courseOptions.map(option => (
                                            <option key={option.value} value={option.value}>
                                                {option.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-1">Batch</label>
                                    <select
                                        className="w-full p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                        value={filters.batch_id}
                                        onChange={(e) => handleFilterChange('batch_id', e.target.value)}
                                    >
                                        <option value="">All Batches</option>
                                        {batchOptions.map(option => (
                                            <option key={option.value} value={option.value}>
                                                {option.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-1">Enrollment From</label>
                                    <input
                                        type="date"
                                        className="w-full p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                        value={filters.date_from}
                                        onChange={(e) => handleFilterChange('date_from', e.target.value)}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-1">Enrollment To</label>
                                    <input
                                        type="date"
                                        className="w-full p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                        value={filters.date_to}
                                        onChange={(e) => handleFilterChange('date_to', e.target.value)}
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="w-full max-w-full overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs bg-gray-50 border-b border-gray-200">
                                <tr>
                                    <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Student Member</th>
                                    <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Phone/Mail</th>
                                    <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Contact</th>
                                    <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Course/Batch</th>
                                    <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Status</th>
                                    <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {/* Skeleton Loading */}
                                {loading && Array.from({ length: pagination.per_page }).map((_, index) => (
                                    <SkeletonRow key={`skeleton-${index}`} />
                                ))}

                                {/* Student Rows */}
                                {!loading && students.map((student) => (
                                    <tr key={student.id} className="hover:bg-gray-50/50 transition-colors">
                                        {/* Student Member */}
                                        <td className="px-4 py-3.5">
                                            <div className="flex items-center gap-3">
                                                <Avatar
                                                    src={getImageUrl(student.profile_photo)}
                                                    size="md"
                                                    name={student.student_name?.charAt(0)?.toUpperCase()}
                                                />
                                                <div>
                                                    <div className="font-bold text-sm text-gray-900">
                                                        {student.student_name}
                                                    </div>
                                                    <div className="text-xs text-gray-500">
                                                        {student.std_id}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>

                                        {/* Phone/Mail */}
                                        <td className="px-4 py-3.5">
                                            <div className="text-sm">
                                                <div className="flex items-center gap-2 font-semibold text-gray-700">
                                                    <IconPhone className="w-5 h-5 text-gray-900" />
                                                    <span className="font-bold text-gray-900">{student.student_mobile}</span>
                                                </div>
                                                <div className="flex items-center gap-2 text-gray-500 mt-0.5">
                                                    <IconMail className="w-5 h-5 text-gray-900" />
                                                    <span className="text-xs">{student.student_email || '-'}</span>
                                                </div>
                                            </div>
                                        </td>

                                        {/* Emergency Contact */}
                                        <td className="px-4 py-3.5">
                                            <div className="text-sm">
                                                <div className="flex items-center gap-2 text-gray-600">
                                                    <IconUser className="w-5 h-5 text-gray-900" />
                                                    <span>{student.emergency_contact_name || 'N/A'}</span>
                                                </div>
                                                {student.emergency_contact_number && (
                                                <div className="flex items-center gap-2 text-gray-500 mt-0.5">
                                                    <IconPhone className="w-5 h-5 text-gray-900" />
                                                    <span className="text-xs">{student.emergency_contact_number}</span>
                                                </div>
                                                )}
                                            </div>
                                        </td>

                                        {/* Course/Batch */}
                                        <td className="px-4 py-3.5">
                                            <div className="text-sm">
                                                <div className="flex items-center gap-2 font-semibold text-gray-700">
                                                    <IconBook className="w-5 h-5 text-gray-900" />
                                                    <span>{student.course_name}</span>
                                                </div>
                                                <div className="flex items-center gap-2 text-gray-500 mt-0.5">
                                                    <IconCalendar className="w-5 h-5 text-gray-900" />
                                                    <span className="text-xs">{student.batch_name}</span>
                                                </div>
                                            </div>
                                        </td>

                                        {/* Status with Dropdown */}
                                        <td className="px-4 py-3.5">
                                            <div className="relative">
                                                {/* Get the display status based on batch_over */}
                                                {(() => {
                                                    const displayStatus = getDisplayStatus(student);
                                                    const isStatusLocked = displayStatus === "completed" ||
                                                                        displayStatus === "drop" ||
                                                                        student.batch_over;

                                                    // If status is locked (completed, drop, or batch_over) - show badge without dropdown
                                                    if (isStatusLocked) {
                                                        return (
                                                            <Badge
                                                                color={statusColors[displayStatus as StatusType] || "info"}
                                                                variant="outline"
                                                                className="text-xs"
                                                                rounded
                                                            >
                                                                {displayStatus.replace('_', ' ').replace(/\b\w/g, (c: string) => c.toUpperCase())}
                                                            </Badge>
                                                        );
                                                    }

                                                    // Otherwise show dropdown for active/inactive
                                                    return (
                                                        <Dropdown
                                                            btnClassName="cursor-pointer"
                                                            placement="bottom-end"
                                                            button={
                                                                <Badge
                                                                    color={statusColors[student.status as StatusType] || "info"}
                                                                    variant="outline"
                                                                    className="text-xs flex items-center gap-1 cursor-pointer"
                                                                    rounded
                                                                >
                                                                    {student.status.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())}
                                                                    <IconCaretDown className="w-3 h-3" />
                                                                </Badge>
                                                            }
                                                        >
                                                            <ul className="text-dark !py-0 font-semibold text-xs min-w-[160px]">
                                                                {getAvailableStatuses(student.status, student.batch_over, student.is_absent)
                                                                    .map((item) => (
                                                                        <li
                                                                            key={item}
                                                                            className="cursor-pointer px-2 py-1.5 hover:bg-gray-100"
                                                                            onMouseDown={(e) => {
                                                                                e.preventDefault();
                                                                                handleStatusChange(student.id, item);
                                                                            }}
                                                                        >
                                                                            <Badge
                                                                                color={statusColors[item]}
                                                                                variant="outline"
                                                                                className="text-xs w-full justify-start"
                                                                                rounded
                                                                            >
                                                                                {item.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())}
                                                                            </Badge>
                                                                        </li>
                                                                    ))}
                                                            </ul>
                                                        </Dropdown>
                                                    );
                                                })()}
                                            </div>
                                        </td>


                                        {/* Actions */}
                                        <td className="px-4 py-3.5">
                                            <div className="flex justify-start gap-2">
                                                {/* Batch Assign Button */}
                                                <button
                                                    onClick={() => handleAssignBatch(student)}
                                                    className="p-2 hover:bg-blue-50 rounded-lg transition-colors group"
                                                    title="Manage Batch Assignments"
                                                >
                                                    <IconBook className="w-5 h-5 text-gray-900 group-hover:text-blue-500" />
                                                </button>
                                                {student.schedule === 0 && (
                                                    <button
                                                        onClick={() => {
                                                            setFeeData(student);
                                                            setFeeOpen(true); // Opens the create modal
                                                        }}
                                                        className="p-2 hover:bg-primary/10 rounded-lg transition-colors group"
                                                        title="Create Fee Schedule"
                                                    >
                                                        <IconCreditCard className="w-5 h-5 text-gray-900 group-hover:text-primary" />
                                                    </button>
                                                )}

                                                {student.schedule === 1 && (
                                                    <button
                                                        onClick={() => {
                                                            setFeeData(student);
                                                            setEditMode(true);
                                                            // Fix: Ensure we pass either number or null, not undefined
                                                            const scheduleId = student.fee_schedule_id || student.schedule_id;
                                                            setScheduleId(scheduleId ?? null); // Use nullish coalescing to convert undefined to null
                                                            setFeeUpdateOpen(true);
                                                        }}
                                                        className="p-2 hover:bg-primary/10 rounded-lg transition-colors group"
                                                        title="Edit Fee Schedule"
                                                    >
                                                        <IconCreditCard className="w-5 h-5 text-gray-900 group-hover:text-primary" />
                                                    </button>
                                                )}

                                                <Dropdown
                                                    btnClassName="cursor-pointer"
                                                    placement="bottom-end"
                                                    button={
                                                        <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                                                            <IconHorizontalDots className="w-5 h-5 text-gray-500" />
                                                        </button>
                                                    }
                                                >
                                                   <ul className="text-dark dark:text-white-dark !py-0 font-semibold dark:text-white-light/90 min-w-[150px]">
                                                       {hasPermission('students.view') && (
                                                        <li
                                                            className="hover:bg-rose-700 hover:text-white cursor-pointer"
                                                            onMouseDown={() => handleViewStudent(student.id)}
                                                        >

                                                            <div className="flex gap-3 items-center px-3 py-2.5">
                                                                <IconEye className="w-5 h-5" />
                                                                <span className="text-md">View</span>
                                                            </div>

                                                        </li>
                                                        )}
                                                        {hasPermission('students.edit') && (

                                                        <li
                                                            className="hover:bg-rose-700 hover:text-white cursor-pointer"
                                                            onMouseDown={(e) => {
                                                                e.preventDefault();
                                                                e.stopPropagation();
                                                                setEditData(student);
                                                                setEditOpen(true);
                                                            }}
                                                        >
                                                            <div className="flex gap-3 items-center px-3 py-2.5">
                                                                <IconPencil className="w-5 h-5" />
                                                                <span className="text-md">Edit</span>
                                                            </div>
                                                        </li>
                                                        )}
                                                        <li
                                                            className="hover:bg-rose-700 hover:text-white cursor-pointer"
                                                            onMouseDown={(e) => {
                                                                e.preventDefault();
                                                                 setSocialData({
                                                                    id: student.id,
                                                                    student_name: student.student_name,
                                                                    student_code: student.std_id,
                                                                    profile_photo: student.profile_photo,
                                                                    social_links: student.social_links || []
                                                                });
                                                                setOpenSocialMedia(true);
                                                            }}
                                                        >
                                                            <div className="flex gap-4 items-center px-3 py-2">
                                                                <IconLink />
                                                                <span className="text-base fw-semibold">Social Media Link</span>
                                                            </div>
                                                        </li>
                                                        {student.batch_over && student.is_absent && (
                                                            <li
                                                                className="hover:bg-rose-700 hover:text-white cursor-pointer"
                                                                onMouseDown={(e) => {
                                                                    e.preventDefault();
                                                                    setSelectedStudent({
                                                                        id: student.id,
                                                                        student_name: student.student_name,
                                                                        student_code: student.std_id,
                                                                        profile_photo: student.profile_photo
                                                                    });
                                                                    setExtendedBatchOpen(true);
                                                                }}
                                                            >
                                                                <div className="flex gap-3 items-center px-3 py-2.5">
                                                                    <IconTrashLines className="w-5 h-5" />
                                                                    <span className="text-md">Extended Batch</span>
                                                                </div>
                                                            </li>
                                                        )}
                                                        <li
                                                            className="hover:bg-rose-700 hover:text-white cursor-pointer"
                                                            onMouseDown={(e) => {
                                                                 setDeleteRow({
                                                                    student_name: student.student_name,
                                                                    student_id: student.id,
                                                                });
                                                                setDeleteOpen(true);
                                                            }}
                                                        >
                                                            <div className="flex gap-3 items-center px-3 py-2.5">
                                                                <IconTrashLines className="w-5 h-5" />
                                                                <span className="text-md">Drop</span>
                                                            </div>
                                                        </li>
                                                    </ul>
                                                </Dropdown>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Empty State */}
                    {!loading && students.length === 0 && (
                        <div className="text-center py-16">
                            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <IconUser className="w-10 h-10 text-gray-400" />
                            </div>
                            <h3 className="text-lg font-medium text-gray-600 mb-2">No Students Found</h3>
                            <p className="text-gray-400 mb-6 max-w-md mx-auto">
                                {searchTerm || Object.values(filters).some(v => v)
                                    ? 'No students match your search criteria. Try adjusting your filters.'
                                    : 'Start building your student database by adding your first student.'}
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {/* Pagination */}
            {!loading && students.length > 0 && (
                <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mt-6 pt-4 border-t">

                    {/* Left side */}
                    <div className="text-sm text-gray-600">
                        Showing <strong>{pagination.from}</strong> to <strong>{pagination.to}</strong> of{' '}
                        <strong>{pagination.total}</strong> entries
                    </div>

                    {/* Right side (GROUPED) */}
                    <div className="flex items-center gap-4">

                        {/* Per Page Selector */}
                        <div className="flex items-center gap-2">
                            <span className="text-sm text-gray-600">Show</span>
                            <select
                                value={pagination.per_page}
                                onChange={(e) => {
                                    setPagination(prev => ({ ...prev, per_page: Number(e.target.value) }));
                                    fetchStudents(1, searchTerm, filters);
                                }}
                                className="border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                            >
                                <option value="10">10</option>
                                <option value="25">25</option>
                                <option value="50">50</option>
                                <option value="100">100</option>
                            </select>
                        </div>

                        {/* Pagination */}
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

            {/* Loading Indicator for subsequent loads */}
            {loading && students.length > 0 && (
                <div className="flex justify-center mt-4">
                    <div className="flex items-center gap-2 text-gray-500">
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary"></div>
                        <span className="text-sm">Loading...</span>
                    </div>
                </div>
            )}

            {/* Modals */}
            <AddStudent
                open={open}
                onClose={() => setOpen(false)}
                onSave={async (data: any) => {
                    setOpen(false);
                    fetchStudents(1, searchTerm, filters);
                    return true;
                }}
                data={null}
            />

            <EditStudent
                open={editOpen}
                onClose={() => {
                    setEditOpen(false);
                    setEditData(null);
                }}
                onSave={(data: any) => {
                    setEditOpen(false);
                    setEditData(null);
                    fetchStudents(pagination.current_page, searchTerm, filters);
                }}
                data={editData}
            />

            {/* Create Fee Schedule Modal */}
            <FeeSchedule
                open={feeOpen}
                onClose={() => {
                    setFeeOpen(false);
                    setFeeData(null);
                }}
                onSave={(data: any) => {
                    setFeeOpen(false);
                    setFeeData(null);
                    fetchStudents(pagination.current_page, searchTerm, filters);
                }}
                data={feeData}
            />

            {/* Edit/Update Fee Schedule Modal */}
            <FeeUpdate
                open={feeUpdateOpen}
                onClose={() => {
                    setFeeUpdateOpen(false);
                    setFeeData(null);
                    setEditMode(false);
                    setScheduleId(null);
                }}
                onSave={(data: any) => {
                    setFeeUpdateOpen(false);
                    setFeeData(null);
                    setEditMode(false);
                    setScheduleId(null);
                    fetchStudents(pagination.current_page, searchTerm, filters);
                }}
                data={feeData}
                editMode={editMode}
                scheduleId={scheduleId}
            />

            {/* Assign Batch Modal */}
            <AssignBatchModal
                open={batchAssignOpen}
                onClose={() => {
                    setBatchAssignOpen(false);
                    setSelectedStudentForBatch(null);
                }}
                onSave={(data: any) => {
                    // Refresh student list after batch assignment
                    fetchStudents(pagination.current_page, searchTerm, filters);
                }}
                data={selectedStudentForBatch}
            />

             <DropModal
                open={deleteOpen}
                title="Drop Student"
                message={`Are you sure you want to drop ${deleteRow?.student_name}?`}
                studentName={deleteRow?.student_name}
                studentId={deleteRow?.student_id} // Pass student name
                onClose={() => {
                    setDeleteOpen(false);
                    setDeleteRow(null);
                }}
                onRefresh={handleRefresh}
                 onConfirm={handleDelete}
            />


            <AddSocialMediaLink
                open={openSocialMedia}
                onClose={() => {
                    setOpenSocialMedia(false);
                    setSocialData(null);
                }}
                onSave={() => {
                    // Refresh student list after save
                    fetchStudents(pagination.current_page, searchTerm, filters);
                }}
                 data={socialData ?? undefined}

            />

            <BatchExtended
                open={extendedBatchOpen}
                onClose={() => {
                    setExtendedBatchOpen(false);
                    setSelectedStudent(undefined);
                }}
                onSave={() => {
                    // Refresh student list
                    fetchStudents();
                }}
                data={selectedStudent}
            />
        </>
    );
};

export default ManageStudent;
