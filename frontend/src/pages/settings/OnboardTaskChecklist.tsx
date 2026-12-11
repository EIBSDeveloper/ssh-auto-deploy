import DataTables from "../../components/DataTables";
import Dropdown from "../../components/Dropdown";
import IconHorizontalDots from "../../components/Icon/IconHorizontalDots";
import IconPencil from "../../components/Icon/IconPencil";
import IconTrashLines from "../../components/Icon/IconTrashLines";
import { useRef } from "react";
import { useDispatch } from "react-redux";
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import Button from "../../components/Buttons";
import IconPlus from "../../components/Icon/IconPlus";
import DeleteModal from "../../modals/settings/DeleteModal";
import CustomSwitch from "../../components/CustomSwitch";
import AddOnboardTaskChecklist from "../../modals/settings/task_checklist/AddOnboardTaskChecklist";
import EditOnboardTaskChecklist from "../../modals/settings/task_checklist/EditOnboardTaskChecklist";
import api from '../../api/axios';
import { toast } from 'react-toastify';
import { useAuth } from '../../hooks/useAuth';

interface TaskChecklist {
    id: number;
    name: string;
    department_id: number;
    department_name: string;
    description: string;
    status: number; // 0=active, 1=inactive, 2=deleted
}

function OnboardTaskChecklist() {
    const { hasPermission, hasAnyPermission, getMenuActions } = useAuth();
    const [taskChecklist, setTaskChecklist] = useState<TaskChecklist[]>([]);
    const [loading, setLoading] = useState(false);
    const [open, setOpen] = useState(false);
    const [editOpen, setEditOpen] = useState(false);
    const [editData, setEditData] = useState<TaskChecklist | null>(null);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleteRow, setDeleteRow] = useState<TaskChecklist | null>(null);

    // Fetch Task Checklist from API
    const fetchTaskChecklist = async () => {
        setLoading(true);
        try {
            const response = await api.get('/checklist/list');
            if (response.data.status === 200) {
                setTaskChecklist(response.data.data);
            }
        } catch (error) {
            console.error('Error fetching Task Checklist:', error);
            toast.error('Failed to fetch Task Checklist');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTaskChecklist();
    }, []);

    const handleSave = async (data: any) => {
        try {
            const response = await api.post('/checklist/add', {
                name: data.name,
                department_id: data.department_id,
                description: data.description
            });

            if (response.data.status === 200) {
                toast.success('Task Checklist created successfully');
                fetchTaskChecklist(); // Refresh list
                return true;
            }
            return false;
        } catch (error: any) {
            const errorMsg = error.response?.data?.message || 'Failed to create Task Checklist';
            toast.error(errorMsg);
            return false;
        }
    };

    const handleUpdate = async (id: number, data: any) => {
        try {
            const response = await api.put('/checklist/update', {
                id: id,
                name: data.name,
                department_id: data.department_id,
                description: data.description
            });

            if (response.data.status === 200) {
                toast.success('Task Checklist updated successfully');
                fetchTaskChecklist(); // Refresh list
                return true;
            }
            return false;
        } catch (error: any) {
            const errorMsg = error.response?.data?.message || 'Failed to update Task Checklist';
            toast.error(errorMsg);
            return false;
        }
    };

    const handleDelete = async () => {
        if (!deleteRow) return;

        try {
            const response = await api.delete(`/checklist/delete/${deleteRow.id}`);

            if (response.data.status === true) {
                toast.success('Task Checklist deleted successfully');
                fetchTaskChecklist(); // Refresh list
                setDeleteOpen(false);
                setDeleteRow(null);
            }
        } catch (error: any) {
            const errorMsg = error.response?.data?.message || 'Failed to delete Task Checklist';
            toast.error(errorMsg);
        }
    };

    const handleToggleStatus = async (id: number, checked: boolean) => {
        const newStatus = checked ? 0 : 1;

        try {
            const response = await api.put(`/checklist/status/${id}`, {
                status: newStatus
            });

            if (response.data.status === true) {
                toast.success('Status updated successfully');
                fetchTaskChecklist(); // Refresh list
            }
        } catch (error: any) {
            console.error('Error updating status:', error);
            const errorMsg = error.response?.data?.message || 'Failed to update status';
            toast.error(errorMsg);
            fetchTaskChecklist(); // Refresh to revert the optimistic update
        }
    };

    const taskChecklistColumns = [
        {
            accessor: 'name',
            title: 'Task Checklist',
            render: (row: TaskChecklist) => (
                <div className="flex items-center gap-3">
                    <div className="font-semibold text-sm">{row.name}</div>
                </div>
            ),
        },
        {
            accessor: 'department_name',
            title: 'Department',
            render: (row: TaskChecklist) => (
                <div className="flex items-center gap-3">
                    <div className="font-semibold text-sm">{row.department_name || '-'}</div>
                </div>
            ),
        },
        {
            accessor: 'description',
            title: 'Description',
            render: (row: TaskChecklist) => (
                <div className="flex items-center gap-3">
                    <div className="font-semibold text-sm">{row.description || '-'}</div>
                </div>
            ),
        },
        {
            accessor: "status",
            title: "Status",
            render: (row: TaskChecklist) => {
                return (
                    <CustomSwitch
                        key={row.id}
                        id={`switch-${row.id}`}
                        checked={row.status === 0}
                        onChange={(checked) => handleToggleStatus(row.id, checked)}
                    />
                );
            },
        },
        {
            accessor: 'actions',
            title: 'Actions',
            render: (row: TaskChecklist) => (
                <Dropdown
                    btnClassName="cursor-pointer"
                    placement="bottom-start"
                    button={<IconHorizontalDots />}
                >
                    <ul className="text-dark dark:text-white-dark !py-0 font-semibold dark:text-white-light/90">
                    {hasPermission('contacttype.edit') && (
                        <li
                            className="hover:bg-primary hover:text-white cursor-pointer"
                            onMouseDown={(e) => {
                                e.preventDefault();
                                setEditData(row);
                                setEditOpen(true);
                            }}
                        >
                            <div className="flex gap-4 items-center px-3 py-2">
                                <IconPencil />
                                <span className="text-base fw-semibold">Edit</span>
                            </div>
                        </li>
                    )}
                    {hasPermission('contacttype.delete') && (
                        <li
                            className="hover:bg-danger hover:text-white cursor-pointer"
                            onMouseDown={(e) => {
                                e.preventDefault();
                                setDeleteRow(row);
                                setDeleteOpen(true);
                            }}
                        >
                            <div className="flex gap-4 items-center px-3 py-2">
                                <IconTrashLines />
                                <span className="text-base fw-semibold">Delete</span>
                            </div>
                        </li>
                    )}
                    </ul>
                </Dropdown>
            ),
        }
    ];

    return (
        <>
            <div className="flex items-center justify-between">
                <ul className="flex space-x-2 items-center">
                    <li>
                        <Link to="/task_checklist_settings" className="text-primary text-lg hover:underline">
                            Task Checklist
                        </Link>
                    </li>
                    <li className="before:content-['/'] ml-2">
                        <span>Settings</span>
                    </li>
                </ul>
                {hasPermission('contacttype.create') && (
                    <Button
                        icon={<IconPlus />}
                        iconPosition="left"
                        onClick={() => setOpen(true)}
                    >
                        Add Task Checklist
                    </Button>
                )}
            </div>
            <div className="pt-4">
                <div className="p-4 rounded-xl shadow-md bg-white w-full max-w-full overflow-hidden">
                    <div className="grid grid-cols-12">
                        <div className="col-span-12">
                            {loading ? (
                                <div className="text-center py-4">Loading...</div>
                            ) : (
                                <DataTables
                                    data={taskChecklist}
                                    columns={taskChecklistColumns}
                                />
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <AddOnboardTaskChecklist
                open={open}
                onClose={() => setOpen(false)}
                onSave={handleSave}
            />

            <EditOnboardTaskChecklist
                open={editOpen}
                onClose={() => {
                    setEditOpen(false);
                    setEditData(null);
                }}
                onSave={handleUpdate}
                data={editData}
            />

            <DeleteModal
                open={deleteOpen}
                title="Delete Task Checklist"
                message={`Are you sure you want to delete ${deleteRow?.name}?`}
                onClose={() => {
                    setDeleteOpen(false);
                    setDeleteRow(null);
                }}
                onConfirm={handleDelete}
            />
        </>
    );
}

export default OnboardTaskChecklist;
