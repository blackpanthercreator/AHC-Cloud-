import React, { useState, useEffect } from 'react';
import { store } from '../../services/store';
import { StaffAttendance, StaffUser } from '../../types';
import { Users, Calendar, Download, Search, CheckCircle2, XCircle, Clock } from 'lucide-react';
import { AHCLogo } from '../common/AHCLogo';
import { AlShaafiWatermark } from '../common/PrintModal';

export const AttendanceReportComponent: React.FC = () => {
  const [attendanceRecords, setAttendanceRecords] = useState<StaffAttendance[]>([]);
  const [staffList, setStaffList] = useState<StaffUser[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const fetchData = () => {
      setAttendanceRecords(store.getAttendance());
      setStaffList(store.getStaff());
    };
    fetchData();
    const unsubscribe = store.subscribe(fetchData);
    return () => unsubscribe();
  }, []);

  const dateRecords = attendanceRecords.filter((r) => r.date === selectedDate);

  // Combine staff with today's status
  const staffStatusList = staffList.map((staff) => {
    const record = dateRecords.find((r) => r.staffId === staff.id);
    return {
      staff,
      record,
      status: record ? record.status : 'absent',
    };
  });

  const filteredStaff = staffStatusList.filter(
    (item) =>
      item.staff.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.staff.role.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.staff.department?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const presentCount = staffStatusList.filter((s) => s.status === 'clocked_in' || s.status === 'present').length;
  const absentCount = staffStatusList.length - presentCount;

  const handleSaveReportAsPdf = () => {
    const contentHtml = `
      <div style="padding: 20px; font-family: sans-serif; color: #0f172a;">
        <h2 style="color: #0077B6; margin-bottom: 4px;">AL-SHAAFI HEALTHCARE - STAFF ATTENDANCE REPORT</h2>
        <p style="margin: 0 0 15px 0; font-size: 13px;"><strong>Report Date:</strong> ${selectedDate}</p>
        <p style="font-size: 13px;"><strong>Total Staff:</strong> ${staffList.length} &nbsp;|&nbsp; <strong>Present:</strong> ${presentCount} &nbsp;|&nbsp; <strong>Absent:</strong> ${absentCount}</p>
        <table border="1" cellpadding="8" style="border-collapse: collapse; width: 100%; margin-top: 15px; font-size: 12px;">
          <thead>
            <tr style="background: #f1f5f9;">
              <th>Staff Name</th>
              <th>Role</th>
              <th>Department</th>
              <th>Status</th>
              <th>Clock-in Time</th>
            </tr>
          </thead>
          <tbody>
            ${filteredStaff
              .map(
                (s) => `
              <tr>
                <td><strong>${s.staff.name}</strong></td>
                <td>${s.staff.role.toUpperCase()}</td>
                <td>${s.staff.department || 'General'}</td>
                <td>${s.status === 'clocked_in' || s.status === 'present' ? 'PRESENT' : 'ABSENT'}</td>
                <td>${s.record?.clockIn || '--:--'}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;

    store.addSavedDocument({
      title: `Staff Attendance Report (${selectedDate})`,
      category: 'Attendance Report',
      savedBy: 'Super Admin',
      fileSize: '150 KB',
      summaryText: `Daily attendance report for ${selectedDate}: ${presentCount} Present, ${absentCount} Absent out of ${staffList.length} staff.`,
      contentHtml,
    });
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6 relative overflow-hidden">
      <div className="hidden print:block">
        <AlShaafiWatermark isMonochrome={true} />
      </div>
      {/* Printable A4 Letterhead Header - visible only when printing */}
      <div className="hidden print:block border-b-2 border-[#D91B36] pb-4 mb-4">
        <div className="flex items-start justify-between">
          <AHCLogo size="md" showText={true} />
          <div className="text-right text-xs text-slate-600 space-y-0.5">
            <p className="font-bold text-slate-900 uppercase">Hospital Human Resources Dept</p>
            <p className="font-mono text-[#D91B36] font-bold">Staff Attendance Report (A4 Sheet)</p>
            <p className="text-[10px] text-slate-500">Date: {selectedDate}</p>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b pb-4 print:border-none">
        <div>
          <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-teal-600" />
            Staff Attendance & Presence Monitoring
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Monitor real-time clock-in/clock-out logs and generate presence reports
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs">
            <Calendar className="w-4 h-4 text-slate-400" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent text-slate-800 font-bold focus:outline-none"
            />
          </div>

          <button
            onClick={handleSaveReportAsPdf}
            className="flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold px-3.5 py-2 rounded-xl transition-colors shadow-xs"
            title="Save PDF & archive to Saved Vault"
          >
            <Download className="w-4 h-4" />
            Save as PDF / Vault
          </button>

          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold px-3.5 py-2 rounded-xl transition-colors"
          >
            Export / Print Report
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Total Staff</span>
          <span className="text-2xl font-black font-mono text-slate-900">{staffList.length}</span>
        </div>
        <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 block">Present / On Duty</span>
          <span className="text-2xl font-black font-mono text-emerald-800">{presentCount}</span>
        </div>
        <div className="bg-rose-50 border border-rose-200 p-4 rounded-xl">
          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-800 block">Off Duty / Absent</span>
          <span className="text-2xl font-black font-mono text-rose-800">{absentCount}</span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          placeholder="Filter staff name or department..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
        />
      </div>

      {/* Attendance Table */}
      <div className="overflow-x-auto border border-slate-200 rounded-xl">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-100 text-slate-600 font-bold uppercase text-[10px]">
            <tr>
              <th className="p-3">Staff Member</th>
              <th className="p-3">Role / Dept</th>
              <th className="p-3">Status</th>
              <th className="p-3">Clock In</th>
              <th className="p-3">Clock Out</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredStaff.map(({ staff, record, status }, idx) => (
              <tr key={`${staff.id}-${idx}`} className="hover:bg-slate-50/80">
                <td className="p-3">
                  <div className="font-bold text-slate-900">{staff.name}</div>
                  <div className="text-[10px] text-slate-400 font-mono">{staff.username}</div>
                </td>
                <td className="p-3">
                  <span className="font-semibold text-slate-800 uppercase text-[10px] bg-slate-100 px-2 py-0.5 rounded">
                    {staff.role}
                  </span>
                  <div className="text-[11px] text-slate-500 mt-0.5">{staff.department}</div>
                </td>
                <td className="p-3">
                  {status === 'clocked_in' ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase bg-cyan-100 text-cyan-800 px-2.5 py-0.5 rounded-full">
                      <Clock className="w-3 h-3 text-cyan-600 animate-pulse" /> On Duty Now
                    </span>
                  ) : status === 'present' ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Shift Completed
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase bg-slate-100 text-slate-500 px-2.5 py-0.5 rounded-full">
                      <XCircle className="w-3 h-3 text-slate-400" /> Not Clocked In
                    </span>
                  )}
                </td>
                <td className="p-3 font-mono font-bold text-slate-800">
                  {record?.clockInTime || '-'}
                </td>
                <td className="p-3 font-mono text-slate-600">
                  {record?.clockOutTime || '-'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Printable A4 Letterhead Footer - visible only when printing */}
      <div className="hidden print:block border-t-2 border-[#D91B36] pt-3 mt-6 text-center space-y-0.5">
        <p className="font-black text-[11px] uppercase tracking-widest text-[#D91B36]">
          A L - S H A A F I &nbsp; H E A L T H C A R E &nbsp; C O M P L E X
        </p>
        <p className="font-extrabold text-xs text-[#D91B36] font-mono">
          0423-6630654 &nbsp;|&nbsp; 0304-4441447
        </p>
        <p className="text-[10px] font-bold text-[#D91B36]">
          1-B, Guldasht Town Zarar Shaheed Road Lahore Cantt.
        </p>
      </div>
    </div>
  );
};
