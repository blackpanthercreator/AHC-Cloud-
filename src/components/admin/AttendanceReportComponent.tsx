import React, { useState, useEffect, useMemo } from 'react';
import { store, deduplicateById } from '../../services/store';
import { StaffAttendance, StaffUser, Role } from '../../types';
import {
  Users,
  Calendar,
  Download,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  Plus,
  Edit2,
  Trash2,
  Filter,
  UserCheck,
  ChevronLeft,
  ChevronRight,
  FileText,
  Printer,
  Sparkles,
  Layers,
  User,
  Building,
  RotateCcw,
  Check,
  AlertTriangle,
  X,
  Award,
  TrendingUp,
} from 'lucide-react';
import { AHCLogo } from '../common/AHCLogo';
import { AlShaafiWatermark } from '../common/PrintModal';
import { ExportReportsModal } from '../common/ExportReportsModal';

interface AttendanceReportComponentProps {
  currentUser?: StaffUser;
}

// Helper to calculate hours between two time strings like "08:00 AM" and "04:30 PM"
function calculateHoursWorked(inTime?: string, outTime?: string): string {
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
    if (diff < 0) diff += 24 * 60; // Overnight shift
    const hrs = Math.floor(diff / 60);
    const mins = diff % 60;
    return `${hrs}h ${mins > 0 ? `${mins}m` : ''}`.trim();
  } catch {
    return '-';
  }
}

export const AttendanceReportComponent: React.FC<AttendanceReportComponentProps> = ({ currentUser }) => {
  const [attendanceRecords, setAttendanceRecords] = useState<StaffAttendance[]>([]);
  const [staffList, setStaffList] = useState<StaffUser[]>([]);

  // Sub-tabs: 'daily_roster' | 'history_ledger' | 'staff_card'
  const [activeSubTab, setActiveSubTab] = useState<'daily_roster' | 'history_ledger' | 'staff_card'>(
    'daily_roster'
  );

  // Daily Roster Date Selection (Can be any previous date or today)
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);

  // History Ledger Filters
  const [dateRangePreset, setDateRangePreset] = useState<
    'all' | 'today' | 'yesterday' | 'week' | 'month' | 'last_month' | 'custom'
  >('all');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [filterStaffId, setFilterStaffId] = useState<string>('all');
  const [filterRole, setFilterRole] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Selected staff for 'staff_card' view
  const [selectedStaffCardId, setSelectedStaffCardId] = useState<string>('');

  // Attendance Save / Edit Form Modal
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);
  const [attendanceForm, setAttendanceForm] = useState<{
    staffId: string;
    date: string;
    status: StaffAttendance['status'];
    clockInTime: string;
    clockOutTime: string;
    department: string;
    remarks: string;
  }>({
    staffId: '',
    date: new Date().toISOString().split('T')[0],
    status: 'present',
    clockInTime: '08:00 AM',
    clockOutTime: '04:00 PM',
    department: '',
    remarks: '',
  });

  // Quick Bulk Mark Modal
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkDate, setBulkDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [bulkStatus, setBulkStatus] = useState<StaffAttendance['status']>('present');
  const [bulkClockIn, setBulkClockIn] = useState('08:00 AM');
  const [bulkClockOut, setBulkClockOut] = useState('04:00 PM');
  const [bulkRemarks, setBulkRemarks] = useState('Bulk entry saved by Admin');
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  // Load and subscribe to store
  const fetchData = () => {
    setAttendanceRecords(store.getAttendance());
    const staff = store.getStaff();
    setStaffList(deduplicateById(staff));
    if (!selectedStaffCardId && staff.length > 0) {
      setSelectedStaffCardId(staff[0].id);
    }
  };

  useEffect(() => {
    fetchData();
    const unsubscribe = store.subscribe(fetchData);
    return () => unsubscribe();
  }, []);

  // Set default form staff when staff list loads
  useEffect(() => {
    if (!attendanceForm.staffId && staffList.length > 0) {
      setAttendanceForm((prev) => ({
        ...prev,
        staffId: staffList[0].id,
        department: staffList[0].department || staffList[0].specialty || 'General',
      }));
    }
  }, [staffList]);

  // Handle previous / next date navigation for Daily Roster
  const handleStepDate = (days: number) => {
    const current = new Date(selectedDate);
    current.setDate(current.getDate() + days);
    setSelectedDate(current.toISOString().split('T')[0]);
  };

  // Daily records for selectedDate
  const dateRecords = useMemo(() => {
    return attendanceRecords.filter((r) => r.date === selectedDate);
  }, [attendanceRecords, selectedDate]);

  // Combine staff with selectedDate's status for Daily Roster
  const staffStatusList = useMemo(() => {
    return staffList.map((staff) => {
      const record = dateRecords.find((r) => r.staffId === staff.id);
      return {
        staff,
        record,
        status: (record ? record.status : 'absent') as StaffAttendance['status'],
      };
    });
  }, [staffList, dateRecords]);

  // Filtered staff for daily roster
  const filteredDailyStaff = useMemo(() => {
    return staffStatusList.filter((item) => {
      if (filterRole !== 'all' && item.staff.role !== filterRole) return false;
      if (filterStatus !== 'all' && item.status !== filterStatus) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchesName = item.staff.name.toLowerCase().includes(q);
        const matchesRole = item.staff.role.toLowerCase().includes(q);
        const matchesDept = (item.staff.department || '').toLowerCase().includes(q);
        const matchesUsername = (item.staff.username || '').toLowerCase().includes(q);
        return matchesName || matchesRole || matchesDept || matchesUsername;
      }
      return true;
    });
  }, [staffStatusList, filterRole, filterStatus, searchTerm]);

  // Daily counts
  const dailyPresentCount = staffStatusList.filter(
    (s) => s.status === 'clocked_in' || s.status === 'present'
  ).length;
  const dailyLateCount = staffStatusList.filter((s) => s.status === 'late').length;
  const dailyHalfDayCount = staffStatusList.filter((s) => s.status === 'half_day').length;
  const dailyLeaveCount = staffStatusList.filter((s) => s.status === 'leave').length;
  const dailyAbsentCount = staffStatusList.length - (dailyPresentCount + dailyLateCount + dailyHalfDayCount + dailyLeaveCount);

  // Filtered History Records for Ledger View
  const filteredHistoryRecords = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    return attendanceRecords.filter((rec) => {
      // Date Range Filter
      if (dateRangePreset === 'today' && rec.date !== todayStr) return false;
      if (dateRangePreset === 'yesterday' && rec.date !== yesterdayStr) return false;
      if (dateRangePreset === 'week') {
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        if (new Date(rec.date) < weekAgo) return false;
      }
      if (dateRangePreset === 'month') {
        const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
        if (rec.date < firstOfMonth) return false;
      }
      if (dateRangePreset === 'last_month') {
        const firstOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().split('T')[0];
        const lastOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0).toISOString().split('T')[0];
        if (rec.date < firstOfLastMonth || rec.date > lastOfLastMonth) return false;
      }
      if (dateRangePreset === 'custom') {
        if (customStartDate && rec.date < customStartDate) return false;
        if (customEndDate && rec.date > customEndDate) return false;
      }

      // Staff filter
      if (filterStaffId !== 'all' && rec.staffId !== filterStaffId) return false;
      // Role filter
      if (filterRole !== 'all' && rec.role !== filterRole) return false;
      // Status filter
      if (filterStatus !== 'all' && rec.status !== filterStatus) return false;

      // Search term
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchName = (rec.staffName || '').toLowerCase().includes(q);
        const matchDept = (rec.department || '').toLowerCase().includes(q);
        const matchRemarks = (rec.remarks || '').toLowerCase().includes(q);
        const matchDate = rec.date.includes(q);
        if (!matchName && !matchDept && !matchRemarks && !matchDate) return false;
      }

      return true;
    }).sort((a, b) => b.date.localeCompare(a.date));
  }, [
    attendanceRecords,
    dateRangePreset,
    customStartDate,
    customEndDate,
    filterStaffId,
    filterRole,
    filterStatus,
    searchTerm,
  ]);

  // Selected Staff Card Data
  const selectedStaffMember = useMemo(() => {
    return staffList.find((s) => s.id === selectedStaffCardId) || staffList[0] || null;
  }, [staffList, selectedStaffCardId]);

  const staffHistoryRecords = useMemo(() => {
    if (!selectedStaffMember) return [];
    return attendanceRecords
      .filter((r) => r.staffId === selectedStaffMember.id)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [attendanceRecords, selectedStaffMember]);

  const staffCardStats = useMemo(() => {
    const totalRecordedDays = staffHistoryRecords.length;
    const presentDays = staffHistoryRecords.filter((r) => r.status === 'present' || r.status === 'clocked_in').length;
    const lateDays = staffHistoryRecords.filter((r) => r.status === 'late').length;
    const halfDays = staffHistoryRecords.filter((r) => r.status === 'half_day').length;
    const leaveDays = staffHistoryRecords.filter((r) => r.status === 'leave').length;
    const absentDays = staffHistoryRecords.filter((r) => r.status === 'absent').length;

    const rate = totalRecordedDays > 0 ? Math.round(((presentDays + lateDays + halfDays * 0.5) / totalRecordedDays) * 100) : 100;

    return {
      totalRecordedDays,
      presentDays,
      lateDays,
      halfDays,
      leaveDays,
      absentDays,
      rate,
    };
  }, [staffHistoryRecords]);

  // Open Save Form (New or Edit)
  const handleOpenSaveForm = (staffIdToSet?: string, dateToSet?: string, existingRecord?: StaffAttendance) => {
    if (existingRecord) {
      setEditingRecordId(existingRecord.id);
      setAttendanceForm({
        staffId: existingRecord.staffId,
        date: existingRecord.date,
        status: existingRecord.status,
        clockInTime: existingRecord.clockInTime || '08:00 AM',
        clockOutTime: existingRecord.clockOutTime || '04:00 PM',
        department: existingRecord.department || '',
        remarks: existingRecord.remarks || '',
      });
    } else {
      setEditingRecordId(null);
      const chosenStaff = staffList.find((s) => s.id === staffIdToSet) || staffList[0];
      setAttendanceForm({
        staffId: chosenStaff ? chosenStaff.id : '',
        date: dateToSet || selectedDate,
        status: 'present',
        clockInTime: '08:00 AM',
        clockOutTime: '04:00 PM',
        department: chosenStaff ? chosenStaff.department || chosenStaff.specialty || 'General' : '',
        remarks: '',
      });
    }
    setShowSaveModal(true);
  };

  // Handle Save Attendance Record
  const handleSaveAttendance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!attendanceForm.staffId || !attendanceForm.date) return;

    const targetStaff = staffList.find((s) => s.id === attendanceForm.staffId);
    if (!targetStaff) return;

    store.saveAttendanceRecord({
      id: editingRecordId || undefined,
      staffId: targetStaff.id,
      staffName: targetStaff.name,
      role: targetStaff.role,
      date: attendanceForm.date,
      status: attendanceForm.status,
      clockInTime: attendanceForm.status === 'absent' || attendanceForm.status === 'leave' ? undefined : attendanceForm.clockInTime,
      clockOutTime: attendanceForm.status === 'clocked_in' || attendanceForm.status === 'absent' || attendanceForm.status === 'leave' ? undefined : attendanceForm.clockOutTime,
      department: attendanceForm.department || targetStaff.department || targetStaff.specialty || 'General',
      remarks: attendanceForm.remarks,
      markedBy: currentUser?.name ? `${currentUser.name} (Admin)` : 'HR Admin',
    });

    setShowSaveModal(false);
    setEditingRecordId(null);
    fetchData();
  };

  // Handle Delete Record
  const handleDeleteRecord = (id: string) => {
    if (window.confirm('Are you sure you want to remove this staff attendance entry?')) {
      store.deleteAttendanceRecord(id);
      fetchData();
    }
  };

  // Handle Quick Bulk Mark for Date
  const handleExecuteBulkMark = () => {
    const recordsToSave = staffList.map((staff) => ({
      staffId: staff.id,
      staffName: staff.name,
      role: staff.role,
      date: bulkDate,
      clockInTime: bulkStatus === 'absent' || bulkStatus === 'leave' ? undefined : bulkClockIn,
      clockOutTime: bulkStatus === 'absent' || bulkStatus === 'leave' ? undefined : bulkClockOut,
      status: bulkStatus,
      department: staff.department || staff.specialty || 'General',
      remarks: bulkRemarks,
      markedBy: currentUser?.name ? `${currentUser.name} (Admin)` : 'HR Admin',
    }));

    store.bulkSaveAttendance(recordsToSave);
    setShowBulkModal(false);
    setSelectedDate(bulkDate);
    fetchData();
  };

  // Save Certified PDF to Vault
  const handleSaveReportAsPdf = () => {
    const recordsForReport =
      activeSubTab === 'daily_roster' ? filteredDailyStaff : filteredHistoryRecords;

    const contentHtml = `
      <div style="padding: 24px; font-family: sans-serif; color: #0f172a;">
        <div style="border-bottom: 2px solid #0d9488; padding-bottom: 12px; margin-bottom: 16px;">
          <h2 style="color: #0f766e; margin: 0 0 4px 0; font-size: 20px;">AL-SHAAFI HEALTHCARE COMPLEX - STAFF ATTENDANCE AUDIT</h2>
          <p style="margin: 0; font-size: 12px; color: #64748b;">Official Certified Attendance Ledger & Working Hours Sheet</p>
        </div>

        <div style="display: flex; justify-content: space-between; margin-bottom: 16px; font-size: 12px; background: #f8fafc; padding: 12px; border-radius: 8px;">
          <div>
            <strong>Report Scope:</strong> ${activeSubTab === 'daily_roster' ? `Single Day (${selectedDate})` : `Historical Ledger (${dateRangePreset.toUpperCase()})`}<br/>
            <strong>Generated By:</strong> ${currentUser?.name || 'HR Master Admin'} &nbsp;|&nbsp; <strong>Generated At:</strong> ${new Date().toLocaleString()}
          </div>
          <div>
            <strong>Total Entries:</strong> ${recordsForReport.length}<br/>
            <strong>Status:</strong> Certified by Hospital Human Resources
          </div>
        </div>

        <table border="1" cellpadding="8" style="border-collapse: collapse; width: 100%; font-size: 11px;">
          <thead>
            <tr style="background: #f1f5f9; color: #334155; font-weight: bold; text-align: left;">
              <th>Date</th>
              <th>Staff Name</th>
              <th>Role & Dept</th>
              <th>Status</th>
              <th>Clock In</th>
              <th>Clock Out</th>
              <th>Hours</th>
              <th>Remarks</th>
            </tr>
          </thead>
          <tbody>
            ${
              activeSubTab === 'daily_roster'
                ? filteredDailyStaff
                    .map(
                      ({ staff, record, status }) => `
                  <tr>
                    <td><strong>${selectedDate}</strong></td>
                    <td><strong>${staff.name}</strong><br/><span style="color:#64748b; font-size: 10px;">ID: ${staff.id}</span></td>
                    <td>${staff.role.toUpperCase()} (${staff.department || 'General'})</td>
                    <td style="font-weight: bold;">${status.toUpperCase()}</td>
                    <td>${record?.clockInTime || '--:--'}</td>
                    <td>${record?.clockOutTime || '--:--'}</td>
                    <td>${calculateHoursWorked(record?.clockInTime, record?.clockOutTime)}</td>
                    <td style="font-size: 10px; color: #475569;">${record?.remarks || 'Normal shift'}</td>
                  </tr>
                `
                    )
                    .join('')
                : filteredHistoryRecords
                    .map(
                      (r) => `
                  <tr>
                    <td><strong>${r.date}</strong></td>
                    <td><strong>${r.staffName}</strong><br/><span style="color:#64748b; font-size: 10px;">ID: ${r.staffId}</span></td>
                    <td>${r.role.toUpperCase()} (${r.department || 'General'})</td>
                    <td style="font-weight: bold;">${r.status.toUpperCase()}</td>
                    <td>${r.clockInTime || '--:--'}</td>
                    <td>${r.clockOutTime || '--:--'}</td>
                    <td>${calculateHoursWorked(r.clockInTime, r.clockOutTime)}</td>
                    <td style="font-size: 10px; color: #475569;">${r.remarks || '-'}</td>
                  </tr>
                `
                    )
                    .join('')
            }
          </tbody>
        </table>

        <div style="margin-top: 30px; display: flex; justify-content: space-between; font-size: 11px; padding-top: 20px; border-top: 1px solid #cbd5e1;">
          <div>
            <p>__________________________<br/><strong>Prepared by (HR Officer)</strong></p>
          </div>
          <div style="text-align: right;">
            <p>__________________________<br/><strong>Medical Superintendent / Director</strong></p>
          </div>
        </div>
      </div>
    `;

    store.addSavedDocument({
      title: `Staff Attendance Audit (${activeSubTab === 'daily_roster' ? selectedDate : dateRangePreset})`,
      category: 'Attendance Report',
      savedBy: currentUser?.name || 'HR Admin',
      fileSize: '160 KB',
      summaryText: `Certified Staff Attendance Statement for ${activeSubTab === 'daily_roster' ? selectedDate : dateRangePreset}. Total records: ${recordsForReport.length}.`,
      contentHtml,
    });
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6 relative overflow-hidden">
      <div className="hidden print:block">
        <AlShaafiWatermark isMonochrome={true} />
      </div>

      {/* Printable A4 Letterhead Header - visible only when printing */}
      <div className="hidden print:block border-b-2 border-teal-700 pb-4 mb-4">
        <div className="flex items-start justify-between">
          <AHCLogo size="md" showText={true} />
          <div className="text-right text-xs text-slate-600 space-y-0.5">
            <p className="font-bold text-slate-900 uppercase">Hospital Human Resources Dept</p>
            <p className="font-mono text-teal-700 font-bold">Staff Attendance & Shift Hours Statement</p>
            <p className="text-[10px] text-slate-500">
              Generated: {new Date().toLocaleDateString()} | Admin Audit Copy
            </p>
          </div>
        </div>
      </div>

      {/* Header & Main Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b pb-4 print:border-none">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2.5 bg-teal-50 text-teal-700 rounded-xl border border-teal-200">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900">
                Staff Attendance Management & History Portal
              </h3>
              <p className="text-xs text-slate-500">
                Check previous attendance records, mark and save past or current attendance, and audit staff shifts
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 print:hidden">
          <button
            onClick={() => handleOpenSaveForm()}
            className="flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition-all shadow-xs active:scale-95 cursor-pointer"
            title="Mark attendance for any staff member on any date"
          >
            <Plus className="w-4 h-4" />
            <span>+ Record Staff Attendance</span>
          </button>

          <button
            onClick={() => setShowBulkModal(true)}
            className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold px-3.5 py-2 rounded-xl transition-colors cursor-pointer border border-slate-200"
            title="Mark all staff as present for a selected date in one click"
          >
            <Sparkles className="w-4 h-4 text-amber-600" />
            <span>Bulk Mark Date</span>
          </button>

          <button
            onClick={handleSaveReportAsPdf}
            className="flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition-colors shadow-xs cursor-pointer"
            title="Save certified attendance statement to PDF Vault"
          >
            <Download className="w-4 h-4" />
            <span>Save to PDF Vault</span>
          </button>

          <button
            onClick={() => setIsExportModalOpen(true)}
            className="flex items-center gap-1.5 bg-gradient-to-r from-teal-700 to-emerald-700 hover:from-teal-800 hover:to-emerald-800 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition-all shadow-xs cursor-pointer"
            title="Export official printable A4 Attendance Statement as PDF"
          >
            <Printer className="w-4 h-4" />
            <span>Export Attendance PDF</span>
          </button>
        </div>
      </div>

      {/* Sub-Tabs: Daily Roster vs. Historical Ledger vs. Staff Card */}
      <div className="flex items-center gap-2 border-b pb-2 print:hidden">
        <button
          onClick={() => setActiveSubTab('daily_roster')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeSubTab === 'daily_roster'
              ? 'bg-teal-700 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>Daily Roster by Date</span>
        </button>

        <button
          onClick={() => setActiveSubTab('history_ledger')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeSubTab === 'history_ledger'
              ? 'bg-teal-700 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Historical Attendance Ledger ({attendanceRecords.length} Records)</span>
        </button>

        <button
          onClick={() => setActiveSubTab('staff_card')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeSubTab === 'staff_card'
              ? 'bg-teal-700 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <User className="w-4 h-4" />
          <span>Individual Staff Timesheet</span>
        </button>
      </div>

      {/* VIEW 1: Daily Roster (Check any specific date: past or present) */}
      {activeSubTab === 'daily_roster' && (
        <div className="space-y-4">
          {/* Date Selector Navigation Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleStepDate(-1)}
                className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 shadow-xs cursor-pointer"
                title="Go to previous day"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-2 bg-white border border-slate-200 px-3 py-1.5 rounded-xl shadow-xs">
                <Calendar className="w-4 h-4 text-teal-600" />
                <span className="text-xs font-bold text-slate-600">Selected Date:</span>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="text-xs font-extrabold text-slate-900 bg-transparent outline-none cursor-pointer"
                />
              </div>

              <button
                onClick={() => handleStepDate(1)}
                className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 shadow-xs cursor-pointer"
                title="Go to next day"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => setSelectedDate(new Date().toISOString().split('T')[0])}
                className="px-2.5 py-1.5 rounded-xl bg-teal-50 border border-teal-200 text-teal-800 text-xs font-bold hover:bg-teal-100 cursor-pointer"
              >
                Today
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold text-slate-500">
                Date: {selectedDate}
              </span>
              <button
                onClick={() => handleOpenSaveForm(undefined, selectedDate)}
                className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl cursor-pointer shadow-xs"
              >
                + Record Attendance for this Date
              </button>
            </div>
          </div>

          {/* Daily Stats KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-xl">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Total Staff
              </span>
              <span className="text-2xl font-black font-mono text-slate-900">{staffList.length}</span>
            </div>

            <div className="bg-emerald-50 border border-emerald-200 p-3.5 rounded-xl">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 block">
                Present / On Duty
              </span>
              <span className="text-2xl font-black font-mono text-emerald-800">
                {dailyPresentCount}
              </span>
            </div>

            <div className="bg-amber-50 border border-amber-200 p-3.5 rounded-xl">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 block">
                Late Arrival
              </span>
              <span className="text-2xl font-black font-mono text-amber-800">{dailyLateCount}</span>
            </div>

            <div className="bg-sky-50 border border-sky-200 p-3.5 rounded-xl">
              <span className="text-[10px] font-bold uppercase tracking-wider text-sky-800 block">
                Half Day / Leave
              </span>
              <span className="text-2xl font-black font-mono text-sky-800">
                {dailyHalfDayCount + dailyLeaveCount}
              </span>
            </div>

            <div className="bg-rose-50 border border-rose-200 p-3.5 rounded-xl">
              <span className="text-[10px] font-bold uppercase tracking-wider text-rose-800 block">
                Absent / Off
              </span>
              <span className="text-2xl font-black font-mono text-rose-800">{dailyAbsentCount}</span>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 print:hidden">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search staff by name, role, dept..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
              />
            </div>

            <div>
              <select
                aria-label="Filter by role"
                value={filterRole}
                onChange={(e) => setFilterRole(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="all">All Roles & Positions</option>
                <option value="doctor">Doctors</option>
                <option value="receptionist">Receptionists</option>
                <option value="nurse">Nurses</option>
                <option value="lab">Lab Technicians</option>
                <option value="pharmacy">Pharmacists</option>
                <option value="admin">Administrators</option>
              </select>
            </div>

            <div>
              <select
                aria-label="Filter by status"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="all">All Attendance Statuses</option>
                <option value="present">Present (Shift Completed)</option>
                <option value="clocked_in">Clocked In (On Duty Now)</option>
                <option value="late">Late Arrival</option>
                <option value="half_day">Half Day</option>
                <option value="leave">Authorized Leave</option>
                <option value="absent">Absent / Not Clocked In</option>
              </select>
            </div>
          </div>

          {/* Daily Attendance Table */}
          <div className="overflow-x-auto border border-slate-200 rounded-2xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-600 font-bold uppercase text-[10px] tracking-wider border-b">
                <tr>
                  <th className="p-3.5">Staff Member</th>
                  <th className="p-3.5">Role & Department</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Clock In</th>
                  <th className="p-3.5">Clock Out</th>
                  <th className="p-3.5">Hours Worked</th>
                  <th className="p-3.5">Remarks / Audit</th>
                  <th className="p-3.5 text-right print:hidden">Admin Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDailyStaff.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-slate-400">
                      No staff members match the selected filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredDailyStaff.map(({ staff, record, status }, idx) => (
                    <tr key={`${staff.id}-${idx}`} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3.5">
                        <div className="font-bold text-slate-900">{staff.name}</div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          ID: {staff.id} • {staff.username}
                        </div>
                      </td>
                      <td className="p-3.5">
                        <span className="font-semibold text-slate-800 uppercase text-[10px] bg-slate-100 px-2 py-0.5 rounded">
                          {staff.role}
                        </span>
                        <div className="text-[11px] text-slate-500 mt-0.5">{staff.department || staff.specialty || 'General'}</div>
                      </td>
                      <td className="p-3.5">
                        {status === 'clocked_in' ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase bg-cyan-100 text-cyan-800 px-2.5 py-0.5 rounded-full">
                            <Clock className="w-3 h-3 text-cyan-600 animate-pulse" /> On Duty Now
                          </span>
                        ) : status === 'present' ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Present (Full Shift)
                          </span>
                        ) : status === 'late' ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full">
                            <Clock className="w-3 h-3 text-amber-600" /> Late Arrival
                          </span>
                        ) : status === 'half_day' ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase bg-indigo-100 text-indigo-800 px-2.5 py-0.5 rounded-full">
                            Half Day
                          </span>
                        ) : status === 'leave' ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase bg-sky-100 text-sky-800 px-2.5 py-0.5 rounded-full">
                            Leave Approved
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase bg-rose-100 text-rose-800 px-2.5 py-0.5 rounded-full">
                            <XCircle className="w-3 h-3 text-rose-500" /> Absent
                          </span>
                        )}
                      </td>
                      <td className="p-3.5 font-mono font-bold text-slate-800">
                        {record?.clockInTime || '-'}
                      </td>
                      <td className="p-3.5 font-mono text-slate-600">
                        {record?.clockOutTime || '-'}
                      </td>
                      <td className="p-3.5 font-mono text-slate-700 font-semibold">
                        {calculateHoursWorked(record?.clockInTime, record?.clockOutTime)}
                      </td>
                      <td className="p-3.5 text-slate-500 text-[11px] max-w-xs truncate">
                        {record?.remarks || (status === 'absent' ? 'No attendance recorded' : 'Normal')}
                        {record?.markedBy && (
                          <span className="block text-[10px] text-slate-400 font-mono mt-0.5">
                            By: {record.markedBy}
                          </span>
                        )}
                      </td>
                      <td className="p-3.5 text-right print:hidden">
                        <div className="flex items-center justify-end gap-1.5">
                          {record ? (
                            <>
                              <button
                                onClick={() => handleOpenSaveForm(staff.id, selectedDate, record)}
                                className="p-1.5 text-slate-600 hover:text-teal-700 hover:bg-teal-50 rounded-lg transition-colors cursor-pointer"
                                title="Edit this attendance entry"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteRecord(record.id)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                title="Delete entry"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          ) : (
                            <button
                              onClick={() => handleOpenSaveForm(staff.id, selectedDate)}
                              className="px-2.5 py-1 bg-teal-50 hover:bg-teal-100 text-teal-800 font-bold rounded-lg text-[11px] transition-colors cursor-pointer"
                              title="Mark attendance for this staff member"
                            >
                              + Mark Attendance
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 2: Historical Attendance Ledger (All Previous Records with Date Range) */}
      {activeSubTab === 'history_ledger' && (
        <div className="space-y-4">
          {/* Historical Filter Controls */}
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-500 uppercase mr-1">Time Presets:</span>
              {(['all', 'today', 'yesterday', 'week', 'month', 'last_month', 'custom'] as const).map(
                (preset) => (
                  <button
                    key={preset}
                    onClick={() => setDateRangePreset(preset)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize transition-all cursor-pointer ${
                      dateRangePreset === preset
                        ? 'bg-teal-700 text-white shadow-xs'
                        : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {preset.replace('_', ' ')}
                  </button>
                )
              )}
            </div>

            {dateRangePreset === 'custom' && (
              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-200/60">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-bold text-slate-600">Start Date:</span>
                  <input
                    type="date"
                    value={customStartDate}
                    onChange={(e) => setCustomStartDate(e.target.value)}
                    className="bg-white border border-slate-200 rounded-xl px-2.5 py-1 text-xs font-bold"
                  />
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-bold text-slate-600">End Date:</span>
                  <input
                    type="date"
                    value={customEndDate}
                    onChange={(e) => setCustomEndDate(e.target.value)}
                    className="bg-white border border-slate-200 rounded-xl px-2.5 py-1 text-xs font-bold"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-200/60">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search staff, date, or note..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <select
                  aria-label="Filter by staff"
                  value={filterStaffId}
                  onChange={(e) => setFilterStaffId(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="all">All Staff Members ({staffList.length})</option>
                  {staffList.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.role})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <select
                  aria-label="Filter by role"
                  value={filterRole}
                  onChange={(e) => setFilterRole(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="all">All Departments & Roles</option>
                  <option value="doctor">Doctors</option>
                  <option value="receptionist">Receptionists</option>
                  <option value="nurse">Nurses</option>
                  <option value="lab">Lab Technicians</option>
                  <option value="pharmacy">Pharmacists</option>
                  <option value="admin">Administrators</option>
                </select>
              </div>

              <div>
                <select
                  aria-label="Filter by status"
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="all">All Statuses</option>
                  <option value="present">Present (Shift Completed)</option>
                  <option value="clocked_in">Clocked In (Active)</option>
                  <option value="late">Late Arrival</option>
                  <option value="half_day">Half Day</option>
                  <option value="leave">Authorized Leave</option>
                  <option value="absent">Absent</option>
                </select>
              </div>
            </div>
          </div>

          {/* Historical Ledger Table */}
          <div className="overflow-x-auto border border-slate-200 rounded-2xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-600 font-bold uppercase text-[10px] tracking-wider border-b">
                <tr>
                  <th className="p-3.5">Date</th>
                  <th className="p-3.5">Staff Name</th>
                  <th className="p-3.5">Role / Dept</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Clock In</th>
                  <th className="p-3.5">Clock Out</th>
                  <th className="p-3.5">Hours</th>
                  <th className="p-3.5">Remarks / Marked By</th>
                  <th className="p-3.5 text-right print:hidden">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredHistoryRecords.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-8 text-center text-slate-400">
                      No historical attendance records match this criteria.
                    </td>
                  </tr>
                ) : (
                  filteredHistoryRecords.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3.5 font-mono font-bold text-slate-900">{rec.date}</td>
                      <td className="p-3.5">
                        <div className="font-bold text-slate-900">{rec.staffName}</div>
                        <div className="text-[10px] text-slate-400 font-mono">ID: {rec.staffId}</div>
                      </td>
                      <td className="p-3.5">
                        <span className="font-semibold text-slate-800 uppercase text-[10px] bg-slate-100 px-2 py-0.5 rounded">
                          {rec.role}
                        </span>
                        <div className="text-[11px] text-slate-500 mt-0.5">{rec.department || 'General'}</div>
                      </td>
                      <td className="p-3.5">
                        {rec.status === 'present' ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Present
                          </span>
                        ) : rec.status === 'clocked_in' ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase bg-cyan-100 text-cyan-800 px-2 py-0.5 rounded-full">
                            <Clock className="w-3 h-3 text-cyan-600 animate-pulse" /> On Duty
                          </span>
                        ) : rec.status === 'late' ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                            Late
                          </span>
                        ) : rec.status === 'half_day' ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded-full">
                            Half Day
                          </span>
                        ) : rec.status === 'leave' ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase bg-sky-100 text-sky-800 px-2 py-0.5 rounded-full">
                            Leave
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase bg-rose-100 text-rose-800 px-2 py-0.5 rounded-full">
                            Absent
                          </span>
                        )}
                      </td>
                      <td className="p-3.5 font-mono font-bold text-slate-800">
                        {rec.clockInTime || '-'}
                      </td>
                      <td className="p-3.5 font-mono text-slate-600">
                        {rec.clockOutTime || '-'}
                      </td>
                      <td className="p-3.5 font-mono text-slate-700 font-semibold">
                        {calculateHoursWorked(rec.clockInTime, rec.clockOutTime)}
                      </td>
                      <td className="p-3.5 text-slate-600 text-[11px] max-w-xs truncate">
                        {rec.remarks || '-'}
                        {rec.markedBy && (
                          <span className="block text-[10px] text-slate-400 font-mono mt-0.5">
                            By: {rec.markedBy}
                          </span>
                        )}
                      </td>
                      <td className="p-3.5 text-right print:hidden">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenSaveForm(rec.staffId, rec.date, rec)}
                            className="p-1.5 text-slate-600 hover:text-teal-700 hover:bg-teal-50 rounded-lg cursor-pointer"
                            title="Edit this record"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteRecord(rec.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                            title="Delete this record"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 3: Individual Staff Timesheet Card */}
      {activeSubTab === 'staff_card' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
            <div>
              <span className="text-[11px] font-bold text-slate-500 uppercase block">
                Select Staff Member:
              </span>
              <select
                aria-label="Select staff member"
                value={selectedStaffCardId}
                onChange={(e) => setSelectedStaffCardId(e.target.value)}
                className="mt-1 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                {staffList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.role.toUpperCase()} — {s.department || s.specialty || 'General'})
                  </option>
                ))}
              </select>
            </div>

            {selectedStaffMember && (
              <button
                onClick={() => handleOpenSaveForm(selectedStaffMember.id)}
                className="px-3.5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold cursor-pointer shadow-xs"
              >
                + Record Attendance for {selectedStaffMember.name}
              </button>
            )}
          </div>

          {selectedStaffMember && (
            <div className="space-y-4">
              {/* Staff Member Profile & KPI Card */}
              <div className="bg-gradient-to-br from-teal-50 via-slate-50 to-white p-5 rounded-2xl border border-teal-200/80 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-teal-600 text-white flex items-center justify-center font-bold text-lg shadow-sm">
                      {selectedStaffMember.name
                        .split(' ')
                        .filter(Boolean)
                        .slice(0, 2)
                        .map((p) => p[0])
                        .join('')}
                    </div>
                    <div>
                      <h4 className="font-black text-slate-900 text-base">
                        {selectedStaffMember.name}
                      </h4>
                      <p className="text-xs text-teal-800 font-semibold">
                        {selectedStaffMember.role.toUpperCase()} •{' '}
                        {selectedStaffMember.department || selectedStaffMember.specialty || 'General'}
                      </p>
                      <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                        Username: {selectedStaffMember.username} • ID: {selectedStaffMember.id}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="bg-white p-3 rounded-xl border border-teal-100 text-center">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">
                        Attendance Rate
                      </span>
                      <span className="text-xl font-black font-mono text-teal-700">
                        {staffCardStats.rate}%
                      </span>
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-teal-100 text-center">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">
                        Days Recorded
                      </span>
                      <span className="text-xl font-black font-mono text-slate-800">
                        {staffCardStats.totalRecordedDays}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Scorecard Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-4 pt-4 border-t border-teal-200/60">
                  <div className="bg-white p-3 rounded-xl border border-slate-100">
                    <span className="text-[10px] uppercase font-bold text-emerald-800 block">
                      Present
                    </span>
                    <span className="text-lg font-black font-mono text-emerald-900">
                      {staffCardStats.presentDays} Days
                    </span>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-slate-100">
                    <span className="text-[10px] uppercase font-bold text-amber-800 block">
                      Late
                    </span>
                    <span className="text-lg font-black font-mono text-amber-900">
                      {staffCardStats.lateDays} Days
                    </span>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-slate-100">
                    <span className="text-[10px] uppercase font-bold text-indigo-800 block">
                      Half Day
                    </span>
                    <span className="text-lg font-black font-mono text-indigo-900">
                      {staffCardStats.halfDays} Days
                    </span>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-slate-100">
                    <span className="text-[10px] uppercase font-bold text-sky-800 block">
                      Approved Leave
                    </span>
                    <span className="text-lg font-black font-mono text-sky-900">
                      {staffCardStats.leaveDays} Days
                    </span>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-slate-100">
                    <span className="text-[10px] uppercase font-bold text-rose-800 block">
                      Absent
                    </span>
                    <span className="text-lg font-black font-mono text-rose-900">
                      {staffCardStats.absentDays} Days
                    </span>
                  </div>
                </div>
              </div>

              {/* Individual Shift Logs Table */}
              <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-600 font-bold uppercase text-[10px] tracking-wider border-b">
                    <tr>
                      <th className="p-3.5">Shift Date</th>
                      <th className="p-3.5">Attendance Status</th>
                      <th className="p-3.5">Clock In</th>
                      <th className="p-3.5">Clock Out</th>
                      <th className="p-3.5">Hours Worked</th>
                      <th className="p-3.5">Remarks / Reason</th>
                      <th className="p-3.5">Marked By</th>
                      <th className="p-3.5 text-right print:hidden">Edit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {staffHistoryRecords.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="p-8 text-center text-slate-400">
                          No previous attendance entries recorded for {selectedStaffMember.name}.
                        </td>
                      </tr>
                    ) : (
                      staffHistoryRecords.map((r) => (
                        <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="p-3.5 font-mono font-bold text-slate-900">{r.date}</td>
                          <td className="p-3.5">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                r.status === 'present'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : r.status === 'late'
                                  ? 'bg-amber-100 text-amber-800'
                                  : r.status === 'half_day'
                                  ? 'bg-indigo-100 text-indigo-800'
                                  : r.status === 'leave'
                                  ? 'bg-sky-100 text-sky-800'
                                  : r.status === 'clocked_in'
                                  ? 'bg-cyan-100 text-cyan-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {r.status.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="p-3.5 font-mono font-bold text-slate-800">{r.clockInTime || '-'}</td>
                          <td className="p-3.5 font-mono text-slate-600">{r.clockOutTime || '-'}</td>
                          <td className="p-3.5 font-mono text-slate-700 font-semibold">
                            {calculateHoursWorked(r.clockInTime, r.clockOutTime)}
                          </td>
                          <td className="p-3.5 text-slate-600 text-[11px]">{r.remarks || '-'}</td>
                          <td className="p-3.5 text-slate-400 font-mono text-[10px]">{r.markedBy || 'HR Admin'}</td>
                          <td className="p-3.5 text-right print:hidden">
                            <button
                              onClick={() => handleOpenSaveForm(r.staffId, r.date, r)}
                              className="p-1 text-slate-500 hover:text-teal-700 hover:bg-teal-50 rounded cursor-pointer"
                              title="Edit this entry"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODAL 1: Save / Record Staff Attendance Form */}
      {showSaveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 max-w-lg w-full shadow-2xl border border-slate-200 space-y-5 max-h-[92vh] overflow-y-auto my-auto animate-scaleUp">
            <div className="flex justify-between items-center border-b pb-3">
              <div>
                <h3 className="font-black text-slate-900 text-base">
                  {editingRecordId ? 'Update Attendance Entry' : 'Record Staff Attendance'}
                </h3>
                <p className="text-xs text-slate-500">
                  Save attendance record for previous dates or current shift
                </p>
              </div>
              <button
                onClick={() => setShowSaveModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAttendance} className="space-y-4">
              {/* Staff Member Selector */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Staff Member *
                </label>
                <select
                  aria-label="Staff member"
                  required
                  value={attendanceForm.staffId}
                  onChange={(e) => {
                    const chosen = staffList.find((s) => s.id === e.target.value);
                    setAttendanceForm((prev) => ({
                      ...prev,
                      staffId: e.target.value,
                      department: chosen?.department || chosen?.specialty || prev.department,
                    }));
                  }}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  {staffList.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.role.toUpperCase()} — {s.department || s.specialty || 'General'})
                    </option>
                  ))}
                </select>
              </div>

              {/* Date & Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Attendance Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={attendanceForm.date}
                    onChange={(e) =>
                      setAttendanceForm((prev) => ({ ...prev, date: e.target.value }))
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">
                    Can be any previous date or today
                  </span>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Attendance Status *
                  </label>
                  <select
                    aria-label="Attendance status"
                    required
                    value={attendanceForm.status}
                    onChange={(e) =>
                      setAttendanceForm((prev) => ({
                        ...prev,
                        status: e.target.value as StaffAttendance['status'],
                      }))
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  >
                    <option value="present">Present (Shift Completed)</option>
                    <option value="clocked_in">Clocked In (On Duty Now)</option>
                    <option value="late">Late Arrival</option>
                    <option value="half_day">Half Day Shift</option>
                    <option value="leave">Authorized Leave</option>
                    <option value="absent">Absent / Off Duty</option>
                  </select>
                </div>
              </div>

              {/* Clock In & Clock Out Times (Hidden if absent or leave) */}
              {attendanceForm.status !== 'absent' && attendanceForm.status !== 'leave' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-200">
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Clock-In Time
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 08:00 AM"
                      value={attendanceForm.clockInTime}
                      onChange={(e) =>
                        setAttendanceForm((prev) => ({ ...prev, clockInTime: e.target.value }))
                      }
                      className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-mono font-bold"
                    />
                    <div className="flex gap-1.5 mt-1">
                      {['08:00 AM', '09:00 AM', '08:00 PM'].map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setAttendanceForm((p) => ({ ...p, clockInTime: t }))}
                          className="text-[10px] bg-white border px-1.5 py-0.5 rounded text-slate-600 hover:bg-slate-100"
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  {attendanceForm.status !== 'clocked_in' && (
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">
                        Clock-Out Time
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 04:00 PM"
                        value={attendanceForm.clockOutTime}
                        onChange={(e) =>
                          setAttendanceForm((prev) => ({ ...prev, clockOutTime: e.target.value }))
                        }
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-mono font-bold"
                      />
                      <div className="flex gap-1.5 mt-1">
                        {['04:00 PM', '05:00 PM', '08:00 PM'].map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setAttendanceForm((p) => ({ ...p, clockOutTime: t }))}
                            className="text-[10px] bg-white border px-1.5 py-0.5 rounded text-slate-600 hover:bg-slate-100"
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Remarks / HR Notes */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Remarks / Medical or HR Notes
                </label>
                <input
                  type="text"
                  placeholder="e.g. Covered shift for Dr. Farrukh / On-time / Half day approved"
                  value={attendanceForm.remarks}
                  onChange={(e) =>
                    setAttendanceForm((prev) => ({ ...prev, remarks: e.target.value }))
                  }
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:bg-white focus:outline-none"
                />
              </div>

              {/* Modal Buttons */}
              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setShowSaveModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-teal-600 hover:bg-teal-700 text-white shadow-xs cursor-pointer"
                >
                  {editingRecordId ? 'Update Record' : 'Save Attendance Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Quick Bulk Mark Modal */}
      {showBulkModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 max-w-md w-full shadow-2xl border border-slate-200 space-y-4 max-h-[92vh] overflow-y-auto my-auto animate-scaleUp">
            <div className="flex justify-between items-center border-b pb-3">
              <div>
                <h3 className="font-black text-slate-900 text-base">Quick Bulk Mark Attendance</h3>
                <p className="text-xs text-slate-500">
                  Mark all {staffList.length} staff members for a selected date
                </p>
              </div>
              <button
                onClick={() => setShowBulkModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Target Date</label>
                <input
                  type="date"
                  value={bulkDate}
                  onChange={(e) => setBulkDate(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Set Status</label>
                <select
                  aria-label="Bulk status"
                  value={bulkStatus}
                  onChange={(e) => setBulkStatus(e.target.value as StaffAttendance['status'])}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold"
                >
                  <option value="present">Present (Full Day Shift)</option>
                  <option value="late">Late Arrival</option>
                  <option value="half_day">Half Day Shift</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Clock In</label>
                  <input
                    type="text"
                    value={bulkClockIn}
                    onChange={(e) => setBulkClockIn(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Clock Out</label>
                  <input
                    type="text"
                    value={bulkClockOut}
                    onChange={(e) => setBulkClockOut(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Remarks</label>
                <input
                  type="text"
                  value={bulkRemarks}
                  onChange={(e) => setBulkRemarks(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t">
              <button
                type="button"
                onClick={() => setShowBulkModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteBulkMark}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-teal-600 hover:bg-teal-700 text-white"
              >
                Save Attendance for All ({staffList.length} Staff)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable A4 Letterhead Footer - visible only when printing */}
      <div className="hidden print:block border-t-2 border-teal-700 pt-3 mt-6 text-center space-y-0.5">
        <p className="font-black text-[11px] uppercase tracking-widest text-teal-800">
          A L - S H A A F I &nbsp; H E A L T H C A R E &nbsp; C O M P L E X
        </p>
        <p className="font-extrabold text-xs text-teal-700 font-mono">
          0423-6630654 &nbsp;|&nbsp; 0304-4441447
        </p>
        <p className="text-[10px] font-bold text-slate-500">
          1-B, Guldasht Town Zarar Shaheed Road Lahore Cantt.
        </p>
      </div>

      {/* Official Export Reports Modal */}
      {isExportModalOpen && (
        <ExportReportsModal
          initialReportType="attendance"
          currentUser={currentUser}
          onClose={() => setIsExportModalOpen(false)}
        />
      )}
    </div>
  );
};
