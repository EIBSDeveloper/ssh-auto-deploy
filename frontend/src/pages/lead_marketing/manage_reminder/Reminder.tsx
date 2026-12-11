import { Link } from "react-router-dom";
import IconClock from "../../../components/Icon/IconClock";
import IconCalendar from "../../../components/Icon/IconCalendar";
import IconUser from "../../../components/Icon/IconUser";
import IconMenuBuilding from "../../../components/Icon/Menu/IconMenuBuilding";
import IconMail from "../../../components/Icon/IconMail";
import IconPhone from "../../../components/Icon/IconPhone";
import IconSearch from "../../../components/Icon/IconSearch";
import IconFilter from "../../../components/Icon/IconFilter";
import IconX from "../../../components/Icon/IconX";
import IconChevronLeft from "../../../components/Icon/IconChevronLeft";
import IconChevronRight from "../../../components/Icon/IconChevronRight";
import IconLoader from "../../../components/Icon/IconLoader";
import { useState, useEffect } from "react";
import AddReminder from "../../../modals/lead_marketing/reminder/AddReminder";
import Button from "../../../components/Buttons";
import IconPlus from "../../../components/Icon/IconPlus";
import Tabs from "../../../components/Tabs";
import { useNavigate } from "react-router-dom";
import UpdateStatus from "../../../modals/lead_marketing/reminder/UpdateStatus";
import api from '../../../api/axios';
import { toast } from 'react-toastify';
import DeleteModal from "../../../modals/DeleteModal";
import EditReminder from "../../../modals/lead_marketing/reminder/UpdateStatus";
import { encodeId } from '../../../utils/hashId';

interface Reminder {
    id: number;
    title: string;
    description: string;
    priority: 'low' | 'medium' | 'high';
    mode: string;
    reminder_date: string;
    reminder_time: string;
    status: 'pending' | 'completed' | 'cancelled';
    lead: {
        id: number;
        lead_name: string;
        lead_mobile: string;
        lead_email: string;
        lead_value: number;
        lead_priority: string;
    };
    assign_to: number | null;
    assigned_staff?: {
        id: number;
        staff_name: string;
    };
    department?: {
        id: number;
        name: string;
    };
    created_at: string;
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

function Reminder() {
    const [reminders, setReminders] = useState<Reminder[]>([]);
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout | null>(null);
    const [showFilters, setShowFilters] = useState(false);
    const [activeStatus, setActiveStatus] = useState('all');
    const [statusCounts, setStatusCounts] = useState({ all: 0, pending: 0, completed: 0 });
    const [pagination, setPagination] = useState({
        current_page: 1,
        last_page: 1,
        per_page: 10,
        total: 0
    });

    // ==========================================
    // NEW: Department and Staff States
    // ==========================================
    const [departments, setDepartments] = useState<Department[]>([]);
    const [staffList, setStaffList] = useState<StaffMember[]>([]);
    const [filteredStaff, setFilteredStaff] = useState<StaffMember[]>([]);

    const [filters, setFilters] = useState({
        priority: '',
        mode: '',
        date_from: '',
        date_to: '',
        department_id: '', // NEW
        staff_id: '',      // NEW
    });

    const [open, setOpen] = useState(false);
    const [editOpen, setEditOpen] = useState(false);
    const [editData, setEditData] = useState<any>(null);
    const [updateStatus, setUpdateStatusModel] = useState(false);
    const [selectedReminder, setSelectedReminder] = useState<Reminder | null>(null);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleteRow, setDeleteRow] = useState<any>(null);

    const navigate = useNavigate();

    // ==========================================
    // NEW: Fetch Departments and Staff
    // ==========================================
    const fetchDepartmentsAndStaff = async () => {
        try {
            const response = await api.get('/tasks/departments-with-staff');
            if (response.data.status === 200) {
                setDepartments(response.data.data);
                // Get all staff from all departments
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

    // Fetch reminders
    const fetchReminders = async (page = 1, status = activeStatus, search = '', filterParams = {}) => {
        setLoading(true);
        try {
            const params: any = {
                page: page,
                per_page: pagination.per_page,
                search: search,
                ...filterParams
            };

            if (status !== 'all') {
                params.status = status;
            }

            const response = await api.get('/reminder/list', { params });

            if (response.data.status === true) {
                setReminders(response.data.data.data);
                setPagination({
                    current_page: response.data.data.current_page,
                    last_page: response.data.data.last_page,
                    per_page: response.data.data.per_page,
                    total: response.data.data.total
                });
                setStatusCounts(response.data.status_counts);
            }
        } catch (error) {
            console.error('Error fetching reminders:', error);
            toast.error('Failed to fetch reminders');
        } finally {
            setLoading(false);
        }
    };

    // Handle search with debounce
    const handleSearch = (value: string) => {
        setSearchTerm(value);
        if (searchTimeout) clearTimeout(searchTimeout);
        const timeout = setTimeout(() => {
            fetchReminders(1, activeStatus, value, filters);
        }, 500);
        setSearchTimeout(timeout);
    };

    // Handle filter change
    const handleFilterChange = (key: string, value: string) => {
        setFilters(prev => ({ ...prev, [key]: value }));
    };

    // Apply filters
    const applyFilters = () => {
        setShowFilters(false);
        fetchReminders(1, activeStatus, searchTerm, filters);
    };

    // Clear filters
    const clearFilters = () => {
        setFilters({
            priority: '',
            mode: '',
            date_from: '',
            date_to: '',
            department_id: '',
            staff_id: ''
        });
        setFilteredStaff(staffList);
        setSearchTerm('');
        fetchReminders(1, activeStatus, '', {});
    };

    // Handle tab change
    const handleTabChange = (status: string) => {
        setActiveStatus(status);
        fetchReminders(1, status, searchTerm, filters);
    };

    // Handle page change
    const handlePageChange = (page: number) => {
        if (page < 1 || page > pagination.last_page) return;
        fetchReminders(page, activeStatus, searchTerm, filters);
    };

    // Handle add reminder
    const handleAddReminder = async (data: any) => {
        try {
            const response = await api.post('/reminder/add', data);
            if (response.data.status === true) {
                toast.success('Reminder added successfully');
                fetchReminders(1, activeStatus, searchTerm, filters);
                return true;
            }
            return false;
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to add reminder');
            return false;
        }
    };

    // Handle update reminder
    const handleUpdateReminder = async (id: number, data: any) => {
        try {
            const response = await api.put(`/reminder/update/${id}`, data);
            if (response.data.status === true) {
                toast.success('Reminder updated successfully');
                fetchReminders(pagination.current_page, activeStatus, searchTerm, filters);
                return true;
            }
            return false;
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to update reminder');
            return false;
        }
    };

    // Handle status update
    const handleStatusUpdate = async (status: string, data?: any): Promise<boolean> => {
        try {
            fetchReminders(pagination.current_page, activeStatus, searchTerm, filters);
            return true;
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to update status');
            return false;
        }
    };

    // Handle delete reminder
    const handleDeleteReminder = async () => {
        if (!deleteRow) return;

        try {
            const response = await api.delete(`/reminder/delete/${deleteRow.id}`);
            if (response.data.status === true) {
                toast.success('Reminder deleted successfully');
                if (reminders.length === 1 && pagination.current_page > 1) {
                    fetchReminders(pagination.current_page - 1, activeStatus, searchTerm, filters);
                } else {
                    fetchReminders(pagination.current_page, activeStatus, searchTerm, filters);
                }
                setDeleteOpen(false);
                setDeleteRow(null);
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to delete reminder');
        }
    };

    // Get status color and label
    const getStatusDisplay = (status: string) => {
        switch (status) {
            case 'pending':
                return { label: 'Pending', color: 'bg-yellow-100 text-yellow-700' };
            case 'completed':
                return { label: 'Completed', color: 'bg-green-100 text-green-700' };
            case 'cancelled':
                return { label: 'Cancelled', color: 'bg-red-100 text-red-700' };
            default:
                return { label: status, color: 'bg-gray-100 text-gray-700' };
        }
    };

    // Get priority color
    const getPriorityDisplay = (priority: string) => {
        switch (priority) {
            case 'high':
                return { label: 'High', color: 'bg-red-100 text-red-700' };
            case 'medium':
                return { label: 'Medium', color: 'bg-blue-100 text-blue-700' };
            case 'low':
                return { label: 'Low', color: 'bg-green-100 text-green-700' };
            default:
                return { label: priority, color: 'bg-gray-100 text-gray-700' };
        }
    };

    // Format date
    const formatDate = (date: string) => {
        if (!date) return 'N/A';
        return new Date(date).toLocaleDateString('en-US', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    };

    // Skeleton loader
    const ReminderSkeleton = () => (
        <div className="col-span-12 animate-pulse">
            <div className="border rounded p-4">
                <div className="grid grid-cols-12">
                    <div className="col-span-12 flex gap-5 items-start justify-start">
                        <div className="bg-gray-200 rounded-md w-10 h-10"></div>
                        <div className="flex flex-col w-full">
                            <div className="flex items-center justify-between">
                                <div className="h-6 bg-gray-200 rounded w-48"></div>
                                <div className="h-6 bg-gray-200 rounded w-24"></div>
                            </div>
                            <div className="h-4 bg-gray-200 rounded w-64 mt-2 mb-3"></div>
                            <div className="flex gap-5 items-center">
                                <div className="h-4 bg-gray-200 rounded w-32"></div>
                                <div className="h-4 bg-gray-200 rounded w-32"></div>
                                <div className="h-4 bg-gray-200 rounded w-32"></div>
                            </div>
                            <div className="mt-4 rounded-lg bg-gray-50 p-4">
                                <div className="flex justify-between">
                                    <div className="space-y-2">
                                        <div className="h-4 bg-gray-200 rounded w-32"></div>
                                        <div className="h-4 bg-gray-200 rounded w-48"></div>
                                    </div>
                                    <div className="flex gap-2">
                                        <div className="h-8 bg-gray-200 rounded w-24"></div>
                                        <div className="h-8 bg-gray-200 rounded w-32"></div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );

    const tabData = [
        { id: 'all', label: `All (${statusCounts.all})` },
        { id: 'pending', label: `Pending (${statusCounts.pending})` },
        { id: 'completed', label: `Completed (${statusCounts.completed})` },
    ];

    useEffect(() => {
        fetchReminders();
        fetchDepartmentsAndStaff();
    }, []);

    return (
        <>
            <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                <ul className="flex space-x-2 items-center">
                    <li>
                        <Link to="/manage_reminder" className="text-primary text-lg hover:underline">
                            Reminder
                        </Link>
                    </li>
                    <li className="before:content-['/'] ml-2">
                        <span>Lead & Marketing</span>
                    </li>
                </ul>
                <Button
                    icon={<IconPlus />}
                    iconPosition="left"
                    onClick={() => setOpen(true)}
                >
                    Add Reminder
                </Button>
            </div>

            <Tabs
                tabs={tabData}
                defaultTab="all"
                onChange={(tabId) => handleTabChange(tabId)}
            />

            <div className="pt-4">
                <div className="p-4 rounded-xl shadow-md bg-white w-full max-w-full overflow-hidden">
                    {/* Search and Filter Bar */}
                    <div className="flex flex-col sm:flex-row justify-end items-start sm:items-center gap-4 mb-4">
                        <div className="relative w-full sm:w-64">
                            <input
                                type="text"
                                placeholder="Search by title, lead name or mobile..."
                                value={searchTerm}
                                onChange={(e) => handleSearch(e.target.value)}
                                className="w-full pl-4 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                            />
                        </div>
                        <div className="flex gap-2">
                            <Button
                                variant="secondary"
                                icon={<IconFilter />}
                                onClick={() => setShowFilters(!showFilters)}
                            >
                                Filters
                                {(filters.priority || filters.mode || filters.date_from || filters.date_to || filters.department_id || filters.staff_id) && (
                                    <span className="ml-1 px-1.5 py-0.5 bg-primary text-white text-xs rounded-full">
                                        {Object.values(filters).filter(v => v).length}
                                    </span>
                                )}
                            </Button>
                            {(filters.priority || filters.mode || filters.date_from || filters.date_to || filters.department_id || filters.staff_id) && (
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
                        <div className="mb-4 p-4 bg-gray-50 rounded-lg border">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                <div>
                                    <label className="block text-sm font-medium mb-1">Priority</label>
                                    <select
                                        className="w-full p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                        value={filters.priority}
                                        onChange={(e) => handleFilterChange('priority', e.target.value)}
                                    >
                                        <option value="">All Priorities</option>
                                        <option value="high">High</option>
                                        <option value="medium">Medium</option>
                                        <option value="low">Low</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-1">Mode</label>
                                    <select
                                        className="w-full p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                        value={filters.mode}
                                        onChange={(e) => handleFilterChange('mode', e.target.value)}
                                    >
                                        <option value="">All Modes</option>
                                        <option value="Call">Call</option>
                                        <option value="WhatsApp">WhatsApp</option>
                                        <option value="Visit">Visit</option>
                                        <option value="Email">Email</option>
                                    </select>
                                </div>

                                {/* ========================================== */}
                                {/* NEW: Department Filter */}
                                {/* ========================================== */}
                                <div>
                                    <label className="block text-sm font-medium mb-1">Department</label>
                                    <select
                                        className="w-full p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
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

                                {/* ========================================== */}
                                {/* NEW: Staff Filter (based on department) */}
                                {/* ========================================== */}
                                <div>
                                    <label className="block text-sm font-medium mb-1">Assigned Staff</label>
                                    <select
                                        className="w-full p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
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
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                                <div>
                                    <label className="block text-sm font-medium mb-1">Date From</label>
                                    <input
                                        type="date"
                                        className="w-full p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                        value={filters.date_from}
                                        onChange={(e) => handleFilterChange('date_from', e.target.value)}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-1">Date To</label>
                                    <input
                                        type="date"
                                        className="w-full p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                        value={filters.date_to}
                                        onChange={(e) => handleFilterChange('date_to', e.target.value)}
                                    />
                                </div>
                            </div>

                            <div className="mt-4 flex justify-end">
                                <Button onClick={applyFilters}>
                                    Apply Filters
                                </Button>
                            </div>
                        </div>
                    )}

                    {/* Reminders List */}
                    <div className="grid grid-cols-12 gap-5">
                        {loading ? (
                            Array.from({ length: 3 }).map((_, index) => (
                                <ReminderSkeleton key={index} />
                            ))
                        ) : reminders.length > 0 ? (
                            reminders.map((reminder) => {
                                const statusDisplay = getStatusDisplay(reminder.status);
                                const priorityDisplay = getPriorityDisplay(reminder.priority);

                                return (
                                    <div key={reminder.id} className="col-span-12">
                                        <div className="border rounded p-4 hover:shadow-lg transition-shadow">
                                            <div className="grid grid-cols-12">
                                                <div className="col-span-12 flex gap-5 items-start justify-start">
                                                    <div className="bg-gray-100 flex items-center justify-center rounded-md w-10 h-10">
                                                        <IconMenuBuilding className="w-5 h-5 text-primary" />
                                                    </div>
                                                    <div className="flex flex-col w-full">
                                                        <div className="flex items-center justify-between flex-wrap gap-2">
                                                            <label className="mb-0 text-xl font-medium">{reminder.title}</label>
                                                            <div className="flex gap-2">
                                                                <span className={`py-1 px-2 text-md font-medium ${statusDisplay.color}`}>
                                                                    {statusDisplay.label}
                                                                </span>
                                                            </div>
                                                        </div>
                                                        <label className="mb-3 text-md text-gray-600">{reminder.description}</label>

                                                        {/* ========================================== */}
                                                        {/* NEW: Show Department */}
                                                        {/* ========================================== */}
                                                        <div className="flex gap-5 items-center flex-wrap">
                                                            <div className="flex items-center justify-center gap-1">
                                                                <IconCalendar className="w-5 h-5 text-gray-900" />
                                                                <label className="text-gray-600 mb-0">{formatDate(reminder.reminder_date)}</label>
                                                            </div>
                                                            <div className="flex items-center justify-center gap-1">
                                                                <IconClock className="w-5 h-5 text-gray-900" />
                                                                <label className="text-gray-600 mb-0">
                                                                    {new Date(`1970-01-01T${reminder.reminder_time}`).toLocaleTimeString([], {
                                                                        hour: '2-digit',
                                                                        minute: '2-digit',
                                                                        hour12: true,
                                                                    })}
                                                                </label>
                                                            </div>
                                                            <div className="flex items-center justify-center gap-1">
                                                                <IconUser className="w-5 h-5 text-gray-900" />
                                                                <label className="text-gray-600 mb-0">
                                                                    {reminder.assigned_staff?.staff_name || 'Unassigned'}
                                                                </label>
                                                            </div>
                                                            {/* Show Department */}
                                                            {reminder.department && (
                                                                <div className="flex items-center justify-center gap-1">
                                                                    <IconMenuBuilding className="w-5 h-5 text-gray-900" />
                                                                    <label className="text-gray-600 mb-0">
                                                                        {reminder.department.name}
                                                                    </label>
                                                                </div>
                                                            )}
                                                        </div>

                                                        <div className="mt-4 rounded-lg bg-gray-50 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                                                            <div className="flex flex-col gap-3">
                                                                <div className="flex gap-3 items-center flex-wrap">
                                                                    <label className="mb-0 text-md font-medium">{reminder.lead?.lead_name}</label>
                                                                    <span className="py-1 px-2 bg-purple-100 text-purple-700 text-md font-medium">
                                                                        {reminder.mode}
                                                                    </span>
                                                                    <span className={`py-1 px-2 text-md font-medium ${priorityDisplay.color}`}>
                                                                        {priorityDisplay.label}
                                                                    </span>
                                                                </div>
                                                                <div className="flex items-center gap-4 flex-wrap">
                                                                    <div className="flex gap-1">
                                                                        <IconMail className="w-5 h-5 text-gray-900" />
                                                                        <label className="text-gray-600 mb-0 text-sm">
                                                                            {reminder.lead?.lead_email || 'No email'}
                                                                        </label>
                                                                    </div>
                                                                    <div className="flex gap-1">
                                                                        <IconPhone className="w-5 h-5 text-gray-900" />
                                                                        <label className="text-gray-600 mb-0 text-sm">
                                                                            {reminder.lead?.lead_mobile || 'No phone'}
                                                                        </label>
                                                                    </div>
                                                                    <div className="flex gap-1">
                                                                        <IconCalendar className="w-5 h-5 text-gray-900" />
                                                                        <label className="text-gray-600 mb-0 text-sm">
                                                                            Value: ₹ {reminder.lead?.lead_value?.toLocaleString() || 0}
                                                                        </label>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                            <div className="flex gap-2 items-center">
                                                                <Link to={`/lead_view/${encodeId(reminder.lead?.id)}`}>
                                                                    <Button variant="secondary" size="sm">
                                                                        View Lead
                                                                    </Button>
                                                                </Link>
                                                                {reminder.status === 'pending' && (
                                                                    <button
                                                                        className="bg-gradient-to-r from-rose-400 to-rose-500 text-white shadow-md hover:opacity-90 rounded px-3 py-1.5 text-sm"
                                                                        onClick={() => {
                                                                            setSelectedReminder(reminder);
                                                                            setUpdateStatusModel(true);
                                                                        }}
                                                                    >
                                                                        Update Status
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <div className="col-span-12 text-center py-12">
                                <IconMenuBuilding className="w-16 h-16 mx-auto mb-3 text-gray-300" />
                                <p className="text-gray-500 text-lg">No reminders found</p>
                                <p className="text-gray-400 text-sm mt-1">
                                    {searchTerm || filters.priority || filters.mode || filters.department_id || filters.staff_id ?
                                        'Try adjusting your search or filters' :
                                        'Click "Add Reminder" to create your first reminder'}
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Pagination */}
                    {!loading && reminders.length > 0 && (
                        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mt-6 pt-4 border-t">
                            <div className="text-sm text-gray-600">
                                Showing {((pagination.current_page - 1) * pagination.per_page) + 1} to{' '}
                                {Math.min(pagination.current_page * pagination.per_page, pagination.total)} of{' '}
                                {pagination.total} entries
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
                                    {Array.from({ length: Math.min(5, pagination.last_page) }, (_, i) => {
                                        let pageNum;
                                        if (pagination.last_page <= 5) {
                                            pageNum = i + 1;
                                        } else if (pagination.current_page <= 3) {
                                            pageNum = i + 1;
                                        } else if (pagination.current_page >= pagination.last_page - 2) {
                                            pageNum = pagination.last_page - 4 + i;
                                        } else {
                                            pageNum = pagination.current_page - 2 + i;
                                        }

                                        return (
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
                                        );
                                    })}
                                </div>
                                <button
                                    onClick={() => handlePageChange(pagination.current_page + 1)}
                                    disabled={pagination.current_page === pagination.last_page}
                                    className="flex items-center gap-1 px-3 py-1 border rounded-full disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
                                >
                                    <IconChevronRight className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Modals */}
            <AddReminder
                open={open}
                onClose={() => setOpen(false)}
                onSave={handleAddReminder}
            />

            <UpdateStatus
                open={updateStatus}
                onClose={() => {
                    setUpdateStatusModel(false);
                    setSelectedReminder(null);
                }}
                onSave={handleStatusUpdate}
                data={selectedReminder}
            />

            <DeleteModal
                open={deleteOpen}
                title="Delete Reminder"
                message={`Are you sure you want to delete "${deleteRow?.title}"?`}
                onClose={() => {
                    setDeleteOpen(false);
                    setDeleteRow(null);
                }}
                onConfirm={handleDeleteReminder}
            />
        </>
    );
}

export default Reminder;
