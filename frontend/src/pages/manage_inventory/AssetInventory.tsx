import { Link } from "react-router-dom";
import Button from "../../components/Buttons";
import IconPlus from "../../components/Icon/IconPlus";
import { useState, useEffect, useCallback } from "react";
import Tabs from "../../components/Tabs";
import { useNavigate } from "react-router-dom";
import AddAssets from "../../modals/manage_inventory/asset_inventory/AddAssets";
import Dropdown from "../../components/Dropdown";
import Badge from "../../components/Badge";
import IconCaretDown from "../../components/Icon/IconCaretDown";
import IconPencil from "../../components/Icon/IconPencil";
import IconTrashLines from "../../components/Icon/IconTrashLines";
import IconHorizontalDots from "../../components/Icon/IconHorizontalDots";
import EditAssets from "../../modals/manage_inventory/asset_inventory/EditAssets";
import DeleteModal from "../../modals/DeleteModal";
import IconAssign from "../../components/Icon/IconAssign";
import AssignAsset from "../../modals/manage_inventory/asset_inventory/AssignAsset";
import IconEye from "../../components/Icon/IconEye";
import IconBox from "../../components/Icon/IconBox";
import IconTrash from "../../components/Icon/IconTrash";
import IconSettings from "../../components/Icon/IconSettings";
import IconClock from "../../components/Icon/IconClock";
import MaintenanceLog from "../../modals/manage_inventory/asset_inventory/MaintenanceLog";
import IconTimeLine from "../../components/Icon/IconTimeLine";
import ViewAsset from "../../modals/manage_inventory/asset_inventory/ViewAsset";
import IconChevronLeft from "../../components/Icon/IconChevronLeft";
import IconChevronRight from "../../components/Icon/IconChevronRight";
import IconDollarSign from "../../components/Icon/IconDollarSign"; // Add this if you have it, or use any icon
import api from '../../api/axios';
import { toast } from 'react-toastify';
import { useAuth } from '../../hooks/useAuth';

// Status mapping: 0-Working, 1-UnderMaintenance, 2-Deleted, 3-Scrapped
type StatusType = "Working" | "UnderMaintenance" | "Scrapped";

interface AssetRow {
    id: string;
    asset_name: string;
    category: string;
    room: string;
    room_id?: string;
    purchase_date: string;
    status: number;
    status_text: string;
    purchase_value: number;
    warranty?: string;
    description?: string;
    assigned_to?: string;
}

interface PaginationData {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    next_page_url: string | null;
    prev_page_url: string | null;
}

interface SummaryData {
    total_purchase_value: number;
    scrapped_purchase_value: number;
    active_purchase_value: number;
    status_counts: {
        total: number;
        working: number;
        under_maintenance: number;
        scrapped: number;
    };
}

function AssetInventory() {
    const navigate = useNavigate();
    const { hasPermission, hasAnyPermission, getMenuActions } = useAuth();
    // State variables
    const [assets, setAssets] = useState<AssetRow[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [perPage, setPerPage] = useState(25);
    const [pagination, setPagination] = useState<PaginationData>({
        current_page: 1,
        last_page: 1,
        per_page: 25,
        total: 0,
        next_page_url: null,
        prev_page_url: null
    });
    const [statusFilter, setStatusFilter] = useState<string>("");
    const [categoryFilter, setCategoryFilter] = useState<string>("");
    const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout | null>(null);
    const [categories, setCategories] = useState<string[]>([]);
    const [summaryData, setSummaryData] = useState<SummaryData>({
        total_purchase_value: 0,
        scrapped_purchase_value: 0,
        active_purchase_value: 0,
        status_counts: {
            total: 0,
            working: 0,
            under_maintenance: 0,
            scrapped: 0
        }
    });

    // Modal states
    const [open, setOpen] = useState(false);
    const [viewData, setViewData] = useState(false);
    const [MaintenanceLogModel, setMaintenanceLogModel] = useState(false);
    const [viewMaintenanceLog, setViewMaintenanceLog] = useState<AssetRow | null>(null);
    const [viewIdData, setViewIdData] = useState<AssetRow | null>(null);
    const [editOpen, setEditOpen] = useState(false);
    const [editData, setEditData] = useState<any>(null);
    const [editId, setEditID] = useState<string>();
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleteRow, setDeleteRow] = useState<any>(null);
    const [viewAssetData, setviewAssetData] = useState<any>(null);
    const [viewAsset, setViewAsset] = useState(false);

    const tabData = [
        { id: 'Stock', label: 'Stock', path: '/manage_inventory' },
        { id: 'Stock In / Out', label: 'Stock In / Out', path: '/manage_stock_in_out' },
        { id: 'Assets', label: 'Assets', path: '/manage_inventory_asset' },
    ];

    const statusColors: Record<string, "success" | "warning" | "danger" | "info"> = {
        Working: "success",
        UnderMaintenance: "warning",
        Scrapped: "danger",
    };

    const statusList = ["Working", "UnderMaintenance", "Scrapped"];

    // Convert status number to text
    const getStatusText = (status: number): string => {
        switch (status) {
            case 0: return "Working";
            case 1: return "UnderMaintenance";
            case 3: return "Scrapped";
            default: return "Unknown";
        }
    };

    // Dashboard stats
    const workingCount = assets.filter(item => item.status === 0).length;
    const underMaintenanceCount = assets.filter(item => item.status === 1).length;
    const scrappedCount = assets.filter(item => item.status === 3).length;

    //  Calculate total purchase value (excluding scrapped assets)
    const totalPurchaseValue = assets
        .filter(item => item.status !== 3)
        .reduce((sum, item) => sum + (item.purchase_value || 0), 0);

    //  Format currency
    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }).format(value);
    };

    // Fetch categories from assets
    useEffect(() => {
        const uniqueCategories = [...new Set(assets.map(asset => asset.category).filter(Boolean))];
        setCategories(uniqueCategories);
    }, [assets]);

    // Fetch assets from API
    const fetchAssets = useCallback(async () => {
        setLoading(true);
        try {
            const params: any = {
                page: pagination.current_page,
                per_page: perPage,
            };

            if (search) {
                params.search = search;
            }
            if (statusFilter) {
                params.status = statusFilter;
            }
            if (categoryFilter) {
                params.category = categoryFilter;
            }

            const response = await api.get('/assets/list', { params });

            if (response.data.status === 200) {
                const formattedItems = response.data.data.items.map((item: any) => ({
                    ...item,
                    status_text: getStatusText(item.status),
                    room: item.room || item.room_name || "N/A",
                    purchase_value: item.purchase_value || 0
                }));
                setAssets(formattedItems);
                setPagination({
                    current_page: response.data.data.current_page,
                    last_page: response.data.data.last_page,
                    per_page: response.data.data.per_page,
                    total: response.data.data.total,
                    next_page_url: response.data.data.next_page_url,
                    prev_page_url: response.data.data.prev_page_url
                });

                if (response.data.data.summary) {
                    setSummaryData(response.data.data.summary);
                }
            }
        } catch (error) {
            console.error("Error fetching assets:", error);
            toast.error("Failed to fetch assets");
        } finally {
            setLoading(false);
        }
    }, [pagination.current_page, perPage, search, statusFilter, categoryFilter]);

    useEffect(() => {
        fetchAssets();
    }, [fetchAssets]);

    // Handle search with debounce
    const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setSearch(value);
        setPagination(prev => ({ ...prev, current_page: 1 }));

        if (searchTimeout) {
            clearTimeout(searchTimeout);
        }

        const timeout = setTimeout(() => {}, 500);
        setSearchTimeout(timeout);
    };

    // Handle page change
    const handlePageChange = (page: number) => {
        setPagination(prev => ({ ...prev, current_page: page }));
    };

    // Handle per page change
    const handlePerPageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const newPerPage = Number(e.target.value);
        setPerPage(newPerPage);
        setPagination(prev => ({ ...prev, current_page: 1, per_page: newPerPage }));
    };

    // Handle view details
    const handelView = (id: string) => {
        const selectedData = assets.find(item => item.id === id);
        if (selectedData) {
            setViewIdData(selectedData);
            setViewData(true);
        }
    };

    // Handle view maintenance log
    const handelViewMaintenanceLog = (id: string) => {
        const selectedData = assets.find(item => item.id === id);
        if (selectedData) {
            setMaintenanceLogModel(true);
            setViewMaintenanceLog(selectedData);
        }
    };

    // Handle status change
    const handleStatusChange = async (id: string, status: string) => {
        const asset = assets.find(item => item.id === id);
        if (asset?.status === 3) {
            toast.warning("Cannot change status of a scrapped asset");
            return;
        }

        let statusValue = 0;
        if (status === "Working") statusValue = 0;
        else if (status === "UnderMaintenance") statusValue = 1;
        else if (status === "Scrapped") statusValue = 3;

        if (statusValue === 3) {
            const confirmScrap = window.confirm(
                `Are you sure you want to mark "${asset?.asset_name}" as Scrapped?\n\nThis action will prevent any further status changes.`
            );
            if (!confirmScrap) {
                return;
            }
        }

        try {
            await api.put(`/assets/update/${id}`, { status: statusValue });
            toast.success(`Status updated to ${status}`);
            fetchAssets();
        } catch (error) {
            console.error("Error updating status:", error);
            toast.error("Failed to update status");
        }
    };

    const handleAssignAsset = async (assignedData: any) => {
        try {
            await fetchAssets();
            setViewData(false);
            setViewIdData(null);
        } catch (error: any) {
            console.error("Error refreshing assets:", error);
            toast.error("Failed to refresh asset list");
        }
    };

    // Handle save (create/update)
    const handleSave = async (data: any) => {
        try {
            if (editId) {
                await api.put(`/assets/update/${editId}`, data);
                toast.success("Asset updated successfully");
            } else {
                await api.post('/assets/create', data);
                toast.success("Asset created successfully");
            }
            fetchAssets();
            setOpen(false);
            setEditOpen(false);
            setEditData(null);
            setEditID(undefined);
        } catch (error: any) {
            console.error("Error saving asset:", error);
            toast.error(error.response?.data?.message || "Failed to save asset");
        }
    };

    // Handle delete
    const handleDelete = async () => {
        if (!deleteRow) return;
        try {
            await api.delete(`/assets/delete/${deleteRow.id}`);
            toast.success("Asset deleted successfully");
            fetchAssets();
            setDeleteOpen(false);
            setDeleteRow(null);
        } catch (error: any) {
            console.error("Error deleting asset:", error);
            toast.error(error.response?.data?.message || "Failed to delete asset");
        }
    };

    // Table Skeleton Loader
    const TableSkeleton = () => (
        <tr className="animate-pulse border-b">
            <td className="px-4 py-3"><div className="h-4 w-32 bg-gray-200 rounded"></div></td>
            <td className="px-4 py-3"><div className="h-4 w-24 bg-gray-200 rounded"></div></td>
            <td className="px-4 py-3"><div className="h-4 w-20 bg-gray-200 rounded"></div></td>
            <td className="px-4 py-3"><div className="h-4 w-28 bg-gray-200 rounded"></div></td>
            <td className="px-4 py-3"><div className="h-5 w-24 bg-gray-200 rounded"></div></td>
            <td className="px-4 py-3"><div className="flex gap-2 justify-center"><div className="w-8 h-8 bg-gray-200 rounded"></div><div className="w-8 h-8 bg-gray-200 rounded"></div><div className="w-8 h-8 bg-gray-200 rounded"></div></div></td>
        </tr>
    );

    // Dashboard Cards - Inline (5 cards in a row)
    const DashboardCards = () => {
        const cards = [
            {
                title: "Total Assets",
                value: pagination.total || assets.length,
                icon: <IconBox className="w-5 h-5 md:w-6 md:h-6" />,
                bgColor: "bg-pink-100",
                iconColor: "text-primary",
            },
            {
                title: "Total Value",
                value: formatCurrency(totalPurchaseValue),
                icon: <IconDollarSign className="w-5 h-5 md:w-6 md:h-6" />,
                bgColor: "bg-green-100",
                iconColor: "text-green-600",
            },
            {
                title: "Working",
                value: workingCount,
                icon: <IconSettings className="w-5 h-5 md:w-6 md:h-6" />,
                bgColor: "bg-green-100",
                iconColor: "text-green-600",
            },
            {
                title: "Under Maintenance",
                value: underMaintenanceCount,
                icon: <IconClock className="w-5 h-5 md:w-6 md:h-6" />,
                bgColor: "bg-red-100",
                iconColor: "text-red-600",
            },
            {
                title: "Scrapped",
                value: scrappedCount,
                icon: <IconTrash className="w-5 h-5 md:w-6 md:h-6" />,
                bgColor: "bg-blue-100",
                iconColor: "text-blue-600",
            }
        ];

        return (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 md:gap-4">
                {cards.map((item, index) => (
                    <div
                        key={index}
                        className="p-3 md:p-4 rounded-xl bg-white border hover:shadow-md transition-shadow duration-200 flex items-start gap-3 md:gap-4"
                    >
                        {/* Icon */}
                        <div
                            className={`p-2 md:p-3 rounded-lg ${item.bgColor} ${item.iconColor} flex items-center justify-center shrink-0`}
                        >
                            {item.icon}
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                            <div className="text-xs md:text-sm text-gray-600 dark:text-gray-400 truncate">
                                {item.title}
                            </div>
                            <div className="text-base md:text-xl font-semibold text-gray-800 dark:text-white truncate">
                                {item.value}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        );
    };

    // Dashboard Skeleton
    const DashboardSkeleton = () => (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 md:gap-4">
            {[...Array(5)].map((_, index) => (
                <div key={index} className="p-3 md:p-4 rounded-xl bg-white border animate-pulse">
                    <div className="flex items-start gap-3 md:gap-4">
                        <div className="w-8 h-8 md:w-10 md:h-10 bg-gray-200 rounded-lg"></div>
                        <div className="flex-1">
                            <div className="h-3 w-16 bg-gray-200 rounded mb-2"></div>
                            <div className="h-5 w-12 bg-gray-200 rounded"></div>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );

    return (
        <>
            <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                <ul className="flex space-x-2 items-center">
                    <li><Link to="/manage_inventory" className="text-primary text-lg hover:underline">Inventory Management</Link></li>
                </ul>
                 {hasPermission('inventory.create') && (
                <Button icon={<IconPlus />} iconPosition="left" onClick={() => setOpen(true)}>Add Asset</Button>
                 )}
            </div>

            <Tabs tabs={tabData} defaultTab="Assets" onChange={(tabId) => {
                const selectedTab = tabData.find(t => t.id === tabId);
                if (selectedTab?.path) navigate(selectedTab.path);
            }} />

            <div className="pt-4">
                <div className="p-4 rounded-xl shadow-md bg-white w-full max-w-full overflow-hidden">
                    <div className="grid grid-cols-12">
                        <div className="col-span-12">
                            {loading ? <DashboardSkeleton /> : <DashboardCards />}
                        </div>

                        {/* Search and Filters */}
                        <div className="col-span-12 mt-4 mb-4">
                            <div className="flex flex-wrap gap-4 items-center justify-between">
                                <div className="flex gap-2 flex-wrap">
                                    <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPagination(prev => ({ ...prev, current_page: 1 })); }} className="px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary">
                                        <option value="">All Status</option>
                                        <option value="Working">Working</option>
                                        <option value="UnderMaintenance">Under Maintenance</option>
                                        <option value="Scrapped">Scrapped</option>
                                    </select>

                                    <select value={categoryFilter} onChange={(e) => { setCategoryFilter(e.target.value); setPagination(prev => ({ ...prev, current_page: 1 })); }} className="px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary">
                                        <option value="">All Categories</option>
                                        {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                                    </select>
                                </div>

                                <div className="relative">
                                    <input type="text" placeholder="Search assets..." value={search} onChange={handleSearch} className="px-4 py-2 pl-10 border rounded-md w-64 focus:outline-none focus:ring-2 focus:ring-primary" />
                                    <svg className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                                </div>
                            </div>
                        </div>

                        {/* Table */}
                        <div className="col-span-12 overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Asset Name</th>
                                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Category</th>
                                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Room</th>
                                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Purchase Date</th>
                                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Status</th>
                                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loading ? (
                                        <><TableSkeleton /><TableSkeleton /><TableSkeleton /><TableSkeleton /><TableSkeleton /></>
                                    ) : assets.length === 0 ? (
                                        <tr><td colSpan={6} className="text-center py-8 text-gray-500">No assets found</td></tr>
                                    ) : (
                                        assets.map((row) => {
                                            const isScrapped = row.status === 3;
                                            return (
                                                <tr key={row.id} className={`border-b hover:bg-gray-50 ${isScrapped ? 'opacity-75 bg-gray-50' : ''}`}>
                                                    <td className="px-4 py-3"><div className="font-semibold text-sm">{row.asset_name}</div></td>
                                                    <td className="px-4 py-3"><div className="text-sm">{row.category}</div></td>
                                                    <td className="px-4 py-3"><div className="text-sm">{row.room}</div></td>
                                                    <td className="px-4 py-3"><div className="text-sm">{row.purchase_date}</div></td>
                                                    <td className="px-4 py-3">
                                                        {isScrapped ? (
                                                            <Badge color={statusColors[row.status_text]} variant="outline" className="text-xs" rounded>
                                                                {row.status_text === "UnderMaintenance" ? "Under Maintenance" : row.status_text}
                                                            </Badge>
                                                        ) : (
                                                            <Dropdown
                                                                btnClassName="cursor-pointer"
                                                                placement="bottom-end"
                                                                button={
                                                                    <Badge color={statusColors[row.status_text]} variant="outline" className="text-xs flex items-center gap-1 cursor-pointer" rounded>
                                                                        {row.status_text === "UnderMaintenance" ? "Under Maintenance" : row.status_text}
                                                                        <IconCaretDown />
                                                                    </Badge>
                                                                }
                                                            >
                                                                <ul className="text-dark !py-0 text-xs">
                                                                    {statusList.map((item) => (
                                                                        <li
                                                                            key={item}
                                                                            className="cursor-pointer px-2 py-1 hover:bg-gray-100"
                                                                            onMouseDown={(e) => {
                                                                                e.preventDefault();
                                                                                handleStatusChange(row.id, item);
                                                                            }}
                                                                        >
                                                                            <Badge color={statusColors[item]} variant="outline" className="text-xs w-full justify-start" rounded>
                                                                                {item === "UnderMaintenance" ? "Under Maintenance" : item}
                                                                            </Badge>
                                                                        </li>
                                                                    ))}
                                                                </ul>
                                                            </Dropdown>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <div className="flex gap-2 items-center justify-center">
                                                            <Dropdown btnClassName="cursor-pointer" placement="bottom-end" button={<IconHorizontalDots />}>
                                                                <ul className="text-dark dark:text-white-dark !py-0 dark:text-white-light/90">
                                                                    {hasPermission('inventory.view') && (
                                                                        <li className="hover:bg-rose-700 hover:text-white cursor-pointer" onMouseDown={(e) => { e.preventDefault(); setviewAssetData(row); setViewAsset(true); }}>
                                                                            <div className="flex gap-4 items-center px-3 py-2"><IconEye /><span className="text-base fw-semibold">View</span></div>
                                                                        </li>
                                                                    )}
                                                                    {!isScrapped && hasPermission('inventory.edit') && (
                                                                        <li className="hover:bg-rose-700 hover:text-white cursor-pointer" onMouseDown={(e) => { e.preventDefault(); setEditData(row); setEditOpen(true); setEditID(row.id); }}>
                                                                            <div className="flex gap-4 items-center px-3 py-2"><IconPencil /><span className="text-base fw-semibold">Edit</span></div>
                                                                        </li>
                                                                    )}
                                                                    {hasPermission('inventory.delete') && (
                                                                    <li className="hover:bg-rose-700 hover:text-white cursor-pointer" onMouseDown={(e) => { e.preventDefault(); setDeleteRow(row); setDeleteOpen(true); }}>
                                                                        <div className="flex gap-4 items-center px-3 py-2"><IconTrashLines /><span className="text-base fw-semibold">Delete</span></div>
                                                                    </li>
                                                                    )}
                                                                </ul>
                                                            </Dropdown>
                                                            <div className={`cursor-pointer ${isScrapped ? 'opacity-50 cursor-not-allowed' : ''}`} onClick={() => !isScrapped && handelView(row.id)}>
                                                                <IconAssign className="w-5 h-5" />
                                                            </div>
                                                            <div className="cursor-pointer" onClick={() => handelViewMaintenanceLog(row.id)}><IconTimeLine className="w-5 h-5" /></div>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        {!loading && assets.length > 0 && (
                            <div className="col-span-12">
                                <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mt-6 pt-4 border-t">
                                    <div className="text-sm text-gray-600">
                                        Showing {((pagination.current_page - 1) * pagination.per_page) + 1} to {Math.min(pagination.current_page * pagination.per_page, pagination.total)} of {pagination.total} entries
                                        <select value={perPage} onChange={handlePerPageChange} className="ml-3 px-2 py-1 border rounded-md text-sm">
                                            <option value={10}>10</option><option value={25}>25</option><option value={50}>50</option><option value={100}>100</option>
                                        </select>
                                    </div>
                                    <div className="flex gap-2">
                                        <button onClick={() => handlePageChange(pagination.current_page - 1)} disabled={pagination.current_page === 1} className="w-8 h-8 flex items-center justify-center border rounded-full disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"><IconChevronLeft className="w-4 h-4" /></button>
                                        <div className="flex gap-1">
                                            {(() => {
                                                const pages = []; const maxVisible = 5;
                                                let startPage = Math.max(1, pagination.current_page - Math.floor(maxVisible / 2));
                                                let endPage = Math.min(pagination.last_page, startPage + maxVisible - 1);
                                                if (endPage - startPage + 1 < maxVisible) startPage = Math.max(1, endPage - maxVisible + 1);
                                                for (let i = startPage; i <= endPage; i++) pages.push(i);
                                                return pages.map((pageNum) => (
                                                    <button key={pageNum} onClick={() => handlePageChange(pageNum)} className={`w-8 h-8 flex items-center justify-center border rounded-full transition-colors ${pagination.current_page === pageNum ? 'bg-primary text-white border-primary' : 'hover:bg-gray-50'}`}>{pageNum}</button>
                                                ));
                                            })()}
                                        </div>
                                        <button onClick={() => handlePageChange(pagination.current_page + 1)} disabled={pagination.current_page === pagination.last_page} className="w-8 h-8 flex items-center justify-center border rounded-full hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"><IconChevronRight className="w-4 h-4" /></button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Modals */}
            <AddAssets open={open} onClose={() => setOpen(false)} onSave={handleSave} />
            <EditAssets open={editOpen} onClose={() => { setEditOpen(false); setEditData(null); setEditID(undefined); }} onSave={handleSave} data={editData} id={editId} />
            <AssignAsset open={viewData} onClose={() => {
                setViewData(false);
                setViewIdData(null);
            }}  onSave={handleAssignAsset} data={viewIdData} />
            <ViewAsset
                open={viewAsset}
                onClose={() => {
                    setViewAsset(false);
                    setviewAssetData(null);
                }}
                onSave={handleSave}
                data={viewAssetData}
                id={viewAssetData?.id}
            />
            <MaintenanceLog open={MaintenanceLogModel} onClose={() => setMaintenanceLogModel(false)} onSave={handleSave} data={viewMaintenanceLog} />
            <DeleteModal open={deleteOpen} title="Delete Asset" message={`Are you sure you want to delete ${deleteRow?.asset_name}?`} onClose={() => { setDeleteOpen(false); setDeleteRow(null); }} onConfirm={handleDelete} />
        </>
    );
}

export default AssetInventory;
