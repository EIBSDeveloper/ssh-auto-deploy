import { useFormik } from "formik";
import * as Yup from "yup";
import { useState, useEffect, useRef, DragEvent } from "react";
import Modal from "../../../components/Modals";
import Select from "../../../components/Select";
import Datepicker from "../../../components/Datepicker";
import Timepicker from "../../../components/Timepicker";
import api from '../../../api/axios';
import { toast } from 'react-toastify';

interface Props {
    open: boolean;
    onClose: () => void;
    onSave: (data: any) => void;
    task: any;
}

interface Document {
    id: number;
    document_name: string;
    document_path: string;
    document_type: string;
    file_size: number;
    document_url: string;
    created_at: string;
}

const EditTask = ({ open, onClose, onSave, task }: Props) => {
    const [departments, setDepartments] = useState<any[]>([]);
    const [filteredStaff, setFilteredStaff] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    // File upload states
    const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
    const [existingDocuments, setExistingDocuments] = useState<Document[]>([]);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [isDragOver, setIsDragOver] = useState(false);
    const [deletingDocument, setDeletingDocument] = useState<number | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Helper to convert UTC date string to local date string (YYYY-MM-DD)
    const convertUTCToLocalDate = (utcDateString: string): string => {
        if (!utcDateString) return '';
        const date = new Date(utcDateString);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    // Helper to extract time from UTC date string
    const extractTimeFromUTC = (utcDateString: string): string => {
        if (!utcDateString) return '';
        const date = new Date(utcDateString);
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        return `${hours}:${minutes}`;
    };

    useEffect(() => {
        if (open) {
            fetchDepartments();
            // Load existing documents
            if (task?.id) {
                fetchTaskDocuments(task.id);
            }
        }
    }, [open]);

    const fetchDepartments = async () => {
        try {
            const response = await api.get('/tasks/departments-with-staff');
            if (response.data.status === 200) {
                setDepartments(response.data.data);
                const selectedDept = response.data.data.find((d: any) => d.id === task?.department?.id);
                if (selectedDept) {
                    setFilteredStaff(selectedDept.staff);
                }
            }
        } catch (error) {
            console.error('Error fetching departments:', error);
            toast.error('Failed to load departments');
        }
    };

    const fetchTaskDocuments = async (taskId: number) => {
        try {
            const response = await api.get(`/tasks/${taskId}/documents`);
            if (response.data.status === 200) {
                setExistingDocuments(response.data.data);
            }
        } catch (error) {
            console.error('Error fetching documents:', error);
        }
    };

    const validationSchema = Yup.object({
        task_name: Yup.string().required("Task Name is required"),
        priority: Yup.string().required("Priority is required"),
        due_date: Yup.string().required("Due Date is required"),
        due_time: Yup.string().nullable(),
        notes: Yup.string().nullable(),
        department_id: Yup.string().required("Department is required"),
        assigned_staff_id: Yup.string().required("Assigned Staff is required"),
    });

    // Initialize form with properly formatted dates
    const getInitialValues = () => {
        if (!task) {
            return {
                task_name: "",
                priority: "medium",
                due_date: "",
                due_time: "",
                notes: "",
                department_id: "",
                assigned_staff_id: "",
            };
        }

        let dueDate = task.due_date || "";
        let dueTime = task.due_time || "";

        if (dueDate && dueDate.includes('T')) {
            dueDate = convertUTCToLocalDate(dueDate);
            if (!dueTime) {
                dueTime = extractTimeFromUTC(task.due_date);
            }
        }

        return {
            task_name: task.task_name || "",
            priority: task.priority || "medium",
            due_date: dueDate,
            due_time: dueTime,
            notes: task.notes || "",
            department_id: task.department?.id?.toString() || "",
            assigned_staff_id: task.assigned_staff?.id?.toString() || "",
        };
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

    // File handling functions
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            const files = Array.from(e.target.files);
            const validFiles = validateFiles(files);
            setSelectedFiles(prev => [...prev, ...validFiles]);
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    const removeFile = (index: number) => {
        const updatedFiles = selectedFiles.filter((_, i) => i !== index);
        setSelectedFiles(updatedFiles);
    };

    const removeExistingDocument = async (documentId: number) => {
        if (!confirm('Are you sure you want to delete this document?')) return;

        setDeletingDocument(documentId);
        try {
            await api.delete(`/tasks/documents/${documentId}`);
            setExistingDocuments(prev => prev.filter(doc => doc.id !== documentId));
            toast.success('Document deleted successfully');
        } catch (error) {
            console.error('Error deleting document:', error);
            toast.error('Failed to delete document');
        } finally {
            setDeletingDocument(null);
        }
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

    const formik = useFormik({
        initialValues: getInitialValues(),
        validationSchema,
        enableReinitialize: true,
        onSubmit: async (values) => {
            setLoading(true);
            setUploadProgress(0);

            try {
                const formData = new FormData();

                // Append all form values
                Object.keys(values).forEach(key => {
                    const value = values[key as keyof typeof values];
                    if (value !== null && value !== undefined && value !== '') {
                        formData.append(key, String(value));
                    }
                });

                // Append new files
                selectedFiles.forEach((file, index) => {
                    formData.append(`documents[${index}]`, file);
                });

                // Add _method for Laravel
                formData.append('_method', 'PUT');

                const response = await api.post(`/tasks/${task.id}`, formData, {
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

                if (response.data.status === 200) {
                    toast.success('Task updated successfully');
                    onSave(response.data.data);
                    onClose();
                    setSelectedFiles([]);
                    setUploadProgress(0);
                }
            } catch (error: any) {
                console.error('Error updating task:', error);
                toast.error(error.response?.data?.message || 'Failed to update task');
            } finally {
                setLoading(false);
            }
        },
    });

    const handleDepartmentChange = (departmentId: string) => {
        formik.setFieldValue("department_id", departmentId);
        formik.setFieldValue("assigned_staff_id", "");

        const selectedDept = departments.find(d => d.id.toString() === departmentId);
        setFilteredStaff(selectedDept?.staff || []);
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

    const getDatepickerValue = () => {
        if (!formik.values.due_date) return undefined;
        const [year, month, day] = formik.values.due_date.split('-').map(Number);
        return new Date(year, month - 1, day);
    };

    const formatFileSize = (bytes: number) => {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    };

    return (
        <Modal
            open={open}
            onClose={() => {
                setSelectedFiles([]);
                setUploadProgress(0);
                setIsDragOver(false);
                onClose();
            }}
            title="Edit Task"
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
                            uploadProgress > 0 ? `Uploading ${uploadProgress}%` : 'Updating...'
                        ) : (
                            'Update Task'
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
                        value={formik.values.task_name}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                    />
                    {formik.touched.task_name && formik.errors.task_name && (
                        <p className="text-red-500 text-sm mt-1">{formik.errors.task_name as string}</p>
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
                            formik.setFieldValue("priority", val.value);
                            formik.setFieldTouched("priority", true);
                        }}
                    />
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
                    />
                </div>

                <div className="col-span-6">
                    <label className="block text-sm font-medium mb-1">
                        Due Date <span className='text-red-500'>*</span>
                    </label>
                    <Datepicker
                        value={getDatepickerValue()}
                        onChange={(val) => {
                            if (!val) return;

                            const selectedDate = Array.isArray(val) ? val[0] : val;
                            if (!selectedDate) return;

                            const year = selectedDate.getFullYear();
                            const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
                            const day = String(selectedDate.getDate()).padStart(2, '0');

                            const formatted = `${year}-${month}-${day}`;
                            formik.setFieldValue("due_date", formatted);
                        }}
                        minDate={new Date(new Date().setHours(0, 0, 0, 0))}
                    />
                    {formik.touched.due_date && formik.errors.due_date && (
                        <p className="text-red-500 text-sm mt-1">{formik.errors.due_date as string}</p>
                    )}
                </div>

                <div className="col-span-6">
                    <label className="block text-sm font-medium mb-1">Due Time (Optional)</label>
                    <Timepicker
                        value={formik.values.due_time}
                        onChange={(val: any) => {
                            let timeValue = '';

                            if (val) {
                                if (typeof val === 'string') {
                                    if (val.includes('T')) {
                                        const date = new Date(val);
                                        const hours = String(date.getHours()).padStart(2, '0');
                                        const minutes = String(date.getMinutes()).padStart(2, '0');
                                        timeValue = `${hours}:${minutes}`;
                                    } else if (val.includes(':')) {
                                        timeValue = val;
                                    }
                                } else if (val instanceof Date) {
                                    const hours = String(val.getHours()).padStart(2, '0');
                                    const minutes = String(val.getMinutes()).padStart(2, '0');
                                    timeValue = `${hours}:${minutes}`;
                                }
                            }

                            formik.setFieldValue("due_time", timeValue);
                            formik.setFieldTouched("due_time", true);
                        }}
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
                            formik.setFieldValue("assigned_staff_id", val.value);
                            formik.setFieldTouched("assigned_staff_id", true);
                        }}
                        isDisabled={!formik.values.department_id}
                    />
                    {formik.touched.assigned_staff_id && formik.errors.assigned_staff_id && (
                        <p className="text-red-500 text-sm mt-1">{formik.errors.assigned_staff_id as string}</p>
                    )}
                </div>

                {/* Existing Documents Section */}
                {existingDocuments.length > 0 && (
                    <div className="col-span-12">
                        <label className="block text-sm font-medium mb-1">
                            Current Documents
                        </label>
                        <div className="space-y-2">
                            {existingDocuments.map((doc) => (
                                <div key={doc.id} className="flex items-center justify-between bg-gray-50 p-2 rounded border border-gray-200">
                                    <div className="flex items-center space-x-3 flex-1 min-w-0">
                                        <div className="flex-shrink-0">
                                            <div className="h-10 w-10 bg-blue-100 rounded flex items-center justify-center">
                                                <svg className="h-6 w-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                </svg>
                                            </div>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-gray-900 truncate">{doc.document_name}</p>
                                            <p className="text-xs text-gray-500">
                                                {formatFileSize(doc.file_size)} • {new Date(doc.created_at).toLocaleDateString()}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center space-x-2 flex-shrink-0 ml-2">
                                        <a
                                            href={doc.document_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-blue-600 hover:text-blue-800 p-1"
                                            title="Download"
                                        >
                                            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                            </svg>
                                        </a>
                                        <button
                                            type="button"
                                            onClick={() => removeExistingDocument(doc.id)}
                                            className="text-red-500 hover:text-red-700 p-1"
                                            disabled={deletingDocument === doc.id}
                                            title="Delete"
                                        >
                                            {deletingDocument === doc.id ? (
                                                <div className="h-5 w-5 border-2 border-red-500 border-t-transparent rounded-full animate-spin"></div>
                                            ) : (
                                                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                </svg>
                                            )}
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* File Upload Section with Drag and Drop */}
                <div className="col-span-12">
                    <label className="block text-sm font-medium mb-1">
                        Add New Documents (Optional)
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
                                {selectedFiles.length > 0 ? `${selectedFiles.length} new file(s) selected` : 'PDF, DOC, DOCX, XLSX, JPG, PNG, GIF, TXT, ZIP'}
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

                    {/* New Files List */}
                    {selectedFiles.length > 0 && (
                        <div className="mt-3 space-y-2 max-h-40 overflow-y-auto">
                            {selectedFiles.map((file, index) => (
                                <div key={index} className="flex items-center justify-between bg-green-50 p-2 rounded border border-green-200">
                                    <div className="flex items-center space-x-3 flex-1 min-w-0">
                                        <div className="flex-shrink-0">
                                            {file.type.startsWith('image/') ? (
                                                <img
                                                    src={URL.createObjectURL(file)}
                                                    alt={file.name}
                                                    className="h-10 w-10 object-cover rounded"
                                                />
                                            ) : (
                                                <div className="h-10 w-10 bg-green-100 rounded flex items-center justify-center">
                                                    <svg className="h-6 w-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                                    </svg>
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-gray-900 truncate">{file.name}</p>
                                            <p className="text-xs text-gray-500">
                                                {(file.size / 1024).toFixed(0)} KB • New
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
                        value={formik.values.notes}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                    />
                </div>
            </form>
        </Modal>
    );
};

export default EditTask;
