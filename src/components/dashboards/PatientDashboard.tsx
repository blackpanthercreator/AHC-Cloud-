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
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 sm:gap-4">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200/80 dark:border-rose-800/70 flex items-center justify-center font-bold text-lg shrink-0">
            <Heart className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
              Patient Health Portal · {currentPatient.id}
            </span>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 mt-0.5">
              Welcome, {currentPatient.name}
            </h2>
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
            className="flex items-center justify-center gap-1.5 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 text-teal-800 dark:text-teal-200 text-xs font-semibold px-3.5 py-2 rounded-xl border border-teal-200/80 dark:border-teal-800 transition-colors cursor-pointer flex-1 sm:flex-none whitespace-nowrap"
            title="Ask any question about hospital timings, doctors, and services"
          >
            <Sparkles className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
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
            className="flex items-center justify-center gap-1.5 bg-slate-50 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/50 text-slate-800 dark:text-slate-200 text-xs font-semibold px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer flex-1 sm:flex-none whitespace-nowrap"
          >
            <Heart className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
            AI Health Guide
          </button>
          <button
            onClick={onLogout}
            className="flex items-center justify-center gap-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 transition-colors w-full sm:w-auto cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
            Exit Portal
          </button>
        </div>
      </div>

      {/* Main Historical Medical Records Component */}
      <PatientHistoryComponent patient={currentPatient} />
    </div>
  );
};
