import Tabs from '../../components/Tabs';
import IconUser from '../../components/Icon/IconUser';
import IconCalendar from '../../components/Icon/IconCalendar';
import IconClock from '../../components/Icon/IconClock';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useEffect, useRef, useState } from 'react';
import { setPageTitle } from '../../store/themeConfigSlice';
import IconLock from '../../components/Icon/IconLock';
import IconAward from '../../components/Icon/IconAward';
import IconCashBanknotes from '../../components/Icon/IconCashBanknotes';
import DataTables from '../../components/DataTables';
import Button from '../../components/Buttons';
import user from '../../assets/images/auth/user.png';
import Dropdown from '../../components/Dropdown';
import Badge from '../../components/Badge';
import Avatar from '../../components/Avatar';
import IconPlus from '../../components/Icon/IconPlus';
import AddStaff from '../../modals/manage_staff/AddStaff';
import IconMail from '../../components/Icon/IconMail';
import IconPhone from '../../components/Icon/IconPhone';
import IconStar from '../../components/Icon/IconStar';
import IconHorizontalDots from '../../components/Icon/IconHorizontalDots';
import IconPencil from '../../components/Icon/IconPencil';
import IconTrashLines from '../../components/Icon/IconTrashLines';
import IconEye from '../../components/Icon/IconEye';
import EditStaff from '../../modals/manage_staff/EditStaff';
import DeleteModal from '../../modals/manage_staff/DeleteStaff';
import ViewStaff from '../../offcanvas/ViewStaff';
import api from '../../api/axios';
import { toast } from 'react-toastify';
import config from '../../config';
import { useAuth } from '../../hooks/useAuth';
const ManageStaff = () => {

    const dispatch = useDispatch();
    const dropdownRef = useRef<any>(null);
    const navigate = useNavigate();
    const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout | null>(null);

    useEffect(() => {
        dispatch(setPageTitle('Manage Staff'));
    }, [dispatch]);

    const [staffList, setStaffList] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [pagination, setPagination] = useState({
        current_page: 1,
        per_page: 25,
        total: 0
    });
    const { hasPermission, hasAnyPermission, getMenuActions } = useAuth();
    const [open, setOpen] = useState(false);
    const [editOpen, setEditOpen] = useState(false);
    const [editData, setEditData] = useState<any>(null);

    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleteRow, setDeleteRow] = useState<any>(null);

    const [offcanvasOpen, setOffcanvasOpen] = useState(false);
    const [selectedRow, setSelectedRow] = useState<any>(null);

    const handleSave = (data: any) => {
        console.log("Saved Staff:", data);
        fetchStaffList(); // Refresh the list after save
    };

    const handleUpdate = (data: any) => {
        console.log("Updated Staff:", data);
        fetchStaffList(); // Refresh the list after update
    };

    // Fetch staff list
    const fetchStaffList = async (page = 1, search = '') => {
         console.log('Loading started for search:', search); // Debug log
        setLoading(true);
        try {
            const response = await api.get('/staff/list', {
                params: {
                    page: page,
                    per_page: pagination.per_page,
                    search: search
                }
            });

            if (response.data.status) {
                setStaffList(response.data.data.data);
                setPagination({
                    current_page: response.data.data.current_page,
                    per_page: response.data.data.per_page,
                    total: response.data.data.total
                });
            }
        } catch (error) {
            console.error('Failed to fetch staff:', error);
            toast.error('Failed to load staff list');
        } finally {
            setLoading(false);
        }
    };

    // Handle search with debounce
    const handleSearch = (value: string) => {
        setSearchTerm(value);
        if (searchTimeout) {
            clearTimeout(searchTimeout);
        }
        const timeout = setTimeout(() => {
            fetchStaffList(1, value);
        }, 500);
        setSearchTimeout(timeout);
    };

    const handleDeleteStaff = async () => {
        await fetchStaffList(pagination.current_page, searchTerm);
    };

    // Helper function to get status display
    const getStatusDisplay = (status: number) => {
        // Convert status to number if it's string
        const statusNum = typeof status === 'string' ? parseInt(status) : status;
        return statusNum === 0 ? 'ACTIVE' : 'INACTIVE';
    };
    const StaffTableSkeleton = () => {
        return (
            <tr>
                {/* Staff Member */}
                <td className="p-3">
                    <div className="flex items-center gap-3 animate-pulse">
                        <div className="w-10 h-10 bg-gray-200 rounded-full" />
                        <div>
                            <div className="h-3 w-24 bg-gray-200 rounded mb-2" />
                            <div className="h-2 w-16 bg-gray-200 rounded" />
                        </div>
                    </div>
                </td>

                {/* Role/Dept */}
                <td className="p-3">
                    <div className="animate-pulse">
                        <div className="h-3 w-20 bg-gray-200 rounded mb-2" />
                        <div className="h-2 w-16 bg-gray-200 rounded" />
                    </div>
                </td>

                {/* Contact */}
                <td className="p-3">
                    <div className="animate-pulse space-y-2">
                        <div className="h-3 w-32 bg-gray-200 rounded" />
                        <div className="h-3 w-28 bg-gray-200 rounded" />
                    </div>
                </td>

                {/* Status */}
                <td className="p-3">
                    <div className="h-6 w-16 bg-gray-200 rounded-full animate-pulse" />
                </td>

                {/* Rating */}
                <td className="p-3">
                    <div className="h-3 w-10 bg-gray-200 rounded animate-pulse" />
                </td>

                {/* Actions */}
                <td className="p-3">
                    <div className="h-6 w-6 bg-gray-200 rounded animate-pulse" />
                </td>
            </tr>
        );
    };
    const staffColumns = [
        {
            accessor: 'staff',
            title: 'Staff Member',
            render: (row: any) => (
                <div className="flex items-center gap-3">
                    <Avatar
                        src={row.staff_pic ? `${config.storageUrl}/${row.staff_pic}` : user}
                        size="md"
                    />
                    <div>
                        <div className="font-semibold text-sm">{row.staff_name}</div>
                        <div className="text-xs text-gray-500">{row.badge_id}</div>
                    </div>
                </div>
            ),
        },
        {
            accessor: 'role_dept',
            title: 'Role/Dept',
            render: (row: any) => (
                <div>
                    <div className="font-semibold text-sm">
                        {row.role_permissions?.role_name || '-'}
                    </div>
                    <div className="text-xs text-gray-500">
                        {row.departments?.name || '-'}
                    </div>
                </div>
            ),
        },
        {
            accessor: 'contact',
            title: 'Contact',
            render: (row: any) => (
                <div className="text-sm">
                    <div className="flex items-center gap-2 text-gray-600">
                        <IconMail /> <span>{row.staff_email}</span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-600">
                        <IconPhone /> <span>{row.staff_mobile}</span>
                    </div>
                </div>
            ),
        },
        {
            accessor: 'status',
            title: 'Status',
            render: (row: any) => {
                const isActive = row.status === 0;
                const currentStatus = getStatusDisplay(row.status);

                const handleStatusToggle = async () => {
                    try {
                        const newStatus = isActive ? 1 : 0;
                        const response = await api.patch(`/staff/${row.id}/status`, {
                            status: newStatus === 0 ? 'ACTIVE' : 'INACTIVE'
                        });
                        if (response.data.status) {
                            toast.success(`Staff ${newStatus === 0 ? 'activated' : 'deactivated'} successfully`);
                            fetchStaffList(pagination.current_page, searchTerm);
                        }
                    } catch (error) {
                        console.error('Failed to update status:', error);
                        toast.error('Failed to update staff status');
                    }
                };

                return (
                    <div className="cursor-pointer" onClick={handleStatusToggle}>
                        <Badge
                            color={isActive ? "success" : "danger"}
                            variant="outline"
                            className="text-xs font-semibold"
                        >
                            {currentStatus}
                        </Badge>
                    </div>
                );
            },
        },
        {
            accessor: 'actions',
            title: 'Actions',
            render: (row: any) => (
                <Dropdown
                    btnClassName="cursor-pointer"
                    placement="bottom-end"
                    button={<IconHorizontalDots />}
                >
                    <ul className="text-dark dark:text-white-dark !py-0 font-semibold dark:text-white-light/90">
                        {hasPermission('staff.view') && (
                        <li
                            className="hover:bg-rose-700 hover:text-white cursor-pointer"
                            onMouseDown={(e) => {
                                e.preventDefault();
                                setSelectedRow(row);
                                setOffcanvasOpen(true);
                            }}
                        >
                            <div className="flex gap-4 items-center px-3 py-2">
                                <IconEye />
                                <span className="text-base fw-semibold">View</span>
                            </div>
                        </li>
                        )}
                        {hasPermission('staff.edit') && (
                        <li
                            className="hover:bg-rose-700 hover:text-white cursor-pointer"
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
                        {hasPermission('staff.delete') && (
                        <li
                            className="hover:bg-rose-700 hover:text-white cursor-pointer"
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

    const tabData = [
        { id: 'directory', label: 'Directory', icon: <IconUser />, path: '/manage_staff' },
        { id: 'attendance', label: 'Attendance', icon: <IconCalendar />, path: '/manage_attendance' },
        { id: 'payroll', label: 'Payroll', icon: <IconCashBanknotes />, path: '/manage_payroll' },
        { id: 'performance', label: 'Performance', icon: <IconAward />, path: '/manage_performance' },
        { id: 'roles', label: 'Roles & Privileges', icon: <IconLock />, path: '/manage_user_role' },
    ];

    // useEffect to load data
    useEffect(() => {
        fetchStaffList();
    }, []);

    return (
        <>
            <ul className="flex space-x-2 items-center">
                <li>
                    <Link to="/manage_staff" className="text-primary text-lg hover:underline">
                        Manage Staff
                    </Link>
                </li>
                <li className="before:content-['/'] ml-2">
                    <span>Manage Staffs</span>
                </li>
            </ul>
            <div className="pt-4">
                <div className="p-4 rounded-xl shadow-md bg-white w-full max-w-full overflow-hidden">
                    <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
                        <Tabs
                            tabs={tabData}
                            defaultTab="directory"
                            onChange={(tabId) => {
                                const selectedTab = tabData.find(t => t.id === tabId);
                                if (selectedTab?.path) {
                                    navigate(selectedTab.path);
                                }
                            }}
                        />
                        <div className="flex gap-2">
                            {/* Search Input */}
                            <div className="relative">
                                <input
                                    type="text"
                                    placeholder="Search staff..."
                                    className="form-input pl-10 pr-4 py-2 w-64"
                                    value={searchTerm}
                                    onChange={(e) => handleSearch(e.target.value)}
                                />
                                <div className="absolute left-3 top-1/2 transform -translate-y-1/2">
                                    <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                    </svg>
                                </div>
                            </div>
                            {hasPermission('staff.create') && (
                            <Button
                                icon={<IconPlus />}
                                iconPosition="left"
                                onClick={() => setOpen(true)}
                            >
                                Add Staff
                            </Button>
                            )}
                        </div>
                    </div>
                    <div className="grid grid-12 gap-6">
                        <div className="col-span-12 w-full max-w-full overflow-x-auto">
                            {loading ? (
                                <div className="overflow-x-auto">
                                    <table className="min-w-full">
                                        <thead>
                                            <tr>
                                                {staffColumns.map((col, idx) => (
                                                    <th key={idx} className="p-3 text-left">
                                                        {col.title}
                                                    </th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {[...Array(5)].map((_, idx) => (
                                                <StaffTableSkeleton key={idx} />
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <DataTables
                                    data={staffList}
                                    columns={staffColumns}
                                    loading={loading}
                                />
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <AddStaff
                open={open}
                onClose={() => setOpen(false)}
                onSave={handleSave}
            />

            <EditStaff
                open={editOpen}
                onClose={() => {
                    setEditOpen(false);
                    setEditData(null);
                }}
                onSave={handleUpdate}
                data={editData}
            />
              <ViewStaff
                open={offcanvasOpen}
                onClose={() => {
                    setOffcanvasOpen(false);
                    setSelectedRow(null);
                }}
                data={selectedRow}
            />

            <DeleteModal
                open={deleteOpen}
                title="Delete Staff"
                message={`Are you sure you want to delete ${deleteRow?.staff_name}?`}
                onClose={() => {
                    setDeleteOpen(false);
                    setDeleteRow(null);
                }}
                onConfirm={handleDeleteStaff}
                staffId={deleteRow?.id}
            />
        </>
    )
}

export default ManageStaff;
