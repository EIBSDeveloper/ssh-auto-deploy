// src/modals/tickets/TicketProfileModal.tsx
import React from 'react';
import Badge from "../../components/Badge";
import IconX from "../../components/Icon/IconX";
import { TicketRow, ActivityLog } from './types';

interface Props {
    selectedTicket: TicketRow | null;
    activityLogs: ActivityLog[];
    showModal: boolean;
    loading: boolean;
    onClose: () => void;
    onAssignStaff: (ticketId: number) => void;
    statusColors: Record<string, any>;
    priorityColors: Record<string, any>;
    getPriorityIcon: (priority: string) => string;
    getSupportIcon: (type: string) => string;
    getActionIcon: (action: string) => string;
    getActionColor: (action: string) => string;
    formatDate: (value?: string | Date) => string;
}

const TicketProfileModal: React.FC<Props> = ({
    selectedTicket,
    activityLogs,
    showModal,
    loading,
    onClose,
    onAssignStaff,
    statusColors,
    priorityColors,
    getPriorityIcon,
    getSupportIcon,
    getActionIcon,
    getActionColor,
    formatDate,
}) => {
    if (!showModal || !selectedTicket) return null;

    // Helper to get display name from log
    const getDisplayName = (log: ActivityLog) => {
        return log.name || log.staff_name || log.student_name || 'System';
    };

    return (
        <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
                <div className="fixed inset-0 transition-opacity" aria-hidden="true">
                    <div className="absolute inset-0 bg-gray-500 opacity-75" onClick={onClose}></div>
                </div>

                <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-4xl sm:w-full">
                    <div className="bg-white px-6 pt-5 pb-4">
                        {/* Header */}
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-3">
                                <h3 className="text-lg font-semibold text-gray-900">Ticket #{selectedTicket.id}</h3>
                                <Badge color={statusColors[selectedTicket.status]} variant="outline" className="text-xs">
                                    {selectedTicket.status_label || selectedTicket.status}
                                </Badge>
                            </div>
                            <button onClick={onClose} className="text-gray-400 hover:text-gray-500">
                                <IconX className="w-5 h-5" />
                            </button>
                        </div>

                        {loading ? (
                            <div className="text-center py-8">Loading ticket details...</div>
                        ) : (
                            <>
                                {/* Ticket Info */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6 p-4 bg-gray-50 rounded-lg">
                                    <div>
                                        <div className="text-sm text-gray-500">Student</div>
                                        <div className="font-medium">{selectedTicket.student?.name || 'N/A'}</div>
                                        <div className="text-sm text-gray-600">
                                            {selectedTicket.student?.std_id || selectedTicket.student?.mobile || ''}
                                        </div>
                                    </div>
                                    <div>
                                        <div className="text-sm text-gray-500">Category</div>
                                        <div className="font-medium">{selectedTicket.category?.name || 'N/A'}</div>
                                    </div>
                                    <div>
                                        <div className="text-sm text-gray-500">Priority</div>
                                        <Badge color={priorityColors[selectedTicket.priority_level]} variant="outline" className="text-xs">
                                            {getPriorityIcon(selectedTicket.priority_level)} {selectedTicket.priority_label || selectedTicket.priority_level}
                                        </Badge>
                                    </div>
                                    <div>
                                        <div className="text-sm text-gray-500">Support Type</div>
                                        <div className="font-medium">
                                            {getSupportIcon(selectedTicket.support_type)} {selectedTicket.support_type_label || selectedTicket.support_type}
                                        </div>
                                    </div>
                                    <div className="md:col-span-2">
                                        <div className="text-sm text-gray-500">Description</div>
                                        <div className="font-medium p-2 bg-white rounded border">{selectedTicket.description}</div>
                                    </div>
                                    <div>
                                        <div className="text-sm text-gray-500">Created</div>
                                        <div className="font-medium text-sm">{formatDate(selectedTicket.created_at)}</div>
                                    </div>
                                    <div>
                                        <div className="text-sm text-gray-500">Assigned To</div>
                                        <div className="font-medium">
                                            {selectedTicket.assigned_staff?.name || (
                                                <button
                                                    onClick={() => onAssignStaff(selectedTicket.id)}
                                                    className="text-primary hover:underline text-sm"
                                                >
                                                    Assign Staff
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Activity Log Timeline */}
                                <div>
                                    <h4 className="font-semibold text-gray-700 mb-4">Activity Log</h4>
                                    <div className="relative">
                                        {activityLogs.length === 0 ? (
                                            <div className="text-center text-gray-500 py-4">No activity yet</div>
                                        ) : (
                                            <div className="space-y-4 max-h-96 overflow-y-auto pr-2">
                                                {activityLogs.map((log, index) => (
                                                    <div key={log.id} className="flex gap-4 relative">
                                                        {index < activityLogs.length - 1 && (
                                                            <div className="absolute left-4 top-8 w-0.5 h-full bg-gray-200"></div>
                                                        )}
                                                        <div className="flex-shrink-0">
                                                            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${getActionColor(log.action)} bg-opacity-10 bg-current`}>
                                                                <span className="text-lg">{getActionIcon(log.action)}</span>
                                                            </div>
                                                        </div>
                                                        <div className="flex-1 bg-gray-50 rounded-lg p-3">
                                                            <div className="flex items-center justify-between mb-1">
                                                                <span className="font-medium text-sm">
                                                                    {getDisplayName(log)}
                                                                </span>
                                                                <span className="text-xs text-gray-400">{log.time_ago}</span>
                                                            </div>
                                                            <p className="text-sm text-gray-700">{log.description}</p>
                                                            <div className="text-xs text-gray-400 mt-1">{formatDate(log.created_at)}</div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </>
                        )}
                    </div>

                    <div className="bg-gray-50 px-6 py-3 flex justify-end">
                        <button onClick={onClose} className="btn btn-outline-secondary">
                            Close
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TicketProfileModal;
