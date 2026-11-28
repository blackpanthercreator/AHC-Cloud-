import React, { useState, useEffect, useRef } from 'react';
import { Role, StaffUser, Patient } from '../../types';
import { AssistantRole } from '../../services/gemini';
import { store } from '../../services/store';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { AppTheme } from './ThemeToggle';
import {
  Search,
  Sparkles,
  Mic,
  Printer,
  Clock,
  ShieldCheck,
  ShieldAlert,
  Stethoscope,
  FlaskConical,
  Pill,
  Users,
  Calendar,
  DollarSign,
  Activity,
  FileText,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  LogOut,
  Sun,
  Moon,
  Droplets,
  ChevronUp,
  ChevronDown,
  X,
  Bell,
  Lock,
  ExternalLink,
  Sliders,
  CheckCircle2,
} from 'lucide-react';
import { playHospitalChime } from '../../services/billingUtils';

interface Windows11TaskbarProps {
  currentUser: { type: 'staff' | 'patient'; data: StaffUser | Patient } | null;
  activePortalRole: Role | null;
  onSwitchRole: (role: Role) => void;
  onOpenGeminiChat: (role?: AssistantRole, prompt?: string) => void;
  onOpenTranscriber: () => void;
  onOpenCommandPalette: () => void;
  onOpenExportReports: () => void;
  onLogout: () => void;
}

export const Windows11Taskbar: React.FC<Windows11TaskbarProps> = ({
  currentUser,
  activePortalRole,
  onSwitchRole,
  onOpenGeminiChat,
  onOpenTranscriber,
  onOpenCommandPalette,
  onOpenExportReports,
  onLogout,
}) => {
  const [isStartOpen, setIsStartOpen] = useState(false);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [hoveredApp, setHoveredApp] = useState<string | null>(null);
  const [unreadToastsCount, setUnreadToastsCount] = useState(0);
  const [waitingQueueCount, setWaitingQueueCount] = useState(0);
  const isOnline = useOnlineStatus();

  const startMenuRef = useRef<HTMLDivElement>(null);
  const calendarRef = useRef<HTMLDivElement>(null);

  const isStaff = currentUser?.type === 'staff';
  const staffData = isStaff ? (currentUser?.data as StaffUser) : null;
  const patientData = !isStaff ? (currentUser?.data as Patient) : null;
  const isAdminUser = Boolean(
    isStaff && staffData && ((staffData.role || '').trim().toLowerCase() === 'admin' || staffData.isMasterAdmin === true)
  );

  const canAccessRole = (targetRole?: Role): boolean => {
    if (!targetRole) return true;
    if (!currentUser) return true; // Logged out: clicking jumps to that portal's login tab
    if (!isStaff || !staffData) return targetRole === 'patient';
    if (isAdminUser) return targetRole !== 'patient';
    return staffData.role === targetRole;
  };

  // Real-time clock update (every 1 second)
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Sync real-time badge counts from Store
  useEffect(() => {
    const syncCounts = () => {
      const toasts = store.getToasts();
      setUnreadToastsCount(toasts.length);
      const tokens = store.getTokens();
      setWaitingQueueCount(tokens.filter((t) => t.queueStatus === 'waiting').length);
    };

    syncCounts();
    const unsubscribe = store.subscribe(syncCounts);
    return () => unsubscribe();
  }, []);

  // Close flyouts on outside click or Escape key
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (startMenuRef.current && !startMenuRef.current.contains(e.target as Node)) {
        setIsStartOpen(false);
      }
      if (calendarRef.current && !calendarRef.current.contains(e.target as Node)) {
        setIsCalendarOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsStartOpen(false);
        setIsCalendarOpen(false);
      }
    };

    window.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleToggleTheme = (themeName?: AppTheme) => {
    if (themeName) {
      window.dispatchEvent(new CustomEvent('ahc_set_theme', { detail: { theme: themeName } }));
      return;
    }

    // Toggle cycle
    const currentTheme = localStorage.getItem('ahc_theme') || 'liquid';
    let next: AppTheme = 'liquid';
    if (currentTheme === 'liquid') next = 'dark';
    else if (currentTheme === 'dark') next = 'light';
    else next = 'liquid';

    window.dispatchEvent(new CustomEvent('ahc_set_theme', { detail: { theme: next } }));
  };

  const currentTheme = (typeof window !== 'undefined' ? localStorage.getItem('ahc_theme') : 'liquid') || 'liquid';

  // Windows 11 Pinned Apps List
  const pinnedApps = [
    {
      id: 'reception',
      name: 'Reception OPD',
      desc: 'Token generation & billing',
      icon: Stethoscope,
      role: 'receptionist' as Role,
      color: 'from-sky-500 to-blue-600',
      action: () => {
        onSwitchRole('receptionist');
        setIsStartOpen(false);
      },
    },
    {
      id: 'doctor',
      name: 'Doctor OPD',
      desc: 'Patient consultation & Rx',
      icon: Users,
      role: 'doctor' as Role,
      color: 'from-emerald-500 to-teal-600',
      action: () => {
        onSwitchRole('doctor');
        setIsStartOpen(false);
      },
    },
    {
      id: 'lab',
      name: 'Pathology Lab',
      desc: 'Lab tests & diagnostics',
      icon: FlaskConical,
      role: 'lab' as Role,
      color: 'from-purple-500 to-indigo-600',
      action: () => {
        onSwitchRole('lab');
        setIsStartOpen(false);
      },
    },
    {
      id: 'pharmacy',
      name: 'Pharmacy',
      desc: 'Medicine stock & dispensing',
      icon: Pill,
      role: 'pharmacy' as Role,
      color: 'from-amber-500 to-orange-600',
      action: () => {
        onSwitchRole('pharmacy');
        setIsStartOpen(false);
      },
    },
    {
      id: 'admin',
      name: 'Admin Command',
      desc: 'Hospital ERP & Analytics',
      icon: ShieldCheck,
      role: 'admin' as Role,
      color: 'from-rose-500 to-red-600',
      action: () => {
        onSwitchRole('admin');
        setIsStartOpen(false);
      },
    },
    {
      id: 'queue',
      name: 'Queue Tracker',
      desc: 'Live room caller & audio chime',
      icon: Clock,
      role: 'receptionist' as Role,
      badge: waitingQueueCount > 0 ? `${waitingQueueCount} waiting` : undefined,
      color: 'from-teal-500 to-cyan-600',
      action: () => {
        if (activePortalRole === 'receptionist' || activePortalRole === 'admin') {
          window.dispatchEvent(new CustomEvent('ahc_open_queue_tab'));
        } else {
          onSwitchRole('receptionist');
        }
        setIsStartOpen(false);
      },
    },
    {
      id: 'gemini',
      name: 'Hospital Gemini AI',
      desc: 'Professional Hospital Assistant',
      icon: Sparkles,
      color: 'from-teal-500 via-emerald-500 to-indigo-600',
      action: () => {
        onOpenGeminiChat('hospital_info');
        setIsStartOpen(false);
      },
    },
    {
      id: 'transcribe',
      name: 'Voice Dictation',
      desc: 'AI Consultation Transcriber',
      icon: Mic,
      color: 'from-violet-500 to-purple-600',
      action: () => {
        onOpenTranscriber();
        setIsStartOpen(false);
      },
    },
    {
      id: 'pdf_export',
      name: 'Export PDF Reports',
      desc: 'Attendance, records, finance',
      icon: Printer,
      color: 'from-emerald-600 to-teal-700',
      action: () => {
        onOpenExportReports();
        setIsStartOpen(false);
      },
    },
    {
      id: 'patient_portal',
      name: 'Patient Vault',
      desc: 'Self-service medical records',
      icon: FileText,
      role: 'patient' as Role,
      color: 'from-blue-500 to-cyan-600',
      action: () => {
        onSwitchRole('patient');
        setIsStartOpen(false);
      },
    },
    {
      id: 'command_palette',
      name: 'Quick Commands',
      desc: 'Keyboard shortcut launcher',
      icon: Search,
      color: 'from-slate-600 to-slate-800',
      action: () => {
        onOpenCommandPalette();
        setIsStartOpen(false);
      },
    },
    {
      id: 'activities',
      name: 'Audit Log',
      desc: 'System event timeline',
      icon: Activity,
      role: 'admin' as Role,
      color: 'from-teal-600 to-emerald-800',
      action: () => {
        onSwitchRole('admin');
        setIsStartOpen(false);
      },
    },
    {
      id: 'firewall_shield',
      name: 'Firewall & Security',
      desc: 'WAF & Anti-Hacking Shield',
      icon: ShieldAlert,
      role: 'admin' as Role,
      badge: 'Active',
      color: 'from-slate-900 via-teal-900 to-emerald-800',
      action: () => {
        onSwitchRole('admin');
        if (isAdminUser) {
          window.dispatchEvent(new CustomEvent('ahc_open_security_tab'));
        }
        setIsStartOpen(false);
      },
    },
  ];

  const filteredPinnedApps = searchQuery.trim()
    ? pinnedApps.filter(
        (a) =>
          a.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          a.desc.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : pinnedApps;

  // Real-time recent items for Windows 11 "Recommended" section
  const recentTokens = store.getTokens().slice(0, 3);
  const recentBills = store.getBills().slice(0, 2);

  return (
    <>
      {/* ------------------------------------------------------------- */}
      {/* Windows 11 Start Menu Flyout Window                          */}
      {/* ------------------------------------------------------------- */}
      {isStartOpen && (
        <div
          ref={startMenuRef}
          className="fixed bottom-20 md:bottom-16 left-1/2 -translate-x-1/2 w-[calc(100vw-16px)] sm:w-[92vw] max-w-[560px] z-50 animate-in fade-in slide-in-from-bottom-4 duration-200 select-none no-print"
        >
          <div className="win11-acrylic rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-white/60 dark:border-white/15 shadow-[0_24px_64px_rgba(0,0,0,0.28)] flex flex-col gap-4 max-h-[75vh] sm:max-h-[82vh] overflow-y-auto">
            {/* Search Input Bar */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Type here to search hospital apps, portals, or tools..."
                className="w-full pl-10 pr-4 py-2 bg-slate-100/80 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 focus:bg-white dark:focus:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 focus:border-teal-500 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-100 placeholder:text-slate-400 transition-all outline-none"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Pinned Section */}
            <div>
              <div className="flex items-center justify-between px-1 mb-2.5">
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100">Pinned Apps</span>
                <span className="text-[11px] font-semibold text-teal-600 dark:text-teal-400">All apps &gt;</span>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {filteredPinnedApps.map((app) => {
                  const Icon = app.icon;
                  const isActive = app.role && activePortalRole === app.role;
                  const isLocked = Boolean(currentUser && app.role && !canAccessRole(app.role));
                  return (
                    <button
                      key={app.id}
                      onClick={app.action}
                      title={isLocked ? 'Restricted: Only your assigned portal or Admin access allowed' : app.desc}
                      className={`relative flex flex-col items-center justify-center p-3 rounded-2xl transition-all group text-center ${
                        isLocked
                          ? 'opacity-45 cursor-not-allowed border border-transparent'
                          : isActive
                          ? 'bg-teal-500/15 border border-teal-500/40 shadow-xs cursor-pointer'
                          : 'hover:bg-white/60 dark:hover:bg-slate-800/60 hover:-translate-y-0.5 active:scale-95 border border-transparent cursor-pointer'
                      }`}
                    >
                      <div
                        className={`w-10 h-10 rounded-xl bg-gradient-to-br ${app.color} text-white flex items-center justify-center shadow-md mb-2 ${
                          isLocked ? '' : 'group-hover:scale-110'
                        } transition-transform relative`}
                      >
                        <Icon className="w-5 h-5" />
                        {isLocked && (
                          <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-slate-900 text-amber-400 flex items-center justify-center border border-slate-700">
                            <Lock className="w-2.5 h-2.5" />
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200 line-clamp-1">
                        {app.name}
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                        {isLocked ? 'Locked Portal' : app.desc}
                      </span>
                      {app.badge && !isLocked && (
                        <span className="mt-1 px-1.5 py-0.2 bg-teal-600 text-white rounded-full text-[9px] font-black animate-pulse">
                          {app.badge}
                        </span>
                      )}
                      {isActive && (
                        <span className="w-1.5 h-1.5 rounded-full bg-teal-500 absolute bottom-1 left-1/2 -translate-x-1/2 shadow-sm" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Recommended Section (Recent Records) */}
            <div className="border-t border-slate-200/60 dark:border-slate-800/60 pt-3">
              <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block mb-2 px-1">
                Recent Hospital Activity
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {recentTokens.map((t) => (
                  <div
                    key={t.id}
                    onClick={() => {
                      if (canAccessRole('doctor')) {
                        onSwitchRole('doctor');
                        setIsStartOpen(false);
                      } else if (canAccessRole('receptionist')) {
                        onSwitchRole('receptionist');
                        setIsStartOpen(false);
                      }
                    }}
                    className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-white/60 dark:hover:bg-slate-800/60 transition-all cursor-pointer border border-transparent hover:border-slate-200/50"
                  >
                    <div className="w-7 h-7 rounded-lg bg-teal-100 dark:bg-teal-900/40 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0 font-bold text-[10px]">
                      {t.tokenNumber}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate leading-tight">
                        {t.patientName}
                      </p>
                      <p className="text-[10px] text-slate-500 truncate">
                        {t.doctorName} • {t.department}
                      </p>
                    </div>
                  </div>
                ))}
                {recentBills.map((b) => (
                  <div
                    key={b.id}
                    onClick={() => {
                      if (canAccessRole('receptionist')) {
                        onSwitchRole('receptionist');
                        setIsStartOpen(false);
                      }
                    }}
                    className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-white/60 dark:hover:bg-slate-800/60 transition-all cursor-pointer border border-transparent hover:border-slate-200/50"
                  >
                    <div className="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0 font-bold text-[10px]">
                      Rs
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate leading-tight">
                        {b.patientName} (Rs. {b.grandTotal.toLocaleString()})
                      </p>
                      <p className="text-[10px] text-slate-500 truncate">
                        Invoice: {b.billNumber} • {b.paymentMode}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Start Menu Footer: User Profile, Theme Selector & Power Button */}
            <div className="border-t border-slate-200/80 dark:border-slate-800/80 pt-3 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-teal-600 text-white flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden shadow-xs">
                  {currentUser ? (
                    (isStaff ? staffData?.photoUrl : patientData?.photoUrl) ? (
                      <img
                        src={isStaff ? staffData?.photoUrl : patientData?.photoUrl}
                        alt="User"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      (currentUser.data?.name || 'U').substring(0, 2).toUpperCase()
                    )
                  ) : (
                    'AHC'
                  )}
                </div>
                <div className="min-w-0">
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block truncate leading-tight">
                    {currentUser?.data.name || 'AHC Cloud Guest'}
                  </span>
                  <span className="text-[10px] text-slate-500 uppercase font-semibold">
                    {currentUser
                      ? isStaff
                        ? activePortalRole?.toUpperCase()
                        : `PATIENT (${patientData?.id})`
                      : 'Hospital Portal'}
                  </span>
                </div>
              </div>

              {/* Theme Selector Pills inside Start Menu */}
              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
                <button
                  onClick={() => handleToggleTheme('liquid')}
                  title="Windows 11 Liquid Glass Theme"
                  className={`p-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    currentTheme === 'liquid'
                      ? 'bg-teal-500 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
                >
                  <Droplets className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleToggleTheme('dark')}
                  title="Night Shift Dark Mode"
                  className={`p-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    currentTheme === 'dark'
                      ? 'bg-slate-900 text-amber-300 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleToggleTheme('light')}
                  title="Day Shift Light Mode"
                  className={`p-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    currentTheme === 'light'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Lock Workspace & Power / Logout Buttons */}
              {currentUser && (
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      setIsStartOpen(false);
                      window.dispatchEvent(new CustomEvent('ahc_lock_screen'));
                    }}
                    className="p-2 rounded-xl text-slate-600 hover:text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-950/40 transition-colors cursor-pointer"
                    title="Lock Terminal Screen (Privacy Shield)"
                  >
                    <Lock className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      setIsStartOpen(false);
                      onLogout();
                    }}
                    className="p-2 rounded-xl text-slate-600 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                    title="Sign Out"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* Windows 11 Calendar & Quick Clock Glance Flyout              */}
      {/* ------------------------------------------------------------- */}
      {isCalendarOpen && (
        <div
          ref={calendarRef}
          className="fixed bottom-20 md:bottom-16 right-2 sm:right-10 w-[calc(100vw-16px)] sm:w-[90vw] max-w-[320px] z-50 animate-in fade-in slide-in-from-bottom-4 duration-200 select-none no-print"
        >
          <div className="win11-acrylic rounded-2xl sm:rounded-3xl p-4 border border-white/60 dark:border-white/15 shadow-[0_24px_64px_rgba(0,0,0,0.28)] flex flex-col gap-3">
            <div className="flex items-center justify-between border-b border-slate-200/60 dark:border-slate-800/60 pb-2.5">
              <div>
                <span className="text-xl font-black font-mono text-slate-900 dark:text-slate-100 block">
                  {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
                <span className="text-xs font-semibold text-teal-600 dark:text-teal-400">
                  {currentTime.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}
                </span>
              </div>
              <button
                onClick={() => setIsCalendarOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between text-slate-600 dark:text-slate-300 bg-white/40 dark:bg-slate-800/40 p-2 rounded-xl border border-white/40 dark:border-white/10">
                <span className="flex items-center gap-1.5 font-bold">
                  {isOnline ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <WifiOff className="w-3.5 h-3.5 text-amber-500" />
                  )}
                  Live Sync Status
                </span>
                <span
                  className={`font-mono text-[11px] font-bold ${
                    isOnline ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {isOnline ? 'Online' : 'Offline Mode'}
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-600 dark:text-slate-300 bg-white/40 dark:bg-slate-800/40 p-2 rounded-xl border border-white/40 dark:border-white/10">
                <span className="flex items-center gap-1.5 font-bold">
                  <Clock className="w-3.5 h-3.5 text-sky-500" />
                  Waiting OPD Queue
                </span>
                <span className="font-mono text-[11px] font-bold text-slate-800 dark:text-slate-200">
                  {waitingQueueCount} Patients
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* Mobile Device-Adaptive Thumb-Zone Bottom Bar (< md)          */}
      {/* ------------------------------------------------------------- */}
      <nav
        aria-label="Mobile Quick Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-50 win11-acrylic border-x-0 border-b-0 rounded-t-2xl px-2 pt-1.5 pb-[calc(0.45rem+env(safe-area-inset-bottom,0px))] shadow-[0_-10px_30px_rgba(0,0,0,0.14)] select-none no-print"
      >
        <div className="grid grid-cols-5 gap-1 max-w-md mx-auto">
          <button
            type="button"
            onClick={() => {
              setIsStartOpen((prev) => !prev);
              setIsCalendarOpen(false);
            }}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-bold transition-all cursor-pointer ${
              isStartOpen
                ? 'bg-teal-500/15 text-teal-700 dark:text-teal-300'
                : 'text-slate-600 dark:text-slate-300 active:bg-slate-200/60'
            }`}
          >
            <div className="grid grid-cols-2 gap-0.5 w-3.5 h-3.5">
              <span className="bg-sky-500 rounded-2xs" />
              <span className="bg-teal-400 rounded-2xs" />
              <span className="bg-indigo-500 rounded-2xs" />
              <span className="bg-emerald-400 rounded-2xs" />
            </div>
            <span>Apps</span>
          </button>

          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-bold text-slate-600 dark:text-slate-300 active:bg-slate-200/60 transition-all cursor-pointer"
          >
            <Search className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <span>Search</span>
          </button>

          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('ahc_open_queue_tab'))}
            className="relative min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-bold text-slate-600 dark:text-slate-300 active:bg-slate-200/60 transition-all cursor-pointer"
          >
            <Clock className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            {waitingQueueCount > 0 && (
              <span className="absolute top-1 right-3 min-w-[16px] h-4 px-1 bg-teal-600 text-white rounded-full text-[9px] font-black flex items-center justify-center">
                {waitingQueueCount}
              </span>
            )}
            <span>Queue</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenGeminiChat('hospital_info')}
            className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-bold text-slate-600 dark:text-slate-300 active:bg-slate-200/60 transition-all cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>AI Help</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsCalendarOpen((prev) => !prev);
              setIsStartOpen(false);
            }}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-bold transition-all cursor-pointer ${
              isCalendarOpen
                ? 'bg-teal-500/15 text-teal-700 dark:text-teal-300'
                : 'text-slate-600 dark:text-slate-300 active:bg-slate-200/60'
            }`}
          >
            <span className="font-mono text-[10px] font-black leading-tight text-slate-800 dark:text-slate-100">
              {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
            <span className="flex items-center gap-0.5 text-[9px]">
              <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-emerald-500' : 'bg-amber-500'}`} />
              Status
            </span>
          </button>
        </div>
      </nav>

      {/* ------------------------------------------------------------- */}
      {/* Floating Centered Windows 11 Liquid Acrylic Taskbar (Laptop) */}
      {/* ------------------------------------------------------------- */}
      <div className="hidden md:block fixed bottom-3 left-1/2 -translate-x-1/2 z-50 transition-all duration-300 select-none no-print">
        {isMinimized ? (
          /* Minimized Compact Glass Pill */
          <button
            onClick={() => setIsMinimized(false)}
            className="win11-acrylic px-4 py-2 rounded-full flex items-center gap-2 cursor-pointer hover:scale-105 active:scale-95 transition-all group shadow-xl"
            title="Expand Windows 11 Liquid Taskbar"
          >
            {/* Windows 11 4-Square Logo */}
            <div className="grid grid-cols-2 gap-0.5 w-3.5 h-3.5">
              <span className="bg-sky-500 rounded-2xs" />
              <span className="bg-teal-400 rounded-2xs" />
              <span className="bg-indigo-500 rounded-2xs" />
              <span className="bg-emerald-400 rounded-2xs" />
            </div>
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Taskbar</span>
            <ChevronUp className="w-3.5 h-3.5 text-slate-400 group-hover:text-teal-600 transition-colors" />
          </button>
        ) : (
          /* Full Windows 11 Liquid Acrylic Dock */
          <div className="win11-acrylic rounded-2xl p-1.5 flex items-center gap-1 shadow-[0_12px_45px_rgba(0,0,0,0.2)] border border-white/70 dark:border-white/15">
            {/* Windows 11 Start Button */}
            <button
              onClick={() => {
                setIsStartOpen((prev) => !prev);
                setIsCalendarOpen(false);
              }}
              onMouseEnter={() => setHoveredApp('start')}
              onMouseLeave={() => setHoveredApp(null)}
              className={`relative p-2 rounded-xl transition-all cursor-pointer group ${
                isStartOpen
                  ? 'bg-teal-500/20 text-teal-600 dark:text-teal-400 shadow-inner'
                  : 'hover:bg-white/60 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200'
              }`}
              title="Windows 11 Start Menu (Hospital Portals & Tools)"
            >
              {/* Windows 11 4-Square Logo */}
              <div className="grid grid-cols-2 gap-0.5 w-4 h-4 group-hover:scale-110 transition-transform">
                <span className="bg-sky-500 rounded-2xs group-hover:bg-sky-400" />
                <span className="bg-teal-400 rounded-2xs group-hover:bg-teal-300" />
                <span className="bg-indigo-500 rounded-2xs group-hover:bg-indigo-400" />
                <span className="bg-emerald-400 rounded-2xs group-hover:bg-emerald-300" />
              </div>
              {hoveredApp === 'start' && (
                <span className="absolute -top-9 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-900/90 text-white whitespace-nowrap shadow-md pointer-events-none">
                  Start (AHC Hub)
                </span>
              )}
            </button>

            {/* Quick Search / Command Palette Icon */}
            <button
              onClick={onOpenCommandPalette}
              onMouseEnter={() => setHoveredApp('search')}
              onMouseLeave={() => setHoveredApp(null)}
              className="relative p-2 rounded-xl hover:bg-white/60 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 hover:text-teal-600 dark:hover:text-teal-400 transition-all cursor-pointer"
              title="Quick Search & Shortcuts (Ctrl+K)"
            >
              <Search className="w-4 h-4" />
              {hoveredApp === 'search' && (
                <span className="absolute -top-9 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-900/90 text-white whitespace-nowrap shadow-md pointer-events-none">
                  Search (Ctrl+K)
                </span>
              )}
            </button>

            {/* Vertical Separator */}
            <span className="w-px h-5 bg-slate-300/60 dark:bg-slate-700/60 mx-0.5" />

            {/* Centered Running Hospital App Icons */}
            <div className="flex items-center gap-1">
              {/* Receptionist OPD Icon */}
              <button
                onClick={() => onSwitchRole('receptionist')}
                onMouseEnter={() => setHoveredApp('reception')}
                onMouseLeave={() => setHoveredApp(null)}
                className={`relative p-2 rounded-xl transition-all ${
                  !canAccessRole('receptionist')
                    ? 'opacity-35 cursor-not-allowed'
                    : activePortalRole === 'receptionist'
                    ? 'bg-white/80 dark:bg-slate-800/80 shadow-xs cursor-pointer'
                    : 'hover:bg-white/60 dark:hover:bg-white/10 cursor-pointer'
                }`}
                title={canAccessRole('receptionist') ? 'Receptionist Desk & Billing' : 'Locked (Receptionist / Admin only)'}
              >
                <Stethoscope
                  className={`w-4 h-4 ${
                    activePortalRole === 'receptionist' ? 'text-sky-600 dark:text-sky-400' : 'text-slate-600 dark:text-slate-400'
                  }`}
                />
                {activePortalRole === 'receptionist' && (
                  <span className="w-3.5 h-0.5 rounded-full bg-sky-500 absolute bottom-0.5 left-1/2 -translate-x-1/2 shadow-[0_0_6px_rgba(14,165,233,0.8)]" />
                )}
                {hoveredApp === 'reception' && (
                  <span className="absolute -top-9 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-900/90 text-white whitespace-nowrap shadow-md pointer-events-none">
                    Reception Desk {!canAccessRole('receptionist') ? '(Locked)' : ''}
                  </span>
                )}
              </button>

              {/* Doctor OPD Icon */}
              <button
                onClick={() => onSwitchRole('doctor')}
                onMouseEnter={() => setHoveredApp('doctor')}
                onMouseLeave={() => setHoveredApp(null)}
                className={`relative p-2 rounded-xl transition-all ${
                  !canAccessRole('doctor')
                    ? 'opacity-35 cursor-not-allowed'
                    : activePortalRole === 'doctor'
                    ? 'bg-white/80 dark:bg-slate-800/80 shadow-xs cursor-pointer'
                    : 'hover:bg-white/60 dark:hover:bg-white/10 cursor-pointer'
                }`}
                title={canAccessRole('doctor') ? 'Doctor OPD Consultation' : 'Locked (Doctor / Admin only)'}
              >
                <Users
                  className={`w-4 h-4 ${
                    activePortalRole === 'doctor' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-600 dark:text-slate-400'
                  }`}
                />
                {activePortalRole === 'doctor' && (
                  <span className="w-3.5 h-0.5 rounded-full bg-emerald-500 absolute bottom-0.5 left-1/2 -translate-x-1/2 shadow-[0_0_6px_rgba(16,185,129,0.8)]" />
                )}
                {hoveredApp === 'doctor' && (
                  <span className="absolute -top-9 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-900/90 text-white whitespace-nowrap shadow-md pointer-events-none">
                    Doctor Clinic {!canAccessRole('doctor') ? '(Locked)' : ''}
                  </span>
                )}
              </button>

              {/* Pathology Lab Icon */}
              <button
                onClick={() => onSwitchRole('lab')}
                onMouseEnter={() => setHoveredApp('lab')}
                onMouseLeave={() => setHoveredApp(null)}
                className={`relative p-2 rounded-xl transition-all ${
                  !canAccessRole('lab')
                    ? 'opacity-35 cursor-not-allowed'
                    : activePortalRole === 'lab'
                    ? 'bg-white/80 dark:bg-slate-800/80 shadow-xs cursor-pointer'
                    : 'hover:bg-white/60 dark:hover:bg-white/10 cursor-pointer'
                }`}
                title={canAccessRole('lab') ? 'Pathology Lab Reports' : 'Locked (Lab / Admin only)'}
              >
                <FlaskConical
                  className={`w-4 h-4 ${
                    activePortalRole === 'lab' ? 'text-purple-600 dark:text-purple-400' : 'text-slate-600 dark:text-slate-400'
                  }`}
                />
                {activePortalRole === 'lab' && (
                  <span className="w-3.5 h-0.5 rounded-full bg-purple-500 absolute bottom-0.5 left-1/2 -translate-x-1/2 shadow-[0_0_6px_rgba(168,85,247,0.8)]" />
                )}
                {hoveredApp === 'lab' && (
                  <span className="absolute -top-9 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-900/90 text-white whitespace-nowrap shadow-md pointer-events-none">
                    Pathology Lab {!canAccessRole('lab') ? '(Locked)' : ''}
                  </span>
                )}
              </button>

              {/* Pharmacy Icon */}
              <button
                onClick={() => onSwitchRole('pharmacy')}
                onMouseEnter={() => setHoveredApp('pharmacy')}
                onMouseLeave={() => setHoveredApp(null)}
                className={`relative p-2 rounded-xl transition-all ${
                  !canAccessRole('pharmacy')
                    ? 'opacity-35 cursor-not-allowed'
                    : activePortalRole === 'pharmacy'
                    ? 'bg-white/80 dark:bg-slate-800/80 shadow-xs cursor-pointer'
                    : 'hover:bg-white/60 dark:hover:bg-white/10 cursor-pointer'
                }`}
                title={canAccessRole('pharmacy') ? 'Central Pharmacy Dispensing' : 'Locked (Pharmacy / Admin only)'}
              >
                <Pill
                  className={`w-4 h-4 ${
                    activePortalRole === 'pharmacy' ? 'text-amber-600 dark:text-amber-400' : 'text-slate-600 dark:text-slate-400'
                  }`}
                />
                {activePortalRole === 'pharmacy' && (
                  <span className="w-3.5 h-0.5 rounded-full bg-amber-500 absolute bottom-0.5 left-1/2 -translate-x-1/2 shadow-[0_0_6px_rgba(245,158,11,0.8)]" />
                )}
                {hoveredApp === 'pharmacy' && (
                  <span className="absolute -top-9 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-900/90 text-white whitespace-nowrap shadow-md pointer-events-none">
                    Central Pharmacy {!canAccessRole('pharmacy') ? '(Locked)' : ''}
                  </span>
                )}
              </button>

              {/* Super Admin Console Icon */}
              <button
                onClick={() => onSwitchRole('admin')}
                onMouseEnter={() => setHoveredApp('admin')}
                onMouseLeave={() => setHoveredApp(null)}
                className={`relative p-2 rounded-xl transition-all ${
                  !canAccessRole('admin')
                    ? 'opacity-35 cursor-not-allowed'
                    : activePortalRole === 'admin'
                    ? 'bg-white/80 dark:bg-slate-800/80 shadow-xs cursor-pointer'
                    : 'hover:bg-white/60 dark:hover:bg-white/10 cursor-pointer'
                }`}
                title={canAccessRole('admin') ? 'Super Admin ERP Console' : 'Locked (Super Admin / Admin only)'}
              >
                <ShieldCheck
                  className={`w-4 h-4 ${
                    activePortalRole === 'admin' ? 'text-rose-600 dark:text-rose-400' : 'text-slate-600 dark:text-slate-400'
                  }`}
                />
                {activePortalRole === 'admin' && (
                  <span className="w-3.5 h-0.5 rounded-full bg-rose-500 absolute bottom-0.5 left-1/2 -translate-x-1/2 shadow-[0_0_6px_rgba(244,63,94,0.8)]" />
                )}
                {hoveredApp === 'admin' && (
                  <span className="absolute -top-9 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-900/90 text-white whitespace-nowrap shadow-md pointer-events-none">
                    Admin Command {!canAccessRole('admin') ? '(Locked)' : ''}
                  </span>
                )}
              </button>

              {/* Queue Tracker with live waiting badge */}
              <button
                onClick={() => {
                  window.dispatchEvent(new CustomEvent('ahc_open_queue_tab'));
                }}
                onMouseEnter={() => setHoveredApp('queue')}
                onMouseLeave={() => setHoveredApp(null)}
                className="relative p-2 rounded-xl hover:bg-white/60 dark:hover:bg-white/10 text-teal-600 dark:text-teal-400 transition-all cursor-pointer"
                title="Live Queue Tracker"
              >
                <Clock className="w-4 h-4" />
                {waitingQueueCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-teal-600 text-white rounded-full text-[9px] font-black flex items-center justify-center shadow-xs">
                    {waitingQueueCount}
                  </span>
                )}
                {hoveredApp === 'queue' && (
                  <span className="absolute -top-9 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-900/90 text-white whitespace-nowrap shadow-md pointer-events-none">
                    Queue Tracker ({waitingQueueCount} waiting)
                  </span>
                )}
              </button>

              {/* Gemini Hospital AI Icon */}
              <button
                onClick={() => onOpenGeminiChat('hospital_info')}
                onMouseEnter={() => setHoveredApp('gemini')}
                onMouseLeave={() => setHoveredApp(null)}
                className="relative p-2 rounded-xl hover:bg-teal-50 dark:hover:bg-teal-950/40 text-teal-600 dark:text-teal-300 transition-all cursor-pointer group"
                title="Ask Gemini Hospital AI (Ctrl+J)"
              >
                <Sparkles className="w-4 h-4 group-hover:rotate-12 transition-transform" />
                {hoveredApp === 'gemini' && (
                  <span className="absolute -top-9 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-900/90 text-white whitespace-nowrap shadow-md pointer-events-none">
                    Gemini AI (Ctrl+J)
                  </span>
                )}
              </button>

              {/* Voice Transcribe Icon */}
              <button
                onClick={onOpenTranscriber}
                onMouseEnter={() => setHoveredApp('mic')}
                onMouseLeave={() => setHoveredApp(null)}
                className="relative p-2 rounded-xl hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 transition-all cursor-pointer"
                title="Voice Consultation Dictation (Ctrl+M)"
              >
                <Mic className="w-4 h-4" />
                {hoveredApp === 'mic' && (
                  <span className="absolute -top-9 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-900/90 text-white whitespace-nowrap shadow-md pointer-events-none">
                    Voice Dictation (Ctrl+M)
                  </span>
                )}
              </button>

              {/* PDF Reports Export Icon */}
              <button
                onClick={onOpenExportReports}
                onMouseEnter={() => setHoveredApp('pdf')}
                onMouseLeave={() => setHoveredApp(null)}
                className="relative p-2 rounded-xl hover:bg-teal-50 dark:hover:bg-teal-950/40 text-teal-700 dark:text-teal-300 transition-all cursor-pointer"
                title="Export PDF Reports"
              >
                <Printer className="w-4 h-4" />
                {hoveredApp === 'pdf' && (
                  <span className="absolute -top-9 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-900/90 text-white whitespace-nowrap shadow-md pointer-events-none">
                    Export PDF Reports
                  </span>
                )}
              </button>
            </div>

            {/* Vertical Separator */}
            <span className="w-px h-5 bg-slate-300/60 dark:bg-slate-700/60 mx-0.5" />

            {/* System Tray (Right) */}
            <div className="flex items-center gap-1">
              {/* Liquid Theme Quick Switcher */}
              <button
                onClick={() => handleToggleTheme()}
                className="p-1.5 rounded-xl hover:bg-white/60 dark:hover:bg-white/10 text-teal-600 dark:text-teal-300 transition-all cursor-pointer"
                title={`Theme: ${currentTheme === 'liquid' ? 'Windows 11 Liquid Glass' : currentTheme === 'dark' ? 'Night Shift Dark' : 'Day Shift Light'} (Click to cycle)`}
              >
                {currentTheme === 'liquid' ? (
                  <Droplets className="w-3.5 h-3.5 text-teal-500 animate-pulse" />
                ) : currentTheme === 'dark' ? (
                  <Moon className="w-3.5 h-3.5 text-amber-300" />
                ) : (
                  <Sun className="w-3.5 h-3.5 text-amber-500" />
                )}
              </button>

              {/* Sound Chime Toggle */}
              <button
                onClick={() => {
                  const next = !soundEnabled;
                  setSoundEnabled(next);
                  if (next) playHospitalChime();
                }}
                className={`p-1.5 rounded-xl transition-all cursor-pointer ${
                  soundEnabled
                    ? 'text-teal-600 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/40'
                    : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
                title={soundEnabled ? 'Hospital Chime Sound: ON' : 'Hospital Chime Sound: MUTED'}
              >
                {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              </button>

              {/* Real-time Cloud Sync / Offline Status */}
              <div
                className={`p-1.5 rounded-xl cursor-default ${
                  isOnline
                    ? 'text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                    : 'text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/40'
                }`}
                title={
                  isOnline
                    ? 'Cloud Firestore Real-Time Sync: Connected'
                    : 'Offline Mode: Local storage & service worker active'
                }
              >
                {isOnline ? (
                  <Wifi className="w-3.5 h-3.5 animate-pulse" />
                ) : (
                  <WifiOff className="w-3.5 h-3.5 animate-pulse" />
                )}
              </div>

              {/* Windows 11 Digital Clock (Two lines) */}
              <button
                onClick={() => {
                  setIsCalendarOpen((prev) => !prev);
                  setIsStartOpen(false);
                }}
                className={`px-2 py-1 rounded-xl text-right transition-all cursor-pointer ${
                  isCalendarOpen
                    ? 'bg-white/80 dark:bg-slate-800/80 shadow-xs'
                    : 'hover:bg-white/60 dark:hover:bg-white/10'
                }`}
                title="Click for Calendar & Clock Glance"
              >
                <span className="font-mono font-bold text-[10px] text-slate-800 dark:text-slate-100 block leading-tight">
                  {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
                <span className="font-mono text-[9px] text-slate-500 dark:text-slate-400 block leading-none mt-0.5">
                  {currentTime.toLocaleDateString([], { month: 'numeric', day: 'numeric', year: '2-digit' })}
                </span>
              </button>

              {/* Minimize Dock Button */}
              <button
                onClick={() => setIsMinimized(true)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg transition-colors cursor-pointer ml-0.5"
                title="Minimize Taskbar"
              >
                <ChevronDown className="w-3 h-3" />
              </button>

              {/* Windows 11 Far Right "Show Desktop" subtle sliver */}
              <div
                onClick={() => {
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                  setIsStartOpen(false);
                  setIsCalendarOpen(false);
                }}
                className="w-1 h-6 bg-slate-300/40 dark:bg-slate-700/40 hover:bg-teal-500/80 rounded-full transition-colors cursor-pointer ml-0.5"
                title="Show Top / Glance"
              />
            </div>
          </div>
        )}
      </div>
    </>
  );
};
