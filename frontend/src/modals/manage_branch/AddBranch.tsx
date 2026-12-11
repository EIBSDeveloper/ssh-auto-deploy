import { useFormik } from "formik";
import * as Yup from "yup";
import Modal from "../../components/Modals";
import api from "../../api/axios";
import { toast } from "react-toastify";
import { useState } from "react";
import IconInstagram from "../../components/Icon/IconInstagram";
import IconFacebook from "../../components/Icon/IconFacebook";
import IconX from "../../components/Icon/IconX";
import IconYoutube from "../../components/Icon/IconYoutube";
import IconMapPin from "../../components/Icon/IconMapPin";

interface Props {
    open: boolean;
    onClose: () => void;
    onSave: (data: any) => void;
    editData?: any;
}

const AddBranch = ({ open, onClose, onSave, editData }: Props) => {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [getLocationLoading, setGetLocationLoading] = useState(false);

    const validationSchema = Yup.object({
        branch_name: Yup.string()
            .required("Branch name is required")
            .min(3, "Minimum 3 characters"),
        mobile: Yup.string()
            .required("Contact number is required")
            .matches(/^[0-9]{10}$/, "Mobile number must be 10 digits"),
        branch_head: Yup.string()
            .required("Branch head is required"),
        gst_no: Yup.string()
            .required("GST number is required")
            .matches(
                /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/,
                "Enter a valid GST number"
            ),
        pan_no: Yup.string()
            .matches(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, "Enter a valid PAN number (e.g., ABCDE1234F)")
            .nullable(),
        email: Yup.string().email("Enter a valid email"),
        address: Yup.string().max(500, "Maximum 500 characters"),
        latitude: Yup.number()
            .min(-90, "Latitude must be between -90 and 90")
            .max(90, "Latitude must be between -90 and 90")
            .nullable(),
        longitude: Yup.number()
            .min(-180, "Longitude must be between -180 and 180")
            .max(180, "Longitude must be between -180 and 180")
            .nullable(),
        instagram_url: Yup.string().url("Enter a valid URL").nullable(),
        facebook_url: Yup.string().url("Enter a valid URL").nullable(),
        x_url: Yup.string().url("Enter a valid URL").nullable(),
        youtube_url: Yup.string().url("Enter a valid URL").nullable(),
    });

    // Get current location
    const getCurrentLocation = () => {
        if (!navigator.geolocation) {
            toast.error("Geolocation is not supported by your browser");
            return;
        }

        setGetLocationLoading(true);
        navigator.geolocation.getCurrentPosition(
            (position) => {
                formik.setFieldValue("latitude", position.coords.latitude);
                formik.setFieldValue("longitude", position.coords.longitude);
                toast.success("Location captured successfully");
                setGetLocationLoading(false);
            },
            (error) => {
                console.error("Error getting location:", error);
                toast.error("Failed to get location. Please enter manually.");
                setGetLocationLoading(false);
            }
        );
    };

    const formik = useFormik({
        initialValues: {
            branch_name: editData?.branch_name || "",
            mobile: editData?.branch_mobile || "",
            branch_head: editData?.branch_head || "",
            gst_no: editData?.gst_number || "",
            pan_no: editData?.pan_number || "",
            email: editData?.branch_email || "",
            address: editData?.address || "",
            latitude: editData?.latitude || "",
            longitude: editData?.longitude || "",
            instagram_url: editData?.instagram_url || "",
            facebook_url: editData?.facebook_url || "",
            x_url: editData?.x_url || "",
            youtube_url: editData?.youtube_url || "",
        },
        validationSchema,
        enableReinitialize: true,
        onSubmit: async (values, { resetForm }) => {
            setIsSubmitting(true);
            try {
                const url = editData ? `/branches/update/${editData.id}` : '/branches/add';
                const method = editData ? 'put' : 'post';

                const response = await api[method](url, {
                    branch_name: values.branch_name,
                    mobile: values.mobile,
                    branch_head: values.branch_head,
                    gst_no: values.gst_no,
                    pan_no: values.pan_no,
                    email: values.email,
                    address: values.address,
                    latitude: values.latitude,
                    longitude: values.longitude,
                    instagram_url: values.instagram_url,
                    facebook_url: values.facebook_url,
                    x_url: values.x_url,
                    youtube_url: values.youtube_url,
                });

                if (response.data.status) {
                    toast.success(response.data.message || `Branch ${editData ? 'updated' : 'created'} successfully`);
                    onSave(response.data.data);
                    resetForm();
                    onClose();
                }
            } catch (error: any) {
                const response = error?.response?.data;
                if (response?.errors) {
                    Object.values(response.errors).forEach((fieldErrors: any) => {
                        fieldErrors.forEach((msg: string) => toast.error(msg));
                    });
                } else {
                    toast.error(response?.message || `Failed to ${editData ? 'update' : 'create'} branch`);
                }
            } finally {
                setIsSubmitting(false);
            }
        },
    });

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={editData ? "Edit Branch" : "Create Branch"}
            maxWidth="max-w-3xl"
            footer={
                <>
                    <button
                        onClick={() => {
                            formik.resetForm();
                            onClose();
                        }}
                        className="btn btn-outline-danger"
                        type="button"
                        disabled={isSubmitting}
                    >
                        Cancel
                    </button>
                    <button
                        onClick={() => formik.handleSubmit()}
                        className="btn btn-primary"
                        type="button"
                        disabled={isSubmitting}
                    >
                        {isSubmitting ? (editData ? 'Updating...' : 'Creating...') : (editData ? 'Update Branch' : 'Create Branch')}
                    </button>
                </>
            }
        >
            <form className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Basic Information */}
                <div className="md:col-span-2">
                    <h3 className="text-md font-semibold mb-3 text-gray-700 border-b pb-2">Basic Information</h3>
                </div>

                <div>
                    <label>Branch Name <span className="text-red-500">*</span></label>
                    <input
                        name="branch_name"
                        className="form-input w-full"
                        value={formik.values.branch_name}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                    />
                    {formik.touched.branch_name && formik.errors.branch_name && (
                        <p className="text-red-500 text-sm mt-1">{formik.errors.branch_name as string}</p>
                    )}
                </div>

                <div>
                    <label>Branch Head <span className="text-red-500">*</span></label>
                    <input
                        name="branch_head"
                        className="form-input w-full"
                        value={formik.values.branch_head}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                    />
                    {formik.touched.branch_head && formik.errors.branch_head && (
                        <p className="text-red-500 text-sm mt-1">{formik.errors.branch_head as string}</p>
                    )}
                </div>

                <div>
                    <label>GST Number <span className="text-red-500">*</span></label>
                    <input
                        name="gst_no"
                        className="form-input w-full"
                        value={formik.values.gst_no}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        placeholder="22AAAAA0000A1Z"
                    />
                    {formik.touched.gst_no && formik.errors.gst_no && (
                        <p className="text-red-500 text-sm mt-1">{formik.errors.gst_no as string}</p>
                    )}
                </div>

                <div>
                    <label>PAN Number</label>
                    <input
                        name="pan_no"
                        className="form-input w-full"
                        value={formik.values.pan_no}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        placeholder="ABCDE1234F"
                    />
                    {formik.touched.pan_no && formik.errors.pan_no && (
                        <p className="text-red-500 text-sm mt-1">{formik.errors.pan_no as string}</p>
                    )}
                </div>

                <div>
                    <label>Contact Number <span className="text-red-500">*</span></label>
                    <input
                        name="mobile"
                        type="tel"
                        className="form-input w-full"
                        value={formik.values.mobile}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        placeholder="9876543210"
                    />
                    {formik.touched.mobile && formik.errors.mobile && (
                        <p className="text-red-500 text-sm mt-1">{formik.errors.mobile as string}</p>
                    )}
                </div>

                <div>
                    <label>Email</label>
                    <input
                        name="email"
                        type="email"
                        className="form-input w-full"
                        value={formik.values.email}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        placeholder="branch@company.com"
                    />
                    {formik.touched.email && formik.errors.email && (
                        <p className="text-red-500 text-sm mt-1">{formik.errors.email as string}</p>
                    )}
                </div>

                {/* Location Information */}
                <div className="md:col-span-2 mt-2">
                    <h3 className="text-md font-semibold mb-3 text-gray-700 border-b pb-2">Location Information</h3>
                </div>

                <div className="md:col-span-2">
                    <label>Address</label>
                    <textarea
                        name="address"
                        rows={2}
                        className="form-textarea w-full"
                        value={formik.values.address}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        placeholder="Full address of the branch"
                    />
                </div>

                <div>
                                    <label>Latitude</label>
                    <div className="flex gap-2">
                        <input
                            name="latitude"
                            type="number"
                            step="any"
                            className="form-input w-full"
                            value={formik.values.latitude}
                            onChange={formik.handleChange}
                            onBlur={formik.handleBlur}
                            placeholder="e.g., 22.5726"
                        />
                    </div>
                    {formik.touched.latitude && formik.errors.latitude && (
                        <p className="text-red-500 text-sm mt-1">{formik.errors.latitude as string}</p>
                    )}
                </div>

                <div>
                    <label>Longitude</label>
                    <div className="flex gap-2">
                        <input
                            name="longitude"
                            type="number"
                            step="any"
                            className="form-input w-full"
                            value={formik.values.longitude}
                            onChange={formik.handleChange}
                            onBlur={formik.handleBlur}
                            placeholder="e.g., 88.3639"
                        />
                        {/* <button
                            type="button"
                            onClick={getCurrentLocation}
                            disabled={getLocationLoading}
                            className="px-3 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors whitespace-nowrap"
                        >
                            {getLocationLoading ? 'Getting...' : 'Get Location'}
                        </button> */}
                    </div>
                    {formik.touched.longitude && formik.errors.longitude && (
                        <p className="text-red-500 text-sm mt-1">{formik.errors.longitude as string}</p>
                    )}
                </div>

                {/* Social Media Links */}
                <div className="md:col-span-2 mt-2">
                    <h3 className="text-md font-semibold mb-3 text-gray-700 border-b pb-2">Social Media Links</h3>
                </div>

                <div>
                    <label className="flex items-center gap-2">
                        <IconInstagram className="w-4 h-4 text-pink-600" />
                        Instagram
                    </label>
                    <input
                        name="instagram_url"
                        className="form-input w-full"
                        value={formik.values.instagram_url}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        placeholder="https://instagram.com/branch"
                    />
                    {formik.touched.instagram_url && formik.errors.instagram_url && (
                        <p className="text-red-500 text-sm mt-1">{formik.errors.instagram_url as string}</p>
                    )}
                </div>

                <div>
                    <label className="flex items-center gap-2">
                        <IconFacebook className="w-4 h-4 text-blue-700" />
                        Facebook
                    </label>
                    <input
                        name="facebook_url"
                        className="form-input w-full"
                        value={formik.values.facebook_url}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        placeholder="https://facebook.com/branch"
                    />
                    {formik.touched.facebook_url && formik.errors.facebook_url && (
                        <p className="text-red-500 text-sm mt-1">{formik.errors.facebook_url as string}</p>
                    )}
                </div>

                <div>
                    <label className="flex items-center gap-2">
                        <IconX className="w-4 h-4 text-black" />
                        X (Twitter)
                    </label>
                    <input
                        name="x_url"
                        className="form-input w-full"
                        value={formik.values.x_url}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        placeholder="https://x.com/branch"
                    />
                    {formik.touched.x_url && formik.errors.x_url && (
                        <p className="text-red-500 text-sm mt-1">{formik.errors.x_url as string}</p>
                    )}
                </div>

                <div>
                    <label className="flex items-center gap-2">
                        <IconYoutube className="w-4 h-4 text-red-600" />
                        YouTube
                    </label>
                    <input
                        name="youtube_url"
                        className="form-input w-full"
                        value={formik.values.youtube_url}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        placeholder="https://youtube.com/c/branch"
                    />
                    {formik.touched.youtube_url && formik.errors.youtube_url && (
                        <p className="text-red-500 text-sm mt-1">{formik.errors.youtube_url as string}</p>
                    )}
                </div>
            </form>
        </Modal>
    );
};

export default AddBranch;
