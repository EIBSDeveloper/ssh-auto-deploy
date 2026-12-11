import Button from "../../../components/Buttons";
import { Link } from "react-router-dom";
import IconPlus from "../../../components/Icon/IconPlus";
import IconEdit from "../../../components/Icon/IconEdit";
import IconTrash from "../../../components/Icon/IconTrash";
import { useState, useEffect, useRef, useCallback } from "react";
import Tabs from "../../../components/Tabs";
import { useNavigate } from "react-router-dom";
import Badge from "../../../components/Badge";
import AssignMarketingTask from "../../../modals/manage_inventory/manage_task/AssignMarketingTask";
import StopRecurringModal from "../../../modals/manage_inventory/manage_task/StopRecurring";
import EditTask from "../../../modals/manage_inventory/manage_task/EditTask";
import DocumentListModal from "../../../modals/manage_inventory/manage_task/DocumentListModal";
import Avatar from "../../../components/Avatar";
import user from '../../../assets/images/auth/user.png';
import IconBox from "../../../components/Icon/IconBox";
import IconTickCircle from "../../../components/Icon/IconTickCircle";
import IconTicketOpen from '../../../components/Icon/IconTicketOpen';
import IconLoader from "../../../components/Icon/IconLoader";
import IconAssign from "../../../components/Icon/IconAssign";
import IconList from "../../../components/Icon/IconList";
import IconGrid from "../../../components/Icon/IconGrid";
import api from '../../../api/axios';
import { toast } from 'react-toastify';
import config from '../../../config';
import IconClock from "../../../components/Icon/IconClock";
import IconListCheck from '../../../components/Icon/IconListCheck';
import IconCalendar from "../../../components/Icon/IconCalendar";
import IconHorizontalDots from "../../../components/Icon/IconHorizontalDots";
import IconChevronLeft from "../../../components/Icon/IconChevronLeft";
import IconChevronRight from "../../../components/Icon/IconChevronRight";
import IconSearch from "../../../components/Icon/IconSearch";
import Dropdown from "../../../components/Dropdown";
import { useAuth } from '../../../hooks/useAuth';
import Tooltip from '../../../components/Tooltip/Tooltip';

type TaskStatus = "todo" | "in_progress" | "overdue" | "completed" | "verified";
type TaskPriority = "low" | "medium" | "high";
type ViewMode = "kanban" | "list";

// Document interface
interface TaskDocument {
    id: number;
    document_name: string;
    document_path: string;
    document_type: string;
    file_size: number;
    document_url: string;
    created_at: string;
    upload_type?: string;
}

interface Task {
    id: number;
    task_name: string;
    priority: TaskPriority;
    due_date: string;
    due_time: string | null;
    notes: string | null;
    status: TaskStatus;
    is_recurring: boolean;
    recurring_type: string;
    is_recurring_instance: boolean;
    event_name?: string;
    department: {
        id: number;
        name: string;
    };
    assigned_staff: {
        id: number;
        staff_name: string;
        staff_pic: string | null;
    };
    assigned_by_staff: {
        id: number;
        staff_name: string;
    };
    started_at: string | null;
    completed_at: string | null;
    verified_at: string | null;
    created_at: string;
    documents?: TaskDocument[];
    document?: string;
    document_name?: string;
    document_url?: string;
}

interface DashboardStats {
    total: number;
    todo: number;
    in_progress: number;
    overdue: number;
    completed: number;
    verified: number;
}

interface ColumnData {
    tasks: Task[];
    hasMore: boolean;
    page: number;
    loading: boolean;
}

interface KanbanData {
    todo: ColumnData;
    in_progress: ColumnData;
    overdue: ColumnData;
    completed: ColumnData;
    verified: ColumnData;
}

// List view pagination data
interface ListPagination {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number;
    to: number;
}

function MarketingTask() {
    const { hasPermission } = useAuth();
    const [viewMode, setViewMode] = useState<ViewMode>('kanban');
    const [openAssignModal, setOpenAssignModal] = useState(false);
    const [openEditModal, setOpenEditModal] = useState(false);
    const [selectedTaskForEdit, setSelectedTaskForEdit] = useState<Task | null>(null);
    const [kanbanTasks, setKanbanTasks] = useState<KanbanData>({
        todo: { tasks: [], hasMore: true, page: 1, loading: false },
        in_progress: { tasks: [], hasMore: true, page: 1, loading: false },
        overdue: { tasks: [], hasMore: true, page: 1, loading: false },
        completed: { tasks: [], hasMore: true, page: 1, loading: false },
        verified: { tasks: [], hasMore: true, page: 1, loading: false }
    });

    // List view states
    const [listTasks, setListTasks] = useState<Task[]>([]);
    const [listPagination, setListPagination] = useState<ListPagination>({
        current_page: 1,
        last_page: 1,
        per_page: 25,
        total: 0,
        from: 1,
        to: 1,
    });
    const [listLoading, setListLoading] = useState(false);
    const [listSearch, setListSearch] = useState('');
    const [listFilters, setListFilters] = useState({
        status: '',
        department_id: '2', // Default to Marketing
        staff_id: '',
        task_type: '',
        date_from: '',
        date_to: ''
    });

    const [stopRecurringModalOpen, setStopRecurringModalOpen] = useState(false);
    const [selectedTaskForStopRecurring, setSelectedTaskForStopRecurring] = useState<Task | null>(null);
    const [documentModalOpen, setDocumentModalOpen] = useState(false);
    const [selectedTaskForDocuments, setSelectedTaskForDocuments] = useState<Task | null>(null);
    const [dashboardStats, setDashboardStats] = useState<DashboardStats>({
        total: 0,
        todo: 0,
        in_progress: 0,
        overdue: 0,
        completed: 0,
        verified: 0
    });
    const [draggedTask, setDraggedTask] = useState<Task | null>(null);
    const [dragOverColumn, setDragOverColumn] = useState<string | null>(null);

    const [departmentFilter, setDepartmentFilter] = useState('2');
    const [staffFilter, setStaffFilter] = useState('');
    const [eventFilter, setEventFilter] = useState('');
    const [taskTypeFilter, setTaskTypeFilter] = useState('');
    const [departments, setDepartments] = useState<any[]>([]);
    const [staff, setStaff] = useState<any[]>([]);
    const [event, setEvent] = useState<{ id: number; event_name: string }[]>([]);
    const [search, setSearch] = useState('');
    const [verificationModalOpen, setVerificationModalOpen] = useState(false);
    const [selectedTask, setSelectedTask] = useState<Task | null>(null);
    const [verificationNotes, setVerificationNotes] = useState('');
    const [initialLoading, setInitialLoading] = useState(true);

    const observersRef = useRef<{ [key: string]: IntersectionObserver | null }>({});
    const loadMoreRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});

    const navigate = useNavigate();
    const storageBaseUrl = config.storageUrl;
    const ITEMS_PER_PAGE = 20;
    const VERIFIED_ITEMS_PER_PAGE = 10;
    const [filters, setFilters] = useState({
        date_from: '',
        date_to: ''
    });

    const handleFilterChange = (key: string, value: string) => {
        setFilters(prev => ({
            ...prev,
            [key]: value
        }));
    };

    const getImageUrl = (imagePath: string | null): string => {
        if (!imagePath) return user;
        if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
            return imagePath;
        }
        return `${storageBaseUrl}/${imagePath}`;
    };

    const getDocuments = (task: Task): TaskDocument[] => {
        const docs: TaskDocument[] = [];
        if (task.documents && task.documents.length > 0) {
            docs.push(...task.documents);
        }
        if (task.document && !docs.some((d: any) => d.document_path === task.document)) {
            docs.push({
                id: 0,
                document_name: task.document_name || 'Document',
                document_path: task.document,
                document_url: task.document_url || '',
                file_size: 0,
                document_type: task.document?.split('.').pop() || 'pdf',
                created_at: task.created_at || new Date().toISOString(),
                upload_type: 'created'
            });
        }
        return docs;
    };

    // Fetch tasks for list view
    const fetchListTasks = async (page = 1) => {
        setListLoading(true);
        try {
            const params: any = {
                page,
                per_page: listPagination.per_page,
            };

            if (listSearch) params.search = listSearch;
            if (listFilters.status) params.status = listFilters.status;
            if (listFilters.department_id) params.department_id = listFilters.department_id;
            if (listFilters.staff_id) params.staff_id = listFilters.staff_id;
            if (listFilters.task_type) params.task_type = listFilters.task_type;
            if (listFilters.date_from) params.date_from = listFilters.date_from;
            if (listFilters.date_to) params.date_to = listFilters.date_to;

            const response = await api.get('/tasks/paginated', { params });

            if (response.data.status === 200) {
                setListTasks(response.data.data.data || []);
                setListPagination({
                    current_page: response.data.data.current_page,
                    last_page: response.data.data.last_page,
                    per_page: response.data.data.per_page,
                    total: response.data.data.total,
                    from: response.data.data.from,
                    to: response.data.data.to,
                });
            }
        } catch (error) {
            console.error('Error fetching list tasks:', error);
            toast.error('Failed to load tasks');
        } finally {
            setListLoading(false);
        }
    };

    const fetchColumnTasks = async (columnId: string, page: number = 1, append: boolean = false) => {
        const column = kanbanTasks[columnId as keyof KanbanData];
        if (column.loading) return;

        setKanbanTasks(prev => ({
            ...prev,
            [columnId]: { ...prev[columnId as keyof KanbanData], loading: true }
        }));

        try {
            const perPage = columnId === 'verified' ? VERIFIED_ITEMS_PER_PAGE : ITEMS_PER_PAGE;
            const params: any = {
                status: columnId,
                page: page,
                per_page: perPage
            };
            const { date_from, date_to } = filters;
            if (departmentFilter) params.department_id = departmentFilter;
            if (staffFilter) params.staff_id = staffFilter;
            if (eventFilter) params.event_id = eventFilter;
            if (taskTypeFilter) params.task_type = taskTypeFilter;
            if (date_from) params.date_from = date_from;
            if (date_to) params.date_to = date_to;
            if (search) params.search = search;

            const response = await api.get('/tasks/kanban-column', { params });

            if (response.data.status === 200) {
                const { data, current_page, last_page } = response.data;
                const hasMore = current_page < last_page;

                setKanbanTasks(prev => ({
                    ...prev,
                    [columnId]: {
                        tasks: append ? [...prev[columnId as keyof KanbanData].tasks, ...data] : data,
                        hasMore: hasMore,
                        page: current_page,
                        loading: false
                    }
                }));
            }
        } catch (error) {
            console.error(`Error fetching ${columnId} tasks:`, error);
            toast.error(`Failed to load ${columnId} tasks`);
            setKanbanTasks(prev => ({
                ...prev,
                [columnId]: { ...prev[columnId as keyof KanbanData], loading: false }
            }));
        }
    };

    const initializeColumns = async () => {
        setInitialLoading(true);
        const columns = ['todo', 'in_progress', 'overdue', 'completed', 'verified'];

        await Promise.all(columns.map(column =>
            fetchColumnTasks(column, 1, false)
        ));

        setInitialLoading(false);
    };

    const fetchDashboardStats = async () => {
        try {
            const params: any = {};
            if (departmentFilter) {
                params.department_id = departmentFilter;
            }

            const response = await api.get('/tasks/stats/marketing', { params });
            if (response.data.status === 200) {
                setDashboardStats(response.data.data);
            }
        } catch (error) {
            console.error('Error fetching stats:', error);
        }
    };

    const fetchFilters = async () => {
        try {
            const response = await api.get('/tasks/departments-with-staff');
            if (response.data.status === 200) {
                const allDepartments = response.data.data;
                const marketingOnly = allDepartments.filter((dept: any) => dept.id === 2);
                setDepartments(marketingOnly);
                const marketingStaff = marketingOnly.flatMap((dept: any) => dept.staff);
                setStaff(marketingStaff);
            }
        } catch (error) {
            console.error('Error fetching filters:', error);
        }
    };

    const fetchEventFilters = async () => {
        try {
            const response = await api.get('/tasks/events');
            if (response.data.status === 200) {
                const events = response.data.data;
                setEvent(events);
            }
        } catch (error) {
            console.error('Error fetching filters:', error);
        }
    };

    const setupObserver = useCallback((columnId: string) => {
        if (observersRef.current[columnId]) {
            observersRef.current[columnId]?.disconnect();
        }

        const observer = new IntersectionObserver(
            (entries) => {
                const target = entries[0];
                if (target.isIntersecting && kanbanTasks[columnId as keyof KanbanData].hasMore &&
                    !kanbanTasks[columnId as keyof KanbanData].loading) {
                    const nextPage = kanbanTasks[columnId as keyof KanbanData].page + 1;
                    fetchColumnTasks(columnId, nextPage, true);
                }
            },
            { threshold: 0.1 }
        );

        if (loadMoreRefs.current[columnId]) {
            observer.observe(loadMoreRefs.current[columnId]!);
        }

        observersRef.current[columnId] = observer;
    }, [kanbanTasks, departmentFilter, staffFilter, eventFilter, taskTypeFilter, search]);

    useEffect(() => {
        initializeColumns();
        fetchDashboardStats();
        fetchFilters();
        fetchEventFilters();
    }, [departmentFilter, staffFilter, eventFilter, taskTypeFilter, search, filters]);

    useEffect(() => {
        if (viewMode === 'list') {
            fetchListTasks();
        }
    }, [viewMode, listSearch, listFilters]);

    useEffect(() => {
        const columns = ['todo', 'in_progress', 'overdue', 'completed', 'verified'];
        columns.forEach(column => {
            if (kanbanTasks[column as keyof KanbanData].hasMore) {
                setupObserver(column);
            }
        });

        return () => {
            Object.values(observersRef.current).forEach(observer => observer?.disconnect());
        };
    }, [kanbanTasks, setupObserver]);

    const handleEditTask = (task: Task) => {
        setSelectedTaskForEdit(task);
        setOpenEditModal(true);
    };

    const handleDeleteTask = async (taskId: number) => {
        if (window.confirm('Are you sure you want to delete this task?')) {
            try {
                await api.delete(`/tasks/${taskId}`);
                toast.success('Task deleted successfully');
                if (viewMode === 'kanban') {
                    fetchColumnTasks('todo', 1, false);
                } else {
                    fetchListTasks(listPagination.current_page);
                }
                fetchDashboardStats();
            } catch (error) {
                console.error('Error deleting task:', error);
                toast.error('Failed to delete task');
            }
        }
    };

    const handleDragStart = (task: Task) => {
        setDraggedTask(task);
    };

    const handleDragOver = (e: React.DragEvent, columnId: string) => {
        e.preventDefault();
        setDragOverColumn(columnId);
    };

    const handleDragLeave = () => {
        setDragOverColumn(null);
    };

    const handleDrop = async (e: React.DragEvent, targetColumnId: string) => {
        e.preventDefault();
        setDragOverColumn(null);

        if (!draggedTask) return;
        if (draggedTask.status === targetColumnId) return;

        const allowedTransitions: { [key: string]: string[] } = {
            'todo': ['in_progress'],
            'in_progress': ['completed', 'todo'],
            'completed': ['verified', 'in_progress'],
            'verified': [],
            'overdue': ['in_progress']
        };

        if (!allowedTransitions[draggedTask.status]?.includes(targetColumnId)) {
            toast.error(`Cannot move task from ${getStatusText(draggedTask.status)} to ${getStatusText(targetColumnId)}`);
            setDraggedTask(null);
            return;
        }

        if (targetColumnId === 'verified') {
            setSelectedTask(draggedTask);
            setVerificationModalOpen(true);
            setDraggedTask(null);
            return;
        }

        const sourceColumn = [...kanbanTasks[draggedTask.status as keyof KanbanData].tasks];
        const taskIndex = sourceColumn.findIndex(t => t.id === draggedTask.id);

        if (taskIndex !== -1) {
            sourceColumn.splice(taskIndex, 1);
            const updatedTask = { ...draggedTask, status: targetColumnId as TaskStatus };

            setKanbanTasks(prev => ({
                ...prev,
                [draggedTask.status]: { ...prev[draggedTask.status as keyof KanbanData], tasks: sourceColumn },
                [targetColumnId]: {
                    ...prev[targetColumnId as keyof KanbanData],
                    tasks: [updatedTask, ...prev[targetColumnId as keyof KanbanData].tasks]
                }
            }));

            try {
                await api.put(`/tasks/${draggedTask.id}/status`, {
                    status: targetColumnId
                });
                toast.success(`Task moved to ${getStatusText(targetColumnId)}`);
                fetchDashboardStats();
                fetchColumnTasks(draggedTask.status, 1, false);
                fetchColumnTasks(targetColumnId, 1, false);
            } catch (error) {
                console.error('Error updating task status:', error);
                toast.error('Failed to update task status');
                initializeColumns();
            }
        }
        setDraggedTask(null);
    };

    const handleVerifyTask = async () => {
        if (!selectedTask) return;

        try {
            const response = await api.put(`/tasks/${selectedTask.id}/verify`, {
                verification_notes: verificationNotes
            });
            if (response.data.status === 200) {
                toast.success('Task verified successfully');
                setVerificationModalOpen(false);
                setVerificationNotes('');
                setSelectedTask(null);
                if (viewMode === 'kanban') {
                    fetchColumnTasks('completed', 1, false);
                    fetchColumnTasks('verified', 1, false);
                } else {
                    fetchListTasks(listPagination.current_page);
                }
                fetchDashboardStats();
            }
        } catch (error) {
            console.error('Error verifying task:', error);
            toast.error('Failed to verify task');
        }
    };

    const getPriorityColor = (priority: TaskPriority): "danger" | "warning" | "success" | "secondary" => {
        switch(priority) {
            case 'high': return 'danger';
            case 'medium': return 'warning';
            case 'low': return 'success';
            default: return 'secondary';
        }
    };

    const getStatusText = (status: string) => {
        switch(status) {
            case 'todo': return 'To Do';
            case 'in_progress': return 'In Progress';
            case 'overdue': return 'Overdue';
            case 'completed': return 'Completed';
            case 'verified': return 'Verified';
            default: return status;
        }
    };

    const formatDate = (date: string) => {
        return new Date(date).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    };

    const getRecurringBadge = (task: Task) => {
        if (task.is_recurring || task.is_recurring_instance) {
            return (
                <div className="flex items-center gap-1 bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full text-xs font-medium">
                    <span>{task.recurring_type}</span>
                </div>
            );
        }
        return null;
    };

    // List View Component
    const ListView = () => {
        const getStatusBadgeColor = (status: string): "success" | "danger" | "warning" | "info" | "secondary" => {
            switch(status) {
                case 'todo': return 'secondary';
                case 'in_progress': return 'warning';
                case 'overdue': return 'danger';
                case 'completed': return 'info';
                case 'verified': return 'success';
                default: return 'secondary';
            }
        };

        const handleListPageChange = (page: number) => {
            if (page < 1 || page > listPagination.last_page) return;
            fetchListTasks(page);
        };

        const handleVerifyFromList = (task: Task) => {
            setSelectedTask(task);
            setVerificationNotes('');
            setVerificationModalOpen(true);
        };

        const handleListFilterChange = (key: string, value: string) => {
            setListFilters(prev => ({
                ...prev,
                [key]: value
            }));
        };

        const clearListFilters = () => {
            setListFilters({
                status: '',
                department_id: '2',
                staff_id: '',
                task_type: '',
                date_from: '',
                date_to: ''
            });
            setListSearch('');
        };

        return (
            <div>
                {/* List Filters */}
                <div className="mb-4 flex flex-wrap gap-3 items-center">
                    <select
                        value={listFilters.status}
                        onChange={(e) => handleListFilterChange('status', e.target.value)}
                        className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary bg-white"
                    >
                        <option value="">All Status</option>
                        <option value="todo">To Do</option>
                        <option value="in_progress">In Progress</option>
                        <option value="overdue">Overdue</option>
                        <option value="completed">Completed</option>
                        <option value="verified">Verified</option>
                    </select>

                    <select
                        value={listFilters.department_id}
                        onChange={(e) => handleListFilterChange('department_id', e.target.value)}
                        className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary bg-gray-100 cursor-not-allowed"
                        disabled={true}
                    >
                        {departments.length > 0 ? (
                            departments.map(dept => (
                                <option key={dept.id} value={dept.id}>{dept.name}</option>
                            ))
                        ) : (
                            <option value="2">Marketing</option>
                        )}
                    </select>

                    <select
                        value={listFilters.staff_id}
                        onChange={(e) => handleListFilterChange('staff_id', e.target.value)}
                        className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary bg-white"
                    >
                        <option value="">All Staff</option>
                        {staff.length > 0 ? (
                            staff.map(member => (
                                <option key={member.id} value={member.id}>{member.staff_name}</option>
                            ))
                        ) : (
                            <option value="" disabled>No staff available</option>
                        )}
                    </select>

                    <select
                        value={listFilters.task_type}
                        onChange={(e) => handleListFilterChange('task_type', e.target.value)}
                        className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary bg-white"
                    >
                        <option value="">All Task Types</option>
                        <option value="onboard">Onboard Task</option>
                        <option value="regular">Regular Task</option>
                    </select>

                    <input
                        type="date"
                        value={listFilters.date_from}
                        onChange={(e) => handleListFilterChange('date_from', e.target.value)}
                        className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                        placeholder="From Date"
                    />

                    <input
                        type="date"
                        value={listFilters.date_to}
                        onChange={(e) => handleListFilterChange('date_to', e.target.value)}
                        className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                        placeholder="To Date"
                    />

                    <div className="relative flex-1 min-w-[200px]">
                        <IconSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Search tasks..."
                            value={listSearch}
                            onChange={(e) => setListSearch(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                    </div>

                    {(listSearch || Object.values(listFilters).some(v => v && v !== '2')) && (
                        <button
                            onClick={clearListFilters}
                            className="px-3 py-2 text-sm text-red-600 hover:text-red-800 transition-colors"
                        >
                            Clear Filters
                        </button>
                    )}
                </div>

                {/* Table */}
                <div className="w-full max-w-full overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="text-xs bg-gray-50 border-b border-gray-200">
                            <tr>
                                <th className="text-left px-4 py-3 font-semibold text-gray-700">Task</th>
                                <th className="text-left px-4 py-3 font-semibold text-gray-700">Status</th>
                                <th className="text-left px-4 py-3 font-semibold text-gray-700">Priority</th>
                                <th className="text-left px-4 py-3 font-semibold text-gray-700">Assigned To</th>
                                <th className="text-left px-4 py-3 font-semibold text-gray-700">Department</th>
                                <th className="text-left px-4 py-3 font-semibold text-gray-700">Due Date</th>
                                <th className="text-left px-4 py-3 font-semibold text-gray-700">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {listLoading && Array.from({ length: 5 }).map((_, index) => (
                                <tr key={`skeleton-${index}`} className="animate-pulse">
                                    <td className="px-4 py-3">
                                        <div className="h-4 bg-gray-200 rounded w-48"></div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="h-6 bg-gray-200 rounded w-20"></div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="h-6 bg-gray-200 rounded w-16"></div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-2">
                                            <div className="w-8 h-8 bg-gray-200 rounded-full"></div>
                                            <div className="h-4 bg-gray-200 rounded w-24"></div>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="h-4 bg-gray-200 rounded w-20"></div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="h-4 bg-gray-200 rounded w-24"></div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="h-8 bg-gray-200 rounded w-16"></div>
                                    </td>
                                </tr>
                            ))}

                            {!listLoading && listTasks.map((task) => {
                                const documents = getDocuments(task);
                                const hasDocuments = documents.length > 0;
                                const isCompleted = task.status === 'completed';
                                const isVerified = task.status === 'verified';

                                return (
                                    <tr key={task.id} className={`hover:bg-gray-50/50 transition-colors ${isVerified ? 'bg-green-50/30' : ''}`}>
                                        <td className="px-4 py-3">
                                            <div>
                                                <div
                                                    className="font-medium text-gray-900 truncate max-w-[200px]"
                                                    title={task.task_name}
                                                >
                                                    {task.task_name}
                                                </div>
                                                {task.event_name && (
                                                    <div className="text-xs text-blue-600 mt-1">
                                                        Event: {task.event_name}
                                                    </div>
                                                )}
                                                {task.notes && (
                                                    <Tooltip
                                                        content={task.notes}
                                                        position="bottom"
                                                        maxWidth="400px"
                                                    >
                                                        <div className="text-xs text-gray-500 mt-1 truncate max-w-[200px] line-clamp-1 cursor-help hover:text-gray-700 transition-colors">
                                                            {task.notes}
                                                        </div>
                                                    </Tooltip>
                                                )}
                                                {hasDocuments && (
                                                    <button
                                                        onClick={() => {
                                                            setSelectedTaskForDocuments(task);
                                                            setDocumentModalOpen(true);
                                                        }}
                                                        className="text-xs text-blue-600 hover:underline mt-1"
                                                    >
                                                        📎 {documents.length} file(s)
                                                    </button>
                                                )}
                                                {(task.is_recurring || task.is_recurring_instance) && (
                                                    <div className="mt-1">
                                                        <Badge color="purple" className="text-xs">
                                                            {task.recurring_type}
                                                        </Badge>
                                                    </div>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div>
                                                <Badge color={getStatusBadgeColor(task.status)} rounded>
                                                    {getStatusText(task.status)}
                                                </Badge>
                                                {task.completed_at && (
                                                    <div className="text-xs text-gray-500 mt-1">
                                                        Completed: {new Date(task.completed_at).toLocaleDateString()}
                                                    </div>
                                                )}
                                                {task.verified_at && (
                                                    <div className="text-xs text-green-600 mt-1">
                                                        ✓ Verified: {new Date(task.verified_at).toLocaleDateString()}
                                                    </div>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <Badge color={getPriorityColor(task.priority)}>
                                                {task.priority}
                                            </Badge>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-2">
                                                <Avatar
                                                    src={getImageUrl(task.assigned_staff?.staff_pic)}
                                                    size="sm"
                                                />
                                                <span className="text-sm">{task.assigned_staff?.staff_name}</span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className="text-sm">{task.department?.name}</span>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="text-sm">
                                                <div>{formatDate(task.due_date)}</div>
                                                {task.due_time && (
                                                    <div className="text-xs text-gray-500">{task.due_time}</div>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex gap-2 flex-wrap">
                                                {task.status === 'todo' && hasPermission('task.edit') && (
                                                    <button
                                                        onClick={() => handleEditTask(task)}
                                                        className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
                                                        title="Edit Task"
                                                    >
                                                        <IconEdit className="w-4 h-4 text-gray-600" />
                                                    </button>
                                                )}
                                                {task.status === 'todo' && (
                                                    <button
                                                        onClick={() => handleDeleteTask(task.id)}
                                                        className="p-1.5 hover:bg-red-50 rounded-lg transition-colors"
                                                        title="Delete Task"
                                                    >
                                                        <IconTrash className="w-4 h-4 text-red-500" />
                                                    </button>
                                                )}
                                                {isCompleted && !isVerified && (
                                                    <button
                                                        onClick={() => handleVerifyFromList(task)}
                                                        className="p-1.5 hover:bg-purple-50 rounded-lg transition-colors"
                                                        title="Verify Task"
                                                    >
                                                        <IconAssign className="w-4 h-4 text-purple-600" />
                                                    </button>
                                                )}
                                                {(task.is_recurring || task.is_recurring_instance) && (
                                                    <button
                                                        onClick={() => {
                                                            setSelectedTaskForStopRecurring(task);
                                                            setStopRecurringModalOpen(true);
                                                        }}
                                                        className="p-1.5 hover:bg-purple-50 rounded-lg transition-colors"
                                                        title="Stop Recurring"
                                                    >
                                                        <svg className="w-4 h-4 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 10a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
                                                        </svg>
                                                    </button>
                                                )}
                                                {hasDocuments && (
                                                    <button
                                                        onClick={() => {
                                                            setSelectedTaskForDocuments(task);
                                                            setDocumentModalOpen(true);
                                                        }}
                                                        className="p-1.5 hover:bg-blue-50 rounded-lg transition-colors"
                                                        title="View Documents"
                                                    >
                                                        <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                        </svg>
                                                    </button>
                                                )}
                                                {isVerified && (
                                                    <span className="text-xs text-green-600 bg-green-100 px-2 py-1 rounded-full flex items-center gap-1">
                                                        <IconTickCircle className="w-3 h-3" />
                                                        Verified
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                {/* Empty State */}
                {!listLoading && listTasks.length === 0 && (
                    <div className="text-center py-16">
                        <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <IconBox className="w-10 h-10 text-gray-400" />
                        </div>
                        <h3 className="text-lg font-medium text-gray-600 mb-2">No Tasks Found</h3>
                        <p className="text-gray-400 mb-6 max-w-md mx-auto">
                            {listSearch || Object.values(listFilters).some(v => v && v !== '2')
                                ? 'No tasks match your search criteria. Try adjusting your filters.'
                                : 'No tasks have been created yet.'}
                        </p>
                    </div>
                )}

                {/* Pagination */}
                {!listLoading && listTasks.length > 0 && (
                    <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mt-6 pt-4 border-t">
                        <div className="text-sm text-gray-600">
                            Showing <strong>{listPagination.from}</strong> to <strong>{listPagination.to}</strong> of{' '}
                            <strong>{listPagination.total}</strong> entries
                        </div>

                        <div className="flex items-center gap-4">
                            <div className="flex items-center gap-2">
                                <span className="text-sm text-gray-600">Show</span>
                                <select
                                    value={listPagination.per_page}
                                    onChange={(e) => {
                                        setListPagination(prev => ({ ...prev, per_page: Number(e.target.value) }));
                                        fetchListTasks(1);
                                    }}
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
                                    onClick={() => handleListPageChange(listPagination.current_page - 1)}
                                    disabled={listPagination.current_page === 1}
                                    className="w-9 h-9 flex items-center justify-center border rounded-full disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
                                >
                                    <IconChevronLeft className="w-4 h-4" />
                                </button>

                                <div className="flex gap-1">
                                    {(() => {
                                        const pages: number[] = [];
                                        const totalPages = listPagination.last_page;
                                        const currentPage = listPagination.current_page;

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
                                                    onClick={() => handleListPageChange(page)}
                                                    className={`w-9 h-9 flex items-center justify-center border rounded-full text-sm font-medium transition-colors ${
                                                        listPagination.current_page === page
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
                                    onClick={() => handleListPageChange(listPagination.current_page + 1)}
                                    disabled={listPagination.current_page === listPagination.last_page}
                                    className="w-9 h-9 flex items-center justify-center border rounded-full disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
                                >
                                    <IconChevronRight className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        );
    };

    // Task Card Component
    const TaskCard = ({ task, columnId }: { task: Task; columnId: string }) => {
        const documents = getDocuments(task);
        const hasDocuments = documents.length > 0;

        return (
            <div
                draggable={columnId !== 'verified'}
                onDragStart={() => columnId !== 'verified' && handleDragStart(task)}
                className={`bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-3 hover:shadow-md transition-all ${
                    columnId !== 'verified' ? 'cursor-move' : 'cursor-default'
                } group ${task.is_recurring ? 'border-l-4 border-l-purple-500' : ''} ${
                    task.is_recurring_instance ? 'border-l-4 border-l-blue-400' : ''
                }`}
            >
                <div className="flex justify-between items-start mb-2">
                    <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                            {(task.is_recurring || task.is_recurring_instance) && (
                                <div className="w-6 h-6 bg-red-500 rounded-full flex items-center justify-center flex-shrink-0">
                                    <span className="text-white text-xs font-bold">R</span>
                                </div>
                            )}
                            <h4 className="font-semibold text-gray-800 text-sm line-clamp-2">
                                {task.task_name}
                            </h4>
                        </div>
                        {task.event_name && (
                            <div className="text-xs text-blue-600 mt-1">Event: {task.event_name}</div>
                        )}
                        {hasDocuments && (
                            <div className="flex items-center gap-1 mt-1">
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedTaskForDocuments(task);
                                        setDocumentModalOpen(true);
                                    }}
                                    className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 hover:underline transition-colors"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                    </svg>
                                    <span>{documents.length} file(s)</span>
                                </button>
                            </div>
                        )}
                        <div className="mb-2">
                            {getRecurringBadge(task)}
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <Badge color={getPriorityColor(task.priority)}>
                            {task.priority}
                        </Badge>
                    </div>
                </div>

                <div className="flex items-center gap-3 text-xs text-gray-500 mb-2">
                    <div className="flex items-center gap-1">
                        <IconCalendar className="w-3 h-3" />
                        <span>{formatDate(task.due_date)}</span>
                    </div>
                    {task.due_time && (
                        <div className="flex items-center gap-1">
                            <IconClock className="w-3 h-3" />
                            <span>{task.due_time}</span>
                        </div>
                    )}
                </div>

                {task.notes && (
                    <Tooltip
                        content={task.notes}
                        position="bottom"
                        maxWidth="400px"
                    >
                        <p className="text-xs text-gray-600 mb-3 line-clamp-2 bg-gray-50 p-2 rounded cursor-help hover:bg-gray-100 transition-colors">
                            {task.notes}
                        </p>
                    </Tooltip>
                )}

                <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-100">
                    <div className="flex items-center gap-2">
                        <Avatar
                            src={getImageUrl(task.assigned_staff?.staff_pic)}
                            size="sm"
                        />
                        <span className="text-xs font-medium text-gray-700">
                            {task.assigned_staff?.staff_name}
                        </span>
                    </div>

                    {columnId === 'todo' && (
                        <Dropdown
                            placement="bottom-end"
                            button={
                                <button
                                    className="p-1 hover:bg-gray-100 rounded-full transition-colors"
                                    onMouseDown={(e) => e.preventDefault()}
                                >
                                    <IconHorizontalDots className="w-4 h-4 text-gray-500" />
                                </button>
                            }
                        >
                            <ul className="bg-white shadow-lg rounded-lg py-1 min-w-[180px]">
                                {hasPermission('task.edit') && (
                                    <li
                                        onMouseDown={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            handleEditTask(task);
                                        }}
                                        className="px-4 py-2 hover:bg-gray-100 cursor-pointer flex items-center gap-2 text-sm"
                                    >
                                        <IconEdit className="w-4 h-4" />
                                        Edit Task
                                    </li>
                                )}
                                {(task.is_recurring || task.is_recurring_instance) && (
                                    <li
                                        onMouseDown={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            setSelectedTaskForStopRecurring(task);
                                            setStopRecurringModalOpen(true);
                                        }}
                                        className="px-4 py-2 hover:bg-red-50 hover:text-red-600 cursor-pointer flex items-center gap-2 text-sm text-red-600"
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 10a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
                                        </svg>
                                        Stop Recurring Task
                                    </li>
                                )}
                                {hasDocuments && (
                                    <li
                                        onMouseDown={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            setSelectedTaskForDocuments(task);
                                            setDocumentModalOpen(true);
                                        }}
                                        className="px-4 py-2 hover:bg-gray-100 cursor-pointer flex items-center gap-2 text-sm"
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                        </svg>
                                        View Documents
                                    </li>
                                )}
                            </ul>
                        </Dropdown>
                    )}
                </div>

                {task.completed_at && (
                    <div className="mt-2 text-xs text-green-600 bg-green-50 p-1 rounded">
                        ✓ Completed: {new Date(task.completed_at).toLocaleDateString()}
                    </div>
                )}
            </div>
        );
    };

    const KanbanColumn = ({
        title,
        columnId,
        color,
        bgColor,
    }: {
        title: string;
        columnId: string;
        color: string;
        bgColor: string;
    }) => {
        const columnData = kanbanTasks[columnId as keyof KanbanData];

        return (
            <div
                onDragOver={(e) => handleDragOver(e, columnId)}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, columnId)}
                className={`rounded-xl transition-all duration-200 flex flex-col h-full ${
                    dragOverColumn === columnId ? 'ring-2 ring-blue-400 shadow-lg scale-[1.02]' : ''
                }`}
            >
                <div className={`${bgColor} rounded-t-xl p-3 flex-shrink-0`}>
                    <div className="flex justify-between items-center">
                        <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-gray-800">{title}</h3>
                        </div>
                        <Badge color={color as any} rounded className="font-semibold">
                            {columnData.tasks.length}
                        </Badge>
                    </div>
                </div>

                <div className={`${bgColor} bg-opacity-30 rounded-b-xl p-3 flex-1 overflow-y-auto max-h-[calc(100vh-300px)]`}>
                    <div className="space-y-3">
                        {columnData.tasks.map((task) => (
                            <TaskCard key={task.id} task={task} columnId={columnId} />
                        ))}

                        {columnData.loading && (
                            <div className="text-center py-4">
                                <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                            </div>
                        )}

                        {columnData.hasMore && !columnData.loading && (
                            <div
                                ref={(el) => {
                                    loadMoreRefs.current[columnId] = el;
                                    if (el && !observersRef.current[columnId]) {
                                        setupObserver(columnId);
                                    }
                                }}
                                className="text-center py-4 text-xs text-gray-400"
                            >
                                Scroll for more...
                            </div>
                        )}

                        {!columnData.hasMore && columnData.tasks.length > 0 && (
                            <div className="text-center py-4 text-xs text-gray-400">
                                No more tasks
                            </div>
                        )}

                        {!columnData.loading && columnData.tasks.length === 0 && (
                            <div className="text-center text-gray-400 py-8 text-sm bg-white bg-opacity-50 rounded-lg">
                                No tasks
                            </div>
                        )}
                    </div>
                </div>
            </div>
        );
    };

    const MiniDashboardComponent = () => (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 mb-6">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-xl border border-blue-200">
                <div className="flex items-center justify-between">
                    <div>
                        <div className="text-sm text-gray-600">Total Tasks</div>
                        <div className="text-2xl font-bold text-blue-700">{dashboardStats.total}</div>
                    </div>
                    <IconBox className="w-8 h-8 text-blue-500" />
                </div>
            </div>

            <div className="bg-gradient-to-br from-gray-50 to-gray-100 p-4 rounded-xl border border-gray-200">
                <div className="flex items-center justify-between">
                    <div>
                        <div className="text-sm text-gray-600">To Do</div>
                        <div className="text-2xl font-bold text-gray-700">{dashboardStats.todo}</div>
                    </div>
                    <span className="text-2xl">📋</span>
                </div>
            </div>

            <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 p-4 rounded-xl border border-yellow-200">
                <div className="flex items-center justify-between">
                    <div>
                        <div className="text-sm text-gray-600">In Progress</div>
                        <div className="text-2xl font-bold text-yellow-700">{dashboardStats.in_progress}</div>
                    </div>
                    <IconLoader className="w-8 h-8 text-yellow-500" />
                </div>
            </div>

            <div className="bg-gradient-to-br from-red-50 to-red-100 p-4 rounded-xl border border-red-200">
                <div className="flex items-center justify-between">
                    <div>
                        <div className="text-sm text-gray-600">Overdue</div>
                        <div className="text-2xl font-bold text-red-700">{dashboardStats.overdue}</div>
                    </div>
                    <IconClock className="w-8 h-8 text-red-500" />
                </div>
            </div>

            <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-xl border border-green-200">
                <div className="flex items-center justify-between">
                    <div>
                        <div className="text-sm text-gray-600">Completed</div>
                        <div className="text-2xl font-bold text-green-700">{dashboardStats.completed}</div>
                    </div>
                    <IconTickCircle className="w-8 h-8 text-green-500" />
                </div>
            </div>

            <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-xl border border-purple-200">
                <div className="flex items-center justify-between">
                    <div>
                        <div className="text-sm text-gray-600">Verified</div>
                        <div className="text-2xl font-bold text-purple-700">{dashboardStats.verified}</div>
                    </div>
                    <IconAssign className="w-8 h-8 text-purple-500" />
                </div>
            </div>
        </div>
    );

    const KanbanSkeleton = () => (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {[1,2,3,4,5].map(i => (
                <div key={i} className="bg-gray-100 rounded-xl p-3 animate-pulse">
                    <div className="h-10 bg-gray-200 rounded-lg mb-3"></div>
                    <div className="space-y-3">
                        {[1,2,3].map(j => (
                            <div key={j} className="bg-white rounded-lg p-4">
                                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                                <div className="h-3 bg-gray-200 rounded w-1/2 mb-2"></div>
                                <div className="h-3 bg-gray-200 rounded w-full"></div>
                            </div>
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );

    const tabData = [
        { id: 'task_list', label: 'Task', icon: <IconTicketOpen />, path: '/manage_marketing_task' },
        { id: 'list', label: 'List View', icon: <IconListCheck />, path: '/manage_marketing' },
        { id: 'calendar', label: 'Calendar View', icon: <IconCalendar />, path: '/manage_marketing_calendar' },
    ];

    return (
        <>
            <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
                <ul className="flex space-x-2 items-center">
                    <li>
                        <Link to="/manage_inventory" className="text-primary text-lg hover:underline">
                            Inventory Management
                        </Link>
                    </li>
                </ul>
                <div className="flex items-center justify-end gap-2 flex-wrap">
                    <Tabs
                        tabs={tabData}
                        defaultTab="task_list"
                        onChange={(tabId) => {
                            const selectedTab = tabData.find(t => t.id === tabId);
                            if (selectedTab?.path) {
                                navigate(selectedTab.path);
                            }
                        }}
                    />

                    {hasPermission('task.create') && (
                        <Button
                            onClick={() => setOpenAssignModal(true)}
                            type="button"
                            className="btn btn-primary"
                        >
                            <IconPlus className="w-4 h-4 mr-2" />
                            Assign New Task
                        </Button>
                    )}
                </div>
            </div>

            <div className="pt-4">
                <div className="p-6 rounded-xl shadow-lg bg-white">
                    <MiniDashboardComponent />

                    {/* View Toggle */}
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex gap-2 border rounded-lg p-1">
                            <button
                                onClick={() => setViewMode('kanban')}
                                className={`px-4 py-2 rounded-lg transition-colors flex items-center gap-2 ${
                                    viewMode === 'kanban'
                                        ? 'bg-primary text-white'
                                        : 'hover:bg-gray-100 text-gray-600'
                                }`}
                            >
                                <IconGrid className="w-4 h-4" />
                                Kanban
                            </button>
                            <button
                                onClick={() => setViewMode('list')}
                                className={`px-4 py-2 rounded-lg transition-colors flex items-center gap-2 ${
                                    viewMode === 'list'
                                        ? 'bg-primary text-white'
                                        : 'hover:bg-gray-100 text-gray-600'
                                }`}
                            >
                                <IconList className="w-4 h-4" />
                                List
                            </button>
                        </div>
                    </div>

                    {/* Kanban Filters (only show in kanban view) */}
                    {viewMode === 'kanban' && (
                        <div className="mb-6 flex flex-wrap gap-4 items-center justify-between">
                            <div className="flex gap-3 flex-wrap">
                                <select
                                    value={departmentFilter}
                                    onChange={(e) => setDepartmentFilter(e.target.value)}
                                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary bg-gray-100 cursor-not-allowed"
                                    disabled={true}
                                >
                                    {departments.length > 0 ? (
                                        departments.map(dept => (
                                            <option key={dept.id} value={dept.id}>{dept.name}</option>
                                        ))
                                    ) : (
                                        <option value="2">Marketing</option>
                                    )}
                                </select>

                                <select
                                    value={staffFilter}
                                    onChange={(e) => setStaffFilter(e.target.value)}
                                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary bg-white"
                                >
                                    <option value="">All Staff</option>
                                    {staff.length > 0 ? (
                                        staff.map(member => (
                                            <option key={member.id} value={member.id}>{member.staff_name}</option>
                                        ))
                                    ) : (
                                        <option value="" disabled>No staff available</option>
                                    )}
                                </select>

                                <select
                                    value={taskTypeFilter}
                                    onChange={(e) => setTaskTypeFilter(e.target.value)}
                                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary bg-white"
                                >
                                    <option value="">All Task</option>
                                    <option value="onboard">Onboard Task</option>
                                    <option value="regular">Regular Task</option>
                                </select>

                                <select
                                    value={eventFilter}
                                    onChange={(e) => setEventFilter(e.target.value)}
                                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary bg-white"
                                >
                                    <option value="">All Event</option>
                                    {event.length > 0 ? (
                                        event.map((taskEvent) => (
                                            <option key={taskEvent.id} value={taskEvent.id}>
                                                {taskEvent.event_name}
                                            </option>
                                        ))
                                    ) : (
                                        <option value="" disabled>No events available</option>
                                    )}
                                </select>

                                <div>
                                    <label className="block text-sm font-medium mb-1">From Date</label>
                                    <input
                                        type="date"
                                        className="w-full p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                        value={filters.date_from}
                                        onChange={(e) => handleFilterChange('date_from', e.target.value)}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-1">To Date</label>
                                    <input
                                        type="date"
                                        className="w-full p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                        value={filters.date_to}
                                        onChange={(e) => handleFilterChange('date_to', e.target.value)}
                                    />
                                </div>

                                {(staffFilter || search || filters.date_from || filters.date_to) && (
                                    <button
                                        onClick={() => {
                                            setStaffFilter('');
                                            setSearch('');
                                            setFilters({ date_from: '', date_to: '' });
                                        }}
                                        className="px-3 py-2 text-sm text-red-600 hover:text-red-800 transition-colors"
                                    >
                                        Clear Filters
                                    </button>
                                )}
                            </div>

                            <div className="relative">
                                <input
                                    type="text"
                                    placeholder="Search tasks..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className="px-4 py-2 pl-10 border border-gray-300 rounded-lg w-64 focus:outline-none focus:ring-2 focus:ring-primary"
                                />
                                <IconSearch className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                            </div>
                        </div>
                    )}

                    {/* Content */}
                    {viewMode === 'kanban' ? (
                        initialLoading ? (
                            <KanbanSkeleton />
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                                <KanbanColumn
                                    title="To Do"
                                    columnId="todo"
                                    color="secondary"
                                    bgColor="bg-gray-50"
                                />
                                <KanbanColumn
                                    title="In Progress"
                                    columnId="in_progress"
                                    color="warning"
                                    bgColor="bg-yellow-50"
                                />
                                <KanbanColumn
                                    title="Overdue"
                                    columnId="overdue"
                                    color="danger"
                                    bgColor="bg-red-50"
                                />
                                <KanbanColumn
                                    title="Completed"
                                    columnId="completed"
                                    color="info"
                                    bgColor="bg-green-50"
                                />
                                <KanbanColumn
                                    title="Verified"
                                    columnId="verified"
                                    color="success"
                                    bgColor="bg-purple-50"
                                />
                            </div>
                        )
                    ) : (
                        <ListView />
                    )}
                </div>
            </div>

            {/* Modals */}
            <AssignMarketingTask
                open={openAssignModal}
                onClose={() => setOpenAssignModal(false)}
                onSave={() => {
                    if (viewMode === 'kanban') {
                        fetchColumnTasks('todo', 1, false);
                    } else {
                        fetchListTasks(1);
                    }
                    fetchDashboardStats();
                }}
            />

            {selectedTaskForEdit && (
                <EditTask
                    open={openEditModal}
                    onClose={() => {
                        setOpenEditModal(false);
                        setSelectedTaskForEdit(null);
                    }}
                    task={selectedTaskForEdit}
                    onSave={() => {
                        if (viewMode === 'kanban') {
                            fetchColumnTasks('todo', 1, false);
                        } else {
                            fetchListTasks(listPagination.current_page);
                        }
                        fetchDashboardStats();
                    }}
                />
            )}

            {selectedTaskForStopRecurring && (
                <StopRecurringModal
                    open={stopRecurringModalOpen}
                    onClose={() => {
                        setStopRecurringModalOpen(false);
                        setSelectedTaskForStopRecurring(null);
                    }}
                    task={selectedTaskForStopRecurring}
                    onSuccess={() => {
                        if (viewMode === 'kanban') {
                            initializeColumns();
                        } else {
                            fetchListTasks(listPagination.current_page);
                        }
                        fetchDashboardStats();
                    }}
                />
            )}

            {/* Verification Modal */}
            {verificationModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
                    <div className="bg-white rounded-xl shadow-xl max-w-md w-full mx-4">
                        <div className="p-6">
                            <h3 className="text-xl font-semibold mb-4">Verify Task</h3>
                            <div className="mb-4">
                                <label className="block text-sm font-medium mb-2">
                                    Task: <span className="font-semibold">{selectedTask?.task_name}</span>
                                </label>
                            </div>
                            <div className="mb-4">
                                <label className="block text-sm font-medium mb-2">
                                    Verification Notes (Optional)
                                </label>
                                <textarea
                                    value={verificationNotes}
                                    onChange={(e) => setVerificationNotes(e.target.value)}
                                    rows={4}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                    placeholder="Add verification notes..."
                                />
                            </div>
                            <div className="flex justify-end gap-3">
                                <button
                                    onClick={() => {
                                        setVerificationModalOpen(false);
                                        setVerificationNotes('');
                                        setSelectedTask(null);
                                    }}
                                    className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleVerifyTask}
                                    className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
                                >
                                    Verify Task
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Document List Modal */}
            <DocumentListModal
                open={documentModalOpen}
                onClose={() => {
                    setDocumentModalOpen(false);
                    setSelectedTaskForDocuments(null);
                }}
                documents={selectedTaskForDocuments ? getDocuments(selectedTaskForDocuments) : []}
                taskName={selectedTaskForDocuments?.task_name || ''}
            />
        </>
    );
}

export default MarketingTask;
