import { useFormik } from "formik";
import * as Yup from "yup";
import Modal from "../../../components/Modals";
import Select from "../../../components/Select";
import { useState, useEffect } from "react";
import api from '../../../api/axios';
import { toast } from 'react-toastify';

interface Props {
    open: boolean;
    onClose: () => void;
    onSave: (data: any) => void;
}

interface Department {
    id: number;
    name: string;
}

interface TaskChecklist {
    id: number;
    name: string;
    department_id: number;
    department_name: string;
    description: string;
}

const priorityOptions = [
    { value: "High", label: "High" },
    { value: "Medium", label: "Medium" },
    { value: "Low", label: "Low" },
];

const AddOnboardTask = ({ open, onClose, onSave }: Props) => {
    const [departments, setDepartments] = useState<Department[]>([]);
    const [taskChecklists, setTaskChecklists] = useState<TaskChecklist[]>([]);
    const [loading, setLoading] = useState(false);
    const [loadingChecklists, setLoadingChecklists] = useState(false);

    // Fetch departments
    useEffect(() => {
        if (open) {
            fetchDepartments();
        }
    }, [open]);

    const fetchDepartments = async () => {
        setLoading(true);
        try {
            const response = await api.get('/departments/list');
            if (response.data.status === 200) {
                setDepartments(response.data.data);
            }
        } catch (error) {
            console.error('Error fetching departments:', error);
            toast.error('Failed to load departments');
        } finally {
            setLoading(false);
        }
    };

    const fetchTaskChecklistsByDepartment = async (departmentId: string) => {
        setLoadingChecklists(true);
        try {
            const response = await api.get(`/tasks/list-by-department/${departmentId}`);
            if (response.data.status === 200) {
                setTaskChecklists(response.data.data);
            }
        } catch (error) {
            console.error('Error fetching task checklists:', error);
            setTaskChecklists([]);
        } finally {
            setLoadingChecklists(false);
        }
    };

    const validationSchema = Yup.object({
        task_name: Yup.string()
            .required("Task Name is required")
            .min(3, "Task name must be at least 3 characters"),
        priority: Yup.string().required("Priority is required"),
        department_id: Yup.string().required("Department is required"),
        due_days: Yup.number()
            .typeError("Due Days is required")
            .positive("Must be greater than zero")
            .integer("Only numbers are allowed")
            .required("Due Days is required"),
        description: Yup.string().required("Description is required"),
    });

    // Initialize formik
    const formik = useFormik({
        initialValues: {
            task_name: "",
            priority: "",
            department_id: "",
            due_days: "",
            description: "",
        },
        validationSchema,
        onSubmit: async (values, { resetForm, setSubmitting }) => {
            try {
                // Get all checklist IDs (all are auto-selected)
                const checklistIds = taskChecklists.map(item => item.id);

                const payload = {
                    task_name: values.task_name,
                    priority: values.priority,
                    department_id: parseInt(values.department_id),
                    due_days: parseInt(values.due_days),
                    description: values.description,
                    checklist_ids: checklistIds, // Send all checklist IDs
                };

                const response = await api.post('/tasks/onboard-task/create', payload);

                if (response.data.status === 200) {
                    toast.success('Onboard task created successfully');
                    onSave(response.data.data);
                    resetForm();
                    setTaskChecklists([]);
                    onClose();
                }
            } catch (error: any) {
                const errorMsg = error.response?.data?.message || 'Failed to create onboard task';
                toast.error(errorMsg);
            } finally {
                setSubmitting(false);
            }
        },
    });

    // Fetch task checklists when department is selected
    useEffect(() => {
        if (formik.values.department_id) {
            fetchTaskChecklistsByDepartment(formik.values.department_id);
        } else {
            setTaskChecklists([]);
        }
    }, [formik.values.department_id]);

    const departmentOptions = departments.map((dept) => ({
        value: dept.id.toString(),
        label: dept.name,
    }));

    return (
        <Modal
            open={open}
            onClose={() => {
                formik.resetForm();
                setTaskChecklists([]);
                onClose();
            }}
            title="Create Onboard Task"
            maxWidth="max-w-2xl"
            footer={
                <>
                    <button
                        type="button"
                        className="btn btn-outline-danger"
                        onClick={() => {
                            formik.resetForm();
                            setTaskChecklists([]);
                            onClose();
                        }}
                        disabled={formik.isSubmitting}
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => formik.handleSubmit()}
                        disabled={formik.isSubmitting}
                    >
                        {formik.isSubmitting ? 'Creating...' : 'Create Task'}
                    </button>
                </>
            }
        >
            <form className="grid grid-cols-12 gap-3">
                {/* Task Name */}
                <div className="col-span-12">
                    <label className="block mb-1 text-sm font-medium">
                        Task Name <span className="text-danger">*</span>
                    </label>
                    <input
                        type="text"
                        name="task_name"
                        className="form-input w-full"
                        placeholder="Enter task name"
                        value={formik.values.task_name}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        disabled={formik.isSubmitting}
                    />
                    {formik.touched.task_name && formik.errors.task_name && (
                        <p className="text-red-500 text-xs mt-1">
                            {formik.errors.task_name}
                        </p>
                    )}
                </div>

                {/* Priority & Department */}
                <div className="col-span-6">
                    <label className="block mb-1 text-sm font-medium">
                        Priority <span className="text-danger">*</span>
                    </label>
                    <Select
                        options={priorityOptions}
                        placeholder="Select Priority"
                        value={
                            priorityOptions.find(
                                (x) => x.value === formik.values.priority
                            ) || null
                        }
                        onChange={(option: any) => {
                            formik.setFieldValue("priority", option?.value || "");
                            formik.setFieldTouched("priority", true);
                        }}
                        isDisabled={formik.isSubmitting}
                    />
                    {formik.touched.priority && formik.errors.priority && (
                        <p className="text-red-500 text-xs mt-1">
                            {formik.errors.priority}
                        </p>
                    )}
                </div>

                <div className="col-span-6">
                    <label className="block mb-1 text-sm font-medium">
                        Department <span className="text-danger">*</span>
                    </label>
                    <Select
                        options={departmentOptions}
                        placeholder={loading ? "Loading departments..." : "Select Department"}
                        value={
                            departmentOptions.find(
                                (x) => x.value === formik.values.department_id
                            ) || null
                        }
                        onChange={(option: any) => {
                            formik.setFieldValue("department_id", option?.value || "");
                            formik.setFieldTouched("department_id", true);
                        }}
                        isDisabled={formik.isSubmitting || loading}
                    />
                    {formik.touched.department_id && formik.errors.department_id && (
                        <p className="text-red-500 text-xs mt-1">
                            {formik.errors.department_id}
                        </p>
                    )}
                </div>

                {/* Due Days */}
                <div className="col-span-12">
                    <label className="block mb-1 text-sm font-medium">
                        Due Days <span className="text-danger">*</span>
                    </label>
                    <input
                        type="number"
                        min={1}
                        name="due_days"
                        placeholder="Eg: 4"
                        className="form-input w-full"
                        value={formik.values.due_days}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        disabled={formik.isSubmitting}
                    />
                    <small className="text-gray-500">
                        Example: 4 means task should be completed within 4 days after assigned.
                    </small>
                    {formik.touched.due_days && formik.errors.due_days && (
                        <p className="text-red-500 text-xs mt-1">
                            {formik.errors.due_days}
                        </p>
                    )}
                </div>

                {/* Description */}
                <div className="col-span-12">
                    <label className="block mb-1 text-sm font-medium">
                        Description <span className="text-danger">*</span>
                    </label>
                    <textarea
                        rows={3}
                        name="description"
                        className="form-textarea w-full"
                        placeholder="Enter description"
                        value={formik.values.description}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        disabled={formik.isSubmitting}
                    />
                    {formik.touched.description && formik.errors.description && (
                        <p className="text-red-500 text-xs mt-1">
                            {formik.errors.description}
                        </p>
                    )}
                </div>

                {/* Task Checklist Section - Read Only */}
                <div className="col-span-12">
                    <div className="flex items-center justify-between mb-2">
                        <label className="font-semibold text-sm">
                            Task Checklist
                            {taskChecklists.length > 0 && (
                                <span className="text-gray-500 font-normal ml-2">
                                    ({taskChecklists.length} items)
                                </span>
                            )}
                        </label>
                        {taskChecklists.length > 0 && (
                            <span className="text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded">
                                ✓ All items will be included
                            </span>
                        )}
                    </div>

                    {loadingChecklists ? (
                        <div className="border rounded-lg p-4 text-center text-gray-500">
                            Loading checklists...
                        </div>
                    ) : formik.values.department_id && taskChecklists.length === 0 ? (
                        <div className="border rounded-lg p-4 text-center text-gray-500">
                            No task checklists found for this department.
                            <br />
                            <span className="text-xs">Please add checklists in settings first.</span>
                        </div>
                    ) : formik.values.department_id ? (
                        <div className="border rounded-lg mt-1 p-4 space-y-2 max-h-64 overflow-y-auto bg-gray-50">
                            {taskChecklists.map((item) => (
                                <div
                                    key={item.id}
                                    className="flex items-start gap-3 p-2 rounded bg-white border border-gray-100"
                                >
                                    {/* Read-only checkbox - always checked and disabled */}
                                    <input
                                        type="checkbox"
                                        className="form-checkbox mt-1 cursor-default"
                                        checked={true}
                                        disabled={true}
                                    />
                                    <div className="flex-1">
                                        <div className="font-medium text-sm text-gray-700">
                                            {item.name}
                                        </div>
                                        {item.description && (
                                            <div className="text-xs text-gray-500">
                                                {item.description}
                                            </div>
                                        )}
                                    </div>
                                    {/* Small indicator that it's auto-included */}
                                    <span className="text-xs text-green-600 self-center">
                                        ✓ Included
                                    </span>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="border rounded-lg p-4 text-center text-gray-400">
                            Please select a department to view available checklists
                        </div>
                    )}
                </div>
            </form>
        </Modal>
    );
};

export default AddOnboardTask;
