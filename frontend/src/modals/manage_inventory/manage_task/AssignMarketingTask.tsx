import { useFormik } from "formik";
import * as Yup from "yup";
import { useState, useEffect, useRef, DragEvent } from "react";
import Modal from "../../../components/Modals";
import Select from "../../../components/Select";
import Datepicker from "../../../components/Datepicker";
import Timepicker from "../../../components/Timepicker";
import api from '../../../api/axios';
import { toast } from 'react-toastify';
import IconPlus from "../../../components/Icon/IconPlus";
import IconTrash2 from "../../../components/Icon/IconTrash2";
import IconChevronDown from "../../../components/Icon/IconChevronDown";
import IconChevronRight from "../../../components/Icon/IconChevronRight";

interface Props {
    open: boolean;
    onClose: () => void;
    onSave: (data: any) => void;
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

interface TaskItem {
    id: string;
    task_name: string;
    priority: string;
    due_date: string;
    due_time: string;
    is_recurring: boolean;
    recurring_type: string;
    isOpen?: boolean;
}

// Define the task field types for validation
type TaskFieldKeys = 'task_name' | 'priority' | 'due_date' | 'due_time' | 'is_recurring' | 'recurring_type';

// Type for form errors
interface FormErrors {
    tasks?: {
        [key: number]: {
            [K in TaskFieldKeys]?: string;
        };
    };
    event_name?: string;
    department_id?: string;
    assigned_staff_id?: string;
    notes?: string;
}

// Type for form touched
interface FormTouched {
    tasks?: {
        [key: number]: {
            [K in TaskFieldKeys]?: boolean;
        };
    };
    event_name?: boolean;
    department_id?: boolean;
    assigned_staff_id?: boolean;
    notes?: boolean;
}

const AssignMarketingTask = ({ open, onClose, onSave }: Props) => {
    const [departments, setDepartments] = useState<Department[]>([]);
    const [filteredStaff, setFilteredStaff] = useState<StaffMember[]>([]);
    const [loading, setLoading] = useState(false);
    const [expandedTask, setExpandedTask] = useState<string | null>(null);
    const [uploadProgress, setUploadProgress] = useState(0);

    // File upload states for each task
    const [taskFiles, setTaskFiles] = useState<{ [key: string]: File[] }>({});
    const [isDragOver, setIsDragOver] = useState<{ [key: string]: boolean }>({});
    const fileInputRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});

    // Marketing Department ID (hardcoded as per requirement)
    const MARKETING_DEPARTMENT_ID = "2";

    // Recurring options
    const recurringOptions = [
        { value: "daily", label: "Daily" },
        { value: "weekly", label: "Weekly" },
        { value: "monthly", label: "Monthly" },
    ];

    // Priority options
    const priorityOptions = [
        { value: "low", label: "Low" },
        { value: "medium", label: "Medium" },
        { value: "high", label: "High" },
    ];

    // Generate unique ID for tasks
    const generateTaskId = () => {
        return `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    };

    // Initial task template
    const getInitialTask = (): TaskItem => ({
        id: generateTaskId(),
        task_name: "",
        priority: "medium",
        due_date: "",
        due_time: "",
        is_recurring: false,
        recurring_type: "",
        isOpen: true,
    });

    // Validation Schema
    const validationSchema = Yup.object({
        event_name: Yup.string().required("Event Name is required"),
        department_id: Yup.string().required("Department is required"),
        assigned_staff_id: Yup.string().required("Assigned Staff is required"),
        notes: Yup.string().nullable(),
        tasks: Yup.array().of(
            Yup.object({
                task_name: Yup.string().required("Task Name is required"),
                priority: Yup.string().required("Priority is required"),
                due_date: Yup.string().when('is_recurring', {
                    is: false,
                    then: (schema) => schema.required("Due Date is required"),
                    otherwise: (schema) => schema.nullable()
                }),
                due_time: Yup.string().nullable(),
                is_recurring: Yup.boolean(),
                recurring_type: Yup.string().when('is_recurring', {
                    is: true,
                    then: (schema) => schema.required("Recurring type is required"),
                    otherwise: (schema) => schema.nullable()
                }),
            })
        ).min(1, "At least one task is required")
    });

    // Formik
    const formik = useFormik({
        initialValues: {
            event_name: "",
            department_id: MARKETING_DEPARTMENT_ID,
            assigned_staff_id: "",
            notes: "",
            tasks: [getInitialTask()]
        },
        validationSchema,
        onSubmit: async (values) => {
            setLoading(true);
            setUploadProgress(0);

            try {
                // Prepare data for API with files
                const taskData = values.tasks.map((task, index) => {
                    const formData = new FormData();

                    // Add task data
                    formData.append(`tasks[${index}][event_name]`, values.event_name);
                    formData.append(`tasks[${index}][department_id]`, values.department_id);
                    formData.append(`tasks[${index}][assigned_staff_id]`, values.assigned_staff_id);
                    formData.append(`tasks[${index}][notes]`, values.notes || '');
                    formData.append(`tasks[${index}][task_name]`, task.task_name);
                    formData.append(`tasks[${index}][priority]`, task.priority);
                    formData.append(`tasks[${index}][due_date]`, task.due_date);
                    formData.append(`tasks[${index}][due_time]`, task.due_time || '');
                    formData.append(`tasks[${index}][is_recurring]`, task.is_recurring ? '1' : '0');
                    formData.append(`tasks[${index}][recurring_type]`, task.recurring_type || '');

                    // Add files for this task
                    const files = taskFiles[task.id] || [];
                    files.forEach((file, fileIndex) => {
                        formData.append(`tasks[${index}][documents][${fileIndex}]`, file);
                    });

                    return formData;
                });

                // Send each task individually with its files
                const results = [];
                for (let i = 0; i < taskData.length; i++) {
                    const response = await api.post('/tasks/create-bulk', taskData[i], {
                        headers: {
                            'Content-Type': 'multipart/form-data',
                        },
                        onUploadProgress: (progressEvent) => {
                            if (progressEvent.total) {
                                const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                                setUploadProgress(progress);
                            }
                        }
                    });
                    results.push(response.data);
                }

                const successCount = results.filter(r => r.status === 201).length;
                const failedCount = results.length - successCount;

                if (failedCount > 0) {
                    toast.warning(`${successCount} tasks created, ${failedCount} failed`);
                } else {
                    toast.success(`${successCount} tasks created successfully`);
                }

                onSave(results);
                onClose();
                formik.resetForm();
                formik.setFieldValue("department_id", MARKETING_DEPARTMENT_ID);
                formik.setFieldValue("tasks", [getInitialTask()]);
                setTaskFiles({});
                setUploadProgress(0);

            } catch (error: any) {
                console.error('Error creating tasks:', error);
                toast.error(error.response?.data?.message || 'Failed to create tasks');
            } finally {
                setLoading(false);
            }
        },
    });

    // Fetch departments
    useEffect(() => {
        if (open) {
            fetchDepartments();
        }
    }, [open]);

    const fetchDepartments = async () => {
        try {
            const response = await api.get('/tasks/departments-with-staff');
            if (response.data.status === 200) {
                setDepartments(response.data.data);

                const marketingDept = response.data.data.find((d: Department) => d.id.toString() === MARKETING_DEPARTMENT_ID);
                if (marketingDept) {
                    setFilteredStaff(marketingDept.staff || []);
                    formik.setFieldValue("department_id", MARKETING_DEPARTMENT_ID);

                    if (marketingDept.staff && marketingDept.staff.length > 0) {
                        formik.setFieldValue("assigned_staff_id", marketingDept.staff[0].id.toString());
                    }
                }
            }
        } catch (error) {
            console.error('Error fetching departments:', error);
            toast.error('Failed to load departments');
        }
    };

    // Validate files function
    const validateFiles = (files: File[]): File[] => {
        const validFiles: File[] = [];
        const maxSize = 10 * 1024 * 1024; // 10MB
        const allowedTypes = ['pdf', 'doc', 'docx', 'xlsx', 'xls', 'jpg', 'jpeg', 'png', 'gif', 'txt', 'zip'];

        files.forEach(file => {
            const extension = file.name.split('.').pop()?.toLowerCase();

            if (file.size > maxSize) {
                toast.error(`${file.name} is too large (max 10MB)`);
                return;
            }

            if (!extension || !allowedTypes.includes(extension)) {
                toast.error(`${file.name} has unsupported file type`);
                return;
            }

            validFiles.push(file);
        });

        return validFiles;
    };

    // File handling functions for each task
    const handleFileChange = (taskId: string, e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            const files = Array.from(e.target.files);
            const validFiles = validateFiles(files);
            setTaskFiles(prev => ({
                ...prev,
                [taskId]: [...(prev[taskId] || []), ...validFiles]
            }));
            if (fileInputRefs.current[taskId]) {
                fileInputRefs.current[taskId]!.value = '';
            }
        }
    };

    const removeFile = (taskId: string, index: number) => {
        setTaskFiles(prev => ({
            ...prev,
            [taskId]: (prev[taskId] || []).filter((_, i) => i !== index)
        }));
    };

    // Drag and drop handlers for each task
    const handleDragEnter = (taskId: string, e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(prev => ({ ...prev, [taskId]: true }));
    };

    const handleDragLeave = (taskId: string, e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(prev => ({ ...prev, [taskId]: false }));
    };

    const handleDragOver = (taskId: string, e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(prev => ({ ...prev, [taskId]: true }));
    };

    const handleDrop = (taskId: string, e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(prev => ({ ...prev, [taskId]: false }));

        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            const files = Array.from(e.dataTransfer.files);
            const validFiles = validateFiles(files);
            setTaskFiles(prev => ({
                ...prev,
                [taskId]: [...(prev[taskId] || []), ...validFiles]
            }));
            e.dataTransfer.clearData();
        }
    };

    // Add new task
    const addTask = () => {
        const newTask = getInitialTask();
        const updatedTasks = formik.values.tasks.map(task => ({
            ...task,
            isOpen: false
        }));
        formik.setFieldValue("tasks", [...updatedTasks, newTask]);
        setExpandedTask(newTask.id);
    };

    // Remove task
    const removeTask = (index: number) => {
        if (formik.values.tasks.length <= 1) {
            toast.warning('Cannot remove the last task');
            return;
        }
        const taskId = formik.values.tasks[index].id;
        const updatedTasks = formik.values.tasks.filter((_, i) => i !== index);
        formik.setFieldValue("tasks", updatedTasks);

        // Clean up files for removed task
        setTaskFiles(prev => {
            const newFiles = { ...prev };
            delete newFiles[taskId];
            return newFiles;
        });

        if (expandedTask === taskId) {
            setExpandedTask(updatedTasks.length > 0 ? updatedTasks[0].id : null);
        }
    };

    // Toggle task expansion
    const toggleTask = (taskId: string) => {
        setExpandedTask(expandedTask === taskId ? null : taskId);

        const updatedTasks = formik.values.tasks.map(task => ({
            ...task,
            isOpen: task.id === taskId ? !task.isOpen : false
        }));
        formik.setFieldValue('tasks', updatedTasks);
    };

    // Handle next task
    const handleNextTask = (currentIndex: number) => {
        const nextIndex = currentIndex + 1;
        if (nextIndex < formik.values.tasks.length) {
            const nextTaskId = formik.values.tasks[nextIndex].id;
            const updatedTasks = formik.values.tasks.map((task, idx) => ({
                ...task,
                isOpen: idx === nextIndex
            }));
            formik.setFieldValue('tasks', updatedTasks);
            setExpandedTask(nextTaskId);

            setTimeout(() => {
                const element = document.getElementById(`task-${nextTaskId}`);
                if (element) {
                    element.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            }, 100);
        }
    };

    const departmentOptions = departments.map(dept => ({
        value: dept.id.toString(),
        label: dept.name
    }));

    const staffOptions = filteredStaff.map(staff => ({
        value: staff.id.toString(),
        label: staff.staff_name
    }));

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    useEffect(() => {
        if (!open) {
            formik.resetForm();
            formik.setFieldValue("department_id", MARKETING_DEPARTMENT_ID);
            formik.setFieldValue("tasks", [getInitialTask()]);
            setExpandedTask(null);
            setTaskFiles({});
            setUploadProgress(0);
        }
    }, [open]);

    // Helper to get error message safely
    const getTaskError = (index: number, field: TaskFieldKeys): string | undefined => {
        const errors = formik.errors as FormErrors;
        if (errors.tasks && errors.tasks[index]) {
            const taskErrors = errors.tasks[index];
            if (field in taskErrors) {
                return taskErrors[field];
            }
        }
        return undefined;
    };

    // Helper to check if field is touched
    const isTaskTouched = (index: number, field: TaskFieldKeys): boolean => {
        const touched = formik.touched as FormTouched;
        if (touched.tasks && touched.tasks[index]) {
            const taskTouched = touched.tasks[index];
            if (field in taskTouched) {
                return taskTouched[field] || false;
            }
        }
        return false;
    };

    // Helper to get error message for common fields
    const getErrorMessage = (error: any): string => {
        if (!error) return '';
        if (typeof error === 'string') return error;
        if (Array.isArray(error)) return error.join(', ');
        if (typeof error === 'object' && error !== null) {
            return error.message || 'Invalid input';
        }
        return 'Invalid input';
    };

    return (
        <Modal
            open={open}
            onClose={() => {
                formik.resetForm();
                formik.setFieldValue("department_id", MARKETING_DEPARTMENT_ID);
                formik.setFieldValue("tasks", [getInitialTask()]);
                setExpandedTask(null);
                setTaskFiles({});
                setUploadProgress(0);
                onClose();
            }}
            title="Bulk Task Assignment"
            maxWidth="max-w-2xl"
            footer={
                <div className="flex items-center justify-between w-full gap-3">
                    <div className="text-sm text-gray-600">
                        <span className="font-medium">{formik.values.tasks.length}</span> task{formik.values.tasks.length > 1 ? 's' : ''} ready
                    </div>
                    <div className="flex gap-2">
                        <button
                            onClick={() => {
                                formik.resetForm();
                                formik.setFieldValue("department_id", MARKETING_DEPARTMENT_ID);
                                formik.setFieldValue("tasks", [getInitialTask()]);
                                setExpandedTask(null);
                                setTaskFiles({});
                                setUploadProgress(0);
                                onClose();
                            }}
                            className="btn btn-outline-danger"
                            type="button"
                            disabled={loading}
                        >
                            Cancel
                        </button>
                        <button
                            onClick={() => formik.handleSubmit()}
                            className="btn btn-primary"
                            type="button"
                            disabled={loading}
                        >
                            {loading ? (
                                uploadProgress > 0 ? `Uploading ${uploadProgress}%` : 'Creating...'
                            ) : (
                                `Create ${formik.values.tasks.length} Task${formik.values.tasks.length > 1 ? 's' : ''}`
                            )}
                        </button>
                    </div>
                </div>
            }
        >
            <form className="grid grid-cols-12 gap-4">
                {/* Common Fields - Same for all tasks */}
                <div className="col-span-12">
                    <label className="block text-sm font-medium mb-1">
                        Event Name <span className='text-red-500'>*</span>
                    </label>
                    <input
                        name="event_name"
                        className="form-input w-full"
                        placeholder="Enter event name"
                        value={formik.values.event_name}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                    />
                    {formik.touched.event_name && formik.errors.event_name && (
                        <p className="text-red-500 text-sm mt-1">{getErrorMessage(formik.errors.event_name)}</p>
                    )}
                </div>

                <div className="col-span-6">
                    <label className="block text-sm font-medium mb-1">
                        Department <span className='text-red-500'>*</span>
                    </label>
                    <Select
                        options={departmentOptions}
                        value={departmentOptions.find(o => o.value === formik.values.department_id)}
                        isDisabled={true}
                        placeholder="Marketing Department"
                    />
                    {formik.touched.department_id && formik.errors.department_id && (
                        <p className="text-red-500 text-sm mt-1">{getErrorMessage(formik.errors.department_id)}</p>
                    )}
                </div>

                <div className="col-span-6">
                    <label className="block text-sm font-medium mb-1">
                        Assigned Staff <span className='text-red-500'>*</span>
                    </label>
                    <Select
                        options={staffOptions}
                        value={staffOptions.find(o => o.value === formik.values.assigned_staff_id)}
                        onChange={(val: any) => {
                            formik.setFieldValue("assigned_staff_id", val?.value || "");
                            setTimeout(() => {
                                formik.setFieldTouched("assigned_staff_id", true);
                                formik.validateField("assigned_staff_id");
                            }, 0);
                        }}
                        placeholder="Select staff"
                        isDisabled={!formik.values.department_id}
                    />
                    {formik.touched.assigned_staff_id && formik.errors.assigned_staff_id && (
                        <p className="text-red-500 text-sm mt-1">{getErrorMessage(formik.errors.assigned_staff_id)}</p>
                    )}
                </div>

                {/* Notes - Common */}
                <div className="col-span-12">
                    <label className="block text-sm font-medium mb-1">Notes (Optional)</label>
                    <textarea
                        name="notes"
                        rows={2}
                        className="form-textarea w-full"
                        placeholder="Enter any additional notes..."
                        value={formik.values.notes}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                    />
                </div>

                {/* Divider */}
                <div className="col-span-12">
                    <hr className="border-gray-200 my-2" />
                    <div className="flex items-center justify-between">
                        <h4 className="text-sm font-semibold text-gray-700">Task Details</h4>
                        <span className="text-xs text-gray-500">{formik.values.tasks.length} task(s)</span>
                    </div>
                </div>

                {/* Task Items - Repeatable with Accordion */}
                {formik.values.tasks.map((task, index) => (
                    <div
                        key={task.id}
                        id={`task-${task.id}`}
                        className={`col-span-12 border rounded-lg transition-all duration-200 ${
                            task.isOpen ? 'border-blue-400 shadow-md' : 'border-gray-200'
                        }`}
                    >
                        {/* Task Header - Clickable Accordion */}
                        <div
                            className="flex items-center justify-between p-3 cursor-pointer hover:bg-gray-50 rounded-t-lg"
                            onClick={() => toggleTask(task.id)}
                        >
                            <div className="flex items-center gap-3 flex-1 min-w-0">
                                <button
                                    type="button"
                                    className="text-gray-500 hover:text-gray-700"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        toggleTask(task.id);
                                    }}
                                >
                                    {task.isOpen ?
                                        <IconChevronDown className="w-5 h-5" /> :
                                        <IconChevronRight className="w-5 h-5" />
                                    }
                                </button>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-medium text-gray-700">
                                            Task #{index + 1}
                                        </span>
                                        {task.task_name && (
                                            <span className="text-sm text-gray-600 truncate">
                                                - {task.task_name}
                                            </span>
                                        )}
                                        {!task.task_name && (
                                            <span className="text-sm text-gray-400 italic">
                                                Untitled Task
                                            </span>
                                        )}
                                        {/* Show file count badge */}
                                        {(taskFiles[task.id]?.length || 0) > 0 && (
                                            <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                                                📎 {taskFiles[task.id].length}
                                            </span>
                                        )}
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className={`text-xs px-2 py-1 rounded-full ${
                                        task.priority === 'high' ? 'bg-red-100 text-red-700' :
                                        task.priority === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                                        'bg-green-100 text-green-700'
                                    }`}>
                                        {task.priority}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            removeTask(index);
                                        }}
                                        className="text-gray-400 hover:text-red-500 transition-colors p-1"
                                        disabled={formik.values.tasks.length <= 1}
                                    >
                                        <IconTrash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Task Body - Accordion Content */}
                        {task.isOpen && (
                            <div className="p-4 border-t border-gray-100 bg-gray-50 rounded-b-lg">
                                <div className="grid grid-cols-12 gap-4">
                                    {/* Task Name */}
                                    <div className="col-span-12">
                                        <label className="block text-sm font-medium mb-1">
                                            Task Name <span className='text-red-500'>*</span>
                                        </label>
                                        <input
                                            name={`tasks.${index}.task_name`}
                                            className="form-input w-full"
                                            placeholder="Enter task name"
                                            value={task.task_name}
                                            onChange={formik.handleChange}
                                            onBlur={formik.handleBlur}
                                        />
                                        {isTaskTouched(index, 'task_name') && getTaskError(index, 'task_name') && (
                                            <p className="text-red-500 text-sm mt-1">
                                                {getTaskError(index, 'task_name')}
                                            </p>
                                        )}
                                    </div>

                                    {/* Priority */}
                                    <div className="col-span-6">
                                        <label className="block text-sm font-medium mb-1">
                                            Priority <span className='text-red-500'>*</span>
                                        </label>
                                        <Select
                                            options={priorityOptions}
                                            value={priorityOptions.find(o => o.value === task.priority)}
                                            onChange={(val: any) => {
                                                formik.setFieldValue(
                                                    `tasks.${index}.priority`,
                                                    val?.value || "medium"
                                                );
                                            }}
                                        />
                                    </div>

                                    {/* Due Date */}
                                    <div className="col-span-6">
                                        <label className="block text-sm font-medium mb-1">
                                            Due Date <span className='text-red-500'>*</span>
                                        </label>
                                        <Datepicker
                                            value={
                                                task.due_date
                                                    ? new Date(task.due_date + "T00:00:00")
                                                    : undefined
                                            }
                                            onChange={(val) => {
                                                if (val instanceof Date) {
                                                    const year = val.getFullYear();
                                                    const month = String(val.getMonth() + 1).padStart(2, '0');
                                                    const day = String(val.getDate()).padStart(2, '0');
                                                    const date = `${year}-${month}-${day}`;
                                                    formik.setFieldValue(`tasks.${index}.due_date`, date);
                                                } else {
                                                    formik.setFieldValue(`tasks.${index}.due_date`, '');
                                                }
                                                formik.setFieldTouched(`tasks.${index}.due_date`, true);
                                            }}
                                            minDate={today}
                                        />
                                        {isTaskTouched(index, 'due_date') && getTaskError(index, 'due_date') && (
                                            <p className="text-red-500 text-sm mt-1">
                                                {getTaskError(index, 'due_date')}
                                            </p>
                                        )}
                                    </div>

                                    {/* Due Time */}
                                    <div className="col-span-6">
                                        <label className="block text-sm font-medium mb-1">
                                            Due Time (Optional)
                                        </label>
                                        <Timepicker
                                            value={task.due_time}
                                            onChange={(val) => {
                                                if (val) {
                                                    const hours = val.getHours().toString().padStart(2, '0');
                                                    const minutes = val.getMinutes().toString().padStart(2, '0');
                                                    const time = `${hours}:${minutes}`;
                                                    formik.setFieldValue(`tasks.${index}.due_time`, time);
                                                } else {
                                                    formik.setFieldValue(`tasks.${index}.due_time`, null);
                                                }
                                            }}
                                            placeholder="Pick time"
                                        />
                                    </div>

                                    {/* Recurring Checkbox */}
                                    <div className="col-span-12">
                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={task.is_recurring}
                                                onChange={(e) => {
                                                    const checked = e.target.checked;
                                                    formik.setFieldValue(`tasks.${index}.is_recurring`, checked);
                                                    if (!checked) {
                                                        formik.setFieldValue(`tasks.${index}.recurring_type`, "");
                                                    }
                                                }}
                                                className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                                            />
                                            <span className="text-sm font-medium">
                                                This is a recurring task
                                            </span>
                                        </label>
                                    </div>

                                    {/* Recurring fields */}
                                    {task.is_recurring && (
                                        <>
                                            <div className="col-span-6">
                                                <label className="block text-sm font-medium mb-1">
                                                    Recurring Type <span className='text-red-500'>*</span>
                                                </label>
                                                <Select
                                                    options={recurringOptions}
                                                    value={recurringOptions.find(
                                                        o => o.value === task.recurring_type
                                                    )}
                                                    onChange={(val: any) => {
                                                        formik.setFieldValue(
                                                            `tasks.${index}.recurring_type`,
                                                            val?.value || ""
                                                        );
                                                        formik.setFieldTouched(
                                                            `tasks.${index}.recurring_type`,
                                                            true
                                                        );
                                                    }}
                                                    placeholder="Select recurring type"
                                                />
                                                {isTaskTouched(index, 'recurring_type') && getTaskError(index, 'recurring_type') && (
                                                    <p className="text-red-500 text-sm mt-1">
                                                        {getTaskError(index, 'recurring_type')}
                                                    </p>
                                                )}
                                            </div>
                                            {task.recurring_type === 'weekly' && task.due_date && (
                                                <div className="col-span-12">
                                                    <p className="text-xs text-blue-600 bg-blue-50 p-2 rounded">
                                                        📅 This task will repeat weekly on the same day until {task.due_date}
                                                    </p>
                                                </div>
                                            )}
                                            {task.recurring_type === 'monthly' && task.due_date && (
                                                <div className="col-span-12">
                                                    <p className="text-xs text-blue-600 bg-blue-50 p-2 rounded">
                                                        📆 This task will repeat monthly on the same date until {task.due_date}
                                                    </p>
                                                </div>
                                            )}
                                        </>
                                    )}

                                    {/* File Upload Section for each task - Same as Task Module */}
                                    <div className="col-span-12">
                                        <label className="block text-sm font-medium mb-1">
                                            Attachments (Optional)
                                            <span className="text-xs text-gray-500 ml-2">
                                                (Max 10MB per file)
                                            </span>
                                        </label>

                                        <div
                                            className={`mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-dashed rounded-lg transition-colors cursor-pointer
                                                ${isDragOver[task.id] ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-blue-400'}
                                                ${loading ? 'opacity-50 pointer-events-none' : ''}
                                            `}
                                            onDragEnter={(e) => handleDragEnter(task.id, e)}
                                            onDragLeave={(e) => handleDragLeave(task.id, e)}
                                            onDragOver={(e) => handleDragOver(task.id, e)}
                                            onDrop={(e) => handleDrop(task.id, e)}
                                            onClick={() => fileInputRefs.current[task.id]?.click()}
                                        >
                                            <div className="space-y-1 text-center">
                                                <svg className="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48" aria-hidden="true">
                                                    <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                                </svg>
                                                <div className="flex text-sm text-gray-600 justify-center">
                                                    <span className="relative cursor-pointer bg-white rounded-md font-medium text-blue-600 hover:text-blue-500">
                                                        Upload files
                                                    </span>
                                                    <p className="pl-1">or drag and drop</p>
                                                </div>
                                                <p className="text-xs text-gray-500">
                                                    {(taskFiles[task.id]?.length || 0) > 0
                                                        ? `${taskFiles[task.id].length} file(s) selected`
                                                        : 'PDF, DOC, DOCX, XLSX, JPG, PNG, GIF, TXT, ZIP'}
                                                </p>
                                            </div>
                                            <input
                                                ref={(el) => {
                                                    if (el) {
                                                        fileInputRefs.current[task.id] = el;
                                                    } else {
                                                        delete fileInputRefs.current[task.id];
                                                    }
                                                }}
                                                type="file"
                                                className="hidden"
                                                multiple
                                                onChange={(e) => handleFileChange(task.id, e)}
                                                accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.gif,.txt,.zip"
                                                disabled={loading}
                                            />
                                        </div>

                                        {/* File List */}
                                        {(taskFiles[task.id]?.length || 0) > 0 && (
                                            <div className="mt-3 space-y-2 max-h-40 overflow-y-auto">
                                                {taskFiles[task.id].map((file, fileIndex) => (
                                                    <div key={fileIndex} className="flex items-center justify-between bg-gray-50 p-2 rounded border border-gray-200">
                                                        <div className="flex items-center space-x-3 flex-1 min-w-0">
                                                            <div className="flex-shrink-0">
                                                                {file.type.startsWith('image/') ? (
                                                                    <img
                                                                        src={URL.createObjectURL(file)}
                                                                        alt={file.name}
                                                                        className="h-10 w-10 object-cover rounded"
                                                                    />
                                                                ) : (
                                                                    <div className="h-10 w-10 bg-blue-100 rounded flex items-center justify-center">
                                                                        <svg className="h-6 w-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                                        </svg>
                                                                    </div>
                                                                )}
                                                            </div>
                                                            <div className="flex-1 min-w-0">
                                                                <p className="text-sm font-medium text-gray-900 truncate">{file.name}</p>
                                                                <p className="text-xs text-gray-500">
                                                                    {(file.size / 1024).toFixed(0)} KB
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                removeFile(task.id, fileIndex);
                                                            }}
                                                            className="text-red-500 hover:text-red-700 p-1 flex-shrink-0 ml-2"
                                                            disabled={loading}
                                                        >
                                                            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                            </svg>
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    {/* Action Buttons */}
                                    <div className="col-span-12 flex justify-between items-center pt-2 border-t border-gray-200">
                                        <button
                                            type="button"
                                            onClick={() => removeTask(index)}
                                            className="text-sm text-red-500 hover:text-red-700 flex items-center gap-1"
                                            disabled={formik.values.tasks.length <= 1}
                                        >
                                            <IconTrash2 className="w-4 h-4" />
                                            Remove Task
                                        </button>
                                        {index < formik.values.tasks.length - 1 && (
                                            <button
                                                type="button"
                                                onClick={() => handleNextTask(index)}
                                                className="text-sm text-blue-500 hover:text-blue-700 flex items-center gap-1"
                                            >
                                                Next Task
                                                <IconChevronRight className="w-4 h-4" />
                                            </button>
                                        )}
                                        {index === formik.values.tasks.length - 1 && (
                                            <button
                                                type="button"
                                                onClick={addTask}
                                                className="text-sm text-green-500 hover:text-green-700 flex items-center gap-1"
                                            >
                                                <IconPlus className="w-4 h-4" />
                                                Add Another
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                ))}
            </form>
        </Modal>
    );
};

export default AssignMarketingTask;
