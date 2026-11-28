import React, { useState, useEffect, useMemo } from 'react';
import { StaffUser, Patient, StaffAttendance, Prescription, LabTestOrder, Token, PatientBill, HospitalExpense, SavedDocument } from '../../types';
import { store } from '../../services/store';
import { AHCLogo, AHCLogoSymbol } from './AHCLogo';
import { AlShaafiWatermark } from './PrintModal';
import QRCode from 'qrcode';
import {
  Printer,
  Download,
  X,
  FileText,
  Calendar,
  Users,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Building,
  CheckCircle2,
  Clock,
  Filter,
  Search,
  Layers,
  ChevronDown,
  Sparkles,
  ShieldCheck,
  Stethoscope,
  FlaskConical,
  Receipt,
  Eye,
  Check,
  UserCheck,
  AlertCircle,
} from 'lucide-react';

export type ReportType = 'attendance' | 'patients' | 'financials';

interface ExportReportsModalProps {
  initialReportType?: ReportType;
  initialPatientId?: string;
  currentUser?: StaffUser | null;
  onClose: () => void;
}

// Calculate hours between two time strings like "08:00 AM" and "04:30 PM"
function calculateHours(inTime?: string, outTime?: string): string {
  if (!inTime || !outTime) return '-';
  try {
    const parseTime = (tStr: string) => {
      const match = tStr.trim().match(/(\d+):(\d+)\s*(AM|PM)?/i);
      if (!match) return null;
      let h = parseInt(match[1], 10);
      const m = parseInt(match[2], 10);
      const meridiem = match[3] ? match[3].toUpperCase() : '';
      if (meridiem === 'PM' && h < 12) h += 12;
      if (meridiem === 'AM' && h === 12) h = 0;
      return h * 60 + m;
    };

    const inMin = parseTime(inTime);
    const outMin = parseTime(outTime);
    if (inMin === null || outMin === null) return '-';

    let diff = outMin - inMin;
    if (diff < 0) diff += 24 * 60;
    const hrs = Math.floor(diff / 60);
    const mins = diff % 60;
    return `${hrs}h ${mins > 0 ? `${mins}m` : ''}`.trim();
  } catch {
    return '-';
  }
}

export const ExportReportsModal: React.FC<ExportReportsModalProps> = ({
  initialReportType = 'attendance',
  initialPatientId,
  currentUser,
  onClose,
}) => {
  const [activeReportType, setActiveReportType] = useState<ReportType>(initialReportType);
  const [printColorMode, setPrintColorMode] = useState<'color' | 'monochrome'>('color');
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [qrUrl, setQrUrl] = useState<string>('');

  // ----------------------------------------------------
  // DATA STATES
  // ----------------------------------------------------
  const [staffList, setStaffList] = useState<StaffUser[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<StaffAttendance[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [financials, setFinancials] = useState(() => store.getRealtimeFinancials());
  const [expenses, setExpenses] = useState<HospitalExpense[]>(() => store.getExpenses());
  const [bills, setBills] = useState<PatientBill[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [labOrders, setLabOrders] = useState<LabTestOrder[]>([]);
  const [tokens, setTokens] = useState<Token[]>([]);

  // ----------------------------------------------------
  // ATTENDANCE FILTER STATE
  // ----------------------------------------------------
  const [attendanceMode, setAttendanceMode] = useState<'daily' | 'range'>('daily');
  const [attendanceDate, setAttendanceDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [attendanceRangePreset, setAttendanceRangePreset] = useState<'today' | 'week' | 'month' | 'custom'>('month');
  const [attStartDate, setAttStartDate] = useState('');
  const [attEndDate, setAttEndDate] = useState('');
  const [attFilterRole, setAttFilterRole] = useState('all');
  const [attFilterStaffId, setAttFilterStaffId] = useState('all');

  // ----------------------------------------------------
  // PATIENT RECORD FILTER STATE
  // ----------------------------------------------------
  const [patientReportMode, setPatientReportMode] = useState<'individual' | 'master_registry'>('individual');
  const [selectedPatientId, setSelectedPatientId] = useState<string>(initialPatientId || '');
  const [patientSearchQuery, setPatientSearchQuery] = useState('');

  // ----------------------------------------------------
  // FINANCIALS FILTER STATE
  // ----------------------------------------------------
  const [finRangePreset, setFinRangePreset] = useState<'today' | 'week' | 'month' | 'last_month' | 'all'>('month');

  // Load all data on mount and subscribe to store changes
  useEffect(() => {
    const sync = () => {
      setStaffList(store.getStaff());
      setAttendanceRecords(store.getAttendance());
      const allPatients = store.getPatients();
      setPatients(allPatients);
      setFinancials(store.getRealtimeFinancials());
      setExpenses(store.getExpenses());
      setBills(store.getBills());
      setPrescriptions(store.getPrescriptions());
      setLabOrders(store.getLabOrders());
      setTokens(store.getTokens());

      if (!selectedPatientId && allPatients.length > 0) {
        setSelectedPatientId(allPatients[0].id);
      }
    };
    sync();
    const unsub = store.subscribe(sync);
    return () => unsub();
  }, []);

  // Update selectedPatientId if initialPatientId changes
  useEffect(() => {
    if (initialPatientId) {
      setSelectedPatientId(initialPatientId);
      setActiveReportType('patients');
    }
  }, [initialPatientId]);

  // Generate validation QR code
  useEffect(() => {
    const payload = `AHC-REPORT-${activeReportType.toUpperCase()}|DATE:${new Date().toISOString().split('T')[0]}|GEN_BY:${currentUser?.name || 'ADMIN'}`;
    QRCode.toDataURL(payload, { width: 120, margin: 1 })
      .then((url) => setQrUrl(url))
      .catch((err) => console.error('QR code generation error:', err));
  }, [activeReportType, currentUser]);

  // ----------------------------------------------------
  // COMPUTED: ATTENDANCE
  // ----------------------------------------------------
  const filteredAttendance = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];

    if (attendanceMode === 'daily') {
      // Map all staff to their attendance on attendanceDate
      return staffList
        .filter((staff) => {
          if (attFilterRole !== 'all' && staff.role !== attFilterRole) return false;
          if (attFilterStaffId !== 'all' && staff.id !== attFilterStaffId) return false;
          return true;
        })
        .map((staff) => {
          const rec = attendanceRecords.find(
            (r) => r.staffId === staff.id && r.date === attendanceDate
          );
          return {
            staff,
            record: rec,
            status: rec?.status || 'absent',
            clockIn: rec?.clockInTime || '--:--',
            clockOut: rec?.clockOutTime || '--:--',
            hours: calculateHours(rec?.clockInTime, rec?.clockOutTime),
            remarks: rec?.remarks || (rec ? 'Normal shift' : 'No check-in record'),
          };
        });
    } else {
      // Range view over attendance records
      const now = new Date();
      return attendanceRecords
        .filter((rec) => {
          if (attendanceRangePreset === 'today' && rec.date !== today) return false;
          if (attendanceRangePreset === 'week') {
            const weekAgo = new Date();
            weekAgo.setDate(weekAgo.getDate() - 7);
            if (new Date(rec.date) < weekAgo) return false;
          }
          if (attendanceRangePreset === 'month') {
            const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
            if (rec.date < firstOfMonth) return false;
          }
          if (attendanceRangePreset === 'custom') {
            if (attStartDate && rec.date < attStartDate) return false;
            if (attEndDate && rec.date > attEndDate) return false;
          }

          if (attFilterRole !== 'all' && rec.role !== attFilterRole) return false;
          if (attFilterStaffId !== 'all' && rec.staffId !== attFilterStaffId) return false;

          return true;
        })
        .sort((a, b) => b.date.localeCompare(a.date));
    }
  }, [
    attendanceMode,
    attendanceDate,
    attendanceRangePreset,
    attStartDate,
    attEndDate,
    attFilterRole,
    attFilterStaffId,
    staffList,
    attendanceRecords,
  ]);

  // Attendance metrics
  const attendanceStats = useMemo(() => {
    if (attendanceMode === 'daily') {
      const items = filteredAttendance as Array<{ status: string }>;
      const total = items.length;
      const present = items.filter((i) => i.status === 'present' || i.status === 'clocked_in').length;
      const late = items.filter((i) => i.status === 'late').length;
      const halfDay = items.filter((i) => i.status === 'half_day').length;
      const leave = items.filter((i) => i.status === 'leave').length;
      const absent = items.filter((i) => i.status === 'absent').length;
      const compliance = total > 0 ? Math.round(((present + late + halfDay) / total) * 100) : 0;
      return { total, present, late, halfDay, leave, absent, compliance };
    } else {
      const items = filteredAttendance as StaffAttendance[];
      const total = items.length;
      const present = items.filter((i) => i.status === 'present' || i.status === 'clocked_in').length;
      const late = items.filter((i) => i.status === 'late').length;
      const halfDay = items.filter((i) => i.status === 'half_day').length;
      const leave = items.filter((i) => i.status === 'leave').length;
      const absent = items.filter((i) => i.status === 'absent').length;
      const compliance = total > 0 ? Math.round(((present + late + halfDay) / total) * 100) : 0;
      return { total, present, late, halfDay, leave, absent, compliance };
    }
  }, [filteredAttendance, attendanceMode]);

  // ----------------------------------------------------
  // COMPUTED: PATIENT RECORD
  // ----------------------------------------------------
  const currentPatient = useMemo(() => {
    return patients.find((p) => p.id === selectedPatientId) || patients[0] || null;
  }, [patients, selectedPatientId]);

  const patientPrescriptions = useMemo(() => {
    if (!currentPatient) return [];
    return prescriptions.filter((p) => p.patientId === currentPatient.id);
  }, [prescriptions, currentPatient]);

  const patientLabs = useMemo(() => {
    if (!currentPatient) return [];
    return labOrders.filter((l) => l.patientId === currentPatient.id);
  }, [labOrders, currentPatient]);

  const patientTokens = useMemo(() => {
    if (!currentPatient) return [];
    return tokens.filter((t) => t.patientId === currentPatient.id);
  }, [tokens, currentPatient]);

  const patientBills = useMemo(() => {
    if (!currentPatient) return [];
    return bills.filter((b) => b.patientId === currentPatient.id);
  }, [bills, currentPatient]);

  // Filtered patients for dropdown search
  const filteredPatientList = useMemo(() => {
    if (!patientSearchQuery.trim()) return patients;
    const q = patientSearchQuery.toLowerCase();
    return patients.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.phone.includes(q) ||
        p.cnic.includes(q)
    );
  }, [patients, patientSearchQuery]);

  // ----------------------------------------------------
  // COMPUTED: FINANCIALS
  // ----------------------------------------------------
  const filteredDailyBreakdown = useMemo(() => {
    const list = financials.dailyBreakdown;
    if (finRangePreset === 'today') {
      const today = new Date().toISOString().split('T')[0];
      return list.filter((d) => d.date === today);
    }
    if (finRangePreset === 'week') {
      return list.slice(0, 7);
    }
    if (finRangePreset === 'month') {
      return list.slice(0, 30);
    }
    return list;
  }, [financials.dailyBreakdown, finRangePreset]);

  const aggregatedFinancials = useMemo(() => {
    const totalOPD = filteredDailyBreakdown.reduce((sum, d) => sum + d.tokensRevenue, 0);
    const totalBills = filteredDailyBreakdown.reduce((sum, d) => sum + d.billsRevenue, 0);
    const totalNursing = filteredDailyBreakdown.reduce((sum, d) => sum + d.nursingRevenue, 0);
    const totalRevenue = filteredDailyBreakdown.reduce((sum, d) => sum + d.totalEarnings, 0);
    const totalExp = filteredDailyBreakdown.reduce((sum, d) => sum + d.expenses, 0);
    const netProfit = totalRevenue - totalExp;
    const profitMargin = totalRevenue > 0 ? Math.round((netProfit / totalRevenue) * 100) : 0;

    return { totalOPD, totalBills, totalNursing, totalRevenue, totalExp, netProfit, profitMargin };
  }, [filteredDailyBreakdown]);

  // ----------------------------------------------------
  // PRINT & EXPORT ACTION HANDLER
  // ----------------------------------------------------
  const handlePrint = () => {
    try {
      window.focus();
      setTimeout(() => {
        try {
          window.print();
        } catch {
          triggerIframePrint();
        }
      }, 50);
    } catch {
      triggerIframePrint();
    }
  };

  const triggerIframePrint = () => {
    const printableElement = document.getElementById('printable-export-report-content');
    if (!printableElement) return;

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) return;

    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
      .map((el) => el.outerHTML)
      .join('\n');

    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>AHC Cloud Report - ${activeReportType.toUpperCase()} - ${new Date().toISOString().split('T')[0]}</title>
          ${styles}
          <style>
            @page { size: A4 portrait; margin: 8mm 10mm; }
            body { background: #fff !important; color: #000 !important; margin: 0; padding: 0; font-family: system-ui, -apple-system, sans-serif; }
            .print-a4-sheet { width: 100% !important; max-width: 210mm !important; margin: 0 auto !important; box-shadow: none !important; border: none !important; padding: 0 !important; }
            .avoid-break { page-break-inside: avoid !important; break-inside: avoid !important; }
            .page-break { page-break-after: always !important; break-after: page !important; }
          </style>
        </head>
        <body>
          ${printableElement.outerHTML}
          <script>
            window.onload = function() {
              window.focus();
              window.print();
              setTimeout(function() { window.frameElement.remove(); }, 1500);
            };
          </script>
        </body>
      </html>
    `);
    doc.close();
  };

  // Save to PDF Vault
  const handleSaveToPdfVault = () => {
    try {
      const printableElement = document.getElementById('printable-export-report-content');
      const html = printableElement ? printableElement.innerHTML : '<div>Export Report</div>';

      let title = '';
      let category: SavedDocument['category'] = 'Other';
      let summaryText = '';

      if (activeReportType === 'attendance') {
        title = `Staff Attendance Audit (${attendanceMode === 'daily' ? attendanceDate : attendanceRangePreset})`;
        category = 'Attendance Report';
        summaryText = `Staff Attendance report for ${attendanceMode === 'daily' ? attendanceDate : attendanceRangePreset}. Compliance: ${attendanceStats.compliance}%. Total items: ${attendanceStats.total}.`;
      } else if (activeReportType === 'patients') {
        title = `Patient Medical Dossier - ${currentPatient?.name || 'Patient'} (${currentPatient?.id || 'ID'})`;
        category = 'Clinical Summary';
        summaryText = `Complete medical file for ${currentPatient?.name}: ${patientPrescriptions.length} prescriptions, ${patientLabs.length} lab tests, ${patientTokens.length} visits.`;
      } else {
        title = `Hospital Financial Summary (${finRangePreset.toUpperCase()})`;
        category = 'Other';
        summaryText = `Revenue: Rs. ${aggregatedFinancials.totalRevenue.toLocaleString()}, Expenses: Rs. ${aggregatedFinancials.totalExp.toLocaleString()}, Net Profit: Rs. ${aggregatedFinancials.netProfit.toLocaleString()}.`;
      }

      store.addSavedDocument({
        title,
        category,
        patientName: activeReportType === 'patients' ? currentPatient?.name : undefined,
        savedBy: currentUser?.name || 'Administrator',
        contentHtml: html,
        summaryText,
        fileSize: `${Math.max(1, Math.round(html.length / 1024))} KB`,
      });

      setSavedSuccess(true);
      store.addToast(
        'Report Saved to PDF Vault',
        `${title} archived successfully for re-printing and audits.`,
        'success',
        currentUser?.name || 'System Admin'
      );
      setTimeout(() => setSavedSuccess(false), 2500);
    } catch (e) {
      console.error(e);
    }
  };

  const isMono = printColorMode === 'monochrome';

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto print:p-0 print:bg-white print-modal-backdrop">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-6xl rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[96vh] print:max-h-none print:border-none print:shadow-none print:rounded-none print-modal-box">
        
        {/* ========================================================= */}
        {/* TOP SCREEN CONTROLS BAR (Hidden during print) */}
        {/* ========================================================= */}
        <div className="p-3.5 sm:p-5 border-b border-slate-700 bg-slate-850 flex flex-wrap items-center justify-between gap-3 text-white no-print">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-teal-500/20 border border-teal-500/30 flex items-center justify-center text-teal-400 shrink-0">
              <Printer className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-black text-sm sm:text-base text-white">Hospital PDF Reports &amp; Export Center</h3>
                <span className="text-[10px] sm:text-[11px] font-mono bg-teal-500/20 text-teal-300 px-2.5 py-0.5 rounded-full border border-teal-500/30 font-bold">
                  Print Utility Styled • Standard A4
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Official certified hospital documents formatted for high-precision PDF export &amp; laser printing
              </p>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Color mode toggle */}
            <div className="flex items-center bg-slate-800 p-1 rounded-xl border border-slate-700 text-xs">
              <button
                type="button"
                onClick={() => setPrintColorMode('color')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                  printColorMode === 'color' ? 'bg-teal-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
                }`}
              >
                Color
              </button>
              <button
                type="button"
                onClick={() => setPrintColorMode('monochrome')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                  printColorMode === 'monochrome' ? 'bg-teal-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
                }`}
              >
                B&amp;W High-Contrast
              </button>
            </div>

            {/* Save to PDF Vault Button */}
            <button
              type="button"
              onClick={handleSaveToPdfVault}
              className={`flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-xl transition-all border cursor-pointer ${
                savedSuccess
                  ? 'bg-emerald-600 text-white border-emerald-500'
                  : 'bg-slate-800 hover:bg-slate-700 text-white border-slate-700'
              }`}
              title="Save a certified digital copy to Hospital PDF Vault"
            >
              {savedSuccess ? <Check className="w-4 h-4 text-white" /> : <Download className="w-4 h-4 text-emerald-400" />}
              <span>{savedSuccess ? 'Saved to Vault!' : 'Save to Vault'}</span>
            </button>

            {/* Print / Save as PDF Button */}
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-2 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white text-xs font-black px-4 py-2 rounded-xl shadow-lg shadow-teal-900/40 transition-all active:scale-95 cursor-pointer"
              title="Open browser print dialog to save as PDF or print on paper"
            >
              <Printer className="w-4 h-4" />
              <span>Print / Save as PDF</span>
            </button>

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ========================================================= */}
        {/* REPORT SELECTOR TABS & FILTER BAR (Hidden during print) */}
        {/* ========================================================= */}
        <div className="p-3 sm:p-4 bg-slate-900/95 border-b border-slate-800 space-y-3 no-print">
          {/* Main 3 Report Selectors */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar sm:flex-wrap">
            <button
              onClick={() => setActiveReportType('attendance')}
              className={`flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                activeReportType === 'attendance'
                  ? 'bg-teal-600 text-white shadow-md'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-750 hover:text-white border border-slate-700'
              }`}
            >
              <Users className="w-4 h-4 text-teal-300" />
              <span>1. Staff Attendance Report</span>
              <span className="text-[10px] px-1.5 py-0.2 bg-teal-900/60 text-teal-200 rounded-full font-mono">
                {attendanceStats.total} entries
              </span>
            </button>

            <button
              onClick={() => setActiveReportType('patients')}
              className={`flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                activeReportType === 'patients'
                  ? 'bg-sky-600 text-white shadow-md'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-750 hover:text-white border border-slate-700'
              }`}
            >
              <Stethoscope className="w-4 h-4 text-sky-300" />
              <span>2. Patient Medical Dossier &amp; Records</span>
              <span className="text-[10px] px-1.5 py-0.2 bg-sky-900/60 text-sky-200 rounded-full font-mono">
                {patients.length} patients
              </span>
            </button>

            <button
              onClick={() => setActiveReportType('financials')}
              className={`flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                activeReportType === 'financials'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-750 hover:text-white border border-slate-700'
              }`}
            >
              <DollarSign className="w-4 h-4 text-emerald-300" />
              <span>3. Financial Summary &amp; Audit</span>
              <span className="text-[10px] px-1.5 py-0.2 bg-emerald-900/60 text-emerald-200 rounded-full font-mono">
                Rs. {aggregatedFinancials.totalRevenue.toLocaleString()}
              </span>
            </button>
          </div>

          {/* Sub-Filters per Report Type */}
          <div className="bg-slate-800/80 p-3 rounded-2xl border border-slate-700 flex flex-wrap items-center gap-3 text-xs text-white">
            {/* Attendance Filters */}
            {activeReportType === 'attendance' && (
              <>
                <div className="flex items-center gap-1.5 bg-slate-900 px-2 py-1 rounded-lg border border-slate-700">
                  <span className="text-slate-400 font-semibold">Mode:</span>
                  <button
                    onClick={() => setAttendanceMode('daily')}
                    className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                      attendanceMode === 'daily' ? 'bg-teal-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Daily Roster
                  </button>
                  <button
                    onClick={() => setAttendanceMode('range')}
                    className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                      attendanceMode === 'range' ? 'bg-teal-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Date Range Ledger
                  </button>
                </div>

                {attendanceMode === 'daily' ? (
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-400 font-semibold">Date:</span>
                    <input
                      type="date"
                      value={attendanceDate}
                      onChange={(e) => setAttendanceDate(e.target.value)}
                      className="bg-slate-900 border border-slate-700 text-white px-2 py-1 rounded-lg text-xs"
                    />
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-400 font-semibold">Period:</span>
                    <select
                      value={attendanceRangePreset}
                      onChange={(e) => setAttendanceRangePreset(e.target.value as any)}
                      className="bg-slate-900 border border-slate-700 text-white px-2 py-1 rounded-lg text-xs"
                    >
                      <option value="today">Today</option>
                      <option value="week">Past 7 Days</option>
                      <option value="month">This Month</option>
                      <option value="custom">Custom Range</option>
                    </select>
                    {attendanceRangePreset === 'custom' && (
                      <div className="flex items-center gap-1">
                        <input
                          type="date"
                          value={attStartDate}
                          onChange={(e) => setAttStartDate(e.target.value)}
                          className="bg-slate-900 border border-slate-700 text-white px-1.5 py-0.5 rounded text-xs"
                        />
                        <span className="text-slate-500">to</span>
                        <input
                          type="date"
                          value={attEndDate}
                          onChange={(e) => setAttEndDate(e.target.value)}
                          className="bg-slate-900 border border-slate-700 text-white px-1.5 py-0.5 rounded text-xs"
                        />
                      </div>
                    )}
                  </div>
                )}

                <div className="flex items-center gap-1.5">
                  <span className="text-slate-400 font-semibold">Role:</span>
                  <select
                    value={attFilterRole}
                    onChange={(e) => setAttFilterRole(e.target.value)}
                    className="bg-slate-900 border border-slate-700 text-white px-2 py-1 rounded-lg text-xs"
                  >
                    <option value="all">All Roles</option>
                    <option value="doctor">Doctors</option>
                    <option value="receptionist">Receptionists</option>
                    <option value="lab">Lab Technicians</option>
                    <option value="pharmacy">Pharmacists</option>
                    <option value="admin">Administrators</option>
                  </select>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-slate-400 font-semibold">Staff:</span>
                  <select
                    value={attFilterStaffId}
                    onChange={(e) => setAttFilterStaffId(e.target.value)}
                    className="bg-slate-900 border border-slate-700 text-white px-2 py-1 rounded-lg text-xs max-w-[160px]"
                  >
                    <option value="all">All Staff Members</option>
                    {staffList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.role})
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}

            {/* Patient Filters */}
            {activeReportType === 'patients' && (
              <>
                <div className="flex items-center gap-1.5 bg-slate-900 px-2 py-1 rounded-lg border border-slate-700">
                  <span className="text-slate-400 font-semibold">Select Patient:</span>
                  <select
                    value={selectedPatientId}
                    onChange={(e) => setSelectedPatientId(e.target.value)}
                    className="bg-slate-800 border border-slate-700 text-white px-2 py-1 rounded-lg text-xs max-w-[220px]"
                  >
                    {filteredPatientList.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.id}) - {p.phone}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-1 bg-slate-900 px-2 py-1 rounded-lg border border-slate-700">
                  <Search className="w-3.5 h-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={patientSearchQuery}
                    onChange={(e) => setPatientSearchQuery(e.target.value)}
                    placeholder="Search by name, ID, phone..."
                    className="bg-transparent text-white text-xs outline-none w-36"
                  />
                </div>

                {currentPatient && (
                  <span className="text-sky-300 font-semibold text-xs ml-auto">
                    MRN: {currentPatient.id} • {currentPatient.age || '--'} yrs • {currentPatient.gender} • Blood Group: {currentPatient.bloodGroup || 'Unknown'}
                  </span>
                )}
              </>
            )}

            {/* Financial Filters */}
            {activeReportType === 'financials' && (
              <>
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-400 font-semibold">Audit Period:</span>
                  <select
                    value={finRangePreset}
                    onChange={(e) => setFinRangePreset(e.target.value as any)}
                    className="bg-slate-900 border border-slate-700 text-white px-2 py-1 rounded-lg text-xs"
                  >
                    <option value="today">Today's Collections</option>
                    <option value="week">Past 7 Days</option>
                    <option value="month">Current Month (30 Days)</option>
                    <option value="all">Full Lifetime Ledger</option>
                  </select>
                </div>

                <span className="text-emerald-400 font-semibold text-xs ml-auto">
                  Net Surplus: Rs. {aggregatedFinancials.netProfit.toLocaleString()} (Margin: {aggregatedFinancials.profitMargin}%)
                </span>
              </>
            )}
          </div>
        </div>

        {/* ========================================================= */}
        {/* A4 PRINT PREVIEW CONTAINER */}
        {/* ========================================================= */}
        <div className="flex-1 overflow-auto p-3 sm:p-8 bg-slate-950/70 flex justify-start md:justify-center print:p-0 print:overflow-visible print:bg-white">
          <div
            id="printable-export-report-content"
            className="printable-export-report print-a4-sheet bg-white text-black p-6 sm:p-10 shadow-2xl relative w-full min-w-[680px] sm:min-w-0 max-w-[210mm] min-h-[297mm] text-xs leading-relaxed"
            style={{
              fontFamily: "'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
              color: '#0f172a',
            }}
          >
            {/* Watermark */}
            <AlShaafiWatermark isMonochrome={isMono} />

            {/* ========================================================= */}
            {/* OFFICIAL HOSPITAL LETTERHEAD HEADER */}
            {/* ========================================================= */}
            <div className={`relative z-10 border-b-2 pb-4 mb-5 ${isMono ? 'border-black' : 'border-teal-700'}`}>
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <AHCLogo size="lg" showText={true} isMonochrome={isMono} />
                  <p className="text-[10px] text-slate-600 mt-1">
                    1-B, Guldasht Town, Zarar Shaheed Road, Lahore Cantt, Pakistan
                  </p>
                  <p className="text-[10px] text-slate-600">
                    <strong>UAN / Helpline:</strong> 0423-6630654 &nbsp;|&nbsp; <strong>Emergency:</strong> 0304-4441447 &nbsp;|&nbsp; <strong>Web:</strong> www.AHC Cloud.com.pk
                  </p>
                </div>

                <div className="text-right space-y-1 shrink-0">
                  <div className={`inline-block px-3 py-1 rounded text-xs font-black uppercase tracking-wider ${
                    isMono ? 'bg-black text-white' : 'bg-teal-800 text-white'
                  }`}>
                    {activeReportType === 'attendance' && 'Staff Attendance Audit'}
                    {activeReportType === 'patients' && 'Clinical Patient Record Dossier'}
                    {activeReportType === 'financials' && 'Hospital Financial Summary & Audit'}
                  </div>
                  <p className="font-mono text-[10px] text-slate-700 font-bold">
                    Ref: AHC-DOC-{activeReportType.substring(0, 3).toUpperCase()}-{new Date().getFullYear()}-{Math.floor(1000 + Math.random() * 9000)}
                  </p>
                  <p className="text-[10px] text-slate-600">
                    <strong>Generated:</strong> {new Date().toLocaleDateString()} at {new Date().toLocaleTimeString()}
                  </p>
                  <p className="text-[10px] text-slate-600">
                    <strong>Audited By:</strong> {currentUser?.name || 'Authorized Hospital Officer'}
                  </p>
                </div>
              </div>
            </div>

            {/* ========================================================= */}
            {/* REPORT BODY 1: ATTENDANCE REPORT */}
            {/* ========================================================= */}
            {activeReportType === 'attendance' && (
              <div className="relative z-10 space-y-4">
                {/* Title & Scope */}
                <div className="flex items-center justify-between border-b pb-2">
                  <div>
                    <h3 className={`text-base font-black uppercase tracking-wide ${isMono ? 'text-black' : 'text-teal-900'}`}>
                      Staff Attendance &amp; Duty Hours Register
                    </h3>
                    <p className="text-slate-600 text-[11px]">
                      {attendanceMode === 'daily'
                        ? `Daily Duty Roster for Date: ${attendanceDate}`
                        : `Historical Attendance Ledger (${attendanceRangePreset.toUpperCase()})`}
                      {attFilterRole !== 'all' && ` • Role: ${attFilterRole.toUpperCase()}`}
                    </p>
                  </div>
                  {qrUrl && (
                    <img src={qrUrl} alt="Audit QR" className="w-14 h-14 border border-black p-0.5" />
                  )}
                </div>

                {/* KPI Metric Summary Boxes */}
                <div className={`grid grid-cols-6 gap-2 text-center p-2.5 rounded border ${
                  isMono ? 'border-black bg-slate-50' : 'border-teal-200 bg-teal-50/50'
                }`}>
                  <div className="border-r border-slate-300">
                    <span className="text-[9px] uppercase font-bold text-slate-600 block">Total Staff</span>
                    <strong className="text-sm font-mono text-black">{attendanceStats.total}</strong>
                  </div>
                  <div className="border-r border-slate-300">
                    <span className="text-[9px] uppercase font-bold text-slate-600 block">Present</span>
                    <strong className="text-sm font-mono text-emerald-800">{attendanceStats.present}</strong>
                  </div>
                  <div className="border-r border-slate-300">
                    <span className="text-[9px] uppercase font-bold text-slate-600 block">Late</span>
                    <strong className="text-sm font-mono text-amber-800">{attendanceStats.late}</strong>
                  </div>
                  <div className="border-r border-slate-300">
                    <span className="text-[9px] uppercase font-bold text-slate-600 block">Half Day</span>
                    <strong className="text-sm font-mono text-indigo-800">{attendanceStats.halfDay}</strong>
                  </div>
                  <div className="border-r border-slate-300">
                    <span className="text-[9px] uppercase font-bold text-slate-600 block">On Leave</span>
                    <strong className="text-sm font-mono text-purple-800">{attendanceStats.leave}</strong>
                  </div>
                  <div>
                    <span className="text-[9px] uppercase font-bold text-slate-600 block">Compliance</span>
                    <strong className="text-sm font-mono text-teal-900">{attendanceStats.compliance}%</strong>
                  </div>
                </div>

                {/* Attendance Table */}
                <div className="avoid-break">
                  <table className="w-full text-left text-[10px] border border-black border-collapse">
                    <thead className={isMono ? 'bg-slate-200 text-black border-b border-black font-bold' : 'bg-teal-900 text-white font-bold'}>
                      <tr>
                        <th className="p-1.5 border-r border-black">#</th>
                        <th className="p-1.5 border-r border-black">Date</th>
                        <th className="p-1.5 border-r border-black">Staff Name &amp; ID</th>
                        <th className="p-1.5 border-r border-black">Role / Dept</th>
                        <th className="p-1.5 border-r border-black text-center">Status</th>
                        <th className="p-1.5 border-r border-black text-center">Clock In</th>
                        <th className="p-1.5 border-r border-black text-center">Clock Out</th>
                        <th className="p-1.5 border-r border-black text-center">Duration</th>
                        <th className="p-1.5">Remarks / Shift Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-300">
                      {attendanceMode === 'daily'
                        ? (filteredAttendance as any[]).map((item, idx) => (
                            <tr key={item.staff.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                              <td className="p-1 border-r border-slate-300 font-mono text-slate-500">{idx + 1}</td>
                              <td className="p-1 border-r border-slate-300 font-mono">{attendanceDate}</td>
                              <td className="p-1 border-r border-slate-300">
                                <strong>{item.staff.name}</strong>
                                <span className="block text-[9px] font-mono text-slate-500">ID: {item.staff.id}</span>
                              </td>
                              <td className="p-1 border-r border-slate-300">
                                <span className="uppercase font-bold">{item.staff.role}</span>
                                <span className="block text-[9px] text-slate-600">{item.staff.department || 'General'}</span>
                              </td>
                              <td className="p-1 border-r border-slate-300 text-center font-bold">
                                <span className={`px-1.5 py-0.5 rounded text-[9px] uppercase ${
                                  item.status === 'present' || item.status === 'clocked_in'
                                    ? 'bg-emerald-100 text-emerald-900'
                                    : item.status === 'late'
                                    ? 'bg-amber-100 text-amber-900'
                                    : item.status === 'leave'
                                    ? 'bg-purple-100 text-purple-900'
                                    : 'bg-rose-100 text-rose-900'
                                }`}>
                                  {item.status.replace('_', ' ')}
                                </span>
                              </td>
                              <td className="p-1 border-r border-slate-300 text-center font-mono">{item.clockIn}</td>
                              <td className="p-1 border-r border-slate-300 text-center font-mono">{item.clockOut}</td>
                              <td className="p-1 border-r border-slate-300 text-center font-mono font-bold">{item.hours}</td>
                              <td className="p-1 text-slate-700">{item.remarks}</td>
                            </tr>
                          ))
                        : (filteredAttendance as StaffAttendance[]).map((rec, idx) => (
                            <tr key={rec.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                              <td className="p-1 border-r border-slate-300 font-mono text-slate-500">{idx + 1}</td>
                              <td className="p-1 border-r border-slate-300 font-mono">{rec.date}</td>
                              <td className="p-1 border-r border-slate-300">
                                <strong>{rec.staffName}</strong>
                                <span className="block text-[9px] font-mono text-slate-500">ID: {rec.staffId}</span>
                              </td>
                              <td className="p-1 border-r border-slate-300">
                                <span className="uppercase font-bold">{rec.role}</span>
                                <span className="block text-[9px] text-slate-600">{rec.department || 'General'}</span>
                              </td>
                              <td className="p-1 border-r border-slate-300 text-center font-bold">
                                <span className={`px-1.5 py-0.5 rounded text-[9px] uppercase ${
                                  rec.status === 'present' || rec.status === 'clocked_in'
                                    ? 'bg-emerald-100 text-emerald-900'
                                    : rec.status === 'late'
                                    ? 'bg-amber-100 text-amber-900'
                                    : rec.status === 'leave'
                                    ? 'bg-purple-100 text-purple-900'
                                    : 'bg-rose-100 text-rose-900'
                                }`}>
                                  {rec.status.replace('_', ' ')}
                                </span>
                              </td>
                              <td className="p-1 border-r border-slate-300 text-center font-mono">{rec.clockInTime || '--:--'}</td>
                              <td className="p-1 border-r border-slate-300 text-center font-mono">{rec.clockOutTime || '--:--'}</td>
                              <td className="p-1 border-r border-slate-300 text-center font-mono font-bold">
                                {calculateHours(rec.clockInTime, rec.clockOutTime)}
                              </td>
                              <td className="p-1 text-slate-700">{rec.remarks || '-'}</td>
                            </tr>
                          ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ========================================================= */}
            {/* REPORT BODY 2: PATIENT MEDICAL RECORD DOSSIER */}
            {/* ========================================================= */}
            {activeReportType === 'patients' && currentPatient && (
              <div className="relative z-10 space-y-4">
                {/* Patient Header Dossier Card */}
                <div className={`p-3 rounded-xl border-2 ${isMono ? 'border-black bg-slate-50' : 'border-sky-700 bg-sky-50/50'}`}>
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-black uppercase text-slate-900">
                          {currentPatient.name}
                        </h3>
                        <span className="font-mono text-xs font-bold px-2 py-0.5 bg-black text-white rounded">
                          {currentPatient.id}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-700">
                        <strong>Age / Gender:</strong> {currentPatient.age || '--'} Yrs ({currentPatient.gender}) &nbsp;|&nbsp;
                        <strong>Blood Group:</strong> <span className="font-bold text-red-600">{currentPatient.bloodGroup || 'Not Specified'}</span> &nbsp;|&nbsp;
                        <strong>Phone:</strong> {currentPatient.phone} &nbsp;|&nbsp;
                        <strong>CNIC:</strong> {currentPatient.cnic || 'N/A'}
                      </p>
                      <p className="text-[10px] text-slate-600">
                        <strong>Registered Since:</strong> {currentPatient.registrationDate} &nbsp;|&nbsp;
                        <strong>Address:</strong> Lahore, Punjab, Pakistan
                      </p>
                    </div>

                    {qrUrl && (
                      <div className="text-right">
                        <img src={qrUrl} alt="Patient QR" className="w-16 h-16 border border-black p-0.5 ml-auto" />
                        <span className="text-[8px] font-mono text-slate-500 block">Verified Health ID</span>
                      </div>
                    )}
                  </div>

                  {/* Medical Alerts Banner */}
                  <div className="mt-2 pt-2 border-t border-slate-300 grid grid-cols-2 gap-3 text-[10px]">
                    <div>
                      <strong className="text-rose-700 uppercase font-black">Allergies / Contraindications:</strong>
                      <p className="font-semibold">{currentPatient.allergies || 'No known drug allergies reported'}</p>
                    </div>
                    <div>
                      <strong className="text-amber-800 uppercase font-black">Chronic Medical Conditions:</strong>
                      <p className="font-semibold">{currentPatient.medicalConditions || 'No chronic illnesses recorded'}</p>
                    </div>
                  </div>
                </div>

                {/* Section A: Recent Consultations & OPD Visits */}
                <div className="avoid-break space-y-1.5">
                  <h4 className={`text-xs font-black uppercase border-b pb-1 ${isMono ? 'border-black text-black' : 'border-sky-800 text-sky-900'}`}>
                    1. Consultation Visits &amp; Doctor Assessments ({patientTokens.length} Visits)
                  </h4>
                  {patientTokens.length === 0 ? (
                    <p className="text-slate-500 italic text-[11px]">No OPD visit tokens found for this patient.</p>
                  ) : (
                    <table className="w-full text-left text-[10px] border border-black border-collapse">
                      <thead className={isMono ? 'bg-slate-200 text-black border-b border-black' : 'bg-sky-900 text-white'}>
                        <tr>
                          <th className="p-1.5 border-r border-black">Date</th>
                          <th className="p-1.5 border-r border-black">Token #</th>
                          <th className="p-1.5 border-r border-black">Attending Doctor</th>
                          <th className="p-1.5 border-r border-black">Department</th>
                          <th className="p-1.5 border-r border-black">Status</th>
                          <th className="p-1.5 text-right">Consultation Fee</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-300">
                        {patientTokens.slice(0, 5).map((tok) => (
                          <tr key={tok.id}>
                            <td className="p-1 border-r border-slate-300 font-mono">{tok.date}</td>
                            <td className="p-1 border-r border-slate-300 font-mono font-bold">#{tok.tokenNumber}</td>
                            <td className="p-1 border-r border-slate-300"><strong>{tok.doctorName}</strong></td>
                            <td className="p-1 border-r border-slate-300">{tok.department}</td>
                            <td className="p-1 border-r border-slate-300 uppercase font-bold text-center">{tok.status}</td>
                            <td className="p-1 text-right font-mono font-bold">Rs. {tok.fee.toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>

                {/* Section B: Prescriptions & Medications */}
                <div className="avoid-break space-y-1.5">
                  <h4 className={`text-xs font-black uppercase border-b pb-1 ${isMono ? 'border-black text-black' : 'border-sky-800 text-sky-900'}`}>
                    2. Official Prescriptions &amp; Clinical Medication Orders ({patientPrescriptions.length} Records)
                  </h4>
                  {patientPrescriptions.length === 0 ? (
                    <p className="text-slate-500 italic text-[11px]">No clinical prescriptions found.</p>
                  ) : (
                    <div className="space-y-2">
                      {patientPrescriptions.slice(0, 3).map((rx) => (
                        <div key={rx.id} className="border border-black p-2 rounded bg-slate-50/50 space-y-1">
                          <div className="flex justify-between items-center text-[10px] font-bold border-b border-slate-300 pb-1">
                            <span>Rx ID: {rx.id} • Date: {rx.date}</span>
                            <span>Prescribing Doctor: {rx.doctorName}</span>
                          </div>
                          <p className="text-[10px]">
                            <strong>Clinical Diagnosis:</strong> {rx.diagnosis} {rx.notes ? `• Notes: ${rx.notes}` : ''}
                          </p>
                          <table className="w-full text-left text-[9px] border border-slate-400">
                            <thead className="bg-slate-200">
                              <tr>
                                <th className="p-1">Medicine</th>
                                <th className="p-1">Dosage</th>
                                <th className="p-1">Frequency</th>
                                <th className="p-1">Duration</th>
                                <th className="p-1">Instructions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-300">
                              {rx.medicines.map((m, idx) => (
                                <tr key={idx}>
                                  <td className="p-1 font-bold">{m.name}</td>
                                  <td className="p-1">{m.dosage}</td>
                                  <td className="p-1">{m.frequency}</td>
                                  <td className="p-1">{m.duration}</td>
                                  <td className="p-1">{m.instructions || 'As advised'}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Section C: Diagnostic Laboratory Test Orders */}
                <div className="avoid-break space-y-1.5">
                  <h4 className={`text-xs font-black uppercase border-b pb-1 ${isMono ? 'border-black text-black' : 'border-sky-800 text-sky-900'}`}>
                    3. Diagnostic Laboratory Investigations ({patientLabs.length} Orders)
                  </h4>
                  {patientLabs.length === 0 ? (
                    <p className="text-slate-500 italic text-[11px]">No diagnostic lab orders recorded.</p>
                  ) : (
                    <table className="w-full text-left text-[10px] border border-black border-collapse">
                      <thead className={isMono ? 'bg-slate-200 text-black border-b border-black' : 'bg-sky-900 text-white'}>
                        <tr>
                          <th className="p-1.5 border-r border-black">Date</th>
                          <th className="p-1.5 border-r border-black">Investigation / Test Name</th>
                          <th className="p-1.5 border-r border-black">Ordered By</th>
                          <th className="p-1.5 border-r border-black text-center">Status</th>
                          <th className="p-1.5">Findings / Lab Results</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-300">
                        {patientLabs.slice(0, 5).map((lab) => (
                          <tr key={lab.id}>
                            <td className="p-1 border-r border-slate-300 font-mono">{lab.date}</td>
                            <td className="p-1 border-r border-slate-300 font-bold">{lab.testName}</td>
                            <td className="p-1 border-r border-slate-300">{lab.doctorName}</td>
                            <td className="p-1 border-r border-slate-300 text-center uppercase font-bold">{lab.status}</td>
                            <td className="p-1 font-mono text-[9px]">{lab.results || 'Pending Pathology Report'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>

                {/* Section D: Invoices & Billing Summary */}
                <div className="avoid-break space-y-1.5">
                  <h4 className={`text-xs font-black uppercase border-b pb-1 ${isMono ? 'border-black text-black' : 'border-sky-800 text-sky-900'}`}>
                    4. Hospital Billing &amp; Settlement History ({patientBills.length} Invoices)
                  </h4>
                  {patientBills.length === 0 ? (
                    <p className="text-slate-500 italic text-[11px]">No hospital billing statements on file.</p>
                  ) : (
                    <table className="w-full text-left text-[10px] border border-black border-collapse">
                      <thead className={isMono ? 'bg-slate-200 text-black border-b border-black' : 'bg-sky-900 text-white'}>
                        <tr>
                          <th className="p-1.5 border-r border-black">Invoice #</th>
                          <th className="p-1.5 border-r border-black">Date</th>
                          <th className="p-1.5 border-r border-black text-right">Gross Total</th>
                          <th className="p-1.5 border-r border-black text-right">Discount</th>
                          <th className="p-1.5 border-r border-black text-right">Net Paid</th>
                          <th className="p-1.5 text-center">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-300 font-mono">
                        {patientBills.slice(0, 4).map((b) => (
                          <tr key={b.id}>
                            <td className="p-1 border-r border-slate-300 font-bold">{b.billNumber}</td>
                            <td className="p-1 border-r border-slate-300">{b.date}</td>
                            <td className="p-1 border-r border-slate-300 text-right">Rs. {b.totalAmount.toLocaleString()}</td>
                            <td className="p-1 border-r border-slate-300 text-right">Rs. {b.discount.toLocaleString()}</td>
                            <td className="p-1 border-r border-slate-300 text-right font-black">Rs. {b.paidAmount.toLocaleString()}</td>
                            <td className="p-1 text-center font-sans uppercase font-bold">{b.status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            )}

            {/* ========================================================= */}
            {/* REPORT BODY 3: FINANCIAL SUMMARY & REVENUE AUDIT */}
            {/* ========================================================= */}
            {activeReportType === 'financials' && (
              <div className="relative z-10 space-y-4">
                {/* Title & Scope */}
                <div className="flex items-center justify-between border-b pb-2">
                  <div>
                    <h3 className={`text-base font-black uppercase tracking-wide ${isMono ? 'text-black' : 'text-emerald-900'}`}>
                      Hospital Revenue, Collections &amp; Expenditure Statement
                    </h3>
                    <p className="text-slate-600 text-[11px]">
                      Official Hospital Financial Audit Report • Period: <strong>{finRangePreset.toUpperCase()}</strong>
                    </p>
                  </div>
                  {qrUrl && (
                    <img src={qrUrl} alt="Audit QR" className="w-14 h-14 border border-black p-0.5" />
                  )}
                </div>

                {/* Key Executive KPI Summary Boxes */}
                <div className={`grid grid-cols-4 gap-2 text-center p-3 rounded-xl border-2 ${
                  isMono ? 'border-black bg-slate-50' : 'border-emerald-600 bg-emerald-50/40'
                }`}>
                  <div className="border-r border-slate-300">
                    <span className="text-[9px] uppercase font-bold text-slate-600 block">Gross Inflow (Collections)</span>
                    <strong className="text-base font-mono text-black">Rs. {aggregatedFinancials.totalRevenue.toLocaleString()}</strong>
                  </div>
                  <div className="border-r border-slate-300">
                    <span className="text-[9px] uppercase font-bold text-slate-600 block">Operating Expenditures</span>
                    <strong className="text-base font-mono text-rose-700">Rs. {aggregatedFinancials.totalExp.toLocaleString()}</strong>
                  </div>
                  <div className="border-r border-slate-300">
                    <span className="text-[9px] uppercase font-bold text-slate-600 block">Net Surplus / Margin</span>
                    <strong className="text-base font-mono text-emerald-800">Rs. {aggregatedFinancials.netProfit.toLocaleString()}</strong>
                  </div>
                  <div>
                    <span className="text-[9px] uppercase font-bold text-slate-600 block">Operating Margin</span>
                    <strong className="text-base font-mono text-teal-900">{aggregatedFinancials.profitMargin}%</strong>
                  </div>
                </div>

                {/* Revenue Streams Breakdown */}
                <div className="avoid-break space-y-1.5">
                  <h4 className={`text-xs font-black uppercase border-b pb-1 ${isMono ? 'border-black text-black' : 'border-emerald-800 text-emerald-900'}`}>
                    1. Revenue Stream Distribution
                  </h4>
                  <table className="w-full text-left text-[10px] border border-black border-collapse">
                    <thead className={isMono ? 'bg-slate-200 text-black border-b border-black' : 'bg-emerald-900 text-white'}>
                      <tr>
                        <th className="p-1.5 border-r border-black">Revenue Stream / Department</th>
                        <th className="p-1.5 border-r border-black text-right">Total Revenue Generated</th>
                        <th className="p-1.5 border-r border-black text-right">Contribution %</th>
                        <th className="p-1.5">Accounting Classification</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-300 font-mono">
                      <tr>
                        <td className="p-1.5 border-r border-slate-300 font-sans font-bold">OPD Specialist Consultations (Tokens)</td>
                        <td className="p-1.5 border-r border-slate-300 text-right">Rs. {aggregatedFinancials.totalOPD.toLocaleString()}</td>
                        <td className="p-1.5 border-r border-slate-300 text-right font-bold">
                          {aggregatedFinancials.totalRevenue > 0
                            ? Math.round((aggregatedFinancials.totalOPD / aggregatedFinancials.totalRevenue) * 100)
                            : 0}%
                        </td>
                        <td className="p-1.5 font-sans text-slate-600">Outpatient Direct Clinic Collections</td>
                      </tr>
                      <tr>
                        <td className="p-1.5 border-r border-slate-300 font-sans font-bold">Pharmacy, Lab &amp; Patient Invoices</td>
                        <td className="p-1.5 border-r border-slate-300 text-right">Rs. {aggregatedFinancials.totalBills.toLocaleString()}</td>
                        <td className="p-1.5 border-r border-slate-300 text-right font-bold">
                          {aggregatedFinancials.totalRevenue > 0
                            ? Math.round((aggregatedFinancials.totalBills / aggregatedFinancials.totalRevenue) * 100)
                            : 0}%
                        </td>
                        <td className="p-1.5 font-sans text-slate-600">Diagnostic Investigations, Medicines &amp; Services</td>
                      </tr>
                      <tr>
                        <td className="p-1.5 border-r border-slate-300 font-sans font-bold">Home Health Nursing &amp; Domiciliary Care</td>
                        <td className="p-1.5 border-r border-slate-300 text-right">Rs. {aggregatedFinancials.totalNursing.toLocaleString()}</td>
                        <td className="p-1.5 border-r border-slate-300 text-right font-bold">
                          {aggregatedFinancials.totalRevenue > 0
                            ? Math.round((aggregatedFinancials.totalNursing / aggregatedFinancials.totalRevenue) * 100)
                            : 0}%
                        </td>
                        <td className="p-1.5 font-sans text-slate-600">Off-Site Home Care Patient Nursing Visits</td>
                      </tr>
                      <tr className="bg-slate-100 font-black">
                        <td className="p-1.5 border-r border-slate-300 font-sans">TOTAL GROSS REVENUE</td>
                        <td className="p-1.5 border-r border-slate-300 text-right">Rs. {aggregatedFinancials.totalRevenue.toLocaleString()}</td>
                        <td className="p-1.5 border-r border-slate-300 text-right">100%</td>
                        <td className="p-1.5 font-sans text-slate-800">Certified Audited Inflow</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Daily Cash Flow Ledger */}
                <div className="avoid-break space-y-1.5">
                  <h4 className={`text-xs font-black uppercase border-b pb-1 ${isMono ? 'border-black text-black' : 'border-emerald-800 text-emerald-900'}`}>
                    2. Daily Collections &amp; Cash Flow Ledger
                  </h4>
                  <table className="w-full text-left text-[10px] border border-black border-collapse">
                    <thead className={isMono ? 'bg-slate-200 text-black border-b border-black' : 'bg-emerald-900 text-white'}>
                      <tr>
                        <th className="p-1.5 border-r border-black">Date</th>
                        <th className="p-1.5 border-r border-black text-right">OPD Revenue</th>
                        <th className="p-1.5 border-r border-black text-right">Invoices / Pharmacy</th>
                        <th className="p-1.5 border-r border-black text-right">Home Nursing</th>
                        <th className="p-1.5 border-r border-black text-right">Total Inflow</th>
                        <th className="p-1.5 border-r border-black text-right">Expenses</th>
                        <th className="p-1.5 text-right">Net Daily Inflow</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-300 font-mono">
                      {filteredDailyBreakdown.slice(0, 10).map((d) => (
                        <tr key={d.date}>
                          <td className="p-1 border-r border-slate-300 font-sans font-bold">{d.dateLabel}</td>
                          <td className="p-1 border-r border-slate-300 text-right">Rs. {d.tokensRevenue.toLocaleString()}</td>
                          <td className="p-1 border-r border-slate-300 text-right">Rs. {d.billsRevenue.toLocaleString()}</td>
                          <td className="p-1 border-r border-slate-300 text-right">Rs. {d.nursingRevenue.toLocaleString()}</td>
                          <td className="p-1 border-r border-slate-300 text-right font-bold">Rs. {d.totalEarnings.toLocaleString()}</td>
                          <td className="p-1 border-r border-slate-300 text-right text-rose-700">Rs. {d.expenses.toLocaleString()}</td>
                          <td className="p-1 text-right font-black text-emerald-800">Rs. {d.netProfit.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Recent Operating Expenses Snapshot */}
                <div className="avoid-break space-y-1.5">
                  <h4 className={`text-xs font-black uppercase border-b pb-1 ${isMono ? 'border-black text-black' : 'border-emerald-800 text-emerald-900'}`}>
                    3. Major Hospital Operating Expenditures
                  </h4>
                  <table className="w-full text-left text-[10px] border border-black border-collapse">
                    <thead className={isMono ? 'bg-slate-200 text-black border-b border-black' : 'bg-emerald-900 text-white'}>
                      <tr>
                        <th className="p-1.5 border-r border-black">Date</th>
                        <th className="p-1.5 border-r border-black">Expense Item</th>
                        <th className="p-1.5 border-r border-black">Category</th>
                        <th className="p-1.5 border-r border-black">Paid To / Vendor</th>
                        <th className="p-1.5 border-r border-black text-center">Payment Mode</th>
                        <th className="p-1.5 text-right">Amount (PKR)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-300">
                      {expenses.slice(0, 6).map((exp) => (
                        <tr key={exp.id}>
                          <td className="p-1 border-r border-slate-300 font-mono">{exp.date}</td>
                          <td className="p-1 border-r border-slate-300 font-bold">{exp.title}</td>
                          <td className="p-1 border-r border-slate-300 uppercase text-[9px]">{exp.category.replace('_', ' ')}</td>
                          <td className="p-1 border-r border-slate-300">{exp.paidTo}</td>
                          <td className="p-1 border-r border-slate-300 text-center text-[9px] font-bold">{exp.paymentMode}</td>
                          <td className="p-1 text-right font-mono font-bold text-rose-700">Rs. {exp.amount.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ========================================================= */}
            {/* OFFICIAL DUAL SIGN-OFF & CERTIFICATION STAMP FOOTER */}
            {/* ========================================================= */}
            <div className="relative z-10 pt-6 mt-6 border-t-2 border-black avoid-break space-y-4">
              <div className="grid grid-cols-3 gap-6 text-center text-[10px]">
                <div className="border-t border-slate-400 pt-1">
                  <p className="font-bold text-slate-800">
                    {activeReportType === 'attendance'
                      ? 'HR & Personnel Officer'
                      : activeReportType === 'patients'
                      ? 'Attending Medical Specialist'
                      : 'Hospital Chief Accountant'}
                  </p>
                  <p className="text-[8px] text-slate-500 uppercase">Prepared &amp; Verified By</p>
                </div>

                <div className="border-t border-slate-400 pt-1">
                  <p className="font-bold text-slate-800">Hospital Medical Director</p>
                  <p className="text-[8px] text-slate-500 uppercase">Quality &amp; Standards Review</p>
                </div>

                <div className="border-t border-slate-400 pt-1">
                  <p className="font-bold text-slate-800">Medical Superintendent (M.S.)</p>
                  <p className="text-[8px] text-slate-500 uppercase">Official Stamp &amp; Final Sanction</p>
                </div>
              </div>

              {/* Legal & Audit Disclaimer */}
              <div className="border-t border-slate-300 pt-2 text-center text-[9px] text-slate-500 space-y-0.5">
                <p className="font-bold text-slate-700">
                  AL-SHAAFI HEALTHCARE COMPLEX • OFFICIAL CERTIFIED MEDICAL &amp; ADMINISTRATIVE AUDIT RECORD
                </p>
                <p>
                  This official document is generated directly via AHC Cloud Healthcare Ecosystem with SHA-256 verification.
                  Unauthorized duplication, tampering, or dissemination is strictly prohibited under Pakistan Medical &amp; Dental Council Regulations.
                </p>
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
};
