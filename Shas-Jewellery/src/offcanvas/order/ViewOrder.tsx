import { useMemo, useState, useEffect } from "react";
import Offcanvas from "../../components/Offcanvas";
import IconDownload from "../../components/Icon/IconDownload";
import IconCalendar from "../../components/Icon/IconCalendar";
import IconMapPin from "../../components/Icon/IconMapPin";
import IconTruck from "../../components/Icon/IconTruck";
import IconLink from "../../components/Icon/IconLink";
import IconCopy from "../../components/Icon/IconCopy";
import CreateShipmentModal from "../../modal/CreateShipmentModal";
import Swal from "sweetalert2";
import { generatePackingSlipPDF } from "../../utils/generatePackingSlipPDF";
import { generateInvoicePDF } from "../../utils/generateInvoicePDF";
import { orderApi } from "../../api/orderApi";
import { INITIAL_ORDERS } from "../../pages/Orders";

const paymentStyles: any = {
  Paid: {
    active: "bg-emerald-600 text-white border-emerald-700",
    inactive: "text-emerald-600 border-emerald-200 hover:bg-emerald-50",
  },
  Unpaid: {
    active: "bg-amber-500 text-white border-amber-600",
    inactive: "text-amber-600 border-amber-200 hover:bg-amber-50",
  },
  Pending: {
    active: "bg-slate-500 text-white border-slate-600",
    inactive: "text-slate-500 border-slate-200 hover:bg-slate-100",
  },
  Refunded: {
    active: "bg-rose-600 text-white border-rose-700",
    inactive: "text-rose-600 border-rose-200 hover:bg-rose-50",
  },
};

export default function ViewOrder({
  open,
  setOpen,
  orderId,
  orderStatuses = [],
  paymentStatuses = [],
}: {
  open: boolean;
  setOpen: (val: string | null) => void;
  orderId: string | null;
  orderStatuses?: any[];
  paymentStatuses?: any[];
}) {
  const [dbOrder, setDbOrder] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [payment, setPayment] = useState<string>("");
  const [status, setStatus] = useState<string>("");
  const [downloading, setDownloading] = useState(false);
  const [downloadingInvoice, setDownloadingInvoice] = useState(false);
  const [openShipModal, setOpenShipModal] = useState(false);
  const [copiedTracking, setCopiedTracking] = useState(false);

  const loadOrder = async () => {
    if (!orderId) return;
    try {
      setLoading(true);
      const res = await orderApi.getOrderById(orderId);
      if (res && (res.success || res.data)) {
        const loaded = res.data || res;
        setDbOrder(loaded);
        setPayment(loaded.payment_status || loaded.payment || "Pending");
        setStatus(loaded.status || "Pending");
        return;
      }
    } catch (e) {
      console.error("Could not fetch DB order, falling back to dummy list:", e);
    } finally {
      setLoading(false);
    }

    // fallback
    const fallback = INITIAL_ORDERS.find((o) => o.id === orderId);
    if (fallback) {
      setDbOrder(fallback);
      setPayment(fallback.payment || "Pending");
      setStatus(fallback.status || "Pending");
    }
  };

  useEffect(() => {
    if (!orderId || !open) {
      setDbOrder(null);
      return;
    }
    loadOrder();
  }, [orderId, open]);

  const orderData = useMemo(() => {
    if (!dbOrder) return null;

    const orderNo = dbOrder.order_no || dbOrder.orderNo || `ORD-${dbOrder.id}`;
    const customer = dbOrder.customer_name || dbOrder.customer || "Valued Customer";
    const email = dbOrder.customer_email || dbOrder.email || "";
    const rawPhones: string[] = [];
    if (dbOrder.customer_phone) rawPhones.push(String(dbOrder.customer_phone));
    if (dbOrder.customer_phone2 || dbOrder.phone2 || dbOrder.alt_phone) {
      rawPhones.push(String(dbOrder.customer_phone2 || dbOrder.phone2 || dbOrder.alt_phone));
    }
    if (Array.isArray(dbOrder.phones)) {
      dbOrder.phones.forEach((p: any) => {
        if (p) rawPhones.push(String(p));
      });
    }

    const phones: string[] = [];
    rawPhones.forEach((p) => {
      p.split(/[,/\n]+/).map(s => s.trim()).filter(Boolean).forEach(num => {
        if (!phones.includes(num)) phones.push(num);
      });
    });

    const city = dbOrder.shipping_city || dbOrder.city || "";
    const state = dbOrder.shipping_state || dbOrder.state || "";
    const pincode = dbOrder.shipping_pincode || dbOrder.pincode || "";
    const address = dbOrder.shipping_address || dbOrder.address || "No address provided";
    const orderDate = dbOrder.created_at ? new Date(dbOrder.created_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : (dbOrder.orderDate || dbOrder.date || "Recent");
    const total = Number(dbOrder.amount ?? dbOrder.total) || 0;
    const deliveryMode = dbOrder.delivery_mode || (Number(dbOrder.shipping_fee) > 0 ? "speed" : "normal");
    const shippingFee = Number(dbOrder.shipping_fee) || 0;
    const discount = Number(dbOrder.discount) || 0;

    let items: any[] = [];
    if (Array.isArray(dbOrder.items) && dbOrder.items.length > 0) {
      items = dbOrder.items.map((it: any) => {
        const chainAddon = Array.isArray(it.addons) ? it.addons.find((a: any) => a.name?.toLowerCase().includes("chain") || a.name?.toLowerCase().includes("rope")) : null;
        const chainType = it.chain_type || it.chainType || (chainAddon ? chainAddon.name : null) || (it.rope ? "Rope (Free)" : null);
        const chainQty = it.chain_qty || it.chainQty || (chainAddon ? chainAddon.qty : undefined);
        const color = it.color || it.selected_color || it.variant || null;

        return {
          product: it.product_name || it.product || it.name || "Jewellery Product",
          qty: Number(it.qty) || 1,
          price: Number(it.price) || 0,
          total: Number(it.total) || ((Number(it.price) || 0) * (Number(it.qty) || 1)),
          chainType,
          chainQty,
          color,
          options: it.options || "",
          imageUrl: it.imageUrl || it.image_url,
          addons: it.addons || [],
        };
      });
    } else if (dbOrder.product_name || dbOrder.product) {
      const prodName = dbOrder.product_name || dbOrder.product?.name || "Jewellery Product";
      items = [{
        product: prodName,
        qty: Number(dbOrder.qty) || 1,
        price: total,
        total: total,
        chainType: dbOrder.chain_type || null,
        chainQty: dbOrder.chain_qty || null,
        color: dbOrder.color || null,
        options: dbOrder.options || "",
        imageUrl: null,
        addons: [],
      }];
    }

    const subtotal = items.reduce((sum: number, it: any) => sum + it.total, 0);

    return {
      id: dbOrder.id,
      orderNo,
      customer,
      email,
      phones,
      city,
      state,
      pincode,
      address,
      orderDate,
      total,
      subtotal,
      deliveryMode,
      shippingFee,
      discount,
      items,
      courier: dbOrder.courier || (deliveryMode === "speed" ? "India Speed Post" : "India Normal Post"),
      shipmentid: dbOrder.shipment_id || dbOrder.shipmentid || `SHP-${dbOrder.id}`,
      awbCode: dbOrder.awb_code || dbOrder.shipment?.awb_code || null,
      trackingUrl: dbOrder.tracking_url || dbOrder.shipment?.tracking_url || (dbOrder.awb_code || dbOrder.shipment?.awb_code ? 'https://www.indiapost.gov.in' : null),
      courierName: dbOrder.shipment?.courier_name || dbOrder.courier || (deliveryMode === "speed" ? "India Speed Post" : "India Normal Post"),
      shipmentStatus: dbOrder.shipment?.status || (dbOrder.awb_code ? "IN TRANSIT" : null),
      hasShipment: !!(dbOrder.awb_code || dbOrder.shipment_id || dbOrder.shipment),
    };
  }, [dbOrder]);

  const saveOrderUpdate = async (updated: any) => {
    if (!orderData?.id) return;
    try {
      const payload: any = {};
      if (updated.payment) payload.payment_status = updated.payment;
      if (updated.status) payload.status = updated.status;
      await orderApi.updateOrder(orderData.id, payload);
    } catch (e) {
      console.error("Failed to update order:", e);
    }
  };

  return (
    <>
      {orderData && (
        <Offcanvas
          isOpen={open}
          onClose={() => setOpen(null)}
          header={
            <div className="flex justify-between items-center w-full pr-4">
              <div>
                <span className="text-[10px] font-black uppercase text-amber-800 bg-amber-100 px-2 py-0.5 rounded border border-amber-300">
                  Order Details
                </span>
                <h2 className="font-bold text-base text-[#461901] mt-0.5">
                  {orderData.orderNo}
                </h2>
              </div>
              <button 
                type="button" 
                onClick={() => setOpen(null)} 
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 font-bold transition cursor-pointer"
              >
                ✕
              </button>
            </div>
          }
          footer={
            <div className="p-2 grid grid-cols-2 gap-2">
              <button
                disabled={downloading}
                onClick={async () => {
                  setDownloading(true);
                  await generatePackingSlipPDF({
                    shipmentId: orderData.shipmentid,
                    orderNumber: orderData.orderNo,
                    orderDate: orderData.orderDate,
                    shippingMethod: orderData.courier,
                    to: {
                      name: orderData.customer,
                      address: orderData.address,
                      city: orderData.city,
                      state: orderData.state,
                      pincode: orderData.pincode,
                      phones: orderData.phones,
                    },
                    items: orderData.items,
                  });
                  setDownloading(false);
                }}
                className="flex gap-2 items-center justify-center px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-800 hover:bg-slate-200 border border-slate-200 transition cursor-pointer"
              >
                {downloading ? (
                  <svg className="animate-spin w-3.5 h-3.5" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 00-8 8h4z" />
                  </svg>
                ) : (
                  <IconDownload />
                )}
                Packing Slip
              </button>

              <button
                disabled={downloadingInvoice}
                onClick={async () => {
                  setDownloadingInvoice(true);
                  await generateInvoicePDF(orderData.orderNo);
                  setDownloadingInvoice(false);
                }}
                className="flex gap-2 items-center justify-center px-4 py-2 rounded-xl text-xs font-bold bg-[#461901] text-amber-300 hover:bg-amber-950 hover:text-white transition cursor-pointer"
              >
                {downloadingInvoice ? (
                  <svg className="animate-spin w-3.5 h-3.5" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 00-8 8h4z" />
                  </svg>
                ) : (
                  <IconDownload />
                )}
                Invoice PDF
              </button>
            </div>
          }
        >
          <div className="p-3 md:p-4 flex-1 overflow-y-auto space-y-4">
            {/* Customer Header */}
            <div className="flex items-start gap-3.5 bg-[#FDFBF7] p-3.5 border border-[#ECE2D2] rounded-2xl">
              <div className="w-11 h-11 rounded-xl bg-amber-700 flex items-center justify-center text-white font-bold text-sm shadow-xs shrink-0 mt-0.5">
                {orderData.customer.charAt(0)}
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="font-bold text-sm text-slate-900">{orderData.customer}</h4>
                {orderData.phones && orderData.phones.length > 0 && (
                  <p className="text-xs font-semibold text-slate-700 mt-0.5">
                    📞 {orderData.phones.join(" / ")}
                  </p>
                )}
                {orderData.email && (
                  <p className="text-xs text-slate-500 truncate">{orderData.email}</p>
                )}
              </div>
            </div>

            {/* Date & Address Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <div className="flex items-center gap-1.5 text-slate-400">
                  <IconCalendar className="w-3.5 h-3.5" />
                  <p className="text-[10px] font-bold uppercase tracking-wider">Order Date</p>
                </div>
                <p className="text-xs font-bold text-slate-800">{orderData.orderDate}</p>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <div className="flex items-center gap-1.5 text-slate-400">
                  <IconMapPin className="w-3.5 h-3.5" />
                  <p className="text-[10px] font-bold uppercase tracking-wider">Shipping Address</p>
                </div>
                <p className="text-xs font-semibold text-slate-800 leading-snug whitespace-pre-line">
                  {orderData.address && orderData.address !== "No address provided" ? orderData.address : [orderData.city, orderData.state, orderData.pincode].filter(Boolean).join(", ")}
                </p>
                {(orderData.city || orderData.pincode) && (
                  <p className="text-[11px] text-slate-500 font-medium">
                    {[orderData.city, orderData.state, orderData.pincode].filter(Boolean).join(", ")}
                  </p>
                )}
              </div>
            </div>

            {/* India Post Logistics & Tracking Section */}
            <div className="border border-red-200/70 rounded-2xl p-4 bg-gradient-to-br from-red-50/40 via-white to-amber-50/30 space-y-3 shadow-2xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="p-1 rounded-md bg-[#990000] text-white shadow-xs">
                    <IconTruck className="w-3.5 h-3.5" />
                  </span>
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    India Post Logistics &amp; Tracking
                  </span>
                </div>
                {orderData.hasShipment ? (
                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 border border-blue-200 uppercase">
                    {orderData.shipmentStatus || "IN TRANSIT"}
                  </span>
                ) : (
                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 uppercase">
                    UNSHIPPED
                  </span>
                )}
              </div>

              {orderData.hasShipment ? (
                <div className="space-y-2.5 pt-1">
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2.5 bg-white border border-slate-200/80 rounded-xl">
                      <span className="text-[10px] font-bold text-slate-400 uppercase block">Postal Service</span>
                      <span className="font-bold text-slate-800">{orderData.courierName}</span>
                    </div>
                    <div className="p-2.5 bg-white border border-slate-200/80 rounded-xl">
                      <span className="text-[10px] font-bold text-slate-400 uppercase block">Transit ID (AWB)</span>
                      <span className="font-mono font-bold text-blue-700">{orderData.awbCode || "Assigned"}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        const awb = orderData.awbCode || orderData.orderNo.replace(/^#/, '');
                        const trackUrl = `${window.location.origin}/track/${encodeURIComponent(awb)}`;
                        navigator.clipboard.writeText(trackUrl);
                        setCopiedTracking(true);
                        setTimeout(() => setCopiedTracking(false), 2000);
                        Swal.fire({
                          icon: "success",
                          title: "Customer Tracking Link Copied!",
                          html: `
                            <div class="text-xs text-left space-y-1">
                              <p class="text-slate-600">Send this link to the customer on WhatsApp / SMS:</p>
                              <p class="font-mono font-bold text-[#990000] break-all bg-red-50 p-2 rounded-lg border border-red-200">${trackUrl}</p>
                            </div>
                          `,
                          confirmButtonText: "OK",
                          confirmButtonColor: "#990000",
                        });
                      }}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-bold rounded-xl border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 transition cursor-pointer shadow-xs"
                    >
                      <IconCopy className="w-3.5 h-3.5" />
                      <span>{copiedTracking ? "Copied!" : "Copy Customer Link"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const awb = orderData.awbCode;
                        if (awb) {
                          navigator.clipboard.writeText(awb);
                        }
                        const url = 'https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackconsignment.aspx';
                        Swal.fire({
                          icon: "info",
                          title: "Consignment Copied!",
                          text: `AWB ${awb} copied. Opening official India Post tracking portal...`,
                          toast: true,
                          position: "top-end",
                          showConfirmButton: false,
                          timer: 2500,
                        });
                        window.open(url, '_blank');
                      }}
                      className="flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-bold rounded-xl border border-red-200 bg-red-50 text-[#990000] hover:bg-red-100 transition cursor-pointer shadow-xs"
                      title="Open India Post official portal"
                    >
                      <IconLink className="w-3.5 h-3.5" />
                      <span>Gov Portal ↗</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="pt-1 flex items-center justify-between gap-3">
                  <p className="text-xs text-slate-500">
                    This order has not been dispatched to India Post yet.
                  </p>
                  <button
                    type="button"
                    onClick={() => setOpenShipModal(true)}
                    className="shrink-0 flex items-center gap-1.5 py-2 px-3.5 text-xs font-bold rounded-xl bg-[#990000] hover:bg-[#800000] text-white transition cursor-pointer shadow-xs"
                  >
                    <IconTruck className="w-3.5 h-3.5" />
                    <span>Ship via India Post</span>
                  </button>
                </div>
              )}
            </div>

            {/* WooCommerce Style Order Items */}
            <div className="border border-slate-200/80 rounded-2xl p-4 bg-white space-y-3 shadow-2xs">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Order Items ({orderData.items.length})
                </p>
                <span className="text-[11px] font-mono font-bold text-slate-600">
                  Total: ₹{orderData.total.toLocaleString("en-IN")}
                </span>
              </div>

              <div className="space-y-2.5">
                {orderData.items.map((item: any, i: number) => (
                  <div key={i} className="flex items-start gap-3 p-2.5 bg-[#FAF7F2] rounded-xl border border-[#ECE2D2]/80">
                    {/* Thumbnail with Qty Badge */}
                    <div className="relative shrink-0">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt=""
                          className="w-11 h-11 rounded-lg object-cover border border-slate-200 bg-white"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-lg bg-amber-100 border border-amber-200 flex items-center justify-center text-amber-900 font-black text-xs">
                          SH
                        </div>
                      )}
                      <span className="absolute -top-1.5 -left-1.5 w-4 h-4 bg-slate-700 text-white rounded-full flex items-center justify-center text-[9.5px] font-black shadow-xs">
                        {item.qty}
                      </span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-1">
                        <p className="font-bold text-slate-900 text-xs">
                          {item.product} × {item.qty}
                        </p>
                        <span className="font-bold font-mono text-slate-900 text-xs shrink-0">
                          ₹{item.total.toLocaleString("en-IN")}
                        </span>
                      </div>

                      {/* WooCommerce style Chain Type Display */}
                      {item.chainType && (
                        <div className="mt-1 text-[11px] space-y-0.5">
                          <span className="text-slate-400 font-semibold block text-[10.5px]">Chain Type:</span>
                          <span className="font-extrabold text-slate-900 block">
                            {item.chainType}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Financial Ledger & Status Changes */}
            <div className="border border-slate-200/80 rounded-2xl p-4 bg-white space-y-3 shadow-2xs">
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between font-medium text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-mono font-bold text-slate-900">₹{orderData.subtotal.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between font-medium text-slate-600">
                  <span>Shipping ({orderData.deliveryMode === 'speed' ? 'Speed Post' : 'Normal Post'})</span>
                  {orderData.deliveryMode === 'speed' ? (
                    <span className="font-mono font-bold text-slate-900">+₹{orderData.shippingFee.toLocaleString("en-IN")}</span>
                  ) : (
                    <span className="font-bold text-emerald-600 uppercase text-[11px]">Free</span>
                  )}
                </div>
                {orderData.discount > 0 && (
                  <div className="flex justify-between font-medium text-rose-600 font-bold">
                    <span>Discount Applied</span>
                    <span className="font-mono">-₹{orderData.discount.toLocaleString("en-IN")}</span>
                  </div>
                )}
                <div className="border-t border-slate-100 pt-2 flex justify-between font-bold text-sm text-[#461901]">
                  <span>Total Amount</span>
                  <span className="font-mono font-black text-base">₹{orderData.total.toLocaleString("en-IN")}</span>
                </div>
              </div>

              {/* Payment Status Buttons */}
              <div className="pt-2 border-t border-slate-100">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-2">
                  Payment Status
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {(Array.isArray(paymentStatuses) && paymentStatuses.length > 0
                    ? paymentStatuses.filter((p: any) => p.status !== false && p.status !== 0 && p.status !== '0')
                    : []
                  ).map((statusObj: any) => {
                    const p = statusObj.name;
                    const active = payment.toLowerCase() === p.toLowerCase();

                    return (
                      <button
                        key={statusObj.id || p}
                        type="button"
                        onClick={() => {
                          setPayment(p);
                          if (p.toLowerCase() === "paid") {
                            const processingStatus = orderStatuses.find((s: any) => s.name?.toLowerCase() === "processing" || s.name?.toLowerCase() === "confirmed" || s.name?.toLowerCase() === "on progress")?.name || (orderStatuses.length > 0 ? orderStatuses[0].name : "Processing");
                            setStatus(processingStatus);
                            saveOrderUpdate({ payment: p, status: processingStatus });
                          } else {
                            saveOrderUpdate({ payment: p });
                          }
                        }}
                        style={active ? { backgroundColor: statusObj.bgColor, color: statusObj.textColor } : {}}
                        className={`px-3 py-1 text-[10px] font-extrabold rounded-lg border transition cursor-pointer ${
                          active
                            ? "border-transparent shadow-xs"
                            : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {p.toUpperCase()}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Order Status Buttons */}
              <div className="pt-2 border-t border-slate-100">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-2">
                  Order Processing Status
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {(Array.isArray(orderStatuses) && orderStatuses.length > 0
                    ? orderStatuses.filter((s: any) => s.status !== false && s.status !== 0 && s.status !== '0')
                    : []
                  ).map((statusObj: any) => {
                    const s = statusObj.name;
                    const active = status.toLowerCase() === s.toLowerCase();

                    return (
                      <button
                        key={statusObj.id || s}
                        type="button"
                        onClick={() => {
                          setStatus(s);
                          saveOrderUpdate({ status: s });
                        }}
                        style={active ? { backgroundColor: statusObj.bgColor, color: statusObj.textColor } : {}}
                        className={`px-3 py-1 text-[10px] font-extrabold rounded-lg border transition cursor-pointer ${
                          active
                            ? "border-transparent shadow-xs"
                            : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {s.toUpperCase()}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </Offcanvas>
      )}

      <CreateShipmentModal
        open={openShipModal}
        order={dbOrder}
        onClose={() => setOpenShipModal(false)}
        onSuccess={() => loadOrder()}
      />
    </>
  );
}