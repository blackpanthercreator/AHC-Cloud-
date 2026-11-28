import React from 'react';
import { Patient } from '../../types';
import { PatientHistoryComponent } from '../patient/PatientHistoryComponent';
import { Heart, LogOut, ShieldCheck, Sparkles } from 'lucide-react';

interface PatientDashboardProps {
  currentPatient: Patient;
  onLogout: () => void;
}

export const PatientDashboard: React.FC<PatientDashboardProps> = ({ currentPatient, onLogout }) => {
  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-xl p-4 sm:p-5 border border-slate-200 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center font-bold text-lg shrink-0">
            <Heart className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded border border-rose-100">
              AHC Cloud Patient Portal
            </span>
            <h2 className="text-base sm:text-lg font-bold text-slate-800 mt-1">Welcome, {currentPatient.name}</h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => {
              window.dispatchEvent(
                new CustomEvent('ahc_open_gemini_chat', {
                  detail: {
                    role: 'hospital_info',
                    prompt: `Hello, I am patient ${currentPatient.name}. Can you tell me about hospital consultation fees, specialist doctors, diagnostic tests, and timings?`,
                  },
                })
              );
            }}
            className="flex items-center justify-center gap-1.5 bg-gradient-to-r from-cyan-50 to-teal-50 hover:from-cyan-100 hover:to-teal-100 text-teal-900 text-xs font-bold px-3 py-2 rounded-lg border border-teal-300 transition-colors shadow-2xs cursor-pointer flex-1 sm:flex-none whitespace-nowrap"
            title="Ask any question about hospital timings, doctors, and services"
          >
            <Sparkles className="w-4 h-4 text-teal-600 shrink-0" />
            Hospital Help Desk AI
          </button>

          <button
            onClick={() => {
              window.dispatchEvent(
                new CustomEvent('ahc_open_gemini_chat', {
                  detail: {
                    role: 'patient_guide',
                    prompt: `Hello, I am patient ${currentPatient.name}. Can you explain general health guidelines and how to understand hospital lab reports?`,
                  },
                })
              );
            }}
            className="flex items-center justify-center gap-1.5 bg-gradient-to-r from-teal-50 to-emerald-50 hover:from-teal-100 hover:to-emerald-100 text-teal-800 text-xs font-bold px-3 py-2 rounded-lg border border-teal-200 transition-colors shadow-2xs cursor-pointer flex-1 sm:flex-none whitespace-nowrap"
          >
            <Heart className="w-4 h-4 text-rose-600 shrink-0" />
            AI Health Guide
          </button>
          <button
            onClick={onLogout}
            className="flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold px-4 py-2 rounded-lg border border-slate-200 transition-colors w-full sm:w-auto cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-4 h-4 text-rose-600" />
            Exit Patient Portal
          </button>
        </div>
      </div>

      {/* Main Historical Medical Records Component */}
      <PatientHistoryComponent patient={currentPatient} />
    </div>
  );
};
