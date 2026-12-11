import Tabs from '../../components/Tabs';
import IconUser from '../../components/Icon/IconUser';
import IconCalendar from '../../components/Icon/IconCalendar';
import IconClock from '../../components/Icon/IconClock';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useEffect, useState } from 'react';
import { setPageTitle } from '../../store/themeConfigSlice';
import IconLock from '../../components/Icon/IconLock';
import IconAward from '../../components/Icon/IconAward';
import IconCashBanknotes from '../../components/Icon/IconCashBanknotes';
import DataTables from '../../components/DataTables';
import Button from '../../components/Buttons';
import IconArrowLeft from '../../components/Icon/IconArrowLeft';
import Dropdown from '../../components/Dropdown';
import Badge from '../../components/Badge';
import Avatar from '../../components/Avatar';
import RoleConfigure from '../../offcanvas/RoleConfigure';
import IconPlus from '../../components/Icon/IconPlus';
import AddRole from '../../modals/manage_staff/AddRole';
import api from '../../api/axios';
import { toast } from 'react-toastify';
import IconRefresh from '../../components/Icon/IconRefresh';
import user_1 from '../../assets/images/auth/user_4.png';
import { usePermissions } from '../../hooks/usePermissions';
import { useAuth } from '../../hooks/useAuth';

const UserRole = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const [offcanvasOpen, setOffcanvasOpen] = useState(false);
    const [selectedRow, setSelectedRow] = useState<any>(null);
    const [open, setOpen] = useState(false);
    const [roleData, setRoleData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [search, setSearch] = useState('');
    const { refreshPermissions } = usePermissions();
    const { user: currentUser } = useAuth();
    const { hasPermission, hasAnyPermission, getMenuActions } = useAuth();

    useEffect(() => {
        dispatch(setPageTitle('Roles & Privileges'));
        fetchRoles();
    }, [dispatch]);

    const fetchRoles = async () => {
        setLoading(true);
        try {
            const response = await api.get('/roles/list', {
                params: { search }
            });
            if (response.data.status) {
                setRoleData(response.data.data.data);
            }
        } catch (error) {
            console.error('Error fetching roles:', error);
            toast.error('Failed to fetch roles');
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async (data: any) => {
        await fetchRoles(); // Refresh the list
    };
    const handleSavePermission = async (data: any) => {
        try {
            // Update role with permissions
            const response = await api.put(`/roles/${data.roleId}/permissions`, {
                role: data.role,
                permissions: data.permissions
            });

            if (response.data.status) {
                await fetchRoles(); // Refresh the roles list
                // toast.success('Permissions updated successfully');
            }
        } catch (error) {
            console.error('Error saving permissions:', error);
            toast.error('Failed to save permissions');
        }
    };

    const roleColumns = [
        {
            accessor: 'role',
            title: 'Role',
            render: (row: any) => (
                <div className="font-semibold text-gray-800">{row.role}</div>
            )
        },
        {
            accessor: 'users_count',
            title: 'Users',
            render: ({ users, users_count }: any) => {
                const safeUsers = Array.isArray(users) ? users : [];
                const total = users_count || safeUsers.length;

                if (total === 0) {
                    return (
                        <span className="text-gray-400 text-sm">No users assigned</span>
                    );
                }

                return (
                    <Dropdown
                        btnClassName="cursor-pointer"
                        placement="bottom"
                        button={
                            <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-primary text-white text-sm font-semibold shadow-sm hover:opacity-90">
                                {String(total).padStart(2, '0')}
                            </span>
                        }
                    >
                        <div className="p-2 min-w-[250px] max-h-[300px] overflow-y-auto">
                            {safeUsers.map((user: any, index: number) => (
                                <div key={index} className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded-lg transition-colors">
                                    <Avatar
                                        src={user.avatar || (index % 2 === 0 ? user_1 : user)}
                                        size="sm"
                                        name={user.name}
                                    />
                                    <div className="flex-1">
                                        <div className="text-sm font-medium text-gray-800">{user.name}</div>
                                        <div className="text-xs text-gray-500">{user.email || 'No email'}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </Dropdown>
                );
            },
        },
        {
            accessor: 'permissions',
            title: 'Permissions',
            render: ({ permissions }: any) => {
                const safePermissions = Array.isArray(permissions) && permissions.length > 0 ? permissions : [];

                if (safePermissions.length === 0) {
                    return (
                        <span className="text-gray-400 text-sm italic">No permissions assigned</span>
                    );
                }

                return (
                    <div className="flex items-center gap-2">
                        <div className="flex gap-2 flex-wrap">
                            {safePermissions.slice(0, 3).map((perm: any, index: number) => (
                                <Badge
                                    key={index}
                                    variant="outline"
                                    color='danger'
                                >
                                    {perm}
                                </Badge>
                            ))}
                        </div>
                        {safePermissions.length > 3 && (
                            <Dropdown
                                btnClassName="text-primary text-sm cursor-pointer"
                                button={`+${safePermissions.length - 3} more`}
                            >
                                <div className="flex flex-col gap-2 min-w-[200px] max-h-[250px] overflow-y-auto p-2">
                                    {safePermissions.slice(3).map((perm: any, index: number) => (
                                        <Badge
                                            key={index}
                                            variant="outline"
                                            color="secondary"
                                            className="justify-between"
                                        >
                                            {perm}
                                        </Badge>
                                    ))}
                                </div>
                            </Dropdown>
                        )}
                    </div>
                );
            },
        },
        {
            accessor: 'actions',
            title: 'Actions',
            render: (row: any) => (
                <div className="flex gap-2">
                    <Button
                        variant="secondary"
                        icon={<IconArrowLeft />}
                        iconPosition="right"
                        onClick={() => {
                            setSelectedRow(row);
                            setOffcanvasOpen(true);
                        }}
                    >
                        Configure
                    </Button>
                </div>
            ),
        },
    ];

    const tabData = [
        { id: 'directory', label: 'Directory', icon: <IconUser />, path: '/manage_staff' },
        { id: 'attendance', label: 'Attendance', icon: <IconCalendar />, path: '/manage_attendance' },
        { id: 'payroll', label: 'Payroll', icon: <IconCashBanknotes />, path: '/manage_payroll' },
        { id: 'performance', label: 'Performance', icon: <IconAward />, path: '/manage_performance' },
        { id: 'roles', label: 'Roles & Privileges', icon: <IconLock />, path: '/manage_user_role' },
    ];

    return (
        <>
            <ul className="flex space-x-2 items-center">
                <li>
                    <Link to="/manage_user_role" className="text-primary text-lg hover:underline">
                        User Roles & Privileges
                    </Link>
                </li>
                <li className="before:content-['/'] ml-2">
                    <span>Manage Staffs</span>
                </li>
            </ul>
            <div className="pt-4">
                <div className="p-4 rounded-xl shadow-md bg-white w-full max-w-full overflow-hidden">
                    <div className="flex items-center justify-between gap-2 mb-4">
                        <Tabs
                            tabs={tabData}
                            defaultTab="roles"
                            onChange={(tabId) => {
                                const selectedTab = tabData.find(t => t.id === tabId);
                                if (selectedTab?.path) {
                                    navigate(selectedTab.path);
                                }
                            }}
                        />

                        <div className="flex gap-2">
                            {hasPermission('staff.assign_role') && (
                            <Button
                                icon={<IconPlus />}
                                iconPosition="left"
                                onClick={() => setOpen(true)}
                            >
                                Add Role
                            </Button>
                             )}
                        </div>
                    </div>



                    <div className="grid grid-12 gap-6">
                        <div className="col-span-12 w-full max-w-full overflow-x-auto">
                            {loading ? (
                                <div className="space-y-3 p-4">
                                    {[...Array(5)].map((_, i) => (
                                        <div
                                            key={i}
                                            className="animate-pulse flex items-center justify-between bg-white p-4 rounded-md shadow"
                                        >
                                            <div className="h-4 bg-gray-300 rounded w-1/4"></div>
                                            <div className="h-4 bg-gray-300 rounded w-1/6"></div>
                                            <div className="h-4 bg-gray-300 rounded w-1/5"></div>
                                            <div className="h-4 bg-gray-300 rounded w-16"></div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <DataTables
                                    data={roleData}
                                    columns={roleColumns}
                                />
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <RoleConfigure
                open={offcanvasOpen}
                onClose={() => {
                    setOffcanvasOpen(false);
                    setSelectedRow(null);
                    fetchRoles(); // Refresh after closing
                }}
                data={selectedRow}
                onSave={handleSavePermission}
            />

            <AddRole
                open={open}
                onClose={() => {
                    setOpen(false);
                    fetchRoles(); // Refresh after closing
                }}
                onSave={handleSave}
            />
        </>
    );
};

export default UserRole;
