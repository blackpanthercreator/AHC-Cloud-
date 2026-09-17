import React from 'react';
import { Patient } from '../../types';
import { PatientHistoryComponent } from '../patient/PatientHistoryComponent';
import { Heart, LogOut, ShieldCheck } from 'lucide-react';

interface PatientDashboardProps {
  currentPatient: Patient;
  onLogout: () => void;
}

export const PatientDashboard: React.FC<PatientDashboardProps> = ({ currentPatient, onLogout }) => {
  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center font-bold text-lg shrink-0">
            <Heart className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded border border-rose-100">
              AHC Cloud Patient Portal
            </span>
            <h2 className="text-lg font-bold text-slate-800 mt-1">Welcome, {currentPatient.name}</h2>
          </div>
        </div>

        <button
          onClick={onLogout}
          className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold px-4 py-2 rounded-lg border border-slate-200 transition-colors"
        >
          <LogOut className="w-4 h-4 text-rose-600" />
          Exit Patient Portal
        </button>
      </div>

      {/* Main Historical Medical Records Component */}
      <PatientHistoryComponent patient={currentPatient} />
    </div>
  );
};
