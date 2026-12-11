import { ReactNode, useMemo, useState, useEffect, useRef } from 'react';
import StatsOverview, { StatCardData } from '../components/StatsOverview';
import IconBolt from '../components/Icon/IconBolt';
import IconMessage from '../components/Icon/IconMessage';
import IconUser from '../components/Icon/IconUser';
import IconLink from '../components/Icon/IconLink';
import IconCopy from '../components/Icon/IconCopy';
import IconEye from '../components/Icon/IconEye';
import IconUserPlus from '../components/Icon/IconUserPlus';
import IconPhone from '../components/Icon/IconPhone';
import IconMail from '../components/Icon/IconMail';
import IconX from '../components/Icon/IconX';
import IconShoppingBag from '../components/Icon/IconShoppingBag';
import IconClock from '../components/Icon/IconClock';
import IconBox from '../components/Icon/IconBox';
import IconSearch from '../components/Icon/IconSearch';
import IconFilter from '../components/Icon/IconFilter';
import IconCaretDown from '../components/Icon/IconCaretDown';
import IconGlobe from '../components/Icon/IconGlobe';
import IconWhatsapp from '../components/Icon/IconWhatsapp';
import IconInstagram from '../components/Icon/IconInstagram';
import DynamicTable from '../components/DynamicTable';
import { useNavigate, useLocation, Link } from "react-router-dom";
import CircularTab from '../components/CircularTab';
import IconShoppingCart from '../components/Icon/IconShoppingCart';
import IconCreditCard from '../components/Icon/IconCreditCard';
import Toolbar from '../components/Toolbar';
import Dropdown from '../components/Dropdown';
import OrderStatusUpdateModal from '../modal/OrderStatusUpdateModal';
import Button from '../components/Buttons';
import QuickOrderAdd from '../offcanvas/order/QuickOrderAdd';
import ConfirmOrder from '../offcanvas/order/ConfirmOrder';
import PlacedTrackedList from './PlacedTrackedList';
import ViewOrder from '../offcanvas/order/ViewOrder';
import { orderApi } from '../api/orderApi';
import { authApi } from '../api/authApi';
import { orderStatusApi } from '../api/orderStatusApi';
import { paymentStatusApi } from '../api/paymentStatusApi';
import Swal from 'sweetalert2';
import IconDownload from '../components/Icon/IconDownload';
import { generateInvoicePDF, generateBulkInvoicesPDF } from '../utils/generateInvoicePDF';
import { generatePackingSlipPDF, generateBulkPackingSlipsPDF } from '../utils/generatePackingSlipPDF';
import PremiumDropdown from '../components/PremiumDropdown';
import IconTrashLines from '../components/Icon/IconTrashLines';
import IconRefresh from '../components/Icon/IconRefresh';
import IconPencil from '../components/Icon/IconPencil';
import IconTruck from '../components/Icon/IconTruck';
import { BACKEND_URL } from '../api/axiosInstance';
import { shipmentApi } from '../api/shipmentApi';
import CreateShipmentModal from '../modal/CreateShipmentModal';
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

const ORDER_QUERY_FIELDS: QueryFieldDef[] = [
  { key: 'orderNo', label: 'Order ID', type: 'text', group: 'Order Info' },
  { key: 'customer', label: 'Customer Name', type: 'text', group: 'Customer & Delivery' },
  { key: 'phones', label: 'Phone Numbers', type: 'array', group: 'Customer & Delivery' },
  { key: 'email', label: 'Customer Email', type: 'text', group: 'Customer & Delivery' },
  { key: 'channel', label: 'Sales Channel', type: 'select', group: 'Order Info', options: ['instagram', 'web', 'whatsapp'] },
  { key: 'status', label: 'Order Status', type: 'select', group: 'Order Info', options: ['Delivered', 'Shipped', 'Packed', 'Processing', 'Cancelled'] },
  { key: 'payment', label: 'Payment Status', type: 'select', group: 'Order Info', options: ['Paid', 'Pending', 'Unpaid', 'Refunded'] },
  { key: 'total', label: 'Order Total (₹)', type: 'number', group: 'Order Info' },
  { key: 'shippingFee', label: 'Shipping Fee (₹)', type: 'number', group: 'Customer & Delivery' },
  { key: 'deliveryMode', label: 'Delivery Mode', type: 'select', group: 'Customer & Delivery', options: ['speed', 'normal'] },
  { key: 'city', label: 'City', type: 'text', group: 'Customer & Delivery' },
  { key: 'state', label: 'State', type: 'text', group: 'Customer & Delivery' },
  { key: 'pincode', label: 'Pincode', type: 'text', group: 'Customer & Delivery' },
  { key: 'courier', label: 'Courier', type: 'text', group: 'Customer & Delivery' },
  { key: 'awbCode', label: 'AWB / Tracking ID', type: 'text', group: 'Customer & Delivery' },
  { key: 'shipmentid', label: 'Shipment ID', type: 'text', group: 'Customer & Delivery' },
  { key: 'date', label: 'Order Date', type: 'date', group: 'Order Info', accessor: (r) => r.rawTimestamp || r.date },
  { key: 'items.product', label: 'Ordered Product', type: 'array', group: 'Order Items' },
  { key: 'dbOrder.shipping_address', label: 'Full Shipping Address', type: 'text', group: 'Customer & Delivery' },
];


/* ── Types ─────────────────────────────────────────────── */
type Channel = 'instagram' | 'web' | 'whatsapp';
type PaymentStatus = 'Paid' | 'Unpaid' | 'Pending' | 'Refunded';
type OrderStatus = 'Delivered' | 'Packed' | 'Shipped' | 'Pending' | 'Processing' | 'Cancelled';

interface Order {
  id: string;
  orderNo: string;
  customer: string;
  email: string;
  channel: Channel;
  date: string;
  items: { product: string; qty: number; options?: string }[];
  total: number;
  payment: PaymentStatus;
  status: OrderStatus;
  orderDate: string;
  shipmentid: string;
  courier: string;
  city: string;
  state: string;
  pincode: string;
  phones: string[];
}

interface WaitingPatron {
  id: string;
  name: string;
  channel: Channel;
  phone: string;
  email: string;
  product: string;
  address: string;
}

/* ── Static data ────────────────────────────────────────── */
export const INITIAL_ORDERS: Order[] = [
  {
    id: '1', orderNo: 'ORD-1001', customer: 'Priya Sharma', email: 'priya.sharma@gmail.com',
    channel: 'instagram', date: '15 Jan', total: 42500, payment: 'Paid', status: 'Delivered',
    orderDate: 'January 15, 2024', shipmentid: 'SHP-103', courier: 'DTDC',
    city: 'Chennai', state: 'Tamil Nadu', pincode: '600001', phones: ['+91 98410 12345'],
    items: [{ product: '22K Gold Bangle Set', qty: 1 }],
  },
  {
    id: '2', orderNo: 'ORD-1002', customer: 'Rahul Mehta', email: 'rahul.mehta@gmail.com',
    channel: 'web', date: '15 Jan', total: 38000, payment: 'Paid', status: 'Packed',
    orderDate: 'January 15, 2024', shipmentid: 'SHP-101', courier: 'BlueDart',
    city: 'Mumbai', state: 'Maharashtra', pincode: '400020', phones: ['+91 98200 12345'],
    items: [{ product: 'Kundan Choker Necklace', qty: 1 }],
  },
  {
    id: '3', orderNo: 'ORD-1003', customer: 'Anjali Patel', email: 'anjali.patel@gmail.com',
    channel: 'whatsapp', date: '15 Jan', total: 25600, payment: 'Unpaid', status: 'Pending',
    orderDate: 'January 15, 2024', shipmentid: 'SHP-105', courier: 'Delhivery',
    city: 'Ahmedabad', state: 'Gujarat', pincode: '380001', phones: ['+91 99090 12345'],
    items: [
      { product: 'Queen Necklace - Red', qty: 1 },
      { product: 'Ruby Elixir', qty: 1 },
    ],
  },
  {
    id: '4', orderNo: 'ORD-1004', customer: 'Vikram Singh', email: 'vikram.singh@gmail.com',
    channel: 'instagram', date: '15 Jan', total: 22000, payment: 'Paid', status: 'Shipped',
    orderDate: 'January 15, 2024', shipmentid: 'SHP-104', courier: 'FedEx',
    city: 'New Delhi', state: 'Delhi', pincode: '110016', phones: ['+91 88791 23450'],
    items: [{ product: 'Kundan Choker Necklace', qty: 1 }],
  },
  {
    id: '5', orderNo: 'ORD-1005', customer: 'Neha Gupta', email: 'neha.gupta@gmail.com',
    channel: 'web', date: '15 Jan', total: 18500, payment: 'Paid', status: 'Delivered',
    orderDate: 'January 15, 2024', shipmentid: 'SHP-106', courier: 'Ekart',
    city: 'Bengaluru', state: 'Karnataka', pincode: '560001', phones: ['+91 97410 56789'],
    items: [{ product: 'Temple Earrings - Gold', qty: 1 }],
  },
  {
    id: '6', orderNo: 'ORD-1006', customer: 'Arjun Rao', email: 'arjun.rao@gmail.com',
    channel: 'whatsapp', date: '15 Jan', total: 71200, payment: 'Pending', status: 'Packed',
    orderDate: 'January 15, 2024', shipmentid: 'SHP-102', courier: 'Delhivery',
    city: 'Hyderabad', state: 'Telangana', pincode: '500001', phones: ['+91 98490 34567'],
    items: [
      { product: '22K Gold Bangle Set', qty: 2 },
      { product: 'Queen Necklace - Red', qty: 1 },
    ],
  },
  {
    id: '7', orderNo: 'ORD-1007', customer: 'Navya Nair', email: 'navya.nair@gmail.com',
    channel: 'instagram', date: '15 Jan', total: 14500, payment: 'Paid', status: 'Delivered',
    orderDate: 'January 15, 2024', shipmentid: 'SHP-107', courier: 'BlueDart',
    city: 'Kochi', state: 'Kerala', pincode: '682001', phones: ['+91 94470 78901'],
    items: [{ product: 'Ruby Elixir', qty: 1 }],
  },
  {
    id: '8', orderNo: 'ORD-1008', customer: 'Suresh Kumar', email: 'suresh.kumar@gmail.com',
    channel: 'web', date: '15 Jan', total: 5800, payment: 'Paid', status: 'Pending',
    orderDate: 'January 15, 2024', shipmentid: 'SHP-108', courier: 'India Post',
    city: 'Madurai', state: 'Tamil Nadu', pincode: '625001', phones: ['+91 94890 23456'],
    items: [{ product: 'Queen Necklace - Red', qty: 1 }],
  },
];


/* ── Colour helpers ─────────────────────────────────────── */
const CHANNEL_STYLE: Record<Channel, string> = {
  instagram: 'bg-pink-50   border-pink-100   text-pink-700',
  web: 'bg-indigo-50 border-indigo-100 text-indigo-700',
  whatsapp: 'bg-emerald-50 border-emerald-100 text-emerald-700',
};
const CHANNEL_DOT: Record<Channel, string> = {
  instagram: 'bg-pink-500',
  web: 'bg-indigo-500',
  whatsapp: 'bg-emerald-500',
};
const CHANNEL_LABEL: Record<Channel, string> = {
  instagram: 'Instagram',
  web: 'Website',
  whatsapp: 'WhatsApp',
};

const PAYMENT_STYLE: Record<PaymentStatus, string> = {
  Paid: 'bg-emerald-50  text-emerald-700 border-emerald-100',
  Unpaid: 'bg-rose-50     text-[#461901]   border-rose-100',
  Pending: 'bg-amber-50    text-amber-700   border-amber-150',
  Refunded: 'bg-slate-100   text-slate-600   border-slate-200',
};

const STATUS_STYLE: Record<OrderStatus, string> = {
  Delivered: 'bg-emerald-100 text-emerald-700 border-emerald-250',
  Packed: 'bg-purple-100  text-purple-700  border-purple-200',
  Shipped: 'bg-sky-100     text-sky-700     border-sky-200',
  Pending: 'bg-amber-50    text-amber-600   border-amber-200',
  Processing: 'bg-blue-50     text-blue-600    border-blue-100',
  Cancelled: 'bg-slate-100   text-slate-500   border-slate-200',
};
const channelTabs = [
  { label: "All", value: "All" },
  { label: "Instagram", value: "instagram" },
  { label: "Website", value: "web" },
  { label: "WhatsApp", value: "whatsapp" },
];

const channelOptions = [
  { label: "All Channels", value: "All" },
  { label: "Instagram", value: "instagram" },
  { label: "Website", value: "web" },
  { label: "WhatsApp", value: "whatsapp" },
];

const Pill = ({ cls, children }: { cls: string; children: ReactNode }) => (
  <span className={`inline-block text-[10px] font-extrabold px-2.5 py-1 rounded-full border uppercase tracking-wider ${cls}`}>
    {children}
  </span>
);

const ChannelPill = ({ channel }: { channel: Channel }) => (
  <span className={`inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-extrabold rounded-full border uppercase tracking-wider ${CHANNEL_STYLE[channel]}`}>
    <span className={`w-1.5 h-1.5 rounded-full ${CHANNEL_DOT[channel]}`} />
    {CHANNEL_LABEL[channel]}
  </span>
);

export const SpeedPostBadge = ({ fee, className = "" }: { fee?: number; className?: string }) => (
  <span
    className={`inline-flex items-center rounded-full bg-gradient-to-r from-[#FF3B00] via-[#FF5F00] to-[#FF4500] text-white pl-0.5 pr-2.5 py-0.5 shadow-sm shadow-orange-500/30 border border-orange-300/40 select-none group hover:shadow-md hover:shadow-orange-500/50 hover:scale-105 transition-all ${className}`}
    title={`Speed Post (Express Shipping: ₹${fee || 0})`}
  >
    {/* Left Icon with circular badge & motion speed trails */}
    <span className="relative flex items-center justify-center w-4.5 h-4.5 rounded-full bg-white/20 border border-white/60 shadow-xs mr-1 shrink-0 overflow-visible">
      <svg className="w-3.5 h-3.5 text-white drop-shadow-xs" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Speed motion lines */}
        <path d="M1 9h2M0.5 12h3M1 15h2" stroke="white" strokeWidth="1.5" strokeLinecap="round" opacity="0.9" />
        {/* Delivery Truck Body */}
        <path d="M5.5 8C5.5 7.45 5.95 7 6.5 7H13.5C14.05 7 14.5 7.45 14.5 8V10.5H17.2C17.6 10.5 17.9 10.7 18.1 11L19.8 13.1C19.95 13.3 20 13.6 20 13.9V15.5C20 16.05 19.55 16.5 19 16.5H18C18 17.6 17.1 18.5 16 18.5C14.9 18.5 14 17.6 14 16.5H10C10 17.6 9.1 18.5 8 18.5C6.9 18.5 6 17.6 6 16.5H5.5C4.95 16.5 4.5 16.05 4.5 15.5V8.5C4.5 8.2 4.7 8 5 8H5.5Z" fill="white" />
        <circle cx="8" cy="16.5" r="1.1" fill="#FF4500" />
        <circle cx="16" cy="16.5" r="1.1" fill="#FF4500" />
      </svg>
    </span>
    {/* Speed Post Bold Italic Typography */}
    <span className="text-[9.5px] font-black italic tracking-wider text-white uppercase drop-shadow-[0_1px_1px_rgba(0,0,0,0.3)]">
      SPEED POST
    </span>
  </span>
);

const WaitingChannelPill = ({ channel }: { channel: Channel }) => {
  const s: Record<Channel, string> = {
    instagram: 'bg-pink-50 text-pink-600 border-pink-100',
    web: 'bg-indigo-50 text-indigo-600 border-indigo-100',
    whatsapp: 'bg-emerald-50 text-emerald-600 border-emerald-100',
  };
  return (
    <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded border ${s[channel]}`}>
      {channel}
    </span>
  );
};

/* ── Chat / Copier panel ────────────────────────────────── */
const parseCustomerChat = (rawText: string) => {
  if (!rawText || !rawText.trim()) return null;

  const data: {
    name?: string;
    address?: string;
    city?: string;
    state?: string;
    pincode?: string;
    phone?: string;
    phone2?: string;
    email?: string;
    channel?: string;
  } = {};

  const lines = rawText.split(/\r?\n/);
  let currentField: string | null = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // 1. Phone Number 2 (Secondary / Alternate)
    if (/^(?:phone\s*(?:number)?\s*2|secondary\s*(?:phone|mobile|contact)|alt(?:ernate)?\s*(?:phone|mobile|contact|number)|phone\s*2|mobile\s*2)\s*[-:=]/i.test(line)) {
      const val = line.replace(/^(?:phone\s*(?:number)?\s*2|secondary\s*(?:phone|mobile|contact)|alt(?:ernate)?\s*(?:phone|mobile|contact|number)|phone\s*2|mobile\s*2)\s*[-:=]\s*/i, '').trim();
      data.phone2 = val;
      currentField = 'phone2';
      continue;
    }

    // 2. Phone Number 1 (Primary)
    if (/^(?:phone\s*(?:number)?\s*1|primary\s*(?:phone|mobile|contact)|mobile\s*(?:number)?\s*1|phone\s*1|mobile\s*1)\s*[-:=]/i.test(line)) {
      const val = line.replace(/^(?:phone\s*(?:number)?\s*1|primary\s*(?:phone|mobile|contact)|mobile\s*(?:number)?\s*1|phone\s*1|mobile\s*1)\s*[-:=]\s*/i, '').trim();
      data.phone = val;
      currentField = 'phone';
      continue;
    }

    // 3. Generic Phone / WhatsApp / Mobile (if not designated 1 or 2)
    if (/^(?:whatsapp(?:\s*number)?|phone(?:\s*number)?|mobile(?:\s*number)?|contact(?:\s*number)?)\s*[-:=]/i.test(line)) {
      const val = line.replace(/^(?:whatsapp(?:\s*number)?|phone(?:\s*number)?|mobile(?:\s*number)?|contact(?:\s*number)?)\s*[-:=]\s*/i, '').trim();
      if (!data.phone) {
        data.phone = val;
        currentField = 'phone';
      } else if (!data.phone2) {
        data.phone2 = val;
        currentField = 'phone2';
      }
      continue;
    }

    // 4. Name
    if (/^(?:customer\s+)?name\s*[-:=]/i.test(line)) {
      const val = line.replace(/^(?:customer\s+)?name\s*[-:=]\s*/i, '').trim();
      data.name = val;
      currentField = 'name';
      continue;
    }

    // 5. City
    if (/^(?:city|district|town)\s*[-:=]/i.test(line)) {
      const val = line.replace(/^(?:city|district|town)\s*[-:=]\s*/i, '').trim();
      data.city = val;
      currentField = 'city';
      continue;
    }

    // 6. State
    if (/^(?:state|province)\s*[-:=]/i.test(line)) {
      const val = line.replace(/^(?:state|province)\s*[-:=]\s*/i, '').trim();
      data.state = val;
      currentField = 'state';
      continue;
    }

    // 7. Pincode / Zip Code
    if (/^(?:pincode|pin\s*code|postal\s*code|pin|zip(?:\s*code)?)\s*[-:=]/i.test(line)) {
      const val = line.replace(/^(?:pincode|pin\s*code|postal\s*code|pin|zip(?:\s*code)?)\s*[-:=]\s*/i, '').trim();
      data.pincode = val;
      currentField = 'pincode';
      continue;
    }

    // 8. Address
    if (/^(?:delivery\s*address|shipping\s*address|address(?:\s*line(?:\s*1)?)?|street|door\s*no|flat\s*no)\s*[-:=]/i.test(line)) {
      const val = line.replace(/^(?:delivery\s*address|shipping\s*address|address(?:\s*line(?:\s*1)?)?|street|door\s*no|flat\s*no)\s*[-:=]\s*/i, '').trim();
      data.address = val;
      currentField = 'address';
      continue;
    }

    // 9. Email
    if (/^(?:email(?:\s*address)?|mail)\s*[-:=]/i.test(line)) {
      const val = line.replace(/^(?:email(?:\s*address)?|mail)\s*[-:=]\s*/i, '').trim();
      data.email = val;
      currentField = 'email';
      continue;
    }

    // 10. Channel
    if (/^channel\s*[-:=]/i.test(line)) {
      const val = line.replace(/^channel\s*[-:=]\s*/i, '').trim().toLowerCase();
      data.channel = val;
      currentField = 'channel';
      continue;
    }

    // Fallback: general key-value delimiter split
    const delimIdx = line.search(/[:\-=]/);
    if (delimIdx !== -1) {
      const key = line.slice(0, delimIdx).trim().toLowerCase();
      const val = line.slice(delimIdx + 1).trim();
      if (key.includes('name') && !data.name) data.name = val;
      else if (key.includes('city') && !data.city) data.city = val;
      else if (key.includes('state') && !data.state) data.state = val;
      else if ((key.includes('pin') || key.includes('zip')) && !data.pincode) data.pincode = val;
      else if (key.includes('2') && (key.includes('phone') || key.includes('mobile')) && !data.phone2) data.phone2 = val;
      else if ((key.includes('phone') || key.includes('mobile') || key.includes('whatsapp') || key.includes('contact')) && !data.phone) data.phone = val;
      else if (key.includes('address') && !data.address) data.address = val;
      else if (key.includes('email') && !data.email) data.email = val;
      else if (currentField === 'address' && data.address) {
        data.address += ', ' + line;
      }
    } else {
      // Multi-line continuation for address
      if (currentField === 'address' && data.address) {
        data.address += ', ' + line;
      }
    }
  }

  return data;
};

const ChatCopier = ({ onParse, hasAddPermission }: { onParse: (data: any) => void; hasAddPermission: boolean }) => {
  const [text, setText] = useState('');
  const sample = `NAME- Priya Sharma\nADDRESS- 402, Elite Arcade, MG Road\nCITY- Bangalore\nSTATE- Karnataka\nPINCODE- 560001\nPHONE NUMBER 1- +91 91234 56789\nPHONE NUMBER 2- +91 98765 43210`;

  const handleParse = () => {
    if (!text.trim()) {
      Swal.fire({
        icon: 'info',
        title: 'Empty Input',
        text: 'Please paste the customer message details before creating an order.',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
      });
      return;
    }

    const data = parseCustomerChat(text);
    if (!data || (!data.name && !data.phone && !data.address)) {
      Swal.fire({
        icon: 'warning',
        title: 'Unrecognized Format',
        text: 'Please ensure fields like NAME, ADDRESS, PINCODE, or PHONE NUMBER 1 are included.',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3500,
      });
      return;
    }

    onParse(data);
    setText('');
  };

  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-150 shadow-xs flex flex-col justify-between h-[390px]">
      <div>
        <div className="flex items-center gap-2 mb-3">
          <span className="p-1.5 rounded-lg bg-[#C08C4D]/10 text-amber-600"><IconMessage /></span>
          <h4 className="font-bold text-sm text-slate-800">Chat / Coordinates Copier</h4>
        </div>
        <p className="text-[11px] text-slate-500 mb-3 leading-relaxed">
          Received customer on Instagram DM or WhatsApp?
          Paste their raw chat message directly below to auto-populate customer card nodes.
        </p>
        <textarea
          rows={8}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={sample}
          className="w-full text-xs font-mono p-3 bg-slate-50 border border-slate-200 rounded-xl focus:border-amber-400 focus:outline-none text-slate-700 resize-none transition-colors"
        />
      </div>
      <div className="flex items-center gap-2 mt-3 w-full">
        <Button size='sm' type='button' children='Load Sample Code' variant='secondary' onClick={() => setText(sample)} />
        {hasAddPermission && (
          <Button size='sm' type='button' leftIcon={<IconBolt />} children='Create Order' variant='primary' onClick={handleParse} />
        )}
      </div>
    </div>
  );
};

/* ── Bulk Status Dropdown ─────────────────────────────────── */
const BulkStatusDropdown = ({
  options,
  onSelect,
  disabled = false,
}: {
  options: { label: string; value: string; bgColor?: string; textColor?: string }[];
  onSelect: (value: string) => void;
  disabled?: boolean;
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-between gap-2.5 px-3.5 py-1.5 bg-[#FBF6ED] hover:bg-white border border-[#ECE2D2] hover:border-amber-400 rounded-xl text-xs font-extrabold text-[#461901] shadow-xs hover:shadow transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed select-none min-w-[165px]"
      >
        <span>Select Status...</span>
        <svg
          className={`h-3.5 w-3.5 text-[#461901] transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute right-0 sm:left-0 mt-2 w-[190px] rounded-2xl bg-white border border-[#ECE2D2] shadow-2xl z-50 p-1.5 overflow-hidden select-none animate-fadeIn">
          <div className="px-3 py-1.5 text-[9px] font-black uppercase tracking-wider text-[#461901] bg-[#FBF6ED] rounded-lg mb-1 border border-[#ECE2D2]/50 text-center">
            Choose Order Status
          </div>
          <div className="space-y-1">
            {options.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onSelect(opt.value);
                  setIsOpen(false);
                }}
                className="w-full text-left px-2.5 py-1 hover:bg-[#FBF6ED] rounded-lg transition-colors flex items-center justify-between cursor-pointer"
              >
                <span
                  style={{
                    backgroundColor: opt.bgColor || '#f59e0b',
                    color: opt.textColor || '#ffffff',
                  }}
                  className="inline-block px-3 py-1 text-[10px] font-black rounded-lg uppercase tracking-wider shadow-xs hover:opacity-95 transition-opacity w-full text-center"
                >
                  {opt.label}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/* ── Waiting list & Drafts panel ─────────────────────────── */
const WaitingList = ({
  patrons,
  draftPatrons = [],
  placedPatrons = [],
  onOpenQuickForm,
  onConfirm,
  onMoveToDraft,
  onRestoreFromDraft,
  onPermanentDelete,
  hasAddPermission,
  isLoading = false,
}: {
  patrons: any[];
  draftPatrons?: any[];
  placedPatrons?: any[];
  onOpenQuickForm?: () => void;
  onConfirm: (patron: any) => void;
  onMoveToDraft: (patron: any) => void;
  onRestoreFromDraft: (patron: any) => void;
  onPermanentDelete: (patron: any) => void;
  hasAddPermission: boolean;
  isLoading?: boolean;
}) => {
  const [activeTab, setActiveTab] = useState<'waiting' | 'drafts'>('waiting');

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-150 dark:border-slate-800 shadow-xs flex flex-col justify-between">
      {/* Header */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 pb-2.5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-[#461901]/10 dark:bg-amber-500/10 text-[#461901] dark:text-amber-400">
              <IconUser />
            </span>
            <div>
              <h4 className="font-semibold text-sm text-slate-800 dark:text-slate-100">
                {activeTab === 'waiting' ? 'Order Waiting List' : 'Draft Orders'}
              </h4>
            </div>
          </div>

          {/* Segmented Tab Switcher: Waiting vs Drafts */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setActiveTab('waiting')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer select-none ${activeTab === 'waiting'
                ? 'bg-white dark:bg-slate-900 text-amber-900 dark:text-amber-300 shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                }`}
            >
              <span className={`w-2 h-2 rounded-full ${activeTab === 'waiting' ? 'bg-[#C08C4D] animate-pulse' : 'bg-slate-400'}`} />
              <span>Waiting</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${activeTab === 'waiting' ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-200' : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                {patrons.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('drafts')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer select-none ${activeTab === 'drafts'
                ? 'bg-white dark:bg-slate-900 text-purple-900 dark:text-purple-300 shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                }`}
            >
              <span className={`w-2 h-2 rounded-full ${activeTab === 'drafts' ? 'bg-purple-600 animate-pulse' : 'bg-slate-400'}`} />
              <span>Drafts</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${activeTab === 'drafts' ? 'bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-200' : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                {draftPatrons.length}
              </span>
            </button>
          </div>
        </div>

        {/* Patron cards list */}
        <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1 min-h-[100px] flex flex-col justify-start">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-amber-500 border-t-transparent"></div>
            </div>
          ) : activeTab === 'waiting' ? (
            <>
              {patrons.length === 0 ? (
                <div className="text-center py-8 text-slate-400 text-xs italic">
                  No pending waiting orders at the moment.
                </div>
              ) : (
                patrons.map((p) => (
                  <div
                    key={p.id}
                    className="p-3 border bg-slate-50/50 dark:bg-slate-800/40 border-slate-150 dark:border-slate-800 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-3.5 transition-all hover:border-amber-200"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-[9px] font-extrabold tracking-wider bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 rounded text-slate-600 dark:text-slate-300">
                          {p.id}
                        </span>
                        <h5 className="font-bold text-xs text-slate-800 dark:text-slate-100">{p.name}</h5>
                        <WaitingChannelPill channel={p.channel} />
                        <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
                          Waiting
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-0.5 text-[10.5px] text-slate-500 dark:text-slate-400">
                        <p className="flex items-center gap-1.5">
                          <IconPhone /> {p.phone || 'No phone'}
                        </p>
                        {p.email && p.email.toLowerCase() !== 'n/a' && (
                          <p className="flex items-center gap-1.5 truncate">
                            <IconMail /> <span className="truncate">{p.email}</span>
                          </p>
                        )}
                        <p className="col-span-2 mt-0.5 leading-normal">
                          {p.product ? (
                            <>
                              <span className="font-bold text-slate-600 dark:text-slate-300">Product:</span> {p.product} •{' '}
                            </>
                          ) : null}
                          <span className="font-bold text-slate-600 dark:text-slate-300">Address:</span> {p.address}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 self-end md:self-center shrink-0">
                      {hasAddPermission && (
                        <button
                          type="button"
                          className="px-3 py-1.5 bg-[#461901] hover:bg-amber-900 text-amber-300 hover:text-white text-[11px] font-bold rounded-lg transition-all cursor-pointer select-none"
                          onClick={() => onConfirm(p)}
                        >
                          Confirm
                        </button>
                      )}
                      <button
                        type="button"
                        title="Move to Drafts"
                        onClick={() => onMoveToDraft(p)}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-amber-50 dark:hover:bg-slate-800 text-slate-400 hover:text-amber-700 transition-all cursor-pointer"
                      >
                        <IconX />
                      </button>
                    </div>
                  </div>
                ))
              )}
              <PlacedTrackedList patrons={placedPatrons} />
            </>
          ) : (
            <>
              {draftPatrons.length === 0 ? (
                <div className="text-center py-8 text-slate-400 text-xs italic">
                  No draft orders. Dismissed waiting orders will appear here.
                </div>
              ) : (
                draftPatrons.map((p) => (
                  <div
                    key={p.id}
                    className="p-3 border bg-purple-50/20 dark:bg-purple-950/10 border-purple-100 dark:border-purple-900/40 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-3.5 transition-all hover:border-purple-300"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-[9px] font-extrabold tracking-wider bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 rounded text-slate-600 dark:text-slate-300">
                          {p.id}
                        </span>
                        <h5 className="font-bold text-xs text-slate-800 dark:text-slate-100">{p.name}</h5>
                        <WaitingChannelPill channel={p.channel} />
                        <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                          Draft
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-0.5 text-[10.5px] text-slate-500 dark:text-slate-400">
                        <p className="flex items-center gap-1.5">
                          <IconPhone /> {p.phone || 'No phone'}
                        </p>
                        {p.email && p.email.toLowerCase() !== 'n/a' && (
                          <p className="flex items-center gap-1.5 truncate">
                            <IconMail /> <span className="truncate">{p.email}</span>
                          </p>
                        )}
                        <p className="col-span-2 mt-0.5 leading-normal">
                          {p.product ? (
                            <>
                              <span className="font-bold text-slate-600 dark:text-slate-300">Product:</span> {p.product} •{' '}
                            </>
                          ) : null}
                          <span className="font-bold text-slate-600 dark:text-slate-300">Address:</span> {p.address}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 self-end md:self-center shrink-0">
                      {hasAddPermission && (
                        <button
                          type="button"
                          className="px-3 py-1.5 bg-[#461901] hover:bg-amber-900 text-amber-300 hover:text-white text-[11px] font-bold rounded-lg transition-all cursor-pointer select-none"
                          onClick={() => onConfirm(p)}
                        >
                          Confirm
                        </button>
                      )}
                      <button
                        type="button"
                        title="Restore to Waiting List"
                        onClick={() => onRestoreFromDraft(p)}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-slate-400 hover:text-emerald-600 transition-all cursor-pointer flex items-center gap-1 text-[11px] font-bold"
                      >
                        <IconRefresh className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Restore</span>
                      </button>
                      <button
                        type="button"
                        title="Permanently Delete Draft"
                        onClick={() => onPermanentDelete(p)}
                        className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-900/40 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-500 hover:text-rose-700 transition-all cursor-pointer"
                      >
                        <IconTrashLines className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

/* ── Main page ──────────────────────────────────────────── */
const ManageOrder = () => {
  const [channelFilter, setChannelFilter] = useState<'All' | Channel>('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [deliveryFilter, setDeliveryFilter] = useState<'All' | 'speed' | 'normal'>('All');
  const [search, setSearch] = useState('');
  const [dateRange, setDateRange] = useState<Date[]>([]);
  const navigate = useNavigate();
  const location = useLocation();
  const [openQuickForm, setOpenQuickForm] = useState(false);
  const [quickFormData, setQuickFormData] = useState<any>(null);
  const [openConfirmOrder, setOpenConfirmOrder] = useState<any>(null); // store the full order object or ID
  const [openOrderView, setOpenOrderView] = useState<string | null>(null);
  const [downloadingInvoice, setDownloadingInvoice] = useState<string | null>(null);
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [shipmentOrder, setShipmentOrder] = useState<any>(null);
  const [copiedAwb, setCopiedAwb] = useState<string | null>(null);
  const [queryFilter, setQueryFilter] = useState<QueryFilterState>(() =>
    createInitialQueryState(ORDER_QUERY_FIELDS)
  );

  const {
    pinnedIds: pinnedOrderIds,
    pinnedCount,
    showPinnedOnly,
    setShowPinnedOnly,
    handlePinnedChange: handlePinnedOrderIdsChange,
    isPinned: isPinnedOrder,
    pinSelected: handleBulkPinOrders,
    unpinSelected: handleBulkUnpinOrders,
    clearAllPins: clearAllOrderPins,
  } = usePinnedRecords<any>({
    storageKey: 'shas_pinned_orders',
    getId: (o) => String(o.id ?? o.orderNo ?? ''),
    labelSingular: 'order',
    labelPlural: 'orders',
  });

  const [orders, setOrders] = useState<any[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });
  const [orderStatuses, setOrderStatuses] = useState<any[]>([]);
  const [paymentStatuses, setPaymentStatuses] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const lastSyncRef = useRef<{ count: number; last_order_id: number; last_updated: string } | null>(null);

  const fetchOrders = async (showLoadingSpinner = true) => {
    try {
      if (showLoadingSpinner) setIsLoading(true);
      const res = await orderApi.getAllOrders();
      if (res.success && Array.isArray(res.data)) {
        setOrders(res.data);
      }
    } catch (err) {
      console.error("Failed to load orders:", err);
    } finally {
      if (showLoadingSpinner) setIsLoading(false);
    }
  };

  const fetchOrderStatuses = async () => {
    try {
      const res = await orderStatusApi.getAll();
      if (res.success && Array.isArray(res.data)) {
        const activeStatuses = res.data.filter((s: any) => s.status !== false && s.status !== 0 && s.status !== '0');
        setOrderStatuses(activeStatuses);
      }
    } catch (err) {
      console.error("Failed to fetch order statuses:", err);
    }
  };

  const [selectedOrders, setSelectedOrders] = useState<any[]>([]);

  const fetchPaymentStatuses = async () => {
    try {
      const res = await paymentStatusApi.getAll();
      if (res.success && Array.isArray(res.data)) {
        const activeStatuses = res.data.filter((s: any) => s.status !== false && s.status !== 0 && s.status !== '0');
        setPaymentStatuses(activeStatuses);
      }
    } catch (err) {
      console.error("Failed to fetch payment statuses:", err);
    }
  };

  const handleBulkStatusChange = async (targetStatus: string) => {
    if (selectedOrders.length === 0) return;

    const result = await Swal.fire({
      title: 'Update Order Status?',
      text: `Change order status of ${selectedOrders.length} selected order(s) to "${targetStatus}"?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#461901',
      cancelButtonColor: '#64748b',
      confirmButtonText: `Yes, change to ${targetStatus}`,
      cancelButtonText: 'Cancel',
    });

    if (!result.isConfirmed) return;

    Swal.fire({
      title: `Updating ${selectedOrders.length} orders...`,
      allowOutsideClick: false,
      didOpen: () => {
        Swal.showLoading();
      },
    });

    try {
      const results = await Promise.allSettled(
        selectedOrders.map((ord) => orderApi.updateOrder(ord.id || ord.dbId || ord.rawId || ord.orderNo, { status: targetStatus }))
      );
      const successCount = results.filter((r) => r.status === 'fulfilled' && (r.value as any)?.success !== false).length;
      await fetchOrders();
      setSelectedOrders([]);

      if (successCount > 0) {
        Swal.fire({
          icon: 'success',
          title: 'Orders Updated',
          text: `Successfully updated ${successCount} of ${selectedOrders.length} order(s) to "${targetStatus}".`,
          toast: true,
          position: 'top-end',
          showConfirmButton: false,
          timer: 3000,
        });
      } else {
        Swal.fire({
          icon: 'error',
          title: 'Update Failed',
          text: 'Unable to update selected orders. Please check your backend permissions.',
          toast: true,
          position: 'top-end',
          showConfirmButton: false,
          timer: 3500,
        });
      }
    } catch (err) {
      console.error('Bulk update error:', err);
      Swal.fire({
        icon: 'error',
        title: 'Bulk Update Failed',
        text: 'An error occurred while updating orders.',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
      });
    }
  };

  const handleBulkPaymentStatusChange = async (targetStatus: string) => {
    if (selectedOrders.length === 0) return;

    const result = await Swal.fire({
      title: 'Update Payment Status?',
      text: `Change payment status of ${selectedOrders.length} selected order(s) to "${targetStatus}"?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#461901',
      cancelButtonColor: '#64748b',
      confirmButtonText: `Yes, change to ${targetStatus}`,
      cancelButtonText: 'Cancel',
    });

    if (!result.isConfirmed) return;

    Swal.fire({
      title: `Updating payment status for ${selectedOrders.length} orders...`,
      allowOutsideClick: false,
      didOpen: () => {
        Swal.showLoading();
      },
    });

    try {
      const results = await Promise.allSettled(
        selectedOrders.map((ord) => {
          const updatePayload: any = { payment_status: targetStatus };
          if (targetStatus.toLowerCase() === 'paid') {
            const nextStatus = orderStatuses.find((s) => s.name.toLowerCase() === 'processing' || s.name.toLowerCase() === 'confirmed')?.name || (orderStatuses.length > 0 ? orderStatuses[0].name : 'Processing');
            updatePayload.status = nextStatus;
          }
          return orderApi.updateOrder(ord.id || ord.dbId || ord.rawId || ord.orderNo, updatePayload);
        })
      );
      const successCount = results.filter((r) => r.status === 'fulfilled' && (r.value as any)?.success !== false).length;
      await fetchOrders();
      setSelectedOrders([]);

      if (successCount > 0) {
        Swal.fire({
          icon: 'success',
          title: 'Payment Status Updated',
          text: `Successfully updated payment status of ${successCount} of ${selectedOrders.length} order(s) to "${targetStatus}".`,
          toast: true,
          position: 'top-end',
          showConfirmButton: false,
          timer: 3000,
        });
      } else {
        Swal.fire({
          icon: 'error',
          title: 'Update Failed',
          text: 'Unable to update payment status for selected orders.',
          toast: true,
          position: 'top-end',
          showConfirmButton: false,
          timer: 3500,
        });
      }
    } catch (err) {
      console.error('Bulk payment status update error:', err);
      Swal.fire({
        icon: 'error',
        title: 'Update Failed',
        text: 'An error occurred while updating payment status.',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
      });
    }
  };

  const handleExportOrders = (type: 'selected' | 'all' = 'selected') => {
    let recordsToExport: any[] = [];
    let exportName = 'orders';

    if (type === 'all') {
      recordsToExport = formattedOrders;
      exportName = 'all_orders';
    } else {
      if (selectedOrders.length > 0) {
        recordsToExport = selectedOrders;
        exportName = 'selected_orders';
      } else {
        recordsToExport = filtered;
        exportName = 'filtered_orders';
      }
    }

    if (recordsToExport.length === 0) {
      Swal.fire({
        icon: 'warning',
        title: 'No Data to Export',
        text: 'There are no orders available to export.',
        confirmButtonColor: '#461901',
      });
      return;
    }

    const headers = [
      'Order ID',
      'Order No',
      'Customer',
      'Phone',
      'Channel',
      'Date',
      'Items',
      'Item Qty',
      'Chain Type',
      'Chain Qty',
      'Total Amount (₹)',
      'Payment Status',
      'Order Status',
      'Delivery Mode',
    ];

    const rows: string[][] = recordsToExport.map((ord: any) => {
      // 1. Order ID & Order No
      const orderId = String(ord.id || ord.dbId || ord.rawId || '');
      const orderNo = ord.orderNo || ord.order_no || orderId;

      // 2. Customer Name
      const customer = ord.customer || ord.customer_name || ord.name || '';

      // 3. Customer Phone
      let phoneStr = '';
      if (Array.isArray(ord.phones) && ord.phones.length > 0) {
        phoneStr = ord.phones.join(' / ');
      } else if (ord.customer_phone) {
        phoneStr = ord.customer_phone;
      } else if (ord.phone) {
        phoneStr = ord.phone;
      }

      // 4. Channel
      const channel = ord.channel || 'web';

      // 5. Date
      const dateStr = ord.orderDate || ord.date || ord.created_at || '';

      // 6. Items, Item Qty, Chain Type, Chain Qty
      let itemNames: string[] = [];
      let itemQtys: string[] = [];
      let chainTypes: string[] = [];
      let chainQtys: string[] = [];

      if (Array.isArray(ord.items) && ord.items.length > 0) {
        ord.items.forEach((i: any) => {
          const pName = i.product || i.product_name || i.name || (i.product_id ? `Product #${i.product_id}` : 'Product');
          const qty = i.qty || 1;
          const cType = i.chainType || i.chain_type || (Array.isArray(i.addons) ? i.addons.find((a: any) => a.name?.toLowerCase().includes('chain'))?.name : '') || '-';
          const cQty = i.chainQty || i.chain_qty || (cType !== '-' ? 1 : '-');

          itemNames.push(pName);
          itemQtys.push(String(qty));
          chainTypes.push(cType);
          chainQtys.push(String(cQty));
        });
      } else if (ord.product) {
        const pName = typeof ord.product === 'string' ? ord.product : (ord.product.name || `Product #${ord.product_id || ''}`);
        itemNames.push(pName);
        itemQtys.push(String(ord.qty || 1));
        chainTypes.push('-');
        chainQtys.push('-');
      }

      const itemsStr = itemNames.join('; ');
      const itemQtyStr = itemQtys.join('; ');
      const chainTypeStr = chainTypes.join('; ');
      const chainQtyStr = chainQtys.join('; ');

      // 7. Total Amount
      const totalAmount = ord.total !== undefined && ord.total !== null
        ? ord.total
        : (ord.amount !== undefined && ord.amount !== null ? ord.amount : 0);

      // 8. Payment Status
      const paymentStatus = ord.payment || ord.payment_status || 'Pending';

      // 9. Order Status
      const orderStatus = ord.status || 'Pending';

      // 10. Delivery Mode
      const deliveryMode = ord.courier || (ord.delivery_mode === 'speed' || ord.deliveryMode === 'speed' ? 'India Speed Post' : 'India Normal Post');

      return [
        orderId,
        orderNo,
        customer,
        phoneStr,
        channel,
        dateStr,
        itemsStr,
        itemQtyStr,
        chainTypeStr,
        chainQtyStr,
        String(totalAmount),
        paymentStatus,
        orderStatus,
        deliveryMode,
      ];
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
      text: `Exported ${recordsToExport.length} order(s) to CSV successfully!`,
      timer: 2000,
      showConfirmButton: false,
    });
  };

  const handleBulkDownloadInvoices = async () => {
    const list = selectedOrders.length > 0 ? selectedOrders : filtered;
    if (list.length === 0) {
      Swal.fire({
        icon: 'warning',
        title: 'No Orders Selected',
        text: 'Please select at least one order to download invoices.',
        confirmButtonColor: '#461901',
      });
      return;
    }

    try {
      Swal.fire({
        title: 'Generating Invoices PDF...',
        html: `Processing <b>1</b> / <b>${list.length}</b> orders`,
        allowOutsideClick: false,
        didOpen: () => {
          Swal.showLoading();
        },
      });

      await generateBulkInvoicesPDF(list, (current, total) => {
        const content = Swal.getHtmlContainer();
        if (content) {
          const b = content.querySelector('b');
          if (b) b.textContent = String(current);
        }
      });

      Swal.fire({
        icon: 'success',
        title: 'Invoices Downloaded!',
        text: `Generated bulk invoices PDF for ${list.length} order(s).`,
        timer: 2000,
        showConfirmButton: false,
      });
    } catch (err) {
      console.error(err);
      Swal.fire({
        icon: 'error',
        title: 'Download Failed',
        text: 'An error occurred while generating bulk invoices PDF.',
        confirmButtonColor: '#461901',
      });
    }
  };

  const handleBulkDownloadPackingSlips = async () => {
    const list = selectedOrders.length > 0 ? selectedOrders : filtered;
    if (list.length === 0) {
      Swal.fire({
        icon: 'warning',
        title: 'No Orders Selected',
        text: 'Please select at least one order to download packing slips.',
        confirmButtonColor: '#461901',
      });
      return;
    }

    try {
      Swal.fire({
        title: 'Generating Packing Slips PDF...',
        html: `Processing <b>1</b> / <b>${list.length}</b> orders`,
        allowOutsideClick: false,
        didOpen: () => {
          Swal.showLoading();
        },
      });

      await generateBulkPackingSlipsPDF(list, (current, total) => {
        const content = Swal.getHtmlContainer();
        if (content) {
          const b = content.querySelector('b');
          if (b) b.textContent = String(current);
        }
      });

      Swal.fire({
        icon: 'success',
        title: 'Packing Slips Downloaded!',
        text: `Generated bulk packing slips PDF for ${list.length} order(s).`,
        timer: 2000,
        showConfirmButton: false,
      });
    } catch (err) {
      console.error(err);
      Swal.fire({
        icon: 'error',
        title: 'Download Failed',
        text: 'An error occurred while generating bulk packing slips PDF.',
        confirmButtonColor: '#461901',
      });
    }
  };

  const handleBulkShipViaIndiaPost = async () => {
    const list = selectedOrders.length > 0 ? selectedOrders : filtered;
    if (list.length === 0) {
      Swal.fire({
        icon: 'warning',
        title: 'No Orders Selected',
        text: 'Please select at least one order to dispatch via India Post.',
        confirmButtonColor: '#990000',
      });
      return;
    }

    const unShipped = list.filter((o: any) => !o.hasShipment);
    if (unShipped.length === 0) {
      Swal.fire({
        icon: 'info',
        title: 'Already Dispatched',
        text: 'All selected orders already have shipments created in India Post.',
        confirmButtonColor: '#990000',
      });
      return;
    }

    const result = await Swal.fire({
      title: 'Dispatch via India Post?',
      text: `Create shipments and generate India Post AWBs for ${unShipped.length} order(s)?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#990000',
      confirmButtonText: 'Yes, Ship via India Post',
    });

    if (result.isConfirmed) {
      Swal.fire({
        title: 'Dispatching Shipments...',
        text: 'Booking consignments with India Post...',
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading(),
      });

      try {
        const orderIds = unShipped.map((o: any) => o.id || o.rawId || o.orderNo);
        const res = await shipmentApi.bulkCreateShipments({ order_ids: orderIds });

        if (res.success) {
          await fetchOrders();
          setSelectedOrders([]);
          Swal.fire({
            icon: 'success',
            title: 'Bulk Dispatch Completed!',
            text: `Successfully created ${res.created_count || unShipped.length} shipment(s) in India Post!`,
            confirmButtonColor: '#990000',
          });
        } else {
          Swal.fire({
            icon: 'error',
            title: 'India Post Rejected Shipment',
            text: res.message || res.skipped?.[0]?.reason || 'India Post did not create the shipment.',
            confirmButtonColor: '#990000',
          });
        }
      } catch (err: any) {
        console.error(err);
        Swal.fire({
          icon: 'error',
          title: 'Dispatch Failed',
          text: err.response?.data?.message || 'Failed to dispatch orders to India Post.',
        });
      }
    }
  };

  useEffect(() => {
    // 1. Concurrent initial loading
    const loadAll = async () => {
      setIsLoading(true);
      try {
        await Promise.allSettled([
          fetchOrders(false),
          fetchOrderStatuses(),
          fetchPaymentStatuses(),
        ]);
      } finally {
        setIsLoading(false);
      }
    };

    loadAll();

    // 2. Real-time update listener (triggered whenever orders or settings are updated across the app)
    const handleOrderUpdate = () => {
      fetchOrders(false);
      fetchOrderStatuses();
      fetchPaymentStatuses();
    };
    window.addEventListener('ordersUpdated', handleOrderUpdate);

    // 3. Lightweight background change-detection probe every 15s (only downloads orders if changed)
    const interval = setInterval(async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const probe = await orderApi.syncCheck();
        if (probe?.success) {
          const prev = lastSyncRef.current;
          const changed = !prev
            || prev.count !== probe.count
            || prev.last_order_id !== probe.last_order_id
            || prev.last_updated !== probe.last_updated;
          lastSyncRef.current = {
            count: probe.count,
            last_order_id: probe.last_order_id,
            last_updated: probe.last_updated,
          };
          if (changed && prev !== null) {
            fetchOrders(false);
          }
        }
      } catch {
        // Ignore transient sync check errors
      }
    }, 15000);

    return () => {
      window.removeEventListener('ordersUpdated', handleOrderUpdate);
      clearInterval(interval);
    };
  }, []);

  const hasAddPermission = useMemo(() => {
    if (!currentUser) return true;
    if (currentUser.role === 'Super Admin' || currentUser.email === 'admin@shas.com') return true;
    return !!currentUser.permissions?.['Orders & Billing']?.Add;
  }, [currentUser]);

  const hasEditPermission = useMemo(() => {
    if (!currentUser) return true;
    if (currentUser.role === 'Super Admin' || currentUser.email === 'admin@shas.com') return true;
    return !!currentUser.permissions?.['Orders & Billing']?.Edit;
  }, [currentUser]);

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

  // Transform backend orders to the format expected by the UI table
  const formattedOrders = useMemo(() => {
    return orders.map((o: any) => {
      const dateStr = o.date || o.created_at || o.updated_at;
      const dateObj = dateStr ? new Date(dateStr) : new Date();

      let parsedItems: any[] = [];
      if (Array.isArray(o.items) && o.items.length > 0) {
        parsedItems = o.items.map((it: any) => ({
          product: it.product_name || (it.product_id ? `Product #${it.product_id}` : 'Product'),
          qty: it.qty || 1,
          price: it.price || 0,
        }));
      } else if (o.product?.name || o.product_name || (o.product_id && o.product_id !== 0)) {
        parsedItems = [{
          product: o.product?.name || o.product_name || `Product #${o.product_id}`,
          qty: o.qty || 1,
          price: o.amount || 0,
        }];
      }

      return {
        id: o.id.toString(),
        rawId: Number(o.id) || 0,
        rawTimestamp: dateObj.getTime(),
        orderNo: o.order_no || `#${o.id}`,
        productId: o.product_id,
        customer: o.customer_name || 'Guest Customer',
        email: o.customer_email || 'N/A',
        channel: o.channel || 'web',
        deliveryMode: o.delivery_mode || (Array.isArray(o.items) && o.items.find((it: any) => it.delivery_mode)?.delivery_mode) || (Number(o.shipping_fee) > 0 ? 'speed' : 'normal'),
        shippingFee: Number(o.shipping_fee) || 0,
        discount: Number(o.discount) || 0,
        date: dateObj.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
        total: o.amount,
        payment: o.payment_status || 'Pending',
        status: o.status || 'Pending',
        orderDate: dateObj.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
        shipmentid: o.shipment?.shipment_no || (o.shipment_id ? `SHP-${o.shipment_id}` : '-'),
        awbCode: o.awb_code || o.shipment?.awb_code || '',
        trackingUrl: (o.tracking_url && !o.tracking_url.includes('parcelsapp'))
          ? o.tracking_url
          : (o.awb_code || o.shipment?.awb_code ? 'https://www.indiapost.gov.in' : null),
        hasShipment: !!(o.shipment_id || o.awb_code || o.shipment),
        courier: o.shipment?.courier_name || (o.delivery_mode === 'speed' ? 'India Speed Post' : 'India Normal Post'),
        city: o.shipment?.city || '-',
        state: o.shipment?.state || '-',
        pincode: o.shipment?.pincode || '-',
        phones: o.customer_phone ? o.customer_phone.split(',').map((p: string) => p.trim()).filter(Boolean) : [],
        items: parsedItems.length > 0 ? parsedItems : [{ product: 'Awaiting product selection', qty: o.qty || 0 }],
        dbOrder: o,
      };
    });
  }, [orders]);

  // Separate waiting list patrons (Pending orders)
  const waitingPatrons = useMemo(() => {
    return formattedOrders
      .filter((o: any) => (o.status || '').toLowerCase() === 'pending')
      .map((o: any) => {
        const itemSummary = o.items.filter((i: any) => i.product !== 'Awaiting product selection').map((i: any) => `${i.product} (${i.qty})`).join(', ');
        return {
          id: o.orderNo, // Use orderNo as display ID
          dbId: o.id, // Keep the actual db ID
          name: o.customer,
          channel: o.channel as Channel,
          phone: o.phones.length > 0 ? o.phones.join(' / ') : 'No Phone',
          email: (o.email && o.email.toLowerCase() !== 'n/a') ? o.email : '',
          product: itemSummary,
          productId: o.productId,
          qty: o.items[0]?.qty || 1,
          address: o.dbOrder?.shipping_address || 'No address provided',
        };
      });
  }, [formattedOrders]);

  // Separate draft patrons (Draft orders)
  const draftPatrons = useMemo(() => {
    return formattedOrders
      .filter((o: any) => (o.status || '').toLowerCase() === 'draft')
      .map((o: any) => {
        const itemSummary = o.items.filter((i: any) => i.product !== 'Awaiting product selection').map((i: any) => `${i.product} (${i.qty})`).join(', ');
        return {
          id: o.orderNo,
          dbId: o.id,
          name: o.customer,
          channel: o.channel as Channel,
          phone: o.phones.length > 0 ? o.phones.join(' / ') : 'No Phone',
          email: (o.email && o.email.toLowerCase() !== 'n/a') ? o.email : '',
          product: itemSummary,
          productId: o.productId,
          qty: o.items[0]?.qty || 1,
          address: o.dbOrder?.shipping_address || 'No address provided',
        };
      });
  }, [formattedOrders]);

  // Separate placed & tracked patrons (Confirmed orders)
  const placedPatrons = useMemo(() => {
    return formattedOrders
      .filter((o: any) => o.status === 'Confirmed')
      .map((o: any) => ({
        id: o.orderNo,
        dbId: o.id,
        name: o.customer,
        channel: o.channel as Channel,
        phone: o.phones[0],
        email: (o.email && o.email.toLowerCase() !== 'n/a') ? o.email : '',
        product: o.items.map((i: any) => `${i.product} (${i.qty})`).join(', '),
        qty: o.items.reduce((sum: number, i: any) => sum + (i.qty || 1), 0),
        address: o.dbOrder?.shipping_address || 'No address provided',
      }));
  }, [formattedOrders]);

  const confirmedOrders = useMemo(
    () => formattedOrders.filter((o) => !['pending', 'draft'].includes((o.status || '').toLowerCase())),
    [formattedOrders]
  );

  const dynamicOrderQueryFields = useMemo(
    () => discoverDynamicFields(confirmedOrders, ORDER_QUERY_FIELDS),
    [confirmedOrders]
  );

  const filtered = useMemo(() => {
    const queryActive = isQueryActive(queryFilter);

    return confirmedOrders.filter((o) => {
      if (showPinnedOnly && !isPinnedOrder(o)) return false;
      if (queryActive && !evaluateQueryFilter(o, queryFilter, dynamicOrderQueryFields, isPinnedOrder)) return false;
      if (channelFilter !== 'All' && o.channel !== channelFilter) return false;
      if (statusFilter !== 'All' && o.payment !== statusFilter) return false;
      if (deliveryFilter !== 'All' && o.deliveryMode !== deliveryFilter) return false;

      const q = search.trim().toLowerCase();
      if (q) {
        const channelLabel = CHANNEL_LABEL[o.channel as Channel] || '';
        const itemsText = Array.isArray(o.items)
          ? o.items.map((it: any) => `${it?.product || ''} (${it?.qty || 1})`).join(' ')
          : '';
        const phonesText = Array.isArray(o.phones) ? o.phones.join(' ') : '';
        const haystack = [
          o.orderNo,
          o.customer,
          phonesText,
          o.email,
          o.channel,
          channelLabel,
          o.date,
          o.orderDate,
          itemsText,
          o.total,
          o.payment,
          o.status,
          o.courier,
          o.awbCode,
          o.shipmentid,
          o.city,
          o.state,
          o.pincode,
          o.dbOrder?.shipping_address,
        ]
          .filter((v) => v !== null && v !== undefined)
          .join(' ')
          .toLowerCase();

        if (!haystack.includes(q)) return false;
      }

      // Date range filtering
      if (dateRange.length === 2 && dateRange[0] && dateRange[1]) {
        const start = new Date(dateRange[0]);
        start.setHours(0, 0, 0, 0);
        const end = new Date(dateRange[1]);
        end.setHours(23, 59, 59, 999);
        if (o.rawTimestamp < start.getTime() || o.rawTimestamp > end.getTime()) {
          return false;
        }
      }

      return true;
    });
  }, [
    confirmedOrders,
    channelFilter,
    statusFilter,
    deliveryFilter,
    search,
    dateRange,
    showPinnedOnly,
    isPinnedOrder,
    queryFilter,
    dynamicOrderQueryFields,
  ]);

  const columns = [
    {
      accessor: 'orderNo',
      title: 'Order ID',
      sortable: true,
      width: 145,
      render: (o: any) => (
        <div className="flex items-center gap-1.5 flex-wrap">
          <span
            className="text-xs font-mono font-extrabold text-rose-600 hover:underline cursor-pointer"
            onClick={() => setOpenOrderView(o.id)}
          >
            {o.orderNo}
          </span>
          {o.deliveryMode === 'speed' && (
            <SpeedPostBadge fee={o.shippingFee} />
          )}
          {o.awbCode && (
            <span
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9.5px] font-mono font-bold bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 cursor-pointer transition select-none"
              title="Click to copy India Post tracking link"
              onClick={(e) => {
                e.stopPropagation();
                if (o.awbCode) {
                  navigator.clipboard.writeText(o.awbCode);
                }
                const officialUrl = 'https://www.indiapost.gov.in';
                const url = (o.trackingUrl && !o.trackingUrl.includes('parcelsapp')) ? o.trackingUrl : officialUrl;
                setCopiedAwb(o.awbCode);
                setTimeout(() => setCopiedAwb(null), 2000);
                Swal.fire({
                  icon: 'success',
                  title: 'Consignment Copied!',
                  text: `AWB ${o.awbCode} copied. Opening official India Post tracking portal...`,
                  toast: true,
                  position: 'top-end',
                  showConfirmButton: false,
                  timer: 2500,
                });
                window.open(url, '_blank');
              }}
            >
              <IconTruck className="w-3 h-3 text-blue-600" />
              <span>{copiedAwb === o.awbCode ? 'COPIED!' : o.awbCode}</span>
            </span>
          )}
        </div>
      ),
    },
    {
      accessor: 'customer',
      title: 'Customer',
      width: 150,
      render: (o: any) => (
        <div>
          <p className="text-xs font-bold text-slate-850 truncate max-w-[140px]">
            {o.customer}
          </p>
          <p className="text-[10px] text-slate-400 truncate max-w-[140px]">
            {o.phones?.[0] || o.email}
          </p>
        </div>
      ),
    },
    {
      accessor: 'channel',
      title: 'Channel',
      width: 110,
      render: (o: any) => <ChannelPill channel={o.channel} />,
    },
    {
      accessor: 'date',
      title: 'Date',
      sortable: true,
      width: 90,
      render: (o: any) => (
        <div className="text-center text-xs font-bold text-slate-400">
          {o.date}
        </div>
      ),
    },
    {
      accessor: "items",
      title: "Items",
      render: (o: Order) => {
        const itemText = o.items.map((item) => `${item.product} (${item.qty})`).join(", ");
        return (
          <div className="text-xs truncate max-w-[220px]" title={itemText}>
            {itemText}
          </div>
        );
      },
    },
    {
      accessor: 'total',
      title: 'Total',
      sortable: true,
      width: 100,
      render: (o: Order) => (
        <div className="text-right text-xs font-bold text-slate-900 font-mono">
          ₹{o.total.toLocaleString('en-IN')}
        </div>
      ),
    },
    {
      accessor: 'payment',
      title: 'Payment',
      width: 135,
      render: (o: any) => {
        // Website orders are managed by WooCommerce: display as status badge
        if (o.channel === 'web') {
          const matched = paymentStatuses.find((s) => s.name.toLowerCase() === (o.payment || '').toLowerCase());
          const bg = matched?.bgColor || (o.payment === 'Paid' ? '#10b981' : o.payment === 'Unpaid' ? '#f43f5e' : '#f59e0b');
          const text = matched?.textColor || '#ffffff';
          return (
            <div className="text-center">
              <span
                style={{ backgroundColor: bg, color: text }}
                className="inline-block px-3 py-1 text-[10px] font-extrabold rounded-full uppercase tracking-wider shadow-xs"
              >
                {o.payment || 'Pending'}
              </span>
            </div>
          );
        }

        const dropdownOptions = paymentStatuses.map((s) => ({
          label: s.name.toUpperCase(),
          value: s.name,
          bgColor: s.bgColor,
          textColor: s.textColor
        }));

        return (
          <div className="text-center">
            <PremiumDropdown
              value={o.payment}
              options={dropdownOptions}
              disabled={!hasEditPermission}
              onChange={async (newVal) => {
                Swal.fire({
                  title: 'Updating Payment...',
                  allowOutsideClick: false,
                  didOpen: () => {
                    Swal.showLoading();
                  }
                });
                try {
                  const updatePayload: any = { payment_status: newVal };
                  if (newVal.toLowerCase() === 'paid') {
                    const nextStatus = orderStatuses.find((s) => s.name.toLowerCase() === 'processing' || s.name.toLowerCase() === 'confirmed')?.name || (orderStatuses.length > 0 ? orderStatuses[0].name : 'Processing');
                    updatePayload.status = nextStatus;
                  }
                  await orderApi.updateOrder(o.id, updatePayload);
                  await fetchOrders();
                  Swal.fire({
                    icon: 'success',
                    title: newVal.toLowerCase() === 'paid' ? `Payment Marked Paid & Status Set to ${updatePayload.status}` : 'Payment Updated',
                    toast: true,
                    position: 'top-end',
                    showConfirmButton: false,
                    timer: 2000,
                  });
                } catch (err) {
                  console.error(err);
                  Swal.fire({ icon: 'error', title: 'Update Failed', toast: true, position: 'top-end', showConfirmButton: false, timer: 2000 });
                }
              }}
            />
          </div>
        );
      },
    },
    {
      accessor: 'status',
      title: 'Order Status',
      width: 150,
      render: (o: any) => {
        // Website orders are managed by WooCommerce: display as status badge
        if (o.channel === 'web') {
          const matched = orderStatuses.find((s) => s.name.toLowerCase() === (o.status || '').toLowerCase());
          const bg = matched?.bgColor || (o.status === 'Delivered' ? '#10b981' : o.status === 'Cancelled' ? '#6b7280' : '#3b82f6');
          const text = matched?.textColor || '#ffffff';
          return (
            <div className="flex items-center justify-center">
              <span
                style={{ backgroundColor: bg, color: text }}
                className="inline-block px-3 py-1 text-[10px] font-extrabold rounded-full uppercase tracking-wider shadow-xs"
              >
                {o.status || 'Pending'}
              </span>
            </div>
          );
        }

        const dropdownOptions = orderStatuses.map((s) => ({
          label: s.name.toUpperCase(),
          value: s.name,
          bgColor: s.bgColor,
          textColor: s.textColor
        }));

        return (
          <div className="flex items-center justify-center">
            <PremiumDropdown
              value={o.status}
              options={dropdownOptions}
              disabled={!hasEditPermission}
              onChange={async (newVal) => {
                Swal.fire({
                  title: 'Updating Status...',
                  allowOutsideClick: false,
                  didOpen: () => {
                    Swal.showLoading();
                  }
                });
                try {
                  await orderApi.updateOrder(o.id, { status: newVal });
                  await fetchOrders();
                  Swal.fire({ icon: 'success', title: 'Status Updated', toast: true, position: 'top-end', showConfirmButton: false, timer: 2000 });
                } catch (err) {
                  console.error(err);
                  Swal.fire({ icon: 'error', title: 'Update Failed', toast: true, position: 'top-end', showConfirmButton: false, timer: 2000 });
                }
              }}
            />
          </div>
        );
      },
    },
    {
      accessor: 'action',
      title: 'Action',
      width: 125,
      render: (o: any) => (
        <div className="flex items-center justify-center gap-1.5">
          <button
            type="button"
            title="View Order Details"
            onClick={() => {
              setOpenOrderView(o.id || o.dbId || o.rawId || o.orderNo);
            }}
            className="p-1.5 rounded-lg border border-slate-200 hover:border-blue-400 bg-white hover:bg-blue-50 text-slate-600 hover:text-blue-700 transition-all cursor-pointer shadow-xs"
          >
            <IconEye className="w-4 h-4 text-blue-600" />
          </button>
          <button
            type="button"
            title="Edit Order"
            onClick={() => {
              navigate(`/orders/confirm_placement/${o.id || o.dbId || o.rawId}`);
            }}
            className="p-1.5 rounded-lg border border-slate-200 hover:border-amber-400 bg-white hover:bg-amber-50 text-slate-600 hover:text-amber-900 transition-all cursor-pointer shadow-xs"
          >
            <IconPencil className="w-4 h-4 text-amber-900" />
          </button>
          {o.hasShipment ? (
            <button
              type="button"
              title="Copy India Post Tracking Link"
              onClick={() => {
                if (o.awbCode) {
                  navigator.clipboard.writeText(o.awbCode);
                }
                const officialUrl = 'https://www.indiapost.gov.in';
                const url = (o.trackingUrl && !o.trackingUrl.includes('parcelsapp')) ? o.trackingUrl : officialUrl;
                Swal.fire({
                  icon: 'success',
                  title: 'Consignment Copied!',
                  text: `AWB ${o.awbCode} copied. Opening official India Post tracking portal...`,
                  toast: true,
                  position: 'top-end',
                  showConfirmButton: false,
                  timer: 2500,
                });
                window.open(url, '_blank');
              }}
              className="p-1.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 transition-all cursor-pointer shadow-xs"
            >
              <IconLink className="w-4 h-4 text-blue-600" />
            </button>
          ) : (
            <button
              type="button"
              title="Dispatch via India Post"
              onClick={() => {
                setShipmentOrder(o.dbOrder || o);
              }}
              className="p-1.5 rounded-lg border border-red-300 bg-red-50 hover:bg-red-100 text-[#990000] transition-all cursor-pointer shadow-xs"
            >
              <IconTruck className="w-4 h-4 text-[#990000]" />
            </button>
          )}
        </div>
      ),
    },
  ];

  const stats: StatCardData[] = useMemo(() => {
    const getChannelBreakdown = (orderList: any[]) => [
      {
        name: 'Website',
        icon: <IconGlobe className="w-4 h-4 text-indigo-600" />,
        count: orderList.filter((o) => (o.channel || 'web').toLowerCase() === 'web').length,
        bgColor: 'bg-indigo-50/90',
        borderColor: 'border-indigo-200',
        textColor: 'text-indigo-800',
      },
      {
        name: 'WhatsApp',
        icon: <IconWhatsapp className="w-4 h-4 text-emerald-600" />,
        count: orderList.filter((o) => (o.channel || '').toLowerCase() === 'whatsapp').length,
        bgColor: 'bg-emerald-50/90',
        borderColor: 'border-emerald-200',
        textColor: 'text-emerald-800',
      },
      {
        name: 'Instagram',
        icon: <IconInstagram className="w-4 h-4 text-pink-600" />,
        count: orderList.filter((o) => (o.channel || '').toLowerCase() === 'instagram').length,
        bgColor: 'bg-pink-50/90',
        borderColor: 'border-pink-200',
        textColor: 'text-pink-800',
      },
    ];

    const totalOrders = orders;
    const processingOrders = orders.filter((o) =>
      ['processing', 'confirmed', 'packed'].includes((o.status || '').toLowerCase())
    );
    const shippedOrders = orders.filter((o) =>
      ['shipped', 'delivered', 'completed'].includes((o.status || '').toLowerCase())
    );

    return [
      {
        label: "TOTAL ORDERS",
        value: totalOrders.length,
        subtitle: "orders",
        color: "purple",
        icon: <IconShoppingBag />,
        channels: getChannelBreakdown(totalOrders),
      },
      {
        label: "PROCESSING",
        value: processingOrders.length,
        subtitle: "orders",
        color: "yellow",
        icon: <IconClock />,
        channels: getChannelBreakdown(processingOrders),
      },
      {
        label: "SHIPPED",
        value: shippedOrders.length,
        subtitle: "orders",
        color: "blue",
        icon: <IconBox />,
        channels: getChannelBreakdown(shippedOrders),
      },
    ];
  }, [orders]);

  const handleMoveToDraft = async (patron: any) => {
    try {
      await orderApi.updateOrder(patron.dbId, { status: 'Draft' });
      setOrders((prev) =>
        prev.map((o) => (o.id.toString() === patron.dbId.toString() ? { ...o, status: 'Draft' } : o))
      );
      Swal.fire({
        icon: 'info',
        title: 'Moved to Drafts',
        text: `Order ${patron.id} (${patron.name}) moved to Drafts.`,
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
      });
    } catch (err) {
      console.error('Failed to move order to draft:', err);
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'Failed to move order to draft. Please try again.',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
      });
    }
  };

  const handleRestoreFromDraft = async (patron: any) => {
    try {
      await orderApi.updateOrder(patron.dbId, { status: 'Pending' });
      setOrders((prev) =>
        prev.map((o) => (o.id.toString() === patron.dbId.toString() ? { ...o, status: 'Pending' } : o))
      );
      Swal.fire({
        icon: 'success',
        title: 'Restored to Waiting List',
        text: `Order ${patron.id} (${patron.name}) moved back to Waiting List.`,
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
      });
    } catch (err) {
      console.error('Failed to restore order:', err);
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'Failed to restore order. Please try again.',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
      });
    }
  };

  const handlePermanentDelete = async (patron: any) => {
    const result = await Swal.fire({
      title: 'Permanently Delete Draft?',
      text: `Are you sure you want to permanently delete draft order ${patron.id} (${patron.name})? This action cannot be undone.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Yes, permanently delete',
      cancelButtonText: 'Cancel',
    });

    if (result.isConfirmed) {
      try {
        await orderApi.deleteOrder(patron.dbId);
        setOrders((prev) => prev.filter((o) => o.id.toString() !== patron.dbId.toString()));
        Swal.fire({
          icon: 'success',
          title: 'Draft Deleted',
          text: 'The draft order was permanently deleted.',
          toast: true,
          position: 'top-end',
          showConfirmButton: false,
          timer: 3000,
        });
      } catch (err) {
        console.error('Failed to delete draft order:', err);
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: 'Failed to delete draft order. Please try again.',
          toast: true,
          position: 'top-end',
          showConfirmButton: false,
          timer: 3000,
        });
      }
    }
  };

  return (
    <>
      <div className="space-y-4">
        {/* Page header */}
        <div className="flex flex-col md:flex-row md:items-center justify-end gap-4">
          <CircularTab
            tabs={tabs}
            activeTab={activeTab}
            onChange={(val) => navigate(val)}
          />
        </div>

        <StatsOverview stats={stats} columns={3} />
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-2">
          <div className="xl:col-span-4">
            <ChatCopier
              hasAddPermission={hasAddPermission}
              onParse={(data) => {
                setQuickFormData(data);
                setOpenQuickForm(true);
              }}
            />
          </div>
          <div className="xl:col-span-8">
            <WaitingList
              patrons={waitingPatrons}
              draftPatrons={draftPatrons}
              placedPatrons={placedPatrons}
              hasAddPermission={hasAddPermission}
              isLoading={isLoading}
              onOpenQuickForm={() => {
                setQuickFormData(null);
                setOpenQuickForm(true);
              }}
              onConfirm={(patron) => navigate(`/orders/confirm_placement/${patron.dbId || patron.id}`)}
              onMoveToDraft={handleMoveToDraft}
              onRestoreFromDraft={handleRestoreFromDraft}
              onPermanentDelete={handlePermanentDelete}
            />
          </div>
        </div>
        <QueryBuilderBar
          records={confirmedOrders}
          baseFields={ORDER_QUERY_FIELDS}
          value={queryFilter}
          onChange={setQueryFilter}
          pinnedCount={pinnedCount}
          showPinnedOnly={showPinnedOnly}
          onTogglePinnedOnly={() => setShowPinnedOnly((prev) => !prev)}
          onClearAllPins={clearAllOrderPins}
          presetStorageKey="shas_saved_queries_orders"
          totalCount={confirmedOrders.length}
          filteredCount={filtered.length}
          entityLabel="orders"
        />

        <Toolbar
          search={{
            value: search,
            onChange: setSearch,
            placeholder: "Search orders by ID, customer, phone, channel, date, item...",
          }}
          dateRange={{
            value: dateRange,
            onChange: setDateRange,
            placeholder: "Select Date Range",
          }}
          filterIcon={
            <button
              type="button"
              className="w-8 h-8 rounded-lg text-amber-800 flex items-center justify-center "
            >
              <IconFilter />
            </button>
          }
          filters={[
            {
              key: "channel",
              placeholder: "All Channels",
              value:
                channelFilter === "All"
                  ? null
                  : channelOptions.find((c) => c.value === channelFilter) || { label: channelFilter, value: channelFilter },
              onChange: (val) => setChannelFilter((val?.value as any) || "All"),
              options: channelOptions,
            },
            {
              key: "delivery",
              placeholder: "All Delivery",
              value:
                deliveryFilter === "All"
                  ? null
                  : { label: deliveryFilter === "speed" ? "⚡ Speed Post" : "Normal Post", value: deliveryFilter },
              onChange: (val) => setDeliveryFilter((val?.value as any) || "All"),
              options: [
                { label: "All Delivery", value: "All" },
                { label: "⚡ Speed Post", value: "speed" },
                { label: "Normal Post", value: "normal" },
              ],
            },
            {
              key: "status",
              placeholder: "All Status",
              value:
                statusFilter === "All"
                  ? null
                  : { label: statusFilter, value: statusFilter },
              onChange: (val) => setStatusFilter(val?.value || "All"),
              options: [
                { label: "All Status", value: "All" },
                ...paymentStatuses.map((s) => ({ label: s.name, value: s.name })),
              ],
            },
          ]}
          action={
            <Dropdown
              button={
                <span>
                  Actions ({selectedOrders.length})
                </span>
              }
              btnClassName="px-3 py-2 rounded-md bg-[#461901] text-white text-sm font-semibold hover:bg-[#5a2101] transition cursor-pointer shadow-xs"
              placement="bottom-end"
            >
              <div className="w-64 rounded-md border bg-white shadow-md py-1">
                <button
                  type="button"
                  className="w-full px-3 py-2 text-left hover:bg-amber-100 text-sm text-gray-800 font-medium transition cursor-pointer"
                  onClick={() => handleExportOrders('selected')}
                >
                  {selectedOrders.length > 0
                    ? `Export Selected (${selectedOrders.length})`
                    : `Export Current View (${filtered.length})`}
                </button>
                <button
                  type="button"
                  className="w-full px-3 py-2 text-left hover:bg-amber-100 text-sm text-gray-800 font-medium transition cursor-pointer"
                  onClick={() => handleExportOrders('all')}
                >
                  Export All Orders ({orders.length})
                </button>
                <hr className="my-1 border-gray-200" />
                <button
                  type="button"
                  className="w-full px-3 py-2 text-left hover:bg-amber-100 text-sm text-gray-800 font-medium transition cursor-pointer"
                  onClick={handleBulkDownloadInvoices}
                >
                  {selectedOrders.length > 0
                    ? `Download Invoices (${selectedOrders.length})`
                    : `Download Invoices (${filtered.length})`}
                </button>
                <button
                  type="button"
                  className="w-full px-3 py-2 text-left hover:bg-amber-100 text-sm text-gray-800 font-medium transition cursor-pointer"
                  onClick={handleBulkDownloadPackingSlips}
                >
                  {selectedOrders.length > 0
                    ? `Download Packing Slips (${selectedOrders.length})`
                    : `Download Packing Slips (${filtered.length})`}
                </button>
                <hr className="my-1 border-gray-200" />
                <button
                  type="button"
                  className="w-full px-3 py-2 text-left hover:bg-red-50 text-sm text-[#990000] font-semibold transition cursor-pointer flex items-center gap-2"
                  onClick={handleBulkShipViaIndiaPost}
                >
                  <IconTruck className="w-4 h-4 text-[#990000]" />
                  Ship via India Post ({selectedOrders.length > 0 ? selectedOrders.length : 'All'})
                </button>
                <hr className="my-1 border-gray-200" />
                <button
                  type="button"
                  className="w-full px-3 py-2 text-left hover:bg-amber-100 text-sm text-amber-900 font-semibold transition cursor-pointer"
                  onClick={() => {
                    if (selectedOrders.length === 0) {
                      Swal.fire({
                        icon: 'warning',
                        title: 'No Orders Selected',
                        text: 'Please select at least one order from the table to update status.',
                        confirmButtonColor: '#461901',
                      });
                      return;
                    }
                    setIsStatusModalOpen(true);
                  }}
                >
                  Status Update
                </button>
                {selectedOrders.length > 0 && (
                  <>
                    <hr className="my-1 border-gray-200" />
                    <button
                      type="button"
                      className="w-full px-3 py-2 text-left hover:bg-amber-50 text-sm text-amber-900 font-medium transition cursor-pointer flex items-center gap-2"
                      onClick={() => handleBulkPinOrders(selectedOrders)}
                    >
                      <IconPin className="w-4 h-4 text-amber-600" fill={true} />
                      Pin Selected ({selectedOrders.length})
                    </button>
                    <button
                      type="button"
                      className="w-full px-3 py-2 text-left hover:bg-gray-50 text-sm text-gray-700 font-medium transition cursor-pointer flex items-center gap-2"
                      onClick={() => handleBulkUnpinOrders(selectedOrders)}
                    >
                      <IconPin className="w-4 h-4 text-gray-400" />
                      Unpin Selected ({selectedOrders.length})
                    </button>
                    <hr className="my-1 border-gray-200" />
                    <button
                      type="button"
                      className="w-full px-3 py-2 text-left hover:bg-rose-50 text-sm text-rose-700 font-medium transition cursor-pointer"
                      onClick={() => setSelectedOrders([])}
                    >
                      Clear Selection ({selectedOrders.length})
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
          initialSortStatus={{ columnAccessor: 'date', direction: 'desc' }}
          enableCheckbox={true}
          enablePin={true}
          pinnedIds={pinnedOrderIds}
          onPinnedChange={handlePinnedOrderIdsChange}
          pinStorageKey="shas_pinned_orders"
          selectedRecords={selectedOrders}
          onSelectedRecordsChange={setSelectedOrders}
        />
      </div>
      <QuickOrderAdd
        open={openQuickForm}
        setOpen={setOpenQuickForm}
        initialData={quickFormData}
        onSuccess={() => fetchOrders()}
      />

      <ConfirmOrder
        open={!!openConfirmOrder}
        setOpen={setOpenConfirmOrder}
        patron={openConfirmOrder}
        orderStatuses={orderStatuses}
        paymentStatuses={paymentStatuses}
        onSuccess={() => {
          fetchOrders();
          setOpenConfirmOrder(null);
        }}
      />

      <ViewOrder
        open={!!openOrderView}
        orderId={openOrderView}
        setOpen={setOpenOrderView}
        orderStatuses={orderStatuses}
        paymentStatuses={paymentStatuses}
      />

      <OrderStatusUpdateModal
        open={isStatusModalOpen}
        onClose={() => setIsStatusModalOpen(false)}
        selectedCount={selectedOrders.length}
        orderStatuses={orderStatuses}
        paymentStatuses={paymentStatuses}
        onConfirmOrderStatus={(targetStatus) => handleBulkStatusChange(targetStatus)}
        onConfirmPaymentStatus={(targetStatus) => handleBulkPaymentStatusChange(targetStatus)}
      />

      <CreateShipmentModal
        open={!!shipmentOrder}
        order={shipmentOrder}
        onClose={() => setShipmentOrder(null)}
        onSuccess={() => fetchOrders()}
      />
    </>
  );
};

export default ManageOrder;
