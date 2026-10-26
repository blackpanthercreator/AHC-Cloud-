/**
 * AHC Cloud - Hospital Management System Types
 */

export type Role = 'admin' | 'receptionist' | 'doctor' | 'lab' | 'pharmacy' | 'patient';

export interface StaffUser {
  id: string;
  name: string;
  role: Role;
  username: string; // Used for login
  password: string;
  department?: string;
  specialty?: string;
  phone?: string;
  email?: string;
  isReceptionistAndAdmin?: boolean; // For Gulab Khan & Hassan who hold dual rights
  isMasterAdmin?: boolean; // Exclusive single-slot master admin
  photoUrl?: string;
}

export interface Patient {
  id: string; // e.g., PAT-1001 or MR-000678
  mrNumber?: string; // e.g. MR-000678
  name: string;
  fatherName?: string; // e.g. Ahmed Hammad
  phone: string;
  cnic?: string;
  age?: number | string; // Age in years (e.g., 28)
  dob?: string; // YYYY-MM-DD
  gender: 'Male' | 'Female' | 'Other';
  bloodGroup: 'A+' | 'A-' | 'B+' | 'B-' | 'O+' | 'O-' | 'AB+' | 'AB-';
  allergies?: string;
  medicalConditions?: string;
  pin: string; // Assigned by Receptionist for patient portal access
  registeredAt: string; // ISO date string
  registeredBy?: string;
  photoUrl?: string;
}

export type QueueStatus = 'waiting' | 'in_consultation' | 'completed' | 'cancelled';

export interface Token {
  id: string; // e.g. TKN-8921
  tokenNumber: string; // e.g. T-101
  patientId: string;
  patientName: string;
  patientPhone: string;
  doctorId: string;
  doctorName: string;
  department: string;
  roomNo: string;
  queueStatus: QueueStatus;
  consultationFee: number;
  discount: number;
  netFee: number;
  isPaid: boolean;
  qrCodeData: string;
  createdAt: string;
  notes?: string;
}

export interface Vitals {
  bp?: string; // e.g., "120/80"
  pulse?: number; // bpm
  temp?: number; // °F
  weight?: number; // kg
  spo2?: number; // %
}

export interface PrescribedMedicine {
  id: string;
  name: string;
  dosage: string; // e.g. "500mg"
  frequency: string; // e.g. "1-0-1 (After meals)"
  duration: string; // e.g. "5 days"
  instructions?: string;
  dispensed?: boolean;
}

export interface Prescription {
  id: string; // e.g., RX-2024-001
  tokenId: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  doctorSpecialty: string;
  date: string;
  chiefComplaints: string;
  diagnosis: string;
  vitals: Vitals;
  medicines: PrescribedMedicine[];
  specialInstructions?: string;
  followUpDate?: string;
  labOrders?: string[]; // Test names ordered
  status: 'approved' | 'dispensed';
}

export interface LabTestResultItem {
  parameter: string;
  value: string;
  unit: string;
  referenceRange: string;
  status: 'normal' | 'abnormal' | 'critical';
}

export interface LabTestOrder {
  id: string; // LAB-5001
  prescriptionId?: string;
  patientId: string;
  patientName: string;
  doctorName: string;
  testName: string;
  category: string;
  orderedAt: string;
  status: 'pending' | 'completed';
  resultSummary?: string;
  detailedResults?: LabTestResultItem[];
  technicianName?: string;
  completedAt?: string;
}

export interface StaffAttendance {
  id: string;
  staffId: string;
  staffName: string;
  role: Role;
  date: string; // YYYY-MM-DD
  clockInTime?: string; // HH:MM AM/PM
  clockOutTime?: string; // HH:MM AM/PM
  status: 'present' | 'late' | 'absent' | 'clocked_in' | 'half_day' | 'leave';
  department?: string;
  remarks?: string;
  markedBy?: string;
  createdAt?: string;
}

export interface HomeNursingBooking {
  id: string;
  patientName: string;
  phone: string;
  address: string;
  serviceType: string; // e.g. "Wound Care", "IV Injection", "Elderly Care"
  preferredDate: string;
  preferredTime: string;
  status: 'pending' | 'assigned' | 'completed';
  assignedNurse?: string;
  fee: number;
  notes?: string;
  createdAt: string;
}

export interface ToastNotification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning';
  timestamp: string;
  department?: string;
}

export interface HospitalSettings {
  hospitalName: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  emergencyContact: string;
  defaultConsultationFee: number;
}

export interface MedicineStock {
  id: string;
  sNo?: number;
  name: string;
  salt: string;
  quantity: number;
  remarks?: string;
  category?: 'Tablet' | 'Capsule' | 'Syrup' | 'Injection' | 'Ointment' | 'Other';
  batchNo?: string;
  issueDate?: string;
  expiryDate?: string;
  unitPrice?: number;
}

export interface BillItem {
  id: string;
  description: string;
  category?: 'Consultation' | 'Lab Test' | 'Pharmacy' | 'Nursing' | 'Procedure' | 'Room/Bed' | 'Other';
  unitPrice: number;
  quantity: number;
  total: number;
}

export interface PatientBill {
  id: string; // e.g., BILL-1001
  billNumber: string; // e.g. AHC-2026-07120 or INV-8921
  invoiceNo?: string; // e.g. AHC-2026-07120
  receiptNo?: string; // e.g. RCP-2026-07120
  mrNumber?: string; // e.g. MR-000678
  patientId: string;
  patientName: string;
  fatherName?: string;
  patientPhone: string;
  patientAge?: number | string;
  patientGender?: string;
  doctorName?: string;
  department?: string;
  date: string;
  time?: string;
  serviceName?: string; // e.g. "SpeeCh Therapy Sessions"
  servicePeriod?: string; // e.g. "12 Days"
  serviceDescription?: string; // e.g. "SpeeCh Therapy Sessions provided to the patient for improved communication and speech development."
  items: BillItem[];
  subtotal: number;
  discount: number;
  tax: number;
  grandTotal: number;
  amountPaid: number;
  balanceDue: number;
  paymentMode: 'Cash' | 'Card' | 'Online / EasyPaisa' | 'EasyPaisa' | 'JazzCash' | 'Bank Transfer' | 'Insurance' | 'Credit' | 'Other';
  paymentStatus: 'Paid' | 'Partial' | 'Unpaid';
  generatedBy: string;
  notes?: string;
  amountInWords?: string;
  createdAt: string;
}

export interface SavedDocument {
  id: string;
  title: string;
  category: 'Prescription' | 'OPD Slip' | 'Lab Report' | 'Pharmacy Stock' | 'Attendance Report' | 'Patient Bill' | 'Clinical Summary' | 'Other';
  patientName?: string;
  doctorName?: string;
  date: string;
  savedBy: string;
  fileSize?: string;
  contentHtml: string;
  summaryText?: string;
}

export interface ActivityLog {
  id: string;
  category: 'booking' | 'patient' | 'billing' | 'prescription' | 'lab' | 'pharmacy' | 'staff' | 'auth' | 'system' | 'expense';
  title: string;
  description: string;
  actor: string;
  timestamp: string;
  status?: 'success' | 'pending' | 'warning' | 'info';
  metadata?: Record<string, any>;
}

export type ExpenseCategory =
  | 'salaries'
  | 'utilities'
  | 'medical_supplies'
  | 'pharmacy_stock'
  | 'maintenance'
  | 'rent'
  | 'equipment'
  | 'marketing'
  | 'other';

export interface HospitalExpense {
  id: string; // e.g., EXP-1001
  title: string;
  category: ExpenseCategory;
  amount: number; // in PKR
  date: string; // YYYY-MM-DD
  paidTo: string;
  paymentMode: 'Cash' | 'Bank Transfer' | 'Cheque' | 'Online';
  voucherNumber?: string;
  addedBy: string;
  notes?: string;
  createdAt: string; // ISO string
}

export interface DailyEarningBreakdown {
  date: string; // YYYY-MM-DD
  dateLabel: string;
  tokensCount: number;
  tokensRevenue: number;
  billsCount: number;
  billsRevenue: number;
  nursingCount: number;
  nursingRevenue: number;
  totalEarnings: number;
  expenses: number;
  netProfit: number;
  transactionCount: number;
}

export interface MonthlyEarningBreakdown {
  monthKey: string; // YYYY-MM
  monthLabel: string;
  totalEarnings: number;
  tokensRevenue: number;
  billsRevenue: number;
  nursingRevenue: number;
  expenses: number;
  netProfit: number;
  transactionCount: number;
}

