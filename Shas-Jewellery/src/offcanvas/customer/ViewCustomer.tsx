import React, { useState, useEffect } from "react";
import IconX from "../../components/Icon/IconX";
import IconMail from "../../components/Icon/IconMail";
import IconPhoneCall from "../../components/Icon/IconPhoneCall";
import IconMapPin from "../../components/Icon/IconMapPin";
import IconCalendar from "../../components/Icon/IconCalendar";
import Offcanvas from "../../components/Offcanvas";
import IconTrashLines from "../../components/Icon/IconTrashLines";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  customer: any;
}

const ViewCustomer = ({ isOpen, onClose, customer }: Props) => {
  if (!isOpen || !customer) return null;

  const customerId = customer.customer || customer.phone || customer.name || "default";
  const notesKey = `customer_notes_${customerId}`;

  const [note, setNote] = useState("");
  const [notes, setNotes] = useState<string[]>([]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(notesKey);
      if (saved) {
        setNotes(JSON.parse(saved));
      } else {
        setNotes([]);
      }
    } catch {
      setNotes([]);
    }
    setNote("");
  }, [notesKey]);

  const handleAddNote = () => {
    if (!note.trim()) return;
    const updated = [note.trim(), ...notes];
    setNotes(updated);
    setNote("");
    try {
      localStorage.setItem(notesKey, JSON.stringify(updated));
    } catch {}
  };

  const handleDeleteNote = (index: number) => {
    const updated = notes.filter((_, i) => i !== index);
    setNotes(updated);
    try {
      localStorage.setItem(notesKey, JSON.stringify(updated));
    } catch {}
  };

  const orders: any[] = customer.orders && Array.isArray(customer.orders) ? customer.orders : [];

  const statusStyle: Record<string, string> = {
    Cancelled: "bg-red-50 text-red-600 border-red-200",
    Delivered: "bg-green-50 text-green-700 border-green-200",
    Completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
    Shipped: "bg-blue-50 text-blue-700 border-blue-200",
    Processing: "bg-purple-50 text-purple-700 border-purple-200",
    Pending: "bg-amber-50 text-amber-700 border-amber-200",
    Draft: "bg-slate-50 text-slate-700 border-slate-200",
  };

  const totalSpent = Number(customer.spent?.replace(/[₹,]/g, "") || customer.spent_raw || 0);
  const orderCount = Number(customer.order || orders.length || 0);
  const avg = orderCount ? Math.round(totalSpent / orderCount) : 0;

  // Dynamic Tier badge style
  const tier = customer.tier || (
    totalSpent >= 50000 ? 'PLATINUM ELITE' :
    totalSpent >= 15000 ? 'GOLD INNER CIRCLE' :
    totalSpent >= 3000 ? 'SILVER PRIVILEGE' : 'BRONZE MEMBER'
  );

  const tierBadgeStyle: Record<string, string> = {
    'PLATINUM ELITE': 'bg-purple-600 text-white font-extrabold shadow-sm',
    'GOLD INNER CIRCLE': 'bg-amber-400 text-amber-950 font-extrabold shadow-sm',
    'SILVER PRIVILEGE': 'bg-slate-200 text-slate-800 font-bold',
    'BRONZE MEMBER': 'bg-amber-700 text-amber-100 font-bold',
  };

  const header = (
    <div
      style={{
        margin: "-18px -20px 0",
        borderRadius: "16px 16px 0 0",
        overflow: "hidden",
        borderBottom: "0px solid rgb(238, 238, 238)",
      }}
      className="border-b"
    >
      <div className="flex justify-between bg-[#5B1F00] items-start p-4">
        <div className="flex gap-3 items-center">
          <div className="w-12 h-12 rounded-full bg-amber-400 flex items-center justify-center font-bold text-amber-950 text-lg shadow">
            {customer.name?.[0] || 'C'}
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className={`text-[10px] px-2.5 py-0.5 rounded uppercase tracking-wider ${tierBadgeStyle[tier] || 'bg-amber-300 text-black font-bold'}`}>
                {tier}
              </span>
            </div>

            <h2 className="font-bold text-white text-lg mt-1">{customer.name}</h2>

            <p className="text-xs text-orange-200">
              Acquired via {customer.channel?.toUpperCase() || 'WEB'} • ID:{" "}
              {customer.customer || customer.phone || 'N/A'}
            </p>
          </div>
        </div>

        <button 
          onClick={onClose}
          className="p-1.5 rounded-full hover:bg-white/10 text-amber-200 hover:text-white transition-all cursor-pointer"
        >
          <IconX />
        </button>
      </div>
    </div>
  );

  return (
    <Offcanvas
      isOpen={isOpen}
      onClose={onClose}
      width={672}
      header={header}
    >
      {/* BODY */}
      <div className="p-2 space-y-5 overflow-y-auto">
        {/* KPI */}
        <div className="grid grid-cols-3 gap-3">
          <div className="border border-slate-200 rounded-xl p-3 text-xs bg-slate-50/50">
            <p className="text-slate-500 font-bold">LIFE PURCHASES</p>
            <p className="text-lg font-bold text-slate-900 mt-0.5">
              ₹{totalSpent.toLocaleString("en-IN")}
            </p>
          </div>

          <div className="border border-slate-200 rounded-xl p-3 text-xs bg-slate-50/50">
            <p className="text-slate-500 font-bold">VALID ORDERS</p>
            <p className="text-lg font-bold text-slate-900 mt-0.5">{orderCount} {orderCount === 1 ? 'order' : 'orders'}</p>
          </div>

          <div className="border border-slate-200 rounded-xl p-3 text-xs bg-emerald-50/40 border-emerald-100">
            <p className="text-emerald-700 font-bold">AVG. TICKET</p>
            <p className="text-lg font-bold text-emerald-700 mt-0.5">
              ₹{avg.toLocaleString("en-IN")}
            </p>
          </div>
        </div>

        {/* CONTACT CREDENTIALS */}
        <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-white">
          <h3 className="text-xs font-bold uppercase text-slate-600 tracking-wider">
            CONTACT CREDENTIALS
          </h3>

          <div className="flex flex-col gap-2.5">
            <div className="text-sm flex gap-2.5 items-center text-slate-700">
              <span className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center shrink-0 text-slate-500">
                <IconMail className="w-3.5 h-3.5" />
              </span>
              <span className="truncate">{customer.email || "No email provided"}</span>
            </div>

            <div className="text-sm flex gap-2.5 items-center text-slate-700">
              <span className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center shrink-0 text-slate-500">
                <IconPhoneCall className="w-3.5 h-3.5" />
              </span>
              <span className="font-mono font-medium">{customer.phone || "No phone provided"}</span>
            </div>

            <div className="text-sm flex gap-2.5 items-start text-slate-700">
              <span className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center shrink-0 text-slate-500 mt-0.5">
                <IconMapPin className="w-3.5 h-3.5" />
              </span>
              <span className="leading-snug">{customer.address || "India"}</span>
            </div>

            <div className="text-sm flex gap-2.5 items-center text-slate-700">
              <span className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center shrink-0 text-slate-500">
                <IconCalendar className="w-3.5 h-3.5" />
              </span>
              <span>Loyal since {customer.joined || "N/A"}</span>
            </div>
          </div>
        </div>

        {/* BESPOKE CLIENT MEMOS */}
        <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-white">
          <div className="flex justify-between items-center">
            <h3 className="text-xs font-bold uppercase text-slate-600 tracking-wider">
              BESPOKE CLIENT MEMOS
            </h3>
            <span className="text-[10px] bg-[#5B1F00] text-amber-100 px-2 py-0.5 rounded font-bold uppercase tracking-wider">
              PRIVATE NOTE
            </span>
          </div>

          <div className="flex gap-2">
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddNote();
                }
              }}
              placeholder="Write Bespoke jewelry style note..."
              className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#5B1F00]"
            />

            <button
              onClick={handleAddNote}
              className="bg-[#5B1F00] hover:bg-[#481800] text-white px-3 py-2 rounded-lg text-sm font-semibold transition"
            >
              Add Note
            </button>
          </div>

          <div className="space-y-2.5 max-h-[180px] overflow-y-auto pr-1">
            {notes.length === 0 ? (
              <p className="text-xs text-slate-400 italic py-2">
                No bespoke notes recorded for this customer yet.
              </p>
            ) : (
              notes.map((n, index) => (
                <div
                  key={index}
                  className="border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm flex justify-between items-center bg-slate-50 hover:bg-white transition shadow-xs"
                >
                  <span className="text-slate-700">{n}</span>

                  <button
                    onClick={() => handleDeleteNote(index)}
                    className="text-slate-400 hover:text-red-500 transition ml-2 p-1"
                    title="Delete Note"
                  >
                    <IconTrashLines className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* ASSOCIATED PURCHASE ORDERS */}
        <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-white">
          <div className="flex justify-between items-center">
            <h3 className="text-xs font-bold uppercase text-slate-600 tracking-wider">
              ASSOCIATED PURCHASE ORDERS ({orders.length})
            </h3>
          </div>

          {orders.length === 0 ? (
            <div className="border border-dashed border-slate-200 rounded-lg p-6 text-center text-slate-400 text-xs">
              No purchase orders found for this customer.
            </div>
          ) : (
            <div className="space-y-2.5">
              {orders.map((o) => (
                <div
                  key={o.id || o.db_id}
                  className="border border-slate-200 rounded-lg p-3.5 flex justify-between items-start hover:border-slate-300 hover:shadow-xs transition bg-white"
                >
                  {/* LEFT SIDE */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-amber-900 font-mono">
                        {o.id}
                      </span>

                      <span className="text-[11px] text-slate-400">
                        {o.date}
                      </span>
                    </div>

                    <p className="text-sm font-semibold text-slate-800">
                      {o.product || "Jewelry Item"}
                    </p>
                  </div>

                  {/* RIGHT SIDE */}
                  <div className="text-right space-y-1.5 shrink-0 ml-4">
                    <p className="text-sm font-bold text-slate-900">
                      {o.amount}
                    </p>

                    <span
                      className={`inline-block text-[10px] px-2 py-0.5 rounded-full border font-bold uppercase ${
                        statusStyle[o.status] || "bg-slate-50 text-slate-600 border-slate-200"
                      }`}
                    >
                      {o.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Offcanvas>
  );
};

export default ViewCustomer;
