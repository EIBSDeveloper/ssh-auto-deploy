import React, { useState, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Printer,
  Calendar,
  RefreshCw,
  X,
  Search,
  Building2,
  MapPin,
  Clock,
  Check,
  Edit2,
  UserCheck,
  Briefcase,
  Layers,
} from 'lucide-react';
import { useRoster } from '../context/RosterContext';
import { getCompanySettings } from '../services/storageService';
import { getMondayOfWeek, getWeekDates, parseLocalDate } from '../utils/dateUtils';
import { CompanySettings, ServiceBooking } from '../types';

interface ActiveSlotModal {
  employeeId: string;
  employeeName: string;
  dateStr: string;
  dayName: string;
  shift: 'Forenoon' | 'Afternoon';
  slotKey: string;
  currentBookingId?: string;
  currentStatus: string;
}

export const WeeklyRoster: React.FC = () => {
  const {
    bookings,
    employees,
    clients,
    slotStatuses,
    updateSlotStatus,
    getAssignmentForSlot,
    selectedDate,
    setSelectedDate,
    assignEmployee,
    assignClientDirectly,
    unassignBooking,
    refreshData,
  } = useRoster();

  const settings: CompanySettings = getCompanySettings();

  // Active slot for modal picker
  const [activeSlot, setActiveSlot] = useState<ActiveSlotModal | null>(null);
  const [clientSearchTerm, setClientSearchTerm] = useState('');
  const [staffFilter, setStaffFilter] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Initialize week around selectedDate
  const [currentWeekMonday, setCurrentWeekMonday] = useState<Date>(() => {
    try {
      return getMondayOfWeek(parseLocalDate(selectedDate));
    } catch {
      return getMondayOfWeek(new Date());
    }
  });

  const weekDays = useMemo(() => {
    return getWeekDates(currentWeekMonday);
  }, [currentWeekMonday]);

  const handlePrevWeek = () => {
    setCurrentWeekMonday((prev) => {
      const d = new Date(prev);
      d.setDate(d.getDate() - 7);
      return d;
    });
  };

  const handleNextWeek = () => {
    setCurrentWeekMonday((prev) => {
      const d = new Date(prev);
      d.setDate(d.getDate() + 7);
      return d;
    });
  };

  const handleGoToSelectedDate = () => {
    try {
      const d = parseLocalDate(selectedDate);
      setCurrentWeekMonday(getMondayOfWeek(d));
    } catch {
      setCurrentWeekMonday(getMondayOfWeek(new Date()));
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Handle direct selection from the cell's native select
  const handleSlotSelect = (
    slotKey: string,
    val: string,
    employeeId: string,
    dateStr: string,
    shift: 'Forenoon' | 'Afternoon',
    dayName: string
  ) => {
    if (val.startsWith('assign:')) {
      const bookingId = val.replace('assign:', '');
      assignEmployee(bookingId, employeeId, dateStr, shift, dayName);
      const b = bookings.find((item) => item.id === bookingId);
      showToast(`Assigned ${b?.clientName || 'Client'} to ${shift}`);
    } else if (val.startsWith('client:')) {
      const clientId = val.replace('client:', '');
      assignClientDirectly(clientId, employeeId, dateStr, shift, dayName);
      const c = clients.find((item) => item.id === clientId);
      const name = c?.companyName || `${c?.firstName || ''} ${c?.lastName || ''}`.trim();
      showToast(`Assigned ${name || 'Client'} to ${shift}`);
    } else {
      updateSlotStatus(slotKey, val);
    }
  };

  // Open rich client picker modal
  const openSlotPicker = (
    employeeId: string,
    employeeName: string,
    dateStr: string,
    dayName: string,
    shift: 'Forenoon' | 'Afternoon',
    slotKey: string,
    currentBookingId?: string,
    currentStatus: string = 'Available'
  ) => {
    setActiveSlot({
      employeeId,
      employeeName,
      dateStr,
      dayName,
      shift,
      slotKey,
      currentBookingId,
      currentStatus,
    });
    setClientSearchTerm('');
  };

  const closeSlotPicker = () => {
    setActiveSlot(null);
    setClientSearchTerm('');
  };

  // Assign booking from modal
  const handleModalAssignBooking = (booking: ServiceBooking) => {
    if (!activeSlot) return;
    assignEmployee(
      booking.id,
      activeSlot.employeeId,
      activeSlot.dateStr,
      activeSlot.shift,
      activeSlot.dayName
    );
    showToast(`Assigned ${booking.clientName} for ${activeSlot.dayName} (${activeSlot.shift})`);
    closeSlotPicker();
  };

  // Assign client directly from modal
  const handleModalAssignClient = (clientId: string) => {
    if (!activeSlot) return;
    assignClientDirectly(
      clientId,
      activeSlot.employeeId,
      activeSlot.dateStr,
      activeSlot.shift,
      activeSlot.dayName
    );
    const c = clients.find((item) => item.id === clientId);
    const name = c?.companyName || `${c?.firstName || ''} ${c?.lastName || ''}`.trim();
    showToast(`Assigned ${name || 'Client'} for ${activeSlot.dayName} (${activeSlot.shift})`);
    closeSlotPicker();
  };

  // Set status from modal (e.g. Available, Absent)
  const handleModalSetStatus = (status: string) => {
    if (!activeSlot) return;
    if (activeSlot.currentBookingId) {
      unassignBooking(activeSlot.currentBookingId);
    }
    updateSlotStatus(activeSlot.slotKey, status);
    showToast(`Marked ${activeSlot.employeeName} as ${status}`);
    closeSlotPicker();
  };

  const getStatusBadgeStyle = (status: string) => {
    switch (status) {
      case 'Available':
        return 'bg-blue-50 text-blue-700 font-bold border-blue-200 hover:bg-blue-100';
      case 'ABSENT':
        return 'bg-slate-200 text-slate-700 font-bold border-slate-300 hover:bg-slate-300';
      case 'Meeting':
        return 'bg-indigo-50 text-indigo-700 font-bold border-indigo-200 hover:bg-indigo-100';
      case 'OFF':
      case 'OFFICE':
        return 'bg-teal-50 text-teal-700 font-bold border-teal-200 hover:bg-teal-100';
      case 'On Leave':
        return 'bg-purple-50 text-purple-700 font-bold border-purple-200 hover:bg-purple-100';
      default:
        return 'bg-blue-50 text-blue-700 font-bold border-blue-200 hover:bg-blue-100';
    }
  };

  // Filtered employees for display
  const filteredEmployees = useMemo(() => {
    if (!staffFilter.trim()) return employees;
    const q = staffFilter.toLowerCase();
    return employees.filter(
      (emp) =>
        emp.name.toLowerCase().includes(q) ||
        emp.jobRole.toLowerCase().includes(q) ||
        emp.employeeId.toLowerCase().includes(q)
    );
  }, [employees, staffFilter]);

  // Filtered available bookings for modal
  const filteredBookings = useMemo(() => {
    if (!clientSearchTerm.trim()) return bookings;
    const q = clientSearchTerm.toLowerCase();
    return bookings.filter(
      (b) =>
        b.clientName.toLowerCase().includes(q) ||
        b.serviceType.toLowerCase().includes(q) ||
        b.locationDetails.toLowerCase().includes(q)
    );
  }, [bookings, clientSearchTerm]);

  // Filtered clients directory for modal
  const filteredClients = useMemo(() => {
    if (!clientSearchTerm.trim()) return clients;
    const q = clientSearchTerm.toLowerCase();
    return clients.filter((c) => {
      const name = c.companyName || `${c.firstName} ${c.lastName}`;
      return (
        name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.billingAddress.toLowerCase().includes(q)
      );
    });
  }, [clients, clientSearchTerm]);

  return (
    <div className="p-8 space-y-6 bg-slate-50/50 min-h-full font-sans">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-blue-900 text-white px-5 py-3 rounded-2xl shadow-xl flex items-center gap-3 border border-blue-700 animate-fade-in">
          <div className="w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center text-xs font-bold">
            <Check className="w-3.5 h-3.5" />
          </div>
          <span className="text-sm font-semibold">{toastMessage}</span>
        </div>
      )}

      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Weekly Operations Roster</h2>
            <span className="bg-blue-100 text-blue-800 text-xs font-extrabold px-2.5 py-0.5 rounded-full border border-blue-200">
              Live Synced
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-0.5">
            Master schedule showing Forenoon (FN) & Afternoon (AN) client bookings with interactive assignment dropdowns.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Quick Staff Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search staff..."
              value={staffFilter}
              onChange={(e) => setStaffFilter(e.target.value)}
              className="pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 w-36 sm:w-44 shadow-2xs font-medium"
            />
          </div>

          {/* Week Navigation */}
          <div className="flex items-center gap-1.5 bg-white p-1 rounded-2xl border border-slate-200 shadow-xs">
            <button
              onClick={handlePrevWeek}
              className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
              title="Previous Week"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-bold text-slate-800 px-2.5">
              {weekDays[0].formattedDate} — {weekDays[6].formattedDate}
            </span>
            <button
              onClick={handleNextWeek}
              className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
              title="Next Week"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={handleGoToSelectedDate}
            className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 px-3 py-2 rounded-xl text-xs font-semibold shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Jump to date selected in Daily Roster"
          >
            <Calendar className="w-4 h-4 text-blue-600" />
            <span>Today ({selectedDate})</span>
          </button>

          <button
            onClick={() => refreshData()}
            className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 p-2 rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            title="Refresh Data"
          >
            <RefreshCw className="w-4 h-4 text-slate-600" />
          </button>

          <button
            onClick={() => window.print()}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print Roster</span>
          </button>
        </div>
      </div>

      {/* Spreadsheet Roster Table */}
      <div className="bg-white rounded-2xl border border-slate-300 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[1750px] border border-slate-300">
            {/* Top Table Header */}
            <thead>
              <tr className="bg-slate-900 text-white text-xs font-bold tracking-wider">
                <th className="py-3.5 px-3 w-12 text-center border-r border-slate-700">#</th>
                <th className="py-3.5 px-4 w-48 border-r border-slate-700">EMPLOYEE / STAFF</th>
                <th className="py-3.5 px-3 w-16 text-center border-r border-slate-700">SHIFT</th>
                {weekDays.map((day) => {
                  const isToday = day.dateStr === selectedDate;
                  return (
                    <th
                      key={day.dateStr}
                      colSpan={2}
                      className={`py-3 px-2 text-center border-l border-slate-700 ${
                        isToday ? 'bg-blue-600 text-white shadow-inner' : 'bg-slate-800 text-blue-200'
                      }`}
                    >
                      <div className={`font-extrabold uppercase text-[11px] tracking-wide ${isToday ? 'text-white' : 'text-blue-300'}`}>
                        {day.dayName}
                      </div>
                      <div className="text-[11px] font-normal opacity-90">{day.formattedDate}</div>
                    </th>
                  );
                })}
                <th className="py-3.5 px-3 text-center border-l border-slate-700 w-24">TOTAL</th>
              </tr>
              <tr className="bg-slate-800 text-slate-300 text-[11px] font-semibold border-b border-slate-400">
                <th className="border-r border-slate-700"></th>
                <th className="border-r border-slate-700"></th>
                <th className="border-r border-slate-700"></th>
                {weekDays.map((day) => (
                  <React.Fragment key={day.dateStr}>
                    <th className="py-1.5 px-2 border-l border-slate-700 text-center bg-slate-850">
                      Client Assignment / Status
                    </th>
                    <th className="py-1.5 px-1 border-l border-slate-700 text-center w-14 bg-slate-850">
                      Hours
                    </th>
                  </React.Fragment>
                ))}
                <th className="border-l border-slate-700 text-center">Hours</th>
              </tr>
            </thead>

            {/* Table Body */}
            <tbody className="divide-y divide-slate-300 text-xs">
              {filteredEmployees.length === 0 ? (
                <tr>
                  <td colSpan={18} className="py-12 text-center text-slate-400 font-medium">
                    No employees matching the current filter.
                  </td>
                </tr>
              ) : (
                filteredEmployees.map((emp, empIdx) => {
                  let totalWeeklyHours = 0;

                  return (
                    <React.Fragment key={emp.id}>
                      {/* Forenoon (FN) Row */}
                      <tr className="hover:bg-slate-50/60 transition-colors">
                        {/* Sl. No */}
                        <td
                          rowSpan={2}
                          className="py-3 px-3 border-r border-slate-300 bg-slate-100 text-center font-bold text-slate-700 align-middle text-sm"
                        >
                          {empIdx + 1}
                        </td>

                        {/* Employee Details */}
                        <td
                          rowSpan={2}
                          className="py-3 px-4 border-r border-slate-300 bg-slate-50 align-middle"
                        >
                          <div className="flex items-center gap-3">
                            <img
                              src={emp.profilePhoto}
                              alt={emp.name}
                              className="w-10 h-10 rounded-xl object-cover shadow-xs border border-slate-200"
                            />
                            <div>
                              <p className="font-bold text-slate-900 text-sm leading-tight">{emp.name}</p>
                              <p className="text-[11px] text-slate-500 font-medium mt-0.5">{emp.jobRole}</p>
                              <span className="text-[10px] text-slate-400 font-mono">{emp.employeeId}</span>
                            </div>
                          </div>
                        </td>

                        {/* Shift Label: FN */}
                        <td className="py-2.5 px-2 font-bold text-blue-700 bg-blue-50/80 border-r border-slate-300 text-center text-xs">
                          FN
                        </td>

                        {/* 7 Days FN Cells */}
                        {weekDays.map((day) => {
                          const booking = getAssignmentForSlot(
                            emp.id,
                            day.dateStr,
                            'Forenoon',
                            day.dayName
                          );
                          const hrs = booking
                            ? booking.expectedDurationHours / (booking.shift === 'Full Day' ? 1 : 2)
                            : 0;
                          if (booking) totalWeeklyHours += hrs;

                          const slotKey = `${emp.id}_${day.dateStr}_fn`;
                          const statusVal = slotStatuses[slotKey] || 'Available';

                          return (
                            <React.Fragment key={`fn_${day.dateStr}`}>
                              <td className="p-1.5 border-l border-slate-300 align-middle w-56 bg-white">
                                {booking ? (
                                  /* Assigned Client Card (Bluish Theme with Detailed Info) */
                                  <div className="relative bg-blue-50/95 hover:bg-blue-100/90 border-2 border-blue-400 hover:border-blue-500 rounded-xl p-2.5 shadow-xs text-blue-950 font-sans group transition-all">
                                    {/* Action controls */}
                                    <div className="absolute top-1.5 right-1.5 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                      <button
                                        onClick={() =>
                                          openSlotPicker(
                                            emp.id,
                                            emp.name,
                                            day.dateStr,
                                            day.dayName,
                                            'Forenoon',
                                            slotKey,
                                            booking.id,
                                            statusVal
                                          )
                                        }
                                        title="Change Client"
                                        className="bg-blue-600 hover:bg-blue-700 text-white rounded-md px-1.5 py-0.5 text-[10px] font-semibold flex items-center gap-0.5 cursor-pointer shadow-xs transition-colors"
                                      >
                                        <Edit2 className="w-2.5 h-2.5" />
                                        <span>Change</span>
                                      </button>
                                      <button
                                        onClick={() => unassignBooking(booking.id)}
                                        title="Unassign client"
                                        className="bg-slate-700 hover:bg-slate-900 text-white rounded-md w-5 h-5 flex items-center justify-center text-[10px] font-bold cursor-pointer shadow-xs transition-colors"
                                      >
                                        ✕
                                      </button>
                                    </div>

                                    {/* Client Name Header */}
                                    <div className="flex items-center gap-1 pr-14">
                                      <Building2 className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                                      <p className="font-extrabold text-xs text-blue-950 tracking-tight leading-snug truncate">
                                        {booking.clientName}
                                      </p>
                                    </div>

                                    {/* Location */}
                                    <div className="flex items-center gap-1 text-[10px] text-blue-800 font-medium mt-1 leading-snug truncate">
                                      <MapPin className="w-3 h-3 text-blue-600 shrink-0" />
                                      <span className="truncate">
                                        {booking.locationDetails
                                          ? booking.locationDetails.split(',')[0]
                                          : 'Doha'}
                                      </span>
                                    </div>

                                    {/* Timing, Rate & Service Pill */}
                                    <div className="flex items-center justify-between mt-1.5 pt-1 border-t border-blue-200/80">
                                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-800 bg-blue-100/80 px-1.5 py-0.5 rounded">
                                        <Clock className="w-2.5 h-2.5 text-blue-600" />
                                        {booking.startTime}-{booking.endTime}
                                      </span>
                                      <span className="text-[10px] font-bold text-blue-900">
                                        {settings.currency} {booking.serviceCharge.toLocaleString()}
                                      </span>
                                    </div>
                                  </div>
                                ) : (
                                  /* Unassigned Slot with Detailed Client Dropdown & Browse Action */
                                  <div className="space-y-1">
                                    <div className="relative">
                                      <select
                                        value={statusVal}
                                        onChange={(e) =>
                                          handleSlotSelect(
                                            slotKey,
                                            e.target.value,
                                            emp.id,
                                            day.dateStr,
                                            'Forenoon',
                                            day.dayName
                                          )
                                        }
                                        className={`w-full rounded-lg px-2 py-1.5 text-[11px] font-bold border shadow-2xs focus:outline-none cursor-pointer transition-colors truncate ${getStatusBadgeStyle(
                                          statusVal
                                        )}`}
                                      >
                                        <option value="Available">🔵 Available</option>
                                        <option value="ABSENT">⚪ ABSENT</option>
                                        <option value="Meeting">🟣 Meeting</option>
                                        <option value="OFF">🟢 OFF</option>
                                        <option value="On Leave">🟤 On Leave</option>
                                        <option value="OFFICE">🏢 OFFICE</option>

                                        {bookings.length > 0 && (
                                          <optgroup label="── 🏢 Select Work Order (Client Details) ──">
                                            {bookings.map((b) => (
                                              <option key={b.id} value={`assign:${b.id}`}>
                                                {b.clientName} | {b.locationDetails ? b.locationDetails.split(',')[0] : 'Doha'} | {b.startTime}-{b.endTime} | {settings.currency} {b.serviceCharge}
                                              </option>
                                            ))}
                                          </optgroup>
                                        )}

                                        {clients.length > 0 && (
                                          <optgroup label="── 👥 Select Client from Directory ──">
                                            {clients.map((c) => {
                                              const name = c.companyName || `${c.firstName} ${c.lastName}`;
                                              const loc = c.locations[0]?.buildingName || c.locations[0]?.city || 'Doha';
                                              return (
                                                <option key={c.id} value={`client:${c.id}`}>
                                                  {name} ({loc}) - New Booking
                                                </option>
                                              );
                                            })}
                                          </optgroup>
                                        )}
                                      </select>
                                    </div>

                                    {/* Button to open Rich Visual Client Picker */}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        openSlotPicker(
                                          emp.id,
                                          emp.name,
                                          day.dateStr,
                                          day.dayName,
                                          'Forenoon',
                                          slotKey,
                                          undefined,
                                          statusVal
                                        )
                                      }
                                      className="w-full text-center text-[10px] font-bold text-blue-700 hover:text-blue-900 hover:bg-blue-50 py-0.5 rounded transition-colors flex items-center justify-center gap-1 cursor-pointer"
                                    >
                                      <Search className="w-2.5 h-2.5" />
                                      <span>Browse Clients</span>
                                    </button>
                                  </div>
                                )}
                              </td>

                              {/* Hours Column */}
                              <td className="p-1 border-l border-slate-300 text-center font-bold text-slate-800 bg-slate-50/75 w-14 text-xs align-middle">
                                {booking ? hrs : '-'}
                              </td>
                            </React.Fragment>
                          );
                        })}

                        {/* Total Hours for Employee */}
                        <td
                          rowSpan={2}
                          className="py-3 px-3 text-center border-l border-slate-300 font-bold bg-blue-50/40 align-middle"
                        >
                          <span className="text-blue-900 text-sm font-extrabold px-2.5 py-1.5 rounded-xl bg-blue-100/90 border border-blue-300 block shadow-2xs">
                            {totalWeeklyHours > 0 ? `${totalWeeklyHours} hrs` : '0 hrs'}
                          </span>
                        </td>
                      </tr>

                      {/* Afternoon (AN) Row */}
                      <tr className="hover:bg-slate-50/60 transition-colors border-b-2 border-slate-400">
                        {/* Shift Label: AN */}
                        <td className="py-2.5 px-2 font-bold text-indigo-700 bg-indigo-50/80 border-r border-slate-300 text-center text-xs">
                          AN
                        </td>

                        {/* 7 Days AN Cells */}
                        {weekDays.map((day) => {
                          const booking = getAssignmentForSlot(
                            emp.id,
                            day.dateStr,
                            'Afternoon',
                            day.dayName
                          );
                          const hrs = booking ? booking.expectedDurationHours / 2 : 0;
                          if (booking) totalWeeklyHours += hrs;

                          const slotKey = `${emp.id}_${day.dateStr}_an`;
                          const statusVal = slotStatuses[slotKey] || 'Meeting';

                          return (
                            <React.Fragment key={`an_${day.dateStr}`}>
                              <td className="p-1.5 border-l border-slate-300 align-middle w-56 bg-white">
                                {booking ? (
                                  /* Assigned Client Card (Bluish Theme with Detailed Info) */
                                  <div className="relative bg-blue-50/95 hover:bg-blue-100/90 border-2 border-blue-400 hover:border-blue-500 rounded-xl p-2.5 shadow-xs text-blue-950 font-sans group transition-all">
                                    {/* Action controls */}
                                    <div className="absolute top-1.5 right-1.5 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                      <button
                                        onClick={() =>
                                          openSlotPicker(
                                            emp.id,
                                            emp.name,
                                            day.dateStr,
                                            day.dayName,
                                            'Afternoon',
                                            slotKey,
                                            booking.id,
                                            statusVal
                                          )
                                        }
                                        title="Change Client"
                                        className="bg-blue-600 hover:bg-blue-700 text-white rounded-md px-1.5 py-0.5 text-[10px] font-semibold flex items-center gap-0.5 cursor-pointer shadow-xs transition-colors"
                                      >
                                        <Edit2 className="w-2.5 h-2.5" />
                                        <span>Change</span>
                                      </button>
                                      <button
                                        onClick={() => unassignBooking(booking.id)}
                                        title="Unassign client"
                                        className="bg-slate-700 hover:bg-slate-900 text-white rounded-md w-5 h-5 flex items-center justify-center text-[10px] font-bold cursor-pointer shadow-xs transition-colors"
                                      >
                                        ✕
                                      </button>
                                    </div>

                                    {/* Client Name Header */}
                                    <div className="flex items-center gap-1 pr-14">
                                      <Building2 className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                                      <p className="font-extrabold text-xs text-blue-950 tracking-tight leading-snug truncate">
                                        {booking.clientName}
                                      </p>
                                    </div>

                                    {/* Location */}
                                    <div className="flex items-center gap-1 text-[10px] text-blue-800 font-medium mt-1 leading-snug truncate">
                                      <MapPin className="w-3 h-3 text-blue-600 shrink-0" />
                                      <span className="truncate">
                                        {booking.locationDetails
                                          ? booking.locationDetails.split(',')[0]
                                          : 'Doha'}
                                      </span>
                                    </div>

                                    {/* Timing, Rate & Service Pill */}
                                    <div className="flex items-center justify-between mt-1.5 pt-1 border-t border-blue-200/80">
                                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-800 bg-blue-100/80 px-1.5 py-0.5 rounded">
                                        <Clock className="w-2.5 h-2.5 text-blue-600" />
                                        {booking.startTime}-{booking.endTime}
                                      </span>
                                      <span className="text-[10px] font-bold text-blue-900">
                                        {settings.currency} {booking.serviceCharge.toLocaleString()}
                                      </span>
                                    </div>
                                  </div>
                                ) : (
                                  /* Unassigned Slot with Detailed Client Dropdown & Browse Action */
                                  <div className="space-y-1">
                                    <div className="relative">
                                      <select
                                        value={statusVal}
                                        onChange={(e) =>
                                          handleSlotSelect(
                                            slotKey,
                                            e.target.value,
                                            emp.id,
                                            day.dateStr,
                                            'Afternoon',
                                            day.dayName
                                          )
                                        }
                                        className={`w-full rounded-lg px-2 py-1.5 text-[11px] font-bold border shadow-2xs focus:outline-none cursor-pointer transition-colors truncate ${getStatusBadgeStyle(
                                          statusVal
                                        )}`}
                                      >
                                        <option value="Meeting">🟣 Meeting</option>
                                        <option value="Available">🔵 Available</option>
                                        <option value="ABSENT">⚪ ABSENT</option>
                                        <option value="OFF">🟢 OFF</option>
                                        <option value="On Leave">🟤 On Leave</option>
                                        <option value="OFFICE">🏢 OFFICE</option>

                                        {bookings.length > 0 && (
                                          <optgroup label="── 🏢 Select Work Order (Client Details) ──">
                                            {bookings.map((b) => (
                                              <option key={b.id} value={`assign:${b.id}`}>
                                                {b.clientName} | {b.locationDetails ? b.locationDetails.split(',')[0] : 'Doha'} | {b.startTime}-{b.endTime} | {settings.currency} {b.serviceCharge}
                                              </option>
                                            ))}
                                          </optgroup>
                                        )}

                                        {clients.length > 0 && (
                                          <optgroup label="── 👥 Select Client from Directory ──">
                                            {clients.map((c) => {
                                              const name = c.companyName || `${c.firstName} ${c.lastName}`;
                                              const loc = c.locations[0]?.buildingName || c.locations[0]?.city || 'Doha';
                                              return (
                                                <option key={c.id} value={`client:${c.id}`}>
                                                  {name} ({loc}) - New Booking
                                                </option>
                                              );
                                            })}
                                          </optgroup>
                                        )}
                                      </select>
                                    </div>

                                    {/* Button to open Rich Visual Client Picker */}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        openSlotPicker(
                                          emp.id,
                                          emp.name,
                                          day.dateStr,
                                          day.dayName,
                                          'Afternoon',
                                          slotKey,
                                          undefined,
                                          statusVal
                                        )
                                      }
                                      className="w-full text-center text-[10px] font-bold text-blue-700 hover:text-blue-900 hover:bg-blue-50 py-0.5 rounded transition-colors flex items-center justify-center gap-1 cursor-pointer"
                                    >
                                      <Search className="w-2.5 h-2.5" />
                                      <span>Browse Clients</span>
                                    </button>
                                  </div>
                                )}
                              </td>

                              {/* Hours Column */}
                              <td className="p-1 border-l border-slate-300 text-center font-bold text-slate-800 bg-slate-50/75 w-14 text-xs align-middle">
                                {booking ? hrs : '-'}
                              </td>
                            </React.Fragment>
                          );
                        })}
                      </tr>
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Rich Client Picker Modal Dialog */}
      {activeSlot && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-scale-in">
            {/* Modal Header */}
            <div className="p-5 bg-gradient-to-r from-slate-900 via-slate-850 to-blue-950 text-white flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold">Assign Client to Roster</h3>
                  <span className="bg-blue-600 text-white text-[11px] font-extrabold px-2.5 py-0.5 rounded-full">
                    {activeSlot.shift} ({activeSlot.shift === 'Forenoon' ? '08:00 - 12:00' : '14:00 - 18:00'})
                  </span>
                </div>
                <p className="text-xs text-blue-200 mt-1">
                  Staff: <span className="font-bold text-white">{activeSlot.employeeName}</span> •{' '}
                  {activeSlot.dayName}, {activeSlot.dateStr}
                </p>
              </div>
              <button
                onClick={closeSlotPicker}
                className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center text-sm transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Status Bar */}
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mr-1">
                Or Mark Status:
              </span>
              {['Available', 'ABSENT', 'Meeting', 'OFF', 'On Leave', 'OFFICE'].map((st) => (
                <button
                  key={st}
                  onClick={() => handleModalSetStatus(st)}
                  className={`text-xs px-2.5 py-1 rounded-lg border font-semibold transition-all cursor-pointer ${getStatusBadgeStyle(
                    st
                  )}`}
                >
                  {st}
                </button>
              ))}
            </div>

            {/* Search Input */}
            <div className="p-4 border-b border-slate-200 bg-white">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search client name, area, location, or service type..."
                  value={clientSearchTerm}
                  onChange={(e) => setClientSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 focus:bg-white transition-all font-medium"
                  autoFocus
                />
              </div>
            </div>

            {/* Client Lists Body */}
            <div className="p-4 overflow-y-auto space-y-4 flex-1">
              {/* Section 1: Work Order Bookings */}
              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-blue-600" />
                  <span>Existing Client Work Orders ({filteredBookings.length})</span>
                </h4>

                {filteredBookings.length === 0 ? (
                  <p className="text-xs text-slate-400 italic py-2">No matching work orders found.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {filteredBookings.map((b) => (
                      <div
                        key={b.id}
                        className="p-3 rounded-xl border border-blue-200 bg-blue-50/40 hover:bg-blue-100/70 hover:border-blue-400 transition-all flex flex-col justify-between gap-2 shadow-2xs group"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h5 className="font-bold text-sm text-blue-950 leading-tight">
                              {b.clientName}
                            </h5>
                            <span className="text-[10px] font-extrabold text-blue-800 bg-blue-200/80 px-2 py-0.5 rounded-full shrink-0">
                              {settings.currency} {b.serviceCharge.toLocaleString()}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 text-xs text-slate-600 mt-1">
                            <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                            <span className="truncate">{b.locationDetails || 'Doha, Qatar'}</span>
                          </div>

                          <div className="flex items-center gap-3 text-[11px] text-slate-500 mt-1.5">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3 text-slate-400" />
                              {b.startTime} - {b.endTime} ({b.expectedDurationHours}h)
                            </span>
                            <span className="bg-slate-200/70 text-slate-700 px-1.5 py-0.5 rounded text-[10px] font-medium">
                              {b.serviceType}
                            </span>
                          </div>
                        </div>

                        <button
                          onClick={() => handleModalAssignBooking(b)}
                          className="w-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-1.5 rounded-lg shadow-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer mt-1"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Assign to {activeSlot.employeeName}</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Section 2: Client Directory */}
              <div className="pt-2 border-t border-slate-100">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Clients Master Directory ({filteredClients.length})</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {filteredClients.map((c) => {
                    const clientName = c.companyName || `${c.firstName} ${c.lastName}`.trim();
                    const loc = c.locations[0]
                      ? `${c.locations[0].buildingName || c.locations[0].name}, ${c.locations[0].areaLandmark || c.locations[0].city}`
                      : c.billingAddress;
                    const agr = c.agreements[0];

                    return (
                      <div
                        key={c.id}
                        className="p-3 rounded-xl border border-slate-200 bg-white hover:border-blue-400 hover:bg-blue-50/30 transition-all flex flex-col justify-between gap-2 shadow-2xs"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h5 className="font-bold text-sm text-slate-900 leading-tight">
                              {clientName}
                            </h5>
                            <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-200 shrink-0">
                              {c.category}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 text-xs text-slate-600 mt-1">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="truncate">{loc}</span>
                          </div>

                          {agr && (
                            <p className="text-[11px] text-slate-500 mt-1">
                              Agreement: <span className="font-semibold">{agr.serviceType}</span> ({settings.currency} {agr.agreedChargePerVisit}/visit)
                            </p>
                          )}
                        </div>

                        <button
                          onClick={() => handleModalAssignClient(c.id)}
                          className="w-full bg-slate-800 hover:bg-blue-700 text-white text-xs font-bold py-1.5 rounded-lg shadow-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer mt-1"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Assign Client</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
              <span>Choosing a client automatically updates the slot and calculates weekly hours.</span>
              <button
                onClick={closeSlotPicker}
                className="bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 px-4 py-1.5 rounded-xl font-semibold shadow-2xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
