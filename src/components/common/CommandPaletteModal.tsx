import React, { useState, useEffect, useRef } from 'react';
import { store } from '../../services/store';
import { Patient, Token, StaffUser } from '../../types';
import {
  Search,
  UserPlus,
  Moon,
  Sun,
  Keyboard,
  X,
  FileText,
  UserCheck,
  Stethoscope,
  Building,
  FlaskConical,
  Pill,
  ShieldCheck,
  Command,
  ArrowRight,
  Sparkles,
  Mic,
  Bot,
  Printer,
  Users,
  DollarSign,
} from 'lucide-react';

interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: { type: 'staff' | 'patient'; data: StaffUser | Patient } | null;
  activePortalRole: string | null;
  onRoleSwitch?: (role: any) => void;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  activePortalRole,
  onRoleSwitch,
}) => {
  const [query, setQuery] = useState('');
  const [showShortcutHelp, setShowShortcutHelp] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const isStaff = currentUser?.type === 'staff';
  const staffData = isStaff && currentUser?.data ? (currentUser.data as StaffUser) : null;

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    } else {
      setQuery('');
      setShowShortcutHelp(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const patients = isStaff ? store.getPatients() : [];
  const tokens = isStaff ? store.getTokens() : [];

  const filteredPatients = query.trim()
    ? patients.filter(
        (p) =>
          p.name.toLowerCase().includes(query.toLowerCase()) ||
          p.id.toLowerCase().includes(query.toLowerCase()) ||
          p.phone.includes(query)
      ).slice(0, 5)
    : [];

  const filteredTokens = query.trim()
    ? tokens.filter(
        (t) =>
          t.tokenNumber.toString().includes(query) ||
          t.patientName.toLowerCase().includes(query.toLowerCase()) ||
          t.patientId.toLowerCase().includes(query.toLowerCase())
      ).slice(0, 5)
    : [];

  const handleAction = (actionType: string, payload?: any) => {
    onClose();

    switch (actionType) {
      case 'new_patient':
        window.dispatchEvent(new CustomEvent('ahc_action_new_patient'));
        break;
      case 'toggle_theme': {
        const root = document.documentElement;
        const isDark = root.classList.contains('dark');
        if (isDark) {
          root.classList.remove('dark');
          localStorage.setItem('ahc_theme', 'light');
        } else {
          root.classList.add('dark');
          localStorage.setItem('ahc_theme', 'dark');
        }
        break;
      }
      case 'search_patient':
        window.dispatchEvent(new CustomEvent('ahc_action_search_patient', { detail: { query: payload } }));
        break;
      case 'switch_role':
        if (onRoleSwitch && payload) {
          onRoleSwitch(payload);
        }
        break;
      case 'gemini_chat':
        window.dispatchEvent(new CustomEvent('ahc_open_gemini_chat', { detail: { role: payload } }));
        break;
      case 'gemini_transcribe':
        window.dispatchEvent(new CustomEvent('ahc_open_gemini_transcribe'));
        break;
      case 'export_reports':
        window.dispatchEvent(new CustomEvent('ahc_open_export_reports', { detail: { type: payload } }));
        break;
      default:
        break;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Header */}
        <div className="relative flex items-center px-4 border-b border-slate-100 dark:border-slate-800">
          <Search className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search patients, token #, or type a command... (e.g., 'new', 'dark')"
            className="w-full py-4 px-3 text-sm sm:text-base font-semibold text-slate-800 dark:text-slate-100 bg-transparent outline-hidden placeholder:text-slate-400"
          />
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowShortcutHelp(!showShortcutHelp)}
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold flex items-center gap-1"
              title="View Shortcuts Cheat Sheet"
            >
              <Keyboard className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Shortcuts Cheat Sheet View */}
        {showShortcutHelp ? (
          <div className="p-5 max-h-[60vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2">
                <Keyboard className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                Staff Keyboard Shortcuts Cheat Sheet
              </h3>
              <button
                onClick={() => setShowShortcutHelp(false)}
                className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline"
              >
                Back to Commands
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="font-semibold text-slate-700 dark:text-slate-300">Command Search Bar</span>
                <kbd className="px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md font-mono font-bold text-slate-800 dark:text-slate-200 shadow-2xs">
                  Ctrl + K
                </kbd>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="font-semibold text-slate-700 dark:text-slate-300">New Patient Reg.</span>
                <kbd className="px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md font-mono font-bold text-slate-800 dark:text-slate-200 shadow-2xs">
                  Ctrl + N
                </kbd>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="font-semibold text-slate-700 dark:text-slate-300">Toggle Day/Night Mode</span>
                <kbd className="px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md font-mono font-bold text-slate-800 dark:text-slate-200 shadow-2xs">
                  Ctrl + D
                </kbd>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="font-semibold text-slate-700 dark:text-slate-300">Shortcuts Reference</span>
                <kbd className="px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md font-mono font-bold text-slate-800 dark:text-slate-200 shadow-2xs">
                  Shift + ?
                </kbd>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="font-semibold text-slate-700 dark:text-slate-300">Close Palette / Modal</span>
                <kbd className="px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md font-mono font-bold text-slate-800 dark:text-slate-200 shadow-2xs">
                  Esc
                </kbd>
              </div>
            </div>
          </div>
        ) : (
          /* Command List Body */
          <div className="p-3 max-h-[60vh] overflow-y-auto space-y-4">
            {/* Quick Actions Group */}
            <div>
              <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider px-3 mb-1.5">
                Quick Administrative Actions
              </p>
              <div className="space-y-1">
                {isStaff && (
                  <button
                    onClick={() => handleAction('new_patient')}
                    className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-teal-50 dark:hover:bg-teal-950/40 text-slate-800 dark:text-slate-100 hover:text-teal-900 dark:hover:text-teal-300 flex items-center justify-between group transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-7 h-7 rounded-lg bg-teal-100 dark:bg-teal-900/50 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
                        <UserPlus className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-xs font-bold block">Register New Patient</span>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400">
                          Jump straight to patient intake form
                        </span>
                      </div>
                    </div>
                    <kbd className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md font-mono text-[10px] font-bold text-slate-600 dark:text-slate-400">
                      Ctrl+N
                    </kbd>
                  </button>
                )}

                <button
                  onClick={() => handleAction('toggle_theme')}
                  className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-amber-50 dark:hover:bg-amber-950/30 text-slate-800 dark:text-slate-100 hover:text-amber-900 dark:hover:text-amber-300 flex items-center justify-between group transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-lg bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                      <Sun className="w-4 h-4 dark:hidden" />
                      <Moon className="w-4 h-4 hidden dark:block" />
                    </div>
                    <div>
                      <span className="text-xs font-bold block">Toggle Day / Night Shift Theme</span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">
                        Optimized high-contrast dark mode for night hospital shifts
                      </span>
                    </div>
                  </div>
                  <kbd className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md font-mono text-[10px] font-bold text-slate-600 dark:text-slate-400">
                    Ctrl+D
                  </kbd>
                </button>

                <button
                  onClick={() => handleAction('gemini_chat', 'clinical_consult')}
                  className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-teal-50 dark:hover:bg-teal-950/40 text-slate-800 dark:text-slate-100 hover:text-teal-900 dark:hover:text-teal-300 flex items-center justify-between group transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-lg bg-teal-100 dark:bg-teal-900/50 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold block flex items-center gap-1.5">
                        Open Gemini Clinical AI Assistant
                        <span className="text-[9px] bg-teal-100 dark:bg-teal-900 text-teal-800 dark:text-teal-200 px-1.5 py-0.2 rounded font-mono">
                          gemini-4-hydrogen
                        </span>
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">
                        Multi-turn clinical consult, differential diagnosis, and dosing
                      </span>
                    </div>
                  </div>
                  <kbd className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md font-mono text-[10px] font-bold text-slate-600 dark:text-slate-400">
                    Ctrl+J
                  </kbd>
                </button>

                <button
                  onClick={() => handleAction('gemini_transcribe')}
                  className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-slate-800 dark:text-slate-100 hover:text-emerald-900 dark:hover:text-emerald-300 flex items-center justify-between group transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                      <Mic className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold block flex items-center gap-1.5">
                        Transcribe Audio & Dictate Notes
                        <span className="text-[9px] bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 px-1.5 py-0.2 rounded font-mono">
                          gemini-3.5-transcribe
                        </span>
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">
                        Record voice from microphone and transcribe clinical speech
                      </span>
                    </div>
                  </div>
                  <kbd className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md font-mono text-[10px] font-bold text-slate-600 dark:text-slate-400">
                    Ctrl+M
                  </kbd>
                </button>

                <button
                  onClick={() => handleAction('export_reports', 'attendance')}
                  className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-teal-50 dark:hover:bg-teal-950/40 text-slate-800 dark:text-slate-100 hover:text-teal-900 dark:hover:text-teal-300 flex items-center justify-between group transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-lg bg-teal-100 dark:bg-teal-900/50 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
                      <Users className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold block">
                        Export Staff Attendance Report (PDF)
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">
                        A4 printable duty roster, check-in timestamps, and hours audit
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-teal-600 dark:text-teal-400">Print / PDF</span>
                </button>

                <button
                  onClick={() => handleAction('export_reports', 'patients')}
                  className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-sky-50 dark:hover:bg-sky-950/40 text-slate-800 dark:text-slate-100 hover:text-sky-900 dark:hover:text-sky-300 flex items-center justify-between group transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-lg bg-sky-100 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300 flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold block">
                        Export Patient Medical Dossier (PDF)
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">
                        Full clinical summary, prescriptions, lab orders, and vitals
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-sky-600 dark:text-sky-400">Print / PDF</span>
                </button>

                <button
                  onClick={() => handleAction('export_reports', 'financials')}
                  className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-slate-800 dark:text-slate-100 hover:text-emerald-900 dark:hover:text-emerald-300 flex items-center justify-between group transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                      <DollarSign className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold block">
                        Export Hospital Financial Summary (PDF)
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">
                        Official revenue statement, daily cash collections, and expenses
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">Print / PDF</span>
                </button>
              </div>
            </div>

            {/* Portal Switcher for Super Admin / Admin Only */}
            {isStaff && staffData && (staffData.role === 'admin' || staffData.isMasterAdmin === true) && (
              <div>
                <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider px-3 mb-1.5">
                  Administrative Portal Switcher
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 px-1">
                  {[
                    { role: 'receptionist', label: 'Reception', icon: Building },
                    { role: 'doctor', label: 'Doctor Room', icon: Stethoscope },
                    { role: 'lab', label: 'Laboratory', icon: FlaskConical },
                    { role: 'pharmacy', label: 'Pharmacy', icon: Pill },
                    { role: 'admin', label: 'Admin Hub', icon: ShieldCheck },
                  ].map((portal) => (
                    <button
                      key={portal.role}
                      onClick={() => handleAction('switch_role', portal.role)}
                      className={`p-2 rounded-xl text-left border text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                        activePortalRole === portal.role
                          ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-300 dark:border-teal-700 text-teal-800 dark:text-teal-300'
                          : 'bg-slate-50 dark:bg-slate-800/40 border-slate-100 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <portal.icon className="w-3.5 h-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
                      <span className="truncate">{portal.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Search Results */}
            {query.trim() && (
              <>
                {filteredPatients.length > 0 && (
                  <div>
                    <p className="text-[10px] font-black text-teal-600 dark:text-teal-400 uppercase tracking-wider px-3 mb-1.5">
                      Matched Patients ({filteredPatients.length})
                    </p>
                    <div className="space-y-1">
                      {filteredPatients.map((p, idx) => (
                        <button
                          key={`${p.id}-${idx}`}
                          onClick={() => handleAction('search_patient', p.name)}
                          className="w-full text-left p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-full bg-teal-100 dark:bg-teal-900 text-teal-800 dark:text-teal-200 font-bold text-xs flex items-center justify-center shrink-0 overflow-hidden">
                              {p.photoUrl ? (
                                <img
                                  src={p.photoUrl}
                                  alt={p.name}
                                  className="w-full h-full object-cover"
                                  referrerPolicy="no-referrer"
                                />
                              ) : (
                                p.name.charAt(0)
                              )}
                            </div>
                            <div>
                              <span className="text-xs font-bold text-slate-800 dark:text-slate-100 block leading-tight">
                                {p.name}
                              </span>
                              <span className="text-[10px] text-slate-500 font-mono">
                                ID: {p.id} • Phone: {p.phone}
                              </span>
                            </div>
                          </div>
                          <ArrowRight className="w-4 h-4 text-slate-400" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {filteredTokens.length > 0 && (
                  <div>
                    <p className="text-[10px] font-black text-amber-600 dark:text-amber-400 uppercase tracking-wider px-3 mb-1.5">
                      Matched Queue Tokens ({filteredTokens.length})
                    </p>
                    <div className="space-y-1">
                      {filteredTokens.map((t, idx) => (
                        <button
                          key={`${t.id}-${idx}`}
                          onClick={() => handleAction('search_patient', t.patientName)}
                          className="w-full text-left p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="w-7 h-7 rounded-lg bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300 font-black text-xs flex items-center justify-center shrink-0">
                              #{t.tokenNumber}
                            </span>
                            <div>
                              <span className="text-xs font-bold text-slate-800 dark:text-slate-100 block leading-tight">
                                {t.patientName}
                              </span>
                              <span className="text-[10px] text-slate-500 capitalize">
                                Status: {t.queueStatus.replace('_', ' ')} • Dept: {t.department}
                              </span>
                            </div>
                          </div>
                          <ArrowRight className="w-4 h-4 text-slate-400" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {filteredPatients.length === 0 && filteredTokens.length === 0 && (
                  <div className="p-6 text-center text-slate-400 text-xs">
                    No matching patients or tokens found for "{query}".
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Footer info */}
        <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
          <div className="flex items-center gap-3">
            <span>
              <kbd className="font-mono bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1 rounded text-[10px]">
                ↑↓
              </kbd>{' '}
              Navigate
            </span>
            <span>
              <kbd className="font-mono bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1 rounded text-[10px]">
                Esc
              </kbd>{' '}
              Close
            </span>
          </div>
          <span className="font-semibold text-teal-600 dark:text-teal-400 flex items-center gap-1">
            <Sparkles className="w-3 h-3" /> Shortcuts Active
          </span>
        </div>
      </div>
    </div>
  );
};
