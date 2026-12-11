import { ReactNode, useMemo, useState, useEffect } from 'react';
import Shipment, { StatCardData } from '../components/Shipment';
import IconClock from '../components/Icon/IconClock';
import IconBox from '../components/Icon/IconBox';
import DynamicTable from '../components/DynamicTable';
import Toolbar from '../components/Toolbar';
import IconTruck from '../components/Icon/IconTruck';
import IconLink from '../components/Icon/IconLink';
import IconCopy from '../components/Icon/IconCopy';
import IconEye from '../components/Icon/IconEye';
import IconChecks from '../components/Icon/IconChecks';
import IconFilter from '../components/Icon/IconFilter';
import IconPin from '../components/Icon/IconPin';
import IconRefresh from '../components/Icon/IconRefresh';
import IconPrinter from '../components/Icon/IconPrinter';
import ViewShipment from '../offcanvas/shipment/ViewShipment';
import Dropdown from '../components/Dropdown';
import { shipmentApi, ShipmentData } from '../api/shipmentApi';
import { indiaPostApi } from '../api/indiaPostApi';
import Swal from 'sweetalert2';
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

const SHIPMENT_QUERY_FIELDS: QueryFieldDef[] = [
    { key: 'shipmentid', label: 'Shipment ID', type: 'text', group: 'Shipment & AWB' },
    { key: 'orderNo', label: 'Order No', type: 'text', group: 'Shipment & AWB' },
    { key: 'tracking', label: 'Transit ID / AWB Barcode', type: 'text', group: 'Shipment & AWB' },
    { key: 'status', label: 'Shipment Status', type: 'select', group: 'Shipment & AWB', options: ['AWAITING PICKUP', 'IN TRANSIT', 'OUT FOR DELIVERY', 'DELIVERED', 'PENDING', 'CANCELLED'] },
    { key: 'courier', label: 'Courier Service', type: 'select', group: 'Shipment & AWB', options: ['India Speed Post', 'India Normal Post'] },
    { key: 'article_type', label: 'India Post Article Type', type: 'select', group: 'India Post Booking', options: ['SP_INLAND_DOC', 'SP_INLAND_PARCEL', 'BUSINESS_PARCEL', '24_SPEEDPOST_DOC', '48_SPEEDPOST_DOC', '24_SPP_PARSPL'] },
    { key: 'india_post_booking.status', label: 'India Post Sync Status', type: 'select', group: 'India Post Booking', options: ['LABEL_GENERATED', 'AWAITING_POSTAL_CONFIRMATION', 'POSTALLY_CONFIRMED', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED', 'VALIDATION_FAILED'] },
    { key: 'india_post_booking.batch_id', label: 'India Post Batch ID', type: 'text', group: 'India Post Booking' },
    { key: 'india_post_booking.final_amount', label: 'Postal Tariff (₹)', type: 'number', group: 'India Post Booking' },
    { key: 'customer', label: 'Customer Name', type: 'text', group: 'Destination & Order' },
    { key: 'customer_phone', label: 'Customer Phone', type: 'text', group: 'Destination & Order' },
    { key: 'city', label: 'Destination City', type: 'text', group: 'Destination & Order' },
    { key: 'state', label: 'Destination State', type: 'text', group: 'Destination & Order' },
    { key: 'pincode', label: 'Destination Pincode', type: 'text', group: 'Destination & Order' },
    { key: 'address', label: 'Shipping Address', type: 'text', group: 'Destination & Order' },
    { key: 'payment_method', label: 'Payment Method', type: 'select', group: 'Destination & Order', options: ['Prepaid', 'COD'] },
    { key: 'total_amount', label: 'Order Amount (₹)', type: 'number', group: 'Destination & Order' },
    { key: 'weight', label: 'Weight (kg)', type: 'number', group: 'Shipment & AWB' },
    { key: 'items.product_name', label: 'Product Name', type: 'array', group: 'Destination & Order' },
];

/* ── Legacy fallback removed; renders actual database shipments cleanly ── */
const STATUS_STYLE: Record<string, string> = {
    'IN TRANSIT': 'bg-amber-50 text-amber-700 border-amber-200',
    'DELIVERED': 'bg-emerald-50 text-emerald-700 border-emerald-200',
    'OUT FOR DELIVERY': 'bg-blue-50 text-blue-700 border-blue-200',
    'AWAITING PICKUP': 'bg-purple-50 text-purple-700 border-purple-200',
    'PENDING': 'bg-slate-100 text-slate-600 border-slate-200',
    'CANCELLED': 'bg-rose-50 text-rose-700 border-rose-200',
};

const Pill = ({ cls, children }: { cls: string; children: ReactNode }) => (
    <span className={`inline-block text-[10px] font-extrabold px-2.5 py-1 rounded-full border uppercase tracking-wider ${cls}`}>
        {children}
    </span>
);

/* ── Main Shipments Page ─────────────────────────────────── */
const ManageShipment = () => {
    const [statusFilter, setStatusFilter] = useState('All');
    const [userFilter, setUserFilter] = useState('All');
    const [productFilter, setProductFilter] = useState('All');
    const [courierFilter, setCourierFilter] = useState('All');
    const [dateRange, setDateRange] = useState<any>([]);
    const [search, setSearch] = useState('');
    const [openView, setOpenView] = useState(false);
    const [selectedShipment, setSelectedShipment] = useState<any>(null);
    const [selectedShipments, setSelectedShipments] = useState<any[]>([]);
    const [shipments, setShipments] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [copiedAwb, setCopiedAwb] = useState<string | null>(null);
    const [queryFilter, setQueryFilter] = useState<QueryFilterState>(() =>
        createInitialQueryState(SHIPMENT_QUERY_FIELDS)
    );

    const {
        pinnedIds: pinnedShipmentIds,
        pinnedCount,
        showPinnedOnly,
        setShowPinnedOnly,
        handlePinnedChange: handlePinnedShipmentIdsChange,
        isPinned: isPinnedShipment,
        pinSelected: handleBulkPinShipments,
        unpinSelected: handleBulkUnpinShipments,
        clearAllPins: clearAllShipmentPins,
    } = usePinnedRecords<any>({
        storageKey: 'shas_pinned_shipments',
        getId: (s) => String(s.id ?? s.shipmentid ?? s.shipment_no ?? ''),
        labelSingular: 'shipment',
        labelPlural: 'shipments',
    });

    const dynamicQueryFields = useMemo(
        () => discoverDynamicFields(shipments, SHIPMENT_QUERY_FIELDS),
        [shipments]
    );

    const fetchShipments = async () => {
        try {
            setIsLoading(true);
            const res = await shipmentApi.getAllShipments();
            if (res.success && Array.isArray(res.data)) {
                const mapped = res.data.map((s: ShipmentData & { india_post_booking?: any }) => ({
                    ...s,
                    shipmentid: s.shipment_no,
                    orderNo: s.order_no,
                    customer: s.customer_name,
                    courier: s.courier_name || 'India Normal Post',
                    article_type: s.india_post_booking?.article_type || '',
                    tracking: s.awb_code || '-',
                    delivery: s.estimated_delivery || '3-4 Days',
                    address: s.shipping_address || 'Address on file',
                    phones: s.customer_phone ? [s.customer_phone] : [],
                    orderDate: s.shipped_at ? new Date(s.shipped_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : 'Recent',
                }));
                setShipments(mapped);
            } else {
                setShipments([]);
            }
        } catch (err) {
            console.error('Failed to load shipments:', err);
            setShipments([]);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchShipments();

        const handleUpdate = () => fetchShipments();
        window.addEventListener('shipmentsUpdated', handleUpdate);
        window.addEventListener('ordersUpdated', handleUpdate);

        return () => {
            window.removeEventListener('shipmentsUpdated', handleUpdate);
            window.removeEventListener('ordersUpdated', handleUpdate);
        };
    }, []);

    const [syncingAll, setSyncingAll] = useState(false);

    const handleSyncAllWithIndiaPost = async () => {
        setSyncingAll(true);
        Swal.fire({
            title: 'Syncing with India Post...',
            text: 'Fetching latest delivery scan events from Department of Posts...',
            allowOutsideClick: false,
            didOpen: () => Swal.showLoading(),
        });

        try {
            const res = await shipmentApi.syncAllShipments();
            if (res.success) {
                await fetchShipments();
                Swal.fire({
                    icon: 'success',
                    title: 'India Post Statuses Synced!',
                    text: res.message || 'All in-transit shipments updated.',
                    confirmButtonColor: '#990000',
                });
            }
        } catch (err: any) {
            console.error(err);
            Swal.fire({
                icon: 'error',
                title: 'Sync Failed',
                text: err.response?.data?.message || 'Could not sync with India Post.',
            });
        } finally {
            setSyncingAll(false);
        }
    };

    // Copy raw AWB number (Transit ID)
    const copyAwbNumber = (awb: string) => {
        if (!awb || awb === '-') return;
        navigator.clipboard.writeText(awb);
        setCopiedAwb(awb);
        setTimeout(() => setCopiedAwb(null), 2000);
        Swal.fire({
            icon: 'success',
            title: 'Transit ID Copied!',
            text: awb,
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 2000,
        });
    };

    // Copy Full Tracking URL for Link action icon
    const copyTrackingLink = (s: any) => {
        const awb = s.tracking || s.awb_code;
        if (awb && awb !== '-') {
            navigator.clipboard.writeText(awb);
        }
        const officialUrl = 'https://www.indiapost.gov.in';
        const url = (s.tracking_url && !s.tracking_url.includes('parcelsapp'))
            ? s.tracking_url
            : officialUrl;

        Swal.fire({
            icon: 'success',
            title: 'Consignment Copied!',
            text: `AWB ${awb} copied. Opening official India Post tracking portal...`,
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 2500,
        });
        window.open(url, '_blank');
    };

    // User options dynamically built from shipments
    const userOptions = useMemo(() => {
        const users = Array.from(new Set(shipments.map((s) => s.customer || s.customer_name).filter(Boolean)));
        return [
            { label: 'All Users', value: 'All' },
            ...users.map((u) => ({ label: u, value: u }))
        ];
    }, [shipments]);

    // Product options dynamically built from shipments
    const productOptions = useMemo(() => {
        const prods = new Set<string>();
        shipments.forEach((s) => {
            if (s.product_name) prods.add(s.product_name);
            if (Array.isArray(s.items)) {
                s.items.forEach((it: any) => {
                    const pName = it.product_name || it.product || it.name;
                    if (pName) prods.add(pName);
                });
            }
        });
        return [
            { label: 'All Products', value: 'All' },
            ...Array.from(prods).map((p) => ({ label: p, value: p }))
        ];
    }, [shipments]);

    // Status filter options
    const statusOptions = useMemo(() => [
        { label: 'All Status', value: 'All' },
        { label: 'Awaiting Pickup', value: 'AWAITING PICKUP' },
        { label: 'In Transit', value: 'IN TRANSIT' },
        { label: 'Out for Delivery', value: 'OUT FOR DELIVERY' },
        { label: 'Delivered', value: 'DELIVERED' },
    ], []);

    // Courier filter options
    const courierOptions = useMemo(() => [
        { label: 'All Couriers', value: 'All' },
        { label: 'India Speed Post', value: 'India Speed Post' },
        { label: 'India Normal Post', value: 'India Normal Post' },
    ], []);

    // Export Shipments to CSV (Excel compatible)
    const handleExportShipments = (type: 'selected' | 'all' = 'selected') => {
        let recordsToExport: any[] = [];
        let exportName = 'shipments';

        if (type === 'all') {
            recordsToExport = shipments;
            exportName = 'all_shipments';
        } else {
            if (selectedShipments.length > 0) {
                recordsToExport = selectedShipments;
                exportName = 'selected_shipments';
            } else {
                recordsToExport = filtered;
                exportName = 'filtered_shipments';
            }
        }

        if (recordsToExport.length === 0) {
            Swal.fire({
                icon: 'warning',
                title: 'No Data to Export',
                text: 'There are no shipments available to export.',
                confirmButtonColor: '#461901',
            });
            return;
        }

        const headers = [
            'Shipment ID',
            'Order No',
            'Customer Name',
            'Phone',
            'Courier Partner',
            'Transit ID (AWB)',
            'Est. Delivery',
            'Status',
            'Shipping Address',
            'City',
            'State',
            'Pincode',
            'Items',
            'Total Amount (₹)',
            'Payment Method',
            'Dispatched Date',
        ];

        const rows: string[][] = recordsToExport.map((s: any) => {
            const shipId = String(s.shipmentid || s.shipment_no || s.id || '');
            const orderNo = String(s.orderNo || s.order_no || '');
            const customer = s.customer || s.customer_name || '';
            const phone = Array.isArray(s.phones) && s.phones.length > 0
                ? s.phones.join(' / ')
                : (s.customer_phone || '');
            const courier = s.courier || s.courier_name || 'India Post';
            const awb = s.tracking || s.awb_code || '';
            const estDelivery = s.delivery || s.estimated_delivery || '';
            const status = s.status || 'IN TRANSIT';
            const address = s.address || s.shipping_address || '';
            const city = s.city || '';
            const state = s.state || '';
            const pincode = s.pincode || '';

            let itemStr = '';
            if (Array.isArray(s.items) && s.items.length > 0) {
                itemStr = s.items.map((i: any) => {
                    const pName = i.product || i.product_name || i.name || 'Item';
                    const qty = i.qty || 1;
                    return `${pName} (${qty})`;
                }).join('; ');
            } else if (s.product_name) {
                itemStr = `${s.product_name} (${s.qty || 1})`;
            }

            const totalAmount = s.total_amount || s.amount || s.total || 0;
            const paymentMethod = s.payment_method || 'Prepaid';
            const dispatchDate = s.orderDate || s.shipped_at || '';

            return [
                shipId,
                orderNo,
                customer,
                phone,
                courier,
                awb,
                estDelivery,
                status,
                address,
                city,
                state,
                pincode,
                itemStr,
                String(totalAmount),
                paymentMethod,
                dispatchDate,
            ];
        });

        const escapeCsv = (str: string) => {
            if (!str) return '""';
            const val = String(str);
            if (val.includes(',') || val.includes('"') || val.includes('\n')) {
                return `"${val.replace(/"/g, '""')}"`;
            }
            return val;
        };

        const csvContent =
            '\uFEFF' +
            [headers.map(escapeCsv).join(','), ...rows.map((row) => row.map(escapeCsv).join(','))].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        const today = new Date().toISOString().split('T')[0];
        link.setAttribute('href', url);
        link.setAttribute('download', `${exportName}_${today}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        Swal.fire({
            icon: 'success',
            title: 'Shipments Exported!',
            text: `Successfully exported ${recordsToExport.length} shipment(s) to CSV.`,
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 2500,
        });
    };

    const handleExportIndiaPostCssCsv = () => {
        const recordsToExport = selectedShipments.length > 0 ? selectedShipments : shipments;
        if (recordsToExport.length === 0) {
            Swal.fire({
                icon: 'warning',
                title: 'No Data to Export',
                text: 'There are no shipments to export for India Post CSSP.',
                confirmButtonColor: '#990000',
            });
            return;
        }

        // India Post CSSP Bulk Booking Upload Header Standard
        const headers = [
            'Article Number',
            'Service Type',
            'Sender Name',
            'Sender Address',
            'Sender City',
            'Sender State',
            'Sender Pincode',
            'Sender Mobile',
            'Addressee Name',
            'Addressee Address',
            'Addressee City',
            'Addressee State',
            'Addressee Pincode',
            'Addressee Mobile',
            'Weight (gms)',
            'Content Description',
            'Declared Value (INR)',
            'COD Amount (INR)',
        ];

        const escapeCsv = (str: any) => {
            if (!str && str !== 0) return '""';
            const val = String(str);
            if (val.includes(',') || val.includes('"') || val.includes('\n')) {
                return `"${val.replace(/"/g, '""')}"`;
            }
            return val;
        };

        const rows: string[][] = recordsToExport.map((s: any) => {
            const awb = s.tracking || s.awb_code || '';
            const serviceType = (s.courier || s.courier_name || '').toLowerCase().includes('speed') ? 'Speed Post' : 'Business Parcel';
            const senderName = "Sha's Jewellery";
            const senderAddress = "No. 12, Gold Souk Bazaar, North Usman Road";
            const senderCity = "Chennai";
            const senderState = "Tamil Nadu";
            const senderPincode = "600017";
            const senderMobile = "9840012345";

            const addresseeName = s.customer || s.customer_name || 'Customer';
            const addresseeAddress = s.address || s.shipping_address || 'Address not provided';
            const addresseeCity = s.city || 'City';
            const addresseeState = s.state || 'State';
            const addresseePincode = s.pincode || '600001';
            const addresseeMobile = Array.isArray(s.phones) && s.phones.length > 0
                ? s.phones[0].replace(/\D/g, '').slice(-10)
                : (s.customer_phone ? String(s.customer_phone).replace(/\D/g, '').slice(-10) : '9999999999');

            const weightGms = 250;
            const content = 'Precious Jewellery Items';
            const declaredValue = s.total_amount || s.amount || 2500;
            const codAmount = s.payment_method === 'COD' ? declaredValue : 0;

            return [
                awb,
                serviceType,
                senderName,
                senderAddress,
                senderCity,
                senderState,
                senderPincode,
                senderMobile,
                addresseeName,
                addresseeAddress,
                addresseeCity,
                addresseeState,
                addresseePincode,
                addresseeMobile,
                String(weightGms),
                content,
                String(declaredValue),
                String(codAmount),
            ];
        });

        const csvContent =
            '\uFEFF' +
            [headers.map(escapeCsv).join(','), ...rows.map((row) => row.map(escapeCsv).join(','))].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        const today = new Date().toISOString().split('T')[0];
        link.setAttribute('href', url);
        link.setAttribute('download', `IndiaPost_CSSP_BulkUpload_${today}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        Swal.fire({
            icon: 'success',
            title: 'India Post CSSP File Ready!',
            html: `Exported <b>${recordsToExport.length} consignment(s)</b>.<br/><br/>You can now upload this CSV directly in your <b>India Post Customer Self Service Portal (CSSP)</b> under <i>Bulk Booking &rarr; Upload Manifest</i>.`,
            confirmButtonColor: '#990000',
        });
    };

    const filtered = useMemo(() => {
        const queryActive = isQueryActive(queryFilter);

        return shipments.filter((o) => {
            if (showPinnedOnly && !isPinnedShipment(o)) {
                return false;
            }
            if (queryActive && !evaluateQueryFilter(o, queryFilter, dynamicQueryFields, isPinnedShipment)) {
                return false;
            }

            const searchText = search.toLowerCase();

            // Date Range Filter
            if (dateRange && dateRange.length === 2 && dateRange[0] && dateRange[1]) {
                const start = new Date(dateRange[0]);
                start.setHours(0, 0, 0, 0);
                const end = new Date(dateRange[1]);
                end.setHours(23, 59, 59, 999);

                const rawDate = o.shipped_at || o.created_at || o.orderDate || o.date;
                if (rawDate) {
                    const time = new Date(rawDate).getTime();
                    if (!isNaN(time) && (time < start.getTime() || time > end.getTime())) {
                        return false;
                    }
                }
            }

            // Status filter from circular tabs
            if (statusFilter !== "All" && o.status !== statusFilter) {
                return false;
            }

            // User dropdown filter
            if (userFilter !== "All") {
                const cust = (o.customer || o.customer_name || "").toLowerCase();
                if (cust !== userFilter.toLowerCase()) {
                    return false;
                }
            }

            // Product dropdown filter
            if (productFilter !== "All") {
                const prodTarget = productFilter.toLowerCase();
                const hasProd = (o.product_name && o.product_name.toLowerCase().includes(prodTarget)) ||
                    (Array.isArray(o.items) && o.items.some((it: any) => {
                        const name = (it.product_name || it.product || it.name || "").toLowerCase();
                        return name.includes(prodTarget);
                    }));
                if (!hasProd) {
                    return false;
                }
            }

            // Courier filter
            if (courierFilter !== "All") {
                const cour = (o.courier || o.courier_name || "").toLowerCase();
                if (!cour.includes(courierFilter.toLowerCase())) {
                    return false;
                }
            }

            // Global search
            if (searchText) {
                const customer = (o.customer || o.customer_name || "").toLowerCase();
                const orderNo = String(o.orderNo || o.order_no || "").toLowerCase();
                const shipId = String(o.shipmentid || o.shipment_no || "").toLowerCase();
                const awb = String(o.tracking || o.awb_code || "").toLowerCase();
                const courier = String(o.courier || o.courier_name || "").toLowerCase();
                const articleType = String(o.article_type || "").toLowerCase();

                if (
                    !customer.includes(searchText) &&
                    !orderNo.includes(searchText) &&
                    !shipId.includes(searchText) &&
                    !awb.includes(searchText) &&
                    !courier.includes(searchText) &&
                    !articleType.includes(searchText)
                ) {
                    return false;
                }
            }

            return true;
        });
    }, [
        shipments,
        statusFilter,
        userFilter,
        productFilter,
        courierFilter,
        search,
        dateRange,
        showPinnedOnly,
        isPinnedShipment,
        queryFilter,
        dynamicQueryFields,
    ]);

    const columns = [
        {
            accessor: 'shipmentid',
            title: 'Shipment ID',
            render: (o: any) => (
                <span
                    className="text-xs font-mono font-extrabold text-rose-600 hover:underline cursor-pointer"
                    onClick={() => {
                        setSelectedShipment(o);
                        setOpenView(true);
                    }}
                >
                    {o.shipmentid || o.shipment_no}
                </span>
            )
        },
        {
            accessor: 'orderNo',
            title: 'Order',
            sortable: true,
            render: (o: any) => (
                <div className="text-start text-xs font-bold text-slate-700 font-mono">
                    {o.orderNo || o.order_no}
                </div>
            ),
        },
        {
            accessor: 'customer',
            title: 'Customer',
            sortable: true,
            render: (o: any) => (
                <div className="text-start">
                    <p className="text-xs font-bold text-slate-800">{o.customer || o.customer_name}</p>
                    <p className="text-[10px] text-slate-400">{o.phones?.[0] || o.customer_phone || ''}</p>
                </div>
            ),
        },
        {
            accessor: 'courier',
            title: 'Courier',
            sortable: true,
            render: (o: any) => (
                <div className="text-start flex items-center gap-1.5">
                    <span className="p-1 rounded-md bg-orange-100 text-orange-700 shrink-0">
                        <IconTruck className="w-3.5 h-3.5" />
                    </span>
                    <div>
                        <div className="text-xs font-bold text-slate-700">
                            {o.courier || o.courier_name}
                        </div>
                        {o.article_type && (
                            <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-[9.5px] font-mono font-bold text-amber-800">
                                {o.article_type}
                            </span>
                        )}
                    </div>
                </div>
            ),
        },
        {
            accessor: 'tracking',
            title: 'Transit ID (AWB)',
            sortable: true,
            render: (o: any) => {
                const awb = o.tracking || o.awb_code;
                if (!awb || awb === '-') return <span className="text-slate-400 text-xs">-</span>;

                return (
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            copyAwbNumber(awb);
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono font-bold bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition cursor-pointer select-none"
                        title="Click to copy AWB number"
                    >
                        <span>{copiedAwb === awb ? 'COPIED!' : awb}</span>
                        <IconCopy className="w-3 h-3 text-blue-500 shrink-0" />
                    </button>
                );
            },
        },
        {
            accessor: 'delivery',
            title: 'Est. Delivery',
            sortable: true,
            render: (o: any) => (
                <div className="text-start text-xs font-extrabold text-slate-700">
                    {o.delivery || o.estimated_delivery}
                </div>
            ),
        },
        {
            accessor: 'status',
            title: 'Status',
            render: (o: any) => {
                const ipStatus = o.india_post_booking?.status;
                return (
                    <div className="text-start space-y-0.5">
                        <Pill cls={STATUS_STYLE[o.status] ?? 'bg-gray-100 text-gray-600 border-gray-200'}>
                            {o.status}
                        </Pill>
                        {ipStatus && (
                            <div className="text-[9.5px] font-semibold text-slate-500">
                                {ipStatus === 'AWAITING_POSTAL_CONFIRMATION' || ipStatus === 'LABEL_GENERATED' || ipStatus === 'API_ACCEPTED'
                                    ? 'Awaiting Counter Scan'
                                    : ipStatus.replace(/_/g, ' ')}
                            </div>
                        )}
                    </div>
                );
            },
        },
        {
            accessor: 'action',
            title: 'Actions',
            width: 120,
            render: (o: any) => (
                <div className="flex items-center justify-start gap-1.5">
                    {o.india_post_booking?.booking_id && (
                        <button
                            type="button"
                            title="Preview / Print India Post Label PDF"
                            onClick={async () => {
                                try {
                                    const blobUrl = await indiaPostApi.fetchLabelBlobUrl(o.india_post_booking.booking_id);
                                    const win = window.open(blobUrl, '_blank');
                                    if (win) win.addEventListener('load', () => win.print());
                                } catch (err: any) {
                                    Swal.fire('Label Error', err.response?.data?.message || 'Unable to load shipping label PDF.', 'error');
                                }
                            }}
                            className="p-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 transition cursor-pointer shadow-xs"
                        >
                            <IconPrinter className="w-4 h-4" />
                        </button>
                    )}

                    {/* Copy Tracking Link */}
                    <button
                        type="button"
                        title="Copy India Post Tracking Link"
                        onClick={() => copyTrackingLink(o)}
                        className="p-1.5 rounded-lg border border-blue-200 bg-white hover:bg-blue-50 text-blue-600 transition cursor-pointer shadow-xs"
                    >
                        <IconLink className="w-4 h-4" />
                    </button>

                    {/* View Tracking Timeline */}
                    <button
                        type="button"
                        title="View Shipment Details & Timeline"
                        onClick={() => {
                            setSelectedShipment(o);
                            setOpenView(true);
                        }}
                        className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition cursor-pointer shadow-xs"
                    >
                        <IconEye className="w-4 h-4" />
                    </button>
                </div>
            ),
        },
    ];

    const stats: StatCardData[] = useMemo(() => {
        const total = shipments.length;
        const intransit = shipments.filter((o) => o.status === "IN TRANSIT").length;
        const outForDelivery = shipments.filter((o) => o.status === "OUT FOR DELIVERY").length;
        const delivered = shipments.filter((o) => o.status === "DELIVERED").length;

        return [
            {
                label: "Total Shipments",
                value: total,
                color: "purple",
                icon: <IconBox />,
            },
            {
                label: "In Transit",
                value: intransit,
                color: "yellow",
                icon: <IconTruck />,
            },
            {
                label: "Out for Delivery",
                value: outForDelivery,
                color: "blue",
                icon: <IconClock />,
            },
            {
                label: "Delivered",
                value: delivered,
                color: "green",
                icon: <IconChecks className="w-5 h-5 text-emerald-600" />,
            },
        ];
    }, [shipments]);

    return (
        <>
            <div className="space-y-3">
                <Shipment stats={stats} columns={4} />

                <QueryBuilderBar
                    records={shipments}
                    baseFields={SHIPMENT_QUERY_FIELDS}
                    value={queryFilter}
                    onChange={setQueryFilter}
                    pinnedCount={pinnedCount}
                    showPinnedOnly={showPinnedOnly}
                    onTogglePinnedOnly={() => setShowPinnedOnly((prev) => !prev)}
                    onClearAllPins={clearAllShipmentPins}
                    presetStorageKey="shas_saved_queries_shipments"
                    totalCount={shipments.length}
                    filteredCount={filtered.length}
                    entityLabel="shipments"
                />

                <Toolbar
                    search={{
                        value: search,
                        onChange: setSearch,
                        placeholder: "Search shipments by ID, Order, Customer, Courier, AWB...",
                    }}
                    dateRange={{
                        value: dateRange,
                        onChange: setDateRange,
                        placeholder: "Select Date Range",
                    }}
                    filterIcon={
                        <span className="w-7 h-7 rounded-lg text-amber-800 flex items-center justify-center">
                            <IconFilter className="w-4 h-4" />
                        </span>
                    }
                    filters={[
                        {
                            key: 'status',
                            placeholder: 'All Status',
                            value: statusFilter === 'All' ? null : statusOptions.find(s => s.value === statusFilter) || { label: statusFilter, value: statusFilter },
                            onChange: (val) => setStatusFilter(val?.value || 'All'),
                            options: statusOptions,
                        },
                        {
                            key: 'user',
                            placeholder: 'All Users',
                            value: userFilter === 'All' ? null : { label: userFilter, value: userFilter },
                            onChange: (val) => setUserFilter(val?.value || 'All'),
                            options: userOptions,
                        },
                        {
                            key: 'product',
                            placeholder: 'All Products',
                            value: productFilter === 'All' ? null : { label: productFilter, value: productFilter },
                            onChange: (val) => setProductFilter(val?.value || 'All'),
                            options: productOptions,
                        },
                        {
                            key: 'courier',
                            placeholder: 'All Couriers',
                            value: courierFilter === 'All' ? null : { label: courierFilter, value: courierFilter },
                            onChange: (val) => setCourierFilter(val?.value || 'All'),
                            options: courierOptions,
                        },
                    ]}
                    action={
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={handleSyncAllWithIndiaPost}
                                disabled={syncingAll}
                                className="px-3.5 py-2.5 rounded-lg bg-[#990000] text-white text-xs font-bold hover:bg-[#800000] active:scale-95 transition cursor-pointer shadow-xs whitespace-nowrap flex items-center gap-1.5 disabled:opacity-50"
                                title="Auto-sync all active shipments with India Post in real-time"
                            >
                                <IconRefresh className={`w-3.5 h-3.5 ${syncingAll ? 'animate-spin' : ''}`} />
                                <span>{syncingAll ? 'Syncing...' : 'Sync India Post'}</span>
                            </button>

                            <Dropdown
                                button={
                                    <span className="flex items-center gap-1.5">
                                        <span>Actions ({selectedShipments.length})</span>
                                    </span>
                                }
                                btnClassName="px-3.5 py-2.5 rounded-lg bg-[#461901] text-white text-xs font-bold hover:bg-[#5a2101] transition cursor-pointer shadow-xs whitespace-nowrap"
                                placement="bottom-end"
                            >
                            <div className="w-72 rounded-xl border border-slate-200 bg-white shadow-xl py-1.5 text-xs">
                                <button
                                    type="button"
                                    className="w-full px-3.5 py-2.5 text-left hover:bg-red-50 text-[#990000] font-bold transition cursor-pointer flex items-center gap-2"
                                    onClick={handleExportIndiaPostCssCsv}
                                >
                                    <IconBox className="w-4 h-4 text-[#990000]" />
                                    <span>Export India Post Bulk Upload (CSV)</span>
                                </button>
                                <hr className="my-1 border-slate-100" />
                                <button
                                    type="button"
                                    className="w-full px-3.5 py-2 text-left hover:bg-amber-50 text-slate-700 font-semibold transition cursor-pointer"
                                    onClick={() => handleExportShipments('selected')}
                                >
                                    {selectedShipments.length > 0
                                        ? `Export Selected (${selectedShipments.length})`
                                        : `Export Current View (${filtered.length})`}
                                </button>
                                <button
                                    type="button"
                                    className="w-full px-3.5 py-2 text-left hover:bg-amber-50 text-slate-700 font-semibold transition cursor-pointer"
                                    onClick={() => handleExportShipments('all')}
                                >
                                    Export All Shipments ({shipments.length})
                                </button>
                                {selectedShipments.length > 0 && (
                                    <>
                                        <hr className="my-1 border-slate-100" />
                                        <button
                                            type="button"
                                            className="w-full px-3.5 py-2 text-left hover:bg-amber-50 text-amber-900 font-bold transition cursor-pointer flex items-center gap-2"
                                            onClick={() => handleBulkPinShipments(selectedShipments)}
                                        >
                                            <IconPin className="w-4 h-4 text-amber-600" fill={true} />
                                            Pin Selected ({selectedShipments.length})
                                        </button>
                                        <button
                                            type="button"
                                            className="w-full px-3.5 py-2 text-left hover:bg-slate-50 text-slate-700 font-medium transition cursor-pointer flex items-center gap-2"
                                            onClick={() => handleBulkUnpinShipments(selectedShipments)}
                                        >
                                            <IconPin className="w-4 h-4 text-slate-400" />
                                            Unpin Selected ({selectedShipments.length})
                                        </button>
                                        <hr className="my-1 border-slate-100" />
                                        <button
                                            type="button"
                                            className="w-full px-3.5 py-2 text-left hover:bg-rose-50 text-rose-700 font-bold transition cursor-pointer"
                                            onClick={() => setSelectedShipments([])}
                                        >
                                            Clear Selection ({selectedShipments.length})
                                        </button>
                                    </>
                                )}
                            </div>
                        </Dropdown>
                        </div>
                    }
                />

                <DynamicTable
                    data={filtered}
                    columns={columns}
                    pageSizes={[10, 20, 30]}
                    height={460}
                    isLoading={isLoading}
                    enableCheckbox={true}
                    enablePin={true}
                    pinnedIds={pinnedShipmentIds}
                    onPinnedChange={handlePinnedShipmentIdsChange}
                    pinStorageKey="shas_pinned_shipments"
                    selectedRecords={selectedShipments}
                    onSelectedRecordsChange={setSelectedShipments}
                />
            </div>

            <ViewShipment
                isOpen={openView}
                onClose={() => setOpenView(false)}
                customer={selectedShipment}
                onRefresh={() => fetchShipments()}
            />
        </>
    );
};

export default ManageShipment;
