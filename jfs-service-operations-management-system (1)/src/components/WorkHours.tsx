import React, { useState, useEffect } from 'react';
import { Timer, CheckCircle, Clock, FileText, Check, X, Shield } from 'lucide-react';
import { getBookings, getWorkLogs, saveWorkLogs, saveBookings, addAuditLog } from '../services/storageService';
import { ServiceBooking, WorkLog } from '../types';

export const WorkHours: React.FC = () => {
  const [bookings, setBookings] = useState<ServiceBooking[]>(getBookings());
  const [workLogs, setWorkLogs] = useState<WorkLog[]>(getWorkLogs());

  useEffect(() => {
    const handleUpdate = () => {
      setBookings(getBookings());
      setWorkLogs(getWorkLogs());
    };
    window.addEventListener('jfs_data_updated', handleUpdate);
    return () => window.removeEventListener('jfs_data_updated', handleUpdate);
  }, []);

  const handleApproveWork = (bookingId: string) => {
    // Update booking to Approved
    const updatedBookings = bookings.map((b) => (b.id === bookingId ? { ...b, status: 'Approved' as any } : b));
    saveBookings(updatedBookings);

    // Update or create work log
    const existingLog = workLogs.find((wl) => wl.bookingId === bookingId);
    if (existingLog) {
      const updatedLogs = workLogs.map((wl) => (wl.bookingId === bookingId ? { ...wl, completionStatus: 'Approved' as const } : wl));
      saveWorkLogs(updatedLogs);
    } else {
      const b = bookings.find((bk) => bk.id === bookingId);
      if (b) {
        const newLog: WorkLog = {
          id: 'wl-' + Math.random().toString(36).substring(2, 9),
          bookingId,
          scheduledStartTime: b.startTime,
          scheduledEndTime: b.endTime,
          scheduledHours: b.expectedDurationHours,
          actualStartTime: b.startTime,
          actualEndTime: b.endTime,
          actualWorkingHours: b.expectedDurationHours,
          breakDurationMinutes: 30,
          additionalHours: 0,
          completionStatus: 'Approved',
          employeeRemarks: 'Completed as scheduled.',
          adminRemarks: 'Approved for billing.',
          clientConfirmed: true,
          completedAt: new Date().toISOString(),
        };
        saveWorkLogs([newLog, ...workLogs]);
      }
    }
    addAuditLog('Approve Work Log', `Approved work hours and completion for booking ${bookingId}`, 'WorkLog', bookingId);
  };

  return (
    <div className="p-8 space-y-6 bg-slate-50/50 min-h-full">
      {/* Top Header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Work Hours & Service Completion</h2>
        <p className="text-sm text-slate-500 mt-0.5">Track scheduled vs actual hours, verify service completion, and approve for invoicing.</p>
      </div>

      {/* Bookings Work Tracking Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-sm">Service Completion & Hour Verifications</h3>
          <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-3 py-1 rounded-full">
            {bookings.length} Total Services
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-6">Booking ID</th>
                <th className="py-3 px-6">Client & Service</th>
                <th className="py-3 px-6">Scheduled Hours</th>
                <th className="py-3 px-6">Actual Working Hours</th>
                <th className="py-3 px-6">Break / OT</th>
                <th className="py-3 px-6">Workflow Status</th>
                <th className="py-3 px-6 text-right">Approval Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
              {bookings.map((b) => {
                const log = workLogs.find((wl) => wl.bookingId === b.id);
                return (
                  <tr key={b.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-4 px-6 font-mono font-bold text-slate-900">{b.bookingCode}</td>
                    <td className="py-4 px-6">
                      <p className="font-bold text-slate-900">{b.clientName}</p>
                      <p className="text-slate-500">{b.serviceType}</p>
                    </td>
                    <td className="py-4 px-6 font-medium">
                      {b.startTime} - {b.endTime}
                      <span className="block font-bold text-slate-900">{b.expectedDurationHours} hrs</span>
                    </td>
                    <td className="py-4 px-6 font-bold text-blue-600">{log ? `${log.actualWorkingHours} hrs` : `${b.expectedDurationHours} hrs`}</td>
                    <td className="py-4 px-6 text-slate-600">
                      Break: {log?.breakDurationMinutes || 30} mins
                      <span className="block text-[11px] text-slate-400">OT: {log?.additionalHours || 0} hrs</span>
                    </td>
                    <td className="py-4 px-6">
                      <span
                        className={`inline-flex px-2.5 py-1 rounded-full font-semibold text-[10px] ${
                          b.status === 'Approved'
                            ? 'bg-emerald-50 text-emerald-700'
                            : b.status === 'Completed'
                            ? 'bg-teal-50 text-teal-700'
                            : 'bg-blue-50 text-blue-700'
                        }`}
                      >
                        {b.status}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right">
                      {b.status === 'Approved' ? (
                        <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold text-xs">
                          <CheckCircle className="w-4 h-4" /> Ready for Invoice
                        </span>
                      ) : (
                        <button
                          onClick={() => handleApproveWork(b.id)}
                          className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-3.5 py-1.5 rounded-xl text-xs shadow-xs transition-all"
                        >
                          Approve Service
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
