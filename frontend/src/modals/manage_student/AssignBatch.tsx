import Modal from "../../components/Modals";
import Select from "../../components/Select";
import { useEffect, useState } from "react";
import { toast } from "react-toastify";

import IconUser from "../../components/Icon/IconUser";
import IconBook from "../../components/Icon/IconBook";
import IconCalendar from "../../components/Icon/IconCalendar";
import IconHome from "../../components/Icon/IconHome";
import IconUserCheck from "../../components/Icon/IconUserCheck";
import IconCategory from "../../components/Icon/IconCategory";
import IconPlus from "../../components/Icon/IconPlus";
import IconX from "../../components/Icon/IconX";
import IconClock from "../../components/Icon/IconClock";
import IconRefresh from "../../components/Icon/IconRefresh";
import IconArchive from "../../components/Icon/IconArchive";
// import IconRotate from "../../components/Icon/IconRotate";
import IconTrashLines from "../../components/Icon/IconTrashLines";
import Button from "../../components/Buttons";
import { trainingService } from '../../services/trainingService';

interface Props {
    open: boolean;
    onClose: () => void;
    onSave: (data: any) => void;
    data: any;
}

interface BatchOption {
    id: number;
    batch_name: string;
    course_name: string;
    course_id: number;
    room_name: string;
    trainer_name: string;
    staff_id: number;
    start_date: string;
    end_date: string;
    current_students: number;
    capacity: number | string;
}

interface SelectedBatchItem {
    id: number;
    batch_name: string;
    course_name: string;
    trainer_name: string;
    room_name: string;
    start_date: string;
    end_date: string;
}

interface TrainingAssignment {
    id: number;
    student_id: number;
    batch_id: number;
    course_id: number;
    staff_id: number;
    total_fees: number;
    fees_paid: number;
    balance_amount: number;
    enrollment_date: string;
    payment_mode: number;
    status: string;
    is_active: boolean;
    created_at: string;
    deleted_at?: string | null;
    batch?: {
        id: number;
        batch_name: string;
    };
    course?: {
        id: number;
        course_name: string;
    };
    staff?: {
        id: number;
        staff_name: string;
    };
}

const AssignBatchModal = ({
    open,
    onClose,
    onSave,
    data,
}: Props) => {
    const [loading, setLoading] = useState(false);
    const [loadingBatches, setLoadingBatches] = useState(false);
    const [batchOptions, setBatchOptions] = useState<BatchOption[]>([]);
    const [studentBatches, setStudentBatches] = useState<TrainingAssignment[]>([]);
    const [archivedBatches, setArchivedBatches] = useState<TrainingAssignment[]>([]);
    const [showArchived, setShowArchived] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Multiple batch selection state
    const [selectedBatches, setSelectedBatches] = useState<SelectedBatchItem[]>([]);
    const [currentBatchId, setCurrentBatchId] = useState<number | null>(null);

    // Fetch available batches filtered by student's course category
    const fetchAvailableBatches = async () => {
        if (!data?.id) {
            toast.warning('Student ID is required');
            return;
        }

        setLoadingBatches(true);
        try {
            const response = await trainingService.getAvailableBatches(data.id);
            if (response.data.status) {
                setBatchOptions(response.data.data || []);
            }
        } catch (error: any) {
            console.error('Error fetching batches:', error);
            toast.error(error.response?.data?.message || 'Failed to fetch available batches');
        } finally {
            setLoadingBatches(false);
        }
    };

    // Fetch student's existing batches
    const fetchStudentBatches = async () => {
        if (!data?.id) return;

        setLoading(true);
        try {
            const response = await trainingService.getStudentBatches(data.id);
            if (response.data.status) {
                const allTrainings = response.data.data || [];
                const active = allTrainings.filter((t: TrainingAssignment) => t.is_active && !t.deleted_at);
                const archived = allTrainings.filter((t: TrainingAssignment) => !t.is_active || t.deleted_at);

                setStudentBatches(active);
                setArchivedBatches(archived);
            }
        } catch (error: any) {
            console.error('Error fetching student batches:', error);
            toast.error(error.response?.data?.message || 'Failed to fetch student batches');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (open && data?.id) {
            fetchAvailableBatches();
            fetchStudentBatches();
            // Reset selections when modal opens
            setSelectedBatches([]);
            setCurrentBatchId(null);
        }
    }, [open, data?.id]);

    useEffect(() => {
        if (!open) {
            setSelectedBatches([]);
            setCurrentBatchId(null);
            setStudentBatches([]);
            setArchivedBatches([]);
            setShowArchived(false);
            setIsSubmitting(false);
            setBatchOptions([]);
        }
    }, [open]);

    // Check if batch is already assigned to student
    const isBatchAssigned = (batchId: number) => {
        return studentBatches.some(t => t.batch_id === batchId && t.is_active);
    };

    // Check if batch is already in the selection list
    const isBatchSelected = (batchId: number) => {
        return selectedBatches.some(b => b.id === batchId);
    };

    // Get available batches (not assigned and not selected)
    const getAvailableBatchOptions = () => {
        return batchOptions.filter(
            batch => !isBatchAssigned(batch.id) && !isBatchSelected(batch.id)
        );
    };

    // Add batch to selection
    const handleAddBatch = () => {
        if (!currentBatchId) {
            toast.warning('Please select a batch');
            return;
        }

        // Check if already assigned
        if (isBatchAssigned(currentBatchId)) {
            toast.warning('This batch is already assigned to the student');
            return;
        }

        // Check if already in selection
        if (isBatchSelected(currentBatchId)) {
            toast.warning('This batch is already in the selection list');
            return;
        }

        const batch = batchOptions.find(b => b.id === currentBatchId);
        if (batch) {
            setSelectedBatches([...selectedBatches, {
                id: batch.id,
                batch_name: batch.batch_name,
                course_name: batch.course_name,
                trainer_name: batch.trainer_name,
                room_name: batch.room_name,
                start_date: batch.start_date,
                end_date: batch.end_date,
            }]);
            setCurrentBatchId(null);
            toast.success('Batch added to selection');
        }
    };

    // Remove batch from selection
    const handleRemoveBatch = (batchId: number) => {
        setSelectedBatches(selectedBatches.filter(b => b.id !== batchId));
    };

    // Submit all selected batches
    const handleAssignAllBatches = async () => {
        if (selectedBatches.length === 0) {
            toast.warning('Please add at least one batch to assign');
            return;
        }

        setIsSubmitting(true);
        let successCount = 0;
        let failCount = 0;

        try {
            for (const batch of selectedBatches) {
                try {
                    const response = await trainingService.assignBatch({
                        student_id: data.id,
                        batch_id: batch.id,
                        total_fees: 0,
                        payment_mode: 1,
                        enrollment_date: new Date().toISOString().split('T')[0],
                    });

                    if (response.data.status) {
                        successCount++;
                    } else {
                        failCount++;
                    }
                } catch (error) {
                    failCount++;
                    console.error(`Failed to assign batch ${batch.batch_name}:`, error);
                }
            }

            // Show summary toast
            if (successCount > 0) {
                toast.success(`${successCount} batch(es) assigned successfully!`);
                if (failCount > 0) {
                    toast.warning(`${failCount} batch(es) failed to assign`);
                }
            } else {
                toast.error('Failed to assign all batches');
            }

            // Refresh data
            await Promise.all([
                fetchStudentBatches(),
                fetchAvailableBatches()
            ]);

            setSelectedBatches([]);
            setCurrentBatchId(null);
            onSave({ success: true, assigned: successCount, failed: failCount });

        } catch (error: any) {
            console.error('Error assigning batches:', error);
            toast.error(error.response?.data?.message || 'Failed to assign batches');
        } finally {
            setIsSubmitting(false);
        }
    };

    // Handle archive (soft delete) batch
    const handleArchiveBatch = async (trainingId: number) => {
        if (!window.confirm('Are you sure you want to archive this batch assignment?')) {
            return;
        }

        try {
            const response = await trainingService.archiveBatch(trainingId, data.id);
            if (response.data.status) {
                toast.success('Batch assignment archived successfully');
                await Promise.all([
                    fetchStudentBatches(),
                    fetchAvailableBatches()
                ]);
            }
        } catch (error: any) {
            console.error('Error archiving batch:', error);
            toast.error(error.response?.data?.message || 'Failed to archive batch');
        }
    };

    // Handle restore archived batch
    const handleRestoreBatch = async (trainingId: number) => {
        try {
            const response = await trainingService.restoreBatch(trainingId);
            if (response.data.status) {
                toast.success('Batch assignment restored successfully');
                await Promise.all([
                    fetchStudentBatches(),
                    fetchAvailableBatches()
                ]);
            }
        } catch (error: any) {
            console.error('Error restoring batch:', error);
            toast.error(error.response?.data?.message || 'Failed to restore batch');
        }
    };

    // Format date
    const formatDate = (dateStr: string) => {
        if (!dateStr) return 'N/A';
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    };

    // Get status badge color
    const getStatusBadge = (status: string) => {
        switch (status?.toLowerCase()) {
            case 'active':
                return 'bg-green-100 text-green-600';
            case 'completed':
                return 'bg-blue-100 text-blue-600';
            case 'on_hold':
                return 'bg-yellow-100 text-yellow-600';
            default:
                return 'bg-gray-100 text-gray-600';
        }
    };

    const availableOptions = getAvailableBatchOptions();

    return (
        <Modal
            open={open}
            onClose={onClose}
            title="Manage Batch Assignments"
            maxWidth="max-w-4xl"
            footer={
                <div className="flex items-center justify-end w-full">
                    {/* <Button
                        variant="secondary"
                        onClick={() => setShowArchived(!showArchived)}
                        icon={showArchived ? <IconX /> : <IconArchive />}
                    >
                        {showArchived ? 'Hide Archived' : `Show Archived (${archivedBatches.length})`}
                    </Button> */}
                    <div className="flex items-center gap-3">
                        <Button  onClick={onClose}>
                            Close
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleAssignAllBatches}
                            disabled={selectedBatches.length === 0 || isSubmitting || loading}
                            icon={<IconPlus />}
                            iconPosition="left"
                        >
                            {isSubmitting ? 'Assigning...' : `Assign All (${selectedBatches.length})`}
                        </Button>
                    </div>
                </div>
            }
        >
            <div className="space-y-5 max-h-[70vh] overflow-y-auto px-1">
                {/* Student Information */}
                <div className="border rounded-xl p-4 bg-gray-50">
                    <div className="flex items-center gap-2 mb-4">
                        <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                            <IconUser />
                        </div>
                        <div>
                            <h3 className="font-semibold text-base">
                                Student Information
                            </h3>
                            <p className="text-xs text-gray-500">
                                Manage batch assignments for this student
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="bg-white rounded-lg border p-3">
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-500 flex items-center justify-center">
                                    <IconUser />
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500">Student Name</p>
                                    <p className="font-semibold text-gray-800">
                                        {data?.student_name || data?.name || "-"}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="bg-white rounded-lg border p-3">
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-lg bg-purple-50 text-purple-500 flex items-center justify-center">
                                    <IconCategory />
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500">Student ID</p>
                                    <p className="font-semibold text-gray-800">
                                        {data?.std_id || data?.id || "-"}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="bg-white rounded-lg border p-3">
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-lg bg-green-50 text-green-500 flex items-center justify-center">
                                    <IconBook />
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500">Total Assignments</p>
                                    <p className="font-semibold text-gray-800">
                                        {studentBatches.length + archivedBatches.length}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Add Batch Section */}
                <div className="border rounded-xl p-4 bg-white">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                            <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                                <IconPlus />
                            </div>
                            <div>
                                <h3 className="font-semibold text-base">
                                    Add Batch to Assignment List
                                </h3>
                                <p className="text-xs text-gray-500">
                                    Select a batch and click "Add More" to add to the assignment list
                                </p>
                            </div>
                        </div>
                        <Button
                            variant="secondary"
                            size="sm"
                            onClick={fetchAvailableBatches}
                            icon={<IconRefresh />}
                            disabled={loadingBatches}
                        >
                            Refresh
                        </Button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                        <div className="md:col-span-3">
                            <select
                                className="w-full p-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent bg-white"
                                value={currentBatchId || ''}
                                onChange={(e) => {
                                    const value = e.target.value ? Number(e.target.value) : null;
                                    setCurrentBatchId(value);
                                }}
                                disabled={loadingBatches || availableOptions.length === 0}
                            >
                                <option value="">{loadingBatches ? 'Loading batches...' : 'Select a batch...'}</option>
                                {availableOptions.map((batch) => (
                                    <option key={batch.id} value={batch.id}>
                                        {batch.batch_name} ({batch.course_name})
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <Button
                                variant="primary"
                                onClick={handleAddBatch}
                                disabled={!currentBatchId || loadingBatches || availableOptions.length === 0}
                                icon={<IconPlus />}
                                className="w-full"
                            >
                                Add More
                            </Button>
                        </div>
                    </div>

                    {availableOptions.length === 0 && !loadingBatches && (
                        <p className="text-sm text-amber-600 bg-amber-50 p-3 rounded-lg border border-amber-200 mt-3">
                            No available batches to assign. All batches may already be assigned to this student.
                        </p>
                    )}
                </div>

                {/* Selected Batches List */}
                {selectedBatches.length > 0 && (
                    <div className="border rounded-xl p-4 bg-blue-50 border-blue-200">
                        <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-lg bg-blue-500 text-white flex items-center justify-center">
                                    <IconBook className="w-4 h-4" />
                                </div>
                                <h4 className="font-semibold text-base">
                                    Batches to Assign ({selectedBatches.length})
                                </h4>
                            </div>
                            <button
                                onClick={() => setSelectedBatches([])}
                                className="text-red-500 hover:text-red-700 text-sm font-medium"
                            >
                                Clear All
                            </button>
                        </div>

                        <div className="space-y-2">
                            {selectedBatches.map((batch) => (
                                <div
                                    key={batch.id}
                                    className="bg-white rounded-lg p-3 border border-blue-100 flex items-center justify-between hover:shadow-sm transition-shadow"
                                >
                                    <div className="grid grid-cols-1 md:grid-cols-4 gap-2 flex-1">
                                        <div>
                                            <p className="text-xs text-gray-500">Batch</p>
                                            <p className="font-semibold text-sm">{batch.batch_name}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-500">Course</p>
                                            <p className="text-sm">{batch.course_name}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-500">Trainer</p>
                                            <p className="text-sm">{batch.trainer_name}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-500">Date</p>
                                            <p className="text-sm">{formatDate(batch.start_date)} - {formatDate(batch.end_date)}</p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => handleRemoveBatch(batch.id)}
                                        className="ml-3 p-1.5 hover:bg-red-50 rounded-lg transition-colors text-red-500 hover:text-red-700 flex-shrink-0"
                                        title="Remove from list"
                                    >
                                        <IconTrashLines className="w-5 h-5" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Active Batches Section */}
                <div className="border rounded-xl p-4 bg-white">
                    <div className="flex items-center gap-2 mb-4">
                        <div className="w-9 h-9 rounded-lg bg-green-50 text-green-500 flex items-center justify-center">
                            <IconClock />
                        </div>
                        <div>
                            <h3 className="font-semibold text-base">
                                Active Batches ({studentBatches.length})
                            </h3>
                            <p className="text-xs text-gray-500">
                                Currently assigned batches
                            </p>
                        </div>
                    </div>

                    {loading ? (
                        <div className="text-center py-8">
                            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                            <p className="text-sm text-gray-500 mt-2">Loading assignments...</p>
                        </div>
                    ) : studentBatches.length === 0 ? (
                        <div className="text-center py-8 text-gray-500 border border-dashed rounded-lg">
                            <p>No active batch assignments</p>
                            <p className="text-xs">Assign a batch using the form above</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {studentBatches.map((training) => (
                                <div
                                    key={training.id}
                                    className="border rounded-lg p-4 hover:bg-gray-50 transition-colors"
                                >
                                    <div className="flex items-start justify-between">
                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 flex-1">
                                            <div>
                                                <p className="text-xs text-gray-500">Batch</p>
                                                <p className="font-semibold text-sm">
                                                    {training.batch?.batch_name || 'N/A'}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-xs text-gray-500">Course</p>
                                                <p className="font-semibold text-sm">
                                                    {training.course?.course_name || 'N/A'}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-xs text-gray-500">Status</p>
                                                <span className={`text-xs px-2 py-0.5 rounded-full ${getStatusBadge(training.status)}`}>
                                                    {training.status || 'Active'}
                                                </span>
                                            </div>
                                            <div>
                                                <p className="text-xs text-gray-500">Enrolled</p>
                                                <p className="font-semibold text-sm">
                                                    {formatDate(training.enrollment_date)}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2 ml-4">
                                            <button
                                                onClick={() => handleArchiveBatch(training.id)}
                                                className="p-1.5 hover:bg-red-50 rounded-lg transition-colors text-red-500 hover:text-red-700"
                                                title="Remove this batch"
                                            >
                                                <IconArchive className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Archived Batches Section (Collapsible) */}
                {showArchived && (
                    <div className="border rounded-xl p-4 bg-gray-50">
                        <div className="flex items-center gap-2 mb-4">
                            <div className="w-9 h-9 rounded-lg bg-gray-50 text-gray-500 flex items-center justify-center">
                                <IconArchive />
                            </div>
                            <div>
                                <h3 className="font-semibold text-base">
                                    Archived Batches ({archivedBatches.length})
                                </h3>
                                <p className="text-xs text-gray-500">
                                    Previously assigned batches (soft deleted)
                                </p>
                            </div>
                        </div>

                        {archivedBatches.length === 0 ? (
                            <div className="text-center py-8 text-gray-500 border border-dashed rounded-lg">
                                <p>No archived assignments</p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {archivedBatches.map((training) => (
                                    <div
                                        key={training.id}
                                        className="border rounded-lg p-4 bg-white opacity-75 hover:opacity-100 transition-opacity"
                                    >
                                        <div className="flex items-start justify-between">
                                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 flex-1">
                                                <div>
                                                    <p className="text-xs text-gray-500">Batch</p>
                                                    <p className="font-semibold text-sm text-gray-600">
                                                        {training.batch?.batch_name || 'N/A'}
                                                    </p>
                                                </div>
                                                <div>
                                                    <p className="text-xs text-gray-500">Course</p>
                                                    <p className="font-semibold text-sm text-gray-600">
                                                        {training.course?.course_name || 'N/A'}
                                                    </p>
                                                </div>
                                                <div>
                                                    <p className="text-xs text-gray-500">Status</p>
                                                    <span className="text-xs px-2 py-0.5 rounded-full bg-gray-200 text-gray-600">
                                                        Archived
                                                    </span>
                                                </div>
                                                <div>
                                                    <p className="text-xs text-gray-500">Archived</p>
                                                    <p className="font-semibold text-sm text-gray-600">
                                                        {formatDate(training.created_at)}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2 ml-4">
                                                <button
                                                    onClick={() => handleRestoreBatch(training.id)}
                                                    className="p-1.5 hover:bg-green-50 rounded-lg transition-colors text-green-500 hover:text-green-700"
                                                    title="Restore this assignment"
                                                >
                                                    {/* <IconRotate className="w-4 h-4" /> */}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </Modal>
    );
};

export default AssignBatchModal;
