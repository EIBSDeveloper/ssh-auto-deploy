import { ReactNode, useMemo, useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from "react-router-dom";
import CircularTab from '../components/CircularTab';
import IconShoppingCart from '../components/Icon/IconShoppingCart';
import IconCreditCard from '../components/Icon/IconCreditCard';
import QuickOrderAdd from '../offcanvas/order/QuickOrderAdd';
import ConfirmOrder from '../offcanvas/order/ConfirmOrder';
import PaymentCard from '../components/PaymentCard';
import IconInstagram from '../components/Icon/IconInstagram';
import IconDollarSign from '../components/Icon/IconDollarSign';
import IconDollarSignCircle from '../components/Icon/IconDollarSignCircle';
import IconWhatsapp from '../components/Icon/IconWhatsapp';
import IconLaptop from '../components/Icon/IconLaptop';
import { orderApi } from '../api/orderApi';
import React from "react";
import DynamicTable from '../components/DynamicTable';
import IconSearch from '../components/Icon/IconSearch';

/* ── Main page ──────────────────────────────────────────── */
const ManageBilling = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [openQuickForm, setOpenQuickForm] = useState(false);
  const [openConfirmOrder, setOpenConfirmOrder] = useState(false);

  const [total, setTotal] = useState(0);
  const [whatsapp, setWhatsapp] = useState(0);
  const [instagram, setInstagram] = useState(0);
  const [web, setWeb] = useState(0);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [channelFilter, setChannelFilter] = useState('All');

  useEffect(() => {
    setIsLoading(true);
    orderApi.getAllOrders().then(res => {
      if (res.success && res.data) {
        setTransactions(res.data);
        let t = 0, wa = 0, ig = 0, w = 0;
        res.data.forEach((o: any) => {
          // You can refine this condition (e.g. only sum if o.payment_status === 'Paid') if needed
          const amt = Number(o.amount) || 0;
          t += amt;
          const ch = o.channel?.toLowerCase() || '';
          if (ch === 'whatsapp') wa += amt;
          else if (ch === 'instagram') ig += amt;
          else if (ch === 'web' || ch === 'website') w += amt;
        });
        setTotal(t);
        setWhatsapp(wa);
        setInstagram(ig);
        setWeb(w);
      }
      setIsLoading(false);
    }).catch(() => { setIsLoading(false); });
  }, []);

  const columns = useMemo(() => [
    {
      accessor: 'order_no',
      title: 'Order No / Date',
      sortable: true,
      render: (o: any) => (
        <div className="flex flex-col gap-1.5 py-2">
          <div className="flex items-center gap-3">
            <span className="font-bold text-sm text-slate-800">{o.order_no || o.id}</span>
            <span className="text-sm text-slate-400">
              {o.created_at ? new Date(o.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A'}
            </span>
          </div>
        </div>
      )
    },
    {
      accessor: 'customer_name',
      title: 'Recipient',
      render: (o: any) => (
        <span className="text-sm text-slate-500 whitespace-normal min-w-[200px] block">
          {o.customer_name ? `Account recipient: ${o.customer_name} ${o.customer_phone ? `- ${o.customer_phone}` : ''}` : 'Unknown Recipient'}
        </span>
      )
    },
    {
      accessor: 'amount',
      title: 'Amount',
      sortable: true,
      render: (o: any) => (
        <span className="text-sm font-bold text-slate-800 tracking-wide">
          ₹{(Number(o.amount) || 0).toLocaleString('en-IN')}
        </span>
      )
    },
    {
      accessor: 'payment_status',
      title: 'Status',
      render: (o: any) => {
        const status = o.payment_status || o.status || 'Processing';
        const displayStatus = (status === 'Paid' || status === 'Settled' || status === 'Delivered') ? 'Settled' : 'Processing';
        const isSettled = displayStatus === 'Settled';
        return (
          <span
            className={`rounded px-2.5 py-1 text-xs font-bold ${isSettled ? "bg-emerald-50 text-emerald-600" : "bg-orange-50 text-orange-600"}`}
          >
            {displayStatus}
          </span>
        )
      }
    }
  ], []);

  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      // Search
      if (search && !((t.order_no && t.order_no.toLowerCase().includes(search.toLowerCase())) ||
        (t.customer_name && t.customer_name.toLowerCase().includes(search.toLowerCase())) ||
        (t.customer_phone && t.customer_phone.includes(search)))) {
        return false;
      }

      // Status filter
      const status = t.payment_status || t.status || 'Processing';
      const displayStatus = (status === 'Paid' || status === 'Settled' || status === 'Delivered') ? 'Settled' : 'Processing';
      if (statusFilter !== 'All' && displayStatus !== statusFilter) {
        return false;
      }

      // Channel filter
      const ch = (t.channel || '').toLowerCase();
      const mapChannel = (ch === 'web' || ch === 'website') ? 'Web' : (ch === 'whatsapp' ? 'Whatsapp' : (ch === 'instagram' ? 'Instagram' : 'Web'));
      if (channelFilter !== 'All' && mapChannel !== channelFilter) {
        return false;
      }

      return true;
    });
  }, [transactions, search, statusFilter, channelFilter]);

  const tabs = [
    {
      label: "Orders",
      value: "/manage_order",
      icon: <IconShoppingCart />,
    },
    {
      label: "Billing & Accounts",
      value: "/manage_billing",
      icon: <IconCreditCard />,
    },
  ];
  const activeTab = tabs.find(t => location.pathname.startsWith(t.value))?.value;

  return (
    <>
      <div className="space-y-6">
        {/* Page header */}
        <div className="flex flex-col md:flex-row md:items-center justify-end gap-4">
          <CircularTab
            tabs={tabs}
            activeTab={activeTab}
            onChange={(val) => navigate(val)}
          />
        </div>

        <div className="w-full">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
            <PaymentCard
              icon={<IconDollarSignCircle />}
              title="TOTAL PAYMENTS"
              subtitle="All Channels Combined"
              amount={`₹${total.toLocaleString('en-IN')}`}
              tag="OVERALL"
              tagColor="green"
              footer="Total sales value"
            />

            <PaymentCard
              icon={<IconWhatsapp />}
              title="WHATSAPP SALES"
              subtitle="Converted via Chat"
              amount={`₹${whatsapp.toLocaleString('en-IN')}`}
              tag="WHATSAPP"
              tagColor="green"
              footer="Payments from WhatsApp"
            />

            <PaymentCard
              icon={<IconInstagram />}
              title="INSTAGRAM SALES"
              subtitle="Converted via DMs"
              amount={`₹${instagram.toLocaleString('en-IN')}`}
              tag="INSTAGRAM"
              tagColor="purple"
              footer="Payments from Instagram"
            />

            <PaymentCard
              icon={<IconLaptop />}
              title="WEB STORE SALES"
              subtitle="Direct website checkouts"
              amount={`₹${web.toLocaleString('en-IN')}`}
              tag="WEB"
              tagColor="blue"
              footer="Payments from Website"
            />
          </div>
        </div>

        <div className="w-full rounded-2xl border border-slate-200 bg-white p-6 md:p-6 shadow-sm font-sans">

          <div className="mb-3 flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div>
              <label className="text-base font-bold uppercase tracking-wide text-slate-900">
                Settlements Ledger History
              </label>
            </div>
          </div>
          <hr></hr>

          <div className="mt-4 flex flex-col sm:flex-row gap-4 items-center justify-between bg-slate-50/50 p-3 rounded-xl border border-slate-100">
            {/* Search */}
            <div className="relative w-full sm:w-80">
              <input
                type="text"
                placeholder="Search transactions..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all placeholder:text-slate-400"
              />
              <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                <IconSearch />
              </div>
            </div>

            {/* Filters */}
            <div className="flex w-full sm:w-auto items-center gap-3">
              <select
                value={channelFilter}
                onChange={(e) => setChannelFilter(e.target.value)}
                className="w-full sm:w-40 bg-white border border-slate-200 text-slate-700 text-sm font-medium rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 cursor-pointer appearance-none pr-8 relative transition-all"
                style={{ backgroundImage: "url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2224%22%20height%3D%2224%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%2394a3b8%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpolyline%20points%3D%226%209%2012%2015%2018%209%22%3E%3C%2Fpolyline%3E%3C%2Fsvg%3E')", backgroundRepeat: 'no-repeat', backgroundPosition: 'right 8px center', backgroundSize: '16px' }}
              >
                <option value="All">All Channels</option>
                <option value="Whatsapp">Whatsapp</option>
                <option value="Instagram">Instagram</option>
                <option value="Web">Web Store</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full sm:w-36 bg-white border border-slate-200 text-slate-700 text-sm font-medium rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 cursor-pointer appearance-none pr-8 relative transition-all"
                style={{ backgroundImage: "url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2224%22%20height%3D%2224%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%2394a3b8%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpolyline%20points%3D%226%209%2012%2015%2018%209%22%3E%3C%2Fpolyline%3E%3C%2Fsvg%3E')", backgroundRepeat: 'no-repeat', backgroundPosition: 'right 8px center', backgroundSize: '16px' }}
              >
                <option value="All">All Status</option>
                <option value="Settled">Settled</option>
                <option value="Processing">Processing</option>
              </select>
            </div>
          </div>

          {/* Transactions List (Using divide-y for borders between rows) */}
          <div className="mt-4">
            <DynamicTable
              data={filteredTransactions}
              columns={columns}
              isLoading={isLoading}
            />
          </div>

        </div>
      </div>
    </>
  );
};

export default ManageBilling;
