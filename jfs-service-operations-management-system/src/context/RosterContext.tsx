import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { ServiceBooking, Employee, Client, ShiftType, BookingStatus } from '../types';
import {
  getBookings,
  saveBookings,
  getEmployees,
  getClients,
  addAuditLog,
} from '../services/storageService';
import { formatLocalDate, parseLocalDate } from '../utils/dateUtils';

interface RosterContextType {
  bookings: ServiceBooking[];
  employees: Employee[];
  clients: Client[];
  selectedDate: string;
  slotStatuses: Record<string, string>;
  setSelectedDate: (date: string) => void;
  assignEmployee: (
    bookingId: string,
    employeeId: string,
    targetDate?: string,
    targetShift?: ShiftType,
    targetDayName?: string
  ) => void;
  assignClientDirectly: (
    clientId: string,
    employeeId: string,
    targetDate: string,
    targetShift: ShiftType,
    targetDayName?: string
  ) => void;
  updateBooking: (bookingId: string, updates: Partial<ServiceBooking>) => void;
  createBooking: (newBooking: ServiceBooking) => void;
  unassignBooking: (bookingId: string) => void;
  updateBookingShift: (bookingId: string, shift: ShiftType) => void;
  updateBookingStatus: (bookingId: string, status: BookingStatus) => void;
  updateSlotStatus: (slotKey: string, status: string) => void;
  getAssignmentForSlot: (
    employeeId: string,
    dateStr: string,
    shift: 'Forenoon' | 'Afternoon',
    dayName?: string
  ) => ServiceBooking | undefined;
  refreshData: () => void;
}

const RosterContext = createContext<RosterContextType | undefined>(undefined);

const SLOT_STATUS_STORAGE_KEY = 'jfs_slot_statuses_v1';

export const RosterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [bookings, setBookings] = useState<ServiceBooking[]>(() => getBookings());
  const [employees, setEmployees] = useState<Employee[]>(() => getEmployees());
  const [clients, setClients] = useState<Client[]>(() => getClients());
  const [selectedDate, setSelectedDate] = useState<string>(() => formatLocalDate(new Date()));
  const [slotStatuses, setSlotStatuses] = useState<Record<string, string>>(() => {
    try {
      const stored = localStorage.getItem(SLOT_STATUS_STORAGE_KEY);
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  });

  const refreshData = useCallback(() => {
    setBookings(getBookings());
    setEmployees(getEmployees());
    setClients(getClients());
    try {
      const stored = localStorage.getItem(SLOT_STATUS_STORAGE_KEY);
      if (stored) setSlotStatuses(JSON.parse(stored));
    } catch {
      // ignore
    }
  }, []);

  // Listen for global storage and custom events
  useEffect(() => {
    window.addEventListener('jfs_data_updated', refreshData);
    window.addEventListener('storage', refreshData);
    return () => {
      window.removeEventListener('jfs_data_updated', refreshData);
      window.removeEventListener('storage', refreshData);
    };
  }, [refreshData]);

  const assignEmployee = useCallback(
    (
      bookingId: string,
      employeeId: string,
      targetDate?: string,
      targetShift?: ShiftType,
      targetDayName?: string
    ) => {
      const allEmployees = getEmployees();
      const isUnassigning = !employeeId || employeeId === 'unassigned';
      const emp = isUnassigning ? undefined : allEmployees.find((e) => e.id === employeeId);
      const effectiveDate = targetDate || selectedDate;

      let calculatedDayName = targetDayName;
      if (!calculatedDayName && effectiveDate) {
        try {
          calculatedDayName = parseLocalDate(effectiveDate).toLocaleDateString('en-US', { weekday: 'long' });
        } catch {
          // ignore
        }
      }

      const currentBookings = getBookings();
      const updated = currentBookings.map((b) => {
        if (b.id === bookingId) {
          return {
            ...b,
            assignedEmployeeId: isUnassigning ? undefined : employeeId,
            assignedEmployeeName: isUnassigning ? undefined : (emp ? emp.name : b.assignedEmployeeName),
            serviceDate: effectiveDate,
            shift: targetShift || b.shift,
            weeklyDay: calculatedDayName || b.weeklyDay,
            status: (isUnassigning ? 'Scheduled' : 'Assigned') as BookingStatus,
          };
        }
        return b;
      });

      setBookings(updated);
      saveBookings(updated);
      addAuditLog(
        isUnassigning ? 'Unassign Work Order' : 'Assign Work Order',
        isUnassigning
          ? `Unassigned work order ${bookingId}`
          : `Assigned work order ${bookingId} to ${emp?.name || employeeId} for ${effectiveDate}`,
        'ServiceBooking',
        bookingId
      );
    },
    [selectedDate]
  );

  const updateBooking = useCallback((bookingId: string, updates: Partial<ServiceBooking>) => {
    const allEmployees = getEmployees();
    const currentBookings = getBookings();

    const updated = currentBookings.map((b) => {
      if (b.id === bookingId) {
        let assignedEmployeeName = updates.assignedEmployeeName !== undefined
          ? updates.assignedEmployeeName
          : b.assignedEmployeeName;

        if (updates.assignedEmployeeId !== undefined) {
          if (!updates.assignedEmployeeId || updates.assignedEmployeeId === 'unassigned') {
            assignedEmployeeName = undefined;
          } else {
            const emp = allEmployees.find((e) => e.id === updates.assignedEmployeeId);
            assignedEmployeeName = emp ? emp.name : undefined;
          }
        }

        let weeklyDay = updates.weeklyDay !== undefined ? updates.weeklyDay : b.weeklyDay;
        const effectiveDate = updates.serviceDate || b.serviceDate;
        if (!updates.weeklyDay && effectiveDate) {
          try {
            weeklyDay = parseLocalDate(effectiveDate).toLocaleDateString('en-US', { weekday: 'long' });
          } catch {
            // ignore
          }
        }

        const isUnassign = updates.assignedEmployeeId === '' || updates.assignedEmployeeId === 'unassigned';

        return {
          ...b,
          ...updates,
          assignedEmployeeId: isUnassign ? undefined : (updates.assignedEmployeeId !== undefined ? updates.assignedEmployeeId : b.assignedEmployeeId),
          assignedEmployeeName: isUnassign ? undefined : assignedEmployeeName,
          weeklyDay,
        };
      }
      return b;
    });

    setBookings(updated);
    saveBookings(updated);
    addAuditLog('Update Work Order', `Updated work order ${bookingId}`, 'ServiceBooking', bookingId);
  }, []);

  const createBooking = useCallback((newBooking: ServiceBooking) => {
    const currentBookings = getBookings();
    const updated = [newBooking, ...currentBookings];
    setBookings(updated);
    saveBookings(updated);
    addAuditLog('Create Work Order', `Created work order ${newBooking.bookingCode} for ${newBooking.clientName}`, 'ServiceBooking', newBooking.id);
  }, []);

  const assignClientDirectly = useCallback(
    (
      clientId: string,
      employeeId: string,
      targetDate: string,
      targetShift: ShiftType,
      targetDayName?: string
    ) => {
      const allEmployees = getEmployees();
      const emp = allEmployees.find((e) => e.id === employeeId);
      const allClients = getClients();
      const client = allClients.find((c) => c.id === clientId);
      if (!client) return;

      const currentBookings = getBookings();
      // Check if an existing booking for this client can be assigned
      const existing = currentBookings.find(
        (b) => b.clientId === clientId && (!b.assignedEmployeeId || b.assignedEmployeeId === employeeId)
      );

      if (existing) {
        assignEmployee(existing.id, employeeId, targetDate, targetShift, targetDayName);
      } else {
        const clientDisplayName = client.companyName || `${client.firstName} ${client.lastName}`.trim();
        const primaryLoc = client.locations[0];
        const locationStr = primaryLoc
          ? `${primaryLoc.buildingName || primaryLoc.name}, ${primaryLoc.areaLandmark || primaryLoc.city}`
          : client.billingAddress || 'Doha, Qatar';
        const primaryAgr = client.agreements[0];

        const newBooking: ServiceBooking = {
          id: `book-${Date.now()}`,
          bookingCode: `JFS-BK-${Math.floor(1000 + Math.random() * 9000)}`,
          clientId: client.id,
          clientName: clientDisplayName,
          locationId: primaryLoc?.id || 'loc-default',
          locationDetails: locationStr,
          serviceType: primaryAgr?.serviceType || 'General Facility Cleaning',
          serviceDate: targetDate,
          numberOfDays: 1,
          startTime: targetShift === 'Forenoon' ? '08:00' : '14:00',
          endTime: targetShift === 'Forenoon' ? '12:00' : '18:00',
          expectedDurationHours: 4,
          billingMethod: primaryAgr?.billingMethod || 'Hourly',
          agreedRateSnapshot: primaryAgr?.agreedHourlyRate || 65,
          serviceCharge: primaryAgr?.agreedChargePerVisit || 260,
          recurrence: 'Weekly',
          weeklyDay: targetDayName,
          shift: targetShift,
          assignedEmployeeId: employeeId,
          assignedEmployeeName: emp?.name,
          status: 'Assigned',
          createdAt: new Date().toISOString().split('T')[0],
        };

        const updated = [newBooking, ...currentBookings];
        setBookings(updated);
        saveBookings(updated);
        addAuditLog(
          'Assign Client',
          `Created and assigned work order for ${clientDisplayName} to ${emp?.name || employeeId} for ${targetDate} (${targetShift})`,
          'ServiceBooking',
          newBooking.id
        );
      }
    },
    [assignEmployee]
  );

  const unassignBooking = useCallback((bookingId: string) => {
    const currentBookings = getBookings();
    const updated = currentBookings.map((b) => {
      if (b.id === bookingId) {
        return {
          ...b,
          assignedEmployeeId: undefined,
          assignedEmployeeName: undefined,
          status: 'Scheduled' as BookingStatus,
        };
      }
      return b;
    });
    setBookings(updated);
    saveBookings(updated);
    addAuditLog('Unassign Work Order', `Unassigned work order ${bookingId}`, 'ServiceBooking', bookingId);
  }, []);

  const updateBookingShift = useCallback((bookingId: string, shift: ShiftType) => {
    const currentBookings = getBookings();
    const updated = currentBookings.map((b) => (b.id === bookingId ? { ...b, shift } : b));
    setBookings(updated);
    saveBookings(updated);
  }, []);

  const updateBookingStatus = useCallback((bookingId: string, status: BookingStatus) => {
    const currentBookings = getBookings();
    const updated = currentBookings.map((b) => (b.id === bookingId ? { ...b, status } : b));
    setBookings(updated);
    saveBookings(updated);
    addAuditLog('Update Status', `Updated booking status to ${status}`, 'ServiceBooking', bookingId);
  }, []);

  const updateSlotStatus = useCallback((slotKey: string, status: string) => {
    setSlotStatuses((prev) => {
      const updated = { ...prev, [slotKey]: status };
      try {
        localStorage.setItem(SLOT_STATUS_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
  }, []);

  const getAssignmentForSlot = useCallback(
    (
      employeeId: string,
      dateStr: string,
      shift: 'Forenoon' | 'Afternoon',
      dayName?: string
    ): ServiceBooking | undefined => {
      const emp = employees.find((e) => e.id === employeeId);
      const empName = emp?.name;

      return bookings.find((b) => {
        // 1. Employee matching (by ID or exact name)
        const empMatch =
          b.assignedEmployeeId === employeeId ||
          (empName && b.assignedEmployeeName === empName);
        if (!empMatch) return false;

        // 2. Shift matching
        const shiftMatch =
          shift === 'Forenoon'
            ? b.shift === 'Forenoon' || b.shift === 'Full Day'
            : b.shift === 'Afternoon' || b.shift === 'Full Day';
        if (!shiftMatch) return false;

        // 3. Direct calendar date match
        if (b.serviceDate === dateStr) return true;

        // 4. Daily recurring booking: matches every day
        if (b.recurrence === 'Daily') return true;

        // 5. Weekly recurring booking: matches weekly day name (e.g. "Sunday", "Friday")
        if (b.recurrence === 'Weekly' && b.weeklyDay && dayName) {
          if (b.weeklyDay.trim().toLowerCase() === dayName.trim().toLowerCase()) {
            return true;
          }
        }

        // 6. Multi-day span matching (if numberOfDays > 1)
        if (b.numberOfDays && b.numberOfDays > 1 && b.serviceDate) {
          try {
            const start = new Date(b.serviceDate).getTime();
            const current = new Date(dateStr).getTime();
            const end = start + (b.numberOfDays - 1) * 24 * 60 * 60 * 1000;
            if (current >= start && current <= end) return true;
          } catch {
            // fallback
          }
        }

        return false;
      });
    },
    [bookings, employees]
  );

  const value = useMemo(
    () => ({
      bookings,
      employees,
      clients,
      selectedDate,
      slotStatuses,
      setSelectedDate,
      assignEmployee,
      assignClientDirectly,
      updateBooking,
      createBooking,
      unassignBooking,
      updateBookingShift,
      updateBookingStatus,
      updateSlotStatus,
      getAssignmentForSlot,
      refreshData,
    }),
    [
      bookings,
      employees,
      clients,
      selectedDate,
      slotStatuses,
      assignEmployee,
      assignClientDirectly,
      updateBooking,
      createBooking,
      unassignBooking,
      updateBookingShift,
      updateBookingStatus,
      updateSlotStatus,
      getAssignmentForSlot,
      refreshData,
    ]
  );

  return <RosterContext.Provider value={value}>{children}</RosterContext.Provider>;
};

export const useRoster = (): RosterContextType => {
  const context = useContext(RosterContext);
  if (!context) {
    throw new Error('useRoster must be used within a RosterProvider');
  }
  return context;
};
