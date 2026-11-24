import {
  Client,
  Employee,
  ServiceBooking,
  WorkLog,
  Invoice,
  Payment,
  CompanySettings,
  AuditLog,
  User,
  Quotation,
} from '../types';
import {
  initialClients,
  initialEmployees,
  initialBookings,
  initialWorkLogs,
  initialInvoices,
  initialPayments,
  initialCompanySettings,
  initialAuditLogs,
  initialQuotations,
} from '../data/mockData';

const STORAGE_KEYS = {
  CLIENTS: 'jfs_clients_v1',
  EMPLOYEES: 'jfs_employees_v1',
  BOOKINGS: 'jfs_bookings_v1',
  WORK_LOGS: 'jfs_work_logs_v1',
  INVOICES: 'jfs_invoices_v1',
  PAYMENTS: 'jfs_payments_v1',
  SETTINGS: 'jfs_settings_v1',
  AUDIT_LOGS: 'jfs_audit_logs_v1',
  CURRENT_USER: 'jfs_current_user_v1',
  AUTH_SESSION: 'jfs_auth_session_v1',
  QUOTATIONS: 'jfs_quotations_v1',
};

export interface DemoUserAccount {
  user: User;
  password: string;
  badge: string;
  description: string;
}

export const DEMO_USERS: DemoUserAccount[] = [
  {
    user: {
      id: 'usr-001',
      name: 'Amina Al-Ansari',
      email: 'admin@jfsservices.qa',
      role: 'Admin',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
    },
    password: 'password123',
    badge: 'Executive',
    description: 'Full System Control & Billing Access',
  },
  {
    user: {
      id: 'usr-002',
      name: 'Tariq Mansoor',
      email: 'operations@jfsservices.qa',
      role: 'Operations Manager',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
    },
    password: 'password123',
    badge: 'Operations',
    description: 'Rosters, Dispatch & Resource Allocation',
  },
  {
    user: {
      id: 'usr-003',
      name: 'Fatima Al-Kuwari',
      email: 'accounts@jfsservices.qa',
      role: 'Accounts',
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=100&auto=format&fit=crop&q=80',
    },
    password: 'password123',
    badge: 'Finance',
    description: 'Invoices, Collections & Cash Flow',
  },
  {
    user: {
      id: 'usr-004',
      name: 'Ramesh Kumar',
      email: 'supervisor@jfsservices.qa',
      role: 'Supervisor',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80',
    },
    password: 'password123',
    badge: 'Field Operations',
    description: 'Daily Check-in, Work Logs & Quality Audit',
  },
  {
    user: {
      id: 'usr-005',
      name: 'Sita Rai',
      email: 'employee@jfsservices.qa',
      role: 'Employee',
      avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100&auto=format&fit=crop&q=80',
      employeeId: 'emp-002',
    },
    password: 'password123',
    badge: 'Staff',
    description: 'Assigned Client Work Orders & Timesheets',
  },
];

export const getAuthSession = (): { user: User; token: string; loggedInAt: string } | null => {
  const session = localStorage.getItem(STORAGE_KEYS.AUTH_SESSION);
  if (!session) return null;
  try {
    return JSON.parse(session);
  } catch {
    return null;
  }
};

export const getCurrentUser = (): User | null => {
  const session = getAuthSession();
  if (session && session.user) {
    return session.user;
  }
  return null;
};

export const setCurrentUser = (user: User | null) => {
  if (user) {
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
    const token = 'jfs_token_' + Math.random().toString(36).substring(2);
    localStorage.setItem(
      STORAGE_KEYS.AUTH_SESSION,
      JSON.stringify({ user, token, loggedInAt: new Date().toISOString() })
    );
  } else {
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    localStorage.removeItem(STORAGE_KEYS.AUTH_SESSION);
  }
  window.dispatchEvent(new Event('jfs_auth_changed'));
  window.dispatchEvent(new Event('jfs_data_updated'));
};

export const loginUser = async (email: string, password: string): Promise<User> => {
  // Artificial realistic network delay to demonstrate loading icon
  await new Promise((resolve) => setTimeout(resolve, 800));

  const cleanEmail = email.trim().toLowerCase();
  const foundAccount = DEMO_USERS.find((d) => d.user.email.toLowerCase() === cleanEmail);

  if (foundAccount) {
    if (password !== foundAccount.password && password !== 'password123') {
      throw new Error('Incorrect password. For demo accounts use: password123');
    }
    setCurrentUser(foundAccount.user);
    addAuditLog('Sign In', `${foundAccount.user.name} signed into ${foundAccount.user.role} portal`, 'User', foundAccount.user.id);
    return foundAccount.user;
  }

  // Allow custom email sign-in with default Admin or Employee role
  if (!cleanEmail.includes('@')) {
    throw new Error('Please enter a valid email address');
  }
  if (!password || password.length < 4) {
    throw new Error('Password must be at least 4 characters');
  }

  const namePart = cleanEmail.split('@')[0];
  const customUser: User = {
    id: 'usr-' + Math.random().toString(36).substring(2, 8),
    name: namePart.charAt(0).toUpperCase() + namePart.slice(1).replace('.', ' '),
    email: cleanEmail,
    role: 'Admin',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
  };

  setCurrentUser(customUser);
  addAuditLog('Sign In', `${customUser.name} signed in with custom credentials`, 'User', customUser.id);
  return customUser;
};

export const logoutUser = async (): Promise<void> => {
  const user = getCurrentUser();
  if (user) {
    addAuditLog('Sign Out', `${user.name} logged out from the platform`, 'User', user.id);
  }
  // Brief transition delay
  await new Promise((resolve) => setTimeout(resolve, 500));
  setCurrentUser(null);
};

export const getClients = (): Client[] => {
  const stored = localStorage.getItem(STORAGE_KEYS.CLIENTS);
  if (!stored) {
    localStorage.setItem(STORAGE_KEYS.CLIENTS, JSON.stringify(initialClients));
    return initialClients;
  }
  try {
    return JSON.parse(stored);
  } catch {
    return initialClients;
  }
};

export const saveClients = (clients: Client[]) => {
  localStorage.setItem(STORAGE_KEYS.CLIENTS, JSON.stringify(clients));
  window.dispatchEvent(new Event('jfs_data_updated'));
};

export const getEmployees = (): Employee[] => {
  const stored = localStorage.getItem(STORAGE_KEYS.EMPLOYEES);
  let list: Employee[] = [];
  if (!stored) {
    list = initialEmployees;
    localStorage.setItem(STORAGE_KEYS.EMPLOYEES, JSON.stringify(initialEmployees));
    return list;
  }
  try {
    list = JSON.parse(stored);
  } catch {
    list = initialEmployees;
  }

  // Hydrate missing visa/passport info for mock records if cached from earlier sessions
  let modified = false;
  list = list.map((emp) => {
    const matchMock = initialEmployees.find((m) => m.id === emp.id || m.employeeId === emp.employeeId);
    if (matchMock && (!emp.visaExpiryDate || !emp.passportNumber)) {
      modified = true;
      return {
        ...emp,
        qidNumber: emp.qidNumber || matchMock.qidNumber,
        visaNumber: emp.visaNumber || matchMock.visaNumber,
        visaType: emp.visaType || matchMock.visaType,
        visaIssueDate: emp.visaIssueDate || matchMock.visaIssueDate,
        visaExpiryDate: emp.visaExpiryDate || matchMock.visaExpiryDate,
        passportNumber: emp.passportNumber || matchMock.passportNumber,
        passportCountry: emp.passportCountry || matchMock.passportCountry,
        nationality: emp.nationality || matchMock.nationality,
        passportIssueDate: emp.passportIssueDate || matchMock.passportIssueDate,
        passportExpiryDate: emp.passportExpiryDate || matchMock.passportExpiryDate,
      };
    }
    return emp;
  });

  if (modified) {
    localStorage.setItem(STORAGE_KEYS.EMPLOYEES, JSON.stringify(list));
  }
  return list;
};

export const saveEmployees = (employees: Employee[]) => {
  localStorage.setItem(STORAGE_KEYS.EMPLOYEES, JSON.stringify(employees));
  window.dispatchEvent(new Event('jfs_data_updated'));
};

export const getBookings = (): ServiceBooking[] => {
  const stored = localStorage.getItem(STORAGE_KEYS.BOOKINGS);
  if (!stored) {
    localStorage.setItem(STORAGE_KEYS.BOOKINGS, JSON.stringify(initialBookings));
    return initialBookings;
  }
  try {
    return JSON.parse(stored);
  } catch {
    return initialBookings;
  }
};

export const saveBookings = (bookings: ServiceBooking[]) => {
  localStorage.setItem(STORAGE_KEYS.BOOKINGS, JSON.stringify(bookings));
  window.dispatchEvent(new Event('jfs_data_updated'));
};

export const getWorkLogs = (): WorkLog[] => {
  const stored = localStorage.getItem(STORAGE_KEYS.WORK_LOGS);
  if (!stored) {
    localStorage.setItem(STORAGE_KEYS.WORK_LOGS, JSON.stringify(initialWorkLogs));
    return initialWorkLogs;
  }
  try {
    return JSON.parse(stored);
  } catch {
    return initialWorkLogs;
  }
};

export const saveWorkLogs = (workLogs: WorkLog[]) => {
  localStorage.setItem(STORAGE_KEYS.WORK_LOGS, JSON.stringify(workLogs));
  window.dispatchEvent(new Event('jfs_data_updated'));
};

export const getInvoices = (): Invoice[] => {
  const stored = localStorage.getItem(STORAGE_KEYS.INVOICES);
  if (!stored) {
    localStorage.setItem(STORAGE_KEYS.INVOICES, JSON.stringify(initialInvoices));
    return initialInvoices;
  }
  try {
    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed) || parsed.length <= 1) {
      localStorage.setItem(STORAGE_KEYS.INVOICES, JSON.stringify(initialInvoices));
      return initialInvoices;
    }
    return parsed;
  } catch {
    return initialInvoices;
  }
};

export const saveInvoices = (invoices: Invoice[]) => {
  localStorage.setItem(STORAGE_KEYS.INVOICES, JSON.stringify(invoices));
  window.dispatchEvent(new Event('jfs_data_updated'));
};

export const getPayments = (): Payment[] => {
  const stored = localStorage.getItem(STORAGE_KEYS.PAYMENTS);
  if (!stored) {
    localStorage.setItem(STORAGE_KEYS.PAYMENTS, JSON.stringify(initialPayments));
    return initialPayments;
  }
  try {
    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed) || parsed.length <= 1) {
      localStorage.setItem(STORAGE_KEYS.PAYMENTS, JSON.stringify(initialPayments));
      return initialPayments;
    }
    return parsed;
  } catch {
    return initialPayments;
  }
};

export const savePayments = (payments: Payment[]) => {
  localStorage.setItem(STORAGE_KEYS.PAYMENTS, JSON.stringify(payments));
  window.dispatchEvent(new Event('jfs_data_updated'));
};

export const getCompanySettings = (): CompanySettings => {
  const stored = localStorage.getItem(STORAGE_KEYS.SETTINGS);
  if (!stored) {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(initialCompanySettings));
    return initialCompanySettings;
  }
  try {
    return JSON.parse(stored);
  } catch {
    return initialCompanySettings;
  }
};

export const saveCompanySettings = (settings: CompanySettings) => {
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  window.dispatchEvent(new Event('jfs_data_updated'));
};

export const getAuditLogs = (): AuditLog[] => {
  const stored = localStorage.getItem(STORAGE_KEYS.AUDIT_LOGS);
  if (!stored) {
    localStorage.setItem(STORAGE_KEYS.AUDIT_LOGS, JSON.stringify(initialAuditLogs));
    return initialAuditLogs;
  }
  try {
    return JSON.parse(stored);
  } catch {
    return initialAuditLogs;
  }
};

export const addAuditLog = (action: string, details: string, entityType: string, entityId?: string) => {
  const user = getCurrentUser();
  const logs = getAuditLogs();
  const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
  const newLog: AuditLog = {
    id: 'aud-' + Math.random().toString(36).substring(2, 9),
    timestamp: now,
    userName: user ? user.name : 'System',
    userRole: user ? user.role : 'Admin',
    action,
    details,
    entityType,
    entityId,
  };
  localStorage.setItem(STORAGE_KEYS.AUDIT_LOGS, JSON.stringify([newLog, ...logs]));
  window.dispatchEvent(new Event('jfs_data_updated'));
};

export const getQuotations = (): Quotation[] => {
  const stored = localStorage.getItem(STORAGE_KEYS.QUOTATIONS);
  if (!stored) {
    localStorage.setItem(STORAGE_KEYS.QUOTATIONS, JSON.stringify(initialQuotations));
    return initialQuotations;
  }
  try {
    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      localStorage.setItem(STORAGE_KEYS.QUOTATIONS, JSON.stringify(initialQuotations));
      return initialQuotations;
    }
    return parsed;
  } catch {
    return initialQuotations;
  }
};

export const saveQuotations = (quotations: Quotation[]) => {
  localStorage.setItem(STORAGE_KEYS.QUOTATIONS, JSON.stringify(quotations));
  window.dispatchEvent(new Event('jfs_data_updated'));
};

export const convertQuotationToCustomer = (quotationId: string): { client: Client; booking: ServiceBooking; quotation: Quotation } => {
  const quotations = getQuotations();
  const quoteIndex = quotations.findIndex((q) => q.id === quotationId);
  if (quoteIndex === -1) {
    throw new Error(`Quotation with ID ${quotationId} not found.`);
  }

  const quote = quotations[quoteIndex];
  const clients = getClients();
  const bookings = getBookings();

  // Generate unique IDs
  const timestamp = Date.now().toString(36);
  const randomSuffix = Math.floor(Math.random() * 900 + 100);
  const newClientId = `cli-qt-${timestamp}-${randomSuffix}`;
  const newLocationId = `loc-qt-${timestamp}-1`;
  const newAgreementId = `agr-qt-${timestamp}-1`;
  const newBookingId = `book-qt-${timestamp}-${randomSuffix}`;
  const bookingCode = `JFS-BK-${Math.floor(8300 + Math.random() * 700)}`;

  const companyOrPerson = quote.companyName?.trim() || quote.leadName;
  const nameParts = quote.leadName.trim().split(' ');
  const firstName = nameParts[0] || 'Customer';
  const lastName = nameParts.slice(1).join(' ') || (quote.category === 'Company' ? 'Executive' : 'Client');

  // 1. Create Client
  const newClient: Client = {
    id: newClientId,
    category: quote.category,
    title: quote.category === 'Company' ? 'Mr.' : 'VIP',
    firstName,
    lastName,
    companyName: quote.companyName?.trim() || undefined,
    contactNumber: quote.phone,
    whatsappNumber: quote.phone,
    email: quote.email,
    billingAddress: `${quote.serviceLocation}, ${quote.city}`,
    startDate: quote.estimatedStartDate || new Date().toISOString().split('T')[0],
    status: 'Active',
    remarks: `Onboarded from Quotation ${quote.quotationNumber}. Scope: ${quote.notes || 'Full cleaning & facility service'}`,
    locations: [
      {
        id: newLocationId,
        clientId: newClientId,
        name: quote.companyName ? `${quote.companyName} Primary Facility` : 'Residential Villa / Flat',
        apartmentVillaNumber: 'Premises 1',
        buildingName: quote.serviceLocation.split(',')[0] || 'Main Location',
        street: quote.serviceLocation,
        areaLandmark: quote.city || 'Doha',
        city: quote.city || 'Doha',
        country: 'Qatar',
        isDefault: true,
      },
    ],
    agreements: [
      {
        id: newAgreementId,
        clientId: newClientId,
        serviceType: quote.serviceType,
        serviceDescription: quote.items.map((i) => `${i.description} (${i.quantity} ${i.unit})`).join('; ') || quote.serviceType,
        billingMethod: 'Contract',
        agreedHourlyRate: 85,
        agreedChargePerVisit: quote.totalAmount,
        agreedServiceDurationHours: quote.expectedDurationHours || 4,
        includedEmployeesCount: 2,
        discountPercentage: quote.discountTotal > 0 && quote.subtotal > 0 ? Math.round((quote.discountTotal / quote.subtotal) * 100) : 0,
        taxPercentage: quote.taxPercentage || 0,
        contractStartDate: quote.estimatedStartDate || new Date().toISOString().split('T')[0],
        contractEndDate: '2026-12-31',
        paymentTerms: 'Net 30 Days',
        invoiceFrequency: quote.recurrence === 'Monthly' ? 'Monthly' : 'Per Service',
        recurringSchedule: quote.recurrence === 'Weekly' ? `Weekly on ${quote.weeklyDay || 'Sunday'}` : quote.recurrence,
        status: 'Active',
      },
    ],
  };

  // 2. Create Service Booking
  const newBooking: ServiceBooking = {
    id: newBookingId,
    bookingCode,
    clientId: newClientId,
    clientName: companyOrPerson,
    locationId: newLocationId,
    locationDetails: `${newClient.locations[0].name}, ${quote.serviceLocation}, ${quote.city}`,
    serviceType: quote.serviceType,
    serviceDate: quote.estimatedStartDate || new Date().toISOString().split('T')[0],
    numberOfDays: quote.recurrence === 'One-time' ? 1 : 7,
    startTime: quote.shift === 'Afternoon' ? '14:00' : '08:00',
    endTime: quote.shift === 'Afternoon' ? '18:00' : (quote.shift === 'Full Day' ? '16:00' : '14:00'),
    expectedDurationHours: quote.expectedDurationHours || 4,
    billingMethod: 'Contract',
    agreedRateSnapshot: 85,
    serviceCharge: quote.totalAmount,
    recurrence: quote.recurrence,
    weeklyDay: quote.weeklyDay || 'Sunday',
    shift: quote.shift,
    specialInstructions: `Converted from Quotation ${quote.quotationNumber}. Scope: ${quote.notes || 'Full standard cleaning protocol'}`,
    status: 'Scheduled',
    createdAt: new Date().toISOString(),
  };

  // 3. Update Quotation
  const updatedQuotation: Quotation = {
    ...quote,
    status: 'Converted',
    convertedClientId: newClientId,
    convertedClientName: companyOrPerson,
    convertedBookingId: newBookingId,
    convertedBookingCode: bookingCode,
    convertedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  quotations[quoteIndex] = updatedQuotation;

  // Persist all updates
  saveClients([newClient, ...clients]);
  saveBookings([newBooking, ...bookings]);
  saveQuotations(quotations);

  addAuditLog(
    'Convert to Customer',
    `Converted Quotation ${quote.quotationNumber} to Client "${companyOrPerson}" and Booking ${bookingCode}`,
    'Quotation',
    quote.id
  );

  return { client: newClient, booking: newBooking, quotation: updatedQuotation };
};

