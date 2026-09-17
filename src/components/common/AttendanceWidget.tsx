import React, { useEffect, useState } from 'react';
import { StaffUser, StaffAttendance } from '../../types';
import { store } from '../../services/store';
import { Clock, LogIn, LogOut, CheckCircle2, UserCheck } from 'lucide-react';

interface AttendanceWidgetProps {
  currentUser: StaffUser;
}

export const AttendanceWidget: React.FC<AttendanceWidgetProps> = ({ currentUser }) => {
  const [attendance, setAttendance] = useState<StaffAttendance | null>(null);

  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    const syncAttendance = () => {
      const records = store.getAttendance();
      const myRecord = records.find((r) => r.staffId === currentUser.id && r.date === today);
      setAttendance(myRecord || null);
    };

    syncAttendance();
    const unsubscribe = store.subscribe(syncAttendance);
    return () => unsubscribe();
  }, [currentUser.id, today]);

  const handleClockIn = () => {
    store.clockInStaff(currentUser.id, currentUser.name, currentUser.role);
  };

  const handleClockOut = () => {
    store.clockOutStaff(currentUser.id);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center shrink-0">
          <Clock className="w-5 h-5" />
        </div>
        <div>
          <h4 className="font-bold text-xs text-slate-900 uppercase tracking-wider">
            Daily Attendance Marking
          </h4>
          <p className="text-xs text-slate-500">
            {currentUser.name} ({currentUser.role.toUpperCase()}) • Date: {today}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 w-full sm:w-auto">
        {attendance?.status === 'clocked_in' ? (
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200">
              Clocked In: {attendance.clockInTime}
            </span>
            <button
              onClick={handleClockOut}
              className="flex items-center justify-center gap-1.5 bg-rose-700 hover:bg-rose-600 text-white font-bold text-xs px-4 py-2 rounded-xl transition-colors shadow-sm w-full sm:w-auto"
            >
              <LogOut className="w-4 h-4" />
              Clock Out
            </button>
          </div>
        ) : attendance?.status === 'present' ? (
          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded-xl">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Duty Completed Today ({attendance.clockInTime} - {attendance.clockOutTime})
          </span>
        ) : (
          <button
            onClick={handleClockIn}
            className="flex items-center justify-center gap-1.5 bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs px-4 py-2 rounded-xl transition-colors shadow-sm w-full sm:w-auto"
          >
            <LogIn className="w-4 h-4" />
            Clock In Now
          </button>
        )}
      </div>
    </div>
  );
};
