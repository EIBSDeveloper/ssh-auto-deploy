// src/modals/tickets/AssignStaffModal.tsx
import React, { useState, useEffect } from 'react';
import IconX from "../../components/Icon/IconX";
import api from '../../api/axios';
import { toast } from 'react-toastify';
import { Staff, Department } from './types';

interface Props {
    showModal: boolean;
    ticketId: number | null;
    onClose: () => void;
    onAssign: () => void;
}

const AssignStaffModal: React.FC<Props> = ({
    showModal,
    ticketId,
    onClose,
    onAssign,
}) => {
    const [departments, setDepartments] = useState<Department[]>([]);
    const [staffList, setStaffList] = useState<Staff[]>([]);
    const [selectedDepartmentId, setSelectedDepartmentId] = useState<number | null>(null);
    const [selectedStaffId, setSelectedStaffId] = useState<number | null>(null);
    const [loadingDepartments, setLoadingDepartments] = useState(false);
    const [loadingStaff, setLoadingStaff] = useState(false);
    const [assigning, setAssigning] = useState(false);

    // Fetch departments
    const fetchDepartments = async () => {
        setLoadingDepartments(true);
        try {
            const response = await api.get('/student-tickets/departments');
            if (response.data.status) {
                setDepartments(response.data.data);
            }
        } catch (error) {
            console.error('Error fetching departments:', error);
            toast.error('Failed to load departments');
        } finally {
            setLoadingDepartments(false);
        }
    };

    // Fetch staff by department
    const fetchStaffByDepartment = async (departmentId: number) => {
        setLoadingStaff(true);
        try {
            const response = await api.get('/student-tickets/staff-by-department', {
                params: { department_id: departmentId }
            });
            if (response.data.status) {
                setStaffList(response.data.data);
            }
        } catch (error) {
            console.error('Error fetching staff:', error);
            toast.error('Failed to load staff');
        } finally {
            setLoadingStaff(false);
        }
    };

    // Handle department change
    const handleDepartmentChange = (departmentId: number) => {
        setSelectedDepartmentId(departmentId);
        setSelectedStaffId(null);
        setStaffList([]);
        if (departmentId) {
            fetchStaffByDepartment(departmentId);
        }
    };

    // Handle assign staff
    const handleAssign = async () => {
        if (!ticketId || !selectedStaffId) {
            toast.error('Please select a staff member');
            return;
        }

        setAssigning(true);
        try {
            const response = await api.post(`/student-tickets/assign/${ticketId}`, {
                staff_id: selectedStaffId
            });

            if (response.data.status) {
                toast.success('Staff assigned successfully');
                onAssign();
                onClose();
                resetForm();
            }
        } catch (error) {
            console.error('Error assigning staff:', error);
            toast.error('Failed to assign staff');
        } finally {
            setAssigning(false);
        }
    };

    const resetForm = () => {
        setSelectedDepartmentId(null);
        setSelectedStaffId(null);
        setStaffList([]);
    };

    useEffect(() => {
        if (showModal) {
            fetchDepartments();
            resetForm();
        }
    }, [showModal]);

    if (!showModal) return null;

    return (
        <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
                <div className="fixed inset-0 transition-opacity" aria-hidden="true">
                    <div className="absolute inset-0 bg-gray-500 opacity-75" onClick={onClose}></div>
                </div>

                <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
                    <div className="bg-white px-6 pt-5 pb-4">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-semibold text-gray-900">
                                Assign Staff to Ticket #{ticketId}
                            </h3>
                            <button
                                onClick={onClose}
                                className="text-gray-400 hover:text-gray-500"
                                disabled={assigning}
                            >
                                <IconX className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="space-y-4">
                            {/* Department Selection */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Department <span className="text-red-500">*</span>
                                </label>
                                {loadingDepartments ? (
                                    <div className="text-center py-2 text-sm text-gray-500">Loading departments...</div>
                                ) : (
                                    <select
                                        value={selectedDepartmentId || ''}
                                        onChange={(e) => handleDepartmentChange(parseInt(e.target.value))}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                                        disabled={assigning}
                                    >
                                        <option value="">Select Department</option>
                                        {departments.map((dept) => (
                                            <option key={dept.id} value={dept.id}>
                                                {dept.name}
                                            </option>
                                        ))}
                                    </select>
                                )}
                            </div>

                            {/* Staff Selection */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Staff Member <span className="text-red-500">*</span>
                                </label>
                                {loadingStaff ? (
                                    <div className="text-center py-2 text-sm text-gray-500">Loading staff...</div>
                                ) : selectedDepartmentId ? (
                                    <select
                                        value={selectedStaffId || ''}
                                        onChange={(e) => setSelectedStaffId(parseInt(e.target.value))}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                                        disabled={assigning}
                                    >
                                        <option value="">Select Staff Member</option>
                                        {staffList.map((staff) => (
                                            <option key={staff.id} value={staff.id}>
                                                {staff.name}
                                            </option>
                                        ))}
                                    </select>
                                ) : (
                                    <div className="text-center py-2 text-sm text-gray-400 bg-gray-50 rounded-md border">
                                        Please select a department first
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
                            <button
                                onClick={() => {
                                    onClose();
                                    resetForm();
                                }}
                                className="btn btn-outline-secondary"
                                disabled={assigning}
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleAssign}
                                className="btn btn-primary"
                                disabled={!selectedStaffId || assigning}
                            >
                                {assigning ? 'Assigning...' : 'Assign Staff'}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AssignStaffModal;
