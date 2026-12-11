import { useFormik } from "formik";
import * as Yup from "yup";
import { useState, useEffect, useRef, DragEvent } from "react";
import Modal from "../../components/Modals";
import Datepicker from "../../components/Datepicker";
import Select from "../../components/Select";
import { toast } from 'react-toastify';
import api from '../../api/axios';

interface Props {
    open: boolean;
    onClose: () => void;
    onSave: (data: any) => Promise<void>;
    data: any;
    id: any;
}

const EditExpense = ({ open, onClose, onSave, data, id }: Props) => {
    const [loading, setLoading] = useState(false);
    const [isDragOver, setIsDragOver] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [CategoryOption, setCategoryOption] = useState<{ value: string; label: string }[]>([]);
    // File upload states
    const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [existingDocuments, setExistingDocuments] = useState<any[]>([]);
    const [deleteDocuments, setDeleteDocuments] = useState<number[]>([]);

    const validationSchema = Yup.object({
        expense_name: Yup.string()
            .required("Expense name is required")
            .min(3, "Minimum 3 characters required"),
        category: Yup.string().required("Category is required"),
        amount: Yup.number()
            .required("Amount is required")
            .positive("Amount must be positive")
            .typeError("Amount must be a valid number"),
        start_date: Yup.string().required("Date is required"),
        description: Yup.string().nullable(),
    });

    const formik = useFormik({
        initialValues: {
            expense_name: data?.expense_name || "",
            category: data?.category ? String(data.category) : "", // Convert to string
            amount: data?.amount || "",
            start_date: data?.date || "",
            description: data?.description || "",
        },
        enableReinitialize: true,
        validationSchema,
        onSubmit: async (values) => {
            setLoading(true);
            setUploadProgress(0);

            try {
                const formData = new FormData();
                formData.append('id', id.toString());
                formData.append('expense_name', values.expense_name);
                formData.append('category', values.category);
                formData.append('amount', String(values.amount));
                formData.append('date', values.start_date);
                formData.append('description', values.description || '');

                // Add new files for upload
                selectedFiles.forEach((file, index) => {
                    formData.append(`documents[${index}]`, file);
                });

                // Add document IDs to delete
                deleteDocuments.forEach((docId, index) => {
                    formData.append(`delete_documents[${index}]`, String(docId));
                });

                // Add _method for Laravel
                formData.append('_method', 'POST');

                await onSave(formData);

                // Reset form
                setSelectedFiles([]);
                setDeleteDocuments([]);
                setUploadProgress(0);
                onClose();
            } catch (error) {
                console.error("Error updating expense:", error);
                toast.error('Failed to update expense');
            } finally {
                setLoading(false);
            }
        },
    });

    // Validate files function
    const validateFiles = (files: File[]): File[] => {
        const validFiles: File[] = [];
        const maxSize = 5 * 1024 * 1024; // 5MB
        const allowedTypes = ['pdf', 'doc', 'docx', 'xlsx', 'xls', 'ppt', 'pptx', 'jpg', 'jpeg', 'png'];

        files.forEach(file => {
            const extension = file.name.split('.').pop()?.toLowerCase();

            if (file.size > maxSize) {
                toast.error(`${file.name} is too large (max 5MB)`);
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

    const removeExistingDocument = (docId: number) => {
        if (window.confirm('Are you sure you want to delete this document?')) {
            setDeleteDocuments(prev => [...prev, docId]);
            setExistingDocuments(prev => prev.filter(doc => doc.id !== docId));
            toast.success('Document marked for deletion');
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

    // Fetch categories
    useEffect(() => {
        const fetchCategories = async () => {
            try {
                const response = await api.get('/expense_category');
                if (response.data.status === 200) {
                    const categories = response.data.data.map((category: any) => ({
                        value: String(category.id || category.value), // Ensure string
                        label: category.name || category.label || category.category_name
                    }));
                    setCategoryOption(categories);

                    // Debug: Log categories and current category value
                    console.log('Categories loaded:', categories);
                    console.log('Current category value:', formik.values.category);
                }
            } catch (error) {
                console.error('Error fetching categories:', error);
                toast.error('Failed to load categories');
            }
        };

        if (open) {
            fetchCategories();
        }
    }, [open]);

    // Load existing documents when modal opens
    useEffect(() => {
        if (open && data) {
            // Set form values with proper type conversion
            formik.setValues({
                expense_name: data.expense_name || "",
                category: data.category ? String(data.category) : "", // Convert to string
                amount: data.amount || "",
                start_date: data.date || "",
                description: data.description || "",
            });

            // Load existing documents
            const docs = [];

            // Check for documents from the new system
            if (data.documents && data.documents.length > 0) {
                docs.push(...data.documents);
            }

            // Check for legacy single document (from old system)
            if (data.document && !docs.some((d: any) => d.document_path === data.document)) {
                docs.push({
                    id: 0,
                    document_name: data.document_name || 'Document',
                    document_path: data.document,
                    document_url: data.document_url,
                    file_size: 0,
                    is_primary: true,
                    is_legacy: true,
                    document_type: data.document?.split('.').pop() || 'pdf',
                });
            }

            setExistingDocuments(docs);
            setSelectedFiles([]);
            setDeleteDocuments([]);
        }
    }, [open, data]);

    // Reset states when modal closes
    useEffect(() => {
        if (!open) {
            setSelectedFiles([]);
            setDeleteDocuments([]);
            setUploadProgress(0);
            setIsDragOver(false);
        }
    }, [open]);

    const formatFileSize = (bytes: number) => {
        if (!bytes || bytes === 0) return 'Unknown size';
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    };

    // Find the selected category object based on the category value
    const selectedCategory = CategoryOption.find(
        option => option.value === String(formik.values.category) // Ensure string comparison
    );

    // Conditional return AFTER all hooks
    if (!data) return null;

    return (
        <Modal
            open={open}
            onClose={() => {
                setSelectedFiles([]);
                setDeleteDocuments([]);
                setUploadProgress(0);
                setIsDragOver(false);
                onClose();
            }}
            title="Update Expense"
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
                            'Update Expense'
                        )}
                    </button>
                </>
            }
        >
            <form className="grid grid-cols-12 gap-4">
                <div className="col-span-6">
                    <label className="block text-sm font-medium mb-1">
                        Expense Name <span className="text-red-500">*</span>
                    </label>
                    <input
                        name="expense_name"
                        type="text"
                        className="form-input w-full"
                        value={formik.values.expense_name}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        placeholder="Enter expense name"
                    />
                    {formik.touched.expense_name && formik.errors.expense_name && (
                        <p className="text-red-500 text-xs mt-1">
                            {formik.errors.expense_name as string}
                        </p>
                    )}
                </div>

                <div className="col-span-6">
                    <label className="block text-sm font-medium mb-1">
                        Category <span className="text-red-500">*</span>
                    </label>
                    <Select
                        options={CategoryOption}
                        value={selectedCategory}
                        onChange={(val: any) => {
                            formik.setFieldValue("category", val?.value || "");
                            setTimeout(() => {
                                formik.setFieldTouched("category", true);
                                formik.validateField("category");
                            }, 0);
                        }}
                        placeholder="Select category"
                    />
                    {formik.touched.category && formik.errors.category && (
                        <p className="text-red-500 text-xs mt-1">
                            {formik.errors.category as string}
                        </p>
                    )}
                </div>

                <div className="col-span-6">
                    <label className="block text-sm font-medium mb-1">
                        Amount (₹) <span className="text-red-500">*</span>
                    </label>
                    <input
                        name="amount"
                        type="number"
                        step="0.01"
                        className="form-input w-full"
                        value={formik.values.amount}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        placeholder="Enter amount"
                    />
                    {formik.touched.amount && formik.errors.amount && (
                        <p className="text-red-500 text-xs mt-1">
                            {formik.errors.amount as string}
                        </p>
                    )}
                </div>

                <div className="col-span-6">
                    <label className="block text-sm font-medium mb-1">
                        Date <span className="text-red-500">*</span>
                    </label>
                    <Datepicker
                        value={formik.values.start_date || undefined}
                        onChange={(val) => {
                            formik.setFieldValue("start_date", val);
                            formik.setFieldTouched("start_date", true);
                        }}
                        placeholder="Select date"
                    />
                    {formik.touched.start_date && formik.errors.start_date && (
                        <p className="text-red-500 text-xs mt-1">
                            {formik.errors.start_date as string}
                        </p>
                    )}
                </div>

                <div className="col-span-12">
                    <label className="block text-sm font-medium mb-1">Description</label>
                    <textarea
                        name="description"
                        rows={3}
                        className="form-textarea w-full"
                        value={formik.values.description}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        placeholder="Enter description (optional)"
                    />
                </div>

                {/* Existing Documents Section */}
                {existingDocuments.length > 0 && (
                    <div className="col-span-12">
                        <label className="block text-sm font-medium mb-1">
                            Current Documents
                            <span className="text-xs text-gray-500 ml-2">({existingDocuments.length} files)</span>
                        </label>
                        <div className="space-y-2 max-h-48 overflow-y-auto border rounded-lg p-2">
                            {existingDocuments.map((doc, index) => (
                                <div key={doc.id || index} className="flex items-center justify-between p-2 bg-gray-50 rounded border border-gray-200 hover:bg-gray-100 transition-colors">
                                    <div className="flex items-center space-x-3 flex-1 min-w-0">
                                        <div className="flex-shrink-0">
                                            <svg className="h-6 w-6 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                            </svg>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm text-gray-900 truncate font-medium">
                                                {doc.document_name}
                                            </p>
                                            <div className="flex items-center space-x-2">
                                                <p className="text-xs text-gray-500">
                                                    {formatFileSize(doc.file_size)}
                                                </p>
                                                {doc.is_primary && (
                                                    <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                                                        Primary
                                                    </span>
                                                )}
                                                {doc.is_legacy && (
                                                    <span className="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full">
                                                        Legacy
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center space-x-2 flex-shrink-0 ml-2">
                                        {doc.document_url && (
                                            <a
                                                href={doc.document_url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                                            >
                                                Download
                                            </a>
                                        )}
                                        {!doc.is_legacy && doc.id > 0 && (
                                            <button
                                                type="button"
                                                onClick={() => removeExistingDocument(doc.id)}
                                                className="text-red-500 hover:text-red-700 text-sm font-medium"
                                                disabled={loading}
                                            >
                                                Remove
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* File Upload Section with Drag and Drop */}
                <div className="col-span-12">
                    <label className="block text-sm font-medium mb-1">
                        Add More Documents
                        <span className="text-xs text-gray-500 ml-2">
                            (Max 5MB per file)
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
                                {selectedFiles.length > 0 ? `${selectedFiles.length} file(s) selected` : 'PDF, DOC, DOCX, XLSX, JPG, PNG'}
                            </p>
                        </div>
                        <input
                            ref={fileInputRef}
                            type="file"
                            className="hidden"
                            multiple
                            onChange={handleFileChange}
                            accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png"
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
            </form>
        </Modal>
    );
};

export default EditExpense;
