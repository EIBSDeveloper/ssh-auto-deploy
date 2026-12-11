import { Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useEffect, useMemo, useState, useCallback } from 'react';
import { setPageTitle } from '../../store/themeConfigSlice';
import IconSearch from '../../components/Icon/IconSearch';
import Badge from '../../components/Badge';
import Avatar from '../../components/Avatar';
import IconCalendar from '../../components/Icon/IconCalendar';
import IconClock from '../../components/Icon/IconClock';
import user from '../../assets/images/auth/user.png';
import Datepicker from '../../components/Datepicker';
import IconPackage from '../../components/Icon/IconPackage';
import IconListCheck from '../../components/Icon/IconListCheck';
import IconLoader from '../../components/Icon/IconLoader';
import IconX from '../../components/Icon/IconX';
import IconRefresh from '../../components/Icon/IconRefresh';
import IconChevronLeft from '../../components/Icon/IconChevronLeft';
import IconChevronRight from '../../components/Icon/IconChevronRight';
import Select from '../../components/Select';
import api from '../../api/axios';
import { taskService } from '../../services/taskService';
import { toast } from 'react-toastify';

type PriorityType = 'low' | 'medium' | 'high';
type StatusType = 'active' | 'inactive';

interface SelectOption {
    value: string;
    label: string;
}

interface TaskRow {
    id: number;
    task_name: string;
    department: string;
    department_id: number;
    due_date: string;
    due_time: string | null;
    recurring_type: 'daily' | 'weekly' | 'monthly' | null;
    assignedStaff: { id: number; name: string; avatar: string | null };
    priority: PriorityType;
    status: StatusType; // This will be calculated, not from DB
    is_recurring: boolean;
    next_due_date: string | null;
    is_overdue: boolean;
}

const ManageTaskList = () => {
    const dispatch = useDispatch();

    useEffect(() => {
        dispatch(setPageTitle('Manage Task'));
    }, [dispatch]);

    // ---------------- State ----------------
    const [loading, setLoading] = useState(false);
    const [taskData, setTaskData] = useState<TaskRow[]>([]);
    const [pagination, setPagination] = useState({
        current_page: 1,
        last_page: 1,
        per_page: 10,
        total: 0,
        from: 0,
        to: 0,
    });

    const [statistics, setStatistics] = useState({
        total: 0,
        active: 0,
        inactive: 0,
    });

    // ---------------- Filters state ----------------
    const [fromDate, setFromDate] = useState('');
    const [toDate, setToDate] = useState('');
    const [appliedFromDate, setAppliedFromDate] = useState('');
    const [appliedToDate, setAppliedToDate] = useState('');
    const [selectedDuration, setSelectedDuration] = useState<SelectOption | null>(null);
    const [selectedStatus, setSelectedStatus] = useState<SelectOption | null>(null);
    const [selectedPerson, setSelectedPerson] = useState<SelectOption | null>(null);
    const [selectedTaskType, setSelectedTaskType] = useState<SelectOption | null>(null);
    const [search, setSearch] = useState('');
    const [staffOptions, setStaffOptions] = useState<SelectOption[]>([]);

    // ---------------- Option sources ----------------
    const durationOptions: SelectOption[] = [
        { value: 'daily', label: 'Daily' },
        { value: 'weekly', label: 'Weekly' },
        { value: 'monthly', label: 'Monthly' },
    ];

    const statusOptions: SelectOption[] = [
        { value: 'active', label: 'Active' },
        { value: 'inactive', label: 'Inactive' },
    ];

    const taskTypeOptions: SelectOption[] = [
        { value: 'onboard', label: 'Onboard Tasks' },
        { value: 'regular', label: 'Regular Tasks' },
        { value: 'recurring', label: 'Recurring Tasks' },
    ];

    // ---------------- Colors ----------------
    const priorityColors: Record<PriorityType, 'danger' | 'warning' | 'success'> = {
        high: 'danger',
        medium: 'warning',
        low: 'success',
    };

    const statusColors: Record<StatusType, 'success' | 'secondary'> = {
        active: 'success',
        inactive: 'secondary',
    };

    const statusLabels: Record<StatusType, string> = {
        active: 'Active',
        inactive: 'Inactive',
    };

    // ---------------- Helper: Calculate Status from Due Date ----------------
    const getTaskStatus = (dueDate: string): StatusType => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const due = new Date(dueDate);
        due.setHours(0, 0, 0, 0);

        // If due date is today or in future = Active
        // If due date is past = Inactive
        return due.getTime() >= today.getTime() ? 'active' : 'inactive';
    };

    // ---------------- Fetch Tasks ----------------
    const fetchTasks = useCallback(async (page = 1) => {
        setLoading(true);
        try {
            const params: any = {
                page,
                per_page: pagination.per_page,
            };

            if (appliedFromDate) params.date_from = appliedFromDate;
            if (appliedToDate) params.date_to = appliedToDate;
            if (selectedDuration) params.duration = selectedDuration.value;
            if (selectedPerson) params.staff_id = parseInt(selectedPerson.value);
            if (selectedTaskType) params.task_type = selectedTaskType.value;
            if (search) params.search = search;

            const response = await taskService.getTaskList(params);
            if (response.data.status === 200) {
                const tasks = response.data.data.data || [];
                const paginationData = response.data.data;

                // Process tasks and calculate status
                const processedTasks = tasks.map((task: any) => {
                    const status = getTaskStatus(task.due_date);
                    return {
                        id: task.id,
                        task_name: task.task_name,
                        department: task.department?.name || 'N/A',
                        department_id: task.department_id,
                        due_date: task.due_date,
                        due_time: task.due_time,
                        recurring_type: task.recurring_type,
                        assignedStaff: {
                            id: task.assigned_staff?.id || task.assigned_staff_id,
                            name: task.assigned_staff?.staff_name || 'Unknown',
                            avatar: task.assigned_staff?.staff_pic || null,
                        },
                        priority: task.priority,
                        status: status,
                        is_recurring: task.is_recurring,
                        next_due_date: task.next_due_date,
                        is_overdue: status === 'inactive',
                    };
                });

                setTaskData(processedTasks);

                // Calculate statistics based on calculated status
                const total = processedTasks.length;
                const active = processedTasks.filter((t: TaskRow) => t.status === 'active').length;
                const inactive = processedTasks.filter((t: TaskRow) => t.status === 'inactive').length;

                setStatistics({
                    total,
                    active,
                    inactive,
                });

                setPagination({
                    current_page: paginationData.current_page,
                    last_page: paginationData.last_page,
                    per_page: paginationData.per_page,
                    total: paginationData.total,
                    from: paginationData.from,
                    to: paginationData.to,
                });
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to fetch tasks');
        } finally {
            setLoading(false);
        }
    }, [appliedFromDate, appliedToDate, selectedDuration, selectedPerson, selectedTaskType, search, pagination.per_page]);

    // ---------------- Fetch Staff Options ----------------
    const fetchStaffOptions = useCallback(async () => {
        try {
            const response = await api.get('/staff/lists');
            if (response.data.status) {
                setStaffOptions(response.data.data.map((s: any) => ({
                    value: String(s.id),
                    label: s.staff_name,
                })));
            }
        } catch (error) {
            console.error('Failed to fetch staff:', error);
        }
    }, []);

    useEffect(() => {
        fetchTasks();
        fetchStaffOptions();
    }, [fetchTasks, fetchStaffOptions]);

    // ---------------- Handlers ----------------
    const handleSubmitFilter = () => {
        setAppliedFromDate(fromDate);
        setAppliedToDate(toDate);
        fetchTasks(1);
    };

    const handleResetFilter = () => {
        setFromDate('');
        setToDate('');
        setAppliedFromDate('');
        setAppliedToDate('');
        setSelectedDuration(null);
        setSelectedStatus(null);
        setSelectedPerson(null);
        setSelectedTaskType(null);
        setSearch('');
        fetchTasks(1);
    };

    const handleRefresh = () => {
        fetchTasks(pagination.current_page);
        toast.info('Refreshed');
    };

    const handlePageChange = (page: number) => {
        if (page < 1 || page > pagination.last_page) return;
        fetchTasks(page);
    };

    const handlePerPageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const newPerPage = parseInt(e.target.value);
        setPagination(prev => ({ ...prev, per_page: newPerPage }));
        fetchTasks(1);
    };

    // ---------------- Mini Dashboard Stats ----------------
    const statCards = [
        { label: 'Total Tasks', value: statistics.total, bg: 'bg-blue-50', text: 'text-blue-600', border: 'border-blue-200', icon: IconPackage },
        { label: 'Active', value: statistics.active, bg: 'bg-green-50', text: 'text-green-600', border: 'border-green-200', icon: IconListCheck },
        { label: 'Inactive', value: statistics.inactive, bg: 'bg-gray-50', text: 'text-gray-600', border: 'border-gray-200', icon: IconLoader },
    ];

    return (
        <>
            <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                <ul className="flex space-x-2 items-center">
                    <li>
                        <Link to="/manage_task" className="text-primary text-lg hover:underline">
                            Manage Task
                        </Link>
                    </li>
                    <li className="before:content-['/'] ml-2">
                        <span>Task List</span>
                    </li>
                </ul>
                <div className="flex items-center gap-2">
                    <button
                        onClick={handleRefresh}
                        disabled={loading}
                        className="btn btn-secondary flex items-center gap-1"
                    >
                        <IconRefresh className="w-4 h-4" />
                        Refresh
                    </button>
                </div>
            </div>

            {/* Mini Dashboard */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {statCards.map((card) => {
                    const Icon = card.icon;
                    return (
                        <div key={card.label} className={`rounded-xl shadow-sm p-4 border ${card.bg} ${card.border}`}>
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className={`text-sm ${card.text}`}>{card.label}</p>
                                    <h3 className={`text-2xl font-bold mt-1 ${card.text}`}>{card.value}</h3>
                                </div>
                                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${card.bg}`}>
                                    <Icon className={`w-5 h-5 ${card.text}`} />
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="pt-2">
                <div className="p-4 rounded-xl shadow-md bg-white w-full max-w-full overflow-hidden">
                    {/* Filters */}
                    <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
                        <div className="flex flex-wrap items-end gap-3">
                            <div>
                                <label className="block text-xs text-gray-500 mb-1">From Date</label>
                                <Datepicker
                                    value={fromDate}
                                    onChange={(e: any) => setFromDate(e?.target ? e.target.value : e)}
                                    placeholder="Pick date"
                                    className="w-36"
                                />
                            </div>
                            <div>
                                <label className="block text-xs text-gray-500 mb-1">To Date</label>
                                <Datepicker
                                    value={toDate}
                                    onChange={(e: any) => setToDate(e?.target ? e.target.value : e)}
                                    placeholder="Pick date"
                                    className="w-36"
                                />
                            </div>
                            <div className="w-32">
                                <label className="block text-xs text-gray-500 mb-1">Duration</label>
                                <Select
                                    options={durationOptions}
                                    value={selectedDuration}
                                    onChange={(option) => setSelectedDuration(option)}
                                    placeholder="Duration"
                                />
                            </div>
                            <div className="w-32">
                                <label className="block text-xs text-gray-500 mb-1">Status</label>
                                <Select
                                    options={statusOptions}
                                    value={selectedStatus}
                                    onChange={(option) => setSelectedStatus(option)}
                                    placeholder="Status"
                                />
                            </div>
                            <div className="w-40">
                                <label className="block text-xs text-gray-500 mb-1">Assigned Person</label>
                                <Select
                                    options={staffOptions}
                                    value={selectedPerson}
                                    onChange={(option) => setSelectedPerson(option)}
                                    placeholder="Select Person"
                                />
                            </div>
                            <div className="w-36">
                                <label className="block text-xs text-gray-500 mb-1">Task Type</label>
                                <Select
                                    options={taskTypeOptions}
                                    value={selectedTaskType}
                                    onChange={(option) => setSelectedTaskType(option)}
                                    placeholder="All Types"
                                />
                            </div>
                            <button
                                type="button"
                                onClick={handleSubmitFilter}
                                className="btn btn-primary"
                            >
                                Filter
                            </button>
                            <button
                                type="button"
                                onClick={handleResetFilter}
                                className="btn btn-outline-secondary flex items-center gap-1"
                                title="Clear all filters"
                            >
                                <IconRefresh className="w-4 h-4" />
                                Reset
                            </button>
                        </div>

                        <div className="relative w-full sm:w-64">
                            <label className="block text-xs text-gray-500 mb-1">Search</label>
                            <div className="relative">
                                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
                                    <IconSearch className="w-4 h-4" />
                                </span>
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            fetchTasks(1);
                                        }
                                    }}
                                    placeholder="Search task or staff..."
                                    className="form-input w-full pl-9 pr-8"
                                />
                                {search && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSearch('');
                                            fetchTasks(1);
                                        }}
                                        className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600"
                                    >
                                        <IconX className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Table */}
                    <div className="w-full max-w-full overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs bg-gray-50 border-b border-gray-200">
                                <tr>
                                    <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Task Name</th>
                                    <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Due Date</th>
                                    <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Duration</th>
                                    <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Assigned Staff</th>
                                    <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Priority</th>
                                    <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {loading ? (
                                    Array.from({ length: pagination.per_page }).map((_, index) => (
                                        <tr key={`skeleton-${index}`} className="animate-pulse">
                                            <td className="px-4 py-3.5">
                                                <div className="h-4 w-40 bg-gray-200 rounded mb-2"></div>
                                                <div className="h-3 w-24 bg-gray-200 rounded"></div>
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <div className="h-4 w-28 bg-gray-200 rounded"></div>
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <div className="h-4 w-16 bg-gray-200 rounded"></div>
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-8 h-8 bg-gray-200 rounded-full"></div>
                                                    <div className="h-4 w-20 bg-gray-200 rounded"></div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <div className="h-5 w-16 bg-gray-200 rounded-full"></div>
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <div className="h-5 w-20 bg-gray-200 rounded-full"></div>
                                            </td>
                                        </tr>
                                    ))
                                ) : taskData.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="text-center py-12 text-gray-500">
                                            <div className="flex flex-col items-center gap-2">
                                                <IconPackage className="w-12 h-12 text-gray-300" />
                                                <p className="text-lg font-medium">No tasks found</p>
                                                <p className="text-sm">Try adjusting your filters or create a new task</p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    taskData.map((row) => (
                                        <tr key={row.id} className="hover:bg-gray-50/50 transition-colors">
                                            <td className="px-4 py-3.5">
                                                <div className="font-semibold text-sm">
                                                    {row.task_name}
                                                    {row.is_recurring && (
                                                        <Badge color="warning" className="ml-2 text-[8px] uppercase">
                                                            Recurring
                                                        </Badge>
                                                    )}
                                                </div>
                                                <div className="text-xs text-gray-500">{row.department}</div>
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <div className="flex items-center gap-2 text-sm text-gray-600">
                                                    <IconCalendar className="w-4 h-4" />
                                                    <span>
                                                        {row.due_date ? new Date(row.due_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A'}
                                                    </span>
                                                </div>
                                                {row.due_time && (
                                                    <div className="flex items-center gap-2 text-xs text-gray-400 mt-0.5">
                                                        <IconClock className="w-3 h-3" />
                                                        <span>{row.due_time}</span>
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <div className="flex items-center gap-2 text-sm text-gray-600">
                                                    <IconClock className="w-4 h-4" />
                                                    <span className="capitalize">{row.recurring_type || 'One Time'}</span>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <div className="flex items-center gap-2">
                                                    <Avatar
                                                        src={row.assignedStaff.avatar ? `data:image/jpeg;base64,${row.assignedStaff.avatar}` : user}
                                                        size="sm"
                                                    />
                                                    <span className="text-sm font-medium">{row.assignedStaff.name}</span>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <Badge color={priorityColors[row.priority]} variant="outline" className="text-xs capitalize" rounded>
                                                    {row.priority}
                                                </Badge>
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <div className="relative">
                                                    <Badge
                                                        color={statusColors[row.status]}
                                                        variant="outline"
                                                        className="text-xs capitalize"
                                                        rounded
                                                    >
                                                        {statusLabels[row.status]}
                                                    </Badge>

                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {!loading && taskData.length > 0 && (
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
                                        onChange={handlePerPageChange}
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
                                                    return (
                                                        <span key={`ellipsis-${index}`} className="w-9 h-9 flex items-center justify-center text-gray-400">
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
        </>
    );
};

export default ManageTaskList;
