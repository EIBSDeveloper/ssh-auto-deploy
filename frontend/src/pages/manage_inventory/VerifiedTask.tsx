import { Link } from "react-router-dom";
import IconEye from "../../components/Icon/IconEye";
import { useState, useEffect } from "react";
import Badge from "../../components/Badge";
import api from '../../api/axios';
import { toast } from 'react-toastify';
import config from '../../config';
import IconChevronLeft from "../../components/Icon/IconChevronLeft";
import IconChevronRight from "../../components/Icon/IconChevronRight";
import IconX from "../../components/Icon/IconX";

type TaskStatus = "verified";
type TaskPriority = "low" | "medium" | "high";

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
    department: { id: number; name: string; };
    assigned_staff: { id: number; staff_name: string; staff_pic: string | null; };
    assigned_by_staff: { id: number; staff_name: string; };
    started_at: string | null;
    completed_at: string | null;
    verified_at: string | null;
    created_at: string;
    verified_by?: { id: number; staff_name: string; };
    verification_notes?: string | null;
}

interface TimelineItem {
    key: string;
    label: string;
    at: string;
    by: string | null;
    note: string | null;
}

// --- API Helper ---
const fetchTaskDetail = async (taskId: number) => {
    const res = await api.get(`/tasks/${taskId}/detail`);
    return res.data.data;
};

function VerifiedTask() {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [perPage, setPerPage] = useState(25);
    const [pagination, setPagination] = useState({
        current_page: 1,
        last_page: 1,
        per_page: 25,
        total: 0
    });

    // Modal State
    const [detailOpen, setDetailOpen] = useState(false);
    const [detailTaskId, setDetailTaskId] = useState<number | null>(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [detailData, setDetailData] = useState<{ task: any; timeline: TimelineItem[] } | null>(null);

    const storageBaseUrl = config.storageUrl;

    // Fetch table data
    const fetchVerifiedTasks = async (page: number = 1, searchTerm: string = search, per_page: number = perPage) => {
        setLoading(true);
        try {
            const params: any = { status: 'verified', page, per_page };
            if (searchTerm) params.search = searchTerm;

            const response = await api.get('/tasks/kanban-column', { params });

            if (response.data.status === 200) {
                const { data, current_page, last_page, total, per_page: resPerPage } = response.data;
                setTasks(data);
                setPagination({ current_page, last_page, per_page: resPerPage, total });
            }
        } catch (error) {
            console.error('Error fetching verified tasks:', error);
            toast.error('Failed to load verified tasks');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchVerifiedTasks(1, search, perPage);
    }, [search]);

    const handlePageChange = (page: number) => {
        if (page < 1 || page > pagination.last_page) return;
        fetchVerifiedTasks(page, search, perPage);
    };

    const handlePerPageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const newPerPage = Number(e.target.value);
        setPerPage(newPerPage);
        fetchVerifiedTasks(1, search, newPerPage);
    };

    // Open Modal & Fetch Details
    const openDetailModal = async (taskId: number) => {
        setDetailOpen(true);
        setDetailTaskId(taskId);
        setDetailLoading(true);
        setDetailData(null);

        try {
            const data = await fetchTaskDetail(taskId);
            setDetailData(data);
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Failed to load task details");
            setDetailOpen(false);
        } finally {
            setDetailLoading(false);
        }
    };

    const getPriorityColor = (priority: TaskPriority) => {
        switch (priority) {
            case 'high': return 'danger';
            case 'medium': return 'warning';
            case 'low': return 'success';
            default: return 'secondary';
        }
    };

    const formatDate = (date: string) => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const formatDateTime = (date: string) => new Date(date).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    const formatFileSize = (bytes: number) => {
        if (!bytes) return "-";
        const kb = bytes / 1024;
        return kb < 1024 ? `${kb.toFixed(1)} KB` : `${(kb / 1024).toFixed(1)} MB`;
    };

    const SkeletonRow = () => (
        <tr className="animate-pulse">
            <td className="px-4 py-3"><div className="h-4 bg-gray-200 rounded w-32 mb-2"></div><div className="h-3 bg-gray-200 rounded w-20"></div></td>
            <td className="px-4 py-3"><div className="h-5 bg-gray-200 rounded w-16"></div></td>
            <td className="px-4 py-3"><div className="h-4 bg-gray-200 rounded w-24"></div></td>
            <td className="px-4 py-3"><div className="h-4 bg-gray-200 rounded w-32"></div></td>
            <td className="px-4 py-3"><div className="h-4 bg-gray-200 rounded w-28"></div></td>
            <td className="px-4 py-3"><div className="h-6 bg-gray-200 rounded-full w-20"></div></td>
        </tr>
    );

    return (
        <>
            <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
                <ul className="flex space-x-2 items-center">
                    <li><Link to="/manage_inventory" className="text-primary text-lg hover:underline">Inventory Management</Link></li>
                    <li className="text-gray-400">/</li>
                    <li><span className="text-gray-600 text-lg">Verified Tasks</span></li>
                </ul>
            </div>

            <div className="pt-4">
                <div className="p-6 rounded-xl shadow-lg bg-white">
                    <div className="mb-4 flex justify-end">
                        <div className="relative w-64">
                            <input
                                type="text"
                                placeholder="Search verified tasks..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full px-4 py-2 pl-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                            />
                            <svg className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-gray-50">
                                <tr className="border-b border-gray-200">
                                    <th className="text-left py-3 px-4 font-semibold text-gray-600">Task</th>
                                    <th className="text-left py-3 px-4 font-semibold text-gray-600">Priority</th>
                                    <th className="text-left py-3 px-4 font-semibold text-gray-600">Due Date</th>
                                    <th className="text-left py-3 px-4 font-semibold text-gray-600">Assigned To</th>
                                    <th className="text-left py-3 px-4 font-semibold text-gray-600">Verified At</th>
                                    <th className="text-left py-3 px-4 font-semibold text-gray-600">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    [...Array(5)].map((_, i) => <SkeletonRow key={i} />)
                                ) : tasks.length > 0 ? (
                                    tasks.map((task) => (
                                        <tr key={task.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                                            <td className="px-4 py-3">
                                                <p className="font-medium text-gray-800">{task.task_name}</p>
                                                {task.notes && <p className="text-xs text-gray-500 truncate max-w-[200px]">{task.notes}</p>}
                                            </td>
                                            <td className="px-4 py-3"><Badge color={getPriorityColor(task.priority)}>{task.priority}</Badge></td>
                                            <td className="px-4 py-3">
                                                <p className="text-sm">{formatDate(task.due_date)}</p>
                                                {task.due_time && <p className="text-xs text-gray-500">{task.due_time}</p>}
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-xs font-bold text-gray-600">
                                                        {task.assigned_staff?.staff_name?.charAt(0) || '?'}
                                                    </div>
                                                    <span className="text-sm">{task.assigned_staff?.staff_name || 'Unassigned'}</span>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className="text-sm">{task.verified_at ? formatDateTime(task.verified_at) : '-'}</span>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-sm bg-green-100 px-2 py-1 rounded-full text-green-700 font-medium">
                                                        {task.status || 'Unknown'}
                                                    </span>
                                                    <button
                                                        onClick={() => openDetailModal(task.id)}
                                                        className="text-gray-500 hover:text-primary transition-colors"
                                                        title="View full details"
                                                    >
                                                        <IconEye className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={6} className="text-center py-12">
                                            <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                                            </svg>
                                            <p className="text-gray-500">No verified tasks found</p>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {!loading && tasks.length > 0 && (
                        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mt-6 pt-4 border-t">
                            <div className="text-sm text-gray-600">
                                Showing {((pagination.current_page - 1) * pagination.per_page) + 1} to{' '}
                                {Math.min(pagination.current_page * pagination.per_page, pagination.total)} of{' '}
                                {pagination.total} entries
                                <select value={perPage} onChange={handlePerPageChange} className="ml-3 px-2 py-1 border rounded-md text-sm">
                                    <option value={10}>10</option>
                                    <option value={25}>25</option>
                                    <option value={50}>50</option>
                                    <option value={100}>100</option>
                                </select>
                            </div>
                            <div className="flex gap-2">
                                <button onClick={() => handlePageChange(pagination.current_page - 1)} disabled={pagination.current_page === 1} className="w-8 h-8 flex items-center justify-center border rounded-full disabled:opacity-50 hover:bg-gray-50">
                                    <IconChevronLeft className="w-4 h-4" />
                                </button>
                                <div className="flex gap-1">
                                    {Array.from({ length: Math.min(5, pagination.last_page) }, (_, i) => {
                                        let pageNum;
                                        if (pagination.last_page <= 5) pageNum = i + 1;
                                        else if (pagination.current_page <= 3) pageNum = i + 1;
                                        else if (pagination.current_page >= pagination.last_page - 2) pageNum = pagination.last_page - 4 + i;
                                        else pageNum = pagination.current_page - 2 + i;
                                        return (
                                            <button key={pageNum} onClick={() => handlePageChange(pageNum)} className={`w-8 h-8 flex items-center justify-center border rounded-full ${pagination.current_page === pageNum ? 'bg-primary text-white border-primary' : 'hover:bg-gray-50'}`}>
                                                {pageNum}
                                            </button>
                                        );
                                    })}
                                </div>
                                <button onClick={() => handlePageChange(pagination.current_page + 1)} disabled={pagination.current_page === pagination.last_page} className="w-8 h-8 flex items-center justify-center border rounded-full disabled:opacity-50 hover:bg-gray-50">
                                    <IconChevronRight className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* ==================== MODAL ==================== */}
            {detailOpen && (
                <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/50 p-4" onClick={() => setDetailOpen(false)}>
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>

                        {/* Header */}
                        <div className="flex items-start justify-between p-5 border-b bg-gray-50/50">
                            <div className="flex-1 pr-4 min-w-0">
                                {detailLoading ? (
                                    <div className="space-y-2">
                                        <div className="h-6 w-48 bg-gray-200 rounded animate-pulse" />
                                        <div className="h-4 w-32 bg-gray-200 rounded animate-pulse" />
                                    </div>
                                ) : detailData?.task ? (
                                    <>
                                        <div className="flex items-center gap-2 flex-wrap mb-1">
                                            <h2 className="text-lg font-bold text-gray-800 break-words">{detailData.task.task_name}</h2>
                                            <Badge color={getPriorityColor(detailData.task.priority) as any}>{detailData.task.priority?.toUpperCase()}</Badge>
                                            <Badge color="success">{detailData.task.status?.replace("_", " ").toUpperCase()}</Badge>
                                            {detailData.task.is_recurring && <Badge color="info">RECURRING</Badge>}
                                        </div>
                                        <p className="text-xs text-gray-500">Task #{detailData.task.id} · {detailData.task.department?.name || "-"}</p>
                                    </>
                                ) : null}
                            </div>
                            <button onClick={() => setDetailOpen(false)} className="p-1 text-gray-400 hover:text-gray-700 bg-white rounded-full">
                                <IconX className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Body */}
                        <div className="flex-1 overflow-y-auto p-5 space-y-6">
                            {detailLoading ? (
                                <div className="space-y-4 animate-pulse">
                                    <div className="grid grid-cols-2 gap-4">
                                        {[...Array(4)].map((_, i) => <div key={i}><div className="h-3 w-20 bg-gray-200 rounded mb-2" /><div className="h-4 w-32 bg-gray-200 rounded" /></div>)}
                                    </div>
                                    <div className="h-24 bg-gray-200 rounded" />
                                </div>
                            ) : detailData?.task ? (
                                <>
                                    {/* Top Info Grid */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-gray-50 p-4 rounded-lg border border-gray-100">
                                        <div>
                                            <p className="text-xs uppercase text-gray-400 mb-1">Due Date</p>
                                            <p className="text-sm font-medium text-gray-800">
                                                {formatDate(detailData.task.due_date)}
                                                {detailData.task.due_time && <span className="text-gray-500 text-xs ml-2">at {detailData.task.due_time}</span>}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-xs uppercase text-gray-400 mb-1">Department</p>
                                            <p className="text-sm font-medium text-gray-800">{detailData.task.department?.name || "-"}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs uppercase text-gray-400 mb-1">Assigned To</p>
                                            <div className="flex items-center gap-2">
                                                <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[10px] font-bold">
                                                    {detailData.task.assigned_staff?.staff_name?.charAt(0) || "?"}
                                                </div>
                                                <p className="text-sm font-medium text-gray-800">{detailData.task.assigned_staff?.staff_name || "Unassigned"}</p>
                                            </div>
                                        </div>
                                        <div>
                                            <p className="text-xs uppercase text-gray-400 mb-1">Assigned By</p>
                                            <p className="text-sm font-medium text-gray-800">{detailData.task.assigned_by_staff?.staff_name || "-"}</p>
                                        </div>
                                    </div>

                                    {/* Notes (Fixed overflow with break-words) */}
                                    {detailData.task.notes && (
                                        <div>
                                            <h3 className="text-sm font-semibold text-gray-700 mb-2">Notes</h3>
                                            <div className="bg-gray-50 border border-gray-100 rounded-lg p-3 text-sm text-gray-700 whitespace-pre-wrap break-words overflow-hidden">
                                                {detailData.task.notes}
                                            </div>
                                        </div>
                                    )}

                                    {/* Timeline (Full details with who, when, and notes) */}
                                    <div>
                                        <h3 className="text-sm font-semibold text-gray-700 mb-3">Timeline</h3>
                                        {detailData.timeline?.length === 0 ? (
                                            <p className="text-sm text-gray-400">No activity recorded yet.</p>
                                        ) : (
                                            <ol className="relative border-l-2 border-gray-200 ml-2 space-y-6">
                                                {detailData.timeline.map((item: TimelineItem, i: number) => {
                                                    const color = item.key === "verified" ? "bg-green-500" : item.key === "completed" ? "bg-blue-500" : item.key === "started" ? "bg-amber-500" : "bg-gray-400";
                                                    return (
                                                        <li key={i} className="ml-5">
                                                            <span className={`absolute -left-[9px] mt-1.5 w-4 h-4 rounded-full ${color} ring-4 ring-white`} />
                                                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1">
                                                                <p className="text-sm font-bold text-gray-800">{item.label}</p>
                                                                <p className="text-xs text-gray-500 font-medium">{formatDateTime(item.at)}</p>
                                                            </div>
                                                            {item.by && (
                                                                <p className="text-xs text-gray-500 mb-2">
                                                                    by <span className="font-semibold text-gray-700">{item.by}</span>
                                                                </p>
                                                            )}
                                                            {item.note && (
                                                                <div className="mt-1 text-sm text-gray-700 bg-gray-50 rounded p-3 whitespace-pre-wrap break-words border border-gray-100">
                                                                    {item.note}
                                                                </div>
                                                            )}
                                                        </li>
                                                    );
                                                })}
                                            </ol>
                                        )}
                                    </div>

                                    {/* Documents */}
                                    {detailData.task.documents?.length > 0 && (
                                        <div>
                                            <h3 className="text-sm font-semibold text-gray-700 mb-2">Documents ({detailData.task.documents.length})</h3>
                                            <ul className="space-y-2">
                                                {detailData.task.documents.map((doc: any) => (
                                                    <li key={doc.id} className="flex items-center justify-between gap-4 bg-gray-50 border border-gray-100 rounded-lg p-3">
                                                        <div className="flex-1 min-w-0">
                                                            <p className="text-sm font-medium text-gray-800 break-words">{doc.document_name}</p>
                                                            <p className="text-xs text-gray-500 mt-0.5">{formatFileSize(doc.file_size)} · {doc.upload_type}</p>
                                                        </div>
                                                        <a href={doc.document_url || `${storageBaseUrl}/${doc.document_path}`} target="_blank" rel="noopener noreferrer" className="text-primary text-sm font-medium hover:underline whitespace-nowrap">
                                                            View
                                                        </a>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                </>
                            ) : null}
                        </div>

                        {/* Footer */}
                        <div className="flex justify-end p-4 border-t bg-gray-50">
                            <button onClick={() => setDetailOpen(false)} className="px-5 py-2 rounded-lg border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

export default VerifiedTask;
