// modals/manage_staff/UpdateAttendance.tsx
import { useState, useEffect } from 'react';
import Modal from '../../components/Modals';
import api from '../../api/axios';
import { toast } from 'react-toastify';

// Define interfaces
interface StaffAttendance {
    id: number;
    name: string;
    avatar: string;
    role: string;
    department: string;
    class_count: number;
    todayStatus: 'Present' | 'Absent' | 'Late' | 'Half Day';
    punchIn: string | null;
    punchOut: string | null;
    attendance_id: number | null;
    has_attendance: boolean;
}

interface UpdateAttendanceModalProps {
    open: boolean;
    onClose: () => void;
    onUpdate: (data: any) => void;
    staff: StaffAttendance | null;
    selectedDate: string;
}

interface FormData {
    attendance: string;
    login_at: string;
    logout_at: string;
    notes: string;
}

const UpdateAttendanceModal = ({
    open,
    onClose,
    onUpdate,
    staff,
    selectedDate
}: UpdateAttendanceModalProps) => {
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState<FormData>({
        attendance: 'PRESENT',
        login_at: '',
        logout_at: '',
        notes: ''
    });

    useEffect(() => {
        if (open && staff) {
            // Map status to attendance value
            let attendanceValue = 'ABSENT';
            if (staff.todayStatus === 'Present') attendanceValue = 'PRESENT';
            else if (staff.todayStatus === 'Late') attendanceValue = 'LATE';
            else if (staff.todayStatus === 'Half Day') attendanceValue = 'HALF_DAY';

            setFormData({
                attendance: attendanceValue,
                login_at: staff.punchIn || '',
                logout_at: staff.punchOut || '',
                notes: ''
            });
        }
    }, [open, staff]);

    const handleSubmit = async () => {
        if (!staff) return;

        setLoading(true);
        try {
            const response = await api.post(`/staff-attendance/${staff.id}/update`, {
                date: selectedDate,
                attendance: formData.attendance,
                login_at: formData.login_at,
                logout_at: formData.logout_at,
                notes: formData.notes
            });

            if (response.data.status) {
                toast.success('Attendance updated successfully');
                onUpdate(response.data.data);
                onClose();
            }
        } catch (error: any) {
            console.error('Failed to update attendance:', error);
            toast.error(error.response?.data?.message || 'Failed to update attendance');
        } finally {
            setLoading(false);
        }
    };

    const attendanceOptions = [
        { value: 'PRESENT', label: 'Present', color: 'success' },
        { value: 'ABSENT', label: 'Absent', color: 'danger' },
    ];

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={`Update Attendance - ${staff?.name || ''}`}
            maxWidth="max-w-md"
            footer={
                <>
                    <button onClick={onClose} className="btn btn-outline-danger" type="button">
                        Cancel
                    </button>
                    <button
                        onClick={handleSubmit}
                        className="btn btn-primary"
                        type="button"
                        disabled={loading}
                    >
                        {loading ? 'Updating...' : 'Update Attendance'}
                    </button>
                </>
            }
        >
            <div className="space-y-4">
                <div className="bg-gray-50 p-3 rounded-lg">
                    <p className="text-sm text-gray-600">
                        Date: <span className="font-semibold">{selectedDate}</span>
                    </p>
                    <p className="text-sm text-gray-600 mt-1">
                        Department: <span className="font-semibold">{staff?.department || '-'}</span>
                    </p>
                </div>

                <div>
                    <label className="block text-sm font-medium mb-2">Attendance Status *</label>
                    <select
                        className="form-input w-full"
                        value={formData.attendance}
                        onChange={(e) => setFormData({ ...formData, attendance: e.target.value })}
                    >
                        {attendanceOptions.map(option => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                </div>

                {(formData.attendance === 'PRESENT' || formData.attendance === 'LATE' || formData.attendance === 'HALF_DAY') && (
                    <>
                        <div>
                            <label className="block text-sm font-medium mb-2">Punch In Time</label>
                            <input
                                type="time"
                                className="form-input w-full"
                                value={formData.login_at}
                                onChange={(e) => setFormData({ ...formData, login_at: e.target.value })}
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">Punch Out Time</label>
                            <input
                                type="time"
                                className="form-input w-full"
                                value={formData.logout_at}
                                onChange={(e) => setFormData({ ...formData, logout_at: e.target.value })}
                            />
                        </div>
                    </>
                )}

                <div>
                    <label className="block text-sm font-medium mb-2">Notes (Optional)</label>
                    <textarea
                        className="form-textarea w-full"
                        rows={3}
                        value={formData.notes}
                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                        placeholder="Add any remarks..."
                    />
                </div>
            </div>
        </Modal>
    );
};

export default UpdateAttendanceModal;
