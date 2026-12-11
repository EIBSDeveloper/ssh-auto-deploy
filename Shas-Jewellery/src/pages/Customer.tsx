import { ReactNode, useMemo, useState, useEffect } from 'react';
import Swal from 'sweetalert2';
import { customerApi } from '../api/customerApi';
import StatsOverview, { StatCardData } from '../components/StatsOverview';
import IconShoppingBag from '../components/Icon/IconShoppingBag';
import DynamicTable from '../components/DynamicTable';
import { useNavigate, useLocation } from "react-router-dom";
import Toolbar from '../components/Toolbar';
import QuickOrderAdd from '../offcanvas/order/QuickOrderAdd';
import ConfirmOrder from '../offcanvas/order/ConfirmOrder';
import IconSparkles from '../components/Icon/IconSparkles';
import IconDollarSignCircle from '../components/Icon/IconDollarSignCircle';
import IconEye from '../components/Icon/IconEye';
import IconFilter from '../components/Icon/IconFilter';
import IconPin from '../components/Icon/IconPin';
import Dropdown from '../components/Dropdown';
import ViewCustomer from '../offcanvas/customer/ViewCustomer';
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

/* ── Types ─────────────────────────────────────────────── */
type Channel = 'instagram' | 'web' | 'whatsapp';

interface CustomerRecord {
  customer: string;
  name: string;
  email: string;
  channel: Channel;
  phone: string;
  order: number | string;
  spent: string;
  spent_raw?: number;
  joined: string;
  joined_raw?: string;
  tier?: string;
  address?: string;
  orders?: any[];
}

/* ── Colour helpers ─────────────────────────────────────── */
const CHANNEL_STYLE: Record<Channel, string> = {
  instagram: 'bg-pink-50   border-pink-100   text-pink-700',
  web:       'bg-indigo-50 border-indigo-100 text-indigo-700',
  whatsapp:  'bg-emerald-50 border-emerald-100 text-emerald-700',
};
const CHANNEL_DOT: Record<Channel, string> = {
  instagram: 'bg-pink-500',
  web:       'bg-indigo-500',
  whatsapp:  'bg-emerald-500',
};
const CHANNEL_LABEL: Record<Channel, string> = {
  instagram: 'Instagram',
  web:       'Website',
  whatsapp:  'WhatsApp',
};

const ChannelPill = ({ channel }: { channel: Channel }) => (
  <span className={`inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-extrabold rounded-full border uppercase tracking-wider ${CHANNEL_STYLE[channel] || 'bg-slate-50 text-slate-700 border-slate-200'}`}>
    <span className={`w-1.5 h-1.5 rounded-full ${CHANNEL_DOT[channel] || 'bg-slate-400'}`} />
    {CHANNEL_LABEL[channel] || channel}
  </span>
);

const TIER_BADGE_STYLE: Record<string, string> = {
  'PLATINUM ELITE': 'bg-purple-100 text-purple-700 border-purple-200',
  'GOLD INNER CIRCLE': 'bg-amber-100 text-amber-800 border-amber-300 font-extrabold',
  'SILVER PRIVILEGE': 'bg-slate-100 text-slate-700 border-slate-200',
  'BRONZE MEMBER': 'bg-orange-50 text-orange-700 border-orange-200',
};

const CUSTOMER_QUERY_FIELDS: QueryFieldDef[] = [
  { key: 'name', label: 'Customer Name', type: 'text', group: 'Customer Profile' },
  { key: 'phone', label: 'Phone Number', type: 'text', group: 'Customer Profile' },
  { key: 'email', label: 'Email', type: 'text', group: 'Customer Profile' },
  { key: 'channel', label: 'Channel', type: 'select', group: 'Customer Profile', options: ['instagram', 'web', 'whatsapp'] },
  { key: 'tier', label: 'Customer Tier', type: 'select', group: 'Customer Profile', options: ['PLATINUM ELITE', 'GOLD INNER CIRCLE', 'SILVER PRIVILEGE', 'BRONZE MEMBER'] },
  { key: 'address', label: 'Address / City / Pincode', type: 'text', group: 'Customer Profile' },
  { key: 'order', label: 'Total Orders Count', type: 'number', group: 'Spend & Activity' },
  { key: 'spent_raw', label: 'Total Spent (₹)', type: 'number', group: 'Spend & Activity' },
  { key: 'joined_raw', label: 'Joined Date', type: 'date', group: 'Spend & Activity', accessor: (r) => r.joined_raw || r.joined },
  { key: 'orders.id', label: 'Order Number (#ORD)', type: 'array', group: 'Linked Orders Data' },
  { key: 'orders.product', label: 'Purchased Product', type: 'array', group: 'Linked Orders Data' },
  { key: 'orders.status', label: 'Any Order Status', type: 'array', group: 'Linked Orders Data', options: ['Delivered', 'Shipped', 'Packed', 'Processing', 'Pending', 'Cancelled'] },
  { key: 'orders.delivery_mode', label: 'Delivery Mode', type: 'array', group: 'Linked Orders Data', options: ['speed', 'normal', 'Standard'] },
  { key: 'orders.amount_raw', label: 'Single Order Amount (₹)', type: 'number', group: 'Linked Orders Data' },
];

/* ── Main page ──────────────────────────────────────────── */
const ManageCustomer = () => {
    const [channelFilter, setChannelFilter] = useState<'All' | Channel>('All');
    const [tierFilter, setTierFilter] = useState('All');
    const [orderFilter, setOrderFilter] = useState('All');
    const [sortFilter, setSortFilter] = useState('default');
    const [search, setSearch] = useState('');
    const [dateRange, setDateRange] = useState<Date[]>([]);
    const [openQuickForm, setOpenQuickForm] = useState(false);
    const [openConfirmOrder, setOpenConfirmOrder] = useState(false);
    const [open, setOpen] = useState(false);
    const [selectedCustomer, setSelectedCustomer] = useState<CustomerRecord | null>(null);
    const [selectedCustomers, setSelectedCustomers] = useState<CustomerRecord[]>([]);
    const [customers, setCustomers] = useState<CustomerRecord[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [queryFilter, setQueryFilter] = useState<QueryFilterState>(() =>
        createInitialQueryState(CUSTOMER_QUERY_FIELDS)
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
    } = usePinnedRecords<CustomerRecord & { id?: string }>({
        storageKey: 'shas_pinned_customers',
        getId: (row) => String(row.id || row.customer || row.phone || ''),
        labelSingular: 'customer',
        labelPlural: 'customers',
    });

    const dynamicQueryFields = useMemo(
        () => discoverDynamicFields(customers, CUSTOMER_QUERY_FIELDS),
        [customers]
    );

    const fetchCustomers = async () => {
        try {
            setIsLoading(true);
            const res = await customerApi.getAllCustomers();
            if (res.success) {
                const formatted = (res.data || []).map((c: any, index: number) => ({
                    ...c,
                    id: String(c.id || c.customer || c.phone || `cust-${index}`),
                }));
                setCustomers(formatted);
            }
        } catch (err) {
            console.error("Failed to fetch customers", err);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchCustomers();
    }, []);

    // Filter options definition
    const channelOptions = [
        { label: 'All Channels', value: 'All' },
        { label: 'Instagram', value: 'instagram' },
        { label: 'Website', value: 'web' },
        { label: 'WhatsApp', value: 'whatsapp' },
    ];

    const tierOptions = [
        { label: 'All Tiers', value: 'All' },
        { label: 'Platinum Elite (₹50k+)', value: 'PLATINUM ELITE' },
        { label: 'Gold Inner Circle (₹15k+)', value: 'GOLD INNER CIRCLE' },
        { label: 'Silver Privilege (₹3k+)', value: 'SILVER PRIVILEGE' },
        { label: 'Bronze Member (<₹3k)', value: 'BRONZE MEMBER' },
    ];

    const orderOptions = [
        { label: 'All Orders', value: 'All' },
        { label: 'Single Order (1)', value: 'single' },
        { label: 'Repeat Buyers (2+)', value: 'repeat' },
        { label: 'Frequent Buyers (3+)', value: 'frequent' },
    ];

    const sortOptions = [
        { label: 'Default Sorting', value: 'default' },
        { label: 'Spent: High to Low', value: 'spent_desc' },
        { label: 'Spent: Low to High', value: 'spent_asc' },
        { label: 'Orders: Most First', value: 'orders_desc' },
    ];

    const filtered = useMemo(() => {
        const queryActive = isQueryActive(queryFilter);

        const result = customers.filter((o) => {
            if (showPinnedOnly && !isPinned(o as any)) {
                return false;
            }

            if (queryActive && !evaluateQueryFilter(o, queryFilter, dynamicQueryFields, isPinned as any)) {
                return false;
            }

            const searchText = search.toLowerCase().trim();

            const matchesSearch =
                !searchText ||
                (o.name && o.name.toLowerCase().includes(searchText)) ||
                (o.phone && o.phone.toLowerCase().includes(searchText)) ||
                (o.email && o.email.toLowerCase().includes(searchText)) ||
                (o.address && o.address.toLowerCase().includes(searchText)) ||
                (o.channel && o.channel.toLowerCase().includes(searchText)) ||
                (o.tier && o.tier.toLowerCase().includes(searchText)) ||
                (o.orders && o.orders.some((ord: any) => ord.id?.toLowerCase().includes(searchText) || ord.product?.toLowerCase().includes(searchText)));

            const matchesChannel =
                channelFilter === 'All' || o.channel === channelFilter;

            const matchesTier =
                tierFilter === 'All' || o.tier === tierFilter;

            const count = Number(o.order || 0);
            let matchesOrder = true;
            if (orderFilter === 'single') {
                matchesOrder = count === 1;
            } else if (orderFilter === 'repeat') {
                matchesOrder = count >= 2;
            } else if (orderFilter === 'frequent') {
                matchesOrder = count >= 3;
            }

            let matchesDate = true;
            if (dateRange.length === 2 && dateRange[0] && dateRange[1]) {
                const joinedDate = new Date((o.joined_raw || o.joined) as string);
                const start = new Date(dateRange[0]);
                start.setHours(0, 0, 0, 0);
                const end = new Date(dateRange[1]);
                end.setHours(23, 59, 59, 999);
                matchesDate = joinedDate >= start && joinedDate <= end;
            }

            return matchesSearch && matchesChannel && matchesTier && matchesOrder && matchesDate;
        });

        if (sortFilter === 'spent_desc') {
            result.sort((a, b) => (b.spent_raw || 0) - (a.spent_raw || 0));
        } else if (sortFilter === 'spent_asc') {
            result.sort((a, b) => (a.spent_raw || 0) - (b.spent_raw || 0));
        } else if (sortFilter === 'orders_desc') {
            result.sort((a, b) => Number(b.order || 0) - Number(a.order || 0));
        }

        return result;
    }, [
        search,
        channelFilter,
        tierFilter,
        orderFilter,
        sortFilter,
        customers,
        dateRange,
        showPinnedOnly,
        isPinned,
        queryFilter,
        dynamicQueryFields,
    ]);

    const columns = [
    {
        accessor: 'name',
        title: 'Customer',
        sortable: true,
        render: (o: CustomerRecord) => (
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 shrink-0 rounded-full bg-[#5B1F00]/10 text-[#5B1F00] flex items-center justify-center font-bold text-sm">
                    {o.name?.charAt(0) || 'C'}
                </div>

                <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-800 truncate">
                        {o.name}
                    </p>
                    <p className="text-xs text-slate-400 truncate">
                        {o.email || 'No email provided'}
                    </p>
                </div>
            </div>
        ),
    },
    {
        accessor: 'tier',
        title: 'Tier',
        sortable: true,
        render: (o: CustomerRecord) => {
            const tier = o.tier || 'BRONZE MEMBER';
            return (
                <span className={`inline-flex items-center px-2 py-0.5 text-[10px] font-bold rounded-md border uppercase tracking-wider ${TIER_BADGE_STYLE[tier] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                    {tier}
                </span>
            );
        },
    },
    {
        accessor: 'channel',
        title: 'Channel',
        sortable: true,
        render: (o: CustomerRecord) => <ChannelPill channel={o.channel} />,
    },
    {
        accessor: 'phone',
        title: 'Phone',
        sortable: true,
        render: (o: CustomerRecord) => (
            <span className="text-xs font-mono font-bold text-slate-800">
                {o.phone}
            </span>
        ),
    },
    {
        accessor: 'order',
        title: 'Orders',
        sortable: true,
        render: (o: CustomerRecord) => (
            <div className="text-center text-xs font-bold text-slate-700">
                {o.order}
            </div>
        ),
    },
    {
        accessor: 'spent_raw',
        title: 'Total Spent',
        sortable: true,
        render: (o: CustomerRecord) => (
            <div className="text-center font-bold text-slate-900">
                {o.spent}
            </div>
        ),
    },
    {
        accessor: 'joined',
        title: 'Joined',
        sortable: true,
        render: (o: CustomerRecord) => (
            <div className="text-center text-xs text-slate-500">
                {o.joined}
            </div>
        ),
    },
    {
        accessor: 'actions',
        title: 'Actions',
        render: (p: CustomerRecord) => (
            <div className="flex justify-end gap-2 text-slate-400">
                <button
                    className="p-2 rounded-lg hover:bg-amber-50 hover:text-amber-800 transition cursor-pointer"
                    title="View Customer Details"
                    onClick={() => {
                        setSelectedCustomer(p);
                        setOpen(true);
                    }}
                >
                    <IconEye />
                </button>
            </div>
        ),
    }
    ];

    const stats: StatCardData[] = useMemo(() => {
        const totalCustomers = customers.length;

        const totalRevenue = customers.reduce((sum, o) => {
            const raw = o.spent_raw !== undefined ? o.spent_raw : Number(o.spent?.replace(/[₹,]/g, '') || 0);
            return sum + raw;
        }, 0);

        const avgOrderValue =
            totalCustomers > 0 ? Math.round(totalRevenue / totalCustomers) : 0;

        return [
            {
                label: "TOTAL CUSTOMERS",
                value: totalCustomers,
                subtitle: "customers",
                color: "purple",
                icon: <IconSparkles />,
            },
            {
                label: "TOTAL REVENUE",
                value: `₹ ${totalRevenue.toLocaleString('en-IN')}`,
                subtitle: "spent",
                color: "yellow",
                icon: <IconDollarSignCircle />,
            },
            {
                label: "AVG ORDER VALUE",
                value: `₹ ${avgOrderValue.toLocaleString('en-IN')}`,
                subtitle: "value",
                color: "blue",
                icon: <IconShoppingBag />,
            },
        ];
    }, [customers]);

    const handleCloseCustomer = () => {
        setOpen(false);
        setSelectedCustomer(null);
    };

    const handleExportCustomers = (type: 'selected' | 'all') => {
        const recordsToExport =
            type === 'selected'
                ? selectedCustomers.length > 0
                    ? selectedCustomers
                    : filtered
                : customers;

        if (recordsToExport.length === 0) {
            Swal.fire({
                icon: 'warning',
                title: 'No Customers to Export',
                text: 'There are no customer records matching your selection.',
                confirmButtonColor: '#461901',
            });
            return;
        }

        const headers = [
            'Customer Name',
            'Phone',
            'Email',
            'Shipping Address',
            'Channel',
            'Tier',
            'Total Orders',
            'Total Spent',
            'Joined Date'
        ];

        const rows = recordsToExport.map((c) => [
            c.name || 'Unknown',
            c.phone || 'N/A',
            c.email || '',
            c.address || 'India',
            (c.channel || 'web').toUpperCase(),
            c.tier || 'BRONZE MEMBER',
            String(c.order || 0),
            c.spent || String(c.spent_raw || 0),
            c.joined || 'N/A',
        ]);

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
        const exportName = type === 'selected' ? 'Selected_Customers' : 'All_Customers';
        link.setAttribute('href', url);
        link.setAttribute('download', `${exportName}_${today}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        Swal.fire({
            icon: 'success',
            title: 'Customers Exported!',
            text: `Successfully exported ${recordsToExport.length} customer(s) to CSV.`,
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 2500,
        });
    };

    return (
      <>
        <div className="space-y-4">
          <StatsOverview stats={stats} columns={3} isLoading={isLoading} />

          <QueryBuilderBar
            records={customers}
            baseFields={CUSTOMER_QUERY_FIELDS}
            value={queryFilter}
            onChange={setQueryFilter}
            pinnedCount={pinnedCount}
            showPinnedOnly={showPinnedOnly}
            onTogglePinnedOnly={() => setShowPinnedOnly((prev) => !prev)}
            onClearAllPins={clearAllPins}
            presetStorageKey="shas_saved_queries_customers"
            totalCount={customers.length}
            filteredCount={filtered.length}
            entityLabel="customers"
          />

          <Toolbar
            search={{
                value: search,
                onChange: setSearch,
                placeholder: "Search customer name, phone, order...",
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
                    key: 'channel',
                    placeholder: 'All Channels',
                    value: channelFilter === 'All' ? null : channelOptions.find(c => c.value === channelFilter) || null,
                    onChange: (val) => setChannelFilter((val?.value as any) || 'All'),
                    options: channelOptions,
                },
                {
                    key: 'tier',
                    placeholder: 'All Tiers',
                    value: tierFilter === 'All' ? null : tierOptions.find(t => t.value === tierFilter) || null,
                    onChange: (val) => setTierFilter(val?.value || 'All'),
                    options: tierOptions,
                },
                {
                    key: 'order',
                    placeholder: 'All Orders',
                    value: orderFilter === 'All' ? null : orderOptions.find(o => o.value === orderFilter) || null,
                    onChange: (val) => setOrderFilter(val?.value || 'All'),
                    options: orderOptions,
                },
                {
                    key: 'sort',
                    placeholder: 'Sort By',
                    value: sortFilter === 'default' ? null : sortOptions.find(s => s.value === sortFilter) || null,
                    onChange: (val) => setSortFilter(val?.value || 'default'),
                    options: sortOptions,
                },
            ]}
            action={
                <Dropdown
                    button={
                        <span className="flex items-center gap-1.5">
                            <span>Actions ({selectedCustomers.length})</span>
                        </span>
                    }
                    btnClassName="px-3.5 py-2.5 rounded-lg bg-[#461901] text-white text-xs font-bold hover:bg-[#5a2101] transition cursor-pointer shadow-xs whitespace-nowrap"
                    placement="bottom-end"
                >
                    <div className="w-64 rounded-xl border border-slate-200 bg-white shadow-xl py-1.5 text-xs">
                        <button
                            type="button"
                            className="w-full px-3.5 py-2 text-left hover:bg-amber-50 text-slate-700 font-semibold transition cursor-pointer"
                            onClick={() => handleExportCustomers('selected')}
                        >
                            {selectedCustomers.length > 0
                                ? `Export Selected (${selectedCustomers.length})`
                                : `Export Current View (${filtered.length})`}
                        </button>
                        <button
                            type="button"
                            className="w-full px-3.5 py-2 text-left hover:bg-amber-50 text-slate-700 font-semibold transition cursor-pointer"
                            onClick={() => handleExportCustomers('all')}
                        >
                            Export All Customers ({customers.length})
                        </button>
                        {selectedCustomers.length > 0 && (
                            <>
                                <hr className="my-1 border-slate-100" />
                                <button
                                    type="button"
                                    className="w-full px-3.5 py-2 text-left hover:bg-amber-50 text-amber-900 font-bold transition cursor-pointer flex items-center gap-2"
                                    onClick={() => pinSelected(selectedCustomers as any)}
                                >
                                    <IconPin className="w-3.5 h-3.5 text-amber-600" fill={true} />
                                    Pin Selected ({selectedCustomers.length})
                                </button>
                                <button
                                    type="button"
                                    className="w-full px-3.5 py-2 text-left hover:bg-slate-50 text-slate-700 font-semibold transition cursor-pointer flex items-center gap-2"
                                    onClick={() => unpinSelected(selectedCustomers as any)}
                                >
                                    <IconPin className="w-3.5 h-3.5 text-slate-400" />
                                    Unpin Selected ({selectedCustomers.length})
                                </button>
                                <hr className="my-1 border-slate-100" />
                                <button
                                    type="button"
                                    className="w-full px-3.5 py-2 text-left hover:bg-rose-50 text-rose-700 font-bold transition cursor-pointer"
                                    onClick={() => setSelectedCustomers([])}
                                >
                                    Clear Selection ({selectedCustomers.length})
                                </button>
                            </>
                        )}
                    </div>
                </Dropdown>
            }
          />

          <DynamicTable
            data={filtered}
            columns={columns}
            pageSizes={[10, 20, 30]}
            height={500}
            isLoading={isLoading}
            idAccessor="id"
            enableCheckbox={true}
            enablePin={true}
            pinnedIds={pinnedIds}
            onPinnedChange={handlePinnedChange}
            pinStorageKey="shas_pinned_customers"
            selectedRecords={selectedCustomers}
            onSelectedRecordsChange={setSelectedCustomers}
          />
        </div>

        {selectedCustomer && (
            <ViewCustomer
                isOpen={open}
                onClose={handleCloseCustomer}
                customer={selectedCustomer}
            />
        )}

        <QuickOrderAdd
            open={openQuickForm}
            setOpen={setOpenQuickForm}
        />

        <ConfirmOrder
            open={openConfirmOrder}
            setOpen={setOpenConfirmOrder}
        />
      </>
    );
};

export default ManageCustomer;
