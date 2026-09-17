import { createClient } from '@supabase/supabase-js';
import type {
  Patient,
  Token,
  PatientBill,
  Prescription,
  LabTestOrder,
  MedicineStock,
  StaffUser,
  StaffAttendance,
  HomeNursingBooking,
  SavedDocument,
  HospitalSettings,
} from '../types';

export const SUPABASE_PROJECT_ID = 'obzawkaewmeflpojtcml';
export const SUPABASE_URL = `https://${SUPABASE_PROJECT_ID}.supabase.co`;
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_x7QjnbYHCjewn23zxlzjBA_u3EWuZ94';

// Initialize Supabase Client with fail-safe defaults
export const supabase = createClient(
  (import.meta as any).env?.VITE_SUPABASE_URL || SUPABASE_URL,
  (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || SUPABASE_PUBLISHABLE_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  }
);

/**
 * Universal Form Submissions Logger
 * Saves a copy of any form submission to Supabase 'form_submissions' table.
 */
export async function logFormSubmissionToSupabase(
  formType: string,
  recordId: string,
  patientName?: string,
  summary?: string,
  payload?: any
): Promise<{ success: boolean; error?: any }> {
  try {
    const entry = {
      id: `FS-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      form_type: formType,
      record_id: recordId,
      patient_name: patientName || '',
      summary: summary || '',
      submitted_at: new Date().toISOString(),
      payload: payload || {},
    };

    const { error } = await supabase.from('form_submissions').upsert(entry);
    if (error) {
      // Table might not exist yet if user hasn't run the SQL script
      console.warn(`[Supabase] Note on form_submissions: ${error.message}`);
      return { success: false, error };
    }
    return { success: true };
  } catch (err) {
    console.warn('[Supabase] form_submissions catch:', err);
    return { success: false, error: err };
  }
}

/**
 * Save Patient registration / update to Supabase 'patients' table
 */
export async function savePatientToSupabase(patient: Patient): Promise<{ success: boolean; error?: any }> {
  try {
    const row = {
      id: patient.id,
      mr_number: patient.mrNumber || patient.id,
      name: patient.name,
      father_name: patient.fatherName || '',
      gender: patient.gender || '',
      age: String(patient.age || ''),
      phone: patient.phone || '',
      cnic: patient.cnic || '',
      blood_group: patient.bloodGroup || '',
      pin: patient.pin || '',
      allergies: patient.allergies || '',
      medical_conditions: patient.medicalConditions || '',
      registered_at: patient.registeredAt || new Date().toISOString(),
      data: patient,
    };

    const { error } = await supabase.from('patients').upsert(row);
    if (error) {
      console.warn(`[Supabase] savePatientToSupabase: ${error.message}`);
      // Log to form submissions backup
      await logFormSubmissionToSupabase('patient_registration', patient.id, patient.name, `Registered patient ${patient.name}`, patient);
      return { success: false, error };
    }

    console.info(`[Supabase] Patient ${patient.name} (${patient.id}) successfully saved to Supabase.`);
    await logFormSubmissionToSupabase('patient_registration', patient.id, patient.name, `Registered patient ${patient.name}`, patient);
    return { success: true };
  } catch (err) {
    console.error('[Supabase] Error saving patient:', err);
    return { success: false, error: err };
  }
}

/**
 * Save OPD / Doctor Token to Supabase 'tokens' table
 */
export async function saveTokenToSupabase(token: Token): Promise<{ success: boolean; error?: any }> {
  try {
    const row = {
      id: token.id,
      token_number: token.tokenNumber,
      patient_id: token.patientId,
      patient_name: token.patientName,
      patient_phone: token.patientPhone || '',
      doctor_id: token.doctorId,
      doctor_name: token.doctorName,
      department: token.department,
      room_no: token.roomNo,
      queue_status: token.queueStatus,
      consultation_fee: token.consultationFee,
      discount: token.discount,
      net_fee: token.netFee,
      is_paid: token.isPaid,
      notes: token.notes || '',
      created_at: token.createdAt,
      data: token,
    };

    const { error } = await supabase.from('tokens').upsert(row);
    if (error) {
      console.warn(`[Supabase] saveTokenToSupabase: ${error.message}`);
      await logFormSubmissionToSupabase('token_generated', token.id, token.patientName, `Token ${token.tokenNumber} for ${token.doctorName}`, token);
      return { success: false, error };
    }

    console.info(`[Supabase] Token ${token.tokenNumber} (${token.id}) saved to Supabase.`);
    await logFormSubmissionToSupabase('token_generated', token.id, token.patientName, `Token ${token.tokenNumber} for ${token.doctorName}`, token);
    return { success: true };
  } catch (err) {
    console.error('[Supabase] Error saving token:', err);
    return { success: false, error: err };
  }
}

/**
 * Save Patient Bill / Invoice to Supabase 'bills' table
 */
export async function saveBillToSupabase(bill: PatientBill): Promise<{ success: boolean; error?: any }> {
  try {
    const row = {
      id: bill.id,
      invoice_no: bill.invoiceNo || bill.billNumber,
      receipt_no: bill.receiptNo || '',
      bill_number: bill.billNumber,
      patient_id: bill.patientId,
      patient_name: bill.patientName,
      father_name: bill.fatherName || '',
      patient_phone: bill.patientPhone || '',
      patient_age: String(bill.patientAge || ''),
      patient_gender: bill.patientGender || '',
      service_name: bill.serviceName || '',
      service_period: bill.servicePeriod || '',
      description: bill.serviceDescription || '',
      payment_mode: bill.paymentMode,
      subtotal: bill.subtotal,
      discount: bill.discount,
      grand_total: bill.grandTotal,
      amount_paid: bill.amountPaid,
      balance_due: bill.balanceDue,
      amount_in_words: bill.amountInWords || '',
      items: bill.items,
      date: bill.date,
      created_at: bill.createdAt || new Date().toISOString(),
      data: bill,
    };

    const { error } = await supabase.from('bills').upsert(row);
    if (error) {
      console.warn(`[Supabase] saveBillToSupabase: ${error.message}`);
      await logFormSubmissionToSupabase('bill_invoice', bill.id, bill.patientName, `Bill ${bill.invoiceNo || bill.billNumber} total Rs. ${bill.grandTotal}`, bill);
      return { success: false, error };
    }

    console.info(`[Supabase] Bill ${bill.invoiceNo || bill.billNumber} saved to Supabase.`);
    await logFormSubmissionToSupabase('bill_invoice', bill.id, bill.patientName, `Bill ${bill.invoiceNo || bill.billNumber} total Rs. ${bill.grandTotal}`, bill);
    return { success: true };
  } catch (err) {
    console.error('[Supabase] Error saving bill:', err);
    return { success: false, error: err };
  }
}

/**
 * Save Doctor Prescription to Supabase 'prescriptions' table
 */
export async function savePrescriptionToSupabase(rx: Prescription): Promise<{ success: boolean; error?: any }> {
  try {
    const row = {
      id: rx.id,
      token_id: rx.tokenId || '',
      patient_id: rx.patientId,
      patient_name: rx.patientName,
      doctor_id: rx.doctorId,
      doctor_name: rx.doctorName,
      doctor_specialty: rx.doctorSpecialty || '',
      date: rx.date,
      chief_complaints: rx.chiefComplaints || '',
      diagnosis: rx.diagnosis,
      vitals: rx.vitals || {},
      medicines: rx.medicines || [],
      lab_orders: rx.labOrders || [],
      special_instructions: rx.specialInstructions || '',
      follow_up_date: rx.followUpDate || '',
      status: rx.status,
      created_at: rx.date || new Date().toISOString(),
      data: rx,
    };

    const { error } = await supabase.from('prescriptions').upsert(row);
    if (error) {
      console.warn(`[Supabase] savePrescriptionToSupabase: ${error.message}`);
      await logFormSubmissionToSupabase('prescription', rx.id, rx.patientName, `Prescription by ${rx.doctorName} for ${rx.patientName}`, rx);
      return { success: false, error };
    }

    console.info(`[Supabase] Prescription ${rx.id} saved to Supabase.`);
    await logFormSubmissionToSupabase('prescription', rx.id, rx.patientName, `Prescription by ${rx.doctorName} for ${rx.patientName}`, rx);
    return { success: true };
  } catch (err) {
    console.error('[Supabase] Error saving prescription:', err);
    return { success: false, error: err };
  }
}

/**
 * Save Lab Test Order to Supabase 'lab_orders' table
 */
export async function saveLabOrderToSupabase(labOrder: LabTestOrder): Promise<{ success: boolean; error?: any }> {
  try {
    const row = {
      id: labOrder.id,
      prescription_id: labOrder.prescriptionId || '',
      patient_id: labOrder.patientId,
      patient_name: labOrder.patientName,
      doctor_name: labOrder.doctorName,
      test_name: labOrder.testName,
      category: labOrder.category,
      status: labOrder.status,
      result_summary: labOrder.resultSummary || '',
      technician_name: labOrder.technicianName || '',
      detailed_results: labOrder.detailedResults || [],
      ordered_at: labOrder.orderedAt,
      completed_at: labOrder.completedAt || null,
      data: labOrder,
    };

    const { error } = await supabase.from('lab_orders').upsert(row);
    if (error) {
      console.warn(`[Supabase] saveLabOrderToSupabase: ${error.message}`);
      await logFormSubmissionToSupabase('lab_order', labOrder.id, labOrder.patientName, `Lab order ${labOrder.testName} (${labOrder.status})`, labOrder);
      return { success: false, error };
    }

    console.info(`[Supabase] Lab order ${labOrder.id} saved to Supabase.`);
    await logFormSubmissionToSupabase('lab_order', labOrder.id, labOrder.patientName, `Lab order ${labOrder.testName} (${labOrder.status})`, labOrder);
    return { success: true };
  } catch (err) {
    console.error('[Supabase] Error saving lab order:', err);
    return { success: false, error: err };
  }
}

/**
 * Save Medicine to Supabase 'medicines' table
 */
export async function saveMedicineToSupabase(med: MedicineStock): Promise<{ success: boolean; error?: any }> {
  try {
    const row = {
      id: med.id,
      s_no: med.sNo || 0,
      name: med.name,
      salt: med.salt || '',
      category: med.category || '',
      quantity: med.quantity,
      unit_price: med.unitPrice || 0,
      batch_no: med.batchNo || '',
      issue_date: med.issueDate || '',
      expiry_date: med.expiryDate || '',
      remarks: med.remarks || '',
      data: med,
    };

    const { error } = await supabase.from('medicines').upsert(row);
    if (error) {
      console.warn(`[Supabase] saveMedicineToSupabase: ${error.message}`);
      await logFormSubmissionToSupabase('medicine_stock', med.id, '', `Medicine ${med.name} stock ${med.quantity}`, med);
      return { success: false, error };
    }

    console.info(`[Supabase] Medicine ${med.name} saved to Supabase.`);
    return { success: true };
  } catch (err) {
    console.error('[Supabase] Error saving medicine:', err);
    return { success: false, error: err };
  }
}

/**
 * Save Staff member to Supabase 'staff' table
 */
export async function saveStaffToSupabase(staff: StaffUser): Promise<{ success: boolean; error?: any }> {
  try {
    const row = {
      id: staff.id,
      name: staff.name,
      username: staff.username,
      role: staff.role,
      department: staff.department || '',
      specialty: staff.specialty || '',
      phone: staff.phone || '',
      email: staff.email || '',
      data: staff,
    };

    const { error } = await supabase.from('staff').upsert(row);
    if (error) {
      console.warn(`[Supabase] saveStaffToSupabase: ${error.message}`);
      await logFormSubmissionToSupabase('staff_member', staff.id, staff.name, `Staff ${staff.name} (${staff.role})`, staff);
      return { success: false, error };
    }

    console.info(`[Supabase] Staff ${staff.name} saved to Supabase.`);
    return { success: true };
  } catch (err) {
    console.error('[Supabase] Error saving staff:', err);
    return { success: false, error: err };
  }
}

/**
 * Save Attendance record to Supabase 'attendance' table
 */
export async function saveAttendanceToSupabase(att: StaffAttendance): Promise<{ success: boolean; error?: any }> {
  try {
    const row = {
      id: att.id,
      staff_id: att.staffId,
      staff_name: att.staffName,
      role: att.role,
      date: att.date,
      clock_in_time: att.clockInTime || '',
      clock_out_time: att.clockOutTime || '',
      status: att.status,
      data: att,
    };

    const { error } = await supabase.from('attendance').upsert(row);
    if (error) {
      console.warn(`[Supabase] saveAttendanceToSupabase: ${error.message}`);
      return { success: false, error };
    }
    return { success: true };
  } catch (err) {
    console.error('[Supabase] Error saving attendance:', err);
    return { success: false, error: err };
  }
}

/**
 * Save Home Nursing booking to Supabase 'home_nursing' table
 */
export async function saveHomeNursingToSupabase(booking: HomeNursingBooking): Promise<{ success: boolean; error?: any }> {
  try {
    const row = {
      id: booking.id,
      patient_name: booking.patientName,
      phone: booking.phone || '',
      service_type: booking.serviceType,
      address: booking.address,
      preferred_date: booking.preferredDate,
      preferred_time: booking.preferredTime,
      fee: booking.fee || 0,
      status: booking.status,
      assigned_nurse: booking.assignedNurse || '',
      notes: booking.notes || '',
      created_at: booking.createdAt,
      data: booking,
    };

    const { error } = await supabase.from('home_nursing').upsert(row);
    if (error) {
      console.warn(`[Supabase] saveHomeNursingToSupabase: ${error.message}`);
      await logFormSubmissionToSupabase('home_nursing', booking.id, booking.patientName, `Home Nursing for ${booking.patientName}`, booking);
      return { success: false, error };
    }

    console.info(`[Supabase] Home nursing ${booking.id} saved to Supabase.`);
    return { success: true };
  } catch (err) {
    console.error('[Supabase] Error saving home nursing booking:', err);
    return { success: false, error: err };
  }
}

/**
 * Save Saved Document (PDF Vault) to Supabase 'saved_documents' table
 */
export async function saveSavedDocumentToSupabase(doc: SavedDocument): Promise<{ success: boolean; error?: any }> {
  try {
    const row = {
      id: doc.id,
      title: doc.title,
      category: doc.category,
      date: doc.date,
      doctor_name: doc.doctorName || '',
      patient_name: doc.patientName || '',
      saved_by: doc.savedBy,
      file_size: doc.fileSize || '',
      summary_text: doc.summaryText || '',
      data: doc,
    };

    const { error } = await supabase.from('saved_documents').upsert(row);
    if (error) {
      console.warn(`[Supabase] saveSavedDocumentToSupabase: ${error.message}`);
      return { success: false, error };
    }
    return { success: true };
  } catch (err) {
    console.error('[Supabase] Error saving saved document:', err);
    return { success: false, error: err };
  }
}

/**
 * Save Hospital Settings to Supabase 'hospital_settings' / 'hospital_store'
 */
export async function saveSettingsToSupabase(settings: HospitalSettings): Promise<{ success: boolean; error?: any }> {
  try {
    const { error } = await supabase.from('form_submissions').upsert({
      id: 'settings_current',
      form_type: 'hospital_settings',
      record_id: 'current',
      summary: 'Updated Hospital Configuration',
      submitted_at: new Date().toISOString(),
      payload: settings,
    });
    if (error) {
      console.warn(`[Supabase] saveSettingsToSupabase: ${error.message}`);
      return { success: false, error };
    }
    return { success: true };
  } catch (err) {
    return { success: false, error: err };
  }
}

/**
 * Comprehensive Connection Test
 * Checks whether the Supabase Project is reachable and which tables are ready.
 */
export async function testSupabaseConnection(): Promise<{
  connected: boolean;
  success: boolean;
  message: string;
  projectId: string;
  url: string;
  latencyMs: number;
  tables: Record<string, { exists: boolean; error?: string }>;
}> {
  const startTime = Date.now();
  const tables = ['patients', 'tokens', 'bills', 'prescriptions', 'lab_orders', 'attendance', 'medicines', 'home_nursing', 'staff', 'saved_documents', 'form_submissions'];
  const tableResults: Record<string, { exists: boolean; error?: string }> = {};

  let connected = false;

  for (const table of tables) {
    try {
      const res = await supabase.from(table).select('id').limit(1);
      if (res.error) {
        tableResults[table] = {
          exists: false,
          error: res.error.message,
        };
        // If the error is PGRST205 (relation does not exist), the endpoint is still connected!
        if (res.error.code === 'PGRST205' || res.status === 404 || res.status === 200 || res.status === 406) {
          connected = true;
        }
      } else {
        connected = true;
        tableResults[table] = {
          exists: true,
        };
      }
    } catch (err: any) {
      tableResults[table] = {
        exists: false,
        error: err?.message || 'Network error',
      };
    }
  }

  const latencyMs = Date.now() - startTime;
  const existingCount = Object.values(tableResults).filter((t) => t.exists).length;
  const message = connected
    ? existingCount > 0
      ? `Connected to Supabase (${existingCount}/${tables.length} tables active, ${latencyMs}ms)`
      : `Connected to Supabase endpoint (${latencyMs}ms). Tables need to be initialized via SQL schema.`
    : `Could not reach Supabase endpoint at ${SUPABASE_URL}.`;

  return {
    connected,
    success: connected,
    message,
    projectId: SUPABASE_PROJECT_ID,
    url: SUPABASE_URL,
    latencyMs,
    tables: tableResults,
  };
}

/**
 * Sync ALL existing application data from the local store to Supabase backend tables.
 */
export async function syncAllStoreDataToSupabase(storeData: {
  patients: Patient[];
  tokens: Token[];
  bills: PatientBill[];
  prescriptions: Prescription[];
  labOrders: LabTestOrder[];
  medicines: MedicineStock[];
  staff: StaffUser[];
  attendance: StaffAttendance[];
  homeNursing: HomeNursingBooking[];
  savedDocuments: SavedDocument[];
}): Promise<{
  success: boolean;
  synced: {
    patients: number;
    tokens: number;
    bills: number;
    prescriptions: number;
    labOrders: number;
    medicines: number;
    staff: number;
    attendance: number;
    homeNursing: number;
    savedDocuments: number;
  };
  errors: string[];
}> {
  const errors: string[] = [];
  const counts = {
    patients: 0,
    tokens: 0,
    bills: 0,
    prescriptions: 0,
    labOrders: 0,
    medicines: 0,
    staff: 0,
    attendance: 0,
    homeNursing: 0,
    savedDocuments: 0,
  };

  // Patients
  for (const p of storeData.patients) {
    const res = await savePatientToSupabase(p);
    if (res.success) counts.patients++;
    else if (res.error && !errors.includes(res.error.message)) errors.push(`Patients: ${res.error.message}`);
  }

  // Tokens
  for (const t of storeData.tokens) {
    const res = await saveTokenToSupabase(t);
    if (res.success) counts.tokens++;
    else if (res.error && !errors.includes(res.error.message)) errors.push(`Tokens: ${res.error.message}`);
  }

  // Bills
  for (const b of storeData.bills) {
    const res = await saveBillToSupabase(b);
    if (res.success) counts.bills++;
    else if (res.error && !errors.includes(res.error.message)) errors.push(`Bills: ${res.error.message}`);
  }

  // Prescriptions
  for (const rx of storeData.prescriptions) {
    const res = await savePrescriptionToSupabase(rx);
    if (res.success) counts.prescriptions++;
    else if (res.error && !errors.includes(res.error.message)) errors.push(`Prescriptions: ${res.error.message}`);
  }

  // Lab Orders
  for (const lo of storeData.labOrders) {
    const res = await saveLabOrderToSupabase(lo);
    if (res.success) counts.labOrders++;
    else if (res.error && !errors.includes(res.error.message)) errors.push(`Lab Orders: ${res.error.message}`);
  }

  // Medicines
  for (const med of storeData.medicines) {
    const res = await saveMedicineToSupabase(med);
    if (res.success) counts.medicines++;
    else if (res.error && !errors.includes(res.error.message)) errors.push(`Medicines: ${res.error.message}`);
  }

  // Staff
  for (const s of storeData.staff) {
    const res = await saveStaffToSupabase(s);
    if (res.success) counts.staff++;
    else if (res.error && !errors.includes(res.error.message)) errors.push(`Staff: ${res.error.message}`);
  }

  // Attendance
  for (const att of storeData.attendance) {
    const res = await saveAttendanceToSupabase(att);
    if (res.success) counts.attendance++;
    else if (res.error && !errors.includes(res.error.message)) errors.push(`Attendance: ${res.error.message}`);
  }

  // Home Nursing
  for (const hn of storeData.homeNursing) {
    const res = await saveHomeNursingToSupabase(hn);
    if (res.success) counts.homeNursing++;
    else if (res.error && !errors.includes(res.error.message)) errors.push(`Home Nursing: ${res.error.message}`);
  }

  // Saved Documents
  for (const doc of storeData.savedDocuments) {
    const res = await saveSavedDocumentToSupabase(doc);
    if (res.success) counts.savedDocuments++;
    else if (res.error && !errors.includes(res.error.message)) errors.push(`Saved Docs: ${res.error.message}`);
  }

  return { success: errors.length === 0, synced: counts, errors };
}

/**
 * Ready-to-run PostgreSQL SQL schema script for Supabase SQL Editor
 */
export const SUPABASE_SETUP_SQL = `-- ==============================================================
-- AL-SHAAFI HEALTH CARE (AHC) SUPABASE DATABASE SCHEMA
-- Project ID: obzawkaewmeflpojtcml
-- Run this in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/obzawkaewmeflpojtcml/sql/new
-- ==============================================================

-- 1. Patients Table
CREATE TABLE IF NOT EXISTS public.patients (
    id TEXT PRIMARY KEY,
    mr_number TEXT,
    name TEXT NOT NULL,
    father_name TEXT,
    gender TEXT,
    age TEXT,
    phone TEXT,
    cnic TEXT,
    address TEXT,
    blood_group TEXT,
    pin TEXT,
    notes TEXT,
    registered_at TIMESTAMPTZ DEFAULT NOW(),
    data JSONB
);

-- 2. Tokens Table
CREATE TABLE IF NOT EXISTS public.tokens (
    id TEXT PRIMARY KEY,
    token_number TEXT NOT NULL,
    patient_id TEXT,
    patient_name TEXT,
    patient_phone TEXT,
    doctor_id TEXT,
    doctor_name TEXT,
    department TEXT,
    room_no TEXT,
    queue_status TEXT DEFAULT 'waiting',
    consultation_fee NUMERIC DEFAULT 0,
    discount NUMERIC DEFAULT 0,
    net_fee NUMERIC DEFAULT 0,
    is_paid BOOLEAN DEFAULT true,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    data JSONB
);

-- 3. Bills / Invoices Table
CREATE TABLE IF NOT EXISTS public.bills (
    id TEXT PRIMARY KEY,
    invoice_no TEXT,
    receipt_no TEXT,
    bill_number TEXT,
    patient_id TEXT,
    patient_name TEXT,
    father_name TEXT,
    patient_phone TEXT,
    patient_age TEXT,
    patient_gender TEXT,
    service_name TEXT,
    service_period TEXT,
    description TEXT,
    payment_mode TEXT,
    subtotal NUMERIC DEFAULT 0,
    discount NUMERIC DEFAULT 0,
    grand_total NUMERIC DEFAULT 0,
    amount_paid NUMERIC DEFAULT 0,
    balance_due NUMERIC DEFAULT 0,
    amount_in_words TEXT,
    items JSONB,
    date TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    data JSONB
);

-- 4. Prescriptions Table
CREATE TABLE IF NOT EXISTS public.prescriptions (
    id TEXT PRIMARY KEY,
    token_id TEXT,
    patient_id TEXT,
    patient_name TEXT,
    patient_age TEXT,
    patient_gender TEXT,
    doctor_id TEXT,
    doctor_name TEXT,
    doctor_specialty TEXT,
    diagnosis TEXT,
    vitals JSONB,
    medicines JSONB,
    lab_orders JSONB,
    notes TEXT,
    follow_up_date TEXT,
    status TEXT DEFAULT 'approved',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    data JSONB
);

-- 5. Lab Orders Table
CREATE TABLE IF NOT EXISTS public.lab_orders (
    id TEXT PRIMARY KEY,
    prescription_id TEXT,
    patient_id TEXT,
    patient_name TEXT,
    doctor_name TEXT,
    test_name TEXT,
    category TEXT,
    status TEXT DEFAULT 'pending',
    result_summary TEXT,
    technician_name TEXT,
    detailed_results JSONB,
    ordered_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    data JSONB
);

-- 6. Medicines / Pharmacy Stock Table
CREATE TABLE IF NOT EXISTS public.medicines (
    id TEXT PRIMARY KEY,
    s_no INT,
    name TEXT NOT NULL,
    category TEXT,
    type TEXT,
    dosage TEXT,
    quantity NUMERIC DEFAULT 0,
    unit_price NUMERIC DEFAULT 0,
    expiry_date TEXT,
    batch_no TEXT,
    low_stock_threshold NUMERIC DEFAULT 10,
    data JSONB
);

-- 7. Staff Members Table
CREATE TABLE IF NOT EXISTS public.staff (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    username TEXT UNIQUE,
    role TEXT,
    department TEXT,
    specialty TEXT,
    phone TEXT,
    email TEXT,
    shift TEXT,
    salary NUMERIC DEFAULT 0,
    data JSONB
);

-- 8. Staff Attendance Table
CREATE TABLE IF NOT EXISTS public.attendance (
    id TEXT PRIMARY KEY,
    staff_id TEXT,
    staff_name TEXT,
    role TEXT,
    date TEXT,
    clock_in_time TEXT,
    clock_out_time TEXT,
    status TEXT,
    data JSONB
);

-- 9. Home Nursing Bookings Table
CREATE TABLE IF NOT EXISTS public.home_nursing (
    id TEXT PRIMARY KEY,
    patient_name TEXT NOT NULL,
    patient_phone TEXT,
    service_type TEXT,
    shift TEXT,
    address TEXT,
    start_date TEXT,
    days_duration NUMERIC DEFAULT 1,
    total_charges NUMERIC DEFAULT 0,
    status TEXT DEFAULT 'pending',
    assigned_nurse TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    data JSONB
);

-- 10. Saved Documents / PDF Archive Table
CREATE TABLE IF NOT EXISTS public.saved_documents (
    id TEXT PRIMARY KEY,
    title TEXT,
    type TEXT,
    date TEXT,
    doctor_name TEXT,
    patient_name TEXT,
    patient_id TEXT,
    data JSONB
);

-- 11. General Form Submissions Table (Audit log for all web site forms)
CREATE TABLE IF NOT EXISTS public.form_submissions (
    id TEXT PRIMARY KEY,
    form_type TEXT NOT NULL,
    record_id TEXT,
    patient_name TEXT,
    summary TEXT,
    submitted_at TIMESTAMPTZ DEFAULT NOW(),
    payload JSONB
);

-- Enable Row Level Security (RLS) on all tables
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lab_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medicines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.home_nursing ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.form_submissions ENABLE ROW LEVEL SECURITY;

-- Allow anon public read/write access via the publishable key
DO $$
DECLARE
    tbl text;
BEGIN
    FOR tbl IN 
        SELECT tablename FROM pg_tables 
        WHERE schemaname = 'public' 
        AND tablename IN ('patients', 'tokens', 'bills', 'prescriptions', 'lab_orders', 'medicines', 'staff', 'attendance', 'home_nursing', 'saved_documents', 'form_submissions')
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS "Public access policy" ON public.%I', tbl);
        EXECUTE format('CREATE POLICY "Public access policy" ON public.%I FOR ALL TO anon, authenticated USING (true) WITH CHECK (true)', tbl);
    END LOOP;
END $$;
`;
