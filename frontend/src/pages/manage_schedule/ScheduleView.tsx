import { Link, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import IconCaretLeft from "../../components/Icon/IconCaretLeft";
import MiniDashboard from "../../components/MiniDashboard";
import IconBook from "../../components/Icon/IconBook";
import IconUsersGroup from "../../components/Icon/IconUsersGroup";
import IconCalendar from "../../components/Icon/IconCalendar";
import IconMapPin from "../../components/Icon/IconMapPin";
import IconStar from "../../components/Icon/IconStar";
import IconUsers from "../../components/Icon/IconUsers";
import IconUser from "../../components/Icon/IconUser";
import Tabs from "../../components/Tabs";
import IconPlus from "../../components/Icon/IconPlus";
import Button from "../../components/Buttons";
import AddStudent from "../../modals/manage_batch/AddStudent";
import Dropdown from "../../components/Dropdown";
import Badge from "../../components/Badge";
import DataTables from "../../components/DataTables";
import IconClock from "../../components/Icon/IconClock";
import IconCircleCheck from "../../components/Icon/IconCircleCheck";
import api from '../../api/axios';
import { toast } from 'react-toastify';
import { decodeId } from '../../utils/hashId';

interface Batch {
    id: number;
    batch_name: string;
    batch_code: string;
    course: {
        id: number;
        course_name: string;
    };
    start_date: string;
    end_date: string;
    start_time: string;
    end_time: string;
    mode: string;
    capacity: number;
    room: {
        id: number;
        name: string;
    };
    status: string;
    enrolled_count?: number;
    rating?: number;
}

interface Student {
    id: number;
    student_name: string;
    student_mobile: string;
    student_email: string;
    status: string;
    enrollment_date: string;
}

interface Schedule {
    id: number;
    date: string;
    module?: {
        id: number;
        module_title: string;
    };
    topic?: {
        id: number;
        name: string;
    };
    subtopic?: {
        id: number;
        name: string;
    };
    start_time: string;
    end_time: string;
    duration: number;
    status: string;
}

interface Staff {
    id: number;
    staff_name: string;
    role: string;
    staff_mobile: string;
    staff_email: string;
    status: string;
}

const ScheduleView = () => {
    const { id: encryptedId } = useParams();
    const batchId = decodeId(encryptedId || '');

    const [batch, setBatch] = useState<Batch | null>(null);
    const [students, setStudents] = useState<Student[]>([]);
    const [scheduleData, setScheduleData] = useState<Schedule[]>([]);
    const [staffData, setStaffData] = useState<Staff[]>([]);
    const [activeTab, setActiveTab] = useState("students");
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(true);

    // Fetch all batch data
    const fetchBatchData = async () => {
        setLoading(true);
        try {
            // Fetch batch details
            const batchResponse = await api.get(`/batch/view/${batchId}`);
            if (batchResponse.data.status === 200 || batchResponse.data.status === true) {
                setBatch(batchResponse.data.data);
            }

            // Fetch students enrolled in this batch
            const studentsResponse = await api.get(`/batch/view/${batchId}/students`);
            if (studentsResponse.data.status === 200 || studentsResponse.data.status === true) {
                setStudents(studentsResponse.data.data);
            }

            // Fetch schedule for this batch
            const scheduleResponse = await api.get(`/batch/view/${batchId}/schedule`);
            if (scheduleResponse.data.status === 200 || scheduleResponse.data.status === true) {
                setScheduleData(scheduleResponse.data.data);
            }

            // Fetch staff assigned to this batch
            const staffResponse = await api.get(`/batch/view/${batchId}/staff`);
            if (staffResponse.data.status === 200 || staffResponse.data.status === true) {
                setStaffData(staffResponse.data.data);
            }
        } catch (error: any) {
            console.error('Error fetching batch data:', error);
            toast.error(error.response?.data?.message || 'Failed to load batch data');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (batchId) {
            fetchBatchData();
        }
    }, [batchId]);

    const handleSave = (data: any) => {
        console.log("Saved Student:", data);
        fetchBatchData(); // Refresh student list
    };

    const isToday = (date: string) => {
        const today = new Date();
        const d = new Date(date);
        return (
            d.getDate() === today.getDate() &&
            d.getMonth() === today.getMonth() &&
            d.getFullYear() === today.getFullYear()
        );
    };

    const updateScheduleStatus = async (scheduleId: number, status: string) => {
        try {
            const response = await api.patch(`/schedule/${scheduleId}/status`, { status });
            if (response.data.status === 200 || response.data.status === true) {
                toast.success('Schedule status updated');
                fetchBatchData(); // Refresh data
            }
        } catch (error: any) {
            console.error('Error updating schedule status:', error);
            toast.error(error.response?.data?.message || 'Failed to update status');
        }
    };

    const scheduleColumns = [
        {
            accessor: "date",
            title: "Date",
            render: (row: Schedule) => (
                <span className="text-sm font-medium">
                    {new Date(row.date).toLocaleDateString("en-GB", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                    })}
                </span>
            ),
        },
        {
            accessor: "module",
            title: "Module",
            render: (row: Schedule) => (
                <span className="font-semibold text-sm">
                    {row.module?.module_title || "N/A"}
                </span>
            ),
        },
        {
            accessor: "duration",
            title: "Duration",
            render: (row: Schedule) => (
                <span className="text-sm">{row.duration} mins</span>
            ),
        },

        {
            accessor: "status",
            title: "Status",
            render: (row: Schedule) => {
                const isCompleted = row.status === "2";
                const canComplete = isToday(row.date) && !isCompleted;

                return (
                    <Dropdown
                        btnClassName="cursor-pointer"
                        placement="bottom-start"
                        button={
                            <Badge
                                color={isCompleted ? "success" : "warning"}
                                variant="outline"
                                className="text-xs font-semibold flex items-center gap-2"
                            >
                                {isCompleted ? <IconCircleCheck /> : <IconClock />}
                                {"Scheduled"}
                            </Badge>
                        }
                    >
                        <ul className="text-dark !py-0 font-semibold">
                            {canComplete && (
                                <li
                                    className="cursor-pointer px-2 py-1 hover:bg-gray-100"
                                    onMouseDown={(e) => {
                                        e.preventDefault();
                                        updateScheduleStatus(row.id, "Completed");
                                    }}
                                >
                                    <Badge
                                        color="success"
                                        variant="outline"
                                        className="text-sm font-semibold"
                                    >
                                        Mark as Completed
                                    </Badge>
                                </li>
                            )}
                            {!canComplete && !isCompleted && (
                                <li className="px-2 py-1 text-xs text-gray-400">
                                    Can only mark as completed on the scheduled date
                                </li>
                            )}
                        </ul>
                    </Dropdown>
                );
            },
        },
    ];

    const formatDate = (date: string | Date) => {
        const d = new Date(date);
        return d.toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        });
    };

    const dashboardData = batch ? [
        {
            title: "Course",
            value: batch.course?.course_name || "N/A",
            icon: <IconBook />,
            bgColor: "bg-pink-100",
            iconColor: "text-primary",
        },
        {
            title: "Enrollment",
            value: `${String(students.length).padStart(2, "0")}/${String(batch.capacity).padStart(2, "0")}`,
            icon: <IconUsersGroup />,
            bgColor: "bg-blue-100",
            iconColor: "text-blue-600",
        },
        {
            title: "Duration",
            value: `${formatDate(batch.start_date)} - ${formatDate(batch.end_date)}`,
            icon: <IconCalendar />,
            bgColor: "bg-green-100",
            iconColor: "text-green-600",
        },
        {
            title: "Mode/Room",
            value: batch.mode === "online" ? "Online" : batch.room?.name || "N/A",
            icon: <IconMapPin />,
            bgColor: "bg-orange-100",
            iconColor: "text-orange-600",
        },
        // {
        //     title: "Timing",
        //     value: `${batch.start_time} - ${batch.end_time}`,
        //     icon: <IconClock />,
        //     bgColor: "bg-purple-100",
        //     iconColor: "text-purple-600",
        // },
    ] : [];

    const tabData = [
        { id: 'students', label: 'Students', icon: <IconUsers /> },
        { id: 'schedule', label: 'Class Schedule', icon: <IconCalendar /> },
        { id: 'staff', label: 'Staff', icon: <IconUser /> },
    ];

    if (loading) {
        return (
            <div className="flex justify-center items-center h-96">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    if (!batch) {
        return (
            <div className="p-4 text-center">
                <p className="text-red-500">Batch not found</p>
                <Link to="/manage_schedule" className="text-primary mt-2 inline-block">
                    Go back to batches
                </Link>
            </div>
        );
    }

    return (
        <>
            <div className="space-y-4">
                <div className="flex items-center gap-3">
                    <Link to="/manage_schedule">
                        <IconCaretLeft className="text-primary" />
                    </Link>
                    <div>
                        <h2 className="text-2xl font-semibold">{batch.batch_name}</h2>
                        <p className="text-sm text-gray-500">
                            Batch ID: {batch.batch_code}
                        </p>
                    </div>
                    <span className={`ml-auto px-3 py-1 rounded-full text-sm ${
                        batch.status === "3"
                            ? "bg-green-100 text-green-600"
                            : "bg-blue-100 text-blue-600"
                    }`}>
                        {batch.status === "3"
                            ? "Completed"
                            : "Active"}
                    </span>
                </div>

                <MiniDashboard data={dashboardData} />

                <div className="bg-white p-4 rounded-xl shadow">
                    <Tabs
                        tabs={tabData}
                        defaultTab="students"
                        onChange={(tabId) => {
                            setActiveTab(tabId);
                        }}
                    />

                    {/* Students Tab */}
                    {activeTab === "students" && (
                        <>
                            {/* <div className="flex justify-between items-center mb-4 pt-4">
                                <h3 className="text-lg font-semibold">Enrolled Students</h3>
                                <Button variant="primary" onClick={() => setOpen(true)}>
                                    <IconPlus />
                                    Add Student
                                </Button>
                            </div> */}
                            {students.length === 0 ? (
                                <div className="text-center py-8 text-gray-500">
                                    No students enrolled yet
                                </div>
                            ) : (
                                <div className="grid grid-cols-12 gap-5">
                                    {students.map((student) => (
                                        <div key={student.id} className="col-span-3">
                                            <div className="border rounded-xl text-gray-800 p-2 flex items-center gap-2">
                                                <div className="bg-pink-50 p-2 flex items-center justify-center rounded-xl">
                                                    <IconUser className="w-[25px] h-[25px] text-primary" />
                                                </div>
                                                <div className="flex flex-col w-full">
                                                    <label className="mb-0 font-medium">{student.student_name}</label>
                                                    <div className="flex items-center justify-between">
                                                        <label className="text-xs">{student.student_mobile}</label>
                                                        <Badge
                                                            color={student.status === "0" ? "success" : "danger"}
                                                            variant="outline"
                                                            className="text-xs"
                                                        >
                                                            {student.status || "Active"}
                                                        </Badge>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </>
                    )}

                    {/* Staff Tab */}
                    {activeTab === "staff" && (
                        <>
                            <div className="flex justify-between items-center mb-4 pt-4">
                                <h3 className="text-lg font-semibold">Assigned Staff</h3>
                            </div>
                            {staffData.length === 0 ? (
                                <div className="text-center py-8 text-gray-500">
                                    No staff assigned yet
                                </div>
                            ) : (
                                <div className="grid grid-cols-12 gap-5">
                                    {staffData.map((staff) => (
                                        <div key={staff.id} className="col-span-3">
                                            <div className="border rounded-xl text-gray-800 p-2 flex items-center gap-2">
                                                <div className="bg-pink-50 p-2 flex items-center justify-center rounded-xl">
                                                    <IconUser className="w-[25px] h-[25px] text-primary" />
                                                </div>
                                                <div className="flex flex-col w-full">
                                                    <label className="mb-0 font-medium">{staff.staff_name}</label>
                                                    <div className="flex items-center justify-between">
                                                        <label className="text-xs">{staff.role || "Staff"}</label>
                                                        <Badge
                                                            color={staff.status === "Active" ? "success" : "danger"}
                                                            variant="outline"
                                                            className="text-xs"
                                                        >
                                                            {staff.status || "Active"}
                                                        </Badge>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </>
                    )}

                    {/* Schedule Tab */}
                    {activeTab === "schedule" && (
                        <>
                            <div className="flex justify-between items-center mb-4 pt-4">
                                <h3 className="text-lg font-semibold">Class Schedule</h3>
                            </div>
                            {scheduleData.length === 0 ? (
                                <div className="text-center py-8 text-gray-500">
                                    No schedule available for this batch
                                </div>
                            ) : (
                                <div className="grid grid-cols-1">
                                    <DataTables
                                        data={scheduleData}
                                        columns={scheduleColumns}
                                    />
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>

            <AddStudent
                open={open}
                onClose={() => setOpen(false)}
                onSave={handleSave}
                batchId={batchId}
            />
        </>
    );
};

export default ScheduleView;
