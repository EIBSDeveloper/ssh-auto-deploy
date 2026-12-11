import { useFormik } from "formik";
import * as Yup from "yup";
import Modal from "../../../components/Modals";

interface Props {
    open: boolean;
    onClose: () => void;
    onSave: (id: number, data: any) => Promise<boolean>;
    data: any;
}

const EditContactType = ({ open, onClose, onSave, data }: Props) => {
    const validationSchema = Yup.object({
        name: Yup.string() // Changed from title_name to name
            .required("Contact Type name is required")
            .min(3, "Contact Type name must be at least 3 characters"),
        description: Yup.string().nullable(),
    });

    const formik = useFormik({
        enableReinitialize: true,
        initialValues: {
            name: data?.name || "", // Changed from title_name to name
            description: data?.description || "", // Changed from desc to description
        },
        validationSchema,
        onSubmit: async (values, { setSubmitting }) => {
            const success = await onSave(data?.id, values);
            if (success) {
                onClose();
            }
            setSubmitting(false);
        },
    });

    return (
        <Modal
            open={open}
            onClose={onClose}
            title="Update Contact Type"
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
                        {formik.isSubmitting ? "Updating..." : "Update Contact Type"}
                    </button>
                </>
            }
        >
            <form className="grid grid-cols-12 gap-4">
                <div className="col-span-12">
                    <label className="block mb-2">Contact Type Name *</label>
                    <input
                        name="name" // Changed from title_name to name
                        className="form-input w-full"
                        value={formik.values.name}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        placeholder="Enter Contact Type name"
                    />
                    {formik.touched.name && formik.errors.name && (
                        <p className="text-red-500 text-sm mt-1">{formik.errors.name as string}</p>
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
                        placeholder="Enter Contact Type description (optional)"
                    />
                </div>
            </form>
        </Modal>
    );
};

export default EditContactType;
