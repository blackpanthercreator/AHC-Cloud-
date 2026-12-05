import React, { useState, useEffect } from 'react';
import { StaffUser, Role, HospitalSettings } from '../../types';
import { store } from '../../services/store';
import { AttendanceWidget } from '../common/AttendanceWidget';
import { AttendanceReportComponent } from '../admin/AttendanceReportComponent';
import { SavedDocumentsArchive } from '../common/SavedDocumentsArchive';
import { ProfilePhotoModal } from '../common/ProfilePhotoModal';
import { ActivitiesExplorerComponent } from '../admin/ActivitiesExplorerComponent';
import { PatientBookingsComponent } from '../admin/PatientBookingsComponent';
import { HospitalFinancialsComponent } from '../admin/HospitalFinancialsComponent';
import { ExpenseReportHistoryComponent } from '../admin/ExpenseReportHistoryComponent';
import { QueueTrackerComponent } from '../queue/QueueTrackerComponent';
import { HospitalFirewallSecurityComponent } from '../admin/HospitalFirewallSecurityComponent';
import { ExportReportsModal, ReportType } from '../common/ExportReportsModal';
import {
  ShieldCheck,
  ShieldAlert,
  Printer,
  FileText,
  UserPlus,
  Users,
  BarChart3,
  Settings,
  Trash2,
  Edit2,
  KeyRound,
  DollarSign,
  TrendingUp,
  Activity,
  Phone,
  MapPin,
  Save,
  FileCheck,
  Database,
  Download,
  Upload,
  RotateCcw,
  Camera,
  CheckCircle2,
  AlertCircle,
  Copy,
  ExternalLink,
  RefreshCw,
  Server,
  Calendar,
  Layers,
  Receipt,
  FileSpreadsheet,
  Clock,
  LogOut,
} from 'lucide-react';
import {
  SUPABASE_PROJECT_ID,
  SUPABASE_URL,
  SUPABASE_SETUP_SQL,
  testSupabaseConnection,
} from '../../services/supabase';

interface AdminDashboardProps {
  currentUser: StaffUser;
  onLogout?: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ currentUser, onLogout }) => {
  const [activeTab, setActiveTab] = useState<
    'activities' | 'bookings' | 'queue' | 'financials' | 'expense_reports' | 'staff' | 'attendance' | 'saved_documents' | 'analytics' | 'settings' | 'firewall_security'
  >('activities');
  const [staffList, setStaffList] = useState<StaffUser[]>([]);
  const [settings, setSettings] = useState<HospitalSettings>(store.getSettings());
  const [selectedPhotoStaff, setSelectedPhotoStaff] = useState<StaffUser | null>(null);
  const [supabaseStatus, setSupabaseStatus] = useState<{ testing: boolean; message: string; success?: boolean } | null>(null);
  const [supabaseSyncing, setSupabaseSyncing] = useState(false);
  const [sqlCopied, setSqlCopied] = useState(false);

  // PDF Reports Export Modal State
  const [exportModalState, setExportModalState] = useState<{
    isOpen: boolean;
    type: ReportType;
    patientId?: string;
  }>({
    isOpen: false,
    type: 'attendance',
  });

  const handleTestSupabase = async () => {
    setSupabaseStatus({ testing: true, message: 'Testing Supabase endpoint connection...' });
    const res = await testSupabaseConnection();
    setSupabaseStatus({ testing: false, message: res.message, success: res.success });
  };

  const handleSyncAllSupabase = async () => {
    setSupabaseSyncing(true);
    try {
      const summary = await store.syncAllToSupabase();
      store.addToast(
        'Supabase Sync Finished',
        `Patients: ${summary.synced.patients}, Bills: ${summary.synced.bills}, Tokens: ${summary.synced.tokens}, Prescriptions: ${summary.synced.prescriptions}, Meds: ${summary.synced.medicines}`,
        'success',
        'Supabase Backend'
      );
    } catch (err: any) {
      store.addToast('Supabase Sync Alert', err?.message || 'Sync encountered errors', 'warning', 'Supabase');
    } finally {
      setSupabaseSyncing(false);
    }
  };

  const handleCopySql = () => {
    navigator.clipboard.writeText(SUPABASE_SETUP_SQL);
    setSqlCopied(true);
    store.addToast('SQL Copied', 'Paste into your Supabase SQL Editor to initialize tables', 'success', 'Supabase SQL');
    setTimeout(() => setSqlCopied(false), 3000);
  };

  // New / Edit Staff Form State
  const [staffForm, setStaffForm] = useState({
    id: '',
    name: '',
    role: 'doctor' as Role,
    username: '',
    password: '',
    department: 'General Medicine',
    specialty: '',
    phone: '',
  });
  const [isEditing, setIsEditing] = useState(false);
  const [financials, setFinancials] = useState(() => store.getRealtimeFinancials());
  const [expensesCount, setExpensesCount] = useState(() => store.getExpenses().length);
  const [activitiesCount, setActivitiesCount] = useState(() => store.getActivities().length);
  const [bookingsCount, setBookingsCount] = useState(() => store.getAllPatientBookings().length);
  const [waitingTokensCount, setWaitingTokensCount] = useState(() => store.getTokens().filter((t) => t.queueStatus === 'waiting').length);
  const [tokensCount, setTokensCount] = useState(() => store.getTokens().length);

  useEffect(() => {
    const syncData = () => {
      setStaffList(store.getStaff());
      setSettings(store.getSettings());
      setFinancials(store.getRealtimeFinancials());
      setExpensesCount(store.getExpenses().length);
      setActivitiesCount(store.getActivities().length);
      setBookingsCount(store.getAllPatientBookings().length);
      setWaitingTokensCount(store.getTokens().filter((t) => t.queueStatus === 'waiting').length);
      setTokensCount(store.getTokens().length);
    };
    syncData();
    const unsubscribe = store.subscribe(syncData);

    const handleOpenQueueShortcut = () => {
      setActiveTab('queue');
    };
    const handleOpenSecurityShortcut = () => {
      setActiveTab('firewall_security');
    };
    window.addEventListener('ahc_open_queue_tab', handleOpenQueueShortcut);
    window.addEventListener('ahc_open_security_tab', handleOpenSecurityShortcut);

    return () => {
      unsubscribe();
      window.removeEventListener('ahc_open_queue_tab', handleOpenQueueShortcut);
      window.removeEventListener('ahc_open_security_tab', handleOpenSecurityShortcut);
    };
  }, []);

  const handleSaveStaff = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUsername = staffForm.username.trim().toLowerCase();
    const duplicate = staffList.find(
      (s) => s.username.trim().toLowerCase() === cleanUsername && (!isEditing || s.id !== staffForm.id)
    );
    if (duplicate) {
      store.addToast(
        'Duplicate Username',
        `Username "${staffForm.username.trim()}" is already assigned to ${duplicate.name}. Please choose a unique username.`,
        'warning',
        'Staff Directory'
      );
      return;
    }

    if (isEditing) {
      const existing = staffList.find((s) => s.id === staffForm.id);
      const isNowAdmin = staffForm.role === 'admin';
      store.updateStaff({
        ...existing,
        ...staffForm,
        name: staffForm.name.trim(),
        username: staffForm.username.trim(),
        password: staffForm.password.trim(),
        department: staffForm.department.trim(),
        specialty: staffForm.specialty.trim(),
        phone: staffForm.phone.trim(),
        isMasterAdmin: isNowAdmin ? existing?.isMasterAdmin : false,
        isReceptionistAndAdmin: isNowAdmin ? existing?.isReceptionistAndAdmin : false,
      } as StaffUser);
      store.addToast(
        'Staff Credentials Updated',
        `${staffForm.name.trim()} updated as ${staffForm.role.toUpperCase()} portal access.`,
        'success',
        'Staff Directory'
      );
    } else {
      store.addStaff({
        name: staffForm.name.trim(),
        role: staffForm.role,
        username: staffForm.username.trim(),
        password: staffForm.password.trim(),
        department: staffForm.department.trim(),
        specialty: staffForm.specialty.trim(),
        phone: staffForm.phone.trim(),
      });
    }

    setStaffForm({
      id: '',
      name: '',
      role: 'doctor',
      username: '',
      password: '',
      department: 'General Medicine',
      specialty: '',
      phone: '',
    });
    setIsEditing(false);
  };

  const handleEditStaff = (staff: StaffUser) => {
    setStaffForm({
      id: staff.id,
      name: staff.name,
      role: staff.role,
      username: staff.username,
      password: staff.password,
      department: staff.department || '',
      specialty: staff.specialty || '',
      phone: staff.phone || '',
    });
    setIsEditing(true);
  };

  const handleDeleteStaff = (id: string) => {
    if (confirm('Are you sure you want to remove this staff account?')) {
      store.deleteStaff(id);
    }
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    store.updateSettings(settings);
    alert('Hospital Configuration Settings Saved Successfully!');
  };

  const totalRevenue = financials.totalEarnings;

  return (
    <div className="space-y-6">
      <AttendanceWidget currentUser={currentUser} />

      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-xs flex flex-col gap-4">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 sm:gap-4">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200/80 dark:border-teal-800 flex items-center justify-center font-bold text-lg shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">Super Admin Command Center</h2>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                {currentUser.name} · System Administration &amp; Audit
              </p>
            </div>
          </div>

          {/* Quick PDF Report Export Buttons */}
          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
            <div className="flex flex-wrap items-center gap-1.5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 p-1.5 rounded-xl w-full sm:w-auto">
              <span className="text-[11px] font-bold uppercase text-teal-800 dark:text-teal-300 px-2 flex items-center gap-1.5">
                <Printer className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                <span>Export PDF:</span>
              </span>

              <button
                type="button"
                onClick={() => setExportModalState({ isOpen: true, type: 'attendance' })}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-800 text-teal-800 dark:text-teal-200 hover:bg-teal-700 hover:text-white border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap"
                title="Export Staff Attendance & Hours Report as PDF"
              >
                <Users className="w-3 h-3 text-teal-600" />
                <span>Attendance</span>
              </button>

              <button
                type="button"
                onClick={() => setExportModalState({ isOpen: true, type: 'patients' })}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-800 text-sky-800 dark:text-sky-200 hover:bg-sky-700 hover:text-white border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap"
                title="Export Patient Clinical Record Dossier as PDF"
              >
                <FileText className="w-3 h-3 text-sky-600" />
                <span>Patient Records</span>
              </button>

              <button
                type="button"
                onClick={() => setExportModalState({ isOpen: true, type: 'financials' })}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-800 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-700 hover:text-white border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap"
                title="Export Hospital Revenue & Financial Statement as PDF"
              >
                <DollarSign className="w-3 h-3 text-emerald-600" />
                <span>Financials</span>
              </button>
            </div>

            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="flex items-center justify-center gap-1.5 bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 text-xs font-semibold px-3.5 py-2 rounded-xl border border-rose-200 dark:border-rose-800 transition-colors w-full sm:w-auto cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Log Out</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-100 p-1.5 rounded-xl border border-slate-200/90 overflow-x-auto no-scrollbar lg:flex-wrap w-full">
          <button
            onClick={() => setActiveTab('financials')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'financials'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'text-slate-700 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            <DollarSign className="w-3.5 h-3.5" />
            <span>Earnings &amp; Expenses</span>
            <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-mono font-bold tabular-nums ${
              activeTab === 'financials' ? 'bg-emerald-800 text-emerald-100' : 'bg-emerald-100 text-emerald-800'
            }`}>
              Rs. {financials.todayEarnings.toLocaleString()}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('expense_reports')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'expense_reports'
                ? 'bg-rose-700 text-white shadow-xs'
                : 'text-slate-700 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Expense Report History</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold ${
              activeTab === 'expense_reports' ? 'bg-rose-800 text-rose-100' : 'bg-rose-100 text-rose-800'
            }`}>
              {expensesCount}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('activities')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'activities'
                ? 'bg-teal-700 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Activity Log</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
              activeTab === 'activities' ? 'bg-teal-800 text-teal-100' : 'bg-slate-200 text-slate-700'
            }`}>
              {activitiesCount}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('bookings')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'bookings'
                ? 'bg-teal-700 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Patient Bookings</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
              activeTab === 'bookings' ? 'bg-teal-800 text-teal-100' : 'bg-slate-200 text-slate-700'
            }`}>
              {bookingsCount}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('queue')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'queue'
                ? 'bg-teal-700 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Queue Tracker</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
              activeTab === 'queue' ? 'bg-teal-800 text-teal-100' : 'bg-slate-200 text-slate-700'
            }`}>
              {waitingTokensCount}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('staff')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'staff'
                ? 'bg-teal-700 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Staff Registry</span>
          </button>

          <button
            onClick={() => setActiveTab('attendance')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'attendance'
                ? 'bg-teal-700 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>Attendance</span>
          </button>

          <button
            onClick={() => setActiveTab('saved_documents')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'saved_documents'
                ? 'bg-rose-700 text-white shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileCheck className="w-3.5 h-3.5 text-rose-500" />
            <span>PDF Vault ({store.getSavedDocuments().length})</span>
          </button>

          <button
            onClick={() => setActiveTab('analytics')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'analytics'
                ? 'bg-teal-700 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Analytics</span>
          </button>

          <button
            onClick={() => setActiveTab('settings')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'settings'
                ? 'bg-teal-700 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Settings</span>
          </button>

          <button
            onClick={() => setActiveTab('firewall_security')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'firewall_security'
                ? 'bg-teal-700 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5 text-teal-400" />
            <span>Firewall & Security</span>
            <span className="text-[9px] px-1.5 py-0.2 rounded-full font-mono font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              SHIELD ON
            </span>
          </button>

          <span className="hidden lg:inline-block w-px h-5 bg-slate-300 dark:bg-slate-700 mx-1" />

          {/* Master Export PDF Button */}
          <button
            onClick={() => setExportModalState({ isOpen: true, type: 'attendance' })}
            className="px-3 py-1.5 rounded-lg text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer bg-gradient-to-r from-teal-700 to-emerald-700 hover:from-teal-600 hover:to-emerald-600 text-white shadow-xs whitespace-nowrap shrink-0"
            title="Open PDF Export Center for Attendance, Patients, and Financials"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Export Reports (PDF)</span>
          </button>
        </div>
      </div>

      {/* Tab: Real-Time Earnings, Daily/Monthly Breakdown & Hospital Expenses (Admin Only) */}
      {activeTab === 'financials' && <HospitalFinancialsComponent currentUser={currentUser} />}

      {/* Tab: Expense Report History & Auditing View (Admin Only) */}
      {activeTab === 'expense_reports' && <ExpenseReportHistoryComponent currentUser={currentUser} />}

      {/* Tab: Activities & Audit Trail */}
      {activeTab === 'activities' && <ActivitiesExplorerComponent />}

      {/* Tab: All Patient Bookings */}
      {activeTab === 'bookings' && <PatientBookingsComponent />}

      {/* Tab: Live OPD Queue Tracker */}
      {activeTab === 'queue' && <QueueTrackerComponent currentUser={currentUser} />}

      {/* Tab 1: Staff Registry */}
      {activeTab === 'staff' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Add / Edit Form */}
          <div className="lg:col-span-1 bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
            <h3 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider border-b pb-2">
              {isEditing ? 'Edit Staff Credentials' : 'Register New Hospital Staff'}
            </h3>

            <form onSubmit={handleSaveStaff} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700">Full Name *</label>
                <input
                  type="text"
                  required
                  value={staffForm.name}
                  onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700">Assigned Role *</label>
                <select
                  value={staffForm.role}
                  onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value as Role })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs"
                >
                  <option value="admin">Super Admin / Admin (All Portals Access)</option>
                  <option value="receptionist">Receptionist (Reception Portal Only)</option>
                  <option value="doctor">Doctor (Doctors Portal Only)</option>
                  <option value="lab">Lab Technician (Lab Portal Only)</option>
                  <option value="pharmacy">Pharmacist (Pharmacy Portal Only)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700">Login Username / ID *</label>
                <input
                  type="text"
                  required
                  value={staffForm.username}
                  onChange={(e) => setStaffForm({ ...staffForm, username: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700">Secret Password *</label>
                <input
                  type="text"
                  required
                  value={staffForm.password}
                  onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700">Department / Specialty</label>
                <input
                  type="text"
                  value={staffForm.specialty || staffForm.department}
                  onChange={(e) => setStaffForm({ ...staffForm, specialty: e.target.value, department: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs py-2.5 rounded-xl transition-all"
                >
                  {isEditing ? 'Update Credentials' : 'Add Staff Account'}
                </button>
                {isEditing && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditing(false);
                      setStaffForm({
                        id: '',
                        name: '',
                        role: 'doctor',
                        username: '',
                        password: '',
                        department: 'General Medicine',
                        specialty: '',
                        phone: '',
                      });
                    }}
                    className="bg-slate-200 text-slate-700 font-bold text-xs px-3 py-2.5 rounded-xl"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Staff Registry Table */}
          <div className="lg:col-span-2 bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
            <h3 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider border-b pb-2">
              Staff Directory & Authorized Passwords ({staffList.length})
            </h3>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-600 font-bold uppercase text-[10px]">
                  <tr>
                    <th className="p-3">Staff Name</th>
                    <th className="p-3">Role / Dept</th>
                    <th className="p-3">Username</th>
                    <th className="p-3">Password</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {staffList.map((staff, idx) => (
                    <tr key={`${staff.id}-${idx}`} className="hover:bg-slate-50">
                      <td className="p-3">
                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => setSelectedPhotoStaff(staff)}
                            className="relative group w-8 h-8 rounded-full overflow-hidden bg-teal-100 text-teal-800 flex items-center justify-center font-bold text-xs shrink-0 border border-teal-200"
                            title="Click to update photo"
                          >
                            {staff.photoUrl ? (
                              <img
                                src={staff.photoUrl}
                                alt={staff.name}
                                className="w-full h-full object-cover"
                                referrerPolicy="no-referrer"
                              />
                            ) : (
                              staff.name.substring(0, 2).toUpperCase()
                            )}
                            <div className="absolute inset-0 bg-slate-900/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                              <Camera className="w-3.5 h-3.5" />
                            </div>
                          </button>
                          <div>
                            <span className="font-bold text-slate-900 block">{staff.name}</span>
                            <span className="text-[10px] text-slate-400 font-mono">{staff.id}</span>
                          </div>
                        </div>
                      </td>
                      <td className="p-3">
                        <span className="bg-slate-100 text-slate-800 text-[10px] font-bold px-2 py-0.5 rounded uppercase">
                          {staff.role}
                        </span>
                        <p className="text-[10px] text-slate-400 mt-0.5">{staff.department}</p>
                      </td>
                      <td className="p-3 font-mono font-bold text-teal-800">{staff.username}</td>
                      <td className="p-3 font-mono text-amber-800 bg-amber-50 rounded px-2 py-0.5 font-bold">
                        {staff.password}
                      </td>
                      <td className="p-3 flex items-center gap-1.5">
                        <button
                          onClick={() => setSelectedPhotoStaff(staff)}
                          className="p-1.5 text-teal-700 hover:bg-teal-50 rounded"
                          title="Upload/Change Photo"
                        >
                          <Camera className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleEditStaff(staff)}
                          className="p-1.5 text-teal-700 hover:bg-teal-50 rounded"
                          title="Edit Details"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteStaff(staff.id)}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded"
                          title="Delete"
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
        </div>
      )}

      {/* Tab 2: Attendance Report Component */}
      {activeTab === 'attendance' && <AttendanceReportComponent currentUser={currentUser} />}

      {/* Tab 3: Saved PDF & Document Vault Session */}
      {activeTab === 'saved_documents' && <SavedDocumentsArchive currentUser={currentUser} />}

      {/* Tab 3: Analytics */}
      {activeTab === 'analytics' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b pb-4">
            <div>
              <h3 className="font-extrabold text-slate-900 text-base">Hospital Analytics & Financial Performance</h3>
              <p className="text-xs text-slate-500">Live synchronized overview of hospital patient flow, real-time earnings, and expenses</p>
            </div>
            <button
              onClick={() => setActiveTab('financials')}
              className="inline-flex items-center gap-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition-all cursor-pointer shadow-xs"
            >
              <TrendingUp className="w-4 h-4" />
              <span>Open Detailed Earnings & Expenses</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-teal-50 border border-teal-200 p-4 rounded-xl">
              <span className="text-[10px] font-bold uppercase text-teal-800 block">Total Real-Time Earnings</span>
              <span className="text-2xl font-black font-mono text-teal-900">Rs. {financials.totalEarnings.toLocaleString()}</span>
              <span className="text-[10px] text-teal-700 block mt-1">Today: Rs. {financials.todayEarnings.toLocaleString()}</span>
            </div>
            <div className="bg-rose-50 border border-rose-200 p-4 rounded-xl">
              <span className="text-[10px] font-bold uppercase text-rose-800 block">Total Hospital Expenses</span>
              <span className="text-2xl font-black font-mono text-rose-900">Rs. {financials.totalExpenses.toLocaleString()}</span>
              <span className="text-[10px] text-rose-700 block mt-1">Today: Rs. {financials.todayExpenses.toLocaleString()}</span>
            </div>
            <div className="bg-indigo-50 border border-indigo-200 p-4 rounded-xl">
              <span className="text-[10px] font-bold uppercase text-indigo-800 block">Net Hospital Profit</span>
              <span className={`text-2xl font-black font-mono ${financials.totalNetProfit >= 0 ? 'text-indigo-900' : 'text-rose-700'}`}>
                Rs. {financials.totalNetProfit.toLocaleString()}
              </span>
              <span className="text-[10px] text-indigo-700 block mt-1">Month: Rs. {financials.monthlyNetProfit.toLocaleString()}</span>
            </div>
            <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl">
              <span className="text-[10px] font-bold uppercase text-slate-500 block">Patient Footfall</span>
              <span className="text-2xl font-black font-mono text-slate-900">{tokensCount} Patients</span>
              <span className="text-[10px] text-slate-500 block mt-1">Registered Staff: {staffList.length}</span>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Hospital Settings */}
      {activeTab === 'settings' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm max-w-2xl mx-auto space-y-6">
          <h3 className="font-extrabold text-slate-900 text-base">Hospital Settings Configuration</h3>

          <form onSubmit={handleSaveSettings} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Hospital Name</label>
              <input
                type="text"
                value={settings.hospitalName}
                onChange={(e) => setSettings({ ...settings, hospitalName: e.target.value })}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Tagline</label>
              <input
                type="text"
                value={settings.tagline}
                onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Address</label>
              <input
                type="text"
                value={settings.address}
                onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Phone Number</label>
              <input
                type="text"
                value={settings.phone}
                onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Official Email Address</label>
              <input
                type="email"
                value={settings.email || ''}
                onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Emergency Helpline</label>
              <input
                type="text"
                value={settings.emergencyContact || ''}
                onChange={(e) => setSettings({ ...settings, emergencyContact: e.target.value })}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Default Consultation Fee (Rs.)</label>
              <input
                type="number"
                value={settings.defaultConsultationFee || 2000}
                onChange={(e) => setSettings({ ...settings, defaultConsultationFee: Number(e.target.value) })}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-mono"
              />
            </div>
            <button
              type="submit"
              className="w-full bg-teal-700 hover:bg-teal-600 text-white font-extrabold text-xs py-3 rounded-xl uppercase tracking-wider transition-all"
            >
              Save Configuration
            </button>
          </form>

          {/* Data Backup & System Operational Readiness */}
          <div className="pt-6 border-t border-slate-200 space-y-4">
            <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm">
              <Database className="w-4 h-4 text-teal-700" />
              <span>Hospital Database Backup & Operational Readiness</span>
            </div>
            <p className="text-xs text-slate-500">
              Export complete hospital state (patients, tokens, prescriptions, pharmacy stock, and documents) or restore from an existing JSON backup.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <button
                onClick={() => {
                  const backupJson = store.exportBackupData();
                  const blob = new Blob([backupJson], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `ahc_hospital_backup_${new Date().toISOString().slice(0, 10)}.json`;
                  a.click();
                  URL.revokeObjectURL(url);
                  store.addToast('Backup Exported', 'Hospital JSON backup file generated and downloaded', 'success', 'Backup');
                }}
                className="flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs py-2.5 px-3 rounded-xl transition-all"
              >
                <Download className="w-4 h-4 text-teal-400" />
                Export Backup
              </button>

              <label className="flex items-center justify-center gap-2 bg-teal-50 hover:bg-teal-100 text-teal-900 border border-teal-200 font-bold text-xs py-2.5 px-3 rounded-xl cursor-pointer transition-all">
                <Upload className="w-4 h-4 text-teal-700" />
                Restore Backup
                <input
                  type="file"
                  accept=".json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = (event) => {
                        const content = event.target?.result as string;
                        if (content) {
                          store.importBackupData(content);
                        }
                      };
                      reader.readAsText(file);
                    }
                  }}
                />
              </label>

              <button
                onClick={() => {
                  if (confirm('Are you sure you want to reset the hospital database to the initial baseline data?')) {
                    store.resetToDefaultData();
                  }
                }}
                className="flex items-center justify-center gap-2 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 font-bold text-xs py-2.5 px-3 rounded-xl transition-all"
              >
                <RotateCcw className="w-4 h-4 text-rose-600" />
                Reset Baseline
              </button>
            </div>
          </div>

          {/* Supabase Cloud Backend Integration Section */}
          <div className="pt-6 border-t border-slate-200 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm">
                <Server className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Supabase Cloud Database & Tables Sync</span>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
                Active Project
              </span>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Hospital forms (Patients, Tokens, Invoices & Bills, Prescriptions, Lab Orders, Medicine Inventory, Staff Attendance, Home Nursing) are connected to push live submissions into your Supabase PostgreSQL backend.
            </p>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2 text-xs font-mono">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 font-sans font-semibold shrink-0">Project ID:</span>
                <span className="text-emerald-700 font-bold truncate">{SUPABASE_PROJECT_ID}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 font-sans font-semibold shrink-0">Endpoint:</span>
                <span className="text-slate-700 truncate min-w-0 max-w-xs">{SUPABASE_URL}</span>
              </div>
            </div>

            {/* Test Connection Result Notice */}
            {supabaseStatus && (
              <div
                className={`p-3 rounded-xl text-xs flex items-start gap-2 ${
                  supabaseStatus.success
                    ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                    : 'bg-amber-50 text-amber-900 border border-amber-200'
                }`}
              >
                {supabaseStatus.success ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="font-bold">{supabaseStatus.testing ? 'Checking Connection...' : supabaseStatus.message}</p>
                  {!supabaseStatus.success && !supabaseStatus.testing && (
                    <p className="text-[11px] mt-1 text-amber-800">
                      If tables do not exist yet, copy and execute the SQL schema below in your Supabase SQL Editor.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Actions for Supabase */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <button
                type="button"
                onClick={handleTestSupabase}
                disabled={supabaseStatus?.testing}
                className="flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs py-2.5 px-3 rounded-xl transition-all disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${supabaseStatus?.testing ? 'animate-spin' : ''}`} />
                Test Connection
              </button>

              <button
                type="button"
                onClick={handleSyncAllSupabase}
                disabled={supabaseSyncing}
                className="flex items-center justify-center gap-2 bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs py-2.5 px-3 rounded-xl transition-all disabled:opacity-50"
              >
                <Server className="w-3.5 h-3.5" />
                {supabaseSyncing ? 'Syncing...' : 'Sync All Data Now'}
              </button>

              <button
                type="button"
                onClick={handleCopySql}
                className="flex items-center justify-center gap-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200 font-bold text-xs py-2.5 px-3 rounded-xl transition-all"
              >
                {sqlCopied ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-indigo-700" />}
                {sqlCopied ? 'SQL Copied!' : 'Copy SQL Table Schema'}
              </button>
            </div>

            {/* Instruction Accordion/Box */}
            <div className="bg-slate-100 rounded-xl p-3 text-xs text-slate-600 space-y-1.5">
              <p className="font-bold text-slate-800 flex items-center gap-1.5">
                <span>📋 One-time Supabase Setup:</span>
              </p>
              <ol className="list-decimal list-inside space-y-1 text-[11px] text-slate-700">
                <li>Click <strong>"Copy SQL Table Schema"</strong> above.</li>
                <li>Open your Supabase project dashboard (<a href={`https://supabase.com/dashboard/project/${SUPABASE_PROJECT_ID}`} target="_blank" rel="noreferrer" className="text-emerald-700 underline font-semibold inline-flex items-center gap-0.5">Project Dashboard <ExternalLink className="w-3 h-3 inline" /></a>).</li>
                <li>Go to the <strong>SQL Editor</strong> tab on the left sidebar.</li>
                <li>Paste the script and click <strong>Run</strong> to create all tables (patients, tokens, bills, prescriptions, lab_orders, medicines, staff, attendance, home_nursing, saved_documents).</li>
                <li>Return here and click <strong>"Sync All Data Now"</strong> to populate your tables!</li>
              </ol>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Military-Grade Hospital Web Application Firewall & Security Control Center */}
      {activeTab === 'firewall_security' && (
        <HospitalFirewallSecurityComponent currentUser={currentUser} />
      )}

      {/* Staff Profile Photo Upload Modal */}
      {selectedPhotoStaff && (
        <ProfilePhotoModal
          user={selectedPhotoStaff}
          userType="staff"
          onClose={() => setSelectedPhotoStaff(null)}
        />
      )}

      {/* Hospital Reports PDF Export Modal */}
      {exportModalState.isOpen && (
        <ExportReportsModal
          initialReportType={exportModalState.type}
          initialPatientId={exportModalState.patientId}
          currentUser={currentUser}
          onClose={() => setExportModalState((prev) => ({ ...prev, isOpen: false }))}
        />
      )}
    </div>
  );
};
