import { ReactNode, useMemo, useState, useEffect } from 'react';
import Swal from 'sweetalert2';
import { productApi } from '../api/productApi';
import StatsOverview, { StatCardData } from '../components/StatsOverview';
import Toolbar from '../components/Toolbar';
import IconFilter from '../components/Icon/IconFilter';
import IconEye from '../components/Icon/IconEye';
import DynamicTable from '../components/DynamicTable';
import IconInstagram from '../components/Icon/IconInstagram';
import IconGlobe from '../components/Icon/IconGlobe';
import IconWhatsapp from '../components/Icon/IconWhatsapp';
import AddProductPanel from '../offcanvas/inventory/AddProduct';
import ConfirmationModal from '../components/ConfirmationModal';
import bangles from "../assets/images/product/bracelet.png";
import earnings from "../assets/images/product/earnings.png";
import pendant from "../assets/images/product/pendant.png";
import necklace from "../assets/images/product/diamond_necklace.png";
import ring from "../assets/images/product/ring.png";
import ViewInventory from '../offcanvas/inventory/ViewInventory';
import { Product, createLedgerFromOrders } from '../utils/product';
import Switch from '../components/Switch';
import Dropdown from '../components/Dropdown';
import StockUpdateModal from '../modal/StockUpdateModal';
import IconHorizontalDots from '../components/Icon/IconHorizontalDots';
import IconPulse from '../components/Icon/IconPulse';
import IconEdit from '../components/Icon/IconEdit';
import StockLogModal from '../modal/StockLogModal';
import OrderLogModal from '../modal/OrderLogmodal';
import IconPin from '../components/Icon/IconPin';
import QueryBuilderBar from '../components/QueryBuilderBar';
import { usePinnedRecords } from '../hooks/usePinnedRecords';
import {
    QueryFieldDef,
    QueryFilterState,
    createInitialQueryState,
    discoverDynamicFields,
    evaluateQueryFilter,
    isQueryActive,
} from '../utils/queryFilter';

export type FilterOption = {
    label: string;
    value: string;
};
type TabItem = {
    label: string;
    value: string;
    icon?: ReactNode;
    count?: number;
};
type Status = 'In Stock' | 'Low Stock' | 'Out of Stock';


// ── Icons ──────────────────────────────────────────────────────────────────
const InstagramIcon = () => (
    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-pink-100 text-pink-600">
        <IconInstagram />
    </span>
);
const WebIcon = () => (
    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-100 text-blue-600">
        <IconGlobe />
    </span>
);
const WhatsappIcon = () => (
    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
        <IconWhatsapp />
    </span>
);

const channelIconMap = {
    instagram: InstagramIcon,
    web: WebIcon,
    whatsapp: WhatsappIcon,
};

const statusStyles: Record<Status, string> = {
    'In Stock': 'bg-emerald-50 text-emerald-700',
    'Low Stock': 'bg-amber-50 text-amber-700',
    'Out of Stock': 'bg-rose-50 text-rose-700',
};

const StatusBadge = ({ status }: { status: Status }) => (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[status]}`}>
        {status}
    </span>
);

const COLORS = {
    cream: "#FBF6ED",
    card: "#FFFFFF",
    line: "#ECE2D2",
    ink: "#3B2F28",
    sub: "#9C8C7C",
    burgundy: "#7A2E1D",
    gold: "#C9974A",
    goldSoft: "#F6E9D2",
};


const INVENTORY_QUERY_FIELDS: QueryFieldDef[] = [
    { key: 'name', label: 'Product Name', type: 'text', group: 'Product Details' },
    { key: 'sku', label: 'SKU Code', type: 'text', group: 'Product Details' },
    { key: 'category', label: 'Category', type: 'text', group: 'Product Details' },
    { key: 'productType', label: 'Product Type', type: 'select', group: 'Product Details', options: ['Single Product', 'Variation Product'] },
    { key: 'price', label: 'Price (₹)', type: 'number', group: 'Pricing & Stock' },
    { key: 'totalStock', label: 'Total Available Stock', type: 'number', group: 'Pricing & Stock' },
    { key: 'stockStatus', label: 'Stock Status', type: 'select', group: 'Pricing & Stock', options: ['In Stock', 'Low Stock', 'Out of Stock'] },
    { key: 'status', label: 'Listing Status', type: 'select', group: 'Product Details', options: ['Active', 'Inactive'] },
    { key: 'stock.instagram', label: 'Instagram Stock', type: 'number', group: 'Channel Stock' },
    { key: 'stock.web', label: 'Website Stock', type: 'number', group: 'Channel Stock' },
    { key: 'stock.whatsapp', label: 'WhatsApp Stock', type: 'number', group: 'Channel Stock' },
    { key: 'variants.sku', label: 'Variant SKU', type: 'array', group: 'Variants' },
    { key: 'variants.color', label: 'Variant Color', type: 'array', group: 'Variants' },
];

const Inventory = () => {
    const [searchTerm, setSearchTerm] = useState('');
    const [productType, setProductType] = useState<FilterOption | null>(null);
    const [category, setCategory] = useState<FilterOption | null>(null);
    const [channel, setChannel] = useState<FilterOption | null>(null);
    const [openAddProduct, setOpenAddProduct] = useState(false);
    const [editProduct, setEditProduct] = useState<any>(null);
    const [stockModalOpen, setStockModalOpen] = useState(false);
    const [mode, setMode] = useState<"add" | "edit" | "view">("add");
    const [deleteItem, setDeleteItem] = useState<Product | null>(null);
    const [viewOpen, setViewOpen] = useState(false);
    const [viewProduct, setViewProduct] = useState<Product | null>(null);
    const [stockStatus, setStockStatus] = useState<FilterOption | null>(null);
    const [selectedRecords, setSelectedRecords] = useState<Product[]>([]);
    const [showOnlySelected, setShowOnlySelected] = useState(false);
    const [status, setStatus] = useState<FilterOption | null>(null);
    const [stockLogModalOpen, setStockLogModalOpen] = useState(false);
    const [orderLogModalOpen, setOrderLogModalOpen] = useState(false);
    const [products, setProducts] = useState<Product[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [queryFilter, setQueryFilter] = useState<QueryFilterState>(() =>
        createInitialQueryState(INVENTORY_QUERY_FIELDS)
    );

    const {
        pinnedIds,
        pinnedCount,
        showPinnedOnly,
        setShowPinnedOnly,
        handlePinnedChange,
        isPinned,
        pinSelected,
        unpinSelected,
        clearAllPins,
    } = usePinnedRecords<Product>({
        storageKey: 'shas_pinned_inventory',
        getId: (row) => String(row.id ?? ''),
        labelSingular: 'product',
        labelPlural: 'products',
    });

    const dynamicQueryFields = useMemo(
        () => discoverDynamicFields(products, INVENTORY_QUERY_FIELDS),
        [products]
    );

    useEffect(() => {
        const fetchProducts = async () => {
            try {
                const res = await productApi.getAllProducts();
                if (res.success) {
                    const mapped = res.data.map((p: any) => {
                        const pOrders = p.orders || [];
                        const pLedger = createLedgerFromOrders(pOrders, p.balance_qty);

                        return {
                            id: p.id,
                            name: p.name,
                            image: p.image_url || bangles,
                            sku: p.sku || 'N/A',
                            category: p.category || 'Uncategorized',
                            price: Number(p.price) || 0,
                            totalStock: p.balance_qty,
                            breakdown: [
                                { label: 'IG', value: p.ig_qty, color: 'text-pink-600' },
                                { label: 'Web', value: p.web_qty, color: 'text-blue-600' },
                                { label: 'WA', value: p.wa_qty, color: 'text-emerald-600' },
                            ],
                            channels: ['instagram', 'web', 'whatsapp'],
                            stockStatus: p.balance_qty > 10 ? 'In Stock' : (p.balance_qty > 0 ? 'Low Stock' : 'Out of Stock'),
                            status: p.is_active ? 'Active' : 'Inactive',
                            variant: p.type === 'variable' || (p.variants && p.variants.length > 0) ? 'variable' : 'single',
                            productType: p.type === 'variable' || (p.variants && p.variants.length > 0) ? 'Variation Product' : 'Single Product',
                            variants: (p.variants || []).map((v: any) => {
                                const vOrders = v.orders || [];
                                return {
                                    ...v,
                                    image: v.image_url || null,
                                    status: v.is_active ? 'Active' : 'Inactive',
                                    stock: { instagram: v.ig_qty || 0, web: v.web_qty || 0, whatsapp: v.wa_qty || 0 },
                                    stockStatus: (v.balance_qty || 0) > 10 ? 'In Stock' : ((v.balance_qty || 0) > 0 ? 'Low Stock' : 'Out of Stock'),
                                    orders: vOrders,
                                    ledger: createLedgerFromOrders(vOrders, v.balance_qty || 0),
                                };
                            }),
                            stock: { instagram: p.ig_qty, web: p.web_qty, whatsapp: p.wa_qty },
                            ledger: pLedger,
                            orders: pOrders
                        };
                    });
                    setProducts(mapped);
                }
            } catch (err) {
                console.error("Failed to fetch products", err);
            } finally {
                setIsLoading(false);
            }
        };
        fetchProducts();
    }, []);

    const CATEGORY_OPTIONS = Array.from(new Set(products.map((p) => p.category))).map((c) => ({
        label: c,
        value: c,
    }));


    const confirmDelete = () => {
        if (!deleteItem) return;
        setProducts((prev) => prev.filter((c) => c.id !== deleteItem.id));
        setDeleteItem(null);
        showMessage('Product deleted successfully.');
    };

    const iconBtn: React.CSSProperties = {
        width: 32, height: 32, borderRadius: 8, border: `1px solid ${COLORS.line}`,
        background: "#fff", color: COLORS.ink, display: "flex", alignItems: "center",
        justifyContent: "center", cursor: "pointer",
    };

    const columns = useMemo(() => [
        {
            accessor: 'product',
            title: 'Product',
            sortable: true,
            render: (product: Product) => (
                <div className="flex items-center gap-3">
                    <img
                        src={product.image}
                        className="h-8 w-8 rounded-lg object-cover"
                    />
                    <span className="font-medium text-slate-800">
                        {product.name}
                    </span>
                </div>
            ),
        },
        {
            accessor: 'sku',
            title: 'SKU',
            sortable: true,
        },
        {
            accessor: 'category',
            title: 'Category',
        },
        {
            accessor: 'price',
            title: 'Price',
            render: (p: Product) => (
                <span className="font-medium">
                    ₹ {p.price.toLocaleString('en-IN')}
                </span>
            ),
        },
        {
            accessor: 'stock',
            title: 'Stock',
            render: (p: Product) => (
                <div>
                    <div className="font-bold">{p.totalStock}</div>
                    <div className="flex gap-2 text-xs">
                        {p.breakdown.map((b) => (
                            <span key={b.label} className={b.color}>
                                {b.label}:{b.value}
                            </span>
                        ))}
                    </div>
                </div>
            ),
        },
        {
            accessor: 'channels',
            title: 'Channels',
            render: (p: Product) => (
                <div className="flex gap-2">
                    {p.channels.map((ch) => {
                        const Icon = channelIconMap[ch];
                        return <Icon key={ch} />;
                    })}
                </div>
            ),
        },
        {
            accessor: 'stockstatus',
            title: 'Stock Status',
            render: (p: Product) => <StatusBadge status={p.stockStatus} />,
        },
        {
            accessor: "status",
            title: "Status",
            render: (row: Product) => (
                <div onClick={(e) => e.stopPropagation()}>
                    <Switch
                        checked={row.status === "Active"}
                        onChange={() => toggleStatus(row.id)}
                    />
                </div>
            ),
        },
        {
            accessor: 'actions',
            title: 'Actions',
            render: (p: Product) => (
                <div className="flex justify-end gap-2">
                    {/* <button style={iconBtn} onClick={() => {
                        setMode("edit");
                        setEditProduct(p);
                        setOpenAddProduct(true);
                    }}>
                        <IconPencilPaper />
                    </button> */}
                    <Dropdown
                        button={
                            <div style={iconBtn}>
                                <IconHorizontalDots />
                            </div>
                        }
                        placement="bottom-end"
                    >
                        <div className="w-52 rounded-md border bg-white shadow-md">
                            <button
                                onClick={() => {
                                    setMode("view");
                                    setViewProduct(p);
                                    setViewOpen(true);
                                }}
                                className='flex items-center justify-start gap-2 text-black w-full px-3 py-2 text-left hover:bg-orange-100'
                            >
                                <IconEye />
                                View Product
                            </button>
                            <button
                                onClick={() => {
                                    setSelectedRecords([p]);
                                    setStockModalOpen(true);
                                }}
                                className='flex items-center justify-start gap-2 text-black w-full px-3 py-2 text-left hover:bg-orange-100'
                            >
                                <IconEdit />
                                Stock Update
                            </button>
                            <button
                                onClick={() => {
                                    setSelectedRecords([p]);
                                    setStockLogModalOpen(true);
                                }}
                                className='flex items-center justify-start gap-2 text-black w-full px-3 py-2 text-left hover:bg-orange-100'
                            >
                                <IconPulse />
                                Stock Log
                            </button>
                            <button
                                onClick={() => {
                                    setSelectedRecords([p]);
                                    setOrderLogModalOpen(true);
                                }}
                                className='flex items-center justify-start gap-2 text-black w-full px-3 py-2 text-left hover:bg-orange-100'
                            >
                                <IconPulse />
                                Order Log
                            </button>
                        </div>
                    </Dropdown >
                </div >
            ),
        },
    ], [products]);

    // Stats derived dynamically from product data
    const stats: StatCardData[] = useMemo(() => {
        const inStock = products.filter((p) => p.stockStatus === 'In Stock').length;
        const lowStock = products.filter((p) => p.stockStatus === 'Low Stock').length;
        const outOfStock = products.filter((p) => p.stockStatus === 'Out of Stock').length;
        const stockValue = products.reduce((sum, p) => {
            return sum + (p.price * (p.totalStock ?? 0));
        }, 0);

        const formattedStockValue = new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            maximumFractionDigits: 0,
        }).format(stockValue);
        const totalProduct = products.length;

        return [
            { label: 'IN STOCK', value: inStock, subtitle: 'products', color: 'green' },
            { label: 'LOW STOCK', value: lowStock, subtitle: 'products', color: 'yellow' },
            { label: 'OUT OF STOCK', value: outOfStock, subtitle: 'products', color: 'red' },
            { label: 'STOCK VALUE', value: formattedStockValue, subtitle: 'products', color: 'blue' },
            { label: 'TOTAL PRODUCT', value: totalProduct, subtitle: 'products', color: 'purple' },
        ];
    }, [products]);

    const showMessage = (msg = '', type = 'success') => {
        const toast: any = Swal.mixin({
            toast: true,
            position: 'top',
            showConfirmButton: false,
            timer: 3000,
            customClass: { container: 'toast' },
        });
        toast.fire({
            icon: type,
            title: msg,
            padding: '10px 20px',
        });
    };

    const toggleStatus = async (id: string | number) => {
        const product = products.find((p) => String(p.id) === String(id));
        if (!product) return;

        const newStatusStr = product.status === "Active" ? "Inactive" : "Active";
        const newIsActive = newStatusStr === "Active";

        // Optimistic update
        setProducts(prev =>
            prev.map(c =>
                String(c.id) === String(id)
                    ? { ...c, status: newStatusStr }
                    : c
            )
        );

        try {
            await productApi.updateStock(id, { is_active: newIsActive });
            showMessage('Product status updated successfully.');
        } catch (err) {
            // Revert on error
            setProducts(prev =>
                prev.map(c =>
                    String(c.id) === String(id)
                        ? { ...c, status: product.status }
                        : c
                )
            );
            showMessage('Failed to update status.', 'error');
        }
    };

    const filteredProducts = useMemo(() => {
        const queryActive = isQueryActive(queryFilter);
        const base = showOnlySelected
            ? products.filter(p => selectedRecords.some(r => r.id === p.id))
            : products;
        return base.filter((p) => {
            if (showPinnedOnly && !isPinned(p)) {
                return false;
            }
            if (queryActive && !evaluateQueryFilter(p, queryFilter, dynamicQueryFields, isPinned)) {
                return false;
            }

            const searchLower = searchTerm.toLowerCase();
            const matchesSearch =
                !searchTerm ||
                (p.name && p.name.toLowerCase().includes(searchLower)) ||
                (p.sku && p.sku.toLowerCase().includes(searchLower)) ||
                (p.variants && p.variants.some((v: any) => 
                    (v.color && v.color.toLowerCase().includes(searchLower)) ||
                    (v.sku && v.sku.toLowerCase().includes(searchLower))
                ));

            const matchesProductType =
                !productType || p.variant === productType.value;

            const matchesCategory =
                !category || p.category === category.value;

            const matchesChannel =
                !channel ||
                p.channels.includes(
                    channel.value as Product["channels"][number]
                );

            const matchesStatus =
                !status || p.status === status.value;

            const matchesStockStatus =
                !stockStatus || p.stockStatus === stockStatus.value;

            return (
                matchesSearch &&
                matchesProductType &&
                matchesCategory &&
                matchesChannel &&
                matchesStatus &&
                matchesStockStatus
            );
        });
    }, [
        products,
        showOnlySelected,
        selectedRecords,
        searchTerm,
        productType,
        category,
        channel,
        status,
        stockStatus,
        showPinnedOnly,
        isPinned,
        queryFilter,
        dynamicQueryFields,
    ]);
    const handleExport = (type: 'selected' | 'all' = 'selected') => {
        let recordsToExport: Product[] = [];
        let exportName = 'inventory';

        if (type === 'all') {
            recordsToExport = products;
            exportName = 'full_inventory';
        } else {
            if (selectedRecords.length > 0) {
                recordsToExport = selectedRecords;
                exportName = 'selected_inventory';
            } else {
                recordsToExport = filteredProducts;
                exportName = 'filtered_inventory';
            }
        }

        if (recordsToExport.length === 0) {
            Swal.fire({
                icon: 'warning',
                title: 'No Data to Export',
                text: 'There are no products available to export.',
                confirmButtonColor: '#7A2E1D',
            });
            return;
        }

        const headers = [
            'ID',
            'Product Name',
            'SKU',
            'Variant / Color',
            'Category',
            'Price (INR)',
            'Total Stock',
            'Instagram Stock',
            'Website Stock',
            'WhatsApp Stock',
            'Stock Status',
            'Status',
        ];

        const rows: string[][] = [];

        recordsToExport.forEach((product) => {
            const igStock = product.stock?.instagram ?? (product.breakdown?.find(b => b.label === 'IG')?.value || 0);
            const webStock = product.stock?.web ?? (product.breakdown?.find(b => b.label === 'Web')?.value || 0);
            const waStock = product.stock?.whatsapp ?? (product.breakdown?.find(b => b.label === 'WA')?.value || 0);

            // Main product row
            rows.push([
                String(product.id ?? ''),
                product.name ?? '',
                product.sku ?? 'N/A',
                product.variant === 'variable' ? 'Parent Product' : 'Single',
                product.category ?? '',
                String(product.price ?? 0),
                String(product.totalStock ?? 0),
                String(igStock),
                String(webStock),
                String(waStock),
                product.stockStatus ?? '',
                product.status ?? '',
            ]);

            // If product has variants, add rows for each variant
            if (product.variant === 'variable' && product.variants && product.variants.length > 0) {
                product.variants.forEach((v) => {
                    const vIgStock = v.stock?.instagram ?? 0;
                    const vWebStock = v.stock?.web ?? 0;
                    const vWaStock = v.stock?.whatsapp ?? 0;
                    const vTotalStock = vIgStock + vWebStock + vWaStock;

                    rows.push([
                        String(v.id ?? ''),
                        `${product.name} - ${v.color || 'Variant'}`,
                        v.sku || product.sku || 'N/A',
                        v.color || 'Variant',
                        product.category ?? '',
                        String(v.price || product.price || 0),
                        String(vTotalStock),
                        String(vIgStock),
                        String(vWebStock),
                        String(vWaStock),
                        v.stockStatus || '',
                        v.status || product.status || '',
                    ]);
                });
            }
        });

        const escapeCsv = (str: string) => {
            if (str.includes(',') || str.includes('"') || str.includes('\n')) {
                return `"${str.replace(/"/g, '""')}"`;
            }
            return str;
        };

        const csvContent =
            '\uFEFF' +
            [headers.map(escapeCsv).join(','), ...rows.map((row) => row.map(escapeCsv).join(','))].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        const today = new Date().toISOString().split('T')[0];
        link.setAttribute('href', url);
        link.setAttribute('download', `${exportName}_export_${today}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        Swal.fire({
            icon: 'success',
            title: 'Export Successful',
            text: `Exported ${recordsToExport.length} product(s) to CSV file successfully!`,
            timer: 2000,
            showConfirmButton: false,
        });
    };

    return (
        <>
            <div className="space-y-4">
                <StatsOverview stats={stats} columns={5} isLoading={isLoading} />
                <QueryBuilderBar
                    records={products}
                    baseFields={INVENTORY_QUERY_FIELDS}
                    value={queryFilter}
                    onChange={setQueryFilter}
                    pinnedCount={pinnedCount}
                    showPinnedOnly={showPinnedOnly}
                    onTogglePinnedOnly={() => setShowPinnedOnly((prev) => !prev)}
                    onClearAllPins={clearAllPins}
                    presetStorageKey="shas_saved_queries_inventory"
                    totalCount={products.length}
                    filteredCount={filteredProducts.length}
                    entityLabel="products"
                />
                <Toolbar
                    search={{
                        value: searchTerm,
                        onChange: setSearchTerm,
                        placeholder: 'Search products...',
                    }}
                    filterIcon={<IconFilter className='text-[#461901] fill-[#461901]' />}
                    filters={[
                        {
                            key: 'productType',
                            placeholder: 'All Product Types',
                            value: productType,
                            onChange: setProductType,
                            options: [
                                { label: 'Single Product', value: 'single' },
                                { label: 'Variation Product', value: 'variable' },
                            ],
                        },
                        {
                            key: 'category',
                            placeholder: 'All Categories',
                            value: category,
                            onChange: setCategory,
                            options: CATEGORY_OPTIONS,
                        },
                        {
                            key: 'channel',
                            placeholder: 'All Channels',
                            value: channel,
                            onChange: setChannel,
                            options: [
                                { label: 'Instagram', value: 'instagram' },
                                { label: 'Website', value: 'web' },
                                { label: 'WhatsApp', value: 'whatsapp' },
                            ],
                        },
                        {
                            key: 'stockStatus',
                            placeholder: 'All Stock',
                            value: stockStatus,
                            onChange: setStockStatus,
                            options: [
                                { label: 'In Stock', value: 'In Stock' },
                                { label: 'Low Stock', value: 'Low Stock' },
                                { label: 'Out of Stock', value: 'Out of Stock' },
                            ],
                        },
                        {
                            key: 'status',
                            placeholder: 'All Status',
                            value: status,
                            onChange: setStatus,
                            options: [
                                { label: 'Active', value: 'Active' },
                                { label: 'Inactive', value: 'Inactive' },
                            ],
                        }
                    ]}
                    action={
                        <>
                            <Dropdown
                                button={
                                    <span>
                                        Actions ({selectedRecords.length})
                                    </span>
                                }
                                btnClassName="px-3 py-2 rounded-md bg-primary text-white text-sm"
                                placement="bottom-end"
                            >
                                <div className="w-56 rounded-md border bg-white shadow-md py-1">
                                    <button
                                        className="w-full px-3 py-2 text-left hover:bg-orange-100 text-sm text-gray-800"
                                        onClick={() => handleExport('selected')}
                                    >
                                        {selectedRecords.length > 0
                                            ? `Export Selected (${selectedRecords.length})`
                                            : `Export Current View (${filteredProducts.length})`}
                                    </button>
                                    <button
                                        className="w-full px-3 py-2 text-left hover:bg-orange-100 text-sm text-gray-800"
                                        onClick={() => handleExport('all')}
                                    >
                                        Export All Products ({products.length})
                                    </button>
                                    <hr className="my-1 border-gray-200" />
                                    <button
                                        className="w-full px-3 py-2 text-left hover:bg-orange-100 text-sm text-orange-900"
                                        onClick={() => {
                                            setStockModalOpen(true);
                                        }}
                                    >
                                        Stock Update
                                    </button>
                                    {selectedRecords.length > 0 && (
                                        <>
                                            <hr className="my-1 border-gray-200" />
                                            <button
                                                type="button"
                                                className="w-full px-3 py-2 text-left hover:bg-amber-50 text-sm text-amber-900 font-medium flex items-center gap-2 cursor-pointer"
                                                onClick={() => pinSelected(selectedRecords)}
                                            >
                                                <IconPin className="w-3.5 h-3.5 text-amber-600" fill={true} />
                                                Pin Selected ({selectedRecords.length})
                                            </button>
                                            <button
                                                type="button"
                                                className="w-full px-3 py-2 text-left hover:bg-gray-50 text-sm text-gray-700 font-medium flex items-center gap-2 cursor-pointer"
                                                onClick={() => unpinSelected(selectedRecords)}
                                            >
                                                <IconPin className="w-3.5 h-3.5 text-gray-400" />
                                                Unpin Selected ({selectedRecords.length})
                                            </button>
                                        </>
                                    )}
                                </div>
                            </Dropdown>
                        </>
                    } />
                <DynamicTable
                    data={filteredProducts}
                    columns={columns}
                    enableCheckbox={true}
                    enablePin={true}
                    pinnedIds={pinnedIds}
                    onPinnedChange={handlePinnedChange}
                    pinStorageKey="shas_pinned_inventory"
                    idAccessor="id"
                    height={600}
                    selectedRecords={selectedRecords}
                    onSelectedRecordsChange={setSelectedRecords}
                    isLoading={isLoading}
                />
            </div >
            <AddProductPanel
                open={openAddProduct}
                setOpen={setOpenAddProduct}
                mode={mode}
                editData={editProduct}
            />

            {
                viewProduct && (
                    <ViewInventory
                        isOpen={viewOpen}
                        onClose={() => setViewOpen(false)}
                        product={viewProduct}
                        setMode={setMode}
                        setEditProduct={setEditProduct}
                        setOpenAddProduct={setOpenAddProduct}
                    />
                )
            }

            <StockLogModal
                open={stockLogModalOpen}
                onClose={() => setStockLogModalOpen(false)}
                products={selectedRecords}
            />

            <OrderLogModal
                open={orderLogModalOpen}
                onClose={() => setOrderLogModalOpen(false)}
                products={selectedRecords}
            />

            <StockUpdateModal
                open={stockModalOpen}
                onClose={() => setStockModalOpen(false)}
                products={selectedRecords}
                onSubmit={async ({ singles, variants }) => {
                    try {
                        for (const [id, stock] of Object.entries(singles)) {
                            await productApi.updateStock(id, {
                                ig_qty: stock.instagram,
                                wa_qty: stock.whatsapp
                            });
                        }
                        for (const [parentId, variantObj] of Object.entries(variants)) {
                            for (const [varId, stock] of Object.entries(variantObj)) {
                                await productApi.updateStock(varId, {
                                    ig_qty: stock.instagram,
                                    wa_qty: stock.whatsapp
                                });
                            }
                        }
                        
                        // Refetch products after update
                        const res = await productApi.getAllProducts();
                        if (res.success) {
                            const mapped = res.data.map((p: any) => {
                                const pOrders = p.orders || [];
                                const pLedger = createLedgerFromOrders(pOrders, p.balance_qty);

                                return {
                                    id: p.id,
                                    name: p.name,
                                    image: p.image_url || bangles,
                                    sku: p.sku || 'N/A',
                                    category: p.category || 'Uncategorized',
                                    price: Number(p.price) || 0,
                                    totalStock: p.balance_qty,
                                    breakdown: [
                                        { label: 'IG', value: p.ig_qty, color: 'text-pink-600' },
                                        { label: 'Web', value: p.web_qty, color: 'text-blue-600' },
                                        { label: 'WA', value: p.wa_qty, color: 'text-emerald-600' },
                                    ],
                                    channels: ['instagram', 'web', 'whatsapp'],
                                    stockStatus: p.balance_qty > 10 ? 'In Stock' : (p.balance_qty > 0 ? 'Low Stock' : 'Out of Stock'),
                                    status: p.is_active ? 'Active' : 'Inactive',
                                    variant: p.type === 'variable' || (p.variants && p.variants.length > 0) ? 'variable' : 'single',
                                    productType: p.type === 'variable' || (p.variants && p.variants.length > 0) ? 'Variation Product' : 'Single Product',
                                    variants: (p.variants || []).map((v: any) => {
                                        const vOrders = v.orders || [];
                                        return {
                                            ...v,
                                            image: v.image_url || null,
                                            status: v.is_active ? 'Active' : 'Inactive',
                                            stock: { instagram: v.ig_qty || 0, web: v.web_qty || 0, whatsapp: v.wa_qty || 0 },
                                            stockStatus: (v.balance_qty || 0) > 10 ? 'In Stock' : ((v.balance_qty || 0) > 0 ? 'Low Stock' : 'Out of Stock'),
                                            orders: vOrders,
                                            ledger: createLedgerFromOrders(vOrders, v.balance_qty || 0),
                                        };
                                    }),
                                    stock: { instagram: p.ig_qty, web: p.web_qty, whatsapp: p.wa_qty },
                                    ledger: pLedger,
                                    orders: pOrders
                                };
                            });
                            setProducts(mapped);
                            showMessage('Stock updated successfully.');
                        }
                    } catch (e) {
                        console.error('Failed to update stock', e);
                        showMessage('Failed to update stock.', 'error');
                    }
                    
                    setSelectedRecords([]);
                }}
            />

            <ConfirmationModal
                isOpen={!!deleteItem}
                onClose={() => setDeleteItem(null)}
                onConfirm={confirmDelete}
                type="danger"
                title="Delete Product"
                message={
                    deleteItem && (
                        <div className="flex items-center justify-center gap-2">

                            <span>
                                Are you sure you want to delete this Brand{" "}
                                <b>"{deleteItem.name}"</b>?
                            </span>
                        </div>
                    )
                }
                confirmText="Delete"
            />

        </>
    );
};

export default Inventory;