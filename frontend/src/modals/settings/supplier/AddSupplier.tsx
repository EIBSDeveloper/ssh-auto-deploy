import { useFormik } from "formik";
import * as Yup from "yup";
import { useState } from "react";
import Modal from "../../../components/Modals";


interface Props {
    open: boolean;
    onClose: () => void;
    onSave: (data: any) => void;
}

const AddSupplier = ({ open, onClose, onSave }: Props) => {

    //  Validation
   const validationSchema = Yup.object({
        name: Yup.string().required("Supplier Name is required"),
        number: Yup.string()
                    .required("Mobile number is required")
                    .matches(/^[0-9]{10}$/, "Mobile number must be 10 digits"),
    });

    //  Formik
    const formik = useFormik({
        initialValues: {
            name: "",
            number:"",
            description: "",
        },
        validationSchema,
        onSubmit: (values) => {
            onSave(values);
            formik.resetForm();
            onClose();
        },
    });


    return (
        <Modal
            open={open}
            onClose={onClose}
            title="Add Supplier"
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
                    >
                        Add Supplier
                    </button>
                </>
            }
        >
            <form className="grid grid-cols-12 gap-4">
                <div className="col-span-12">
                    <label>Supplier Name <span className="text-red-500">*</span></label>
                    <input
                        name="name"
                        className="form-input w-full"
                        value={formik.values.name}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                    />
                    {formik.touched.name && formik.errors.name && (
                        <p className="text-red-500 text-sm">{formik.errors.name}</p>
                    )}
                </div>
                <div className="col-span-12">
                    <label>Number</label>
                    <input
                        name="number"
                        className="form-input w-full"
                        value={formik.values.number}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                    />
                    {formik.touched.number && formik.errors.number && (
                        <p className="text-red-500 text-sm">{formik.errors.number}</p>
                    )}
                </div>
                <div className="col-span-12">
                    <label>Description</label>
                    <textarea
                        name="description"
                        rows={1}
                        className="form-textarea w-full"
                        value={formik.values.description}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                    />
                </div>
            </form>
        </Modal>
    );
};

export default AddSupplier;
