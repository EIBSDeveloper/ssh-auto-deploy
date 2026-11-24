import React, { useState } from 'react';
import {
  Clock,
  Calendar,
  CheckCircle,
  Printer,
  UserCheck,
  Check,
  Edit2,
  Plus,
  X,
  Building2,
  MapPin,
  DollarSign,
  ArrowRight,
} from 'lucide-react';
import { useRoster } from '../context/RosterContext';
import { getCompanySettings } from '../services/storageService';
import { ShiftType, BookingStatus, CompanySettings, ServiceBooking, RecurrenceType } from '../types';

export const DailyRoster: React.FC = () => {
  const {
    bookings,
    employees,
    clients,
    selectedDate,
    setSelectedDate,
    assignEmployee,
    updateBookingShift,
    updateBookingStatus,
    updateBooking,
    createBooking,
  } = useRoster();

  const [statusFilter, setStatusFilter] = useState('All');
  const [assignedToast, setAssignedToast] = useState<string | null>(null);
  const [editingBooking, setEditingBooking] = useState<ServiceBooking | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);

  // New booking form state
  const [newBookingData, setNewBookingData] = useState({
    clientId: '',
    clientName: '',
    locationDetails: '',
    serviceType: 'General Cleaning',
    serviceDate: selectedDate,
    shift: 'Forenoon' as ShiftType,
    startTime: '08:00',
    endTime: '12:00',
    expectedDurationHours: 4,
    serviceCharge: 240,
    recurrence: 'Weekly' as RecurrenceType,
    assignedEmployeeId: '',
  });

  const settings: CompanySettings = getCompanySettings();

  // Show all bookings available to be rostered or assigned to selectedDate
  const dayBookings = bookings.filter((b) => {
    const matchesStatus = statusFilter === 'All' || b.status === statusFilter;
    const matchesDate = !b.serviceDate || b.serviceDate === selectedDate || b.recurrence === 'Daily';
    return matchesStatus && matchesDate;
  });

  const showToast = (msg: string) => {
    setAssignedToast(msg);
    setTimeout(() => setAssignedToast(null), 3500);
  };

  const handleAssignStaff = (booking: ServiceBooking, employeeId: string) => {
    assignEmployee(booking.id, employeeId, selectedDate, booking.shift);
    const emp = employees.find((e) => e.id === employeeId);
    if (employeeId && emp) {
      showToast(`Assigned ${booking.clientName} to ${emp.name} (Live synced to Weekly Roster)`);
    } else {
      showToast(`Unassigned ${booking.clientName} (Live synced to Weekly Roster)`);
    }
  };

  const handleShiftChange = (booking: ServiceBooking, shift: ShiftType) => {
    updateBookingShift(booking.id, shift);
    updateBooking(booking.id, { shift });
    showToast(`Updated ${booking.clientName} shift to ${shift} (Reflected in Weekly Roster)`);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBooking) return;

    updateBooking(editingBooking.id, editingBooking);
    const emp = employees.find((em) => em.id === editingBooking.assignedEmployeeId);
    showToast(`Updated "${editingBooking.clientName}" details — Synchronized live with Weekly Roster!`);
    setEditingBooking(null);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = employees.find((em) => em.id === newBookingData.assignedEmployeeId);
    const client = clients.find((c) => c.id === newBookingData.clientId);

    const clientName = client
      ? client.companyName || `${client.firstName} ${client.lastName}`.trim()
      : newBookingData.clientName || 'General Client';

    const newBooking: ServiceBooking = {
      id: `book-${Date.now()}`,
      bookingCode: `JFS-BK-${Math.floor(1000 + Math.random() * 9000)}`,
      clientId: newBookingData.clientId || 'cli-custom',
      clientName,
      locationId: 'loc-default',
      locationDetails: newBookingData.locationDetails || 'Doha, Qatar',
      serviceType: newBookingData.serviceType,
      serviceDate: newBookingData.serviceDate || selectedDate,
      numberOfDays: 1,
      startTime: newBookingData.startTime,
      endTime: newBookingData.endTime,
      expectedDurationHours: Number(newBookingData.expectedDurationHours) || 4,
      billingMethod: 'Hourly',
      agreedRateSnapshot: 60,
      serviceCharge: Number(newBookingData.serviceCharge) || 240,
      recurrence: newBookingData.recurrence,
      shift: newBookingData.shift,
      assignedEmployeeId: newBookingData.assignedEmployeeId || undefined,
      assignedEmployeeName: emp ? emp.name : undefined,
      status: newBookingData.assignedEmployeeId ? 'Assigned' : 'Scheduled',
      createdAt: new Date().toISOString().split('T')[0],
    };

    createBooking(newBooking);
    showToast(`Created work order for ${clientName} — Synchronized with Weekly Roster!`);
    setIsCreatingNew(false);
    setNewBookingData({
      clientId: '',
      clientName: '',
      locationDetails: '',
      serviceType: 'General Cleaning',
      serviceDate: selectedDate,
      shift: 'Forenoon',
      startTime: '08:00',
      endTime: '12:00',
      expectedDurationHours: 4,
      serviceCharge: 240,
      recurrence: 'Weekly',
      assignedEmployeeId: '',
    });
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="p-8 space-y-6 bg-slate-50/50 min-h-full font-sans">
      {/* Toast Notification */}
      {assignedToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-blue-900 text-white px-5 py-3 rounded-2xl shadow-xl flex items-center gap-3 border border-blue-700 animate-fade-in">
          <div className="w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center text-xs font-bold">
            <Check className="w-3.5 h-3.5" />
          </div>
          <span className="text-sm font-semibold">{assignedToast}</span>
        </div>
      )}

      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Daily Operations Roster</h2>
            <span className="bg-emerald-100 text-emerald-800 text-xs font-extrabold px-2.5 py-0.5 rounded-full border border-emerald-200">
              Live Synced with Weekly Roster
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-0.5">
            Assign staff, shifts, and edit client work order details. Any change immediately reflects in the Weekly Roster.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-xs">
            <span className="text-xs font-semibold text-slate-500">Date:</span>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => {
                setSelectedDate(e.target.value);
                setNewBookingData((prev) => ({ ...prev, serviceDate: e.target.value }));
              }}
              className="text-sm font-bold text-slate-800 focus:outline-none cursor-pointer"
            />
          </div>

          <button
            onClick={() => setIsCreatingNew(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Work Order</span>
          </button>

          <button
            onClick={handlePrint}
            className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4 text-slate-500" />
            <span>Print Roster</span>
          </button>
        </div>
      </div>

      {/* Staff Summary Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase">Total Staff</p>
            <h4 className="text-xl font-bold text-slate-900 mt-1">{employees.length}</h4>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <UserCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase">Assigned Staff</p>
            <h4 className="text-xl font-bold text-slate-900 mt-1">
              {bookings.filter((b) => b.serviceDate === selectedDate && b.assignedEmployeeId).length}
            </h4>
          </div>
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase">Daily Orders</p>
            <h4 className="text-xl font-bold text-slate-900 mt-1">{dayBookings.length}</h4>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Calendar className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase">Weekly Sync</p>
            <h4 className="text-xl font-bold text-blue-700 mt-1">Bi-directional</h4>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <CheckCircle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Roster & Work Orders Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-slate-50/50">
          <div className="flex items-center gap-3">
            <h3 className="font-bold text-slate-900 text-sm">Work Orders for {selectedDate}</h3>
            <span className="text-xs bg-blue-100 text-blue-800 font-semibold px-2.5 py-0.5 rounded-full">
              {dayBookings.length} Orders
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {['All', 'Scheduled', 'Assigned', 'In Progress', 'Completed', 'Approved'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  statusFilter === st
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[1100px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Order Code</th>
                <th className="py-3 px-4">Client Name</th>
                <th className="py-3 px-4">Service Location</th>
                <th className="py-3 px-4">Service Type</th>
                <th className="py-3 px-4">Shift Split</th>
                <th className="py-3 px-4">Timing & Duration</th>
                <th className="py-3 px-4">Service Charge</th>
                <th className="py-3 px-4">Assign Staff</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
              {dayBookings.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-400 font-medium">
                    No work orders found for {selectedDate}. Click &quot;Add Work Order&quot; to create one.
                  </td>
                </tr>
              ) : (
                dayBookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">{b.bookingCode}</td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{b.clientName}</div>
                      <span className="text-[10px] text-slate-400 font-mono">Recurrence: {b.recurrence || 'Weekly'}</span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 max-w-xs truncate" title={b.locationDetails}>
                      {b.locationDetails || 'Doha, Qatar'}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-800">{b.serviceType}</td>
                    <td className="py-3.5 px-4">
                      <select
                        value={b.shift}
                        onChange={(e) => handleShiftChange(b, e.target.value as ShiftType)}
                        className="bg-indigo-50 border border-indigo-200 rounded-lg px-2.5 py-1 text-[11px] font-bold text-indigo-700 focus:outline-none cursor-pointer hover:bg-indigo-100 transition-colors"
                      >
                        <option value="Forenoon">Forenoon (FN 08:00 - 12:00)</option>
                        <option value="Afternoon">Afternoon (AN 14:00 - 18:00)</option>
                        <option value="Full Day">Full Day (FN + AN)</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-blue-700 font-semibold">
                      {b.startTime} - {b.endTime} ({b.expectedDurationHours}h)
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      {settings.currency} {b.serviceCharge.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={b.assignedEmployeeId || ''}
                        onChange={(e) => handleAssignStaff(b, e.target.value)}
                        className={`border rounded-lg px-2.5 py-1 text-[11px] font-bold focus:outline-none w-44 cursor-pointer transition-colors ${
                          b.assignedEmployeeId
                            ? 'bg-blue-50 border-blue-300 text-blue-900'
                            : 'bg-slate-100 border-slate-300 text-slate-600'
                        }`}
                      >
                        <option value="">-- Unassigned --</option>
                        {employees.map((emp) => (
                          <option key={emp.id} value={emp.id}>
                            {emp.name} ({emp.jobRole})
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={b.status}
                        onChange={(e) => updateBookingStatus(b.id, e.target.value as BookingStatus)}
                        className={`border rounded-lg px-2 py-1 text-[11px] font-semibold focus:outline-none cursor-pointer ${
                          b.status === 'Completed' || b.status === 'Approved'
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                            : b.status === 'In Progress' || b.status === 'Assigned'
                            ? 'bg-blue-50 border-blue-300 text-blue-800'
                            : 'bg-slate-100 border-slate-300 text-slate-700'
                        }`}
                      >
                        <option value="Scheduled">Scheduled</option>
                        <option value="Assigned">Assigned</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Completed">Completed</option>
                        <option value="Approved">Approved</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={() => setEditingBooking({ ...b })}
                        title="Edit Work Order Details"
                        className="bg-white border border-slate-200 hover:bg-blue-50 hover:border-blue-300 text-slate-700 hover:text-blue-700 px-2.5 py-1 rounded-lg text-xs font-semibold shadow-2xs flex items-center gap-1 mx-auto transition-colors cursor-pointer"
                      >
                        <Edit2 className="w-3 h-3 text-blue-600" />
                        <span>Edit</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Work Order Modal */}
      {editingBooking && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden animate-scale-in">
            <div className="p-5 bg-gradient-to-r from-slate-900 to-blue-950 text-white flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold">Edit Work Order</h3>
                <p className="text-xs text-blue-200 mt-0.5">
                  Order Code: <span className="font-mono font-bold text-white">{editingBooking.bookingCode}</span> • Synchronizes with Weekly Roster
                </p>
              </div>
              <button
                onClick={() => setEditingBooking(null)}
                className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center text-sm transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-6 space-y-4 overflow-y-auto flex-1 text-xs">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Client Name</label>
                <input
                  type="text"
                  value={editingBooking.clientName}
                  onChange={(e) =>
                    setEditingBooking((prev) => (prev ? { ...prev, clientName: e.target.value } : null))
                  }
                  required
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-500 font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Service Location Details</label>
                <input
                  type="text"
                  value={editingBooking.locationDetails}
                  onChange={(e) =>
                    setEditingBooking((prev) => (prev ? { ...prev, locationDetails: e.target.value } : null))
                  }
                  required
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Service Type</label>
                  <input
                    type="text"
                    value={editingBooking.serviceType}
                    onChange={(e) =>
                      setEditingBooking((prev) => (prev ? { ...prev, serviceType: e.target.value } : null))
                    }
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Service Date</label>
                  <input
                    type="date"
                    value={editingBooking.serviceDate}
                    onChange={(e) =>
                      setEditingBooking((prev) => (prev ? { ...prev, serviceDate: e.target.value } : null))
                    }
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-500 font-semibold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Shift</label>
                  <select
                    value={editingBooking.shift}
                    onChange={(e) =>
                      setEditingBooking((prev) =>
                        prev ? { ...prev, shift: e.target.value as ShiftType } : null
                      )
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-500 font-semibold bg-white cursor-pointer"
                  >
                    <option value="Forenoon">Forenoon (FN)</option>
                    <option value="Afternoon">Afternoon (AN)</option>
                    <option value="Full Day">Full Day</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Start Time</label>
                  <input
                    type="time"
                    value={editingBooking.startTime}
                    onChange={(e) =>
                      setEditingBooking((prev) => (prev ? { ...prev, startTime: e.target.value } : null))
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">End Time</label>
                  <input
                    type="time"
                    value={editingBooking.endTime}
                    onChange={(e) =>
                      setEditingBooking((prev) => (prev ? { ...prev, endTime: e.target.value } : null))
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Service Charge ({settings.currency})
                  </label>
                  <input
                    type="number"
                    value={editingBooking.serviceCharge}
                    onChange={(e) =>
                      setEditingBooking((prev) =>
                        prev ? { ...prev, serviceCharge: Number(e.target.value) || 0 } : null
                      )
                    }
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-500 font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Duration (Hours)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={editingBooking.expectedDurationHours}
                    onChange={(e) =>
                      setEditingBooking((prev) =>
                        prev ? { ...prev, expectedDurationHours: Number(e.target.value) || 0 } : null
                      )
                    }
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Assigned Staff</label>
                  <select
                    value={editingBooking.assignedEmployeeId || ''}
                    onChange={(e) =>
                      setEditingBooking((prev) =>
                        prev ? { ...prev, assignedEmployeeId: e.target.value || undefined } : null
                      )
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-500 bg-white cursor-pointer font-semibold"
                  >
                    <option value="">-- Unassigned --</option>
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.name} ({emp.jobRole})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Recurrence</label>
                  <select
                    value={editingBooking.recurrence || 'Weekly'}
                    onChange={(e) =>
                      setEditingBooking((prev) =>
                        prev ? { ...prev, recurrence: e.target.value as RecurrenceType } : null
                      )
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-500 bg-white cursor-pointer"
                  >
                    <option value="One-time">One-time</option>
                    <option value="Daily">Daily</option>
                    <option value="Weekly">Weekly (Repeats this day)</option>
                    <option value="Monthly">Monthly</option>
                  </select>
                </div>
              </div>

              <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl flex items-center justify-between text-blue-900">
                <span className="text-[11px] font-medium">
                  Saving will update this booking across both the Daily Roster and Weekly Roster.
                </span>
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-5 py-2 rounded-xl shadow-xs transition-colors cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create New Work Order Modal */}
      {isCreatingNew && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden animate-scale-in">
            <div className="p-5 bg-gradient-to-r from-slate-900 to-blue-950 text-white flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold">Add Work Order</h3>
                <p className="text-xs text-blue-200 mt-0.5">
                  Assign staff and schedule a client booking for {selectedDate}
                </p>
              </div>
              <button
                onClick={() => setIsCreatingNew(false)}
                className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center text-sm transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-6 space-y-4 overflow-y-auto flex-1 text-xs">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Select Client</label>
                <select
                  value={newBookingData.clientId}
                  onChange={(e) => {
                    const cId = e.target.value;
                    const cl = clients.find((c) => c.id === cId);
                    const name = cl ? (cl.companyName || `${cl.firstName} ${cl.lastName}`).trim() : '';
                    const loc = cl?.locations[0]
                      ? `${cl.locations[0].buildingName || cl.locations[0].name}, ${cl.locations[0].areaLandmark || cl.locations[0].city}`
                      : cl?.billingAddress || '';
                    const agr = cl?.agreements[0];

                    setNewBookingData((prev) => ({
                      ...prev,
                      clientId: cId,
                      clientName: name,
                      locationDetails: loc || prev.locationDetails,
                      serviceType: agr?.serviceType || prev.serviceType,
                      serviceCharge: agr?.agreedChargePerVisit || prev.serviceCharge,
                    }));
                  }}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-500 font-semibold bg-white cursor-pointer"
                >
                  <option value="">-- Choose from Client Directory or type custom --</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.companyName || `${c.firstName} ${c.lastName}`} ({c.category})
                    </option>
                  ))}
                </select>
              </div>

              {!newBookingData.clientId && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Or Custom Client Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Al-Thani Group, Mary Bausing, etc."
                    value={newBookingData.clientName}
                    onChange={(e) => setNewBookingData((prev) => ({ ...prev, clientName: e.target.value }))}
                    required={!newBookingData.clientId}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-500"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Service Location Details</label>
                <input
                  type="text"
                  placeholder="e.g. West Bay Tower, Villa 12 Dafna, etc."
                  value={newBookingData.locationDetails}
                  onChange={(e) => setNewBookingData((prev) => ({ ...prev, locationDetails: e.target.value }))}
                  required
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Service Type</label>
                  <input
                    type="text"
                    value={newBookingData.serviceType}
                    onChange={(e) => setNewBookingData((prev) => ({ ...prev, serviceType: e.target.value }))}
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Shift</label>
                  <select
                    value={newBookingData.shift}
                    onChange={(e) =>
                      setNewBookingData((prev) => ({ ...prev, shift: e.target.value as ShiftType }))
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-500 bg-white cursor-pointer font-semibold"
                  >
                    <option value="Forenoon">Forenoon (FN 08:00 - 12:00)</option>
                    <option value="Afternoon">Afternoon (AN 14:00 - 18:00)</option>
                    <option value="Full Day">Full Day</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Service Date</label>
                  <input
                    type="date"
                    value={newBookingData.serviceDate}
                    onChange={(e) =>
                      setNewBookingData((prev) => ({ ...prev, serviceDate: e.target.value }))
                    }
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-500 font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Start Time</label>
                  <input
                    type="time"
                    value={newBookingData.startTime}
                    onChange={(e) =>
                      setNewBookingData((prev) => ({ ...prev, startTime: e.target.value }))
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">End Time</label>
                  <input
                    type="time"
                    value={newBookingData.endTime}
                    onChange={(e) =>
                      setNewBookingData((prev) => ({ ...prev, endTime: e.target.value }))
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Service Charge ({settings.currency})
                  </label>
                  <input
                    type="number"
                    value={newBookingData.serviceCharge}
                    onChange={(e) =>
                      setNewBookingData((prev) => ({ ...prev, serviceCharge: Number(e.target.value) || 0 }))
                    }
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-500 font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Duration (Hours)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={newBookingData.expectedDurationHours}
                    onChange={(e) =>
                      setNewBookingData((prev) => ({
                        ...prev,
                        expectedDurationHours: Number(e.target.value) || 0,
                      }))
                    }
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Assign Staff</label>
                  <select
                    value={newBookingData.assignedEmployeeId}
                    onChange={(e) =>
                      setNewBookingData((prev) => ({ ...prev, assignedEmployeeId: e.target.value }))
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-500 bg-white cursor-pointer font-semibold"
                  >
                    <option value="">-- Unassigned (Assign later) --</option>
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.name} ({emp.jobRole})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Recurrence</label>
                  <select
                    value={newBookingData.recurrence}
                    onChange={(e) =>
                      setNewBookingData((prev) => ({
                        ...prev,
                        recurrence: e.target.value as RecurrenceType,
                      }))
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-500 bg-white cursor-pointer"
                  >
                    <option value="Weekly">Weekly (Repeats on this day)</option>
                    <option value="Daily">Daily (All week)</option>
                    <option value="One-time">One-time</option>
                    <option value="Monthly">Monthly</option>
                  </select>
                </div>
              </div>

              <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl flex items-center justify-between text-blue-900">
                <span className="text-[11px] font-medium">
                  Assigned staff will automatically see this client card in their Weekly Roster!
                </span>
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-5 py-2 rounded-xl shadow-xs transition-colors cursor-pointer"
                >
                  Create & Sync
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
