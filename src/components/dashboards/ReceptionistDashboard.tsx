import React, { useState, useEffect } from 'react';
import { StaffUser, Patient, Token, HomeNursingBooking, Prescription, PatientBill, BillItem } from '../../types';
import { store, deduplicateById } from '../../services/store';
import { AttendanceWidget } from '../common/AttendanceWidget';
import { QRScannerModal } from '../reception/QRScannerModal';
import { PrintModal } from '../common/PrintModal';
import { SavedDocumentsArchive } from '../common/SavedDocumentsArchive';
import { ProfilePhotoModal } from '../common/ProfilePhotoModal';
import { QueueTrackerComponent } from '../queue/QueueTrackerComponent';
import { compressImageFile } from '../../services/firebase';
import {
  UserPlus,
  Search,
  Ticket,
  Users,
  Tv,
  DollarSign,
  Calendar as CalendarIcon,
  Home,
  QrCode,
  Printer,
  CheckCircle,
  Clock,
  ChevronRight,
  ShieldAlert,
  UserCheck,
  FileText,
  FileCheck,
  Camera,
  Upload,
  Receipt,
  Plus,
  Trash2,
  CreditCard,
  Edit2,
  FlaskConical,
  Banknote,
  LogOut,
} from 'lucide-react';
import { formatBillDate, formatBillTime } from '../../services/billingUtils';

interface ReceptionistDashboardProps {
  currentUser: StaffUser;
  onLogout?: () => void;
}

export const ReceptionistDashboard: React.FC<ReceptionistDashboardProps> = ({ currentUser, onLogout }) => {
  const [activeTab, setActiveTab] = useState<
    'register' | 'tokens' | 'billing' | 'directory' | 'queue' | 'prescriptions' | 'lobby' | 'finance' | 'nursing' | 'saved_documents'
  >('tokens');

  const [patients, setPatients] = useState<Patient[]>([]);
  const [tokens, setTokens] = useState<Token[]>([]);
  const [staff, setStaff] = useState<StaffUser[]>([]);
  const [nursingBookings, setNursingBookings] = useState<HomeNursingBooking[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [bills, setBills] = useState<PatientBill[]>([]);

  const [showQRScanner, setShowQRScanner] = useState(false);
  const [selectedPrintToken, setSelectedPrintToken] = useState<Token | null>(null);
  const [printPrescription, setPrintPrescription] = useState<Prescription | null>(null);
  const [prescriptionPatient, setPrescriptionPatient] = useState<Patient | null>(null);
  const [selectedPrintBill, setSelectedPrintBill] = useState<PatientBill | null>(null);

  const [selectedPatientForPhoto, setSelectedPatientForPhoto] = useState<Patient | null>(null);

  // New Patient Registration Form State
  const [newPatient, setNewPatient] = useState({
    name: '',
    phone: '',
    cnic: '',
    registrationDate: new Date().toISOString().split('T')[0],
    dob: '',
    age: '',
    gender: 'Male' as Patient['gender'],
    bloodGroup: 'O+' as Patient['bloodGroup'],
    allergies: '',
    medicalConditions: '',
    pin: Math.floor(1000 + Math.random() * 9000).toString(),
    photoUrl: '',
  });

  const handleDobChange = (dob: string) => {
    if (dob) {
      const birth = new Date(dob);
      const today = new Date();
      let calculatedAge = today.getFullYear() - birth.getFullYear();
      const m = today.getMonth() - birth.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
        calculatedAge--;
      }
      setNewPatient((prev) => ({
        ...prev,
        dob,
        age: String(Math.max(0, calculatedAge)),
      }));
    } else {
      setNewPatient((prev) => ({ ...prev, dob }));
    }
  };

  const handlePatientPhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const dataUrl = await compressImageFile(file);
      setNewPatient((prev) => ({ ...prev, photoUrl: dataUrl }));
    }
  };

  // Token Generation Form State
  const [tokenForm, setTokenForm] = useState({
    patientId: '',
    doctorId: '',
    consultationFee: 2000,
    discount: 0,
    notes: '',
  });

  // Home Nursing Form State
  const [nursingForm, setNursingForm] = useState({
    patientName: '',
    phone: '',
    address: '',
    serviceType: 'Elderly Care & Daily Vitals',
    preferredDate: new Date().toISOString().split('T')[0],
    preferredTime: '10:00 AM',
    fee: 3000,
  });

  // Patient Billing Form State (Manual Date & Time - Auto-Pick Removed)
  const [billForm, setBillForm] = useState({
    patientId: '',
    doctorId: '',
    fatherName: '',
    billDate: '', // Manual Bill Date (e.g. YYYY-MM-DD)
    billTime: '', // Manual Bill Time (e.g. 10:30 AM or 14:30)
    serviceName: 'SpeeCh Therapy Sessions',
    servicePeriod: '12 Days',
    serviceDescription: 'SpeeCh Therapy Sessions provided to the patient for improved communication and speech development.',
    items: [
      {
        id: '1',
        description: 'SpeeCh Therapy Sessions',
        category: 'Procedure' as BillItem['category'],
        unitPrice: 1500,
        quantity: 12,
        total: 18000,
      },
    ] as BillItem[],
    discount: 0,
    tax: 0,
    amountPaid: 18000,
    paymentMode: 'Cash' as PatientBill['paymentMode'],
    paymentStatus: 'Paid' as PatientBill['paymentStatus'],
    notes: '',
  });

  // Edit Bill Modal State
  const [editingBill, setEditingBill] = useState<PatientBill | null>(null);
  const [editBillForm, setEditBillForm] = useState<{
    date: string;
    time: string;
    patientName: string;
    fatherName: string;
    serviceName: string;
    servicePeriod: string;
    serviceDescription: string;
    amountPaid: number;
    paymentMode: PatientBill['paymentMode'];
    paymentStatus: PatientBill['paymentStatus'];
    notes: string;
  }>({
    date: '',
    time: '',
    patientName: '',
    fatherName: '',
    serviceName: '',
    servicePeriod: '',
    serviceDescription: '',
    amountPaid: 0,
    paymentMode: 'Cash',
    paymentStatus: 'Paid',
    notes: '',
  });

  const handleAddBillItem = (preset?: {
    description: string;
    category: BillItem['category'];
    unitPrice: number;
    quantity?: number;
    serviceName?: string;
    servicePeriod?: string;
    serviceDescription?: string;
  }) => {
    const qty = preset?.quantity || 1;
    const price = preset ? preset.unitPrice : 0;
    const newItem: BillItem = {
      id: Date.now().toString() + Math.random().toString(36).substring(2, 5),
      description: preset ? preset.description : '',
      category: preset ? preset.category : 'Other',
      unitPrice: price,
      quantity: qty,
      total: price * qty,
    };
    setBillForm((prev) => {
      const updatedItems = [...prev.items, newItem];
      const subtotal = updatedItems.reduce((s, i) => s + i.total, 0);
      const grandTotal = Math.max(0, subtotal - prev.discount + prev.tax);
      return {
        ...prev,
        serviceName: preset?.serviceName || prev.serviceName,
        servicePeriod: preset?.servicePeriod || prev.servicePeriod,
        serviceDescription: preset?.serviceDescription || prev.serviceDescription,
        items: updatedItems,
        amountPaid: grandTotal,
      };
    });
  };

  const handleRemoveBillItem = (id: string) => {
    setBillForm((prev) => {
      const updatedItems = prev.items.filter((i) => i.id !== id);
      const subtotal = updatedItems.reduce((s, i) => s + i.total, 0);
      const grandTotal = Math.max(0, subtotal - prev.discount + prev.tax);
      return {
        ...prev,
        items: updatedItems,
        amountPaid: grandTotal,
      };
    });
  };

  const handleUpdateBillItem = (id: string, field: keyof BillItem, value: any) => {
    setBillForm((prev) => {
      const updatedItems = prev.items.map((item) => {
        if (item.id === id) {
          const updated = { ...item, [field]: value };
          if (field === 'unitPrice' || field === 'quantity') {
            const price = field === 'unitPrice' ? Number(value) || 0 : item.unitPrice;
            const qty = field === 'quantity' ? Number(value) || 0 : item.quantity;
            updated.total = price * qty;
          }
          return updated;
        }
        return item;
      });

      const subtotal = updatedItems.reduce((s, i) => s + i.total, 0);
      const grandTotal = Math.max(0, subtotal - prev.discount + prev.tax);
      return {
        ...prev,
        items: updatedItems,
        amountPaid: grandTotal,
      };
    });
  };

  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const syncData = () => {
      setPatients(store.getPatients());
      setTokens(store.getTokens());
      setStaff(store.getStaff());
      setNursingBookings(store.getHomeNursing());
      setPrescriptions(store.getPrescriptions());
      setBills(store.getBills());
    };
    syncData();
    const unsubscribe = store.subscribe(syncData);

    const handleNewPatientShortcut = () => {
      setActiveTab('register');
    };

    const handleSearchPatientShortcut = (e: Event) => {
      const customEv = e as CustomEvent<{ query: string }>;
      if (customEv.detail?.query) {
        setActiveTab('directory');
        setSearchQuery(customEv.detail.query);
      }
    };

    const handleOpenQueueShortcut = () => {
      setActiveTab('queue');
    };

    window.addEventListener('ahc_action_new_patient', handleNewPatientShortcut);
    window.addEventListener('ahc_action_search_patient', handleSearchPatientShortcut);
    window.addEventListener('ahc_open_queue_tab', handleOpenQueueShortcut);

    return () => {
      unsubscribe();
      window.removeEventListener('ahc_action_new_patient', handleNewPatientShortcut);
      window.removeEventListener('ahc_action_search_patient', handleSearchPatientShortcut);
      window.removeEventListener('ahc_open_queue_tab', handleOpenQueueShortcut);
    };
  }, []);

  const doctorsList: StaffUser[] = deduplicateById<StaffUser>(staff.filter((s) => s.role === 'doctor'));

  // Handle Register Patient
  const handleRegisterPatient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPatient.name || !newPatient.phone) return;

    const registered = store.registerPatient({
      ...newPatient,
      dob: newPatient.dob || undefined,
      registeredAt: newPatient.registrationDate
        ? `${newPatient.registrationDate}T12:00:00`
        : new Date().toISOString(),
      registeredBy: currentUser.name,
    });

    // Auto select this patient for token generation
    setTokenForm((prev) => ({ ...prev, patientId: registered.id }));
    setNewPatient({
      name: '',
      phone: '',
      cnic: '',
      registrationDate: new Date().toISOString().split('T')[0],
      dob: '',
      age: '',
      gender: 'Male',
      bloodGroup: 'O+',
      allergies: '',
      medicalConditions: '',
      pin: Math.floor(1000 + Math.random() * 9000).toString(),
      photoUrl: '',
    });

    setActiveTab('tokens');
  };

  // Handle Issue Token
  const handleGenerateToken = (e: React.FormEvent) => {
    e.preventDefault();
    const patient = patients.find((p) => p.id === tokenForm.patientId);
    const doctor = doctorsList.find((d) => d.id === tokenForm.doctorId);

    if (!patient || !doctor) {
      alert('Please select a valid patient and doctor');
      return;
    }

    const roomNo = doctor.department === 'Pediatrics' ? 'Room 102' : 'Room 105';

    const newToken = store.generateToken({
      patientId: patient.id,
      patientName: patient.name,
      patientPhone: patient.phone,
      doctorId: doctor.id,
      doctorName: doctor.name,
      department: doctor.department || 'General Medicine',
      roomNo,
      consultationFee: tokenForm.consultationFee,
      discount: tokenForm.discount,
      notes: tokenForm.notes,
    });

    setSelectedPrintToken(newToken);
  };

  // Handle Generate Bill Submission (Manual Date & Time - Auto-Pick Removed)
  const handleGenerateBillSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const patient = patients.find((p) => p.id === billForm.patientId);
    if (!patient) {
      alert('Please select a valid patient from the dropdown list.');
      return;
    }
    if (!billForm.billDate.trim()) {
      alert('Please enter a manual Bill Date before generating the invoice (auto-pick has been removed).');
      return;
    }
    if (billForm.items.length === 0) {
      alert('Please add at least one item to the bill.');
      return;
    }

    const doctor = doctorsList.find((d) => d.id === billForm.doctorId);
    const subtotal = billForm.items.reduce((s, i) => s + (Number(i.total) || 0), 0);
    const grandTotal = Math.max(0, subtotal - Number(billForm.discount) + Number(billForm.tax));
    const amountPaid = Number(billForm.amountPaid) || 0;
    const balanceDue = Math.max(0, grandTotal - amountPaid);

    const newBill = store.createBill({
      patientId: patient.id,
      patientName: patient.name,
      fatherName: billForm.fatherName || patient.fatherName || '',
      patientPhone: patient.phone,
      patientAge: patient.age,
      patientGender: patient.gender,
      serviceName: billForm.serviceName || (billForm.items[0] ? billForm.items[0].description : 'SpeeCh Therapy Sessions'),
      servicePeriod: billForm.servicePeriod || '12 Days',
      serviceDescription: billForm.serviceDescription || '',
      doctorName: doctor ? doctor.name : undefined,
      department: doctor ? doctor.department : undefined,
      date: billForm.billDate.trim(),
      time: billForm.billTime.trim() || undefined,
      items: billForm.items,
      subtotal,
      discount: Number(billForm.discount) || 0,
      tax: Number(billForm.tax) || 0,
      grandTotal,
      amountPaid,
      balanceDue,
      paymentMode: billForm.paymentMode,
      paymentStatus: billForm.paymentStatus,
      generatedBy: currentUser.name,
      notes: billForm.notes,
    });

    // Automatically trigger PrintModal for instant printing / PDF export
    setSelectedPrintBill(newBill);

    // Reset bill form for next transaction (leaving manual date/time clean)
    setBillForm({
      patientId: '',
      doctorId: '',
      fatherName: '',
      billDate: '',
      billTime: '',
      serviceName: 'SpeeCh Therapy Sessions',
      servicePeriod: '12 Days',
      serviceDescription: 'SpeeCh Therapy Sessions provided to the patient for improved communication and speech development.',
      items: [
        {
          id: Date.now().toString(),
          description: 'SpeeCh Therapy Sessions',
          category: 'Procedure',
          unitPrice: 1500,
          quantity: 12,
          total: 18000,
        },
      ],
      discount: 0,
      tax: 0,
      amountPaid: 18000,
      paymentMode: 'Cash',
      paymentStatus: 'Paid',
      notes: '',
    });
  };

  // Edit Bill Handlers (Allows editing manual date, time, and particulars)
  const handleStartEditBill = (b: PatientBill) => {
    setEditingBill(b);
    setEditBillForm({
      date: b.date || '',
      time: b.time || '',
      patientName: b.patientName || '',
      fatherName: b.fatherName || '',
      serviceName: b.serviceName || '',
      servicePeriod: b.servicePeriod || '',
      serviceDescription: b.serviceDescription || '',
      amountPaid: b.amountPaid,
      paymentMode: b.paymentMode,
      paymentStatus: b.paymentStatus,
      notes: b.notes || '',
    });
  };

  const handleSaveEditedBill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBill) return;
    if (!editBillForm.date.trim()) {
      alert('Please enter a valid manual Bill Date.');
      return;
    }
    const updated = store.updateBill({
      ...editingBill,
      date: editBillForm.date.trim(),
      time: editBillForm.time.trim() || undefined,
      patientName: editBillForm.patientName.trim(),
      fatherName: editBillForm.fatherName.trim(),
      serviceName: editBillForm.serviceName.trim(),
      servicePeriod: editBillForm.servicePeriod.trim(),
      serviceDescription: editBillForm.serviceDescription.trim(),
      amountPaid: Number(editBillForm.amountPaid) || 0,
      balanceDue: Math.max(0, editingBill.grandTotal - (Number(editBillForm.amountPaid) || 0)),
      paymentMode: editBillForm.paymentMode,
      paymentStatus: editBillForm.paymentStatus,
      notes: editBillForm.notes.trim(),
    });
    setEditingBill(null);
    store.addToast('Bill Updated', `Invoice ${updated.billNumber} manual date & time updated`, 'success', 'Billing');
  };

  // Handle Book Home Nursing
  const handleBookHomeNursing = (e: React.FormEvent) => {
    e.preventDefault();
    store.createHomeNursing(nursingForm);
    setNursingForm({
      patientName: '',
      phone: '',
      address: '',
      serviceType: 'Elderly Care & Daily Vitals',
      preferredDate: new Date().toISOString().split('T')[0],
      preferredTime: '10:00 AM',
      fee: 3000,
    });
  };

  const filteredPatients = patients.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.phone.includes(searchQuery)
  );

  const financials = store.getRealtimeFinancials();
  const todayRevenue = financials.todayEarnings;

  return (
    <div className="space-y-6">
      {/* Attendance Bar */}
      <AttendanceWidget currentUser={currentUser} />

      {/* Clinical KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-4 sm:p-5 rounded-2xl shadow-xs border border-slate-200/90 flex justify-between items-center gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider truncate">Daily Footfall</p>
            <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{patients.length}</h3>
          </div>
          <div className="w-10 h-10 sm:w-11 sm:h-11 bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/60 rounded-xl flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl shadow-xs border border-slate-200/90 flex justify-between items-center gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider truncate">Active Queue</p>
            <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
              {tokens.filter((t) => t.queueStatus === 'waiting' || t.queueStatus === 'in_consultation').length}
            </h3>
          </div>
          <div className="w-10 h-10 sm:w-11 sm:h-11 bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/60 rounded-xl flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl shadow-xs border border-slate-200/90 flex justify-between items-center gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider truncate">Lab Pending</p>
            <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
              {store.getLabOrders().filter((l) => l.status === 'pending').length}
            </h3>
          </div>
          <div className="w-10 h-10 sm:w-11 sm:h-11 bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200/70 dark:border-teal-800/60 rounded-xl flex items-center justify-center shrink-0">
            <FlaskConical className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl shadow-xs border border-slate-200/90 flex justify-between items-center gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider truncate">Daily Revenue</p>
            <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1 truncate tabular-nums">
              Rs. {todayRevenue.toLocaleString()}
            </h3>
          </div>
          <div className="w-10 h-10 sm:w-11 sm:h-11 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60 rounded-xl flex items-center justify-center shrink-0">
            <Banknote className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Reception Action Tabs */}
      <div className="bg-white rounded-2xl p-2 sm:p-2.5 shadow-xs border border-slate-200/90 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
          <button
            onClick={() => setActiveTab('tokens')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'tokens'
                ? 'bg-teal-700 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Ticket className="w-4 h-4 shrink-0" />
            Issue Token
          </button>

          <button
            onClick={() => setActiveTab('register')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'register'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <UserPlus className="w-4 h-4 shrink-0" />
            New Patient
          </button>

          <button
            onClick={() => setActiveTab('billing')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'billing'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'text-slate-700 hover:bg-rose-50 hover:text-rose-700 font-extrabold'
            }`}
          >
            <Receipt className={`w-4 h-4 shrink-0 ${activeTab === 'billing' ? 'text-white' : 'text-rose-500'}`} />
            Generate Bill ({bills.length})
          </button>

          <button
            onClick={() => setActiveTab('directory')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'directory'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Users className="w-4 h-4 shrink-0" />
            Directory ({patients.length})
          </button>

          <button
            onClick={() => setActiveTab('queue')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'queue'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Clock className="w-4 h-4 shrink-0" />
            Queue Tracker ({tokens.filter((t) => t.queueStatus === 'waiting').length})
          </button>

          <button
            onClick={() => setActiveTab('prescriptions')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'prescriptions'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <FileText className={`w-4 h-4 shrink-0 ${activeTab === 'prescriptions' ? 'text-white' : 'text-emerald-500'}`} />
            Prescriptions & Printing ({prescriptions.length})
          </button>

          <button
            onClick={() => setActiveTab('lobby')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'lobby'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Tv className="w-4 h-4 shrink-0" />
            Lobby Display
          </button>

          <button
            onClick={() => setActiveTab('finance')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'finance'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <DollarSign className="w-4 h-4 shrink-0" />
            Billing (Rs. {todayRevenue})
          </button>

          <button
            onClick={() => setActiveTab('nursing')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'nursing'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Home className="w-4 h-4 shrink-0" />
            Home Nursing
          </button>

          <button
            onClick={() => setActiveTab('saved_documents')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'saved_documents'
                ? 'bg-rose-700 text-white shadow-xs font-bold'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <FileCheck className={`w-4 h-4 shrink-0 ${activeTab === 'saved_documents' ? 'text-white' : 'text-rose-500'}`} />
            Saved PDF Vault ({store.getSavedDocuments().length})
          </button>
        </div>

        {/* QR Code Scanner & Logout Triggers */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0 w-full sm:w-auto">
          <button
            onClick={() => setShowQRScanner(true)}
            className="flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs px-3.5 py-2 rounded-lg transition-all shadow-xs shrink-0 w-full sm:w-auto cursor-pointer"
          >
            <QrCode className="w-4 h-4" />
            Scan Token QR Slip
          </button>
          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="flex items-center justify-center gap-1.5 bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 text-xs font-semibold px-3.5 py-2 rounded-lg border border-rose-200 dark:border-rose-800 transition-colors w-full sm:w-auto cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log Out</span>
            </button>
          )}
        </div>
      </div>

      {/* Tab 1: Token & Invoice Generator */}
      {activeTab === 'tokens' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-6">
            <div className="border-b pb-3">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Ticket className="w-5 h-5 text-teal-600" />
                Generate Consultation Token & Payment Slip
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Assign patient to specialist doctor and issue invoice
              </p>
            </div>

            <form onSubmit={handleGenerateToken} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Select Patient *
                  </label>
                  <select
                    required
                    value={tokenForm.patientId}
                    onChange={(e) => setTokenForm({ ...tokenForm, patientId: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500"
                  >
                    <option value="">-- Choose Registered Patient --</option>
                    {patients.map((p, idx) => (
                      <option key={`${p.id}-${idx}`} value={p.id}>
                        {p.name} ({p.id}) - {p.phone}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Assigned Doctor *
                  </label>
                  <select
                    required
                    value={tokenForm.doctorId}
                    onChange={(e) => setTokenForm({ ...tokenForm, doctorId: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500"
                  >
                    <option value="">-- Choose Specialist Doctor --</option>
                    {doctorsList.map((d, idx) => (
                      <option key={`${d.id}-${idx}`} value={d.id}>
                        {d.name} ({d.specialty || d.department})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                    Consultation Fee (Rs)
                  </label>
                  <input
                    type="number"
                    value={tokenForm.consultationFee}
                    onChange={(e) =>
                      setTokenForm({ ...tokenForm, consultationFee: Number(e.target.value) })
                    }
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono font-bold focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                    Discount (Rs)
                  </label>
                  <input
                    type="number"
                    value={tokenForm.discount}
                    onChange={(e) =>
                      setTokenForm({ ...tokenForm, discount: Number(e.target.value) })
                    }
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono font-bold focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-teal-800 uppercase mb-1">
                    Net Fee Payable
                  </label>
                  <div className="bg-teal-900 text-teal-300 font-mono font-extrabold text-sm px-3.5 py-2 rounded-xl">
                    Rs. {Math.max(0, tokenForm.consultationFee - tokenForm.discount)}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Reception Notes / Special Remarks
                </label>
                <input
                  type="text"
                  placeholder="e.g. Follow-up visit, Priority elderly patient"
                  value={tokenForm.notes}
                  onChange={(e) => setTokenForm({ ...tokenForm, notes: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-teal-700 hover:bg-teal-600 text-white font-extrabold text-xs py-3.5 rounded-xl uppercase tracking-wider transition-all shadow-lg shadow-teal-700/20"
              >
                Generate Token Slip & Print Invoice
              </button>
            </form>
          </div>

          {/* Today's Issued Tokens List */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
            <h4 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider border-b pb-2">
              Recent Issued Tokens Today ({tokens.length})
            </h4>

            <div className="space-y-3 max-h-[420px] overflow-y-auto">
              {tokens.map((token, idx) => (
                <div
                  key={`${token.id}-${idx}`}
                  className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-black text-teal-800 text-sm">
                        {token.tokenNumber}
                      </span>
                      <span className="text-[10px] font-bold text-slate-400 font-mono">{token.id}</span>
                    </div>
                    <p className="font-bold text-slate-900">{token.patientName}</p>
                    <p className="text-[11px] text-slate-500">{token.doctorName}</p>
                  </div>
                  <button
                    onClick={() => setSelectedPrintToken(token)}
                    className="p-2 bg-white hover:bg-teal-600 hover:text-white text-slate-700 rounded-lg border border-slate-200 transition-all shadow-sm"
                    title="Print Token Slip"
                  >
                    <Printer className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: New Patient Registration Form */}
      {activeTab === 'register' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm max-w-2xl mx-auto space-y-6">
          <div className="border-b pb-3">
            <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-teal-600" />
              Register New Patient
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Input patient credentials and assign Patient Portal Access PIN
            </p>
          </div>

          <form onSubmit={handleRegisterPatient} className="space-y-4">
            {/* Patient ID Photo Selection */}
            <div className="bg-teal-50/60 border border-teal-200/80 p-4 rounded-2xl flex flex-col sm:flex-row items-center gap-4">
              <div className="relative shrink-0">
                {newPatient.photoUrl ? (
                  <img
                    src={newPatient.photoUrl}
                    alt="Patient ID Preview"
                    className="w-16 h-16 rounded-2xl object-cover border-2 border-teal-500 shadow-xs"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-teal-100 text-teal-700 flex flex-col items-center justify-center border-2 border-teal-200 shadow-xs">
                    <Camera className="w-6 h-6 text-teal-600" />
                    <span className="text-[9px] font-bold mt-0.5">NO PHOTO</span>
                  </div>
                )}
              </div>
              <div className="flex-1 text-center sm:text-left">
                <p className="text-xs font-extrabold text-slate-800">Patient ID Picture / Photo</p>
                <p className="text-[11px] text-slate-500 mb-2">
                  Attach an ID photo for quick patient verification & profile display
                </p>
                <div className="flex items-center gap-2 justify-center sm:justify-start">
                  <label
                    htmlFor="new-patient-photo-file"
                    className="bg-teal-700 hover:bg-teal-600 text-white text-xs font-bold px-3 py-1.5 rounded-xl cursor-pointer flex items-center gap-1.5 transition-all shadow-xs"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Choose Picture File</span>
                  </label>
                  <input
                    id="new-patient-photo-file"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handlePatientPhotoSelect}
                  />
                  {newPatient.photoUrl && (
                    <button
                      type="button"
                      onClick={() => setNewPatient((prev) => ({ ...prev, photoUrl: '' }))}
                      className="text-xs font-semibold text-rose-600 hover:bg-rose-50 px-2.5 py-1.5 rounded-xl"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Muhammad Ali"
                  value={newPatient.name}
                  onChange={(e) => setNewPatient({ ...newPatient, name: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Phone Number *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 03001234567"
                  value={newPatient.phone}
                  onChange={(e) => setNewPatient({ ...newPatient, phone: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <CalendarIcon className="w-3.5 h-3.5 text-teal-600" />
                    Registration Date *
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setNewPatient((prev) => ({
                        ...prev,
                        registrationDate: new Date().toISOString().split('T')[0],
                      }))
                    }
                    className="text-[10px] font-semibold text-teal-700 hover:text-teal-900 cursor-pointer"
                  >
                    Set to Today
                  </button>
                </label>
                <input
                  type="date"
                  required
                  value={newPatient.registrationDate}
                  onChange={(e) => setNewPatient({ ...newPatient, registrationDate: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500 font-semibold text-slate-800"
                />
                <span className="text-[10px] text-slate-400 mt-0.5 block">
                  Select registration entry date (defaults to today)
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  National ID / CNIC
                </label>
                <input
                  type="text"
                  placeholder="35202-XXXXXXX-X"
                  value={newPatient.cnic}
                  onChange={(e) => setNewPatient({ ...newPatient, cnic: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center gap-1">
                  <CalendarIcon className="w-3 h-3 text-teal-600" />
                  Date of Birth
                </label>
                <input
                  type="date"
                  value={newPatient.dob}
                  max={new Date().toISOString().split('T')[0]}
                  onChange={(e) => handleDobChange(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500 font-medium"
                />
                <span className="text-[10px] text-slate-400 mt-0.5 block">Auto-calculates age</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Age (Years) *
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  max="130"
                  placeholder="e.g. 28"
                  value={newPatient.age}
                  onChange={(e) => setNewPatient({ ...newPatient, age: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500 font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Gender
                </label>
                <select
                  value={newPatient.gender}
                  onChange={(e) => setNewPatient({ ...newPatient, gender: e.target.value as any })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs focus:outline-none font-medium"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Blood Group
                </label>
                <select
                  value={newPatient.bloodGroup}
                  onChange={(e) => setNewPatient({ ...newPatient, bloodGroup: e.target.value as any })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs focus:outline-none font-medium"
                >
                  <option value="O+">O+</option>
                  <option value="O-">O-</option>
                  <option value="A+">A+</option>
                  <option value="A-">A-</option>
                  <option value="B+">B+</option>
                  <option value="B-">B-</option>
                  <option value="AB+">AB+</option>
                  <option value="AB-">AB-</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Assigned Patient Portal PIN *
                </label>
                <input
                  type="text"
                  required
                  value={newPatient.pin}
                  onChange={(e) => setNewPatient({ ...newPatient, pin: e.target.value })}
                  className="w-full bg-amber-50 border border-amber-300 rounded-xl px-3.5 py-2 text-xs font-mono font-bold text-amber-900 focus:outline-none"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Patient uses this 4-digit PIN to log into Patient Portal
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Known Allergies
                </label>
                <input
                  type="text"
                  placeholder="e.g. Penicillin, Sulfa"
                  value={newPatient.allergies}
                  onChange={(e) => setNewPatient({ ...newPatient, allergies: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Pre-existing Medical Conditions
              </label>
              <input
                type="text"
                placeholder="e.g. Diabetes, Asthma"
                value={newPatient.medicalConditions}
                onChange={(e) => setNewPatient({ ...newPatient, medicalConditions: e.target.value })}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-teal-700 hover:bg-teal-600 text-white font-extrabold text-xs py-3.5 rounded-xl uppercase tracking-wider transition-all shadow-lg"
            >
              Save Patient & Proceed to Issue Token
            </button>
          </form>
        </div>
      )}

      {/* Tab: Generate Bill & Patient Invoicing */}
      {activeTab === 'billing' && (
        <div className="space-y-6">
          {/* Header Card */}
          <div className="bg-gradient-to-r from-rose-900 via-slate-900 to-slate-900 text-white p-6 rounded-2xl shadow-md flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Receipt className="w-5 h-5 text-rose-400" />
                <h3 className="font-extrabold text-lg text-white">Generate Patient Bill & Invoice</h3>
              </div>
              <p className="text-xs text-slate-300">
                Create itemized bills, record payments, and print official letterhead receipts for patients.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-mono font-bold px-3 py-1.5 rounded-xl">
                Total Invoices: {bills.length}
              </span>
            </div>
          </div>

          {/* Form Card */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-6">
            <form onSubmit={handleGenerateBillSubmit} className="space-y-6">
              {/* Patient & Doctor Selection */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Select Patient *
                  </label>
                  <select
                    required
                    value={billForm.patientId}
                    onChange={(e) => {
                      const selectedP = patients.find((p) => p.id === e.target.value);
                      setBillForm({
                        ...billForm,
                        patientId: e.target.value,
                        fatherName: selectedP?.fatherName || billForm.fatherName,
                      });
                    }}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-rose-500"
                  >
                    <option value="">-- Select Registered Patient --</option>
                    {patients.map((p, idx) => (
                      <option key={`${p.id}-${idx}`} value={p.id}>
                        {p.name} ({p.mrNumber || p.id}) {p.fatherName ? `s/o ${p.fatherName}` : ''} - Phone: {p.phone}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Father / Guardian Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Ahmed Hammad"
                    value={billForm.fatherName}
                    onChange={(e) => setBillForm({ ...billForm, fatherName: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Attending Doctor / Consultant (Optional)
                  </label>
                  <select
                    value={billForm.doctorId}
                    onChange={(e) => setBillForm({ ...billForm, doctorId: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-rose-500"
                  >
                    <option value="">-- General OPD / No Doctor Selected --</option>
                    {doctorsList.map((doc, idx) => (
                      <option key={`${doc.id}-${idx}`} value={doc.id}>
                        {doc.name} ({doc.department || 'General'})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Manual Date & Time Section (Auto-Pick Removed) */}
              <div className="bg-amber-50/70 p-4 rounded-xl border border-amber-200/90 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-amber-200 pb-2">
                  <div className="flex items-center gap-2">
                    <CalendarIcon className="w-4 h-4 text-amber-800" />
                    <span className="text-xs font-black text-slate-900 uppercase tracking-wider">
                      Invoice Date &amp; Time (Manual Entry)
                    </span>
                    <span className="bg-amber-200 text-amber-900 text-[10px] font-bold px-2 py-0.5 rounded-full">
                      Auto-Pick Disabled
                    </span>
                  </div>
                  <p className="text-[11px] text-amber-900 font-medium">
                    Type or choose the exact date &amp; time manually. Auto-pick has been removed.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                        Manual Bill Date *
                      </label>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setBillForm({ ...billForm, billDate: new Date().toISOString().split('T')[0] })}
                          className="text-[10px] font-bold text-amber-900 hover:text-black bg-amber-200/70 hover:bg-amber-200 px-2 py-0.5 rounded transition-colors"
                        >
                          Fill Today
                        </button>
                        {billForm.billDate && (
                          <button
                            type="button"
                            onClick={() => setBillForm({ ...billForm, billDate: '' })}
                            className="text-[10px] font-bold text-rose-700 hover:text-rose-900 px-1"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                    </div>
                    <input
                      type="date"
                      required
                      value={billForm.billDate}
                      onChange={(e) => setBillForm({ ...billForm, billDate: e.target.value })}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
                    />
                    <p className="text-[10px] text-slate-500 mt-1">
                      {billForm.billDate ? `Prints on Receipt as: ${formatBillDate(billForm.billDate)}` : 'Select or type invoice date (required).'}
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                        Manual Bill Time (Optional)
                      </label>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const now = new Date();
                            const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
                            setBillForm({ ...billForm, billTime: timeStr });
                          }}
                          className="text-[10px] font-bold text-amber-900 hover:text-black bg-amber-200/70 hover:bg-amber-200 px-2 py-0.5 rounded transition-colors"
                        >
                          Fill Current Time
                        </button>
                        {billForm.billTime && (
                          <button
                            type="button"
                            onClick={() => setBillForm({ ...billForm, billTime: '' })}
                            className="text-[10px] font-bold text-rose-700 hover:text-rose-900 px-1"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="relative">
                      <input
                        type="text"
                        placeholder="e.g. 10:30 AM or 14:45"
                        value={billForm.billTime}
                        onChange={(e) => setBillForm({ ...billForm, billTime: e.target.value })}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
                      />
                      <Clock className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1">
                      {billForm.billTime ? `Prints on Receipt as: ${formatBillTime(billForm.billTime)}` : 'Enter custom time (e.g. 11:30 AM).'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Service Details Section */}
              <div className="bg-rose-50/40 p-4 rounded-xl border border-rose-200/80 space-y-3">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#C81E2B]" />
                  <span className="text-xs font-black text-slate-800 uppercase tracking-wider">
                    Service Details (Prints in Official Box)
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                      Service Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. SpeeCh Therapy Sessions"
                      value={billForm.serviceName}
                      onChange={(e) => setBillForm({ ...billForm, serviceName: e.target.value })}
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold focus:ring-2 focus:ring-rose-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                      Service Period
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 12 Days"
                      value={billForm.servicePeriod}
                      onChange={(e) => setBillForm({ ...billForm, servicePeriod: e.target.value })}
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold focus:ring-2 focus:ring-rose-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                      Service Description / Notes
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. SpeeCh Therapy Sessions provided to the patient..."
                      value={billForm.serviceDescription}
                      onChange={(e) => setBillForm({ ...billForm, serviceDescription: e.target.value })}
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium focus:ring-2 focus:ring-rose-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Quick Preset Buttons */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  ⚡ Quick Add Common Hospital Services
                </span>
                <div className="flex flex-wrap gap-2">
                  {[
                    {
                      description: 'SpeeCh Therapy Sessions',
                      category: 'Procedure' as const,
                      unitPrice: 1500,
                      quantity: 12,
                      serviceName: 'SpeeCh Therapy Sessions',
                      servicePeriod: '12 Days',
                      serviceDescription: 'SpeeCh Therapy Sessions provided to the patient for improved communication and speech development.',
                    },
                    { description: 'OPD Doctor Consultation Fee', category: 'Consultation' as const, unitPrice: 2000 },
                    { description: 'Emergency ER Fee', category: 'Consultation' as const, unitPrice: 3000 },
                    { description: 'Complete Blood Count (CBC)', category: 'Lab Test' as const, unitPrice: 850 },
                    { description: 'Blood Glucose Fasting', category: 'Lab Test' as const, unitPrice: 400 },
                    { description: 'X-Ray Chest PA View', category: 'Lab Test' as const, unitPrice: 1500 },
                    { description: 'ECG Heart Examination', category: 'Procedure' as const, unitPrice: 1000 },
                    { description: 'Wound Care & Surgical Dressing', category: 'Nursing' as const, unitPrice: 800 },
                    { description: 'Nebulization Session', category: 'Procedure' as const, unitPrice: 500 },
                    { description: 'IV Drip & Medication Administration', category: 'Nursing' as const, unitPrice: 750 },
                    { description: 'Daily IPD Bed / Room Charge', category: 'Room/Bed' as const, unitPrice: 4000 },
                  ].map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleAddBillItem(preset)}
                      className="bg-white hover:bg-rose-50 hover:border-rose-300 text-slate-700 hover:text-rose-700 text-[11px] font-semibold px-2.5 py-1.5 rounded-lg border border-slate-200 transition-colors flex items-center gap-1 shadow-2xs"
                    >
                      <Plus className="w-3 h-3 text-rose-500" />
                      {preset.description} ({preset.quantity && preset.quantity > 1 ? `${preset.quantity}x ` : ''}Rs. {preset.unitPrice})
                    </button>
                  ))}
                </div>
              </div>

              {/* Line Items Table */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider">
                    Bill Line Items ({billForm.items.length})
                  </h4>
                  <button
                    type="button"
                    onClick={() => handleAddBillItem()}
                    className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" /> Custom Item
                  </button>
                </div>

                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full min-w-[680px] text-left text-xs">
                    <thead className="bg-slate-100 text-slate-600 font-bold uppercase text-[10px]">
                      <tr>
                        <th className="p-3 w-10 text-center">#</th>
                        <th className="p-3">Item Description</th>
                        <th className="p-3">Category</th>
                        <th className="p-3 w-32">Rate (Rs.)</th>
                        <th className="p-3 w-24">Qty</th>
                        <th className="p-3 w-32 text-right">Total (Rs.)</th>
                        <th className="p-3 w-12 text-center">Remove</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {billForm.items.map((item, index) => (
                        <tr key={`${item.id}-${index}`}>
                          <td className="p-3 text-center font-mono text-slate-400">{index + 1}</td>
                          <td className="p-3">
                            <input
                              type="text"
                              required
                              placeholder="Service / Item Description"
                              value={item.description}
                              onChange={(e) => handleUpdateBillItem(item.id, 'description', e.target.value)}
                              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-rose-500"
                            />
                          </td>
                          <td className="p-3">
                            <select
                              value={item.category}
                              onChange={(e) => handleUpdateBillItem(item.id, 'category', e.target.value as any)}
                              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2 py-1.5 text-xs focus:outline-none"
                            >
                              <option value="Consultation">Consultation</option>
                              <option value="Lab Test">Lab Test</option>
                              <option value="Pharmacy">Pharmacy</option>
                              <option value="Nursing">Nursing</option>
                              <option value="Procedure">Procedure</option>
                              <option value="Room/Bed">Room/Bed</option>
                              <option value="Other">Other</option>
                            </select>
                          </td>
                          <td className="p-3">
                            <input
                              type="number"
                              min="0"
                              value={item.unitPrice}
                              onChange={(e) => handleUpdateBillItem(item.id, 'unitPrice', e.target.value)}
                              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold focus:outline-none"
                            />
                          </td>
                          <td className="p-3">
                            <input
                              type="number"
                              min="1"
                              value={item.quantity}
                              onChange={(e) => handleUpdateBillItem(item.id, 'quantity', e.target.value)}
                              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-center focus:outline-none"
                            />
                          </td>
                          <td className="p-3 text-right font-mono font-extrabold text-slate-900 text-sm">
                            {(item.total || 0).toLocaleString()}
                          </td>
                          <td className="p-3 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveBillItem(item.id)}
                              className="text-slate-400 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Financial Calculations & Payment Options */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-slate-200">
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Discount (Rs.)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={billForm.discount}
                        onChange={(e) => setBillForm({ ...billForm, discount: Number(e.target.value) || 0 })}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono font-bold text-emerald-700 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Tax / VAT (Rs.)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={billForm.tax}
                        onChange={(e) => setBillForm({ ...billForm, tax: Number(e.target.value) || 0 })}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono font-bold focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Payment Mode
                      </label>
                      <select
                        value={billForm.paymentMode}
                        onChange={(e) => setBillForm({ ...billForm, paymentMode: e.target.value as any })}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none"
                      >
                        <option value="Cash">Cash</option>
                        <option value="EasyPaisa">EasyPaisa</option>
                        <option value="Card">Card (Credit/Debit)</option>
                        <option value="Bank Transfer">Bank Transfer</option>
                        <option value="JazzCash">JazzCash</option>
                        <option value="Online / EasyPaisa">Online / Mobile Wallet</option>
                        <option value="Insurance">Health Insurance</option>
                        <option value="Credit">Hospital Credit</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Payment Status
                      </label>
                      <select
                        value={billForm.paymentStatus}
                        onChange={(e) => setBillForm({ ...billForm, paymentStatus: e.target.value as any })}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none"
                      >
                        <option value="Paid">Paid (Settled)</option>
                        <option value="Partial">Partial Payment</option>
                        <option value="Unpaid">Unpaid / Pending</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Billing Remarks / Notes
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Discount approved by Medical Superintendent"
                      value={billForm.notes}
                      onChange={(e) => setBillForm({ ...billForm, notes: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                {/* Bill Summary Panel */}
                <div className="bg-slate-900 text-white p-5 rounded-2xl space-y-3 font-mono">
                  <h4 className="font-sans font-bold text-xs uppercase tracking-wider text-slate-400 border-b border-slate-800 pb-2">
                    Invoice Summary Breakdown
                  </h4>
                  {(() => {
                    const subtotal = billForm.items.reduce((s, i) => s + (Number(i.total) || 0), 0);
                    const grandTotal = Math.max(0, subtotal - (Number(billForm.discount) || 0) + (Number(billForm.tax) || 0));
                    const amountPaid = Number(billForm.amountPaid) || 0;
                    const balanceDue = Math.max(0, grandTotal - amountPaid);
                    return (
                      <>
                        <div className="flex justify-between text-xs text-slate-300">
                          <span>Subtotal:</span>
                          <span className="font-bold">Rs. {subtotal.toLocaleString()}</span>
                        </div>
                        {billForm.discount > 0 && (
                          <div className="flex justify-between text-xs text-emerald-400">
                            <span>Discount:</span>
                            <span>- Rs. {billForm.discount.toLocaleString()}</span>
                          </div>
                        )}
                        {billForm.tax > 0 && (
                          <div className="flex justify-between text-xs text-amber-300">
                            <span>Tax:</span>
                            <span>+ Rs. {billForm.tax.toLocaleString()}</span>
                          </div>
                        )}
                        <div className="flex justify-between text-base font-black text-rose-400 pt-2 border-t border-slate-800">
                          <span className="font-sans">Grand Total:</span>
                          <span>Rs. {grandTotal.toLocaleString()}</span>
                        </div>

                        <div className="pt-2">
                          <label className="block text-[10px] font-sans font-bold text-slate-400 uppercase tracking-wider mb-1">
                            Amount Paid by Patient (Rs.)
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={billForm.amountPaid}
                            onChange={(e) => setBillForm({ ...billForm, amountPaid: Number(e.target.value) || 0 })}
                            className="w-full bg-slate-800 border border-slate-700 text-emerald-400 font-extrabold text-lg rounded-xl px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                          />
                        </div>

                        <div className="flex justify-between text-xs pt-2 border-t border-slate-800">
                          <span className="text-slate-400">Balance Due:</span>
                          <span className={`font-bold ${balanceDue > 0 ? 'text-rose-400' : 'text-slate-400'}`}>
                            Rs. {balanceDue.toLocaleString()}
                          </span>
                        </div>
                      </>
                    );
                  })()}
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                className="w-full bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-sm py-4 rounded-xl uppercase tracking-wider transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer"
              >
                <Printer className="w-5 h-5" />
                Generate & Print Official Invoice Receipt
              </button>
            </form>
          </div>

          {/* Generated Bills History Table */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h3 className="font-extrabold text-slate-900 text-base">Generated Patient Bills & Invoices</h3>
                <p className="text-xs text-slate-500">History of all transactions processed at reception desk</p>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter invoice # or patient..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none"
                />
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-600 font-bold uppercase text-[10px]">
                  <tr>
                    <th className="p-3">Invoice #</th>
                    <th className="p-3">Patient Name & Info</th>
                    <th className="p-3 text-center">Items</th>
                    <th className="p-3 text-right">Grand Total</th>
                    <th className="p-3 text-right">Paid</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3 text-center">Payment Mode</th>
                    <th className="p-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {bills
                    .filter(
                      (b) =>
                        b.billNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        b.patientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        b.patientId.toLowerCase().includes(searchQuery.toLowerCase())
                    )
                    .map((b, idx) => (
                      <tr key={`${b.id}-${idx}`} className="hover:bg-slate-50">
                        <td className="p-3 font-mono font-bold text-rose-700">
                          {b.billNumber}
                          <span className="block text-[10px] text-slate-600 font-sans font-medium mt-0.5">
                            📅 {formatBillDate(b.date)}
                            {b.time && <span className="ml-1 text-slate-500 font-bold">• ⏰ {formatBillTime(b.time)}</span>}
                          </span>
                        </td>
                        <td className="p-3">
                          <strong className="text-slate-900 font-bold block">{b.patientName}</strong>
                          <span className="text-[10px] text-slate-500 font-mono">
                            {b.patientId} • {b.patientAge ? `${b.patientAge} Yrs` : ''} • {b.patientPhone}
                          </span>
                        </td>
                        <td className="p-3 text-center font-mono">
                          <span className="bg-slate-100 px-2 py-0.5 rounded text-[10px] font-bold text-slate-700">
                            {b.items.length} item(s)
                          </span>
                        </td>
                        <td className="p-3 text-right font-mono font-bold text-slate-900 text-sm">
                          Rs. {b.grandTotal.toLocaleString()}
                        </td>
                        <td className="p-3 text-right font-mono font-bold text-emerald-600">
                          Rs. {b.amountPaid.toLocaleString()}
                        </td>
                        <td className="p-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              b.paymentStatus === 'Paid'
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : b.paymentStatus === 'Partial'
                                ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                : 'bg-rose-100 text-rose-800 border border-rose-300'
                            }`}
                          >
                            {b.paymentStatus}
                          </span>
                        </td>
                        <td className="p-3 text-center font-semibold text-slate-700">{b.paymentMode}</td>
                        <td className="p-3 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => setSelectedPrintBill(b)}
                              className="bg-sky-100 hover:bg-sky-700 hover:text-white text-sky-900 text-[10px] font-bold px-2 py-1 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                              title="Print Receipt"
                            >
                              <Printer className="w-3 h-3" /> Print
                            </button>
                            <button
                              onClick={() => handleStartEditBill(b)}
                              className="bg-amber-100 hover:bg-amber-700 hover:text-white text-amber-900 text-[10px] font-bold px-2 py-1 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                              title="Edit Manual Date, Time & Details"
                            >
                              <Edit2 className="w-3 h-3" /> Edit
                            </button>
                            <button
                              onClick={() => {
                                if (confirm(`Are you sure you want to delete invoice ${b.billNumber}?`)) {
                                  store.deleteBill(b.id);
                                }
                              }}
                              className="text-slate-400 hover:text-rose-600 p-1 rounded hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Delete Invoice"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Directory & Search */}
      {activeTab === 'directory' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <h3 className="font-extrabold text-slate-900 text-base">Patient Directory</h3>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search patient name, ID, or phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-600 font-bold uppercase text-[10px]">
                <tr>
                  <th className="p-3">Patient ID</th>
                  <th className="p-3">Name</th>
                  <th className="p-3">Reg. Date</th>
                  <th className="p-3">Age</th>
                  <th className="p-3">Phone</th>
                  <th className="p-3">Gender/Blood</th>
                  <th className="p-3">Portal PIN</th>
                  <th className="p-3">Allergies</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPatients.map((p, idx) => (
                  <tr key={`${p.id}-${idx}`} className="hover:bg-slate-50">
                    <td className="p-3 font-mono font-bold text-teal-800">{p.id}</td>
                    <td className="p-3 font-bold text-slate-900">
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => setSelectedPatientForPhoto(p)}
                          className="relative group w-8 h-8 rounded-full overflow-hidden bg-teal-100 text-teal-800 flex items-center justify-center font-bold text-xs shrink-0 border border-teal-200"
                          title="Click to update patient photo"
                        >
                          {p.photoUrl ? (
                            <img
                              src={p.photoUrl}
                              alt={p.name}
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            p.name.substring(0, 2).toUpperCase()
                          )}
                          <div className="absolute inset-0 bg-slate-900/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                            <Camera className="w-3.5 h-3.5" />
                          </div>
                        </button>
                        <span>{p.name}</span>
                      </div>
                    </td>
                    <td className="p-3 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                      {p.registeredAt ? new Date(p.registeredAt).toLocaleDateString('en-GB') : '—'}
                    </td>
                    <td className="p-3 font-mono font-bold text-slate-800">
                      {p.age ? `${p.age} Yrs` : 'N/A'}
                    </td>
                    <td className="p-3 font-mono">{p.phone}</td>
                    <td className="p-3">{p.gender} / {p.bloodGroup}</td>
                    <td className="p-3 font-mono font-bold text-amber-700 bg-amber-50 rounded px-2 py-0.5">
                      {p.pin}
                    </td>
                    <td className="p-3 text-slate-500">{p.allergies || 'None'}</td>
                    <td className="p-3">
                      <button
                        onClick={() => {
                          setTokenForm({ ...tokenForm, patientId: p.id });
                          setActiveTab('tokens');
                        }}
                        className="bg-teal-100 hover:bg-teal-700 hover:text-white text-teal-900 text-[10px] font-bold px-3 py-1.5 rounded-lg transition-colors"
                      >
                        + Issue Token
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 4: Queue Tracker */}
      {activeTab === 'queue' && (
        <QueueTrackerComponent
          currentUser={currentUser}
          onPrintToken={(token) => setSelectedPrintToken(token)}
          onNavigateToLobby={() => setActiveTab('lobby')}
          onIssueTokenForDoctor={(doctorId) => {
            setTokenForm((prev) => ({ ...prev, doctorId }));
            setActiveTab('tokens');
          }}
        />
      )}

      {/* Tab 5: Lobby Display Board */}
      {activeTab === 'lobby' && (
        <div className="bg-slate-900 text-white rounded-2xl sm:rounded-3xl p-4 sm:p-8 border border-slate-800 shadow-2xl space-y-6 sm:space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <Tv className="w-7 h-7 sm:w-8 sm:h-8 text-cyan-400 animate-pulse shrink-0" />
              <div>
                <h2 className="text-lg sm:text-xl font-black text-white">AHC CLOUD PUBLIC LOBBY BOARD</h2>
                <p className="text-xs text-teal-300">Live Serving Token Display Screen for Waiting Patients</p>
              </div>
            </div>
            <span className="text-xs font-mono text-cyan-400 bg-slate-800 px-3 py-1.5 rounded-full border border-slate-700">
              ● Live Sync
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            {doctorsList.map((doc, idx) => {
              const servingToken = tokens.find(
                (t) => t.doctorId === doc.id && t.queueStatus === 'in_consultation'
              );

              return (
                <div key={`${doc.id}-${idx}`} className="bg-slate-800/80 border border-slate-700 p-4 sm:p-6 rounded-2xl flex flex-col justify-between">
                  <div>
                    <span className="text-xs font-bold text-teal-400 uppercase tracking-widest block">
                      {doc.department}
                    </span>
                    <h3 className="text-base sm:text-lg font-black text-white mt-1">{doc.name}</h3>
                  </div>

                  <div className="my-4 sm:my-6 text-center bg-slate-900/90 border border-teal-500/30 p-4 sm:p-6 rounded-2xl">
                    <span className="text-xs font-bold uppercase text-slate-400 tracking-wider block">
                      Now Serving Token Number
                    </span>
                    <div className="text-4xl sm:text-6xl font-black font-mono my-2 text-cyan-400 tracking-wider animate-pulse">
                      {servingToken ? servingToken.tokenNumber : '---'}
                    </div>
                    <p className="text-sm font-extrabold text-white">
                      {servingToken ? servingToken.patientName : 'Room Empty'}
                    </p>
                  </div>

                  <div className="flex justify-between items-center text-xs text-slate-400 font-mono">
                    <span>{doc.department === 'Pediatrics' ? 'Room 102' : 'Room 105'}</span>
                    <span>Please Proceed Inside</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 6: Financials & Revenue */}
      {activeTab === 'finance' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-6">
          <h3 className="font-extrabold text-slate-900 text-base">Financials & Daily Collection</h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-teal-50 border border-teal-200 p-4 rounded-2xl">
              <span className="text-[10px] font-bold uppercase tracking-wider text-teal-800 block">
                Total Fees Collected Today
              </span>
              <span className="text-3xl font-black font-mono text-teal-900">
                Rs. {todayRevenue}
              </span>
            </div>
            <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Total Tokens Issued
              </span>
              <span className="text-3xl font-black font-mono text-slate-900">{tokens.length}</span>
            </div>
            <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Average Consultation Fee
              </span>
              <span className="text-3xl font-black font-mono text-slate-900">
                Rs. {tokens.length ? Math.round(todayRevenue / tokens.length) : 0}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Tab 7: Home Nursing Bookings */}
      {activeTab === 'nursing' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
            <h3 className="font-extrabold text-slate-900 text-sm uppercase tracking-wider border-b pb-2">
              Create Home Nursing Visit Request
            </h3>
            <form onSubmit={handleBookHomeNursing} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700">Patient Name *</label>
                <input
                  type="text"
                  required
                  value={nursingForm.patientName}
                  onChange={(e) => setNursingForm({ ...nursingForm, patientName: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700">Phone *</label>
                <input
                  type="text"
                  required
                  value={nursingForm.phone}
                  onChange={(e) => setNursingForm({ ...nursingForm, phone: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700">Home Address *</label>
                <input
                  type="text"
                  required
                  value={nursingForm.address}
                  onChange={(e) => setNursingForm({ ...nursingForm, address: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700">Service Required</label>
                <select
                  value={nursingForm.serviceType}
                  onChange={(e) => setNursingForm({ ...nursingForm, serviceType: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs"
                >
                  <option value="Elderly Care & Daily Vitals">Elderly Care & Daily Vitals</option>
                  <option value="Wound Care & Dressing">Wound Care & Dressing</option>
                  <option value="IV Drip & Medication Admin">IV Drip & Medication Admin</option>
                  <option value="Post-Surgery Nursing">Post-Surgery Nursing</option>
                </select>
              </div>
              <button
                type="submit"
                className="w-full bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs py-3 rounded-xl uppercase tracking-wider"
              >
                Create Booking
              </button>
            </form>
          </div>

          <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
            <h3 className="font-extrabold text-slate-900 text-sm uppercase tracking-wider border-b pb-2">
              Existing Home Nursing Bookings ({nursingBookings.length})
            </h3>
            <div className="space-y-3">
              {nursingBookings.map((nb, idx) => (
                <div key={`${nb.id}-${idx}`} className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1 text-xs">
                  <div className="flex justify-between font-bold text-slate-900">
                    <span>{nb.patientName} ({nb.phone})</span>
                    <span className="font-mono text-teal-800">{nb.id}</span>
                  </div>
                  <p className="text-slate-600">{nb.serviceType} • {nb.address}</p>
                  <p className="text-[11px] font-mono text-slate-400">Date: {nb.preferredDate} ({nb.preferredTime})</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab: Doctor Prescriptions & Printing Console */}
      {activeTab === 'prescriptions' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-sky-600" />
                  Doctor Prescriptions & Printing Console
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  View medical records dispatched from doctors and print official A4 letterheads for patients.
                </p>
              </div>

              {/* Search Prescriptions */}
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search Rx ID, Patient Name or Doctor..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                />
              </div>
            </div>

            {/* Prescriptions Table */}
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 font-semibold uppercase text-[10px]">
                  <tr>
                    <th className="p-3">Rx ID & Date</th>
                    <th className="p-3">Patient Info</th>
                    <th className="p-3">Attending Doctor</th>
                    <th className="p-3">Clinical Diagnosis</th>
                    <th className="p-3">Prescribed Drugs</th>
                    <th className="p-3">Lab Orders</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {prescriptions
                    .filter(
                      (rx) =>
                        rx.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        rx.patientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        rx.doctorName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        rx.patientId.toLowerCase().includes(searchQuery.toLowerCase())
                    )
                    .length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-slate-400 italic">
                        No medical prescriptions found matching search criteria.
                      </td>
                    </tr>
                  ) : (
                    prescriptions
                      .filter(
                        (rx) =>
                          rx.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          rx.patientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          rx.doctorName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          rx.patientId.toLowerCase().includes(searchQuery.toLowerCase())
                      )
                      .map((rx, idx) => {
                        const patient = patients.find((p) => p.id === rx.patientId) || null;

                        return (
                          <tr key={`${rx.id}-${idx}`} className="hover:bg-slate-50 transition-colors">
                            <td className="p-3">
                              <span className="font-mono font-bold text-sky-700 block">{rx.id}</span>
                              <span className="text-[10px] text-slate-400 block">{rx.date}</span>
                            </td>
                            <td className="p-3">
                              <span className="font-bold text-slate-800 block">{rx.patientName}</span>
                              <span className="font-mono text-[10px] text-slate-500 block">{rx.patientId}</span>
                            </td>
                            <td className="p-3">
                              <span className="font-semibold text-slate-800 block">{rx.doctorName}</span>
                              <span className="text-[10px] text-slate-500 block">{rx.doctorSpecialty}</span>
                            </td>
                            <td className="p-3">
                              <span className="font-medium text-slate-800 max-w-[160px] line-clamp-2">
                                {rx.diagnosis || 'Routine Checkup'}
                              </span>
                            </td>
                            <td className="p-3">
                              <span className="inline-flex items-center gap-1 bg-sky-50 text-sky-800 px-2.5 py-1 rounded font-semibold text-[11px]">
                                💊 {rx.medicines?.length || 0} Drugs
                              </span>
                            </td>
                            <td className="p-3">
                              {rx.labOrders && rx.labOrders.length > 0 ? (
                                <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 px-2 py-0.5 rounded font-semibold text-[10px]">
                                  🔬 {rx.labOrders.length} Tests
                                </span>
                              ) : (
                                <span className="text-slate-400 text-[10px]">None</span>
                              )}
                            </td>
                            <td className="p-3 text-right">
                              <button
                                onClick={() => {
                                  setPrintPrescription(rx);
                                  setPrescriptionPatient(patient);
                                }}
                                className="inline-flex items-center gap-1.5 bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs px-3 py-1.5 rounded-lg transition-colors shadow-xs"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                Print Hard Copy / PDF
                              </button>
                            </td>
                          </tr>
                        );
                      })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 9: Saved PDF & Document Vault Session */}
      {activeTab === 'saved_documents' && (
        <SavedDocumentsArchive currentUser={currentUser} />
      )}

      {/* QR Code Scanner Triggered Modal */}
      {showQRScanner && (
        <QRScannerModal
          onClose={() => setShowQRScanner(false)}
          onSelectToken={(token) => setSelectedPrintToken(token)}
        />
      )}

      {/* Printable Token Modal */}
      {selectedPrintToken && (
        <PrintModal
          type="token"
          data={selectedPrintToken}
          patientData={patients.find((p) => p.id === selectedPrintToken.patientId)}
          onClose={() => setSelectedPrintToken(null)}
        />
      )}

      {/* Printable Prescription Modal */}
      {printPrescription && (
        <PrintModal
          type="prescription"
          data={printPrescription}
          patientData={prescriptionPatient}
          onClose={() => {
            setPrintPrescription(null);
            setPrescriptionPatient(null);
          }}
        />
      )}

      {/* Printable Bill / Invoice Modal */}
      {selectedPrintBill && (
        <PrintModal
          type="bill"
          data={selectedPrintBill}
          onClose={() => setSelectedPrintBill(null)}
        />
      )}

      {/* Edit Bill Modal (Manual Date, Time & Details) */}
      {editingBill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full p-4 sm:p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[92vh] overflow-y-auto my-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
                  <Edit2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-base">Edit Bill &amp; Manual Timestamps</h3>
                  <p className="text-xs text-slate-500 font-mono">Invoice #{editingBill.billNumber}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingBill(null)}
                className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEditedBill} className="space-y-4">
              {/* Date & Time block */}
              <div className="p-3.5 bg-amber-50 rounded-xl border border-amber-200 space-y-2">
                <span className="text-[11px] font-black uppercase tracking-wider text-amber-900 block">
                  Manual Date &amp; Time (No Auto-Pick)
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                      Bill Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={editBillForm.date}
                      onChange={(e) => setEditBillForm({ ...editBillForm, date: e.target.value })}
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                      Bill Time (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 10:30 AM or 14:45"
                      value={editBillForm.time}
                      onChange={(e) => setEditBillForm({ ...editBillForm, time: e.target.value })}
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                </div>
              </div>

              {/* Patient particulars */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Patient Name</label>
                  <input
                    type="text"
                    required
                    value={editBillForm.patientName}
                    onChange={(e) => setEditBillForm({ ...editBillForm, patientName: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Father / Guardian Name</label>
                  <input
                    type="text"
                    value={editBillForm.fatherName}
                    onChange={(e) => setEditBillForm({ ...editBillForm, fatherName: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs"
                  />
                </div>
              </div>

              {/* Service details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Service Name</label>
                  <input
                    type="text"
                    value={editBillForm.serviceName}
                    onChange={(e) => setEditBillForm({ ...editBillForm, serviceName: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Service Period</label>
                  <input
                    type="text"
                    value={editBillForm.servicePeriod}
                    onChange={(e) => setEditBillForm({ ...editBillForm, servicePeriod: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Service Description / Notes</label>
                <input
                  type="text"
                  value={editBillForm.serviceDescription}
                  onChange={(e) => setEditBillForm({ ...editBillForm, serviceDescription: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs"
                />
              </div>

              {/* Payment Details */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Amount Paid (Rs.)</label>
                  <input
                    type="number"
                    min="0"
                    value={editBillForm.amountPaid}
                    onChange={(e) => setEditBillForm({ ...editBillForm, amountPaid: Number(e.target.value) || 0 })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono font-bold text-emerald-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Payment Mode</label>
                  <select
                    value={editBillForm.paymentMode}
                    onChange={(e) => setEditBillForm({ ...editBillForm, paymentMode: e.target.value as any })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold"
                  >
                    <option value="Cash">Cash</option>
                    <option value="EasyPaisa">EasyPaisa</option>
                    <option value="Card">Card</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="JazzCash">JazzCash</option>
                    <option value="Online / EasyPaisa">Online</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Payment Status</label>
                  <select
                    value={editBillForm.paymentStatus}
                    onChange={(e) => setEditBillForm({ ...editBillForm, paymentStatus: e.target.value as any })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-bold"
                  >
                    <option value="Paid">Paid</option>
                    <option value="Partial">Partial</option>
                    <option value="Unpaid">Unpaid</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Remarks</label>
                <input
                  type="text"
                  value={editBillForm.notes}
                  onChange={(e) => setEditBillForm({ ...editBillForm, notes: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setEditingBill(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white rounded-xl shadow-xs transition-colors cursor-pointer"
                >
                  Save Bill Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Profile Photo Modal for Patient */}
      {selectedPatientForPhoto && (
        <ProfilePhotoModal
          user={selectedPatientForPhoto}
          userType="patient"
          onClose={() => setSelectedPatientForPhoto(null)}
        />
      )}
    </div>
  );
};
