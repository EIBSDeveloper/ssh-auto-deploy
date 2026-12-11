
import { useState } from "react";
import Modal from "../../../components/Modals";
import { toast } from 'react-toastify';
import api from '../../../api/axios';

interface Props {
    open: boolean;
    onClose: () => void;
    task: any;
    onSuccess: () => void;
}

const StopRecurring = ({ open, onClose, task, onSuccess }: Props) => {
    const [loading, setLoading] = useState(false);

    const handleStopRecurring = async () => {
        setLoading(true);
        try {
            const response = await api.post(`/tasks/${task.id}/stop-recurring`);
            if (response.data.status === 200) {
                toast.success('Recurring task stopped successfully');
                onSuccess();
                onClose();
            }
        } catch (error: any) {
            console.error('Error stopping recurring task:', error);
            toast.error(error.response?.data?.message || 'Failed to stop recurring task');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Modal
            open={open}
            onClose={onClose}
            title="Stop Recurring Task"
            maxWidth="max-w-md"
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
                        onClick={handleStopRecurring}
                        className="btn btn-danger"
                        type="button"
                        disabled={loading}
                    >
                        {loading ? 'Stopping...' : 'Yes, Stop Recurring'}
                    </button>
                </>
            }
        >
            <div className="p-4">
                <div className="flex items-center justify-center mb-4">
                    <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
                        <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                    </div>
                </div>
                <h3 className="text-lg font-semibold text-center mb-2">Stop Recurring Task?</h3>
                <p className="text-gray-600 text-center mb-4">
                    Are you sure you want to stop the recurring task "<span className="font-semibold">{task?.task_name}</span>"?
                </p>
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
                    <p className="text-sm text-yellow-800">
                        <span className="font-semibold">⚠️ Note:</span> This will:
                    </p>
                    <ul className="text-sm text-yellow-700 mt-2 list-disc list-inside">
                        <li>Stop creating new recurring instances</li>
                        <li>Keep existing task instances as they are</li>
                        <li>You can't undo this action</li>
                    </ul>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                    <p className="text-sm text-gray-600">
                        <span className="font-semibold">Recurring Type:</span> {task?.recurring_type}
                    </p>
                </div>
            </div>
        </Modal>
    );
};

export default StopRecurring;
