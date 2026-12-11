import { useFormik } from "formik";
import * as Yup from "yup";
import { useState } from "react";
import Modal from "../../components/Modals";
import Datepicker from "../../components/Datepicker";
import Timepicker from "../../components/Timepicker";
import api from "../../api/axios";
import { toast } from "react-toastify";

interface Props {
    open: boolean;
    onClose: () => void;
    onSave: (data: any) => void;
}

const AddInterview = ({ open, onClose, onSave }: Props) => {
    const [loading, setLoading] = useState(false);

    const validationSchema = Yup.object({
        company_name: Yup.string().required("Company name is required"),
        job_role: Yup.string().required("Job role is required"),
        address: Yup.string().required("Address is required"),
        date: Yup.string().required("Date is required"),
        time: Yup.string().required("Time is required"),
        package: Yup.number().required("Package is required"),
    });

    const formik = useFormik({
        initialValues: {
            company_name: "",
            job_role: "",
            address: "",
            date: "",
            time: "",
            package: "",
            description: ""
        },
        validationSchema,
        onSubmit: async (values) => {
            setLoading(true);
            try {
                const response = await api.post('/placement/interview/create', values);
                if (response.data.status) {
                    toast.success('Interview scheduled successfully');
                    onSave(response.data.data);
                    onClose();
                    formik.resetForm();
                }
            } catch (error: any) {
                toast.error(error.response?.data?.message || 'Failed to schedule interview');
            } finally {
                setLoading(false);
            }
        },
    });

    return (
        <Modal
            open={open}
            onClose={onClose}
            title="Schedule Interview"
            maxWidth="max-w-2xl"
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
                        disabled={loading}
                    >
                        {loading ? 'Scheduling...' : 'Schedule Interview'}
                    </button>
                </>
            }
        >
            <form className="grid grid-cols-12 gap-4">
                <div className="col-span-6">
                    <label className="block text-sm font-medium mb-1">Company Name <span className='text-red-500'>*</span></label>
                    <input
                        name="company_name"
                        className="form-input w-full"
                        value={formik.values.company_name}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        placeholder="Enter company name"
                    />
                    {formik.touched.company_name && formik.errors.company_name && (
                        <p className="text-red-500 text-sm mt-1">{formik.errors.company_name}</p>
                    )}
                </div>
                <div className="col-span-6">
                    <label className="block text-sm font-medium mb-1">Job Role <span className='text-red-500'>*</span></label>
                    <input
                        name="job_role"
                        className="form-input w-full"
                        value={formik.values.job_role}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        placeholder="Enter job role"
                    />
                    {formik.touched.job_role && formik.errors.job_role && (
                        <p className="text-red-500 text-sm mt-1">{formik.errors.job_role}</p>
                    )}
                </div>
                <div className="col-span-6">
                    <label className="block text-sm font-medium mb-1">Date <span className='text-red-500'>*</span></label>
                    <Datepicker
                        value={formik.values.date ? new Date(formik.values.date) : undefined}
                        onChange={(val) => {
                            const date = val instanceof Date ? val.toISOString().split('T')[0] : '';
                            formik.setFieldValue("date", date);
                            formik.setFieldTouched("date", true);
                        }}
                        placeholder="Pick date"
                        minDate={new Date()}
                    />
                    {formik.touched.date && formik.errors.date && (
                        <p className="text-red-500 text-sm mt-1">{formik.errors.date}</p>
                    )}
                </div>
                <div className="col-span-6">
                    <label className="block text-sm font-medium mb-1">Time <span className='text-red-500'>*</span></label>
                    <Timepicker
                        value={formik.values.time}
                        onChange={(val) => {
                            formik.setFieldValue("time", val);
                            formik.setFieldTouched("time", true);
                        }}
                        placeholder="Pick time"
                    />
                    {formik.touched.time && formik.errors.time && (
                        <p className="text-red-500 text-sm mt-1">{formik.errors.time}</p>
                    )}
                </div>
                <div className="col-span-6">
                    <label className="block text-sm font-medium mb-1">Package (In LPA) <span className='text-red-500'>*</span></label>
                    <input
                        name="package"
                        className="form-input w-full"
                        value={formik.values.package}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        placeholder="e.g., 5"
                    />
                    {formik.touched.package && formik.errors.package && (
                        <p className="text-red-500 text-sm mt-1">{formik.errors.package}</p>
                    )}
                </div>
                <div className="col-span-12">
                    <label className="block text-sm font-medium mb-1">Address <span className='text-red-500'>*</span></label>
                    <textarea
                        name="address"
                        rows={2}
                        className="form-textarea w-full"
                        value={formik.values.address}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        placeholder="Enter complete address"
                    />
                    {formik.touched.address && formik.errors.address && (
                        <p className="text-red-500 text-sm mt-1">{formik.errors.address}</p>
                    )}
                </div>
                <div className="col-span-12">
                    <label className="block text-sm font-medium mb-1">Description (Optional)</label>
                    <textarea
                        name="description"
                        rows={3}
                        className="form-textarea w-full"
                        value={formik.values.description}
                        onChange={formik.handleChange}
                        placeholder="Additional details about the interview"
                    />
                </div>
            </form>
        </Modal>
    );
};

export default AddInterview;
