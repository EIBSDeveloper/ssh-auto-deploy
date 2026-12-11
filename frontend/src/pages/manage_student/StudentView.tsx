import { Link, useLocation, useParams } from "react-router-dom";
import { useState, useEffect } from "react";
import IconCaretLeft from "../../components/Icon/IconCaretLeft";
import IconUser from "../../components/Icon/IconUser";
import Select from "../../components/Select";
import Datepicker from "../../components/Datepicker";
import Timepicker from "../../components/Timepicker";
import FileDropzone from "../../components/FileDropzone";
import AssignTask from "../../modals/manage_student/AssignTask";
import IconBox from "../../components/Icon/IconBox";
import IconCreditCard from "../../components/Icon/IconCreditCard";
import IconCalendar from "../../components/Icon/IconCalendar";
import Tabs from "../../components/Tabs";
import IconPhone from "../../components/Icon/IconPhone";
import IconMail from "../../components/Icon/IconMail";
import IconMapPin from "../../components/Icon/IconMapPin";
import IconBook from "../../components/Icon/IconBook";
import IconClock from "../../components/Icon/IconClock";
import IconNotes from "../../components/Icon/IconNotes";
import Timeline from "../../components/Timeline";
import Badge from "../../components/Badge";
import Button from "../../components/Buttons";
import IconPlus from "../../components/Icon/IconPlus";
import DataTables from "../../components/DataTables";
import AssignMaterial from "../../modals/manage_student/AssignMaterial";
import CollectFee from "../../modals/manage_student/CollectFee";
import Dropdown from '../../components/Dropdown';
import IconMenuDocumentation from "../../components/Icon/Menu/IconMenuDocumentation";
import IconHorizontalDots from '../../components/Icon/IconHorizontalDots';
import IconTrashLines from '../../components/Icon/IconTrashLines';
import IconTimeLine from "../../components/Icon/IconTimeLine";
import IconDownload from "../../components/Icon/IconDownload";
import IconPencil from "../../components/Icon/IconPencil";
import AddAssignment from "../../modals/manage_student/AddAssignment";
import EditAssignment from "../../modals/manage_student/EditAssignment";
import { decodeId } from '../../utils/hashId';
import api from '../../api/axios';
import { toast } from "react-toastify";

type StudentData = {
    id: number;
    std_id: string;
    name: string;
    email: string;
    phone: string;
    address: string;
    image: string | null;
    dob: string;
    enrollment_date: string;
    emergency_contact_name: string;
    emergency_contact_number: string;
    status: string;
    branch: string | null;
    course: string | null;
    batch: string | null;
    trainer: string | null;
    co_trainer: string | null;
    support_staff: string | null;
    total_fee: number;
    paid_amount: number;
    balance_amount: number;
};

// Comment interface
interface StudentComment {
    id: number;
    student_id: number;
    comment: string;
    is_edited: boolean;
    is_task_check: boolean;
    updated_by: number | null;
    status: number;
    created_at: string;
    updated_at: string;
    created_by?: {
        id: number;
        staff_name: string;
        staff_pic: string | null;
    };
}

type Transaction = {
    id: number;
    invoice_no: string;
    credit: string;
    payment_mode: number;
    mode: {
        id: number;
        name: string;
    };
    name: string;
    transaction_date: string;
    status: string;
    type: string;
};

type FeeManagementInstallment = {
    id: number;
    amount: string;
    due_date: string;
    installment_status: string;
    paid_amount: string;
    paid_date: string | null;
    type: string;
};

type FeeManagement = {
    id: number;
    type: string;
    total_amount: string;
    total_payable: string;
    payment_type: string;
    emi_months: number;
    interest_rate: string;
    schedule_status: string;
    installments: FeeManagementInstallment[];
};

type Material = {
    id: number;
    branch_id: number;
    student_id: number;
    material_id: number | null;
    material_stock_id: number | null;
    status: number;
    created_at: string;
    created_by: number | {
        id: number;
        staff_name: string;
        staff_email?: string;
    };
    updated_at: string;
    updated_by: number;
    material?: {
        id: number;
        name: string;
        items: string;
        description?: string;
    } | null;
    material_stock?: {
        id: number;
        name: string;
        quantity: string;
        code?: string;
        unit?: string;
    } | null;
};

type Schedule = {
    id: number;
    date: string;
    start_time: string;
    end_time: string;
    duration: string;
    status: number;
    course?: {
        course_name: string;
    };
    module?: {
        module_title: string;
        description: string;
    };
    batch?: {
        batch_name: string;
        end_time: string;
        start_time: string;
    };
};
type TaskDraft = {
    priority: string;
    department: string;
    isRecurring: boolean;
    recurringType: string;
    dueDate: string;
    dueTime: string;
    assignedStaff: string;
    notes: string;
    file: File | null;
};
type CommentEntry = {
    id: string;
    text: string;
    createdAt: Date;
    showTaskForm: boolean;
    isTask: boolean;
    taskDraft: TaskDraft;
};

// Simple types for the UI after transformation
interface ScheduleDisplay {
    id: string | number;
    date: string | null;
    time: string | null;
    title: string;
    description: string;
    duration: string;
    room: string;
    batch: string;
    batch_name: string | null;
    start_time: string | null;
    end_time: string | null;
    status: number | null;
    course_name: string;
    batch_id: number | null;
    course_id: number | null;
    is_default?: boolean;
}

interface BatchWithSchedulesDisplay {
    batch_id: number | null;
    batch_name: string | null;
    course_name: string;
    schedules: ScheduleDisplay[];
}

/* ============================================================================ */
const StudentView = () => {
    const { id: encryptedId } = useParams();
    const studentId = decodeId(encryptedId || '');
    const [loading, setLoading] = useState(true);
    const [student, setStudent] = useState<StudentData | null>(null);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [feeManagement, setFeeManagement] = useState<FeeManagement[]>([]);
    const [installments, setInstallments] = useState<FeeManagementInstallment[]>([]);
    const [materials, setMaterials] = useState<Material[]>([]);
    const [assignedMaterials, setAssignedMaterials] = useState<Material[]>([]);
    const [resources, setResources] = useState<Material[]>([]);
    const [schedules, setSchedules] = useState<Schedule[]>([]);
    const [open, setOpen] = useState(false);
    const [openFeeModal, setOpenFeeModal] = useState(false);
    const [selectedStudent, setSelectedStudent] = useState<any>(null);
    const [openAssignment, setOpenAssignment] = useState(false);
    /* ==================== Timeline / Comment-to-Task state ==================== */
    const [timelineEntries, setTimelineEntries] = useState<CommentEntry[]>([]);
    const [comments, setComments] = useState<StudentComment[]>([]);
    const [commentText, setCommentText] = useState("");
    const [editingComment, setEditingComment] = useState<StudentComment | null>(null);
    const [showTaskForm, setShowTaskForm] = useState<number | null>(null);
    const [loadingComments, setLoadingComments] = useState(false);
    const [openAssignModal, setOpenAssignModal] = useState(false);
    const [selectedCommentId, setSelectedCommentId] = useState<number | null>(null);

    // Add these states in the component
    const [pendingSchedules, setPendingSchedules] = useState<ScheduleDisplay[]>([]);
    const [completedSchedules, setCompletedSchedules] = useState<ScheduleDisplay[]>([]);
    const [batchesWithSchedules, setBatchesWithSchedules] = useState<BatchWithSchedulesDisplay[]>([]);
    // Fetch comments for the student
    const fetchComments = async () => {
        if (!studentId) return;
        setLoadingComments(true);
        try {
            const response = await api.get(`/student/comments/${studentId}`);
            if (response.data.status === 200) {
                setComments(response.data.data);
            }
        } catch (error) {
            console.error('Error fetching comments:', error);
            toast.error('Failed to load comments');
        } finally {
            setLoadingComments(false);
        }
    };

    // Add new comment
    const handleAddComment = async () => {
        if (!commentText.trim()) {
            toast.warning('Please enter a comment');
            return;
        }

        try {
            const response = await api.post('/student/comments', {
                student_id: studentId,
                comment: commentText.trim(),
                is_task_check: false
            });

            if (response.data.status === 201) {
                toast.success('Comment added successfully');
                setCommentText('');
                fetchComments();
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to add comment');
        }
    };

    // Edit comment
    const handleEditComment = async (commentId: number, newText: string) => {
        try {
            const response = await api.put(`/student/comments/${commentId}`, {
                comment: newText,
                is_task_check: false
            });

            if (response.data.status === 200) {
                toast.success('Comment updated successfully');
                setEditingComment(null);
                fetchComments();
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to update comment');
        }
    };

    // Delete comment
    const handleDeleteComment = async (commentId: number) => {
        if (!window.confirm('Are you sure you want to delete this comment?')) return;

        try {
            const response = await api.delete(`/student/comments/${commentId}`);
            if (response.data.status === 200) {
                toast.success('Comment deleted successfully');
                fetchComments();
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to delete comment');
        }
    };

    // Toggle task checkbox
    const handleToggleTaskCheck = async (comment: StudentComment) => {
        try {
            const newValue = !comment.is_task_check;

            // If unchecking, just update the comment
            if (!newValue) {
                const response = await api.patch(`/student/comments/${comment.id}/toggle-task`, {
                    is_task_check: false
                });
                if (response.data.status === 200) {
                    toast.success('Task removed from comment');
                    fetchComments();
                }
                return;
            }

            // If checking, show task creation modal
            setSelectedCommentId(comment.id);
            setOpenAssignModal(true);

        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to update task check');
        }
    };

    // Handle task creation from comment
    const handleTaskCreated = async (taskData: any) => {
        if (!selectedCommentId) return;

        try {
            // Update comment with task check
            const response = await api.patch(`/student/comments/${selectedCommentId}/toggle-task`, {
                is_task_check: true,
                task_data: taskData
            });

            if (response.data.status === 200) {
                toast.success('Task created successfully from comment');
                setOpenAssignModal(false);
                setSelectedCommentId(null);
                fetchComments();
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to create task');
        }
    };




    // Effect to fetch comments on load and student change
    useEffect(() => {
        if (studentId) {
            fetchComments();
        }
    }, [studentId]);

    // Timeline Tab Content
    const timelineTabContent = (
        <div className="grid grid-cols-1 gap-3">
            {/* Add Comment */}
            <div className="bg-white p-4 rounded-md shadow">
                <label className="text-base font-semibold block mb-3">Add Comment</label>
                <div className="flex flex-col gap-3">
                    <textarea
                        className="form-textarea w-full border border-gray-300 rounded-md p-2 text-sm focus:outline-none focus:border-primary"
                        rows={3}
                        placeholder="Write a comment..."
                        value={commentText}
                        onChange={(e) => {
                            setCommentText(e.target.value);
                        }}
                    />
                    <div className="flex justify-end">
                        <Button
                            variant="primary"
                            icon={<IconPlus />}
                            iconPosition="left"
                            onClick={handleAddComment}
                        >
                            Add Comment
                        </Button>
                    </div>
                </div>
            </div>

            {/* Comments List */}
            <div className="bg-white p-4 rounded-md shadow">
                <div className="flex items-center justify-between mb-4">
                    <label className="text-base font-semibold">Comments</label>
                    <span className="text-sm text-gray-500">{comments.length} comments</span>
                </div>

                {loadingComments ? (
                    <div className="text-center py-8">
                        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                    </div>
                ) : comments.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                        <IconTimeLine className="w-16 h-16 mx-auto mb-3 opacity-50" />
                        <p>No comments yet</p>
                        <p className="text-sm">Add a comment using the form above</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {comments.map((comment) => {
                            const isEditing = editingComment?.id === comment.id;
                            const staffName = comment.created_by?.staff_name || 'Unknown';

                            return (
                                <div key={comment.id} className="border rounded-md p-4 hover:bg-gray-50 transition-colors">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex items-start gap-3 flex-1">
                                            <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                                                <IconUser className="w-5 h-5" />
                                            </div>
                                            <div className="flex flex-col flex-1">
                                                {isEditing ? (
                                                    <div className="flex flex-col gap-2">
                                                        <textarea
                                                            className="form-textarea w-full border border-gray-300 rounded-md p-2 text-sm focus:outline-none focus:border-primary"
                                                            rows={2}
                                                            defaultValue={comment.comment}
                                                            onKeyDown={(e) => {
                                                                if (e.key === 'Escape') {
                                                                    setEditingComment(null);
                                                                }
                                                            }}
                                                            id={`edit-comment-${comment.id}`}
                                                        />
                                                        <div className="flex gap-2">
                                                            <Button
                                                                variant="primary"
                                                                size="sm"
                                                                onClick={() => {
                                                                    const textarea = document.getElementById(`edit-comment-${comment.id}`) as HTMLTextAreaElement;
                                                                    if (textarea) {
                                                                        handleEditComment(comment.id, textarea.value);
                                                                    }
                                                                }}
                                                            >
                                                                Save
                                                            </Button>
                                                            <Button
                                                                variant="secondary"
                                                                size="sm"
                                                                onClick={() => setEditingComment(null)}
                                                            >
                                                                Cancel
                                                            </Button>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <>
                                                        <span className="text-sm text-gray-900">{comment.comment}</span>
                                                        <div className="flex items-center gap-3 mt-1">
                                                            <span className="text-xs text-gray-500">
                                                                {staffName} • {new Date(comment.created_at).toLocaleString('en-IN', {
                                                                    day: '2-digit',
                                                                    month: 'short',
                                                                    year: 'numeric',
                                                                    hour: '2-digit',
                                                                    minute: '2-digit'
                                                                })}
                                                            </span>
                                                            {comment.is_edited && (
                                                                <span className="text-xs text-blue-400">(edited)</span>
                                                            )}
                                                            {comment.is_task_check && (
                                                                <Badge color="success" className="text-xs">
                                                                    Task Created
                                                                </Badge>
                                                            )}
                                                        </div>
                                                    </>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2 shrink-0">

                                            {/* Task checkbox - Once checked, cannot uncheck */}
                                            <div className="flex items-center gap-1">
                                                <input
                                                    type="checkbox"
                                                    className={`w-4 h-4 cursor-pointer ${
                                                        comment.is_task_check
                                                            ? 'accent-green-600 cursor-not-allowed opacity-70'
                                                            : 'accent-primary'
                                                    }`}
                                                    checked={comment.is_task_check}
                                                    onChange={() => {
                                                        // Only allow checking, not unchecking
                                                        if (!comment.is_task_check) {
                                                            handleToggleTaskCheck(comment);
                                                        }
                                                    }}
                                                    disabled={comment.is_task_check}
                                                    title={comment.is_task_check ? "Task already created" : "Convert to task"}
                                                />
                                                <span className={`text-xs ${comment.is_task_check ? 'text-green-600 font-medium' : 'text-gray-500'}`}>
                                                    {comment.is_task_check ? 'Task Converted' : 'Convert to Task'}
                                                </span>
                                            </div>

                                            {!isEditing && (
                                                <>
                                                    <button
                                                        onClick={() => setEditingComment(comment)}
                                                        className="p-1 hover:bg-gray-100 rounded transition-colors"
                                                        title="Edit comment"
                                                    >
                                                        <IconPencil className="w-4 h-4 text-gray-500" />
                                                    </button>
                                                    {/* <button
                                                        onClick={() => handleDeleteComment(comment.id)}
                                                        className="p-1 hover:bg-red-50 rounded transition-colors"
                                                        title="Delete comment"
                                                    >
                                                        <IconTrashLines className="w-4 h-4 text-red-500" />
                                                    </button> */}
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
    /* ============================================================================ */
    const [assignments, setAssignments] = useState<any[]>([]);
    const [editOpen, setEditOpen] = useState(false);
    const [editAssignment, setEditAssignment] = useState<any>(null);

    useEffect(() => {
        if (studentId) {
            fetchStudentData();
            fetchAssignments();
        }
    }, [studentId]);

     // Update fetchStudentData to include new schedule data
    const fetchStudentData = async () => {
        setLoading(true);
        try {
            const response = await api.get(`/student/${studentId}/view`);
            const data = response.data;

            setStudent(data.student);
            setTransactions(data.transactions || []);
            setFeeManagement(data.fee_management || []);
            setMaterials(data.materials || []);
            setSchedules(data.schedules || []);
            setPendingSchedules(data.pending_schedules || []);
            setCompletedSchedules(data.completed_schedules || []);

            // Separate materials into kits and stock items
            const kits = data.materials?.filter((m: Material) => m.material_id !== null && m.material !== null) || [];
            const stockItems = data.materials?.filter((m: Material) => m.material_stock_id !== null && m.material_stock !== null) || [];

            setAssignedMaterials(kits);
            setResources(stockItems);

            // Extract all installments from fee_management
            const allInstallments: FeeManagementInstallment[] = [];
            data.fee_management?.forEach((fm: FeeManagement) => {
                if (fm.installments && fm.installments.length > 0) {
                    allInstallments.push(...fm.installments);
                }
            });
            setInstallments(allInstallments);
        } catch (error) {
            console.error("Error fetching student data:", error);
        } finally {
            setLoading(false);
        }
    };

    // Fetch assignments for the student
    // Fetch assignments for the student
    const fetchAssignments = async () => {
        try {
            const response = await api.get(`/student/${studentId}/assignments`);
            if (response.data.status) {
                // Check if response.data.data is an array or has a data property
                const assignmentsData = response.data.data;

                // Handle different response structures
                if (Array.isArray(assignmentsData)) {
                    setAssignments(assignmentsData);
                } else if (assignmentsData && Array.isArray(assignmentsData.data)) {
                    // If it's paginated response with data property
                    setAssignments(assignmentsData.data);
                } else if (assignmentsData && Array.isArray(assignmentsData)) {
                    setAssignments(assignmentsData);
                } else {
                    // Default to empty array
                    setAssignments([]);
                }
            } else {
                setAssignments([]);
            }
        } catch (error) {
            console.error("Error fetching assignments:", error);
            setAssignments([]); // Set empty array on error
        }
    };

    // Handle assignment save
    const handleAssignmentSave = async (data: any) => {
        try {
            if (!studentId) {
                toast.error("Student ID is missing");
                return false;
            }

            const formData = new FormData();

            formData.append('student_id', studentId.toString());
            formData.append('type', data.type);
            formData.append('title', data.title);
            formData.append('description', data.description);

            if (data.due_date) {
                formData.append('due_date', data.due_date);
            }

            if (data.file) {
                formData.append('file', data.file);
            }

            const response = await api.post('/student/assignments', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            if (response.data.status) {
                toast.success('Assignment added successfully');
                fetchAssignments();
                return true;
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to add assignment');
            return false;
        }
    };

    // Handle edit assignment
    const handleEditAssignment = async (id: number, data: any) => {
        try {
            const formData = new FormData();
            formData.append('type', data.type);
            formData.append('title', data.title);
            formData.append('description', data.description);
            if (data.due_date) {
                formData.append('due_date', data.due_date);
            }
            if (data.file) {
                formData.append('file', data.file);
            }
            formData.append('_method', 'PUT');

            const response = await api.post(`/student/assignments/${id}`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            if (response.data.status) {
                toast.success('Assignment updated successfully');
                fetchAssignments();
                return true;
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to update assignment');
            return false;
        }
    };

    // Handle delete assignment
    const handleDeleteAssignment = async (id: number) => {
        if (window.confirm('Are you sure you want to delete this assignment?')) {
            try {
                const response = await api.delete(`/student/assignments/${id}`);
                if (response.data.status) {
                    toast.success('Assignment deleted successfully');
                    fetchAssignments();
                }
            } catch (error: any) {
                toast.error(error.response?.data?.message || 'Failed to delete assignment');
            }
        }
    };

    // Handle download file
    const handleDownload = async (filePath: string, fileName: string) => {
        try {
            const response = await api.get(`/student/assignments/download/${filePath}`, {
                responseType: 'blob'
            });

            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', fileName);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
        } catch (error) {
            toast.error('Failed to download file');
        }
    };

    const formatDate = (dateStr: string) => {
        if (!dateStr) return "-";
        const date = new Date(dateStr);
        const day = String(date.getDate()).padStart(2, '0');
        const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        const month = monthNames[date.getMonth()];
        const year = date.getFullYear();
        return `${day}-${month}-${year}`;
    };
    const formatTime = (timeStr: string | undefined | null) => {
        if (!timeStr) return "-";

        // Handle format like "06:30:00" or "07:30:00"
        const parts = timeStr.split(':');
        if (parts.length < 2) return "-";

        let hours = parseInt(parts[0]);
        const minutes = parseInt(parts[1]);

        if (isNaN(hours) || isNaN(minutes)) return "-";

        const ampm = hours >= 12 ? 'PM' : 'AM';
        hours = hours % 12;
        hours = hours ? hours : 12; // Convert hour '0' to '12'

        const formattedHours = String(hours).padStart(2, '0');
        const formattedMinutes = String(minutes).padStart(2, '0');

        return `${formattedHours}:${formattedMinutes} ${ampm}`;
    };

    const formatDateTime = (dateTimeStr: string) => {
        if (!dateTimeStr) return "-";
        const date = new Date(dateTimeStr);
        const day = String(date.getDate()).padStart(2, '0');
        const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        const month = monthNames[date.getMonth()];
        const year = date.getFullYear();
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        return `${day}-${month}-${year} at ${hours}:${minutes}`;
    };


    const formatTimelineFromMaterials = (materialsList: Material[], type: 'kit' | 'resource') => {
        return materialsList.map((item) => {
            let title = '';
            let subtitle = '';
            let itemType = '';
            // Get staff name from created_by (handle both object and ID)
            let staffName = 'Unknown';
            if (item.created_by && typeof item.created_by === 'object') {
                staffName = item.created_by.staff_name || 'Unknown';
            } else if (item.created_by) {
                staffName = `Staff ID: ${item.created_by}`;
            }

            if (type === 'kit' && item.material) {
                title = item.material.name;
                itemType = 'Material Kit';
                subtitle = `Issued by: ${staffName}`;

                // Parse items JSON if available to show kit contents
                if (item.material.items) {
                    try {
                        const itemsList = JSON.parse(item.material.items);
                        if (Array.isArray(itemsList) && itemsList.length > 0) {
                            const itemsSummary = itemsList.map((i: any) => `${i.name} (${i.qty})`).join(', ');
                            subtitle = `Issued by: ${staffName} | Contains: ${itemsSummary}`;
                        }
                    } catch (e) {
                        // Invalid JSON, ignore
                    }
                }
            } else if (type === 'resource' && item.material_stock) {
                title = item.material_stock.name;
                itemType = 'Resource';
                const quantity = parseFloat(item.material_stock.quantity);
                const unit = item.material_stock.unit || 'pcs';
                subtitle = `Issued by: ${staffName} | Quantity: ${quantity} ${unit}`;

                if (item.material_stock.code) {
                    subtitle += ` | Code: ${item.material_stock.code}`;
                }
            }

            return {
                id: item.id,
                date: item.created_at?.split(' ')[0] || '',
                time: formatDateTime(item.created_at),
                title: title,
                subtitle: subtitle,
                type: itemType,
                status: item.status === 0 ? 'Assigned' : 'Returned',
            };
        });
    };

    const getScheduleStatusColor = (status: number | string) => {
        // Convert to string and then to lowercase for comparison
        const statusStr = String(status).toLowerCase();

        switch (statusStr) {
            case '2':
            case 'completed':
                return 'text-emerald-900 bg-emerald-100';
            case '1':
            case 'scheduled':
                return 'text-blue-700 bg-blue-200';
            case '3':
            case 'cancelled':
                return 'text-red-700 bg-red-100';
            default:
                return 'text-gray-700 bg-gray-100';
        }
    }
    const getScheduleStatusText = (status: number | string) => {
        const statusStr = String(status).toLowerCase();

        const textMap: Record<string, string> = {
            '1': 'Scheduled',
            '2': 'Completed',
            '3': 'Cancelled',
        };

        return textMap[statusStr] || 'Unknown';
    };

    const getInstallmentStatusColor = (status: string) => {
        switch (status?.toLowerCase()) {
            case 'paid':
                return 'bg-green-100 text-green-600';
            case 'pending':
                return 'bg-yellow-100 text-yellow-600';
            case 'overdue':
                return 'bg-red-100 text-red-600';
            default:
                return 'bg-gray-100 text-gray-600';
        }
    };

    // Transform transactions for display
    const transactionTableData = transactions.map(transaction => ({
        id: transaction.id,
        receipt_no: transaction.invoice_no,
        amount: parseFloat(transaction.credit),
         payment_method:
        typeof transaction.mode === 'object'
            ? transaction.mode.name
            : 'Unknown',
        payment_date: transaction.transaction_date,
        status: transaction.status === 'completed' ? 'Paid' : transaction.status,
        type: 'transaction'
    }));

    // Transform installments for display
    const installmentTableData = installments.map(installment => ({
        id: installment.id,
        receipt_no: `Installment-${installment.id}`,
        amount: parseFloat(installment.amount),
        payment_method: 'Installment',
        payment_date: installment.due_date,
        status: installment.installment_status === 'pending' && new Date(installment.due_date) < new Date() ? 'Overdue' :
                installment.installment_status === 'paid' ? 'Paid' : 'Upcoming',
        paid_amount: parseFloat(installment.paid_amount || '0'),
        paid_date: installment.paid_date,
        type: 'installment'
    }));

    // Combine both transactions and installments for the payment history table
    const paymentHistoryData = [...transactionTableData, ...installmentTableData].sort((a, b) => {
        const dateA = new Date(a.payment_date || a.payment_date);
        const dateB = new Date(b.payment_date || b.payment_date);
        return dateB.getTime() - dateA.getTime();
    });

    const statusColors: any = {
        Paid: "bg-green-100 text-green-600",
        completed: "bg-green-100 text-green-600",
        Upcoming: "bg-blue-100 text-blue-600",
        pending: "bg-blue-100 text-blue-600",
        Overdue: "bg-red-100 text-red-600",
        overdue: "bg-red-100 text-red-600",
    };

    const paymentColumns = [
        {
            accessor: "receipt_no",
            title: "Invoice/Ref No",
            render: ({ receipt_no, type }: any) => (
                <span className={`${type === 'installment' ? 'text-blue-600' : 'text-pink-600'}`}>
                    {receipt_no || "-"}
                    {type === 'installment' && <span className="text-xs ml-1"></span>}
                </span>
            ),
        },
        {
            accessor: "amount",
            title: "Amount",
            render: ({ amount, paid_amount, type }: any) => (
                <div>
                    <span>₹ {amount?.toLocaleString() || 0}</span>
                    {/* {type === 'installment' && paid_amount > 0 && (
                        <span className="text-xs text-green-600 ml-2">
                            Paid: ₹ {parseFloat(paid_amount).toLocaleString()}
                        </span>
                    )} */}
                </div>
            ),
        },
        {
            accessor: "payment_method",
            title: "Method",
            render: ({ payment_method, type }: any) => (
                <span className="capitalize">{payment_method || (type === 'installment' ? 'EMI' : '-')}</span>
            ),
        },
        {
            accessor: "payment_date",
            title: "Date",
            render: ({ payment_date }: any) => (
                <span>{payment_date ? formatDate(payment_date) : '-'}</span>
            ),
        },
        {
            accessor: "status",
            title: "Status",
            render: ({ status }: any) => (
                <span className={`px-2 py-1 text-xs rounded-full ${statusColors[status] || statusColors[status?.toLowerCase()] || "bg-gray-100 text-gray-600"}`}>
                    {status}
                </span>
            ),
        },
    ];

    // Fee Management Summary Component
    const FeeManagementSummary = () => {
        const schedule = feeManagement.find(fm => fm.type === 'schedule');

        if (!schedule) return null;

        return (
            <div className="bg-white p-4 rounded-md shadow mb-3">
                <label className="text-base font-semibold block mb-3">Payment Schedule (EMI Plan)</label>
                <div className="grid grid-cols-4 gap-4 mb-4">
                    <div className="bg-blue-50 p-3 rounded-md">
                        <span className="text-sm text-gray-500">Payment Type</span>
                        <p className="font-semibold text-lg capitalize">{schedule.payment_type}</p>
                    </div>
                    <div className="bg-blue-50 p-3 rounded-md">
                        <span className="text-sm text-gray-500">Total Amount</span>
                        <p className="font-semibold text-lg">₹ {parseFloat(schedule.total_amount).toLocaleString()}</p>
                    </div>
                    <div className="bg-blue-50 p-3 rounded-md">
                        <span className="text-sm text-gray-500">Interest Rate</span>
                        <p className="font-semibold text-lg">{schedule.interest_rate}%</p>
                    </div>
                    <div className="bg-blue-50 p-3 rounded-md">
                        <span className="text-sm text-gray-500">Total Payable</span>
                        <p className="font-semibold text-lg">₹ {parseFloat(schedule.total_payable).toLocaleString()}</p>
                    </div>
                </div>

                {installments.length > 0 && (
                    <div className="mt-4">
                        <label className="text-sm font-semibold block mb-2">Installment Schedule</label>
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Installment</th>
                                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Due Date</th>
                                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Paid Amount</th>
                                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">
                                    {installments.map((installment, index) => (
                                        <tr key={installment.id}>
                                            <td className="px-4 py-2 text-sm">EMI {index + 1}</td>
                                            <td className="px-4 py-2 text-sm">{formatDate(installment.due_date)}</td>
                                            <td className="px-4 py-2 text-sm">₹ {parseFloat(installment.amount).toLocaleString()}</td>
                                            <td className="px-4 py-2 text-sm text-green-600">
                                                ₹ {parseFloat(installment.paid_amount || '0').toLocaleString()}
                                            </td>
                                            <td className="px-4 py-2 text-sm">
                                                <span className={`px-2 py-1 text-xs rounded-full ${getInstallmentStatusColor(installment.installment_status)}`}>
                                                    {installment.installment_status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>
        );
    };

    const tabData = [
        { id: 'overview', label: 'Overview', icon: <IconUser /> },
        { id: 'materials', label: 'Materials', icon: <IconBox /> },
        { id: 'payment', label: 'Payment', icon: <IconCreditCard /> },
        { id: 'schedules', label: 'Schedule', icon: <IconCalendar /> },
        { id: 'Assignment', label: 'Assignment', icon: <IconNotes /> },
        { id: 'Timeline', label: 'Timeline', icon: <IconTimeLine /> }
    ];

    const [activeTab, setActiveTab] = useState("overview");

    const handleSave = (data: any) => {
        console.log("Saved:", data);
        fetchStudentData();
    };

    if (loading) {
        return <div className="flex justify-center items-center h-screen">Loading...</div>;
    }

    if (!student) {
        return <div className="p-4 text-center">Student not found</div>;
    }

    return (
        <>
            <div className="space-y-4">
                <div className="flex items-center gap-3">
                    <Link to="/manage_students">
                        <IconCaretLeft className="text-primary" />
                    </Link>
                    <div>
                        <h2 className="text-2xl font-semibold">{student.name}</h2>
                        <span className="text-sm text-gray-500">
                            Student ID: {student.std_id || student.id}
                        </span>
                    </div>
                    <span className={`ml-auto px-3 py-1 rounded-full text-sm ${
                        student.status === 'Active' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'
                    }`}>
                        {student.status}
                    </span>
                </div>

                <div className="flex items-center justify-between gap-5">
                    <Tabs
                        tabs={tabData}
                        defaultTab="overview"
                        onChange={(tabId) => setActiveTab(tabId)}
                    />
                    <div className="flex items-center justify-end gap-3">
                        <Button variant="primary" icon={<IconPlus />} iconPosition="left" onClick={() => setOpen(true)} >Assign Material</Button>
                        <Button variant="secondary" icon={<IconPlus />} iconPosition="left" onClick={() => setOpenAssignment(true)} >Add Assignment/Project</Button>
                    </div>
                </div>

                <div className="mt-1">
                    {activeTab === "overview" && (
                        <>
                            <div className="grid grid-cols-2 gap-2 mb-3">
                                <div className="bg-white p-4 rounded-md shadow">
                                    <label className="text-base font-semibold">Personal Information</label>
                                    <div className="grid grid-cols-3 gap-4 mb-3">
                                        <div className="flex flex-col gap-1">
                                            <div className="flex items-center justify-start gap-2">
                                                <IconPhone/>
                                                <span className="text-sm text-gray-500">Phone</span>
                                            </div>
                                            <span className="font-semibold">{student.phone || "-"}</span>
                                        </div>
                                        <div className="flex flex-col gap-1">
                                            <div className="flex items-center justify-start gap-2">
                                                <IconMail/>
                                                <span className="text-sm text-gray-500">Email</span>
                                            </div>
                                            <span className="font-semibold">{student.email || "-"}</span>
                                        </div>
                                        <div className="flex flex-col gap-1">
                                            <div className="flex items-center justify-start gap-2">
                                                <IconCalendar/>
                                                <span className="text-sm text-gray-500">Date of Birth</span>
                                            </div>
                                            <span className="font-semibold">
                                                {student.dob ? formatDate(student.dob) : "-"}
                                            </span>
                                        </div>
                                        <div className="flex flex-col gap-1">
                                            <div className="flex items-center justify-start gap-2">
                                                <IconMapPin/>
                                                <span className="text-sm text-gray-500">Address</span>
                                            </div>
                                            <span className="font-semibold">{student.address || "-"}</span>
                                        </div>
                                    </div>

                                    <label className="text-base font-semibold">Contact Information</label>
                                    <div className="grid grid-cols-3 gap-4">
                                        <div className="flex flex-col gap-1">
                                            <div className="flex items-center justify-start gap-2">
                                                <IconUser/>
                                                <span className="text-sm text-gray-500">Contact Name</span>
                                            </div>
                                            <span className="font-semibold">{student.emergency_contact_name || "-"}</span>
                                        </div>
                                        <div className="flex flex-col gap-1">
                                            <div className="flex items-center justify-start gap-2">
                                                <IconPhone/>
                                                <span className="text-sm text-gray-500">Phone</span>
                                            </div>
                                            <span className="font-semibold">{student.emergency_contact_number || "-"}</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-white p-4 rounded-md shadow">
                                    <div className="grid grid-cols-2 gap-2">
                                        <div className="border-r">
                                            <label className="text-base font-semibold">Enrollment Details</label>
                                            <div className="grid grid-cols-1 gap-4">
                                                <div className="flex flex-col gap-1">
                                                    <div className="flex items-center justify-start gap-2">
                                                        <IconBook/>
                                                        <span className="text-sm text-gray-500">Course</span>
                                                    </div>
                                                    <span className="font-semibold text-primary">{student.course || "-"}</span>
                                                </div>
                                                <div className="flex flex-col gap-1">
                                                    <div className="flex items-center justify-start gap-2">
                                                        <IconClock/>
                                                        <span className="text-sm text-gray-500">Batch</span>
                                                    </div>
                                                    <span className="font-semibold">{student.batch || "-"}</span>
                                                </div>
                                                <div className="flex flex-col gap-1">
                                                    <div className="flex items-center justify-start gap-2">
                                                        <IconCalendar/>
                                                        <span className="text-sm text-gray-500">Enrollment Date</span>
                                                    </div>
                                                    <span className="font-semibold">
                                                        {student.enrollment_date ? formatDate(student.enrollment_date) : "-"}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                        <div>
                                            <label className="text-base font-semibold">Payment Details</label>
                                            <div className="grid grid-cols-1 gap-2">
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="text-sm text-gray-500">Total Fee</span>
                                                    <span className="font-semibold text-dark text-lg">₹ {student.total_fee?.toLocaleString() || 0}</span>
                                                </div>
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="text-sm text-gray-500">Paid Fee</span>
                                                    <span className="font-semibold text-success text-lg">₹ {student.paid_amount?.toLocaleString() || 0}</span>
                                                </div>
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="text-sm text-gray-500">Balance Fee</span>
                                                    <span className="font-bold text-danger text-lg">₹ {student.balance_amount?.toLocaleString() || 0}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-2">
                                <div className="bg-white p-4 rounded-md shadow">
                                    <label className="text-base font-semibold">Trainers & Support Staff</label>
                                    <div className="grid grid-cols-3 gap-4 mb-3">
                                        <div className="flex flex-col gap-1">
                                            <div className="flex items-center justify-start gap-2">
                                                <IconUser/>
                                                <span className="text-sm text-gray-500">Trainer</span>
                                            </div>
                                            <span className="font-semibold">{student.trainer || "Not Assigned"}</span>
                                        </div>
                                        <div className="flex flex-col gap-1">
                                            <div className="flex items-center justify-start gap-2">
                                                <IconUser/>
                                                <span className="text-sm text-gray-500">Co-Trainer</span>
                                            </div>
                                            <span className="font-semibold">{student.co_trainer || "Not Assigned"}</span>
                                        </div>
                                         <div className="flex flex-col gap-1">
                                            <div className="flex items-center justify-start gap-2">
                                                <IconUser/>
                                                <span className="text-sm text-gray-500">Support Staff</span>
                                            </div>
                                            <span className="font-semibold">{student.support_staff || "Not Assigned"}</span>
                                        </div>
                                    </div>

                                </div>
                            </div>
                        </>
                    )}

                    {activeTab === "materials" && (
                        <div className="grid grid-cols-2 gap-4">
                            {/* Assigned Materials Section - Material Kits */}
                            <div className="bg-white p-4 rounded-md shadow">
                                <label className="text-base font-semibold mb-4 block">Assigned Materials</label>
                                {assignedMaterials.length > 0 ? (
                                    <Timeline items={formatTimelineFromMaterials(assignedMaterials, 'kit')} />
                                ) : (
                                    <p className="text-gray-500 text-center py-4">No materials assigned</p>
                                )}
                            </div>

                            {/* Resources Section - Material Stock Items */}
                            <div className="bg-white p-4 rounded-md shadow">
                                <label className="text-base font-semibold mb-4 block">Resources</label>
                                {resources.length > 0 ? (
                                    <Timeline items={formatTimelineFromMaterials(resources, 'resource')} />
                                ) : (
                                    <p className="text-gray-500 text-center py-4">No resources assigned</p>
                                )}
                            </div>
                        </div>
                    )}
                    {activeTab === "schedules" && (
                        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                            {/* Left Side - Pending Schedules */}
                            <div className="bg-white p-4 rounded-md shadow">
                                <div className="flex items-center justify-between gap-2 mb-4">
                                    <label className="text-base font-semibold">
                                        Pending Schedules
                                    </label>
                                    <Badge variant="outline" color="info" className="rounded-full">
                                        {pendingSchedules.length} Pending
                                    </Badge>
                                </div>
                                <div className="grid grid-cols-1 gap-3 max-h-[600px] overflow-y-auto pr-2">
                                    {pendingSchedules.length > 0 ? (
                                        pendingSchedules.map((schedule) => (
                                            <div key={schedule.id} className="bg-gray-100 rounded-md p-4 hover:shadow-md transition-shadow">
                                                <div className="flex justify-start items-start gap-3">
                                                    <div className="flex flex-col items-center min-w-[125px]">
                                                        <span className="text-dark font-semibold text-sm">
                                                            {schedule.date ? formatDate(schedule.date) : '-'}
                                                        </span>
                                                        <span className="text-black font-bold text-base text-center">
                                                            {schedule.start_time ? formatTime(schedule.start_time) : '-'} -
                                                            {schedule.end_time ? formatTime(schedule.end_time) : '-'}
                                                        </span>
                                                    </div>
                                                    <div className="flex flex-col gap-2 border-l px-3 border-gray-400 flex-1">
                                                        <div className="flex justify-between items-start gap-3">
                                                            <div className="flex flex-col">
                                                                <span className="text-black font-semibold text-base">
                                                                    {schedule.title || schedule.course_name || "Class"}
                                                                </span>
                                                                <span className="text-dark font-semibold text-sm">
                                                                    {schedule.description || "No description available"}
                                                                </span>
                                                            </div>
                                                            <Badge variant="filled" className="px-2 py-1 text-xs font-medium inline-flex items-center bg-primary text-white text-white bg-blue-200 rounded-full whitespace-nowrap">
                                                                {schedule.status === 1 ? 'Scheduled' : 'Scheduled'}
                                                            </Badge>
                                                        </div>
                                                        <div className="flex flex-wrap items-center gap-4">
                                                            <div className="flex items-center gap-1">
                                                                <IconClock />
                                                                <span className="text-sm">{schedule.duration || '2'} hrs</span>
                                                            </div>
                                                            <div className="flex items-center gap-1">
                                                                <IconMapPin />
                                                                <span className="text-sm">{schedule.room || '-'}</span>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-1">
                                                            <IconCalendar />
                                                            <div className="flex flex-col">
                                                                <span className="text-xs text-gray-500">Batch</span>
                                                                <span className="text-sm font-semibold text-primary">
                                                                    {schedule.batch_name || student?.batch || 'Not Assigned'}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="text-center py-8 text-gray-500">
                                            <p>No pending schedules</p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Right Side - Completed Schedules */}
                            <div className="bg-white p-4 rounded-md shadow">
                                <div className="flex items-center justify-between gap-2 mb-4">
                                    <label className="text-base font-semibold">Completed Schedules</label>
                                    <Badge variant="outline" color="success" className="rounded-full">
                                        {completedSchedules.length} Completed
                                    </Badge>
                                </div>
                                <div className="grid grid-cols-1 gap-3 max-h-[600px] overflow-y-auto pr-2">
                                    {completedSchedules && completedSchedules.length > 0 ? (
                                        completedSchedules.map((schedule) => (
                                            <div
                                                key={schedule.id}
                                                className="bg-gray-50 rounded-md p-3 border border-gray-200 hover:shadow-sm transition-shadow"
                                            >
                                                <div className="flex justify-start items-start gap-3">
                                                    <div className="flex flex-col items-center min-w-[125px]">
                                                        <span className="text-dark font-semibold text-sm">
                                                            {schedule.date ? formatDate(schedule.date) : '-'}
                                                        </span>
                                                        <span className="text-black font-bold text-base text-center">
                                                            {schedule.start_time ? formatTime(schedule.start_time) : '-'} -
                                                            {schedule.end_time ? formatTime(schedule.end_time) : '-'}
                                                        </span>
                                                    </div>
                                                    <div className="flex flex-col gap-2 border-l px-3 border-gray-300 flex-1">
                                                        <div className="flex justify-between items-start gap-3">
                                                            <div className="flex flex-col">
                                                                <span className="text-black font-semibold text-base">
                                                                    {schedule.title || schedule.course_name || "Class"}
                                                                </span>
                                                                <span className="text-dark font-semibold text-sm">
                                                                    {schedule.description || "No description available"}
                                                                </span>
                                                            </div>
                                                            <Badge
                                                                variant="filled"
                                                                color="success"
                                                                className="text-white bg-emerald-100 rounded-full whitespace-nowrap"
                                                            >
                                                                Completed
                                                            </Badge>
                                                        </div>
                                                        <div className="flex flex-wrap items-center gap-4">
                                                            <div className="flex items-center gap-1">
                                                                <IconClock />
                                                                <span className="text-sm">{schedule.duration || '2'} hrs</span>
                                                            </div>
                                                            <div className="flex items-center gap-1">
                                                                <IconMapPin />
                                                                <span className="text-sm">{schedule.batch_name || 'Room 1'}</span>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-1">
                                                            <IconCalendar />
                                                            <div className="flex flex-col">
                                                                <span className="text-xs text-gray-500">Batch</span>
                                                                <span className="text-sm font-semibold text-primary">
                                                                    {schedule.batch_name || 'Not Assigned'}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="text-center py-8 text-gray-500">
                                            <p>No completed schedules</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === "payment" && (
                        <>
                            <div className="grid grid-cols-1 gap-2 mb-3">
                                <div className="bg-white p-4 rounded-md shadow">
                                    <div className="flex items-center justify-between gap-6 mb-2">
                                        <label className="text-base font-semibold">Payment History</label>
                                        <Button
                                            variant="primary"
                                            icon={<IconPlus />}
                                            iconPosition="left"
                                            onClick={() => {
                                                setSelectedStudent({
                                                    id: student.id,
                                                    name: student.name,
                                                });
                                                setOpenFeeModal(true);
                                            }}
                                        >
                                            Collect Fee
                                        </Button>
                                    </div>
                                    <DataTables
                                        data={paymentHistoryData}
                                        columns={paymentColumns}
                                    />
                                </div>
                            </div>

                            {/* Fee Management Schedule Section */}
                            {/* {feeManagement.length > 0 && <FeeManagementSummary />} */}

                            <div className="grid grid-cols-1 gap-2">
                                <div className="bg-white p-4 rounded-md shadow">
                                    <label className="text-base font-semibold">Fees Details</label>
                                    <div className="grid grid-cols-3 gap-4 mb-3">
                                        <div className="bg-slate-200 border border-gray-200 rounded-md p-2">
                                            <div className="flex flex-col gap-1">
                                                <span className="text-base text-gray-500">Total Fee</span>
                                                <span className="font-bold text-dark text-2xl">₹ {student.total_fee?.toLocaleString() || 0}</span>
                                            </div>
                                        </div>
                                        <div className="bg-emerald-100 border border-green-200 rounded-md p-2">
                                            <div className="flex flex-col gap-1">
                                                <span className="text-base text-gray-500">Paid Fee</span>
                                                <span className="font-bold text-success text-2xl">₹ {student.paid_amount?.toLocaleString() || 0}</span>
                                            </div>
                                        </div>
                                        <div className="bg-red-100 border border-red-200 rounded-md p-2">
                                            <div className="flex flex-col gap-1">
                                                <span className="text-base text-gray-500">Balance Fee</span>
                                                <span className="font-bold text-danger text-2xl">₹ {student.balance_amount?.toLocaleString() || 0}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </>
                    )}
                    {activeTab === "Assignment" && (
                        <div className="bg-white p-4 rounded-md shadow">
                            <div className="grid grid-cols-12">
                                <div className="col-span-12">
                                    <div className="flex items-center justify-between gap-2 mb-4">
                                        <label className="text-base font-semibold">Assignments / Projects</label>
                                        <div className="flex items-center justify-end gap-2">
                                            <IconCalendar />
                                            <span className="text-sm text-primary font-semibold">{student.batch}</span>
                                        </div>
                                    </div>
                                </div>
                                <div className="col-span-12">
                                    {assignments.length === 0 ? (
                                        <div className="text-center py-8 text-gray-500">
                                            No assignments or projects found
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-12 gap-3">
                                            {assignments.map((assignment, idx) => {
                                                const assignmentStatusColors: any = {
                                                    assigned: "primary",
                                                    submitted: "warning",
                                                    verified: "success",
                                                    rejected: "danger"
                                                };

                                                // Format status text for display
                                                const statusText = assignment.status === 'assigned' ? 'Assigned' :
                                                                assignment.status === 'submitted' ? 'Submitted' :
                                                                assignment.status === 'verified' ? 'Verified' :
                                                                assignment.status === 'rejected' ? 'Rejected' : 'Assigned';

                                                // Safely get files array
                                                const filesArray = (() => {
                                                    if (!assignment.files) return [];
                                                    if (Array.isArray(assignment.files)) return assignment.files;
                                                    if (typeof assignment.files === 'string') {
                                                        try {
                                                            const parsed = JSON.parse(assignment.files);
                                                            return Array.isArray(parsed) ? parsed : [];
                                                        } catch (e) {
                                                            return [];
                                                        }
                                                    }
                                                    return [];
                                                })();
                                                const assignmentFiles = (() => {
                                                    if (!assignment.files) return [];
                                                    if (Array.isArray(assignment.files)) return assignment.files;

                                                    if (typeof assignment.files === 'string') {
                                                        try {
                                                            const parsed = JSON.parse(assignment.files);
                                                            return Array.isArray(parsed) ? parsed : [];
                                                        } catch {
                                                            return [];
                                                        }
                                                    }
                                                    return [];
                                                })();

                                                const submissionFiles = (() => {
                                                    if (!assignment.submission_files) return [];
                                                    if (Array.isArray(assignment.submission_files)) return assignment.submission_files;

                                                    if (typeof assignment.submission_files === 'string') {
                                                        try {
                                                            const parsed = JSON.parse(assignment.submission_files);
                                                            return Array.isArray(parsed) ? parsed : [];
                                                        } catch {
                                                            return [];
                                                        }
                                                    }
                                                    return [];
                                                })();

                                                return (
                                                    <div key={assignment.id} className="col-span-12 md:col-span-6 lg:col-span-4 xl:col-span-3">
                                                        <div className="border p-3 rounded-xl flex flex-col">
                                                            {/* Header with title and status */}
                                                            <div className="flex items-center justify-between gap-2 mb-2">
                                                                <label className="text-lg font-semibold text-black mb-0 truncate">
                                                                    {assignment.title}
                                                                </label>
                                                                <div className="flex items-center justify-end gap-2">
                                                                    <span className={`text-xs px-2 py-1 rounded-full text-white ${
                                                                        assignment.status === 'assigned' ? 'bg-primary' :
                                                                        assignment.status === 'submitted' ? 'bg-warning' :
                                                                        assignment.status === 'verified' ? 'bg-success' :
                                                                        assignment.status === 'rejected' ? 'bg-danger' : 'bg-primary'
                                                                    }`}>
                                                                        {statusText}
                                                                    </span>
                                                                    <button
                                                                        onClick={() => {
                                                                            setEditAssignment(assignment);
                                                                            setEditOpen(true);
                                                                        }}
                                                                        className="text-gray-500 hover:text-primary transition-colors"
                                                                    >
                                                                        <IconPencil className="text-gray-900 w-5 h-5" />
                                                                    </button>
                                                                </div>
                                                            </div>

                                                            {/* Type badge */}
                                                            <label className="text-black text-xs bg-pink-50 px-2 py-1 text-pink-500 w-fit rounded mb-3">
                                                                {assignment.created_at ? formatDate(assignment.created_at) : 'No date'}
                                                            </label>

                                                            {/* Assignment details */}
                                                            <div className="grid grid-cols-12 mt-1 gap-3">
                                                                <div className="col-span-12">
                                                                    <div className="flex flex-col items-start">
                                                                       <div className="flex gap-2 items-center">
                                                                            <IconBox className="text-gray-900 w-5 h-5" />

                                                                            <div className="relative group max-w-[180px]">
                                                                                <label className="text-black text-sm mb-0 truncate block">
                                                                                    {assignment.description || 'No description'}
                                                                                </label>

                                                                                {/* Tooltip */}
                                                                                <div className="absolute left-0 top-full mt-1 z-50 hidden group-hover:block bg-black text-white text-xs rounded px-2 py-1 w-max max-w-[250px] whitespace-normal shadow-lg">
                                                                                    {assignment.description || 'No description'}
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                                <div className="col-span-6">
                                                                    <div className="flex flex-col items-start">
                                                                        <div className="flex gap-2 items-center">
                                                                            <IconUser className="w-5 h-5 text-gray-900" />
                                                                            <label className="text-black text-sm truncate">
                                                                                {assignment.staff_name || 'Staff'}
                                                                            </label>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                                <div className="col-span-6">
                                                                    <div className="flex flex-col items-end">
                                                                        <div className="flex gap-2 items-center">
                                                                            <IconCalendar className="w-5 h-5 text-gray-900" />
                                                                            <label className="text-black text-sm">
                                                                                {assignment.submitted_at ? formatDate(assignment.submitted_at) : 'No date'}
                                                                            </label>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            <hr className="my-3" />

                                                            {/* Assignment Files (Given by staff) */}
                                                            <div className="mb-2">
                                                                <label className="text-xs font-semibold text-gray-600 mb-1 block">
                                                                    Assignment Files
                                                                </label>

                                                                <div className="flex gap-2 overflow-x-auto">
                                                                    {assignmentFiles.length > 0 ? (
                                                                        assignmentFiles.map((file: any, fileIdx: number) => (
                                                                            <div
                                                                                key={fileIdx}
                                                                                className="border p-2 rounded relative cursor-pointer group w-[44px] h-[44px] flex items-center justify-center flex-shrink-0"
                                                                                onClick={() => handleDownload(file.path, file.name)}
                                                                            >
                                                                                <IconMenuDocumentation className="w-[25px] h-[25px] text-gray-500" />
                                                                                <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition rounded">
                                                                                    <IconDownload className="w-[20px] h-[20px] text-white" />
                                                                                </div>
                                                                            </div>
                                                                        ))
                                                                    ) : (
                                                                        <span className="text-xs text-gray-400">No assignment files</span>
                                                                    )}
                                                                </div>
                                                            </div>

                                                            {/* Submission Files (Student uploaded) */}
                                                            <div>
                                                                <label className="text-xs font-semibold text-gray-600 mb-1 block">
                                                                    Submitted Files
                                                                </label>

                                                                <div className="flex gap-2 overflow-x-auto">
                                                                    {submissionFiles.length > 0 ? (
                                                                        submissionFiles.map((file: any, fileIdx: number) => (
                                                                            <div
                                                                                key={fileIdx}
                                                                                className="border p-2 rounded relative cursor-pointer group w-[44px] h-[44px] flex items-center justify-center flex-shrink-0"
                                                                                onClick={() => handleDownload(file.path, file.name)}
                                                                            >
                                                                                <IconMenuDocumentation className="w-[25px] h-[25px] text-blue-500" />
                                                                                <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition rounded">
                                                                                    <IconDownload className="w-[20px] h-[20px] text-white" />
                                                                                </div>
                                                                            </div>
                                                                        ))
                                                                    ) : (
                                                                        <span className="text-xs text-gray-400">No submitted files</span>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                    {activeTab === "Timeline" && timelineTabContent}
                </div>

            </div>

            <AssignTask
                open={openAssignModal}
                onClose={() => {
                    setOpenAssignModal(false);
                    setSelectedCommentId(null);
                }}
                onSave={(data) => {
                    handleTaskCreated(data);
                }}
                // Pass student context if needed
                studentContext={{
                    studentId: student.id,
                    commentId: selectedCommentId,
                    commentText: comments.find(c => c.id === selectedCommentId)?.comment || ''
                }}
            />

            <AssignMaterial
                open={open}
                onClose={() => setOpen(false)}
                onSave={handleSave}
                studentId={student.id}
            />
            <CollectFee
                open={openFeeModal}
                onClose={() => setOpenFeeModal(false)}
                onSave={(studData) => {
                    console.log(studData);
                    fetchStudentData();
                }}
                studentId={selectedStudent?.id}
                studentName={selectedStudent?.name}
            />
              <AddAssignment open={openAssignment} onClose={() => setOpenAssignment(false)}
             onSave={handleAssignmentSave}/>
             <EditAssignment
                open={editOpen}
                onClose={() => {
                    setEditOpen(false);
                    setEditAssignment(null);
                }}
                onSave={(data) => handleEditAssignment(editAssignment?.id, data)}
                editData={editAssignment}
            />
        </>
    );
};

export default StudentView;
