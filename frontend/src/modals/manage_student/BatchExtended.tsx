// src/modals/manage_student/BatchExtended.tsx

import { Formik, FieldArray } from "formik";
import * as Yup from "yup";
import { useEffect, useState } from "react";
import Modal from "../../components/Modals";
import IconX from "../../components/Icon/IconX";
import IconPlus from "../../components/Icon/IconPlus";
import IconTrash from "../../components/Icon/IconTrash";
import Button from "../../components/Buttons";
import Avatar from "../../components/Avatar";
import user from "../../assets/images/auth/user.png";
import api from '../../api/axios';
import { toast } from 'react-toastify';
import config from '../../config';
import Datepicker from "../../components/Datepicker";
import Badge from "../../components/Badge";
import IconCalendar from "../../components/Icon/IconCalendar";
import IconClock from "../../components/Icon/IconClock";

interface ScheduleItem {
    schedule_id: number;
    batch_id: number;
    batch_name: string;
    module_name: string;
    topic_name: string;
    subtopic_name: string;
    date: string;
    start_time: string;
    end_time: string;
    staff_name: string;
    is_absent: boolean;
    is_extended: boolean;
    extended_batch_id?: number;
    extended_date?: string;
    extended_start_time?: string;
    extended_end_time?: string;
}

interface ExtendedSession {
    schedule_id: number;
    original_date: string;
    original_start_time: string;
    original_end_time: string;
    module_name: string;
    topic_name: string;
    date: string;
    reason: string;
}

interface Props {
    open: boolean;
    onClose: () => void;
    onSave: () => void;
    data?: {
        id: number;
        student_name: string;
        student_code: string;
        profile_photo?: string | null;
    };
}

const BatchExtended = ({ open, onClose, onSave, data }: Props) => {
    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(false);
    const [availableSchedules, setAvailableSchedules] = useState<ScheduleItem[]>([]);
    const [alreadyExtended, setAlreadyExtended] = useState<ScheduleItem[]>([]);
    const [studentInfo, setStudentInfo] = useState<any>(null);

    const storageBaseUrl = config.storageUrl;

    const getImageUrl = (imagePath: string | null | undefined): string => {
        if (!imagePath) return user;
        if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
            return imagePath;
        }
        return `${storageBaseUrl}/${imagePath}`;
    };

    // Fetch extended batch list
    const fetchExtendedBatchList = async () => {
        if (!data?.id) return;

        setFetching(true);
        try {
            const response = await api.get(`/student/${data.id}/extended-batches`);
            if (response.data.status === true) {
                setAvailableSchedules(response.data.data.available_schedules);
                setAlreadyExtended(response.data.data.already_extended);
                setStudentInfo(response.data.data);
            }
        } catch (error) {
            console.error('Error fetching extended batches:', error);
            toast.error('Failed to load schedules');
        } finally {
            setFetching(false);
        }
    };

    useEffect(() => {
        if (open && data?.id) {
            fetchExtendedBatchList();
        }
    }, [open, data?.id]);

    // Validation schema
    const validationSchema = Yup.object({
        extended_sessions: Yup.array().of(
            Yup.object({
                schedule_id: Yup.number().required(),
                original_date: Yup.string(),
                original_start_time: Yup.string(),
                original_end_time: Yup.string(),
                module_name: Yup.string(),
                topic_name: Yup.string(),
                date: Yup.string().required("Extended date is required"),
                reason: Yup.string().max(500, "Reason too long")
            })
        ).min(1, "At least one session must be selected")
    });

    // Get initial values
    const getInitialValues = () => {
        if (availableSchedules.length === 0) {
            return { extended_sessions: [] };
        }

        return {
            extended_sessions: availableSchedules.map(schedule => ({
                schedule_id: schedule.schedule_id,
                original_date: schedule.date,
                original_start_time: schedule.start_time,
                original_end_time: schedule.end_time,
                module_name: schedule.module_name,
                topic_name: schedule.topic_name,
                date: '',
                reason: ''
            }))
        };
    };

    // Handle form submission
    const handleSubmit = async (values: { extended_sessions: ExtendedSession[] }) => {
        // Filter only sessions with date selected
        const sessionsToCreate = values.extended_sessions.filter(
            session => session.date && session.date.trim() !== ''
        );

        if (sessionsToCreate.length === 0) {
            toast.warning("Please select extended dates for at least one session");
            return;
        }

        setLoading(true);
        try {
            const response = await api.post(`/student/${data?.id}/extended-batches`, {
                extended_sessions: sessionsToCreate
            });

            if (response.data.status === true) {
                toast.success(response.data.message);
                onSave();
                onClose();
            } else {
                toast.error(response.data.message || 'Failed to create extended batches');
            }
        } catch (error: any) {
            console.error("Error creating extended batches:", error);
            if (error.response?.data?.errors) {
                const errors = error.response.data.errors;
                Object.keys(errors).forEach(key => {
                    toast.error(errors[key][0]);
                });
            } else {
                toast.error(error.response?.data?.message || 'Failed to create extended batches');
            }
        } finally {
            setLoading(false);
        }
    };

    // Delete extended batch
    const handleDeleteExtendedBatch = async (extendedBatchId: number) => {
        if (!confirm('Are you sure you want to delete this extended batch?')) return;

        try {
            const response = await api.delete(`/extended-batch/${extendedBatchId}`);
            if (response.data.status === true) {
                toast.success('Extended batch deleted successfully');
                fetchExtendedBatchList();
            }
        } catch (error) {
            console.error('Error deleting extended batch:', error);
            toast.error('Failed to delete extended batch');
        }
    };

    if (!open) return null;
    if (!data) return null;

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={`Extended Batch - ${data.student_name}`}
            maxWidth="max-w-5xl"
            footer={
                <>
                    <button
                        onClick={onClose}
                        className="btn btn-outline-danger"
                        type="button"
                        disabled={loading}
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        form="extended-batch-form"
                        className="btn btn-primary"
                        disabled={loading}
                    >
                        {loading ? "Creating..." : "Create Extended Batches"}
                    </button>
                </>
            }
        >
            <div className="space-y-6">
                {/* Student Info */}
                <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg">
                    <Avatar src={getImageUrl(data.profile_photo)} size="lg" />
                    <div>
                        <h3 className="font-semibold text-lg">{data.student_name}</h3>
                        <p className="text-sm text-gray-500">Student ID: {data.student_code}</p>
                        {studentInfo && (
                            <p className="text-sm text-gray-500">
                                Current Batch: {studentInfo.current_batch} |
                                Absent Days: {studentInfo.total_absent_days} |
                                Extended: {studentInfo.total_extended}
                            </p>
                        )}
                    </div>
                </div>

                {/* Already Extended Sessions */}
                {alreadyExtended.length > 0 && (
                    <div>
                        <h4 className="font-semibold text-md mb-3 flex items-center gap-2">
                            <Badge color="success">Extended Sessions</Badge>
                            <span className="text-sm text-gray-500">({alreadyExtended.length})</span>
                        </h4>
                        <div className="space-y-2 max-h-60 overflow-y-auto">
                            {alreadyExtended.map((session, idx) => (
                                <div key={idx} className="bg-green-50 border border-green-200 rounded-lg p-3">
                                    <div className="flex justify-between items-start">
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2 mb-2">
                                                <Badge color="info">{session.module_name}</Badge>
                                                <Badge color="secondary" >{session.topic_name}</Badge>
                                            </div>

                                        </div>
                                        <button
                                            onClick={() => handleDeleteExtendedBatch(session.extended_batch_id!)}
                                            className="p-1 hover:bg-red-100 rounded-full transition-colors text-red-500"
                                        >
                                            <IconTrash className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Available Sessions for Extension */}
                {fetching ? (
                    <div className="text-center py-8">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                        <p className="mt-2 text-gray-500">Loading schedules...</p>
                    </div>
                ) : availableSchedules.length === 0 ? (
                    <div className="text-center py-8 bg-gray-50 rounded-lg">
                        <p className="text-gray-500">No absent sessions available for extension</p>
                        <p className="text-sm text-gray-400 mt-1">All absent sessions have been extended already</p>
                    </div>
                ) : (
                    <Formik
                        key={`extended-batch-form-${data.id}`}
                        initialValues={getInitialValues()}
                        validationSchema={validationSchema}
                        onSubmit={handleSubmit}
                        enableReinitialize={true}
                    >
                        {(formik) => (
                            <form id="extended-batch-form" onSubmit={formik.handleSubmit}>
                                <div className="space-y-3 max-h-96 overflow-y-auto">
                                    {formik.values.extended_sessions.map((session, index) => (
                                        <div key={session.schedule_id} className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                                            <div className="flex justify-between items-start mb-3">
                                                <div>
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <Badge color="danger" >Absent Session</Badge>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-sm font-medium mb-1">
                                                        Schedule <span className="text-red-500"></span>
                                                    </label>
                                                     <input
                                                        type="text"
                                                        className="form-input pl-7 bg-gray-100 cursor-not-allowed"
                                                        placeholder="Schedule Name"
                                                        value={session.module_name}
                                                        readOnly  // Make amount read-only
                                                        disabled={loading}
                                                    />

                                                </div>
                                                <div>
                                                    <label className="block text-sm font-medium mb-1">
                                                        Extended Date <span className="text-red-500">*</span>
                                                    </label>
                                                    <Datepicker
                                                        value={session.date ? new Date(session.date + 'T00:00:00') : undefined}
                                                        onChange={(val) => {
                                                            if (!val) return;
                                                            const selectedDate = Array.isArray(val) ? val[0] : val;
                                                            if (!selectedDate) return;
 
                                                            // Get local date components to avoid timezone issues
                                                            const year = selectedDate.getFullYear();
                                                            const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
                                                            const day = String(selectedDate.getDate()).padStart(2, '0');
                                                            const formattedDate = `${year}-${month}-${day}`;
 
                                                            formik.setFieldValue(`extended_sessions.${index}.date`, formattedDate);
                                                        }}
                                                        placeholder="Select extended date"
                                                        minDate={new Date()}
                                                    />
                                                    {formik.touched.extended_sessions?.[index]?.date &&
                                                        typeof formik.errors.extended_sessions?.[index] === "object" &&
                                                        formik.errors.extended_sessions?.[index]?.date && (
                                                            <p className="text-red-500 text-xs mt-1">
                                                                {formik.errors.extended_sessions[index]?.date as string}
                                                            </p>
                                                        )}
                                                </div>


                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </form>
                        )}
                    </Formik>
                )}
            </div>
        </Modal>
    );
};

export default BatchExtended;
