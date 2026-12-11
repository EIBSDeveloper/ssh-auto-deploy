import { useFormik } from "formik";
import * as Yup from "yup";
import { useState } from "react";
import Modal from "../../../components/Modals";


interface Props {
    open: boolean;
    onClose: () => void;
    onSave: (id: number, data: any) => void
    data:any;
}

const EditSupplier = ({ open, onClose, onSave , data}: Props) => {

    if(!data) return null;

    //  Validation
   const validationSchema = Yup.object({
        name: Yup.string().required("Supplier is required"),
        number: Yup.string()
                            .required("Mobile number is required")
                            .matches(/^[0-9]{10}$/, "Mobile number must be 10 digits"),
    });


    const formik = useFormik({
        enableReinitialize: true,
        initialValues: {
            name: data?.name || "",
            number:data.mobile || "",
            description: data?.description  || "",
        },
        validationSchema,
        onSubmit: (values) => {
            onSave(data.id, values); // pass id
            onClose();
        }
    });


    return (
        <Modal
            open={open}
            onClose={onClose}
            title="Update Supplier"
            maxWidth="max-w-lg"
            footer={
                <>
                    <button
                        onClick={onClose}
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
                        Update Supplier
                    </button>
                </>
            }
        >
            <form className="grid grid-cols-12 gap-4">
                <div className="col-span-12">
                    <label>Supplier <span className="text-red-500">*</span></label>
                    <input
                        name="name"
                        className="form-input w-full"
                        value={formik.values.name}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                    />
                    {formik.touched.name && formik.errors.name && (
                        <p className="text-red-500 text-sm">{formik.errors.name as string}</p>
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
                        <p className="text-red-500 text-sm">{formik.errors.number as string}</p>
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

export default EditSupplier;
