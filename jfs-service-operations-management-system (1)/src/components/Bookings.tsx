import React, { useState, useEffect } from 'react';
import {
  CalendarDays,
  Plus,
  Search,
  Clock,
  MapPin,
  Trash2,
  X,
  CheckCircle2,
} from 'lucide-react';
import {
  getBookings,
  saveBookings,
  getClients,
  getCompanySettings,
  addAuditLog,
} from '../services/storageService';
import { ServiceBooking, Client, BillingMethod, RecurrenceType, ShiftType, CompanySettings } from '../types';

export const Bookings: React.FC = () => {
  const [bookings, setBookings] = useState<ServiceBooking[]>(getBookings());
  const [clients, setClients] = useState<Client[]>(getClients());
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [showAddModal, setShowAddModal] = useState(false);
  const settings: CompanySettings = getCompanySettings();

  // New booking form state (without employee assignment, with days, recurrence details, and shift)
  const [selectedClientId, setSelectedClientId] = useState(clients[0]?.id || '');
  const [selectedLocationId, setSelectedLocationId] = useState(clients[0]?.locations[0]?.id || '');
  const [serviceType, setServiceType] = useState('Deep Commercial Cleaning');
  const [serviceDate, setServiceDate] = useState(new Date().toISOString().split('T')[0]);
  const [numberOfDays, setNumberOfDays] = useState(7);
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('14:00');
  const [expectedDurationHours, setExpectedDurationHours] = useState(6);
  const [billingMethod, setBillingMethod] = useState<BillingMethod>('Contract');
  const [serviceCharge, setServiceCharge] = useState(1200);
  const [recurrence, setRecurrence] = useState<RecurrenceType>('Weekly');
  const [weeklyDay, setWeeklyDay] = useState('Sunday');
  const [monthlyDate, setMonthlyDate] = useState(1);
  const [shift, setShift] = useState<ShiftType>('Forenoon');
  const [specialInstructions, setSpecialInstructions] = useState('');

  useEffect(() => {
    const handleUpdate = () => {
      setBookings(getBookings());
      setClients(getClients());
    };
    window.addEventListener('jfs_data_updated', handleUpdate);
    return () => window.removeEventListener('jfs_data_updated', handleUpdate);
  }, []);

  const handleClientChange = (clientId: string) => {
    setSelectedClientId(clientId);
    const cli = clients.find((c) => c.id === clientId);
    if (cli && cli.locations.length > 0) {
      setSelectedLocationId(cli.locations[0].id);
    }
  };

  const filteredBookings = bookings.filter((b) => {
    const matchesSearch =
      b.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.serviceType.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.bookingCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.locationDetails.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === 'All' || b.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleCreateBooking = (e: React.FormEvent) => {
    e.preventDefault();
    const cli = clients.find((c) => c.id === selectedClientId);
    const loc = cli?.locations.find((l) => l.id === selectedLocationId);

    const id = 'book-' + Math.random().toString(36).substring(2, 9);
    const bookingCode = 'JFS-BK-' + Math.floor(8000 + Math.random() * 1000);

    const newBooking: ServiceBooking = {
      id,
      bookingCode,
      clientId: selectedClientId,
      clientName: cli ? (cli.companyName || `${cli.firstName} ${cli.lastName}`) : 'Client',
      locationId: selectedLocationId,
      locationDetails: loc ? `${loc.buildingName}, ${loc.areaLandmark}` : 'Doha',
      serviceType,
      serviceDate,
      numberOfDays: Number(numberOfDays),
      startTime,
      endTime,
      expectedDurationHours: Number(expectedDurationHours),
      billingMethod,
      agreedRateSnapshot: serviceCharge / (expectedDurationHours || 1),
      serviceCharge: Number(serviceCharge),
      recurrence,
      weeklyDay: recurrence === 'Weekly' ? weeklyDay : undefined,
      monthlyDate: recurrence === 'Monthly' ? Number(monthlyDate) : undefined,
      shift,
      specialInstructions,
      internalRemarks: 'Created via service booking console - Auto generated work order schedule',
      status: 'Scheduled',
      createdAt: new Date().toISOString().split('T')[0],
    };

    const updated = [newBooking, ...bookings];
    saveBookings(updated);
    addAuditLog('Create Booking', `Created service work order ${bookingCode} for ${newBooking.clientName}`, 'ServiceBooking', id);
    setShowAddModal(false);
  };

  const deleteBooking = (id: string, code: string) => {
    if (confirm(`Are you sure you want to cancel booking ${code}?`)) {
      const updated = bookings.filter((b) => b.id !== id);
      saveBookings(updated);
      addAuditLog('Cancel Booking', `Cancelled booking ${code}`, 'ServiceBooking', id);
    }
  };

  return (
    <div className="p-8 space-y-6 bg-slate-50/50 min-h-full">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Service Bookings & Work Orders</h2>
          <p className="text-sm text-slate-500 mt-0.5">Define service duration, recurrence pattern, shifts (Forenoon/Afternoon), and auto-generate daily roster work orders.</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2.5 rounded-xl text-sm shadow-md shadow-blue-500/20 transition-all flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>New Service Booking</span>
        </button>
      </div>

      {/* Search & Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search bookings by client, code, service..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-sm text-slate-700 focus:outline-none focus:border-blue-500"
          />
        </div>
        <div className="flex items-center gap-2">
          {['All', 'Scheduled', 'In Progress', 'Completed', 'Approved'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                statusFilter === st
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Bookings Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/75 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                <th className="py-3 px-6">Booking Code</th>
                <th className="py-3 px-6">Client & Location</th>
                <th className="py-3 px-6">Service Type</th>
                <th className="py-3 px-6">Schedule / Recurrence</th>
                <th className="py-3 px-6">Shift</th>
                <th className="py-3 px-6">Charge</th>
                <th className="py-3 px-6">Status</th>
                <th className="py-3 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
              {filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400 text-xs">
                    No service bookings found matching your criteria.
                  </td>
                </tr>
              ) : (
                filteredBookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-4 px-6 font-mono text-xs font-bold text-slate-900">{b.bookingCode}</td>
                    <td className="py-4 px-6">
                      <p className="font-bold text-slate-900">{b.clientName}</p>
                      <p className="text-xs text-slate-500">{b.locationDetails}</p>
                    </td>
                    <td className="py-4 px-6 font-medium text-slate-800">
                      <p>{b.serviceType}</p>
                      <span className="text-[10px] text-slate-400 font-normal">Duration: {b.numberOfDays} days</span>
                    </td>
                    <td className="py-4 px-6">
                      <p className="font-semibold text-slate-900">{b.recurrence}</p>
                      {b.recurrence === 'Weekly' && <p className="text-xs text-blue-600">Every {b.weeklyDay}</p>}
                      {b.recurrence === 'Monthly' && <p className="text-xs text-teal-600">On date {b.monthlyDate}</p>}
                    </td>
                    <td className="py-4 px-6">
                      <span className="bg-indigo-50 text-indigo-700 text-xs px-2.5 py-1 rounded-md font-semibold">
                        {b.shift}
                      </span>
                    </td>
                    <td className="py-4 px-6 font-bold text-slate-900">
                      {settings.currency} {b.serviceCharge.toLocaleString()}
                    </td>
                    <td className="py-4 px-6">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                          b.status === 'Completed' || b.status === 'Approved'
                            ? 'bg-emerald-50 text-emerald-700'
                            : b.status === 'In Progress'
                            ? 'bg-blue-50 text-blue-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            b.status === 'Completed' || b.status === 'Approved'
                              ? 'bg-emerald-500'
                              : b.status === 'In Progress'
                              ? 'bg-blue-500'
                              : 'bg-amber-500'
                          }`}
                        />
                        {b.status}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right">
                      <button
                        onClick={() => deleteBooking(b.id, b.bookingCode)}
                        className="p-2 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 transition-colors"
                        title="Cancel Booking"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Booking Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">Create Service Booking & Work Order</h3>
              <button onClick={() => setShowAddModal(false)} className="p-1 rounded-lg text-slate-400 hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateBooking} className="space-y-4 pt-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Select Client</label>
                  <select
                    value={selectedClientId}
                    onChange={(e) => handleClientChange(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                  >
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.companyName || `${c.firstName} ${c.lastName}`}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Service Location</label>
                  <select
                    value={selectedLocationId}
                    onChange={(e) => setSelectedLocationId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                  >
                    {clients
                      .find((c) => c.id === selectedClientId)
                      ?.locations.map((loc) => (
                        <option key={loc.id} value={loc.id}>
                          {loc.name} - {loc.buildingName}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Service Type</label>
                  <input
                    type="text"
                    required
                    value={serviceType}
                    onChange={(e) => setServiceType(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Start Date & Number of Days</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      required
                      value={serviceDate}
                      onChange={(e) => setServiceDate(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                    />
                    <input
                      type="number"
                      min="1"
                      placeholder="Days"
                      value={numberOfDays}
                      onChange={(e) => setNumberOfDays(Number(e.target.value))}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Recurrence Frequency</label>
                  <select
                    value={recurrence}
                    onChange={(e) => setRecurrence(e.target.value as RecurrenceType)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                  >
                    <option value="Daily">Daily</option>
                    <option value="Weekly">Weekly</option>
                    <option value="Monthly">Monthly</option>
                    <option value="One-time">One-time</option>
                  </select>
                </div>

                {recurrence === 'Weekly' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Weekly Day</label>
                    <select
                      value={weeklyDay}
                      onChange={(e) => setWeeklyDay(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                    >
                      {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {recurrence === 'Monthly' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Monthly Date (1-31)</label>
                    <input
                      type="number"
                      min="1"
                      max="31"
                      value={monthlyDate}
                      onChange={(e) => setMonthlyDate(Number(e.target.value))}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Shift Selection</label>
                  <select
                    value={shift}
                    onChange={(e) => setShift(e.target.value as ShiftType)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                  >
                    <option value="Forenoon">Forenoon (Morning)</option>
                    <option value="Afternoon">Afternoon (Evening)</option>
                    <option value="Full Day">Full Day</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Start Time</label>
                  <input
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">End Time</label>
                  <input
                    type="time"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Service Charge</label>
                  <input
                    type="number"
                    required
                    value={serviceCharge}
                    onChange={(e) => setServiceCharge(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Special Instructions</label>
                <textarea
                  rows={2}
                  placeholder="Gate code, access instructions..."
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-xl text-sm font-medium shadow-md shadow-blue-500/20"
                >
                  Create Booking & Work Orders
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
