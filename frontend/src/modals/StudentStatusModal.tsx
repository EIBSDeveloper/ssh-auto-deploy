// components/StudentStatusModal.tsx

import React from "react";
import Modal from "../components/Modals";
import IconUser from "../components/Icon/IconUser";
import IconMail from "../components/Icon/IconMail";
import IconCalendar from "../components/Icon/IconCalendar";

export type StudentStatus = "notAssigned" | "pending" | "completed";

export interface StudentRecord {
    name: string;
    email: string;
    batch: string;
    student_id?: number;
    status?: string;
    reason?: string;
    enrollment_date?: string;
    total_schedules?: number;
    completed_schedules?: number;
}

interface StudentStatusModalProps {
    open: boolean;
    onClose: () => void;
    course: string;
    status: StudentStatus | null;
    students: StudentRecord[];
}

const statusLabels: Record<StudentStatus, string> = {
    notAssigned: "Not Assigned",
    pending: "In Progress",
    completed: "Completed",
};

const statusColors: Record<StudentStatus, string> = {
    notAssigned: "bg-yellow-100 text-yellow-700 border-yellow-200",
    pending: "bg-blue-100 text-blue-700 border-blue-200",
    completed: "bg-emerald-100 text-emerald-700 border-emerald-200",
};

const StudentStatusModal = ({
    open,
    onClose,
    course,
    status,
    students,
}: StudentStatusModalProps) => {
    return (
        <Modal
            open={open}
            onClose={onClose}
            title={
                status
                    ? `${course} — ${statusLabels[status]} Students`
                    : ""
            }
            maxWidth="max-w-2xl"
        >
            {students.length > 0 ? (
                <div className="space-y-2 max-h-[400px] overflow-y-auto">
                    {students.map((student, idx) => (
                        <div
                            key={idx}
                            className={`flex items-center justify-between border rounded-lg px-3 py-2 ${
                                status ? statusColors[status] : 'bg-gray-50'
                            }`}
                        >
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                                    <IconUser className="w-4 h-4" />
                                </div>
                                <div>
                                    <p className="text-sm font-semibold text-gray-700">
                                        {student.name}
                                    </p>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <div className="flex items-center gap-1">
                                            <IconMail className="w-3 h-3 text-gray-400" />
                                            <p className="text-xs text-gray-500">
                                                {student.email}
                                            </p>
                                        </div>
                                        {student.enrollment_date && (
                                            <>
                                                <span className="text-gray-300">•</span>
                                                <div className="flex items-center gap-1">
                                                    <IconCalendar className="w-3 h-3 text-gray-400" />
                                                    <p className="text-xs text-gray-500">
                                                        Enrolled: {student.enrollment_date}
                                                    </p>
                                                </div>
                                            </>
                                        )}
                                        {student.total_schedules !== undefined && (
                                            <>
                                                <span className="text-gray-300">•</span>
                                                <p className="text-xs text-gray-500">
                                                    Schedules: {student.completed_schedules || 0}/{student.total_schedules}
                                                </p>
                                            </>
                                        )}
                                        {student.reason === 'pending_batch_assignment' && (
                                            <span className="text-xs text-yellow-600 font-medium">
                                                (Awaiting Batch Assignment)
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                            <span className="text-xs font-medium bg-white/80 border px-2 py-1 rounded-full">
                                {student.batch}
                            </span>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="text-center py-8">
                    <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                        <IconUser className="w-6 h-6 text-gray-400" />
                    </div>
                    <p className="text-sm text-gray-400">
                        No students found for this course.
                    </p>
                </div>
            )}
        </Modal>
    );
};

export default StudentStatusModal;
