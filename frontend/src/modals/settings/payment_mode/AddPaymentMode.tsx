import { useFormik } from "formik";
import * as Yup from "yup";
import { useState } from "react";
import Modal from "../../../components/Modals";


interface Props {
    open: boolean;
    onClose: () => void;
    onSave: (data: any) => void;
}

const AddPaymentMode = ({ open, onClose, onSave }: Props) => {

    //  Validation
   const validationSchema = Yup.object({
        name: Yup.string().required("Payment Mode is required"),
    });

    //  Formik
    const formik = useFormik({
        initialValues: {
            name: "",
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
            title="Add Payment Mode"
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
                        Add Payment Mode
                    </button>
                </>
            }
        >
            <form className="grid grid-cols-12 gap-4">
                <div className="col-span-12">
                    <label>Payment Mode <span className="text-red-500">*</span></label>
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

export default AddPaymentMode;
