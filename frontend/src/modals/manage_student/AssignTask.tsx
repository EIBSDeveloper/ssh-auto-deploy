import { useFormik } from "formik";
import * as Yup from "yup";
import { useState, useEffect, useRef, DragEvent } from "react";
import Modal from "../../components/Modals";
import Select from "../../components/Select";
import Datepicker from "../../components/Datepicker";
import Timepicker from "../../components/Timepicker";
import api from '../../api/axios';
import { toast } from 'react-toastify';

interface Props {
    open: boolean;
    onClose: () => void;
    onSave: (data: any) => void;
    // Add student context
    studentContext?: {
        studentId: number;
        commentId: number | null;
        commentText: string;
    };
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

const AssignTask = ({ open, onClose, onSave, studentContext  }: Props) => {
    const [departments, setDepartments] = useState<Department[]>([]);
    const [filteredStaff, setFilteredStaff] = useState<StaffMember[]>([]);
    const [loading, setLoading] = useState(false);
    const [isRecurring, setIsRecurring] = useState(false);
    // File upload states
    const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [isDragOver, setIsDragOver] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Recurring options
    const recurringOptions = [
        { value: "daily", label: "Daily" },
        { value: "weekly", label: "Weekly" },
        { value: "monthly", label: "Monthly" },
    ];
 // Pre-fill notes with comment text if available
    useEffect(() => {
        if (open && studentContext?.commentText) {
            formik.setFieldValue("notes",
                `${studentContext.commentText}`
            );
        }
    }, [open, studentContext]);
    // Fetch departments with staff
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
            }
        } catch (error) {
            console.error('Error fetching departments:', error);
            toast.error('Failed to load departments');
        }
    };

    // Validation Schema with recurring validation
    const validationSchema = Yup.object({
        task_name: Yup.string().required("Task Name is required"),
        priority: Yup.string().required("Priority is required"),
        due_date: Yup.string().when('is_recurring', {
            is: false,
            then: (schema) => schema.required("Due Date is required"),
            otherwise: (schema) => schema.nullable()
        }),
        due_time: Yup.string().nullable(),
        notes: Yup.string().nullable(),
        department_id: Yup.string().required("Department is required"),
        assigned_staff_id: Yup.string().required("Assigned Staff is required"),
        is_recurring: Yup.boolean(),
        recurring_type: Yup.string().when('is_recurring', {
            is: true,
            then: (schema) => schema.required("Recurring type is required"),
            otherwise: (schema) => schema.nullable()
        }),
    });

    // Formik
    const formik = useFormik({
        initialValues: {
            task_name: "",
            priority: "medium",
            due_date: "",
            due_time: "",
            notes: "",
            department_id: "",
            assigned_staff_id: "",
            is_recurring: false,
            recurring_type: "",
        },
        validationSchema,
        onSubmit: async (values) => {
            setLoading(true);
            setUploadProgress(0);

            try {
                const formData = new FormData();

                // Append all form values
                Object.keys(values).forEach(key => {
                    if (values[key as keyof typeof values] !== null && values[key as keyof typeof values] !== undefined) {
                        const value = values[key as keyof typeof values];
                        if (key === 'is_recurring') {
                            formData.append(key, value ? '1' : '0');
                        } else {
                            formData.append(key, String(value));
                        }
                    }
                });

                // Append student context if available
                if (studentContext) {
                    if (studentContext.studentId) {
                        formData.append('student_id', String(studentContext.studentId));
                    }
                    if (studentContext.commentId) {
                        formData.append('comment_id', String(studentContext.commentId));
                    }
                    if (studentContext.commentText) {
                        formData.append('comment_text', studentContext.commentText);
                    }
                    formData.append('source', 'comment');
                }

                // Append files
                selectedFiles.forEach((file, index) => {
                    formData.append(`documents[${index}]`, file);
                });

                const response = await api.post('/tasks/create', formData, {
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

                if (response.data.status === 201) {
                    toast.success(values.is_recurring ? 'Recurring task created successfully' : 'Task created successfully');

                    // Pass the created task data back
                    onSave(response.data.data);
                    onClose();
                    formik.resetForm();
                    setIsRecurring(false);
                    setSelectedFiles([]);
                    setUploadProgress(0);
                }
            } catch (error: any) {
                console.error('Error creating task:', error);
                toast.error(error.response?.data?.message || 'Failed to create task');
            } finally {
                setLoading(false);
            }
        },
    });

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

    // File handling functions
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            const files = Array.from(e.target.files);
            const validFiles = validateFiles(files);
            setSelectedFiles(prev => [...prev, ...validFiles]);
            // Reset input value so same file can be uploaded again
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    const removeFile = (index: number) => {
        const updatedFiles = selectedFiles.filter((_, i) => i !== index);
        setSelectedFiles(updatedFiles);
    };

    // Drag and drop handlers
    const handleDragEnter = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(true);
    };

    const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(false);
    };

    const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(true);
    };

    const handleDrop = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(false);

        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            const files = Array.from(e.dataTransfer.files);
            const validFiles = validateFiles(files);
            setSelectedFiles(prev => [...prev, ...validFiles]);
            e.dataTransfer.clearData();
        }
    };

    // Filter staff when department changes
    const handleDepartmentChange = (departmentId: string) => {
        formik.setFieldValue("department_id", departmentId);
        formik.setFieldValue("assigned_staff_id", "");

        const selectedDept = departments.find(d => d.id.toString() === departmentId);
        setFilteredStaff(selectedDept?.staff || []);
    };

    // Handle recurring checkbox change
    const handleRecurringChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const checked = e.target.checked;
        setIsRecurring(checked);
        formik.setFieldValue("is_recurring", checked);

        // Clear recurring related fields when unchecked
        if (!checked) {
            formik.setFieldValue("recurring_type", "");
        }
    };

    const priorityOptions = [
        { value: "low", label: "Low" },
        { value: "medium", label: "Medium" },
        { value: "high", label: "High" },
    ];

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
            setIsRecurring(false);
            setSelectedFiles([]);
            setUploadProgress(0);
            setIsDragOver(false);
        }
    }, [open]);

    return (
        <Modal
            open={open}
            onClose={() => {
                formik.resetForm();
                setIsRecurring(false);
                setSelectedFiles([]);
                setUploadProgress(0);
                setIsDragOver(false);
                onClose();
            }}
            title="Assign New Task"
            maxWidth="max-w-2xl"
            footer={
                <>
                    <button
                        onClick={onClose}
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
                            formik.values.is_recurring ? 'Create Recurring Task' : 'Create Task'
                        )}
                    </button>
                </>
            }
        >
            <form className="grid grid-cols-12 gap-4">
                <div className="col-span-12">
                    <label className="block text-sm font-medium mb-1">
                        Task Name <span className='text-red-500'>*</span>
                    </label>
                    <input
                        name="task_name"
                        className="form-input w-full"
                        placeholder="Enter task name"
                        value={formik.values.task_name}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                    />
                    {formik.touched.task_name && formik.errors.task_name && (
                        <p className="text-red-500 text-sm mt-1">{formik.errors.task_name}</p>
                    )}
                </div>

                <div className="col-span-6">
                    <label className="block text-sm font-medium mb-1">
                        Priority <span className='text-red-500'>*</span>
                    </label>
                    <Select
                        options={priorityOptions}
                        value={priorityOptions.find(o => o.value === formik.values.priority)}
                        onChange={(val: any) => {
                            formik.setFieldValue("priority", val?.value || "");
                            setTimeout(() => {
                                formik.setFieldTouched("priority", true);
                                formik.validateField("priority");
                            }, 0);
                        }}
                    />
                    {formik.touched.priority && formik.errors.priority && (
                        <p className="text-red-500 text-sm mt-1">{formik.errors.priority}</p>
                    )}
                </div>

                <div className="col-span-6">
                    <label className="block text-sm font-medium mb-1">
                        Department <span className='text-red-500'>*</span>
                    </label>
                    <Select
                        options={departmentOptions}
                        value={departmentOptions.find(o => o.value === formik.values.department_id)}
                        onChange={(val: any) => {
                            handleDepartmentChange(val.value);
                            formik.setFieldTouched("department_id", true);
                        }}
                        placeholder="Select department"
                    />
                    {formik.touched.department_id && formik.errors.department_id && (
                        <p className="text-red-500 text-sm mt-1">{formik.errors.department_id}</p>
                    )}
                </div>

                {/* Recurring Task Checkbox */}
                <div className="col-span-12">
                    <label className="flex items-center gap-2 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={formik.values.is_recurring}
                            onChange={handleRecurringChange}
                            className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                        />
                        <span className="text-sm font-medium">This is a recurring task</span>
                    </label>
                </div>

                {/* Recurring fields */}
                {formik.values.is_recurring && (
                    <>
                        <div className="col-span-6">
                            <label className="block text-sm font-medium mb-1">
                                Recurring Type <span className='text-red-500'>*</span>
                            </label>
                            <Select
                                options={recurringOptions}
                                value={recurringOptions.find(o => o.value === formik.values.recurring_type)}
                                onChange={(val: any) => {
                                    formik.setFieldValue("recurring_type", val?.value || "");
                                    formik.setFieldTouched("recurring_type", true);
                                }}
                                placeholder="Select recurring type"
                            />
                            {formik.touched.recurring_type && formik.errors.recurring_type && (
                                <p className="text-red-500 text-sm mt-1">{formik.errors.recurring_type}</p>
                            )}
                        </div>
                        {/* Info messages */}
                        {formik.values.recurring_type === 'daily' && formik.values.due_date && (
                            <div className="col-span-12">
                                <p className="text-xs text-blue-600 bg-blue-50 p-2 rounded">
                                    ⏰ This task will repeat daily until {formik.values.due_date}
                                </p>
                            </div>
                        )}
                        {formik.values.recurring_type === 'weekly' && formik.values.due_date && (
                            <div className="col-span-12">
                                <p className="text-xs text-blue-600 bg-blue-50 p-2 rounded">
                                    📅 This task will repeat weekly on the same day until {formik.values.due_date}
                                </p>
                            </div>
                        )}
                        {formik.values.recurring_type === 'monthly' && formik.values.due_date && (
                            <div className="col-span-12">
                                <p className="text-xs text-blue-600 bg-blue-50 p-2 rounded">
                                    📆 This task will repeat monthly on the same date until {formik.values.due_date}
                                </p>
                            </div>
                        )}
                    </>
                )}

                <div className="col-span-6">
                    <label className="block text-sm font-medium mb-1">
                        Due Date <span className='text-red-500'>*</span>
                    </label>
                    <Datepicker
                        value={
                            formik.values.due_date
                                ? new Date(formik.values.due_date + "T00:00:00")
                                : undefined
                        }
                        onChange={(val) => {
                            if (val instanceof Date) {
                                const year = val.getFullYear();
                                const month = String(val.getMonth() + 1).padStart(2, '0');
                                const day = String(val.getDate()).padStart(2, '0');
                                const date = `${year}-${month}-${day}`;
                                formik.setFieldValue("due_date", date);
                            } else {
                                formik.setFieldValue("due_date", '');
                            }
                            formik.setFieldTouched("due_date", true);
                        }}
                        minDate={today}
                    />
                    {formik.touched.due_date && formik.errors.due_date && (
                        <p className="text-red-500 text-sm mt-1">{formik.errors.due_date}</p>
                    )}
                </div>

                <div className="col-span-6">
                    <label className="block text-sm font-medium mb-1">Due Time (Optional)</label>
                    <Timepicker
                        value={formik.values.due_time}
                        onChange={(val) => {
                            if (val) {
                                const hours = val.getHours().toString().padStart(2, '0');
                                const minutes = val.getMinutes().toString().padStart(2, '0');
                                const time = `${hours}:${minutes}`;
                                formik.setFieldValue("due_time", time);
                            } else {
                                formik.setFieldValue("due_time", null);
                            }
                        }}
                        placeholder="Pick time"
                    />
                </div>

                <div className="col-span-12">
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
                        placeholder={formik.values.department_id ? "Select staff" : "Select department first"}
                        isDisabled={!formik.values.department_id}
                    />
                    {formik.touched.assigned_staff_id && formik.errors.assigned_staff_id && (
                        <p className="text-red-500 text-sm mt-1">{formik.errors.assigned_staff_id}</p>
                    )}
                </div>

                {/* File Upload Section with Drag and Drop */}
                <div className="col-span-12">
                    <label className="block text-sm font-medium mb-1">
                        Attachments (Optional)
                        <span className="text-xs text-gray-500 ml-2">
                            (Max 10MB per file)
                        </span>
                    </label>

                    <div
                        className={`mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-dashed rounded-lg transition-colors cursor-pointer
                            ${isDragOver ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-blue-400'}
                            ${loading ? 'opacity-50 pointer-events-none' : ''}
                        `}
                        onDragEnter={handleDragEnter}
                        onDragLeave={handleDragLeave}
                        onDragOver={handleDragOver}
                        onDrop={handleDrop}
                        onClick={() => fileInputRef.current?.click()}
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
                                {selectedFiles.length > 0 ? `${selectedFiles.length} file(s) selected` : 'PDF, DOC, DOCX, XLSX, JPG, PNG, GIF, TXT, ZIP'}
                            </p>
                        </div>
                        <input
                            ref={fileInputRef}
                            type="file"
                            className="hidden"
                            multiple
                            onChange={handleFileChange}
                            accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.gif,.txt,.zip"
                            disabled={loading}
                        />
                    </div>

                    {/* File List */}
                    {selectedFiles.length > 0 && (
                        <div className="mt-3 space-y-2 max-h-40 overflow-y-auto">
                            {selectedFiles.map((file, index) => (
                                <div key={index} className="flex items-center justify-between bg-gray-50 p-2 rounded border border-gray-200">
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
                                            removeFile(index);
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

                <div className="col-span-12">
                    <label className="block text-sm font-medium mb-1">Notes (Optional)</label>
                    <textarea
                        name="notes"
                        rows={3}
                        className="form-textarea w-full"
                        placeholder="Enter any additional notes..."
                        value={formik.values.notes}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                    />
                </div>
            </form>
        </Modal>
    );
};

export default AssignTask;
