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

const EditPaymentMode = ({ open, onClose, onSave , data }: Props) => {
    const [profile, setProfile] = useState<string | null>(null);

    //  Validation
   const validationSchema = Yup.object({
        name: Yup.string().required("Payment Mode is required"),
    });




    const formik = useFormik({
        enableReinitialize: true,
        initialValues: {
            name: data?.name || "",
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
            title="Update Payment Mode"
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
                        Update Payment Mode
                    </button>
                </>
            }
        >
            <form className="grid grid-cols-12 gap-4">
                <div className="col-span-12">
                    <label>Payment Mode</label>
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

export default EditPaymentMode;
