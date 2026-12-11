// EventCount.tsx
import { useFormik } from "formik";
import * as Yup from "yup";
import Modal from "../../components/Modals";
import { useState } from "react";
import api from '../../api/axios';
import { toast } from "react-toastify";

interface Event {
    id: number;
    event_name: string;
    lead_count: number;
    remaining_count: number;
    // ... other event properties
}

interface Props {
    open: boolean;
    onClose: () => void;
    onSave: (data: any) => void;
    event: Event | null; // Add this prop to receive selected event
}

const EventCount = ({ open, onClose, onSave, event }: Props) => {
    const [loading, setLoading] = useState(false);

    const validationSchema = Yup.object({
        lead_count: Yup.number()
            .required("Count is required")
            .positive("Count must be positive")
            .integer("Count must be a whole number")
            .max(10000, "Maximum 10,000 leads can be added at once")
            .min(1, "Minimum count is 1"),
    });

    const formik = useFormik({
        initialValues: {
            lead_count: "",
        },
        validationSchema,
        onSubmit: async (values) => {
            if (!event) {
                toast.error('No event selected');
                return;
            }

            setLoading(true);
            try {
                const response = await api.post('/marketing/add_count', {
                    event_id: event.id,
                    lead_count: parseInt(values.lead_count)
                });

                if (response.data.status) {
                    toast.success(`Successfully added ${values.lead_count} leads to ${event.event_name}`);
                    onSave(response.data.data);
                    onClose();
                    formik.resetForm();
                } else {
                    toast.error(response.data.message || 'Failed to update count');
                }
            } catch (error: any) {
                if (error.response?.data?.errors) {
                    Object.keys(error.response.data.errors).forEach(key => {
                        formik.setFieldError(key, error.response.data.errors[key][0]);
                    });
                }
                toast.error(error.response?.data?.message || 'Failed to update lead count');
            } finally {
                setLoading(false);
            }
        },
    });

    const showError = (field: keyof typeof formik.values) => {
        return formik.touched[field] && formik.errors[field];
    };

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={`Add Leads to Event: ${event?.event_name || 'Event'}`}
            maxWidth="max-w-md"
            footer={
                <>
                    <button
                        onClick={() => {
                            onClose();
                            formik.resetForm();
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
                        disabled={loading || formik.isSubmitting}
                    >
                        {loading ? 'Adding...' : 'Add Count'}
                    </button>
                </>
            }
        >
            <form className="space-y-4">
                {/* Display current event info */}
                {event && (
                    <div className="bg-gray-50 p-3 rounded-md mb-4">
                        <div className="text-sm text-gray-600">
                            <p><strong>Event:</strong> {event.event_name}</p>
                            <p><strong>Current Lead Count:</strong> {event.lead_count || 0}</p>
                            <p><strong>Remaining Leads:</strong> {event.remaining_count || 0}</p>
                        </div>
                    </div>
                )}

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Number of Leads to Add <span className="text-red-500">*</span>
                    </label>
                    <input
                        name="lead_count"
                        type="number"
                        className={`form-input w-full ${showError('lead_count') ? 'border-red-500' : ''}`}
                        value={formik.values.lead_count}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        placeholder="Enter count (e.g., 100)"
                        min="1"
                        max="10000"
                    />
                    {showError('lead_count') && (
                        <p className="text-red-500 text-xs mt-1">{formik.errors.lead_count}</p>
                    )}
                    <p className="text-xs text-gray-500 mt-1">
                        Maximum 10,000 leads can be added at once
                    </p>
                </div>

                <div className="bg-blue-50 p-3 rounded-md">
                    <p className="text-xs text-blue-700">
                        <strong>Note:</strong> Adding leads will increase both total count and remaining count for this event.
                        This action will be logged for audit purposes.
                    </p>
                </div>
            </form>
        </Modal>
    );
};

export default EventCount;
