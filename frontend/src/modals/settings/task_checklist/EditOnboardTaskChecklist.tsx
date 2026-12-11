import { useFormik } from "formik";
import * as Yup from "yup";
import Modal from "../../../components/Modals";
import Select from "../../../components/Select";
import { useState, useEffect } from "react";
import api from '../../../api/axios';
import { toast } from 'react-toastify';

interface TaskChecklistData {
    id: number;
    name: string;
    department_id: number;
    description: string;
    status: number;
}

interface Props {
    open: boolean;
    onClose: () => void;
    onSave: (id: number, data: any) => Promise<boolean>;
    data: TaskChecklistData | null;
}

interface Department {
    id: number;
    name: string;
}

const EditOnboardTaskChecklist = ({ open, onClose, onSave, data }: Props) => {
    const [departments, setDepartments] = useState<Department[]>([]);
    const [loading, setLoading] = useState(false);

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

    // Map departments to Select options
    const deptOptions = departments.map((dept) => ({
        value: dept.id.toString(),
        label: dept.name,
    }));

    const validationSchema = Yup.object({
        name: Yup.string()
            .required("Checklist name is required")
            .min(3, "Checklist name must be at least 3 characters")
            .max(255, "Checklist name must not exceed 255 characters"),
        department_id: Yup.string()
            .required("Department is required"),
        description: Yup.string()
            .nullable(),
    });

    const formik = useFormik({
        enableReinitialize: true,
        initialValues: {
            id: data?.id || 0,
            name: data?.name || "",
            department_id: data?.department_id?.toString() || "",
            description: data?.description || "",
        },
        validationSchema,
        onSubmit: async (values, { setSubmitting }) => {
            try {
                const success = await onSave(values.id, {
                    name: values.name,
                    department_id: parseInt(values.department_id),
                    description: values.description || "",
                });

                if (success) {
                    onClose();
                }
            } catch (error) {
                console.error('Error updating task checklist:', error);
            } finally {
                setSubmitting(false);
            }
        },
    });

    // Reset form when data changes
    useEffect(() => {
        if (data && open) {
            formik.setValues({
                id: data.id,
                name: data.name,
                department_id: data.department_id?.toString() || "",
                description: data.description || "",
            });
        }
    }, [data, open]);

    return (
        <Modal
            open={open}
            onClose={() => {
                onClose();
            }}
            title="Update Task Checklist"
            maxWidth="max-w-lg"
            footer={
                <>
                    <button
                        type="button"
                        className="btn btn-outline-danger"
                        onClick={onClose}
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
                        {formik.isSubmitting ? 'Updating...' : 'Update Task Checklist'}
                    </button>
                </>
            }
        >
            <form className="grid grid-cols-12 gap-4">
                {/* Checklist Name */}
                <div className="col-span-12">
                    <label className="block mb-1 text-sm font-medium">
                        Checklist Name <span className="text-red-500">*</span>
                    </label>

                    <input
                        type="text"
                        name="name"
                        className="form-input w-full"
                        placeholder="Enter checklist name"
                        value={formik.values.name}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        disabled={formik.isSubmitting}
                    />

                    {formik.touched.name && formik.errors.name && (
                        <p className="text-red-500 text-xs mt-1">
                            {formik.errors.name}
                        </p>
                    )}
                </div>

                {/* Department */}
                <div className="col-span-12">
                    <label className="block mb-1 text-sm font-medium">
                        Department <span className="text-red-500">*</span>
                    </label>

                    <Select
                        options={deptOptions}
                        placeholder={loading ? "Loading departments..." : "Select Department"}
                        value={
                            deptOptions.find(
                                (option) => option.value === formik.values.department_id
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

                {/* Description */}
                <div className="col-span-12">
                    <label className="block mb-1 text-sm font-medium">
                        Description
                    </label>

                    <textarea
                        name="description"
                        rows={4}
                        className="form-textarea w-full"
                        placeholder="Enter description (optional)"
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
            </form>
        </Modal>
    );
};

export default EditOnboardTaskChecklist;
