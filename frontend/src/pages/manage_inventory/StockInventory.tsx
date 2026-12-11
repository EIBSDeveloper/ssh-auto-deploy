import Button from "../../components/Buttons";
import { Link } from "react-router-dom";
import IconPlus from "../../components/Icon/IconPlus";
import { useState, useEffect, useCallback } from "react";
import AddStock from "../../modals/manage_inventory/stock_inventory/AddStock";
import Dropdown from "../../components/Dropdown";
import IconHorizontalDots from "../../components/Icon/IconHorizontalDots";
import IconTrashLines from "../../components/Icon/IconTrashLines";
import IconPencil from "../../components/Icon/IconPencil";
import IconTimeLine from "../../components/Icon/IconTimeLine";
import ViewStock from "../../modals/manage_inventory/stock_inventory/ViewStock";
import MiniDashboard from "../../components/MiniDashboard";
import Tabs from "../../components/Tabs";
import IconInStock from "../../components/Icon/IconInStock";
import IconLowStock from "../../components/Icon/IconLowStock";
import IconUser from "../../components/Icon/IconUser";
import IconBox from "../../components/Icon/IconBox";
import IconChevronLeft from "../../components/Icon/IconChevronLeft";
import IconChevronRight from "../../components/Icon/IconChevronRight";
import DeleteModal from "../../modals/DeleteModal";
import { useNavigate } from "react-router-dom";
import api from '../../api/axios';
import { toast } from 'react-toastify';
import { useAuth } from '../../hooks/useAuth';

type StockItem = {
    id: string;
    name: string;
    category: any;
    unit: any;
    quantity: number;
    cost: number;
    stock_count: number;
    min_stock: number;
    supplier: any;
    description?: string;
    category_id?: string;
    unit_id?: string;
    supplier_id?: string;
};

interface PaginationData {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    next_page_url: string | null;
    prev_page_url: string | null;
}

interface DashboardStats {
    total_materials: number;
    in_stock: number;
    low_stock: number;
    out_of_stock: number;
    total_value: string;
}

function StockInventory() {
    const navigate = useNavigate();
   const { hasPermission, hasAnyPermission, getMenuActions } = useAuth();
    // State variables
    const [stockItems, setStockItems] = useState<StockItem[]>([]);
    const [dashboardStats, setDashboardStats] = useState<DashboardStats>({
        total_materials: 0,
        in_stock: 0,
        low_stock: 0,
        out_of_stock: 0,
        total_value: "0"
    });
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
    const [categoryFilter, setCategoryFilter] = useState<string>("");
    const [statusFilter, setStatusFilter] = useState<string>("");
    const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout | null>(null);
    const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);

    // Modal states
    const [open, setOpen] = useState(false);
    const [editOpen, setEditOpen] = useState(false);
    const [editData, setEditData] = useState<any>(null);
    const [editId, setEditID] = useState<string>();
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleteRow, setDeleteRow] = useState<any>(null);
    const [viewData, setViewData] = useState(false);
    const [viewIdData, setViewIdData] = useState<StockItem | null>(null);

    const tabData = [
        { id: 'Stock', label: 'Stock', path: '/manage_inventory' },
        { id: 'Stock In / Out', label: 'Stock In / Out', path: '/manage_stock_in_out' },
        { id: 'Assets', label: 'Assets', path: '/manage_inventory_asset' },
    ];

    // Helper function to get value from object or string
    const getValue = (value: any): string => {
        if (!value) return "N/A";
        if (typeof value === 'string') return value;
        if (typeof value === 'object' && value.name) return value.name;
        if (typeof value === 'object' && value.label) return value.label;
        return "N/A";
    };

  // Get status component with tooltip for low stock
    const getStatus = (quantity: number, totalStock: number, minCount: number) => {
        const qty = Number(quantity);
        const total = Number(totalStock) || 0;
        const min = Number(minCount) || 0;

        //  Out of Stock
        if (total === 0) {
            return (
                <span className="px-2 py-1 rounded text-xs font-medium bg-red-100 text-red-600 cursor-help" title="Out of Stock - Please restock immediately">
                    ⚠️ Out of Stock
                </span>
            );
        }

        //  Critical Low Stock - when quantity is at or below min_stock
        if (total <= min) {
            return (
                <span className="px-2 py-1 rounded text-xs font-medium bg-red-100 text-red-600 cursor-help relative group" title={`⚠️ Critical Low Stock! total: ${total}, Minimum alert: ${min}`}>
                    🔴 Critical Low Stock
                    <span className="hidden group-hover:inline-block absolute -top-8 left-0 bg-gray-800 text-white text-xs rounded px-2 py-1 whitespace-nowrap z-10">
                        Current: {total} | Min Alert: {min}
                    </span>
                </span>
            );
        }

        //  In Stock
        return (
            <span className="px-2 py-1 rounded text-xs font-medium bg-green-100 text-green-600" title={`⚠️ Low Stock! min: ${min}, Total: ${total}`}>
                 In Stock
            </span>
        );
    };

    // Fetch categories for filter
    const fetchCategories = useCallback(async () => {
        try {
            const response = await api.get('/inventory/category/list');
            if (response.data.status === 200) {
                const categoryList = response.data.data.map((cat: any) => ({
                    id: cat.id?.toString(),
                    name: cat.name
                }));
                setCategories(categoryList);
            }
        } catch (error) {
            console.error("Error fetching categories:", error);
        }
    }, []);

    // Fetch stock items from API
    const fetchStockItems = useCallback(async () => {
        setLoading(true);
        try {
            const params: any = {
                page: pagination.current_page,
                per_page: perPage,
            };

            if (search) {
                params.search = search;
            }
            if (categoryFilter) {
                params.category_id = categoryFilter;
            }
            if (statusFilter) {
                params.stock_status = statusFilter;
            }

            const response = await api.get('/inventory/stock/list', { params });

            if (response.data.status === 200) {
                setStockItems(response.data.data.items);
                setDashboardStats(response.data.data.dashboard);
                setPagination({
                    current_page: response.data.data.current_page,
                    last_page: response.data.data.last_page,
                    per_page: response.data.data.per_page,
                    total: response.data.data.total,
                    next_page_url: response.data.data.next_page_url,
                    prev_page_url: response.data.data.prev_page_url
                });
            }
        } catch (error) {
            console.error("Error fetching stock items:", error);
            toast.error("Failed to fetch stock items");
        } finally {
            setLoading(false);
        }
    }, [pagination.current_page, perPage, search, categoryFilter, statusFilter]);

    useEffect(() => {
        fetchStockItems();
        fetchCategories();
    }, [fetchStockItems, fetchCategories]);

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
    const handleView = (id: string) => {
        const selectedData = stockItems.find(item => item.id === id);
        if (selectedData) {
            setViewIdData(selectedData);
            setViewData(true);
        }
    };

    // Handle save (create/update)
    const handleSave = async (data: any) => {
        try {
            if (editId) {
                await api.put(`/inventory/stock/update/${editId}`, data);
                toast.success("Stock item updated successfully");
            } else {
                await api.post('/inventory/stock/create', data);
                toast.success("Stock item created successfully");
            }
            fetchStockItems();
            setOpen(false);
            setEditOpen(false);
            setEditData(null);
            setEditID(undefined);
        } catch (error: any) {
            console.error("Error saving stock item:", error);
            toast.error(error.response?.data?.message || "Failed to save stock item");
        }
    };

    // Handle delete
    const handleDelete = async () => {
        if (!deleteRow) return;
        try {
            await api.delete(`/inventory/stock/delete/${deleteRow.id}`);
            toast.success("Stock item deleted successfully");
            fetchStockItems();
            setDeleteOpen(false);
            setDeleteRow(null);
        } catch (error: any) {
            console.error("Error deleting stock item:", error);
            toast.error(error.response?.data?.message || "Failed to delete stock item");
        }
    };

    // Skeleton Loader for Table
    const TableSkeleton = () => (
        <tr className="animate-pulse border-b">
            <td className="px-4 py-3">
                <div className="h-4 w-32 bg-gray-200 rounded mb-2"></div>
                <div className="h-3 w-24 bg-gray-200 rounded"></div>
            </td>
            <td className="px-4 py-3">
                <div className="h-4 w-20 bg-gray-200 rounded"></div>
            </td>
            <td className="px-4 py-3">
                <div className="h-4 w-20 bg-gray-200 rounded"></div>
            </td>
            <td className="px-4 py-3">
                <div className="h-4 w-16 bg-gray-200 rounded"></div>
            </td>
            <td className="px-4 py-3">
                <div className="h-4 w-28 bg-gray-200 rounded"></div>
            </td>
            <td className="px-4 py-3">
                <div className="h-5 w-20 bg-gray-200 rounded"></div>
            </td>
            <td className="px-4 py-3">
                <div className="flex gap-2">
                    <div className="w-8 h-8 bg-gray-200 rounded"></div>
                    <div className="w-8 h-8 bg-gray-200 rounded"></div>
                </div>
            </td>
        </tr>
    );

    // Dashboard Skeleton
    const DashboardSkeleton = () => (
        <div className="grid grid-cols-12 gap-4">
            {[...Array(4)].map((_, index) => (
                <div key={index} className="col-span-12 sm:col-span-6 lg:col-span-3">
                    <div className="bg-white p-4 rounded-xl shadow-md animate-pulse">
                        <div className="flex items-center justify-between">
                            <div>
                                <div className="h-3 w-20 bg-gray-200 rounded mb-2"></div>
                                <div className="h-6 w-16 bg-gray-200 rounded"></div>
                            </div>
                            <div className="w-8 h-8 bg-gray-200 rounded-full"></div>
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
                    <li>
                        <Link to="/manage_inventory" className="text-primary text-lg hover:underline">
                            Inventory Management
                        </Link>
                    </li>
                </ul>
                {hasPermission('inventory.create') && (
                <Button icon={<IconPlus />} iconPosition="left" onClick={() => setOpen(true)}>
                    Add Item
                </Button>
                )}
            </div>

            <Tabs
                tabs={tabData}
                defaultTab="Stock"
                onChange={(tabId) => {
                    const selectedTab = tabData.find(t => t.id === tabId);
                    if (selectedTab?.path) {
                        navigate(selectedTab.path);
                    }
                }}
            />

            <div className="pt-4">
                <div className="p-4 rounded-xl shadow-md bg-white w-full max-w-full overflow-hidden">
                    <div className="grid grid-cols-12">
                        <div className="col-span-12">
                            {loading ? <DashboardSkeleton /> : <MiniDashboard data={[
                                {
                                    title: "Total Items",
                                    value: dashboardStats.total_materials,
                                    icon: <IconBox className="w-5 h-5" />,
                                    bgColor: "bg-pink-100",
                                    iconColor: "text-primary",
                                },
                                {
                                    title: "In Stock",
                                    value: dashboardStats.in_stock,
                                    icon: <IconInStock className="w-5 h-5" />,
                                    bgColor: "bg-green-100",
                                    iconColor: "text-green-600",
                                },
                                {
                                    title: "Low Stock",
                                    value: dashboardStats.low_stock,
                                    icon: <IconLowStock className="w-5 h-5" />,
                                    bgColor: "bg-orange-100",
                                    iconColor: "text-orange-600",
                                },
                                {
                                    title: "Active Supplier",
                                    value: `${dashboardStats.total_value}`,
                                    icon: <IconUser className="w-5 h-5" />,
                                    bgColor: "bg-blue-100",
                                    iconColor: "text-blue-600",
                                }
                            ]} />}
                        </div>

                        {/* Search and Filters */}
                        <div className="col-span-12 mt-4 mb-4">
                            <div className="flex flex-wrap gap-4 items-center justify-between">
                                <div className="flex gap-2 flex-wrap">
                                    <select
                                        value={categoryFilter}
                                        onChange={(e) => {
                                            setCategoryFilter(e.target.value);
                                            setPagination(prev => ({ ...prev, current_page: 1 }));
                                        }}
                                        className="px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                                    >
                                        <option value="">All Categories</option>
                                        {categories.map(cat => (
                                            <option key={cat.id} value={cat.id}>{cat.name}</option>
                                        ))}
                                    </select>

                                    <select
                                        value={statusFilter}
                                        onChange={(e) => {
                                            setStatusFilter(e.target.value);
                                            setPagination(prev => ({ ...prev, current_page: 1 }));
                                        }}
                                        className="px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                                    >
                                        <option value="">All Status</option>
                                        <option value="in_stock">In Stock</option>
                                        <option value="low">Low Stock</option>
                                        <option value="out_of_stock">Out of Stock</option>
                                    </select>
                                </div>

                                <div className="relative">
                                    <input
                                        type="text"
                                        placeholder="Search items..."
                                        value={search}
                                        onChange={handleSearch}
                                        className="px-4 py-2 pl-10 border rounded-md w-64 focus:outline-none focus:ring-2 focus:ring-primary"
                                    />
                                    <svg
                                        className="absolute left-3 top-2.5 w-4 h-4 text-gray-400"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                                        />
                                    </svg>
                                </div>
                            </div>
                        </div>

                        {/* Table */}
                        <div className="col-span-12 overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Item Name / Category</th>
                                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Quantity / Unit</th>
                                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Cost (₹)</th>
                                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Total Stock</th>
                                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Supplier</th>
                                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Status</th>
                                        <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loading ? (
                                        <>
                                            <TableSkeleton />
                                            <TableSkeleton />
                                            <TableSkeleton />
                                            <TableSkeleton />
                                            <TableSkeleton />
                                        </>
                                    ) : stockItems.length === 0 ? (
                                        <tr>
                                            <td colSpan={7} className="text-center py-8 text-gray-500">
                                                No stock items found
                                            </td>
                                        </tr>
                                    ) : (
                                        stockItems.map((row) => (
                                            <tr key={row.id} className="border-b hover:bg-gray-50">
                                                <td className="px-4 py-3">
                                                    <div className="font-semibold text-sm">{row.name}</div>
                                                    <div className="text-sm text-gray-600">{getValue(row.category)}</div>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="text-sm">{row.quantity} {getValue(row.unit)}</div>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="text-sm">₹{row.cost}</div>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="text-sm">{row.stock_count}</div>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="text-sm">{getValue(row.supplier)}</div>
                                                </td>
                                                <td className="px-4 py-3">
                                                    {getStatus(row.quantity, row.stock_count, row.min_stock)}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="flex gap-2 items-center justify-center">
                                                        <Dropdown
                                                            btnClassName="cursor-pointer"
                                                            placement="bottom-end"
                                                            button={<IconHorizontalDots />}
                                                        >
                                                            <ul className="text-dark dark:text-white-dark !py-0 dark:text-white-light/90">
                                                            {hasPermission('inventory.edit') && (
                                                                <li
                                                                    className="hover:bg-rose-700 hover:text-white cursor-pointer"
                                                                    onMouseDown={(e) => {
                                                                        e.preventDefault();
                                                                        setEditData({
                                                                            id: row.id,
                                                                            item_name: row.name,
                                                                            category: row.category_id ? String(row.category_id) : "",  //  Ensure string
                                                                            unit: row.unit_id ? String(row.unit_id) : "",  //  Ensure string
                                                                            quantity: row.quantity,
                                                                            cost: row.cost,
                                                                            min_stock: row.min_stock || row.stock_count,
                                                                            threshold: row.stock_count,
                                                                            supplier_id: row.supplier_id ? String(row.supplier_id) : "",  //  Ensure string
                                                                            description: row.description
                                                                        });
                                                                        setEditOpen(true);
                                                                        setEditID(row.id);
                                                                    }}
                                                                >
                                                                    <div className="flex gap-4 items-center px-3 py-2">
                                                                        <IconPencil />
                                                                        <span className="text-base fw-semibold">Edit</span>
                                                                    </div>
                                                                </li>
                                                            )}
                                                            {hasPermission('inventory.delete') && (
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
                                                        <div className="cursor-pointer" onClick={() => handleView(row.id)}>
                                                            <IconTimeLine className="w-5 h-5" />
                                                        </div>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        {!loading && stockItems.length > 0 && (
                            <div className="col-span-12">
                                <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mt-6 pt-4 border-t">
                                    <div className="text-sm text-gray-600">
                                        Showing {((pagination.current_page - 1) * pagination.per_page) + 1} to{' '}
                                        {Math.min(pagination.current_page * pagination.per_page, pagination.total)} of{' '}
                                        {pagination.total} entries
                                        <select
                                            value={perPage}
                                            onChange={handlePerPageChange}
                                            className="ml-3 px-2 py-1 border rounded-md text-sm"
                                        >
                                            <option value={10}>10</option>
                                            <option value={25}>25</option>
                                            <option value={50}>50</option>
                                            <option value={100}>100</option>
                                        </select>
                                    </div>
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => handlePageChange(pagination.current_page - 1)}
                                            disabled={pagination.current_page === 1}
                                            className="w-8 h-8 flex items-center justify-center border rounded-full disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
                                        >
                                            <IconChevronLeft className="w-4 h-4" />
                                        </button>
                                        <div className="flex gap-1">
                                            {(() => {
                                                const pages = [];
                                                const maxVisible = 5;
                                                let startPage = Math.max(1, pagination.current_page - Math.floor(maxVisible / 2));
                                                let endPage = Math.min(pagination.last_page, startPage + maxVisible - 1);

                                                if (endPage - startPage + 1 < maxVisible) {
                                                    startPage = Math.max(1, endPage - maxVisible + 1);
                                                }

                                                for (let i = startPage; i <= endPage; i++) {
                                                    pages.push(i);
                                                }

                                                return pages.map((pageNum) => (
                                                    <button
                                                        key={pageNum}
                                                        onClick={() => handlePageChange(pageNum)}
                                                        className={`w-8 h-8 flex items-center justify-center border rounded-full transition-colors ${
                                                            pagination.current_page === pageNum
                                                                ? 'bg-primary text-white border-primary'
                                                                : 'hover:bg-gray-50'
                                                        }`}
                                                    >
                                                        {pageNum}
                                                    </button>
                                                ));
                                            })()}
                                        </div>
                                        <button
                                            onClick={() => handlePageChange(pagination.current_page + 1)}
                                            disabled={pagination.current_page === pagination.last_page}
                                            className="w-8 h-8 flex items-center justify-center border rounded-full hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            <IconChevronRight className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Modals */}
            <AddStock
                open={open}
                onClose={() => setOpen(false)}
                onSave={handleSave}
            />

            <AddStock
                open={editOpen}
                onClose={() => {
                    setEditOpen(false);
                    setEditData(null);
                    setEditID(undefined);
                }}
                onSave={handleSave}
                initialData={editData}
                isEdit={true}
            />

            <ViewStock
                open={viewData}
                onClose={() => setViewData(false)}
                onSave={handleSave}
                data={viewIdData}
            />

            <DeleteModal
                open={deleteOpen}
                title="Delete Stock Item"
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

export default StockInventory;
