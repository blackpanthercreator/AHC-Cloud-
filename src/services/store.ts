import { doc, setDoc, onSnapshot } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  savePatientToSupabase,
  saveTokenToSupabase,
  saveBillToSupabase,
  savePrescriptionToSupabase,
  saveLabOrderToSupabase,
  saveMedicineToSupabase,
  saveStaffToSupabase,
  saveAttendanceToSupabase,
  saveHomeNursingToSupabase,
  saveSavedDocumentToSupabase,
  saveSettingsToSupabase,
  syncAllStoreDataToSupabase,
} from './supabase';
import {
  Patient,
  Token,
  Prescription,
  LabTestOrder,
  StaffAttendance,
  HomeNursingBooking,
  ToastNotification,
  StaffUser,
  HospitalSettings,
  MedicineStock,
  SavedDocument,
  PatientBill,
  BillItem,
  ActivityLog,
  HospitalExpense,
  DailyEarningBreakdown,
  MonthlyEarningBreakdown,
} from '../types';
import { numberToWordsPKR } from './billingUtils';

// Clean Real-Time Bills initialization (previous mock earning 18000 removed)
export const INITIAL_BILLS: PatientBill[] = [];

// Initial Hospital Expenses (Admin-only ledger)
export const INITIAL_EXPENSES: HospitalExpense[] = [
  {
    id: 'EXP-1001',
    title: 'Hospital Electricity Bill (LESCO)',
    category: 'utilities',
    amount: 14500,
    date: new Date().toISOString().split('T')[0],
    paidTo: 'LESCO Lahore Electric',
    paymentMode: 'Online',
    voucherNumber: 'VCH-2026-001',
    addedBy: 'Gulab Khan',
    notes: 'Commercial monthly electricity unit consumption',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'EXP-1002',
    title: 'Oxygen Cylinders Refill (2x Units)',
    category: 'medical_supplies',
    amount: 6000,
    date: new Date().toISOString().split('T')[0],
    paidTo: 'Pakistan Oxygen Ltd',
    paymentMode: 'Cash',
    voucherNumber: 'VCH-2026-002',
    addedBy: 'Hassan',
    notes: 'Emergency & OPD backup oxygen cylinders refilled',
    createdAt: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: 'EXP-1003',
    title: 'Disinfectant & Sanitization Supplies',
    category: 'maintenance',
    amount: 3200,
    date: new Date().toISOString().split('T')[0],
    paidTo: 'CleanCare Supplies',
    paymentMode: 'Cash',
    voucherNumber: 'VCH-2026-003',
    addedBy: 'Gulab Khan',
    notes: 'Floor cleaner, sterile gloves, and hand sanitizers',
    createdAt: new Date(Date.now() - 7200000).toISOString(),
  },
];

export const INITIAL_STAFF: StaffUser[] = [
  {
    id: 'STF-001',
    name: 'Gulab Khan',
    role: 'admin',
    username: 'gulab',
    password: '1313',
    department: 'Super Admin',
    isReceptionistAndAdmin: true,
    phone: '+92 300 1112233',
  },
  {
    id: 'STF-002',
    name: 'Hassan',
    role: 'admin',
    username: 'hassan',
    password: '1122',
    department: 'Hospital Admin',
    isReceptionistAndAdmin: true,
    phone: '+92 301 4445566',
  },
  {
    id: 'STF-003',
    name: 'Awais',
    role: 'admin',
    username: 'awais',
    password: '1472',
    department: 'Super Admin',
    phone: '+92 302 7778899',
  },
  {
    id: 'STF-004',
    name: 'Dr. Farrukh',
    role: 'doctor',
    username: 'dr.farrukh',
    password: '1991',
    department: 'Pediatrics',
    specialty: 'Child Specialist',
    phone: '+92 303 9991122',
  },
  {
    id: 'STF-005',
    name: 'Dr. Umair',
    role: 'doctor',
    username: 'dr.umair',
    password: '4746',
    department: 'ENT',
    specialty: 'ENT Specialist',
    phone: '+92 304 3332211',
  },
  {
    id: 'STF-006',
    name: 'Tariq Mehmood',
    role: 'lab',
    username: 'lab.tech',
    password: 'lab123',
    department: 'Pathology Lab',
    specialty: 'Senior Lab Technician',
    phone: '+92 305 6667788',
  },
  {
    id: 'STF-007',
    name: 'Saima Bano',
    role: 'pharmacy',
    username: 'pharmacy',
    password: 'pharma123',
    department: 'Central Pharmacy',
    specialty: 'Chief Pharmacist',
    phone: '+92 306 8889900',
  },
];

export const INITIAL_HOSPITAL_SETTINGS: HospitalSettings = {
  hospitalName: 'AHC Cloud Medical & Healthcare Complex',
  tagline: 'Excellence in Medical & Dental Care',
  address: 'Main Boulevard, Gulberg III, Lahore, Pakistan',
  phone: '+92 42 35789000 / +92 300 1234567',
  email: 'info@ahccloud.com',
  emergencyContact: '1122 / +92 42 35789001',
  defaultConsultationFee: 2000,
};

export const INITIAL_PATIENTS: Patient[] = [
  {
    id: 'PAT-1000',
    mrNumber: 'MR-000678',
    name: 'QASIM',
    fatherName: 'Ahmed Hammad',
    phone: '0304-4441447',
    cnic: '35201-4441447-1',
    age: '—',
    dob: '2020-01-01',
    gender: 'Male',
    bloodGroup: 'B+',
    allergies: 'None',
    medicalConditions: 'Speech & Communication Development',
    pin: '7120',
    registeredAt: '2026-08-26T08:00:00.000Z',
    registeredBy: 'Gulab Khan',
  },
  {
    id: 'PAT-1001',
    mrNumber: 'MR-001001',
    name: 'Muhammad Ali',
    fatherName: 'Tariq Ali',
    phone: '03001234567',
    cnic: '35202-1234567-1',
    age: '34',
    dob: '1992-05-14',
    gender: 'Male',
    bloodGroup: 'O+',
    allergies: 'Penicillin Allergy',
    medicalConditions: 'Mild Hypertension',
    pin: '1234',
    registeredAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    registeredBy: 'Gulab Khan',
  },
  {
    id: 'PAT-1002',
    name: 'Ayesha Bibi',
    phone: '03219876543',
    cnic: '35201-9876543-2',
    age: '8',
    dob: '2018-09-20',
    gender: 'Female',
    bloodGroup: 'A+',
    allergies: 'None',
    medicalConditions: 'Recurrent Seasonal Allergy / Asthma',
    pin: '5678',
    registeredAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    registeredBy: 'Hassan',
  },
  {
    id: 'PAT-1003',
    name: 'Zaid Ahmed',
    phone: '03335551212',
    cnic: '35202-5551212-3',
    age: '38',
    dob: '1988-11-03',
    gender: 'Male',
    bloodGroup: 'B+',
    allergies: 'Dust, Sulfa Drugs',
    medicalConditions: 'Chronic Sore Throat',
    pin: '1122',
    registeredAt: new Date(Date.now() - 86400000 * 1).toISOString(),
    registeredBy: 'Gulab Khan',
  },
];

export const INITIAL_TOKENS: Token[] = [
  {
    id: 'TKN-8901',
    tokenNumber: 'T-101',
    patientId: 'PAT-1001',
    patientName: 'Muhammad Ali',
    patientPhone: '03001234567',
    doctorId: 'STF-004',
    doctorName: 'Dr. Farrukh',
    department: 'Pediatrics',
    roomNo: 'Room 102',
    queueStatus: 'in_consultation',
    consultationFee: 2000,
    discount: 200,
    netFee: 1800,
    isPaid: true,
    qrCodeData: 'AHC-TKN-8901-PAT-1001',
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
  },
  {
    id: 'TKN-8902',
    tokenNumber: 'T-102',
    patientId: 'PAT-1002',
    patientName: 'Ayesha Bibi',
    patientPhone: '03219876543',
    doctorId: 'STF-004',
    doctorName: 'Dr. Farrukh',
    department: 'Pediatrics',
    roomNo: 'Room 102',
    queueStatus: 'waiting',
    consultationFee: 2000,
    discount: 0,
    netFee: 2000,
    isPaid: true,
    qrCodeData: 'AHC-TKN-8902-PAT-1002',
    createdAt: new Date(Date.now() - 3600000 * 1).toISOString(),
  },
  {
    id: 'TKN-8903',
    tokenNumber: 'T-201',
    patientId: 'PAT-1003',
    patientName: 'Zaid Ahmed',
    patientPhone: '03335551212',
    doctorId: 'STF-005',
    doctorName: 'Dr. Umair',
    department: 'ENT',
    roomNo: 'Room 105',
    queueStatus: 'waiting',
    consultationFee: 2200,
    discount: 0,
    netFee: 2200,
    isPaid: true,
    qrCodeData: 'AHC-TKN-8903-PAT-1003',
    createdAt: new Date(Date.now() - 1800000).toISOString(),
  },
];

export const INITIAL_PRESCRIPTIONS: Prescription[] = [
  {
    id: 'RX-2026-001',
    tokenId: 'TKN-8890',
    patientId: 'PAT-1001',
    patientName: 'Muhammad Ali',
    doctorId: 'STF-004',
    doctorName: 'Dr. Farrukh',
    doctorSpecialty: 'Child Specialist',
    date: new Date(Date.now() - 86400000 * 2).toLocaleDateString('en-CA'),
    chiefComplaints: 'High grade fever (102°F) for 2 days, dry cough',
    diagnosis: 'Acute Upper Respiratory Tract Infection',
    vitals: { bp: '120/80', pulse: 92, temp: 101.8, weight: 65, spo2: 98 },
    medicines: [
      {
        id: 'MED-1',
        name: 'Tab. Paracetamol 500mg',
        dosage: '1 tablet',
        frequency: '1-1-1 (Every 8 hours)',
        duration: '5 Days',
        instructions: 'Take after food',
        dispensed: true,
      },
      {
        id: 'MED-2',
        name: 'Syr. Amoxicillin 250mg/5ml',
        dosage: '10 ml',
        frequency: '1-0-1 (Morning & Night)',
        duration: '7 Days',
        instructions: 'Shake well before use',
        dispensed: true,
      },
    ],
    specialInstructions: 'Drink plenty of warm fluids, steam inhalation twice daily.',
    followUpDate: new Date(Date.now() + 86400000 * 5).toLocaleDateString('en-CA'),
    labOrders: ['Complete Blood Count (CBC)', 'Serum CRP'],
    status: 'dispensed',
  },
];

export const INITIAL_LAB_ORDERS: LabTestOrder[] = [
  {
    id: 'LAB-7001',
    prescriptionId: 'RX-2026-001',
    patientId: 'PAT-1001',
    patientName: 'Muhammad Ali',
    doctorName: 'Dr. Farrukh',
    testName: 'Complete Blood Count (CBC)',
    category: 'Hematology',
    orderedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    status: 'completed',
    resultSummary: 'Mild Leukocytosis noted. Hemoglobin within normal limits.',
    technicianName: 'Tariq Mehmood',
    completedAt: new Date(Date.now() - 86400000 * 1).toISOString(),
    detailedResults: [
      { parameter: 'Hemoglobin (Hb)', value: '14.2', unit: 'g/dL', referenceRange: '13.5 - 17.5', status: 'normal' },
      { parameter: 'TLC (WBC)', value: '12,400', unit: '/cmm', referenceRange: '4,000 - 11,000', status: 'abnormal' },
      { parameter: 'Platelet Count', value: '280,000', unit: '/cmm', referenceRange: '150,000 - 450,000', status: 'normal' },
      { parameter: 'Neutrophils', value: '78', unit: '%', referenceRange: '40 - 75', status: 'abnormal' },
    ],
  },
  {
    id: 'LAB-7002',
    prescriptionId: 'RX-2026-001',
    patientId: 'PAT-1001',
    patientName: 'Muhammad Ali',
    doctorName: 'Dr. Farrukh',
    testName: 'Serum CRP (C-Reactive Protein)',
    category: 'Serology',
    orderedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    status: 'completed',
    resultSummary: 'Slightly elevated CRP indicative of inflammation.',
    technicianName: 'Tariq Mehmood',
    completedAt: new Date(Date.now() - 86400000 * 1).toISOString(),
    detailedResults: [
      { parameter: 'CRP Level', value: '18.5', unit: 'mg/L', referenceRange: '< 6.0', status: 'abnormal' },
    ],
  },
];

export const INITIAL_ATTENDANCE: StaffAttendance[] = [
  {
    id: 'ATT-101',
    staffId: 'STF-001',
    staffName: 'Gulab Khan',
    role: 'receptionist',
    department: 'Reception & Front Desk',
    date: new Date().toISOString().split('T')[0],
    clockInTime: '08:00 AM',
    status: 'clocked_in',
    remarks: 'Morning shift on duty',
    markedBy: 'Self Clock-In',
  },
  {
    id: 'ATT-102',
    staffId: 'STF-004',
    staffName: 'Dr. Farrukh',
    role: 'doctor',
    department: 'Pediatrics',
    date: new Date().toISOString().split('T')[0],
    clockInTime: '09:15 AM',
    status: 'clocked_in',
    remarks: 'OPD clinic Room 102',
    markedBy: 'Self Clock-In',
  },
  {
    id: 'ATT-103',
    staffId: 'STF-005',
    staffName: 'Dr. Umair',
    role: 'doctor',
    department: 'ENT',
    date: new Date().toISOString().split('T')[0],
    clockInTime: '08:45 AM',
    status: 'clocked_in',
    remarks: 'Morning ENT clinic',
    markedBy: 'Self Clock-In',
  },
  // Yesterday's Records
  {
    id: 'ATT-091',
    staffId: 'STF-001',
    staffName: 'Gulab Khan',
    role: 'receptionist',
    department: 'Reception & Front Desk',
    date: new Date(Date.now() - 86400000).toISOString().split('T')[0],
    clockInTime: '07:55 AM',
    clockOutTime: '04:10 PM',
    status: 'present',
    remarks: 'Shift completed successfully',
    markedBy: 'HR Admin',
  },
  {
    id: 'ATT-092',
    staffId: 'STF-005',
    staffName: 'Dr. Umair',
    role: 'doctor',
    department: 'ENT',
    date: new Date(Date.now() - 86400000).toISOString().split('T')[0],
    clockInTime: '08:50 AM',
    clockOutTime: '05:00 PM',
    status: 'present',
    remarks: 'Full day ENT clinic',
    markedBy: 'HR Admin',
  },
  {
    id: 'ATT-093',
    staffId: 'STF-004',
    staffName: 'Dr. Farrukh',
    role: 'doctor',
    department: 'Pediatrics',
    date: new Date(Date.now() - 86400000).toISOString().split('T')[0],
    clockInTime: '09:30 AM',
    clockOutTime: '04:30 PM',
    status: 'late',
    remarks: 'Arrived 30 mins late due to traffic',
    markedBy: 'HR Admin',
  },
  {
    id: 'ATT-094',
    staffId: 'STF-006',
    staffName: 'Tariq Mehmood',
    role: 'lab',
    department: 'Pathology Lab',
    date: new Date(Date.now() - 86400000).toISOString().split('T')[0],
    clockInTime: '08:00 AM',
    clockOutTime: '05:00 PM',
    status: 'present',
    remarks: 'Routine lab testing & analysis',
    markedBy: 'HR Admin',
  },
  // 2 Days Ago Records
  {
    id: 'ATT-081',
    staffId: 'STF-001',
    staffName: 'Gulab Khan',
    role: 'receptionist',
    department: 'Reception & Front Desk',
    date: new Date(Date.now() - 172800000).toISOString().split('T')[0],
    clockInTime: '08:00 AM',
    clockOutTime: '04:00 PM',
    status: 'present',
    remarks: 'On time',
    markedBy: 'HR Admin',
  },
  {
    id: 'ATT-082',
    staffId: 'STF-005',
    staffName: 'Dr. Umair',
    role: 'doctor',
    department: 'ENT',
    date: new Date(Date.now() - 172800000).toISOString().split('T')[0],
    clockInTime: '09:00 AM',
    clockOutTime: '05:15 PM',
    status: 'present',
    remarks: 'Regular OPD hours',
    markedBy: 'HR Admin',
  },
  {
    id: 'ATT-083',
    staffId: 'STF-004',
    staffName: 'Dr. Farrukh',
    role: 'doctor',
    department: 'Pediatrics',
    date: new Date(Date.now() - 172800000).toISOString().split('T')[0],
    clockInTime: '09:00 AM',
    clockOutTime: '01:00 PM',
    status: 'half_day',
    remarks: 'Half day approved for hospital conference',
    markedBy: 'Admin Portal',
  },
  // 3 Days Ago Records
  {
    id: 'ATT-071',
    staffId: 'STF-001',
    staffName: 'Gulab Khan',
    role: 'receptionist',
    department: 'Reception & Front Desk',
    date: new Date(Date.now() - 259200000).toISOString().split('T')[0],
    clockInTime: '08:05 AM',
    clockOutTime: '04:00 PM',
    status: 'present',
    remarks: 'Normal duty',
    markedBy: 'HR Admin',
  },
  {
    id: 'ATT-072',
    staffId: 'STF-007',
    staffName: 'Saima Bano',
    role: 'pharmacy',
    department: 'Central Pharmacy',
    date: new Date(Date.now() - 259200000).toISOString().split('T')[0],
    clockInTime: '08:55 AM',
    clockOutTime: '05:00 PM',
    status: 'present',
    remarks: 'Pharmacy inventory & dispensing duty',
    markedBy: 'HR Admin',
  },
];

export const INITIAL_HOME_NURSING: HomeNursingBooking[] = [
  {
    id: 'HNR-301',
    patientName: 'Khadija Begum',
    phone: '03009988776',
    address: 'House #45, Block C, Model Town, Lahore',
    serviceType: 'Elderly Care & Daily BP Monitoring',
    preferredDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    preferredTime: '10:00 AM',
    status: 'pending',
    fee: 3500,
    notes: 'Requires insulin injection assistance twice daily.',
    createdAt: new Date().toISOString(),
  },
];

export const INITIAL_MEDICINES: MedicineStock[] = [
  {
    id: 'MED-101',
    sNo: 1,
    name: 'Tab. C-Kast 10mg',
    salt: '(Montelukast Sodium BP)',
    quantity: 161,
    remarks: 'Available',
    category: 'Tablet',
    batchNo: 'BCH-2026-101',
    issueDate: '2026-07-01',
    expiryDate: '2028-06-30',
    unitPrice: 35,
  },
  {
    id: 'MED-102',
    sNo: 2,
    name: 'Cap. Amoximed 500mg',
    salt: '(Amoxycillin 500mg)',
    quantity: 100,
    remarks: 'Antibiotic',
    category: 'Capsule',
    batchNo: 'BCH-2026-102',
    issueDate: '2026-07-01',
    expiryDate: '2028-05-15',
    unitPrice: 20,
  },
  {
    id: 'MED-103',
    sNo: 3,
    name: 'Tab. Levcar 500mg',
    salt: '(Levofloxacin USP)',
    quantity: 10,
    remarks: 'Low Stock Alert',
    category: 'Tablet',
    batchNo: 'BCH-2026-103',
    issueDate: '2026-07-05',
    expiryDate: '2026-08-20', // Expiring soon in ~26 days
    unitPrice: 45,
  },
  {
    id: 'MED-104',
    sNo: 4,
    name: 'Tab. Levcar 250mg',
    salt: '(Levofloxacin USP)',
    quantity: 10,
    remarks: 'Low Stock Alert',
    category: 'Tablet',
    batchNo: 'BCH-2026-104',
    issueDate: '2026-07-05',
    expiryDate: '2026-07-15', // Already Expired
    unitPrice: 30,
  },
  {
    id: 'MED-105',
    sNo: 5,
    name: 'Tab. Jexin 500mg',
    salt: '(Ciprofloxacin USP)',
    quantity: 10,
    remarks: 'Antibiotic',
    category: 'Tablet',
    batchNo: 'BCH-2026-105',
    issueDate: '2026-07-10',
    expiryDate: '2028-03-31',
    unitPrice: 40,
  },
  {
    id: 'MED-106',
    sNo: 6,
    name: 'Tab. Jexin 250mg',
    salt: '(Ciprofloxacin USP)',
    quantity: 10,
    remarks: 'Antibiotic',
    category: 'Tablet',
    batchNo: 'BCH-2026-106',
    issueDate: '2026-07-10',
    expiryDate: '2028-03-31',
    unitPrice: 25,
  },
  {
    id: 'MED-107',
    sNo: 7,
    name: 'Cap. Idexime 400mg',
    salt: '(Cefixime Trihydrate )USP',
    quantity: 25,
    remarks: 'Broad Spectrum',
    category: 'Capsule',
    batchNo: 'BCH-2026-107',
    issueDate: '2026-07-12',
    expiryDate: '2028-01-20',
    unitPrice: 85,
  },
  {
    id: 'MED-108',
    sNo: 8,
    name: 'Tab, Puldol SR 100mg',
    salt: '(Dicloran Sodium)',
    quantity: 150,
    remarks: 'Pain Relief',
    category: 'Tablet',
    batchNo: 'BCH-2026-108',
    issueDate: '2026-07-15',
    expiryDate: '2028-09-30',
    unitPrice: 15,
  },
  {
    id: 'MED-109',
    sNo: 9,
    name: 'Tab. Tramadol-P325/37.5mg',
    salt: '(Paracetamol + Tramadol HCl) USP',
    quantity: 50,
    remarks: 'Analgesic',
    category: 'Tablet',
    batchNo: 'BCH-2026-109',
    issueDate: '2026-07-15',
    expiryDate: '2028-04-30',
    unitPrice: 50,
  },
  {
    id: 'MED-110',
    sNo: 10,
    name: 'Tab. Paracetamol 500mg',
    salt: '(Paracetamol)',
    quantity: 200,
    remarks: 'Fever & Pain',
    category: 'Tablet',
    batchNo: 'BCH-2026-110',
    issueDate: '2026-07-18',
    expiryDate: '2029-01-31',
    unitPrice: 5,
  },
  {
    id: 'MED-111',
    sNo: 11,
    name: 'Cap. Healer 20mg',
    salt: '(Omeprazole)',
    quantity: 200,
    remarks: 'Anti-Ulcer / PPI',
    category: 'Capsule',
    batchNo: 'BCH-2026-111',
    issueDate: '2026-07-20',
    expiryDate: '2028-08-31',
    unitPrice: 18,
  },
  {
    id: 'MED-112',
    sNo: 12,
    name: 'Tab. Instazin 10mg',
    salt: '(Cetirizine Dihydrochloride)',
    quantity: 100,
    remarks: 'Anti-Allergy',
    category: 'Tablet',
    batchNo: 'BCH-2026-112',
    issueDate: '2026-07-20',
    expiryDate: '2028-11-30',
    unitPrice: 12,
  },
  {
    id: 'MED-113',
    sNo: 13,
    name: 'Syp. Blesso CID',
    salt: '(Fast Acting Anti-Acid GEL)',
    quantity: 1,
    remarks: 'Reorder Urgently',
    category: 'Syrup',
    batchNo: 'BCH-2026-113',
    issueDate: '2026-07-22',
    expiryDate: '2027-05-30',
    unitPrice: 180,
  },
];

export const INITIAL_SAVED_DOCUMENTS: SavedDocument[] = [
  {
    id: 'DOC-1001',
    title: 'OPD Token Slip - Muhammad Ali (#101)',
    category: 'OPD Slip',
    patientName: 'Muhammad Ali',
    doctorName: 'Dr. Shahzad Ahmad (General Physician)',
    date: '2026-07-24 10:15 AM',
    savedBy: 'Gulab Khan',
    fileSize: '142 KB',
    summaryText: 'OPD Ticket #101 issued for Dr. Shahzad Ahmad. Fee paid: Rs. 1,000.',
    contentHtml: `<div style="padding: 20px; font-family: sans-serif;">
      <h2>AL-SHAAFI HEALTHCARE - OPD TOKEN SLIP</h2>
      <p><strong>Token #:</strong> 101</p>
      <p><strong>Patient Name:</strong> Muhammad Ali (MRN: MRN-2026-1001)</p>
      <p><strong>Consultant Doctor:</strong> Dr. Shahzad Ahmad</p>
      <p><strong>Fee Status:</strong> Paid (Rs. 1,000)</p>
      <p><strong>Date & Time:</strong> 2026-07-24 10:15 AM</p>
      <p><strong>Issued By:</strong> Gulab Khan (Receptionist)</p>
    </div>`,
  },
  {
    id: 'DOC-1002',
    title: 'Prescription - Tab. C-Kast & Syp. Blesso',
    category: 'Prescription',
    patientName: 'Muhammad Ali',
    doctorName: 'Dr. Shahzad Ahmad',
    date: '2026-07-24 10:45 AM',
    savedBy: 'Dr. Shahzad Ahmad',
    fileSize: '210 KB',
    summaryText: 'Prescription issued with Tab. C-Kast 10mg & Cap. Amoximed 500mg for 5 days.',
    contentHtml: `<div style="padding: 20px; font-family: sans-serif;">
      <h2>AL-SHAAFI HEALTHCARE - MEDICAL PRESCRIPTION</h2>
      <p><strong>Patient:</strong> Muhammad Ali (Age: 38, Gender: Male)</p>
      <p><strong>Diagnosis:</strong> Acute Respiratory Tract Infection</p>
      <hr/>
      <h3>Prescribed Medicines:</h3>
      <ul>
        <li><strong>Tab. C-Kast 10mg</strong> - 1 tab at bedtime (5 days)</li>
        <li><strong>Cap. Amoximed 500mg</strong> - 1 cap twice daily after meal (5 days)</li>
      </ul>
      <p><strong>Doctor:</strong> Dr. Shahzad Ahmad (PMDC Reg: #48291-P)</p>
    </div>`,
  },
  {
    id: 'DOC-1003',
    title: 'Available Medicine Stock Sheet (Official)',
    category: 'Pharmacy Stock',
    date: '2026-07-24 02:00 PM',
    savedBy: 'System / Pharmacy Portal',
    fileSize: '320 KB',
    summaryText: 'Official list of 13 available medicines in Central Pharmacy inventory.',
    contentHtml: `<div style="padding: 20px; font-family: sans-serif;">
      <h2>AHC CLOUD MEDICAL COMPLEX - AVAILABLE MEDICINE STOCK LIST</h2>
      <p><strong>Date:</strong> 2026-07-24</p>
      <p>Total Items: 13 | Active Inventory Status: Normal</p>
    </div>`,
  },
];

/**
 * Recursively removes `undefined` properties and replaces undefined array items with null
 * so that Firestore's setDoc never throws "Unsupported field value: undefined".
 */
export function sanitizeForFirestore<T = any>(obj: T): T {
  if (obj === undefined) return null as any;
  if (obj === null) return null as any;
  if (typeof obj !== 'object') return obj;

  if (Array.isArray(obj)) {
    return obj.map((item) => sanitizeForFirestore(item)) as any;
  }

  const clean: Record<string, any> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      clean[key] = sanitizeForFirestore(value);
    }
  }
  return clean as any;
}

/**
 * Deduplicates array items by their unique `id` property.
 * If an item has no id or empty id, it is preserved.
 * The first occurrence of each unique id is kept.
 */
export function deduplicateById<T extends { id?: string | number }>(items: T[]): T[] {
  if (!Array.isArray(items)) return [];
  const seen = new Set<string>();
  const result: T[] = [];
  for (const item of items) {
    if (!item) continue;
    const id = item.id !== undefined && item.id !== null ? String(item.id).trim() : '';
    if (!id) {
      result.push(item);
    } else if (!seen.has(id)) {
      seen.add(id);
      result.push(item);
    }
  }
  return result;
}

class StoreService {
  private listeners: Array<() => void> = [];
  private notifyScheduled = false;
  private lastSyncedJson: Record<string, string> = {};
  private cache: Record<string, any> = {};
  private cachedFinancials: any = null;
  private cachedPatientBookings: any = null;
  private offlinePendingKeys: Set<string> = new Set();

  constructor() {
    this.initLocalStorage();
    this.loadOfflinePendingKeys();
    this.initFirestoreSync();
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        this.flushOfflineQueue();
      });
    }
  }

  private loadOfflinePendingKeys() {
    try {
      if (typeof localStorage === 'undefined') return;
      const raw = localStorage.getItem('ahc_offline_pending_keys');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          this.offlinePendingKeys = new Set(parsed.map(String));
        }
      }
    } catch {
      // ignore
    }
  }

  private persistOfflinePendingKeys() {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem('ahc_offline_pending_keys', JSON.stringify(Array.from(this.offlinePendingKeys)));
    } catch {
      // ignore
    }
  }

  public getPendingOfflineSyncCount(): number {
    return this.offlinePendingKeys.size;
  }

  public async flushOfflineQueue() {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    if (this.offlinePendingKeys.size === 0) return;

    const pending = Array.from(this.offlinePendingKeys);
    const keyToLsMap: Record<string, string> = {
      staff: 'ahc_staff',
      patients: 'ahc_patients',
      tokens: 'ahc_tokens',
      prescriptions: 'ahc_prescriptions',
      lab_orders: 'ahc_lab_orders',
      attendance: 'ahc_attendance',
      home_nursing: 'ahc_home_nursing',
      toasts: 'ahc_toasts',
      settings: 'ahc_settings',
      medicines: 'ahc_medicines',
      saved_documents: 'ahc_saved_documents',
      bills: 'ahc_bills',
      expenses: 'ahc_expenses',
      activities: 'ahc_activities',
    };

    for (const key of pending) {
      try {
        let data = this.cache[key];
        if (data === undefined && typeof localStorage !== 'undefined' && keyToLsMap[key]) {
          const raw = localStorage.getItem(keyToLsMap[key]);
          if (raw) data = JSON.parse(raw);
        }
        if (data !== undefined) {
          const cleanData = Array.isArray(data) ? deduplicateById(data) : data;
          const sanitized = sanitizeForFirestore(cleanData);
          const docRef = doc(db, 'hospital_store', key);
          await setDoc(docRef, {
            data: sanitized,
            updatedAt: new Date().toISOString(),
          });
        }
        this.offlinePendingKeys.delete(key);
      } catch (err) {
        console.warn(`[Offline Sync] Deferred retry for ${key}:`, err);
      }
    }

    this.persistOfflinePendingKeys();

    try {
      await syncAllStoreDataToSupabase({
        patients: this.getPatients(),
        tokens: this.getTokens(),
        bills: this.getBills(),
        prescriptions: this.getPrescriptions(),
        labOrders: this.getLabOrders(),
        medicines: this.getMedicines(),
        staff: this.getStaff(),
        attendance: this.getAttendance(),
        homeNursing: this.getHomeNursing(),
        savedDocuments: this.getSavedDocuments(),
      });
    } catch (err) {
      console.warn('[Offline Sync] Supabase batch sync deferred:', err);
    }

    this.notify();
    if (this.offlinePendingKeys.size === 0 && pending.length > 0) {
      this.addToast(
        'Cloud Sync Restored',
        `Synced ${pending.length} offline collection(s) back to hospital cloud.`,
        'success'
      );
    }
  }

  private getCollection<T>(key: string, lsKey: string, initial: T): T {
    if (this.cache[key] !== undefined) {
      return this.cache[key];
    }
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(lsKey) : null;
      if (!raw) {
        const clean = Array.isArray(initial) ? (deduplicateById(initial as any) as any) : initial;
        this.cache[key] = clean;
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(lsKey, JSON.stringify(clean));
        }
        return clean;
      }
      const parsed = JSON.parse(raw);
      const clean = Array.isArray(parsed) ? (deduplicateById(parsed) as any) : parsed;
      this.cache[key] = clean;
      return clean;
    } catch {
      const clean = Array.isArray(initial) ? (deduplicateById(initial as any) as any) : initial;
      this.cache[key] = clean;
      return clean;
    }
  }

  private setCollection<T>(key: string, lsKey: string, data: T) {
    const cleanData = Array.isArray(data) ? (deduplicateById(data as any) as any) : data;
    this.cache[key] = cleanData;
    if (key === 'tokens' || key === 'bills' || key === 'home_nursing' || key === 'expenses') {
      this.cachedFinancials = null;
      this.cachedPatientBookings = null;
    }
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(lsKey, JSON.stringify(cleanData));
      }
    } catch (e) {
      console.warn(`[Store] LocalStorage write error for ${lsKey}:`, e);
    }
    this.syncToFirestore(key, cleanData);
  }

  private initFirestoreSync() {
    if (typeof localStorage === 'undefined' || typeof window === 'undefined') return;
    const syncKeys = [
      { key: 'staff', lsKey: 'ahc_staff', initial: INITIAL_STAFF },
      { key: 'patients', lsKey: 'ahc_patients', initial: INITIAL_PATIENTS },
      { key: 'tokens', lsKey: 'ahc_tokens', initial: INITIAL_TOKENS },
      { key: 'prescriptions', lsKey: 'ahc_prescriptions', initial: INITIAL_PRESCRIPTIONS },
      { key: 'lab_orders', lsKey: 'ahc_lab_orders', initial: INITIAL_LAB_ORDERS },
      { key: 'attendance', lsKey: 'ahc_attendance', initial: INITIAL_ATTENDANCE },
      { key: 'home_nursing', lsKey: 'ahc_home_nursing', initial: INITIAL_HOME_NURSING },
      { key: 'toasts', lsKey: 'ahc_toasts', initial: [] },
      { key: 'settings', lsKey: 'ahc_settings', initial: INITIAL_HOSPITAL_SETTINGS },
      { key: 'medicines', lsKey: 'ahc_medicines', initial: INITIAL_MEDICINES },
      { key: 'saved_documents', lsKey: 'ahc_saved_documents', initial: INITIAL_SAVED_DOCUMENTS },
      { key: 'bills', lsKey: 'ahc_bills', initial: INITIAL_BILLS },
      { key: 'expenses', lsKey: 'ahc_expenses', initial: INITIAL_EXPENSES },
      { key: 'activities', lsKey: 'ahc_activities', initial: [] },
    ];

    syncKeys.forEach(({ key, lsKey, initial }) => {
      try {
        const docRef = doc(db, 'hospital_store', key);
        onSnapshot(
          docRef,
          (snapshot) => {
            if (snapshot.exists()) {
              const remoteData = snapshot.data();
              if (remoteData && remoteData.data !== undefined) {
                const cleanData = Array.isArray(remoteData.data)
                  ? deduplicateById(remoteData.data)
                  : remoteData.data;
                const remoteJson = JSON.stringify(cleanData);
                const localJson = this.lastSyncedJson[key] || (typeof localStorage !== 'undefined' ? localStorage.getItem(lsKey) : null);
                if (remoteJson !== localJson) {
                  this.lastSyncedJson[key] = remoteJson;
                  this.cache[key] = cleanData;
                  if (key === 'tokens' || key === 'bills' || key === 'home_nursing' || key === 'expenses') {
                    this.cachedFinancials = null;
                    this.cachedPatientBookings = null;
                  }
                  if (typeof localStorage !== 'undefined') {
                    localStorage.setItem(lsKey, remoteJson);
                  }
                  this.notify();
                }
              }
            } else {
              const currentLocal = localStorage.getItem(lsKey);
              const valToSeed = currentLocal ? JSON.parse(currentLocal) : initial;
              const cleanSeed = Array.isArray(valToSeed) ? deduplicateById(valToSeed) : valToSeed;
              this.cache[key] = cleanSeed;
              setDoc(docRef, {
                data: sanitizeForFirestore(cleanSeed),
                updatedAt: new Date().toISOString(),
              }).catch((err) => {
                handleFirestoreError(err, OperationType.CREATE, `hospital_store/${key}`);
              });
            }
          },
          (err) => {
            handleFirestoreError(err, OperationType.GET, `hospital_store/${key}`);
          }
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `hospital_store/${key}`);
      }
    });
  }

  private syncToFirestore(docKey: string, data: any) {
    const cleanData = Array.isArray(data) ? deduplicateById(data) : data;
    const sanitized = sanitizeForFirestore(cleanData);
    const jsonStr = JSON.stringify(sanitized);
    this.lastSyncedJson[docKey] = jsonStr;

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      this.offlinePendingKeys.add(docKey);
      this.persistOfflinePendingKeys();
      return;
    }

    try {
      const docRef = doc(db, 'hospital_store', docKey);
      setDoc(docRef, {
        data: sanitized,
        updatedAt: new Date().toISOString(),
      })
        .then(() => {
          if (this.offlinePendingKeys.has(docKey)) {
            this.offlinePendingKeys.delete(docKey);
            this.persistOfflinePendingKeys();
          }
        })
        .catch((err) => {
          this.offlinePendingKeys.add(docKey);
          this.persistOfflinePendingKeys();
          handleFirestoreError(err, OperationType.WRITE, `hospital_store/${docKey}`);
        });
    } catch (err) {
      this.offlinePendingKeys.add(docKey);
      this.persistOfflinePendingKeys();
      handleFirestoreError(err, OperationType.WRITE, `hospital_store/${docKey}`);
    }
  }

  private initLocalStorage() {
    if (typeof localStorage === 'undefined') return;

    // Purge previous mock earnings (BILL-1000 with 18000) to ensure 100% real-time accuracy
    try {
      const rawBills = localStorage.getItem('ahc_bills');
      if (rawBills) {
        const parsed = JSON.parse(rawBills);
        if (Array.isArray(parsed)) {
          const filtered = parsed.filter((b) => b.id !== 'BILL-1000' && !b.billNumber?.includes('07120'));
          if (filtered.length !== parsed.length) {
            localStorage.setItem('ahc_bills', JSON.stringify(filtered));
          }
        }
      }
    } catch {}

    // Immediately sanitize and deduplicate any previously polluted localStorage keys
    const collectionsToClean = [
      'ahc_tokens',
      'ahc_saved_documents',
      'ahc_patients',
      'ahc_prescriptions',
      'ahc_lab_orders',
      'ahc_bills',
      'ahc_expenses',
      'ahc_staff',
      'ahc_home_nursing',
      'ahc_medicines',
      'ahc_attendance',
      'ahc_activities',
    ];
    collectionsToClean.forEach((colKey) => {
      try {
        const raw = localStorage.getItem(colKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            const deduped = deduplicateById(parsed);
            if (deduped.length !== parsed.length) {
              localStorage.setItem(colKey, JSON.stringify(deduped));
            }
          }
        }
      } catch {
        // ignore
      }
    });

    const currentStaffStr = localStorage.getItem('ahc_staff');
    if (!currentStaffStr) {
      localStorage.setItem('ahc_staff', JSON.stringify(INITIAL_STAFF));
    } else {
      try {
        const currentStaff: StaffUser[] = JSON.parse(currentStaffStr);
        let updated = false;
        const patched = currentStaff.map((s) => {
          if (s.name.toLowerCase().includes('gulab') || s.username === 'gulab') {
            if (s.role !== 'admin' || s.department !== 'Super Admin') {
              updated = true;
              return { ...s, role: 'admin' as const, department: 'Super Admin', isReceptionistAndAdmin: true };
            }
          }
          if (s.name.toLowerCase().includes('hassan') || s.username === 'hassan') {
            if (s.role !== 'admin' || s.department !== 'Hospital Admin') {
              updated = true;
              return { ...s, role: 'admin' as const, department: 'Hospital Admin', isReceptionistAndAdmin: true };
            }
          }
          return s;
        });
        if (updated) {
          localStorage.setItem('ahc_staff', JSON.stringify(patched));
        }
      } catch (e) {
        localStorage.setItem('ahc_staff', JSON.stringify(INITIAL_STAFF));
      }
    }
    if (!localStorage.getItem('ahc_patients')) {
      localStorage.setItem('ahc_patients', JSON.stringify(INITIAL_PATIENTS));
    }
    if (!localStorage.getItem('ahc_tokens')) {
      localStorage.setItem('ahc_tokens', JSON.stringify(INITIAL_TOKENS));
    }
    if (!localStorage.getItem('ahc_prescriptions')) {
      localStorage.setItem('ahc_prescriptions', JSON.stringify(INITIAL_PRESCRIPTIONS));
    }
    if (!localStorage.getItem('ahc_lab_orders')) {
      localStorage.setItem('ahc_lab_orders', JSON.stringify(INITIAL_LAB_ORDERS));
    }
    if (!localStorage.getItem('ahc_attendance')) {
      localStorage.setItem('ahc_attendance', JSON.stringify(INITIAL_ATTENDANCE));
    }
    if (!localStorage.getItem('ahc_home_nursing')) {
      localStorage.setItem('ahc_home_nursing', JSON.stringify(INITIAL_HOME_NURSING));
    }
    if (!localStorage.getItem('ahc_toasts')) {
      localStorage.setItem('ahc_toasts', JSON.stringify([]));
    }
    if (!localStorage.getItem('ahc_settings')) {
      localStorage.setItem('ahc_settings', JSON.stringify(INITIAL_HOSPITAL_SETTINGS));
    }
    if (!localStorage.getItem('ahc_medicines')) {
      localStorage.setItem('ahc_medicines', JSON.stringify(INITIAL_MEDICINES));
    }
    if (!localStorage.getItem('ahc_saved_documents')) {
      localStorage.setItem('ahc_saved_documents', JSON.stringify(INITIAL_SAVED_DOCUMENTS));
    }
    if (!localStorage.getItem('ahc_bills')) {
      localStorage.setItem('ahc_bills', JSON.stringify(INITIAL_BILLS));
    }

    // Auto-sync initial/local data to Supabase in the background
    this.autoSyncToSupabase();
  }

  private autoSyncToSupabase() {
    try {
      if (typeof window === 'undefined') return;
      const syncedKey = 'ahc_supabase_seeded_v1';
      if (localStorage.getItem(syncedKey)) return;

      setTimeout(async () => {
        try {
          const data = {
            patients: this.getPatients(),
            tokens: this.getTokens(),
            bills: this.getBills(),
            prescriptions: this.getPrescriptions(),
            labOrders: this.getLabOrders(),
            medicines: this.getMedicines(),
            staff: this.getStaff(),
            attendance: this.getAttendance(),
            homeNursing: this.getHomeNursing(),
            savedDocuments: this.getSavedDocuments(),
          };
          const res = await syncAllStoreDataToSupabase(data);
          if (res.success) {
            localStorage.setItem(syncedKey, new Date().toISOString());
            console.info('[Supabase] Initial background sync successful:', res.synced);
          }
        } catch (err) {
          console.warn('[Supabase] Background sync failed:', err);
        }
      }, 1500);
    } catch (e) {
      // ignore
    }
  }

  public subscribe(listener: () => void) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify() {
    if (this.notifyScheduled) return;
    this.notifyScheduled = true;
    queueMicrotask(() => {
      this.notifyScheduled = false;
      const currentListeners = [...this.listeners];
      currentListeners.forEach((listener) => {
        try {
          listener();
        } catch (err) {
          console.error('Error in store listener:', err);
        }
      });
      try {
        if (typeof window !== 'undefined' && window.dispatchEvent) {
          window.dispatchEvent(new Event('ahc_store_updated'));
        }
      } catch (err) {
        // ignore dispatch error
      }
    });
  }

  // --- Staff Management ---
  public getStaff(): StaffUser[] {
    return this.getCollection<StaffUser[]>('staff', 'ahc_staff', INITIAL_STAFF);
  }

  public addStaff(staff: Omit<StaffUser, 'id'>): StaffUser {
    const all = [...this.getStaff()];
    const existingIds = new Set(all.map((s) => s.id));
    let num = all.length + 1;
    let id = `STF-${String(num).padStart(3, '0')}`;
    while (existingIds.has(id)) {
      num++;
      id = `STF-${String(num).padStart(3, '0')}`;
    }
    const newStaff: StaffUser = {
      ...staff,
      id,
      name: staff.name.trim(),
      username: staff.username.trim(),
      password: staff.password.trim(),
      department: staff.department?.trim() || '',
      specialty: staff.specialty?.trim() || '',
      phone: staff.phone?.trim() || '',
    };
    all.push(newStaff);
    this.setCollection('staff', 'ahc_staff', all);
    saveStaffToSupabase(newStaff).catch((err) => console.warn('[Supabase] Staff add sync notice:', err));
    this.notify();
    this.addToast('Staff Registered', `Added ${newStaff.name} as ${newStaff.role.toUpperCase()}`, 'info');
    return newStaff;
  }

  public updateStaff(staff: StaffUser) {
    const normalizedStaff: StaffUser = {
      ...staff,
      name: staff.name.trim(),
      username: staff.username.trim(),
      password: staff.password.trim(),
      department: staff.department?.trim() || '',
      specialty: staff.specialty?.trim() || '',
      phone: staff.phone?.trim() || '',
    };
    const all = this.getStaff().map((s) => (s.id === normalizedStaff.id ? normalizedStaff : s));
    this.setCollection('staff', 'ahc_staff', all);
    saveStaffToSupabase(normalizedStaff).catch((err) => console.warn('[Supabase] Staff update sync notice:', err));
    this.notify();
  }

  public deleteStaff(id: string) {
    const all = this.getStaff().filter((s) => s.id !== id);
    this.setCollection('staff', 'ahc_staff', all);
    this.notify();
  }

  // --- Patient Management ---
  public getPatients(): Patient[] {
    return this.getCollection<Patient[]>('patients', 'ahc_patients', INITIAL_PATIENTS);
  }

  public registerPatient(patientData: Omit<Patient, 'id' | 'registeredAt'> & { registeredAt?: string }): Patient {
    const all = [...this.getPatients()];
    const existingIds = new Set(all.map((p) => p.id));
    let nextNum = 1001 + all.length;
    let id = `PAT-${nextNum}`;
    while (existingIds.has(id)) {
      nextNum++;
      id = `PAT-${nextNum}`;
    }
    let finalRegDate = new Date().toISOString();
    if (patientData.registeredAt) {
      try {
        finalRegDate = patientData.registeredAt.includes('T')
          ? patientData.registeredAt
          : new Date(`${patientData.registeredAt}T12:00:00`).toISOString();
      } catch {
        finalRegDate = new Date().toISOString();
      }
    }
    const newPatient: Patient = {
      ...patientData,
      id,
      registeredAt: finalRegDate,
    };
    all.unshift(newPatient);
    this.setCollection('patients', 'ahc_patients', all);
    savePatientToSupabase(newPatient).catch((err) => console.warn('[Supabase] Patient register sync notice:', err));
    this.notify();

    this.addToast(
      'New Patient Registered',
      `${newPatient.name} (${newPatient.id}) registered successfully with Portal PIN: ${newPatient.pin}`,
      'success',
      'Reception'
    );

    this.logActivity({
      category: 'patient',
      title: `Patient Registered: ${newPatient.name}`,
      description: `New patient record created for ${newPatient.name} (MR: ${newPatient.mrNumber || newPatient.id}, Phone: ${newPatient.phone})`,
      actor: patientData.registeredBy || 'Reception Desk',
      status: 'success',
      metadata: { patientId: newPatient.id, patientName: newPatient.name },
    });

    return newPatient;
  }

  public updatePatient(patient: Patient) {
    const all = this.getPatients().map((p) => (p.id === patient.id ? patient : p));
    this.setCollection('patients', 'ahc_patients', all);
    savePatientToSupabase(patient).catch((err) => console.warn('[Supabase] Patient update sync notice:', err));
    this.notify();
    this.addToast('Patient Updated', `Updated details for ${patient.name} (${patient.id})`, 'info', 'Admin');
  }

  public deletePatient(id: string) {
    const all = this.getPatients().filter((p) => p.id !== id);
    this.setCollection('patients', 'ahc_patients', all);
    this.notify();
    this.addToast('Patient Record Removed', `Deleted patient record ${id}`, 'warning', 'Admin');
  }

  // --- Tokens & Queue ---
  public getTokens(): Token[] {
    return this.getCollection<Token[]>('tokens', 'ahc_tokens', INITIAL_TOKENS);
  }

  public generateToken(tokenData: {
    patientId: string;
    patientName: string;
    patientPhone: string;
    doctorId: string;
    doctorName: string;
    department: string;
    roomNo: string;
    consultationFee: number;
    discount: number;
    notes?: string;
  }): Token {
    const allTokens = [...this.getTokens()];
    const todayTokens = allTokens.filter((t) =>
      new Date(t.createdAt).toDateString() === new Date().toDateString()
    );
    const tokenNumVal = todayTokens.length + 101;
    const tokenNumber = `T-${tokenNumVal}`;

    const existingIds = new Set(allTokens.map((t) => t.id));
    let id = `TKN-${Date.now().toString().slice(-4)}${Math.floor(100 + Math.random() * 900)}`;
    while (existingIds.has(id)) {
      id = `TKN-${Date.now().toString().slice(-4)}${Math.floor(1000 + Math.random() * 9000)}`;
    }
    const netFee = Math.max(0, tokenData.consultationFee - tokenData.discount);

    const newToken: Token = {
      id,
      tokenNumber,
      patientId: tokenData.patientId,
      patientName: tokenData.patientName,
      patientPhone: tokenData.patientPhone,
      doctorId: tokenData.doctorId,
      doctorName: tokenData.doctorName,
      department: tokenData.department,
      roomNo: tokenData.roomNo,
      queueStatus: 'waiting',
      consultationFee: tokenData.consultationFee,
      discount: tokenData.discount,
      netFee,
      isPaid: true,
      qrCodeData: `AHC-${id}-${tokenData.patientId}`,
      createdAt: new Date().toISOString(),
      notes: tokenData.notes,
    };

    allTokens.unshift(newToken);
    this.setCollection('tokens', 'ahc_tokens', allTokens);
    saveTokenToSupabase(newToken).catch((err) => console.warn('[Supabase] Token sync notice:', err));
    this.notify();

    this.addToast(
      'Token Generated',
      `Token ${newToken.tokenNumber} issued to ${newToken.patientName} for ${newToken.doctorName}`,
      'info',
      newToken.department
    );

    this.logActivity({
      category: 'booking',
      title: `OPD Consultation Token: ${newToken.tokenNumber}`,
      description: `Token ${newToken.tokenNumber} issued to ${newToken.patientName} (${newToken.patientPhone}) for ${newToken.doctorName} in ${newToken.department}. Fee: Rs. ${newToken.netFee}`,
      actor: 'Receptionist Desk',
      status: 'info',
      metadata: { tokenId: newToken.id, tokenNumber: newToken.tokenNumber, patientName: newToken.patientName, doctorName: newToken.doctorName, fee: newToken.netFee },
    });

    return newToken;
  }

  public updateTokenStatus(tokenId: string, status: Token['queueStatus']) {
    const all = this.getTokens().map((t) => (t.id === tokenId ? { ...t, queueStatus: status } : t));
    this.setCollection('tokens', 'ahc_tokens', all);
    const updated = all.find((t) => t.id === tokenId);
    if (updated) {
      saveTokenToSupabase(updated).catch((err) => console.warn('[Supabase] Token status sync notice:', err));
    }
    this.notify();
  }

  public callNextDoctorToken(doctorId: string): Token | null {
    const all = [...this.getTokens()];
    let nextCalled: Token | null = null;

    // Complete the currently serving token
    const step1 = all.map((t) => {
      if (t.doctorId === doctorId && t.queueStatus === 'in_consultation') {
        return { ...t, queueStatus: 'completed' as Token['queueStatus'] };
      }
      return t;
    });

    // Find the earliest waiting token for this doctor
    const nextIndex = step1.findIndex((t) => t.doctorId === doctorId && t.queueStatus === 'waiting');
    if (nextIndex !== -1) {
      step1[nextIndex] = {
        ...step1[nextIndex],
        queueStatus: 'in_consultation' as Token['queueStatus'],
      };
      nextCalled = step1[nextIndex];
    }

    this.setCollection('tokens', 'ahc_tokens', step1);
    this.notify();

    if (nextCalled) {
      this.addToast(
        'Calling Patient',
        `Token ${nextCalled.tokenNumber} (${nextCalled.patientName}) called into ${nextCalled.roomNo || 'Doctor Room'}`,
        'info',
        nextCalled.department || 'OPD Queue'
      );
    }
    return nextCalled;
  }

  public transferTokenDoctor(tokenId: string, newDoctorId: string, newDoctorName: string, newDepartment: string, newRoomNo: string) {
    const all = this.getTokens().map((t) => {
      if (t.id === tokenId) {
        return {
          ...t,
          doctorId: newDoctorId,
          doctorName: newDoctorName,
          department: newDepartment,
          roomNo: newRoomNo,
        };
      }
      return t;
    });
    this.setCollection('tokens', 'ahc_tokens', all);
    this.notify();
    this.addToast('Token Reassigned', `Token transferred to ${newDoctorName} (${newRoomNo})`, 'info', 'Reception');
  }

  public deleteToken(tokenId: string) {
    const all = this.getTokens().filter((t) => t.id !== tokenId);
    this.setCollection('tokens', 'ahc_tokens', all);
    this.notify();
    this.addToast('Token Cancelled', `Deleted token ${tokenId}`, 'warning', 'Admin');
  }

  // --- Prescriptions ---
  public getPrescriptions(): Prescription[] {
    return this.getCollection<Prescription[]>('prescriptions', 'ahc_prescriptions', INITIAL_PRESCRIPTIONS);
  }

  public savePrescription(prescriptionData: Omit<Prescription, 'id' | 'status'>): Prescription {
    const all = [...this.getPrescriptions()];
    const existingIds = new Set(all.map((r) => r.id));
    let num = all.length + 1;
    let id = `RX-2026-${String(num).padStart(3, '0')}`;
    while (existingIds.has(id)) {
      num++;
      id = `RX-2026-${String(num).padStart(3, '0')}`;
    }
    const newRx: Prescription = {
      ...prescriptionData,
      id,
      status: 'approved',
    };
    all.unshift(newRx);
    this.setCollection('prescriptions', 'ahc_prescriptions', all);
    savePrescriptionToSupabase(newRx).catch((err) => console.warn('[Supabase] Prescription sync notice:', err));

    // Update token status to completed
    if (prescriptionData.tokenId) {
      this.updateTokenStatus(prescriptionData.tokenId, 'completed');
    }

    // Automatically create pending Lab Test Orders if doctor ordered lab tests
    if (prescriptionData.labOrders && prescriptionData.labOrders.length > 0) {
      prescriptionData.labOrders.forEach((testName) => {
        this.createLabOrder({
          prescriptionId: newRx.id,
          patientId: newRx.patientId,
          patientName: newRx.patientName,
          doctorName: newRx.doctorName,
          testName,
          category: 'General Pathology',
        });
      });
    }

    this.notify();

    this.addToast(
      'New Prescription Created',
      `${newRx.doctorName} prescribed medicines for ${newRx.patientName}`,
      'success',
      'Pharmacy & Doctor'
    );

    return newRx;
  }

  // --- Lab Orders ---
  public getLabOrders(): LabTestOrder[] {
    return this.getCollection<LabTestOrder[]>('lab_orders', 'ahc_lab_orders', INITIAL_LAB_ORDERS);
  }

  public createLabOrder(orderData: Omit<LabTestOrder, 'id' | 'orderedAt' | 'status'>): LabTestOrder {
    const all = [...this.getLabOrders()];
    const existingIds = new Set(all.map((o) => o.id));
    let id = `LAB-${Date.now().toString().slice(-4)}${Math.floor(100 + Math.random() * 900)}`;
    while (existingIds.has(id)) {
      id = `LAB-${Date.now().toString().slice(-4)}${Math.floor(1000 + Math.random() * 9000)}`;
    }
    const newOrder: LabTestOrder = {
      ...orderData,
      id,
      orderedAt: new Date().toISOString(),
      status: 'pending',
    };
    all.unshift(newOrder);
    this.setCollection('lab_orders', 'ahc_lab_orders', all);
    saveLabOrderToSupabase(newOrder).catch((err) => console.warn('[Supabase] Lab order sync notice:', err));
    this.notify();
    return newOrder;
  }

  public submitLabResult(
    labOrderId: string,
    resultSummary: string,
    technicianName: string,
    detailedResults: LabTestOrder['detailedResults']
  ) {
    const all = this.getLabOrders().map((order) => {
      if (order.id === labOrderId) {
        return {
          ...order,
          status: 'completed' as const,
          resultSummary,
          technicianName,
          detailedResults,
          completedAt: new Date().toISOString(),
        };
      }
      return order;
    });
    this.setCollection('lab_orders', 'ahc_lab_orders', all);
    const updatedOrder = all.find((o) => o.id === labOrderId);
    if (updatedOrder) {
      saveLabOrderToSupabase(updatedOrder).catch((err) => console.warn('[Supabase] Lab result sync notice:', err));
      this.addToast(
        'Lab Result Ready',
        `Lab test ${updatedOrder.testName} completed for ${updatedOrder.patientName}`,
        'success',
        'Lab'
      );
    }
    this.notify();
  }

  // --- Pharmacy Dispensing ---
  public markPrescriptionDispensed(prescriptionId: string) {
    const all = this.getPrescriptions().map((rx) => {
      if (rx.id === prescriptionId) {
        return {
          ...rx,
          status: 'dispensed' as const,
          medicines: rx.medicines.map((m) => ({ ...m, dispensed: true })),
        };
      }
      return rx;
    });
    this.setCollection('prescriptions', 'ahc_prescriptions', all);
    this.notify();

    this.addToast('Pharmacy Dispensed', `Medicines dispensed for Rx ${prescriptionId}`, 'info', 'Pharmacy');
  }

  // --- Staff Attendance ---
  public getAttendance(): StaffAttendance[] {
    return this.getCollection<StaffAttendance[]>('attendance', 'ahc_attendance', INITIAL_ATTENDANCE);
  }

  public saveAttendanceRecord(data: {
    id?: string;
    staffId: string;
    staffName: string;
    role: StaffUser['role'];
    date: string;
    clockInTime?: string;
    clockOutTime?: string;
    status: StaffAttendance['status'];
    department?: string;
    remarks?: string;
    markedBy?: string;
  }): StaffAttendance {
    const all = [...this.getAttendance()];
    const existingIndex = all.findIndex(
      (a) => (data.id && a.id === data.id) || (a.staffId === data.staffId && a.date === data.date)
    );

    let savedRecord: StaffAttendance;
    if (existingIndex !== -1) {
      savedRecord = {
        ...all[existingIndex],
        ...data,
        id: all[existingIndex].id,
      };
      all[existingIndex] = savedRecord;
    } else {
      savedRecord = {
        id: data.id || `ATT-${Date.now().toString().slice(-6)}${Math.floor(100 + Math.random() * 900)}`,
        ...data,
        createdAt: new Date().toISOString(),
      };
      all.unshift(savedRecord);
    }

    this.setCollection('attendance', 'ahc_attendance', all);
    saveAttendanceToSupabase(savedRecord).catch((err) => console.warn('[Supabase] Attendance record sync notice:', err));
    this.notify();

    this.logActivity({
      category: 'staff',
      title: `Staff Attendance Saved: ${savedRecord.staffName}`,
      description: `Attendance record for ${savedRecord.staffName} (${savedRecord.role}) on ${savedRecord.date} marked as ${savedRecord.status.toUpperCase()} by ${data.markedBy || 'Admin'}.`,
      actor: data.markedBy || 'Admin Portal',
      status: 'info',
      metadata: { staffId: savedRecord.staffId, date: savedRecord.date, status: savedRecord.status },
    });

    this.addToast(
      'Attendance Saved',
      `Saved ${savedRecord.staffName} attendance for ${savedRecord.date} (${savedRecord.status})`,
      'success',
      'HR Admin'
    );

    return savedRecord;
  }

  public deleteAttendanceRecord(id: string) {
    const all = this.getAttendance().filter((a) => a.id !== id);
    this.setCollection('attendance', 'ahc_attendance', all);
    this.notify();
    this.addToast('Attendance Deleted', 'Attendance record removed successfully', 'warning', 'HR Admin');
  }

  public bulkSaveAttendance(records: Array<{
    staffId: string;
    staffName: string;
    role: StaffUser['role'];
    date: string;
    clockInTime?: string;
    clockOutTime?: string;
    status: StaffAttendance['status'];
    department?: string;
    remarks?: string;
    markedBy?: string;
  }>) {
    const all = [...this.getAttendance()];
    records.forEach((rec) => {
      const idx = all.findIndex((a) => a.staffId === rec.staffId && a.date === rec.date);
      if (idx !== -1) {
        all[idx] = { ...all[idx], ...rec };
      } else {
        all.unshift({
          id: `ATT-${Date.now().toString().slice(-6)}${Math.floor(100 + Math.random() * 900)}`,
          ...rec,
          createdAt: new Date().toISOString(),
        });
      }
    });

    this.setCollection('attendance', 'ahc_attendance', all);
    this.notify();
    this.addToast('Bulk Attendance Saved', `Updated attendance for ${records.length} staff members`, 'success', 'HR Admin');
  }

  public clockInStaff(staffId: string, staffName: string, role: StaffUser['role']) {
    const all = [...this.getAttendance()];
    const today = new Date().toISOString().split('T')[0];
    const existing = all.find((a) => a.staffId === staffId && a.date === today);

    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    let targetRecord: StaffAttendance;
    if (existing) {
      existing.clockInTime = nowTime;
      existing.status = 'clocked_in';
      targetRecord = existing;
    } else {
      targetRecord = {
        id: `ATT-${Date.now()}`,
        staffId,
        staffName,
        role,
        date: today,
        clockInTime: nowTime,
        status: 'clocked_in',
        markedBy: 'Self Clock-In',
      };
      all.unshift(targetRecord);
    }
    this.setCollection('attendance', 'ahc_attendance', all);
    saveAttendanceToSupabase(targetRecord).catch((err) => console.warn('[Supabase] Attendance clock-in sync notice:', err));
    this.notify();
    this.addToast('Attendance Clock-In', `${staffName} clocked in at ${nowTime}`, 'info', 'HR');
  }

  public clockOutStaff(staffId: string) {
    const all = this.getAttendance();
    const today = new Date().toISOString().split('T')[0];
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    let targetRecord: StaffAttendance | undefined;
    const updated = all.map((a) => {
      if (a.staffId === staffId && a.date === today) {
        targetRecord = {
          ...a,
          clockOutTime: nowTime,
          status: 'present' as const,
        };
        return targetRecord;
      }
      return a;
    });

    this.setCollection('attendance', 'ahc_attendance', updated);
    if (targetRecord) {
      saveAttendanceToSupabase(targetRecord).catch((err) => console.warn('[Supabase] Attendance clock-out sync notice:', err));
    }
    this.notify();
    this.addToast('Attendance Clock-Out', `Clocked out at ${nowTime}`, 'info', 'HR');
  }

  // --- Home Nursing Bookings ---
  public getHomeNursing(): HomeNursingBooking[] {
    return this.getCollection<HomeNursingBooking[]>('home_nursing', 'ahc_home_nursing', INITIAL_HOME_NURSING);
  }

  public createHomeNursing(data: Omit<HomeNursingBooking, 'id' | 'createdAt' | 'status'>): HomeNursingBooking {
    const all = [...this.getHomeNursing()];
    const newBooking: HomeNursingBooking = {
      ...data,
      id: `HNR-${Math.floor(300 + Math.random() * 700)}`,
      createdAt: new Date().toISOString(),
      status: 'pending',
    };
    all.unshift(newBooking);
    this.setCollection('home_nursing', 'ahc_home_nursing', all);
    saveHomeNursingToSupabase(newBooking).catch((err) => console.warn('[Supabase] Home nursing sync notice:', err));
    this.notify();
    this.addToast('Home Nursing Requested', `Nursing booking created for ${newBooking.patientName}`, 'info');

    this.logActivity({
      category: 'booking',
      title: `Home Nursing Booked: ${newBooking.serviceType}`,
      description: `${newBooking.serviceType} booked for ${newBooking.patientName} (${newBooking.phone}) on ${newBooking.preferredDate} at ${newBooking.preferredTime}. Address: ${newBooking.address}`,
      actor: 'Patient / Reception',
      status: 'pending',
      metadata: { bookingId: newBooking.id, serviceType: newBooking.serviceType, patientName: newBooking.patientName, nurse: newBooking.assignedNurse },
    });

    return newBooking;
  }

  public updateHomeNursingStatus(id: string, status: HomeNursingBooking['status'], nurse?: string) {
    const all = this.getHomeNursing().map((h) =>
      h.id === id ? { ...h, status, assignedNurse: nurse || h.assignedNurse } : h
    );
    this.setCollection('home_nursing', 'ahc_home_nursing', all);
    const updated = all.find((h) => h.id === id);
    if (updated) {
      saveHomeNursingToSupabase(updated).catch((err) => console.warn('[Supabase] Home nursing update sync notice:', err));
    }
    this.notify();
  }

  // --- Toasts & Notifications ---
  public getToasts(): ToastNotification[] {
    return this.getCollection<ToastNotification[]>('toasts', 'ahc_toasts', []);
  }

  public addToast(
    title: string,
    message: string,
    type: 'info' | 'success' | 'warning' = 'info',
    department?: string
  ) {
    const toasts = [...this.getToasts()];
    const newToast: ToastNotification = {
      id: `TST-${Date.now()}-${Math.random()}`,
      title,
      message,
      type,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      department,
    };
    toasts.unshift(newToast);
    // Keep last 15 toasts
    const truncatedToasts = toasts.slice(0, 15);
    this.setCollection('toasts', 'ahc_toasts', truncatedToasts);
    this.notify();
  }

  public removeToast(id: string) {
    const toasts = this.getToasts().filter((t) => t.id !== id);
    this.setCollection('toasts', 'ahc_toasts', toasts);
    this.notify();
  }

  // --- Patient Bills & Invoicing ---
  public getBills(): PatientBill[] {
    return this.getCollection<PatientBill[]>('bills', 'ahc_bills', INITIAL_BILLS);
  }

  public createBill(
    billData: Omit<PatientBill, 'id' | 'billNumber' | 'createdAt'>
  ): PatientBill {
    const all = [...this.getBills()];
    const existingIds = new Set(all.map((b) => b.id));
    let nextNum = 1001 + all.length;
    let id = `BILL-${nextNum}`;
    while (existingIds.has(id)) {
      nextNum++;
      id = `BILL-${nextNum}`;
    }
    const year = new Date().getFullYear();
    const invCode = String(7120 + all.length).padStart(5, '0');
    const invoiceNumber = billData.invoiceNo || `AHC-${year}-${invCode}`;
    const receiptNumber = billData.receiptNo || `RCP-${year}-${invCode}`;

    const newBill: PatientBill = {
      ...billData,
      id,
      billNumber: invoiceNumber,
      invoiceNo: invoiceNumber,
      receiptNo: receiptNumber,
      amountInWords: billData.amountInWords || numberToWordsPKR(billData.grandTotal),
      createdAt: new Date().toISOString(),
    };

    all.unshift(newBill);
    this.setCollection('bills', 'ahc_bills', all);
    saveBillToSupabase(newBill).catch((err) => console.warn('[Supabase] Bill sync notice:', err));
    this.notify();

    this.addToast(
      'Invoice Generated',
      `Bill ${newBill.billNumber} created for ${newBill.patientName} (Rs. ${newBill.grandTotal.toLocaleString()})`,
      'success',
      'Billing'
    );

    this.logActivity({
      category: 'billing',
      title: `Invoice Generated: ${newBill.billNumber}`,
      description: `Bill ${newBill.billNumber} generated for ${newBill.patientName} - Amount: Rs. ${newBill.grandTotal.toLocaleString()} (${newBill.paymentMode} - ${newBill.paymentStatus})`,
      actor: newBill.generatedBy || 'Billing Cashier',
      status: newBill.paymentStatus === 'Paid' ? 'success' : 'pending',
      metadata: { billNumber: newBill.billNumber, grandTotal: newBill.grandTotal, paymentMode: newBill.paymentMode },
    });

    return newBill;
  }

  public updateBill(updatedBill: PatientBill): PatientBill {
    const all = this.getBills().map((b) => (b.id === updatedBill.id ? updatedBill : b));
    this.setCollection('bills', 'ahc_bills', all);
    saveBillToSupabase(updatedBill).catch((err) => console.warn('[Supabase] Bill update sync notice:', err));
    this.notify();
    this.addToast(
      'Invoice Updated',
      `Bill ${updatedBill.billNumber} updated (Date: ${updatedBill.date}${updatedBill.time ? `, Time: ${updatedBill.time}` : ''})`,
      'info',
      'Billing'
    );
    return updatedBill;
  }

  public deleteBill(id: string) {
    const all = this.getBills().filter((b) => b.id !== id);
    this.setCollection('bills', 'ahc_bills', all);
    this.notify();
    this.addToast('Invoice Deleted', `Removed bill record ${id}`, 'warning', 'Billing');
  }

  // --- Hospital Expenses (Admin Only) ---
  public getExpenses(): HospitalExpense[] {
    return this.getCollection<HospitalExpense[]>('expenses', 'ahc_expenses', INITIAL_EXPENSES);
  }

  public addExpense(
    expenseData: Omit<HospitalExpense, 'id' | 'createdAt'>
  ): HospitalExpense {
    const all = [...this.getExpenses()];
    const existingIds = new Set(all.map((e) => e.id));
    let nextNum = 1001 + all.length;
    let id = `EXP-${nextNum}`;
    while (existingIds.has(id)) {
      nextNum++;
      id = `EXP-${nextNum}`;
    }

    const newExpense: HospitalExpense = {
      ...expenseData,
      id,
      voucherNumber: expenseData.voucherNumber || `VCH-${new Date().getFullYear()}-${String(nextNum).padStart(4, '0')}`,
      createdAt: new Date().toISOString(),
    };

    all.unshift(newExpense);
    this.setCollection('expenses', 'ahc_expenses', all);
    this.notify();

    this.addToast(
      'Expense Recorded',
      `Expense "${newExpense.title}" of Rs. ${newExpense.amount.toLocaleString()} added.`,
      'info',
      'Finance'
    );

    this.logActivity({
      category: 'expense',
      title: `Expense Recorded: ${newExpense.title}`,
      description: `Hospital expense of Rs. ${newExpense.amount.toLocaleString()} (${newExpense.category} - ${newExpense.paidTo}) recorded by ${newExpense.addedBy}. Mode: ${newExpense.paymentMode}`,
      actor: newExpense.addedBy || 'Hospital Admin',
      status: 'warning',
      metadata: { expenseId: newExpense.id, amount: newExpense.amount, category: newExpense.category },
    });

    return newExpense;
  }

  public updateExpense(updated: HospitalExpense): void {
    const all = this.getExpenses().map((e) => (e.id === updated.id ? updated : e));
    this.setCollection('expenses', 'ahc_expenses', all);
    this.notify();
    this.addToast('Expense Updated', `Updated expense ${updated.id}`, 'info', 'Finance');
  }

  public deleteExpense(id: string): void {
    const all = this.getExpenses().filter((e) => e.id !== id);
    this.setCollection('expenses', 'ahc_expenses', all);
    this.notify();
    this.addToast('Expense Removed', `Deleted expense voucher ${id}`, 'warning', 'Finance');
  }

  // --- Real-Time Financials & Dynamic Earnings Engine ---
  public getRealtimeFinancials() {
    if (this.cachedFinancials) {
      return this.cachedFinancials;
    }
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    const tokens = this.getTokens();
    const bills = this.getBills();
    const nursing = this.getHomeNursing();
    const expenses = this.getExpenses();

    // 1. Today's Real-Time Collections
    let todayTokensRevenue = 0;
    let todayTokensCount = 0;
    tokens.forEach((t) => {
      const tokenDate = (t.createdAt || '').split('T')[0];
      if (tokenDate === todayStr && t.isPaid !== false) {
        todayTokensRevenue += (t.netFee || 0);
        todayTokensCount++;
      }
    });

    let todayBillsRevenue = 0;
    let todayBillsCount = 0;
    bills.forEach((b) => {
      const billDate = (b.date || b.createdAt || '').split('T')[0];
      if (billDate === todayStr && (b.paymentStatus === 'Paid' || b.paymentStatus === 'Partial')) {
        todayBillsRevenue += (b.amountPaid || b.grandTotal || 0);
        todayBillsCount++;
      }
    });

    let todayNursingRevenue = 0;
    let todayNursingCount = 0;
    nursing.forEach((h) => {
      const nursingDate = (h.preferredDate || h.createdAt || '').split('T')[0];
      if (nursingDate === todayStr && h.status === 'completed') {
        todayNursingRevenue += (h.fee || 0);
        todayNursingCount++;
      }
    });

    const todayEarnings = todayTokensRevenue + todayBillsRevenue + todayNursingRevenue;

    // Today's expenses
    let todayExpenses = 0;
    expenses.forEach((e) => {
      const expDate = (e.date || e.createdAt || '').split('T')[0];
      if (expDate === todayStr) {
        todayExpenses += (e.amount || 0);
      }
    });

    const todayNetProfit = todayEarnings - todayExpenses;

    // 2. This Month's Real-Time Collections
    let monthlyTokensRevenue = 0;
    tokens.forEach((t) => {
      const tokenMonth = (t.createdAt || '').slice(0, 7);
      if (tokenMonth === currentMonthKey && t.isPaid !== false) {
        monthlyTokensRevenue += (t.netFee || 0);
      }
    });

    let monthlyBillsRevenue = 0;
    bills.forEach((b) => {
      const billMonth = (b.date || b.createdAt || '').slice(0, 7);
      if (billMonth === currentMonthKey && (b.paymentStatus === 'Paid' || b.paymentStatus === 'Partial')) {
        monthlyBillsRevenue += (b.amountPaid || b.grandTotal || 0);
      }
    });

    let monthlyNursingRevenue = 0;
    nursing.forEach((h) => {
      const nursingMonth = (h.preferredDate || h.createdAt || '').slice(0, 7);
      if (nursingMonth === currentMonthKey && h.status === 'completed') {
        monthlyNursingRevenue += (h.fee || 0);
      }
    });

    const monthlyEarnings = monthlyTokensRevenue + monthlyBillsRevenue + monthlyNursingRevenue;

    let monthlyExpenses = 0;
    expenses.forEach((e) => {
      const expMonth = (e.date || e.createdAt || '').slice(0, 7);
      if (expMonth === currentMonthKey) {
        monthlyExpenses += (e.amount || 0);
      }
    });

    const monthlyNetProfit = monthlyEarnings - monthlyExpenses;

    // 3. All-Time Collections
    let totalTokensRevenue = tokens.reduce((sum, t) => sum + (t.isPaid !== false ? (t.netFee || 0) : 0), 0);
    let totalBillsRevenue = bills.reduce((sum, b) => sum + ((b.paymentStatus === 'Paid' || b.paymentStatus === 'Partial') ? (b.amountPaid || b.grandTotal || 0) : 0), 0);
    let totalNursingRevenue = nursing.reduce((sum, h) => sum + (h.status === 'completed' ? (h.fee || 0) : 0), 0);
    const totalEarnings = totalTokensRevenue + totalBillsRevenue + totalNursingRevenue;
    const totalExpenses = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
    const totalNetProfit = totalEarnings - totalExpenses;

    // 4. Daily-by-Daily Breakdown Map
    const dailyMap = new Map<string, {
      tokensRev: number;
      tokensCount: number;
      billsRev: number;
      billsCount: number;
      nursingRev: number;
      nursingCount: number;
      expenses: number;
    }>();

    const getDailyEntry = (date: string) => {
      if (!dailyMap.has(date)) {
        dailyMap.set(date, {
          tokensRev: 0,
          tokensCount: 0,
          billsRev: 0,
          billsCount: 0,
          nursingRev: 0,
          nursingCount: 0,
          expenses: 0,
        });
      }
      return dailyMap.get(date)!;
    };

    // Ensure today is in list
    getDailyEntry(todayStr);

    tokens.forEach((t) => {
      const d = (t.createdAt || '').split('T')[0];
      if (d) {
        const entry = getDailyEntry(d);
        if (t.isPaid !== false) {
          entry.tokensRev += (t.netFee || 0);
        }
        entry.tokensCount++;
      }
    });

    bills.forEach((b) => {
      const d = (b.date || b.createdAt || '').split('T')[0];
      if (d) {
        const entry = getDailyEntry(d);
        if (b.paymentStatus === 'Paid' || b.paymentStatus === 'Partial') {
          entry.billsRev += (b.amountPaid || b.grandTotal || 0);
        }
        entry.billsCount++;
      }
    });

    nursing.forEach((h) => {
      const d = (h.preferredDate || h.createdAt || '').split('T')[0];
      if (d) {
        const entry = getDailyEntry(d);
        if (h.status === 'completed') {
          entry.nursingRev += (h.fee || 0);
        }
        entry.nursingCount++;
      }
    });

    expenses.forEach((e) => {
      const d = (e.date || e.createdAt || '').split('T')[0];
      if (d) {
        const entry = getDailyEntry(d);
        entry.expenses += (e.amount || 0);
      }
    });

    const dailyBreakdown: DailyEarningBreakdown[] = Array.from(dailyMap.entries())
      .map(([date, data]) => {
        const totalEarned = data.tokensRev + data.billsRev + data.nursingRev;
        const isToday = date === todayStr;
        const dateObj = new Date(date + 'T12:00:00');
        const formattedDate = dateObj.toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        });
        return {
          date,
          dateLabel: isToday ? `Today (${formattedDate})` : formattedDate,
          tokensCount: data.tokensCount,
          tokensRevenue: data.tokensRev,
          billsCount: data.billsCount,
          billsRevenue: data.billsRev,
          nursingCount: data.nursingCount,
          nursingRevenue: data.nursingRev,
          totalEarnings: totalEarned,
          expenses: data.expenses,
          netProfit: totalEarned - data.expenses,
          transactionCount: data.tokensCount + data.billsCount + data.nursingCount,
        };
      })
      .sort((a, b) => b.date.localeCompare(a.date));

    // 5. Monthly-by-Monthly Breakdown Map
    const monthlyMap = new Map<string, {
      tokensRev: number;
      billsRev: number;
      nursingRev: number;
      expenses: number;
      transactionCount: number;
    }>();

    const getMonthlyEntry = (monthKey: string) => {
      if (!monthlyMap.has(monthKey)) {
        monthlyMap.set(monthKey, {
          tokensRev: 0,
          billsRev: 0,
          nursingRev: 0,
          expenses: 0,
          transactionCount: 0,
        });
      }
      return monthlyMap.get(monthKey)!;
    };

    getMonthlyEntry(currentMonthKey);

    tokens.forEach((t) => {
      const m = (t.createdAt || '').slice(0, 7);
      if (m && m.length === 7) {
        const entry = getMonthlyEntry(m);
        if (t.isPaid !== false) {
          entry.tokensRev += (t.netFee || 0);
        }
        entry.transactionCount++;
      }
    });

    bills.forEach((b) => {
      const m = (b.date || b.createdAt || '').slice(0, 7);
      if (m && m.length === 7) {
        const entry = getMonthlyEntry(m);
        if (b.paymentStatus === 'Paid' || b.paymentStatus === 'Partial') {
          entry.billsRev += (b.amountPaid || b.grandTotal || 0);
        }
        entry.transactionCount++;
      }
    });

    nursing.forEach((h) => {
      const m = (h.preferredDate || h.createdAt || '').slice(0, 7);
      if (m && m.length === 7) {
        const entry = getMonthlyEntry(m);
        if (h.status === 'completed') {
          entry.nursingRev += (h.fee || 0);
        }
        entry.transactionCount++;
      }
    });

    expenses.forEach((e) => {
      const m = (e.date || e.createdAt || '').slice(0, 7);
      if (m && m.length === 7) {
        const entry = getMonthlyEntry(m);
        entry.expenses += (e.amount || 0);
      }
    });

    const monthlyBreakdown: MonthlyEarningBreakdown[] = Array.from(monthlyMap.entries())
      .map(([monthKey, data]) => {
        const totalEarned = data.tokensRev + data.billsRev + data.nursingRev;
        const [yearStr, monthStr] = monthKey.split('-');
        const dateObj = new Date(Number(yearStr), Number(monthStr) - 1, 1);
        const monthLabel = dateObj.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        return {
          monthKey,
          monthLabel,
          totalEarnings: totalEarned,
          tokensRevenue: data.tokensRev,
          billsRevenue: data.billsRev,
          nursingRevenue: data.nursingRev,
          expenses: data.expenses,
          netProfit: totalEarned - data.expenses,
          transactionCount: data.transactionCount,
        };
      })
      .sort((a, b) => b.monthKey.localeCompare(a.monthKey));

    // 6. Expense Category Breakdown
    const categoryExpenses: Record<string, number> = {};
    expenses.forEach((e) => {
      categoryExpenses[e.category] = (categoryExpenses[e.category] || 0) + (e.amount || 0);
    });

    const result = {
      todayEarnings,
      monthlyEarnings,
      totalEarnings,
      todayExpenses,
      monthlyExpenses,
      totalExpenses,
      todayNetProfit,
      monthlyNetProfit,
      totalNetProfit,
      todayBreakdown: {
        tokens: todayTokensRevenue,
        bills: todayBillsRevenue,
        nursing: todayNursingRevenue,
        tokenCount: todayTokensCount,
        billCount: todayBillsCount,
        nursingCount: todayNursingCount,
      },
      dailyBreakdown,
      monthlyBreakdown,
      categoryExpenses,
    };

    this.cachedFinancials = result;
    return result;
  }

  // Clear previous mock earnings to ensure clean real-time tracking
  public clearPreviousMockEarnings(): void {
    const cleanBills = this.getBills().filter((b) => b.id !== 'BILL-1000' && !b.billNumber?.includes('07120'));
    this.setCollection('bills', 'ahc_bills', cleanBills);
    this.notify();
    this.addToast('Real-Time Earnings Reset', 'Purged previous mock bill records. System is now on 100% real-time tracking.', 'success', 'Finance');
  }

  // --- Settings ---
  public getSettings(): HospitalSettings {
    return this.getCollection<HospitalSettings>('settings', 'ahc_settings', INITIAL_HOSPITAL_SETTINGS);
  }

  public updateSettings(settings: HospitalSettings) {
    this.setCollection('settings', 'ahc_settings', settings);
    saveSettingsToSupabase(settings).catch((err) => console.warn('[Supabase] Settings sync notice:', err));
    this.notify();
  }

  // --- Medicine Inventory ---
  public getMedicines(): MedicineStock[] {
    return this.getCollection<MedicineStock[]>('medicines', 'ahc_medicines', INITIAL_MEDICINES);
  }

  public addMedicine(med: Omit<MedicineStock, 'id'>): MedicineStock {
    const medicines = [...this.getMedicines()];
    const existingIds = new Set(medicines.map((m) => m.id));
    let id = `MED-${Date.now().toString().slice(-4)}${Math.floor(100 + Math.random() * 900)}`;
    while (existingIds.has(id)) {
      id = `MED-${Date.now().toString().slice(-4)}${Math.floor(1000 + Math.random() * 9000)}`;
    }
    const newMed: MedicineStock = {
      ...med,
      id,
      sNo: medicines.length + 1,
    };
    medicines.push(newMed);
    this.setCollection('medicines', 'ahc_medicines', medicines);
    saveMedicineToSupabase(newMed).catch((err) => console.warn('[Supabase] Medicine add sync notice:', err));
    this.notify();
    this.addToast('Medicine Stock Added', `${newMed.name} (${newMed.quantity} units) added to inventory`, 'success', 'Pharmacy');
    return newMed;
  }

  public updateMedicine(med: MedicineStock) {
    const medicines = this.getMedicines().map((m) => (m.id === med.id ? med : m));
    this.setCollection('medicines', 'ahc_medicines', medicines);
    saveMedicineToSupabase(med).catch((err) => console.warn('[Supabase] Medicine update sync notice:', err));
    this.notify();
    this.addToast('Medicine Updated', `Stock record for ${med.name} updated`, 'info', 'Pharmacy');
  }

  public deleteMedicine(id: string) {
    const medicines = this.getMedicines().filter((m) => m.id !== id);
    this.setCollection('medicines', 'ahc_medicines', medicines);
    this.notify();
    this.addToast('Medicine Removed', `Item deleted from pharmacy inventory`, 'warning', 'Pharmacy');
  }

  public adjustMedicineStock(id: string, deltaQuantity: number) {
    let updatedMed: MedicineStock | undefined;
    const medicines = this.getMedicines().map((m) => {
      if (m.id === id) {
        const newQty = Math.max(0, m.quantity + deltaQuantity);
        updatedMed = { ...m, quantity: newQty };
        return updatedMed;
      }
      return m;
    });
    this.setCollection('medicines', 'ahc_medicines', medicines);
    if (updatedMed) {
      saveMedicineToSupabase(updatedMed).catch((err) => console.warn('[Supabase] Medicine stock sync notice:', err));
    }
    this.notify();
  }

  // --- Saved PDF Documents Archive Session ---
  public getSavedDocuments(): SavedDocument[] {
    return this.getCollection<SavedDocument[]>('saved_documents', 'ahc_saved_documents', INITIAL_SAVED_DOCUMENTS);
  }

  public addSavedDocument(doc: Omit<SavedDocument, 'id' | 'date'>): SavedDocument {
    const docs = [...this.getSavedDocuments()];
    const existingIds = new Set(docs.map((d) => d.id));
    let id = `DOC-${Date.now().toString().slice(-4)}${Math.floor(100 + Math.random() * 900)}`;
    while (existingIds.has(id)) {
      id = `DOC-${Date.now().toString().slice(-4)}${Math.floor(1000 + Math.random() * 9000)}`;
    }
    const newDoc: SavedDocument = {
      ...doc,
      id,
      date: new Date().toLocaleString(),
    };
    docs.unshift(newDoc);
    this.setCollection('saved_documents', 'ahc_saved_documents', docs);
    saveSavedDocumentToSupabase(newDoc).catch((err) => console.warn('[Supabase] Saved doc sync notice:', err));
    this.notify();
    this.addToast('PDF Saved to Vault', `"${newDoc.title}" archived in Saved Documents Session`, 'success', 'Document Archive');
    return newDoc;
  }

  public deleteSavedDocument(id: string) {
    const docs = this.getSavedDocuments().filter((d) => d.id !== id);
    this.setCollection('saved_documents', 'ahc_saved_documents', docs);
    this.notify();
    this.addToast('Document Deleted', 'Record permanently removed from Saved Vault', 'warning', 'Document Archive');
  }

  // --- Hospital System Backup & Data Management ---
  public exportBackupData(): string {
    const data = {
      patients: this.getPatients(),
      tokens: this.getTokens(),
      prescriptions: this.getPrescriptions(),
      labOrders: this.getLabOrders(),
      medicines: this.getMedicines(),
      staff: this.getStaff(),
      attendanceRecords: this.getAttendance(),
      settings: this.getSettings(),
      savedDocuments: this.getSavedDocuments(),
      exportedAt: new Date().toISOString(),
      version: '1.0',
    };
    return JSON.stringify(data, null, 2);
  }

  public importBackupData(jsonString: string): boolean {
    try {
      const data = JSON.parse(jsonString);
      if (data.patients) {
        this.setCollection('patients', 'ahc_patients', data.patients);
      }
      if (data.tokens) {
        this.setCollection('tokens', 'ahc_tokens', data.tokens);
      }
      if (data.prescriptions) {
        this.setCollection('prescriptions', 'ahc_prescriptions', data.prescriptions);
      }
      if (data.labOrders) {
        this.setCollection('lab_orders', 'ahc_lab_orders', data.labOrders);
      }
      if (data.medicines) {
        this.setCollection('medicines', 'ahc_medicines', data.medicines);
      }
      if (data.staff) {
        this.setCollection('staff', 'ahc_staff', data.staff);
      }
      if (data.attendanceRecords) {
        this.setCollection('attendance', 'ahc_attendance', data.attendanceRecords);
      }
      if (data.settings) {
        this.setCollection('settings', 'ahc_settings', data.settings);
      }
      if (data.savedDocuments) {
        this.setCollection('saved_documents', 'ahc_saved_documents', data.savedDocuments);
      }
      this.notify();
      this.addToast('Backup Restored', 'Hospital database imported successfully', 'success', 'System Backup');
      return true;
    } catch (err) {
      console.error('Failed to parse backup file', err);
      this.addToast('Import Failed', 'Invalid backup file format', 'warning', 'System Backup');
      return false;
    }
  }

  public resetToDefaultData() {
    this.cache = {};
    this.cachedFinancials = null;
    this.cachedPatientBookings = null;
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('ahc_patients');
      localStorage.removeItem('ahc_tokens');
      localStorage.removeItem('ahc_prescriptions');
      localStorage.removeItem('ahc_lab_orders');
      localStorage.removeItem('ahc_medicines');
      localStorage.removeItem('ahc_saved_documents');
      localStorage.removeItem('ahc_attendance');
    }
    this.initLocalStorage();
    this.syncToFirestore('staff', INITIAL_STAFF);
    this.syncToFirestore('patients', INITIAL_PATIENTS);
    this.syncToFirestore('tokens', INITIAL_TOKENS);
    this.syncToFirestore('prescriptions', INITIAL_PRESCRIPTIONS);
    this.syncToFirestore('lab_orders', INITIAL_LAB_ORDERS);
    this.syncToFirestore('attendance', INITIAL_ATTENDANCE);
    this.syncToFirestore('home_nursing', INITIAL_HOME_NURSING);
    this.syncToFirestore('settings', INITIAL_HOSPITAL_SETTINGS);
    this.syncToFirestore('medicines', INITIAL_MEDICINES);
    this.syncToFirestore('saved_documents', INITIAL_SAVED_DOCUMENTS);
    this.notify();
    this.addToast('Database Reset', 'Reset hospital data to clean default baseline', 'info', 'System Admin');
  }

  public async syncAllToSupabase() {
    return syncAllStoreDataToSupabase({
      patients: this.getPatients(),
      tokens: this.getTokens(),
      bills: this.getBills(),
      prescriptions: this.getPrescriptions(),
      labOrders: this.getLabOrders(),
      medicines: this.getMedicines(),
      staff: this.getStaff(),
      attendance: this.getAttendance(),
      homeNursing: this.getHomeNursing(),
      savedDocuments: this.getSavedDocuments(),
    });
  }

  // --- Master Admin Single-Slot Management ---
  public isMasterAdminSlotClaimed(): boolean {
    const isClaimedFlag = typeof localStorage !== 'undefined' ? localStorage.getItem('ahc_master_admin_claimed') === 'true' : false;
    if (isClaimedFlag) return true;
    const staff = this.getStaff();
    return staff.some((s) => s.isMasterAdmin === true);
  }

  public getMasterAdminDetails(): StaffUser | null {
    const staff = this.getStaff();
    return staff.find((s) => s.isMasterAdmin === true) || null;
  }

  public registerMasterAdmin(data: {
    name: string;
    username: string;
    password: string;
    email?: string;
    phone?: string;
    recoveryPin?: string;
  }): { success: boolean; message: string; admin?: StaffUser } {
    if (this.isMasterAdminSlotClaimed()) {
      return {
        success: false,
        message: 'The single Master Admin account slot has already been claimed. Nobody else is allowed to create an admin account on this website.',
      };
    }

    const cleanUsername = data.username.trim().toLowerCase();
    const all = [...this.getStaff()];

    if (all.some((s) => s.username.toLowerCase() === cleanUsername)) {
      return {
        success: false,
        message: `Username '${cleanUsername}' is already in use. Please choose another username.`,
      };
    }

    const masterAdmin: StaffUser = {
      id: `ADM-MASTER-${Date.now().toString().slice(-4)}`,
      name: data.name.trim(),
      username: cleanUsername,
      password: data.password,
      role: 'admin',
      department: 'Super Admin',
      specialty: 'Master Administrator',
      phone: data.phone?.trim() || '+92 300 0000000',
      email: data.email?.trim() || 'admin@ahccloud.com.pk',
      isReceptionistAndAdmin: true,
      isMasterAdmin: true,
    };

    all.unshift(masterAdmin);
    this.setCollection('staff', 'ahc_staff', all);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('ahc_master_admin_claimed', 'true');
      localStorage.setItem('ahc_master_admin_username', cleanUsername);
    }

    saveStaffToSupabase(masterAdmin).catch((err) => console.warn('[Supabase] Master admin sync notice:', err));

    this.logActivity({
      category: 'auth',
      title: 'Master Admin Account Claimed & Registered',
      description: `Single Master Admin slot claimed by ${masterAdmin.name} (@${masterAdmin.username}). New admin registration is now permanently locked.`,
      actor: masterAdmin.name,
      status: 'success',
      metadata: { adminId: masterAdmin.id, username: masterAdmin.username },
    });

    this.addToast(
      'Master Admin Created',
      `Super Admin account created for ${masterAdmin.name}. Admin registration slot is now permanently locked.`,
      'success',
      'Security'
    );
    this.notify();

    return {
      success: true,
      message: 'Master Admin account created successfully! Slot is now permanently locked.',
      admin: masterAdmin,
    };
  }

  // --- Activities & Audit Log ---
  public getActivities(): ActivityLog[] {
    const list = this.getCollection<ActivityLog[]>('activities', 'ahc_activities', []);
    if (list && list.length > 0) {
      return list;
    }
    const initial = this.generateHistoricalActivities();
    const cleanInitial = deduplicateById(initial);
    this.setCollection('activities', 'ahc_activities', cleanInitial);
    return cleanInitial;
  }

  public logActivity(activity: Omit<ActivityLog, 'id' | 'timestamp'> & { timestamp?: string }): ActivityLog {
    const all = [...this.getActivities()];
    const newActivity: ActivityLog = {
      ...activity,
      id: `ACT-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      timestamp: activity.timestamp || new Date().toISOString(),
      status: activity.status || 'info',
    };
    all.unshift(newActivity);
    const cleanAll = deduplicateById(all);
    const trimmed = cleanAll.slice(0, 300);
    this.setCollection('activities', 'ahc_activities', trimmed);
    this.notify();
    return newActivity;
  }

  private generateHistoricalActivities(): ActivityLog[] {
    const activities: ActivityLog[] = [];
    const tokens = this.getTokens();
    const bills = this.getBills();
    const patients = this.getPatients();
    const prescriptions = this.getPrescriptions();
    const nursing = this.getHomeNursing();

    // Map tokens
    tokens.forEach((t) => {
      activities.push({
        id: `ACT-TKN-${t.id}`,
        category: 'booking',
        title: `OPD Consultation Token: ${t.tokenNumber}`,
        description: `Token ${t.tokenNumber} issued to ${t.patientName} (${t.patientPhone}) for ${t.doctorName} in ${t.department}. Fee: Rs. ${t.netFee}`,
        actor: 'Receptionist Desk',
        timestamp: t.createdAt,
        status: t.queueStatus === 'completed' ? 'success' : t.queueStatus === 'cancelled' ? 'warning' : 'info',
        metadata: { tokenId: t.id, tokenNumber: t.tokenNumber, patientName: t.patientName, doctorName: t.doctorName, fee: t.netFee },
      });
    });

    // Map bills
    bills.forEach((b) => {
      activities.push({
        id: `ACT-BIL-${b.id}`,
        category: 'billing',
        title: `Invoice Generated: ${b.billNumber}`,
        description: `Bill ${b.billNumber} generated for ${b.patientName} - Amount: Rs. ${b.grandTotal.toLocaleString()} (${b.paymentMode} - ${b.paymentStatus})`,
        actor: b.generatedBy || 'Billing Cashier',
        timestamp: b.createdAt,
        status: b.paymentStatus === 'Paid' ? 'success' : 'pending',
        metadata: { billNumber: b.billNumber, grandTotal: b.grandTotal, paymentMode: b.paymentMode },
      });
    });

    // Map patients
    patients.forEach((p) => {
      activities.push({
        id: `ACT-PAT-${p.id}`,
        category: 'patient',
        title: `Patient Registration: ${p.name}`,
        description: `New patient record created for ${p.name} (MR: ${p.mrNumber || p.id}, Phone: ${p.phone}, Age: ${p.age || 'N/A'})`,
        actor: p.registeredBy || 'Reception Desk',
        timestamp: p.registeredAt,
        status: 'success',
        metadata: { patientId: p.id, patientName: p.name, phone: p.phone },
      });
    });

    // Map prescriptions
    prescriptions.forEach((rx) => {
      activities.push({
        id: `ACT-RX-${rx.id}`,
        category: 'prescription',
        title: `Prescription Issued: ${rx.id}`,
        description: `Clinical prescription issued to ${rx.patientName} by ${rx.doctorName} (Diagnosis: ${rx.diagnosis || 'Clinical evaluation'})`,
        actor: rx.doctorName,
        timestamp: `${rx.date}T10:00:00`,
        status: 'success',
        metadata: { rxId: rx.id, patientName: rx.patientName, doctorName: rx.doctorName },
      });
    });

    // Map nursing bookings
    nursing.forEach((h) => {
      activities.push({
        id: `ACT-HNR-${h.id}`,
        category: 'booking',
        title: `Home Nursing Booked: ${h.serviceType}`,
        description: `${h.serviceType} booked for ${h.patientName} (${h.phone}) on ${h.preferredDate} at ${h.preferredTime}. Address: ${h.address}`,
        actor: 'Patient Portal / Reception',
        timestamp: h.createdAt,
        status: h.status === 'completed' ? 'success' : 'pending',
        metadata: { bookingId: h.id, serviceType: h.serviceType, patientName: h.patientName, nurse: h.assignedNurse },
      });
    });

    // Map hospital expenses (Admin audit trail)
    const expenses = this.getExpenses();
    expenses.forEach((e) => {
      activities.push({
        id: `ACT-EXP-${e.id}`,
        category: 'expense',
        title: `Hospital Expense: ${e.title}`,
        description: `Expense of Rs. ${e.amount.toLocaleString()} for ${e.paidTo} (${e.category}) recorded by ${e.addedBy}. Mode: ${e.paymentMode}`,
        actor: e.addedBy || 'Hospital Admin',
        timestamp: e.createdAt,
        status: 'warning',
        metadata: { expenseId: e.id, amount: e.amount, category: e.category, voucherNumber: e.voucherNumber },
      });
    });

    activities.push({
      id: 'ACT-SYS-INIT',
      category: 'system',
      title: 'Hospital Core System Initialized',
      description: 'AHC Cloud Healthcare ERP operational with 256-Bit encryption and multi-role audit trail.',
      actor: 'System Engine',
      timestamp: new Date().toISOString(),
      status: 'info',
    });

    const dedupedActivities = deduplicateById(activities);
    return dedupedActivities.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }

  // --- Unified Patient Bookings Tracker ---
  public getAllPatientBookings() {
    if (this.cachedPatientBookings) {
      return this.cachedPatientBookings;
    }
    const tokens = this.getTokens();
    const homeNursing = this.getHomeNursing();

    const opdBookings = tokens.map((t) => ({
      id: t.id,
      bookingType: 'OPD Token' as const,
      bookingNumber: t.tokenNumber,
      patientId: t.patientId,
      patientName: t.patientName,
      patientPhone: t.patientPhone,
      doctorOrService: t.doctorName,
      departmentOrAddress: `${t.department} (Room ${t.roomNo})`,
      scheduledDate: new Date(t.createdAt).toISOString().split('T')[0],
      scheduledTime: new Date(t.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      fee: t.netFee,
      paymentStatus: t.isPaid ? 'Paid' : 'Unpaid',
      status: t.queueStatus,
      createdAt: t.createdAt,
      notes: t.notes,
    }));

    const nursingBookings = homeNursing.map((h) => ({
      id: h.id,
      bookingType: 'Home Nursing' as const,
      bookingNumber: h.id,
      patientId: undefined,
      patientName: h.patientName,
      patientPhone: h.phone,
      doctorOrService: `${h.serviceType} (Nurse: ${h.assignedNurse || 'Unassigned'})`,
      departmentOrAddress: h.address,
      scheduledDate: h.preferredDate,
      scheduledTime: h.preferredTime,
      fee: h.fee || 0,
      paymentStatus: h.status === 'completed' ? 'Paid' : 'Pending',
      status: h.status,
      createdAt: h.createdAt,
      notes: h.notes,
    }));

    const allBookings = deduplicateById([...opdBookings, ...nursingBookings]);
    const sorted = allBookings.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    this.cachedPatientBookings = sorted;
    return sorted;
  }
}

export const store = new StoreService();
