export type UserRole = 'Admin' | 'Operations Manager' | 'Accounts' | 'Supervisor' | 'Employee';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  employeeId?: string; // Links to employee record if role is Employee
}

export type ClientCategory = 'Individual' | 'Company';
export type ClientStatus = 'Active' | 'Inactive';

export interface ServiceLocation {
  id: string;
  clientId: string;
  name: string; // e.g. "Main Villa" or "Office Floor 3"
  apartmentVillaNumber: string;
  buildingName: string;
  street: string;
  areaLandmark: string;
  city: string;
  country: string;
  isDefault?: boolean;
}

export type BillingMethod = 'Hourly' | 'Fixed per visit' | 'Contract';

export interface ServiceAgreement {
  id: string;
  clientId: string;
  serviceType: string;
  serviceDescription: string;
  billingMethod: BillingMethod;
  agreedHourlyRate: number;
  agreedChargePerVisit: number;
  agreedServiceDurationHours: number;
  includedEmployeesCount: number;
  discountPercentage: number;
  taxPercentage: number;
  contractStartDate: string;
  contractEndDate: string;
  paymentTerms: string; // e.g. "Net 30"
  invoiceFrequency: 'Per Service' | 'Weekly' | 'Bi-Weekly' | 'Monthly';
  recurringSchedule?: string;
  status: 'Active' | 'Expired' | 'Pending';
}

export interface Client {
  id: string;
  category: ClientCategory;
  title: string;
  firstName: string;
  lastName: string;
  companyName?: string;
  contactNumber: string;
  whatsappNumber: string;
  email: string;
  billingAddress: string;
  startDate: string;
  status: ClientStatus;
  remarks?: string;
  locations: ServiceLocation[];
  agreements: ServiceAgreement[];
}

export type EmploymentType = 'Full-Time' | 'Part-Time' | 'Contractor';
export type EmployeeStatus = 'Active' | 'Inactive' | 'On Leave' | 'Sick Leave' | 'Absent';

export interface Employee {
  id: string;
  employeeId: string;
  name: string;
  profilePhoto?: string;
  contactNumber: string;
  email: string;
  address: string;
  jobRole: string; // e.g. "Senior Cleaner", "Supervisor"
  joiningDate: string;
  employmentType: EmploymentType;
  status: EmployeeStatus;
  skills: string[];
  weeklyWorkingDays: string[]; // e.g. ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
  weeklyOffDays: string[]; // e.g. ["Sun"]
  availabilityStatus: 'Available' | 'Assigned' | 'OFF' | 'On Leave';
  remarks?: string;

  // Qatar Visa & Residency Details
  qidNumber?: string;
  visaNumber?: string;
  visaType?: 'Work Residence Permit' | 'Business Visa' | 'Transferable Visa' | 'Family Sponsorship' | string;
  visaIssueDate?: string; // YYYY-MM-DD
  visaExpiryDate?: string; // YYYY-MM-DD

  // Passport Details
  passportNumber?: string;
  passportCountry?: string;
  nationality?: string;
  passportIssueDate?: string; // YYYY-MM-DD
  passportExpiryDate?: string; // YYYY-MM-DD
}

export type BookingStatus = 'Scheduled' | 'Assigned' | 'In Progress' | 'Completed' | 'Approved' | 'Invoiced' | 'Cancelled' | 'Missed';
export type RecurrenceType = 'One-time' | 'Daily' | 'Weekly' | 'Monthly' | 'On-call';
export type ShiftType = 'Forenoon' | 'Afternoon' | 'Full Day';

export interface ServiceBooking {
  id: string;
  bookingCode: string;
  clientId: string;
  clientName: string;
  locationId: string;
  locationDetails: string;
  serviceType: string;
  serviceDate: string; // YYYY-MM-DD start date
  numberOfDays: number;
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  expectedDurationHours: number;
  billingMethod: BillingMethod;
  agreedRateSnapshot: number;
  serviceCharge: number;
  recurrence: RecurrenceType;
  weeklyDay?: string; // e.g. "Sunday"
  monthlyDate?: number; // e.g. 15
  shift: ShiftType;
  assignedEmployeeId?: string;
  assignedEmployeeName?: string;
  specialInstructions?: string;
  internalRemarks?: string;
  status: BookingStatus;
  createdAt: string;
}

export interface WorkLog {
  id: string;
  bookingId: string;
  scheduledStartTime: string;
  scheduledEndTime: string;
  scheduledHours: number;
  actualStartTime?: string;
  actualEndTime?: string;
  actualWorkingHours: number;
  breakDurationMinutes: number;
  additionalHours: number;
  completionStatus: 'Pending' | 'Completed' | 'Approved' | 'Disputed';
  employeeRemarks?: string;
  adminRemarks?: string;
  clientConfirmed: boolean;
  completedAt?: string;
}

export interface InvoiceItem {
  id: string;
  bookingId?: string;
  description: string;
  serviceDate: string;
  actualHoursOrQuantity: number;
  agreedRate: number;
  discount: number;
  tax: number;
  amount: number;
}

export type InvoiceStatus = 'Draft' | 'Issued' | 'Partially Paid' | 'Paid' | 'Overdue' | 'Cancelled';

export interface Invoice {
  id: string;
  invoiceNumber: string;
  clientId: string;
  clientName: string;
  clientBillingAddress: string;
  invoiceDate: string;
  dueDate: string;
  status: InvoiceStatus;
  items: InvoiceItem[];
  subtotal: number;
  discountTotal: number;
  taxTotal: number;
  advancePaymentApplied: number;
  previousOutstanding: number;
  totalAmount: number;
  amountPaid: number;
  balanceDue: number;
  notes?: string;
  createdAt: string;
}

export type PaymentMethod = 'Cash' | 'Bank Transfer' | 'Online Payment' | 'Card' | 'Other';
export type PaymentStatus = 'Unpaid' | 'Partially Paid' | 'Paid' | 'Overdue';

export interface PaymentAllocation {
  invoiceId: string;
  invoiceNumber: string;
  allocatedAmount: number;
}

export interface Payment {
  id: string;
  paymentCode: string;
  clientId: string;
  clientName: string;
  invoiceId?: string; // Primary invoice if applicable
  paymentDate: string;
  amount: number;
  paymentMethod: PaymentMethod;
  transactionReference: string;
  bankName?: string;
  remarks?: string;
  recordedBy: string;
  allocations: PaymentAllocation[];
}

export interface CompanySettings {
  companyName: string;
  tagline: string;
  logoUrl: string;
  contactNumber: string;
  email: string;
  website: string;
  address: string;
  currency: string; // e.g. "QAR"
  taxName: string; // e.g. "VAT"
  defaultTaxPercentage: number;
  invoicePrefix: string;
  paymentTermsDefault: string;
  workingDays: string[];
  timezone: string;
  notificationsEnabled: boolean;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  userName: string;
  userRole: UserRole;
  action: string;
  details: string;
  entityType: string;
  entityId?: string;
}

export type QuotationStatus = 'Draft' | 'Open' | 'Won' | 'Rejected' | 'Converted';

export interface QuotationItem {
  id: string;
  description: string;
  serviceType: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  discount: number;
  amount: number;
}

export interface Quotation {
  id: string;
  quotationNumber: string;
  leadName: string;
  companyName?: string;
  category: ClientCategory;
  email: string;
  phone: string;
  serviceLocation: string;
  city: string;
  serviceType: string;
  shift: ShiftType;
  recurrence: RecurrenceType;
  weeklyDay?: string;
  expectedDurationHours: number;
  estimatedStartDate: string;
  validUntil: string;
  items: QuotationItem[];
  subtotal: number;
  discountTotal: number;
  taxPercentage: number;
  taxTotal: number;
  totalAmount: number;
  status: QuotationStatus;
  notes?: string;
  terms?: string;
  convertedClientId?: string;
  convertedClientName?: string;
  convertedBookingId?: string;
  convertedBookingCode?: string;
  convertedAt?: string;
  createdAt: string;
  updatedAt: string;
}
