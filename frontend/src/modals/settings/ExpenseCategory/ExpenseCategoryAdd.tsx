import { useFormik } from "formik";
import * as Yup from "yup";
import Modal from "../../../components/Modals";

interface Props {
    open: boolean;
    onClose: () => void;
    onSave: (data: any) => Promise<boolean>; // Changed to return Promise
}

const ExpenseCategoryAdd = ({ open, onClose, onSave }: Props) => {
    const validationSchema = Yup.object({
        name: Yup.string() // Changed from title_name to name
            .required("Event type name is required")
            .min(3, "Event type name must be at least 3 characters"),
        description: Yup.string().nullable(),
    });

    const formik = useFormik({
        initialValues: {
            name: "", // Changed from title_name to name
            description: "",
        },
        validationSchema,
        onSubmit: async (values, { resetForm, setSubmitting }) => {
            const success = await onSave(values);
            if (success) {
                resetForm();
                onClose();
            }
            setSubmitting(false);
        },
    });

    return (
        <Modal
            open={open}
            onClose={onClose}
            title="Add Event Type"
            maxWidth="max-w-lg"
            footer={
                <>
                    <button
                        onClick={() => {
                            formik.resetForm();
                            onClose();
                        }}
                        className="btn btn-outline-danger"
                        type="button"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={() => formik.handleSubmit()}
                        className="btn btn-primary"
                        type="button"
                        disabled={formik.isSubmitting}
                    >
                        {formik.isSubmitting ? "Adding..." : "Add Expense Category"}
                    </button>
                </>
            }
        >
            <form className="grid grid-cols-12 gap-4">
                <div className="col-span-12">
                    <label className="block mb-2">Expense Category Name *</label>
                    <input
                        name="name" // Changed from title_name to name
                        className="form-input w-full"
                        value={formik.values.name}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        placeholder="Enter Expense Category Name"
                    />
                    {formik.touched.name && formik.errors.name && (
                        <p className="text-red-500 text-sm mt-1">{formik.errors.name}</p>
                    )}
                </div>
                <div className="col-span-12">
                    <label className="block mb-2">Description</label>
                    <textarea
                        name="description" // Changed from Description to description
                        rows={3}
                        className="form-textarea w-full"
                        value={formik.values.description}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        placeholder="Enter Expense Category description (optional)"
                    />
                </div>
            </form>
        </Modal>
    );
};

export default ExpenseCategoryAdd;
