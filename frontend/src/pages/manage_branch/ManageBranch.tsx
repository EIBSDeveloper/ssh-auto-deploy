import IconUser from '../../components/Icon/IconUser';
import { Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useEffect, useState } from 'react';
import { setPageTitle } from '../../store/themeConfigSlice';
import Button from '../../components/Buttons';
import Badge from '../../components/Badge';
import IconPlus from '../../components/Icon/IconPlus';
import IconMail from '../../components/Icon/IconMail';
import IconPhone from '../../components/Icon/IconPhone';
import IconMenuBuilding from '../../components/Icon/Menu/IconMenuBuilding';
import IconMapPin from '../../components/Icon/IconMapPin';
import AddBranch from '../../modals/manage_branch/AddBranch';
import EditBranch from '../../modals/manage_branch/EditBranch';
import StatusBadge from '../../components/StatusBadge';
import MiniDashboard from '../../components/MiniDashboard';
import IconUsersGroup from '../../components/Icon/IconUsersGroup';
import IconUserCheck from '../../components/Icon/IconUserCheck';
import SearchBar from '../../components/SearchBar';
import api from '../../api/axios';
import { toast } from 'react-toastify';
import { useAuth } from '../../hooks/useAuth';

const ManageBranch = () => {
    const dispatch = useDispatch();
    const [open, setOpen] = useState(false);
    const [editOpen, setEditOpen] = useState(false);
    const [editData, setEditData] = useState<any>(null);
    const [branches, setBranches] = useState([]);
    const [loading, setLoading] = useState(false);
    const [initialLoading, setInitialLoading] = useState(true);
    const { hasPermission, hasAnyPermission, getMenuActions } = useAuth();
    const [search, setSearch] = useState('');
    const [stats, setStats] = useState({
        total_branches: 0,
        total_students: 0,
        total_staff: 0,
        active_branches: 0
    });

    useEffect(() => {
        dispatch(setPageTitle('Manage Branch'));
        fetchBranches();
    }, [dispatch]);

    const fetchBranches = async () => {
        setLoading(true);
        try {
            const response = await api.get('/branches/list', {
                params: { search }
            });
            if (response.data.status) {
                setBranches(response.data.data.data);
                setStats(response.data.stats);
            }
        } catch (error) {
            console.error('Error fetching branches:', error);
            toast.error('Failed to fetch branches');
        } finally {
            setLoading(false);
            setInitialLoading(false);
        }
    };

    useEffect(() => {
        if (!initialLoading) {
            const delayDebounce = setTimeout(() => {
                fetchBranches();
            }, 500);
            return () => clearTimeout(delayDebounce);
        }
    }, [search]);

    const handleSave = (data: any) => {
        fetchBranches();
    };

    const handleStatusChange = async (branchId: number, newStatus: string) => {
        try {
            const response = await api.put(`/branches/${branchId}/status`, {
                status: newStatus.toLowerCase()
            });
            if (response.data.status) {
                toast.success('Branch status updated');
                fetchBranches();
            }
        } catch (error) {
            console.error('Error updating status:', error);
            toast.error('Failed to update status');
        }
    };

    const dashboardData = [
        {
            title: "Total Branches",
            value: stats.total_branches,
            subtitle: "Across locations",
            icon: <IconMenuBuilding />,
            bgColor: "bg-pink-100",
            iconColor: "text-primary",
        },
        {
            title: "Total Students",
            value: stats.total_students,
            subtitle: "Active enrollments",
            icon: <IconUsersGroup />,
            bgColor: "bg-blue-100",
            iconColor: "text-blue-600",
        },
        {
            title: "Total Staff",
            value: stats.total_staff,
            subtitle: "Across all campuses",
            icon: <IconUser />,
            bgColor: "bg-green-100",
            iconColor: "text-green-600",
        },
        {
            title: "Active Branches",
            value: stats.active_branches,
            subtitle: `${stats.total_branches - stats.active_branches} inactive`,
            icon: <IconUserCheck />,
            bgColor: "bg-orange-100",
            iconColor: "text-orange-600",
        },
    ];

    // Skeleton Card Component
    const SkeletonCard = () => (
        <div className="rounded-md p-5 border relative animate-pulse">
            <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-3">
                    <div className="bg-gray-200 p-3 rounded-lg w-12 h-12"></div>
                    <div>
                        <div className="h-5 bg-gray-200 rounded w-32 mb-2"></div>
                        <div className="h-3 bg-gray-200 rounded w-24"></div>
                    </div>
                </div>
                <div className="h-6 bg-gray-200 rounded w-16"></div>
            </div>
            <div className="space-y-2 mb-4">
                <div className="flex items-center gap-2">
                    <div className="h-4 w-4 bg-gray-200 rounded"></div>
                    <div className="h-4 bg-gray-200 rounded w-40"></div>
                    <div className="h-5 bg-gray-200 rounded w-20"></div>
                </div>
                <div className="flex items-center gap-2">
                    <div className="h-4 w-4 bg-gray-200 rounded"></div>
                    <div className="h-4 bg-gray-200 rounded w-32"></div>
                </div>
                <div className="flex items-center gap-2">
                    <div className="h-4 w-4 bg-gray-200 rounded"></div>
                    <div className="h-4 bg-gray-200 rounded w-48"></div>
                </div>
                <div className="flex items-center gap-2">
                    <div className="h-4 w-4 bg-gray-200 rounded"></div>
                    <div className="h-4 bg-gray-200 rounded w-56"></div>
                </div>
            </div>
            <div className="flex justify-between border-t pt-3 mb-4">
                <div className="text-center w-1/2">
                    <div className="h-3 bg-gray-200 rounded w-16 mx-auto mb-1"></div>
                    <div className="h-5 bg-gray-200 rounded w-8 mx-auto"></div>
                </div>
                <div className="text-center w-1/2 border-l">
                    <div className="h-3 bg-gray-200 rounded w-12 mx-auto mb-1"></div>
                    <div className="h-5 bg-gray-200 rounded w-8 mx-auto"></div>
                </div>
            </div>
            <div className="h-9 bg-gray-200 rounded-md w-full"></div>
        </div>
    );

    // Skeleton Dashboard Card
    const SkeletonDashboardCard = () => (
        <div className="rounded-md p-4 border animate-pulse">
            <div className="flex items-center gap-3">
                <div className="bg-gray-200 p-3 rounded-lg w-12 h-12"></div>
                <div className="flex-1">
                    <div className="h-4 bg-gray-200 rounded w-24 mb-2"></div>
                    <div className="h-6 bg-gray-200 rounded w-16 mb-1"></div>
                    <div className="h-3 bg-gray-200 rounded w-20"></div>
                </div>
            </div>
        </div>
    );

    const showSkeleton = loading && branches.length === 0;

    return (
        <>
            <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                <ul className="flex space-x-2 items-center">
                    <li>
                        <Link to="/manage_branch" className="text-primary text-lg hover:underline">
                            Manage Branch
                        </Link>
                    </li>
                    <li className="before:content-['/'] ml-2">
                        <span>Manage Branch</span>
                    </li>
                </ul>
                {hasPermission('branch.create') && (
                    <Button
                        icon={<IconPlus />}
                        iconPosition="left"
                        onClick={() => setOpen(true)}
                    >
                        Add Branch
                    </Button>
                )}
            </div>
            <div className="pt-4">
                <div className="p-4 rounded-xl shadow-md bg-white w-full max-w-full overflow-hidden">
                    {/* Mini Dashboard with Skeleton */}
                    {initialLoading ? (
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                            {[1, 2, 3, 4].map((i) => (
                                <SkeletonDashboardCard key={i} />
                            ))}
                        </div>
                    ) : (
                        <MiniDashboard data={dashboardData} />
                    )}

                    <div className="flex justify-between items-center mb-4">
                        <SearchBar
                            placeholder="Search by branch name, head or mobile..."
                            onSearch={(val) => {
                                setSearch(val);
                            }}
                            onRefresh={() => {
                                fetchBranches();
                            }}
                        />
                    </div>

                    {/* Branch Cards with Skeleton Loading */}
                    {showSkeleton ? (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-4">
                            {[1, 2, 3, 4, 5, 6].map((i) => (
                                <SkeletonCard key={i} />
                            ))}
                        </div>
                    ) : branches.length === 0 ? (
                        <div className="text-center py-8 text-gray-500">
                            No branches found. Click "Add Branch" to create one.
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
                            {branches.map((branch: any) => (
                                <div key={branch.id} className="rounded-md p-5 border relative">
                                    <div className="flex justify-between items-start mb-4">
                                        <div className="flex items-center gap-3">
                                            <div className="bg-pink-100 text-primary p-3 rounded-lg">
                                                <IconMenuBuilding />
                                            </div>
                                            <div>
                                                <h3 className="font-semibold text-lg">{branch.branch_name}</h3>
                                                <p className="text-xs text-gray-500">
                                                    GST: {branch.gst_number}
                                                </p>
                                            </div>
                                        </div>
                                        <StatusBadge
                                            initialStatus={branch.status === 0 ? "ACTIVE" : "INACTIVE"}
                                            onChange={(newStatus) => handleStatusChange(branch.id, newStatus)}

                                        />
                                    </div>
                                    <div className="space-y-2 text-sm text-gray-600 mb-4">
                                        <div className="flex items-center gap-2">
                                            <IconUser /> <span className="text-black">{branch.branch_head}</span>
                                            <Badge variant="outline" rounded>Branch Head</Badge>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <IconPhone /> <span className="text-black">{branch.branch_mobile}</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <IconMail /> <span className="text-black">{branch.branch_email || 'N/A'}</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <IconMapPin /> <span className="text-black">{branch.address || 'N/A'}</span>
                                        </div>
                                    </div>


                                    <div className="flex justify-between border-t pt-3 mb-4">
                                        <div className="text-center w-1/2">
                                            <div className="text-xs text-gray-800">STUDENTS</div>
                                            <div className="font-semibold">{branch.students_count || branch.total_students || 0}</div>
                                        </div>
                                        <div className="text-center w-1/2 border-l">
                                            <div className="text-xs text-gray-800">STAFF</div>
                                            <div className="font-semibold">{branch.staff_count || branch.total_staff || 0}</div>
                                        </div>
                                        <div className="text-center w-1/2 border-l">
                                            <div className="text-xs text-gray-800">Pending</div>
                                            <div className="font-semibold text-primary">₹ {branch.total_pending_amount || branch.total_pending_amount || 0}</div>
                                        </div>
                                        <div className="text-center w-1/2 border-l">
                                            <div className="text-xs text-gray-800">Total Revenue</div>
                                            <div className="font-semibold">₹ {branch.total_revenue_amount || branch.total_revenue_amount || 0}</div>
                                        </div>
                                    </div>
                                    {hasPermission('branch.edit') && (
                                    <button
                                        className="w-full bg-secondary hover:bg-gray-300 hover:text-black rounded-md py-2 text-sm font-medium text-white"
                                        onClick={() => {
                                            setEditData(branch);
                                            setEditOpen(true);
                                        }}
                                    >
                                        Manage Branch
                                    </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Loading more indicator for pagination */}
                    {loading && branches.length > 0 && (
                        <div className="flex justify-center py-4 mt-4">
                            <div className="animate-pulse text-gray-400 text-sm">Loading more...</div>
                        </div>
                    )}
                </div>
            </div>

            <AddBranch
                open={open}
                onClose={() => setOpen(false)}
                onSave={handleSave}
            />

            <EditBranch
                open={editOpen}
                onClose={() => {
                    setEditOpen(false);
                    setEditData(null);
                }}
                onSave={handleSave}
                data={editData}
            />
        </>
    );
};

export default ManageBranch;
