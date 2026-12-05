import React, { useState, useEffect, useRef } from 'react';
import { StaffUser, Patient, Role } from './types';
import { store } from './services/store';
import { AHCLogo } from './components/common/AHCLogo';
import { ToastContainer } from './components/common/ToastContainer';
import { NotificationDrawer } from './components/common/NotificationDrawer';
import { ProfilePhotoModal } from './components/common/ProfilePhotoModal';
import { ThemeToggle } from './components/common/ThemeToggle';
import { CommandPaletteModal } from './components/common/CommandPaletteModal';
import { LoginPage } from './components/auth/LoginPage';
import { ReceptionistDashboard } from './components/dashboards/ReceptionistDashboard';
import { DoctorDashboard } from './components/dashboards/DoctorDashboard';
import { LabDashboard } from './components/dashboards/LabDashboard';
import { PharmacyDashboard } from './components/dashboards/PharmacyDashboard';
import { PatientDashboard } from './components/dashboards/PatientDashboard';
import { AdminDashboard } from './components/dashboards/AdminDashboard';
import { AdminAuthModal } from './components/auth/AdminAuthModal';
import { GeminiChatbotModal } from './components/gemini/GeminiChatbotModal';
import { AudioTranscriberModal } from './components/gemini/AudioTranscriberModal';
import { GeminiFloatingWidget } from './components/gemini/GeminiFloatingWidget';
import { ExportReportsModal, ReportType } from './components/common/ExportReportsModal';
import { Windows11Taskbar } from './components/common/Windows11Taskbar';
import { LiquidAmbientBackground } from './components/common/LiquidAmbientBackground';
import { PWAInstallButton, OfflineIndicator } from './components/common/PWAInstallButton';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { AssistantRole } from './services/gemini';
import {
  LogOut,
  Building,
  Stethoscope,
  FlaskConical,
  Pill,
  ShieldCheck,
  Heart,
  User,
  RefreshCw,
  Globe,
  Camera,
  Search,
  Command,
  Lock,
  Sparkles,
  Mic,
  Printer,
  MoreVertical,
  X,
  ChevronDown,
} from 'lucide-react';

export default function App() {
  const [currentUser, setCurrentUser] = useState<{
    type: 'staff' | 'patient';
    data: StaffUser | Patient;
  } | null>(() => {
    try {
      const saved = localStorage.getItem('ahc_active_session');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const isAdminStaff = (staff: StaffUser) =>
    (staff.role || '').trim().toLowerCase() === 'admin' || staff.isMasterAdmin === true;

  const [activePortalRole, setActivePortalRole] = useState<Role | null>(() => {
    try {
      const saved = localStorage.getItem('ahc_active_session');
      if (!saved) return null;
      const user = JSON.parse(saved);
      if (user.type === 'patient') return 'patient';
      if (user.type === 'staff') {
        const staff = user.data as StaffUser;
        if (isAdminStaff(staff)) {
          const savedRole = localStorage.getItem('ahc_active_role') as Role | null;
          const allowedAdminPortals: Role[] = ['admin', 'receptionist', 'doctor', 'lab', 'pharmacy'];
          return savedRole && allowedAdminPortals.includes(savedRole) ? savedRole : 'admin';
        }
        // Strict role enforcement: non-admin staff always load strictly into their assigned portal
        return staff.role;
      }
      return null;
    } catch {
      return null;
    }
  });
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isGeminiChatOpen, setIsGeminiChatOpen] = useState(false);
  const [isGeminiTranscribeOpen, setIsGeminiTranscribeOpen] = useState(false);
  const [geminiChatRole, setGeminiChatRole] = useState<AssistantRole>('hospital_info');
  const [geminiChatPrompt, setGeminiChatPrompt] = useState<string>('');
  const [exportReportModal, setExportReportModal] = useState<{
    isOpen: boolean;
    type: ReportType;
    patientId?: string;
  }>({ isOpen: false, type: 'attendance' });

  const [isMobileToolsOpen, setIsMobileToolsOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  const isOnline = useOnlineStatus();

  // Terminal Inactivity Auto-Lock & Privacy Shield State
  const [isScreenLocked, setIsScreenLocked] = useState(false);
  const [unlockPassword, setUnlockPassword] = useState('');
  const [unlockError, setUnlockError] = useState('');

  useEffect(() => {
    const handleOfflineReady = () => {
      store.addToast(
        'Offline Mode Ready',
        'AHC Cloud (portals, AI Directory, and logout controls) is cached locally so you can keep working offline.',
        'success'
      );
    };
    const handlePwaUpdated = () => {
      store.addToast(
        'Offline Cache Updated',
        'Latest AHC Cloud features and AI Assistant updates are now saved for offline mode.',
        'info'
      );
    };
    window.addEventListener('ahc_pwa_offline_ready', handleOfflineReady);
    window.addEventListener('ahc_pwa_updated', handlePwaUpdated);
    return () => {
      window.removeEventListener('ahc_pwa_offline_ready', handleOfflineReady);
      window.removeEventListener('ahc_pwa_updated', handlePwaUpdated);
    };
  }, []);

  // Global Keyboard Shortcuts Listener (Ctrl+K, Ctrl+N, Ctrl+D, Ctrl+J, Ctrl+M, Shift+?)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore shortcut hotkeys when typing in form input / textarea (unless it's Escape or Ctrl+K / Cmd+K)
      const targetTag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      const isInput = targetTag === 'input' || targetTag === 'textarea' || targetTag === 'select';

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        setIsGeminiChatOpen((prev) => !prev);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'm') {
        e.preventDefault();
        setIsGeminiTranscribeOpen((prev) => !prev);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('ahc_action_new_patient'));
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        const root = document.documentElement;
        if (root.classList.contains('dark')) {
          root.classList.remove('dark');
          localStorage.setItem('ahc_theme', 'light');
        } else {
          root.classList.add('dark');
          localStorage.setItem('ahc_theme', 'dark');
        }
        return;
      }

      if (e.key === '?' && !isInput) {
        e.preventDefault();
        setIsCommandPaletteOpen(true);
        return;
      }

      if (e.key === 'Escape') {
        if (isCommandPaletteOpen) setIsCommandPaletteOpen(false);
        if (isGeminiChatOpen) setIsGeminiChatOpen(false);
        if (isGeminiTranscribeOpen) setIsGeminiTranscribeOpen(false);
        if (isProfileMenuOpen) setIsProfileMenuOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCommandPaletteOpen, isGeminiChatOpen, isGeminiTranscribeOpen, isProfileMenuOpen]);

  useEffect(() => {
    if (!isProfileMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isProfileMenuOpen]);

  // Global custom events for opening Gemini chat & transcription
  useEffect(() => {
    const handleOpenChat = (e: any) => {
      if (e.detail?.role) setGeminiChatRole(e.detail.role);
      setGeminiChatPrompt(typeof e.detail?.prompt === 'string' ? e.detail.prompt : '');
      setIsGeminiChatOpen(true);
    };

    const handleOpenTranscribe = () => {
      setIsGeminiTranscribeOpen(true);
    };

    const handleOpenExportReports = (e: any) => {
      const type = e.detail?.type || 'attendance';
      const patientId = e.detail?.patientId;
      setExportReportModal({ isOpen: true, type, patientId });
    };

    window.addEventListener('ahc_open_gemini_chat', handleOpenChat);
    window.addEventListener('ahc_open_gemini_transcribe', handleOpenTranscribe);
    window.addEventListener('ahc_open_export_reports', handleOpenExportReports);

    return () => {
      window.removeEventListener('ahc_open_gemini_chat', handleOpenChat);
      window.removeEventListener('ahc_open_gemini_transcribe', handleOpenTranscribe);
      window.removeEventListener('ahc_open_export_reports', handleOpenExportReports);
    };
  }, []);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('ahc_active_session', JSON.stringify(currentUser));
      if (activePortalRole) {
        localStorage.setItem('ahc_active_role', activePortalRole);
      }
    } else {
      localStorage.removeItem('ahc_active_session');
      localStorage.removeItem('ahc_active_role');
      setActivePortalRole(null);
    }
  }, [currentUser, activePortalRole]);

  // Keep currentUser state in sync only when user info actually changes
  useEffect(() => {
    const unsubscribe = store.subscribe(() => {
      if (currentUser) {
        if (currentUser.type === 'staff') {
          const updated = store.getStaff().find((s) => s.id === currentUser.data.id);
          if (updated) {
            const cur = currentUser.data as StaffUser;
            if (
              updated.name !== cur.name ||
              updated.role !== cur.role ||
              updated.photoUrl !== cur.photoUrl ||
              updated.department !== cur.department ||
              updated.phone !== cur.phone ||
              updated.isMasterAdmin !== cur.isMasterAdmin ||
              updated.isReceptionistAndAdmin !== cur.isReceptionistAndAdmin ||
              updated.password !== cur.password
            ) {
              setCurrentUser({ type: 'staff', data: updated });
              if (!isAdminStaff(updated) && activePortalRole !== updated.role) {
                setActivePortalRole(updated.role);
                localStorage.setItem('ahc_active_role', updated.role);
              }
            }
          }
        } else {
          const updated = store.getPatients().find((p) => p.id === currentUser.data.id);
          if (updated) {
            const cur = currentUser.data as Patient;
            if (
              updated.name !== cur.name ||
              updated.photoUrl !== cur.photoUrl ||
              updated.phone !== cur.phone ||
              updated.cnic !== cur.cnic ||
              updated.pin !== cur.pin
            ) {
              setCurrentUser({ type: 'patient', data: updated });
            }
          }
        }
      }
    });
    return () => unsubscribe();
  }, [currentUser]);

  const handleLoginSuccess = (
    user: { type: 'staff' | 'patient'; data: StaffUser | Patient },
    portalRole?: Role
  ) => {
    setCurrentUser(user);
    if (user.type === 'patient') {
      setActivePortalRole('patient');
      localStorage.setItem('ahc_active_role', 'patient');
    } else {
      const staff = user.data as StaffUser;
      const roleToSet: Role = isAdminStaff(staff)
        ? portalRole && portalRole !== 'patient'
          ? portalRole
          : 'admin'
        : staff.role;

      setActivePortalRole(roleToSet);
      localStorage.setItem('ahc_active_role', roleToSet);
    }
  };

  // Enforce strict role-based workspace switcher boundaries
  const handleRoleSwitch = (targetRole: Role) => {
    if (!currentUser) {
      if (targetRole === 'admin') {
        setIsAdminModalOpen(true);
      } else {
        store.addToast(
          'Sign In Required',
          'Enter your ID, Phone Number, or Username and Password / PIN to automatically open your portal.',
          'info'
        );
      }
      return;
    }

    if (currentUser.type === 'patient') {
      setActivePortalRole('patient');
      localStorage.setItem('ahc_active_role', 'patient');
      if (targetRole !== 'patient') {
        store.addToast('Access Restricted', 'Patient accounts can only access the Patient Vault portal.', 'info');
      }
      return;
    }

    const staff = currentUser.data as StaffUser;

    // Only Super Admin / Admin can access all staff portals
    if (isAdminStaff(staff)) {
      if (targetRole === 'patient') {
        store.addToast('Patient Vault', 'Patient Vault requires signing in with a Patient ID & PIN.', 'info');
        return;
      }
      setActivePortalRole(targetRole);
      localStorage.setItem('ahc_active_role', targetRole);
      return;
    }

    // All non-admin staff (doctor, receptionist, lab, pharmacy) are strictly locked to their own assigned portal
    setActivePortalRole(staff.role);
    localStorage.setItem('ahc_active_role', staff.role);
    if (targetRole !== staff.role) {
      store.addToast(
        'Access Restricted',
        `${staff.name} (${staff.role.toUpperCase()}) can only access the ${staff.role.toUpperCase()} Portal. Only Admin / Super Admin can access all portals.`,
        'warning'
      );
    }
  };

  // Inactivity auto-lock timer to protect sensitive hospital data
  useEffect(() => {
    if (!currentUser) return;

    let timer: NodeJS.Timeout;
    const resetTimer = () => {
      clearTimeout(timer);
      const setting = localStorage.getItem('ahc_security_auto_lock') || '15';
      if (setting === 'never') return;
      const mins = parseInt(setting, 10) || 15;
      timer = setTimeout(() => {
        setIsScreenLocked(true);
      }, mins * 60 * 1000);
    };

    const events = ['mousemove', 'keydown', 'mousedown', 'touchstart'];
    events.forEach((ev) => window.addEventListener(ev, resetTimer));
    resetTimer();

    const handleManualLock = () => setIsScreenLocked(true);
    window.addEventListener('ahc_lock_screen', handleManualLock);

    return () => {
      clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
      window.removeEventListener('ahc_lock_screen', handleManualLock);
    };
  }, [currentUser]);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    setUnlockError('');
    if (!currentUser) return;

    const expectedPass =
      currentUser.type === 'staff'
        ? (currentUser.data as StaffUser).password
        : (currentUser.data as Patient).pin;

    if (unlockPassword.trim() === expectedPass?.trim()) {
      setIsScreenLocked(false);
      setUnlockPassword('');
    } else {
      setUnlockError('Invalid password / PIN. Terminal remains secured.');
    }
  };

  const handleLogout = () => {
    setIsProfileMenuOpen(false);
    setCurrentUser(null);
    setActivePortalRole(null);
    setIsScreenLocked(false);
    localStorage.removeItem('ahc_active_session');
  };

  if (!currentUser || !activePortalRole) {
    return (
      <div className="relative min-h-screen selection:bg-teal-500 selection:text-white pb-24 flex flex-col justify-between">
        {/* Windows 11 Liquid Glass Ambient Gradient & Floating Orbs */}
        <LiquidAmbientBackground />

        <LoginPage onLoginSuccess={handleLoginSuccess} />

        {/* Windows 11 Liquid Glass Taskbar */}
        <Windows11Taskbar
          currentUser={null}
          activePortalRole={null}
          onSwitchRole={(role) => handleRoleSwitch(role)}
          onOpenGeminiChat={(role, prompt) => {
            if (role) setGeminiChatRole(role);
            setGeminiChatPrompt(prompt || '');
            setIsGeminiChatOpen(true);
          }}
          onOpenTranscriber={() => setIsGeminiTranscribeOpen(true)}
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
          onOpenExportReports={() => setExportReportModal({ isOpen: true, type: 'attendance' })}
          onLogout={() => {}}
        />

        {/* Global Modals for Unauthenticated Visitors */}
        <AdminAuthModal
          isOpen={isAdminModalOpen}
          onClose={() => setIsAdminModalOpen(false)}
          onLoginSuccess={(user, role) => handleLoginSuccess(user, role)}
        />

        <GeminiChatbotModal
          isOpen={isGeminiChatOpen}
          onClose={() => {
            setIsGeminiChatOpen(false);
            setGeminiChatPrompt('');
          }}
          initialRole={geminiChatRole}
          initialPrompt={geminiChatPrompt}
        />

        <AudioTranscriberModal
          isOpen={isGeminiTranscribeOpen}
          onClose={() => setIsGeminiTranscribeOpen(false)}
          onOpenChatWithText={(text) => {
            setGeminiChatRole('clinical_consult');
            setGeminiChatPrompt(text);
            setIsGeminiChatOpen(true);
          }}
        />

        <CommandPaletteModal
          isOpen={isCommandPaletteOpen}
          onClose={() => setIsCommandPaletteOpen(false)}
          currentUser={null}
          activePortalRole={null}
          onRoleSwitch={(role) => handleRoleSwitch(role)}
        />

        {exportReportModal.isOpen && (
          <ExportReportsModal
            initialReportType={exportReportModal.type}
            initialPatientId={exportReportModal.patientId}
            currentUser={null}
            onClose={() => setExportReportModal((prev) => ({ ...prev, isOpen: false }))}
          />
        )}

        <ToastContainer />
        <OfflineIndicator />
      </div>
    );
  }

  const isStaff = currentUser.type === 'staff';
  const staffData = isStaff ? (currentUser.data as StaffUser) : null;
  const patientData = !isStaff ? (currentUser.data as Patient) : null;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans text-slate-800 dark:text-slate-100 flex flex-col justify-between relative pb-24 overflow-x-clip">
      {/* Windows 11 Liquid Glass Ambient Gradient & Floating Orbs */}
      <LiquidAmbientBackground />

      {/* Universal Professional Polish Top Application Header */}
      <header className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 sticky top-0 z-40 shadow-xs">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <AHCLogo size="md" showText={true} />
            <span className="hidden xl:inline-block h-5 w-px bg-slate-200 dark:bg-slate-700" />
            <div className="hidden xl:flex flex-col leading-tight min-w-0">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                Clinical Operations Console
              </span>
              <span className="text-[11px] font-mono text-teal-700 dark:text-teal-400 whitespace-nowrap">
                AHC Cloud · Lahore
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Super Admin & Hospital Admin Universal Portal Switcher (Desktop) */}
            {isStaff && staffData && isAdminStaff(staffData) && (
              <div className="hidden lg:flex items-center bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-1 rounded-xl text-[11px] font-bold">
                <button
                  onClick={() => handleRoleSwitch('admin')}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    activePortalRole === 'admin' ? 'bg-teal-700 text-white shadow-xs' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  Admin
                </button>
                <button
                  onClick={() => handleRoleSwitch('receptionist')}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    activePortalRole === 'receptionist' ? 'bg-teal-700 text-white shadow-xs' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  Reception
                </button>
                <button
                  onClick={() => handleRoleSwitch('doctor')}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    activePortalRole === 'doctor' ? 'bg-teal-700 text-white shadow-xs' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  Doctor
                </button>
                <button
                  onClick={() => handleRoleSwitch('lab')}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    activePortalRole === 'lab' ? 'bg-teal-700 text-white shadow-xs' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  Lab
                </button>
                <button
                  onClick={() => handleRoleSwitch('pharmacy')}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    activePortalRole === 'pharmacy' ? 'bg-teal-700 text-white shadow-xs' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  Pharmacy
                </button>
              </div>
            )}

            {/* Live Sync / Offline Status Indicator */}
            <div
              className={`hidden xl:flex items-center gap-1.5 border text-[11px] font-bold px-2.5 py-1 rounded-lg whitespace-nowrap ${
                isOnline
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                  : 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500 animate-pulse'
                }`}
              ></span>
              {isOnline ? 'Live Sync Active' : 'Offline Mode (Local)'}
            </div>

            <PWAInstallButton variant="light" />

            {/* Desktop Quick Action Buttons */}
            <div className="hidden md:flex items-center gap-2">
              <button
                onClick={() => {
                  setGeminiChatRole('hospital_info');
                  setIsGeminiChatOpen(true);
                }}
                className="flex items-center gap-1.5 bg-gradient-to-r from-teal-50 to-emerald-50 dark:from-teal-950/60 dark:to-emerald-950/60 hover:from-teal-100 hover:to-emerald-100 text-teal-800 dark:text-teal-200 border border-teal-200 dark:border-teal-700 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs group whitespace-nowrap"
                title="Ask Gemini Hospital AI (Hospital info, timings, doctors, consultation - Ctrl+J)"
              >
                <Sparkles className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 group-hover:rotate-12 transition-transform" />
                <span className="hidden lg:inline">Ask Hospital AI</span>
              </button>

              <button
                onClick={() => setIsGeminiTranscribeOpen(true)}
                className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-slate-700 dark:text-slate-200 hover:text-emerald-800 border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs group whitespace-nowrap"
                title="Transcribe Audio via Microphone (gemini-3.5-transcribe • Ctrl+M)"
              >
                <Mic className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 group-hover:scale-110 transition-transform" />
                <span className="hidden xl:inline">Transcribe</span>
              </button>

              <button
                onClick={() => setIsCommandPaletteOpen(true)}
                className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-teal-950/60 text-slate-600 dark:text-slate-300 hover:text-teal-900 dark:hover:text-teal-300 border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs group whitespace-nowrap"
                title="Open Quick Search & Commands (Ctrl+K / Cmd+K)"
              >
                <Search className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 group-hover:scale-110 transition-transform" />
                <span className="hidden xl:inline">Commands</span>
                <kbd className="hidden xl:inline-block px-1.5 py-0.5 text-[10px] font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-500 dark:text-slate-400 font-bold">
                  Ctrl+K
                </kbd>
              </button>

              <button
                onClick={() => setExportReportModal({ isOpen: true, type: 'attendance' })}
                className="flex items-center gap-1.5 bg-gradient-to-r from-teal-700 to-emerald-700 hover:from-teal-800 hover:to-emerald-800 text-white px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs active:scale-95 group whitespace-nowrap"
                title="Export Attendance Reports, Patient Records, and Financial Summaries as PDF"
              >
                <Printer className="w-3.5 h-3.5 text-teal-200 group-hover:rotate-12 transition-transform" />
                <span className="hidden lg:inline">Export PDF</span>
              </button>
            </div>

            {/* Mobile Quick Tools Menu Trigger */}
            <div className="relative md:hidden">
              <button
                type="button"
                onClick={() => setIsMobileToolsOpen((prev) => !prev)}
                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center min-w-[38px] min-h-[38px] cursor-pointer"
                title="Quick Tools & Export Menu"
                aria-label="Quick Tools Menu"
              >
                {isMobileToolsOpen ? <X className="w-4 h-4" /> : <MoreVertical className="w-4 h-4" />}
              </button>

              {isMobileToolsOpen && (
                <div className="absolute right-0 mt-2 w-60 max-w-[calc(100vw-24px)] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-2 space-y-1 z-50">
                  <div className="px-2.5 py-1.5 flex items-center justify-between text-[11px] font-bold border-b border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500 uppercase tracking-wider">Hospital Tools</span>
                    <span className={isOnline ? 'text-emerald-600' : 'text-amber-600'}>
                      {isOnline ? 'Live Sync' : 'Offline'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileToolsOpen(false);
                      setGeminiChatRole('hospital_info');
                      setIsGeminiChatOpen(true);
                    }}
                    className="w-full min-h-[44px] flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-teal-50 dark:hover:bg-slate-800 text-left cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-teal-600 shrink-0" />
                    <span>Ask Hospital AI</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileToolsOpen(false);
                      setIsGeminiTranscribeOpen(true);
                    }}
                    className="w-full min-h-[44px] flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-slate-800 text-left cursor-pointer"
                  >
                    <Mic className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Voice Dictation</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileToolsOpen(false);
                      setIsCommandPaletteOpen(true);
                    }}
                    className="w-full min-h-[44px] flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-left cursor-pointer"
                  >
                    <Search className="w-4 h-4 text-sky-600 shrink-0" />
                    <span>Quick Commands & Search</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileToolsOpen(false);
                      setExportReportModal({ isOpen: true, type: 'attendance' });
                    }}
                    className="w-full min-h-[44px] flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-slate-800 text-left cursor-pointer"
                  >
                    <Printer className="w-4 h-4 text-teal-600 shrink-0" />
                    <span>Export PDF Reports</span>
                  </button>
                </div>
              )}
            </div>

            {/* Night Shift Theme Toggle Switch */}
            <ThemeToggle showLabel={true} />

            {/* Real-time Notification Bell Drawer */}
            <NotificationDrawer />

            {/* Current Session Profile Menu with Photo Upload & Log Out */}
            <div className="relative" ref={profileMenuRef}>
              <button
                type="button"
                onClick={() => setIsProfileMenuOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={isProfileMenuOpen}
                className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/80 hover:bg-teal-50/50 border border-slate-200 dark:border-slate-700 hover:border-teal-200 px-1.5 sm:px-3 py-1 sm:py-1.5 rounded-xl text-xs transition-all cursor-pointer group"
                title="Profile options & Log Out"
              >
                <div className="relative w-7 h-7 sm:w-8 sm:h-8 rounded-full overflow-hidden bg-teal-100 text-teal-700 flex items-center justify-center font-bold text-xs shrink-0 border border-teal-200 shadow-xs">
                  {(isStaff ? staffData?.photoUrl : patientData?.photoUrl) ? (
                    <img
                      src={isStaff ? staffData?.photoUrl : patientData?.photoUrl}
                      alt={isStaff ? staffData?.name : patientData?.name}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    isStaff ? staffData?.name.substring(0, 2).toUpperCase() : patientData?.name.substring(0, 2).toUpperCase()
                  )}
                </div>
                <div className="hidden sm:block text-left">
                  <span className="font-bold text-slate-800 dark:text-slate-100 group-hover:text-teal-900 block leading-tight flex items-center gap-1 max-w-[120px] truncate">
                    {isStaff ? staffData?.name : patientData?.name}
                  </span>
                  <span className="text-[10px] text-slate-500 uppercase font-semibold tracking-wider">
                    {isStaff ? activePortalRole?.toUpperCase() : `PATIENT (${patientData?.id})`}
                  </span>
                </div>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                    isProfileMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {isProfileMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-1.5 z-50"
                >
                  <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800 mb-1">
                    <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                      {isStaff ? staffData?.name : patientData?.name}
                    </p>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                      {isStaff ? `${activePortalRole?.toUpperCase()} PORTAL` : `PATIENT (${patientData?.id})`}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsProfileMenuOpen(false);
                      setIsPhotoModalOpen(true);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-teal-50 dark:hover:bg-slate-800 hover:text-teal-800 dark:hover:text-teal-300 transition-colors cursor-pointer text-left"
                  >
                    <Camera className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                    <span>Change Profile Photo</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-3 py-2 mt-0.5 rounded-xl text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/60 transition-colors cursor-pointer text-left"
                  >
                    <LogOut className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                    <span>Log Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mobile / Tablet Admin Portal Switcher Strip */}
        {isStaff && staffData && isAdminStaff(staffData) && (
          <div className="lg:hidden border-t border-slate-200/70 dark:border-slate-800/70 px-3 sm:px-6 py-1.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 shrink-0 mr-1">
              Portal:
            </span>
            {(
              [
                { id: 'admin', label: 'Admin' },
                { id: 'receptionist', label: 'Reception' },
                { id: 'doctor', label: 'Doctor' },
                { id: 'lab', label: 'Lab' },
                { id: 'pharmacy', label: 'Pharmacy' },
              ] as { id: Role; label: string }[]
            ).map((portal) => (
              <button
                key={portal.id}
                onClick={() => handleRoleSwitch(portal.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  activePortalRole === portal.id
                    ? 'bg-teal-700 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                {portal.label}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Profile Photo Upload Modal */}
      {isPhotoModalOpen && currentUser && (
        <ProfilePhotoModal
          user={currentUser.data}
          userType={currentUser.type}
          onClose={() => setIsPhotoModalOpen(false)}
        />
      )}

      {/* Global Command Palette & Shortcuts Modal */}
      {currentUser && (
        <CommandPaletteModal
          isOpen={isCommandPaletteOpen}
          onClose={() => setIsCommandPaletteOpen(false)}
          currentUser={currentUser}
          activePortalRole={activePortalRole}
          onRoleSwitch={(role) => handleRoleSwitch(role)}
        />
      )}

      {/* Main Dashboard Workspace Content */}
      <main className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6 w-full flex-1">
        {activePortalRole === 'receptionist' && staffData && (
          <ReceptionistDashboard currentUser={staffData} onLogout={handleLogout} />
        )}

        {activePortalRole === 'doctor' && staffData && (
          <DoctorDashboard currentUser={staffData} onLogout={handleLogout} />
        )}

        {activePortalRole === 'lab' && staffData && (
          <LabDashboard currentUser={staffData} onLogout={handleLogout} />
        )}

        {activePortalRole === 'pharmacy' && staffData && (
          <PharmacyDashboard currentUser={staffData} onLogout={handleLogout} />
        )}

        {activePortalRole === 'admin' && staffData && (
          <AdminDashboard currentUser={staffData} onLogout={handleLogout} />
        )}

        {activePortalRole === 'patient' && patientData && (
          <PatientDashboard currentPatient={patientData} onLogout={handleLogout} />
        )}
      </main>

      {/* Floating Real-Time Toast Alerts Container */}
      <ToastContainer />

      {/* Footer */}
      <footer className="bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border-t border-slate-200/80 dark:border-slate-800/80 text-slate-500 text-[11px] py-3.5 px-4 sm:px-6 mb-20 md:mb-16">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
          <p>© 2026 Al-Shaafi Healthcare (AHC Cloud) · Clinical Operations Ecosystem</p>
          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-3">
            <button
              onClick={() => {
                if (isStaff && staffData && isAdminStaff(staffData)) {
                  setActivePortalRole('admin');
                } else {
                  setIsAdminModalOpen(true);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 hover:text-teal-700 font-semibold transition-all border border-slate-200 dark:border-slate-700 cursor-pointer text-[11px]"
              title="Admin Portal Access"
            >
              <Lock className="w-3 h-3 text-teal-600 dark:text-teal-400" />
              <span>Admin Portal</span>
              {!store.isMasterAdminSlotClaimed() ? (
                <span className="text-[10px] font-mono font-bold text-teal-700 dark:text-teal-300">
                  · Setup Open
                </span>
              ) : null}
            </button>
            <div className="flex gap-3 font-mono text-[10px] text-slate-400">
              <span>AHC Main · Lahore</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Admin Auth Modal (Single-slot sign up or admin login) */}
      <AdminAuthModal
        isOpen={isAdminModalOpen}
        onClose={() => setIsAdminModalOpen(false)}
        onLoginSuccess={(user, role) => handleLoginSuccess(user, role)}
      />

      {/* Gemini AI Multi-Turn Chatbot Modal */}
      <GeminiChatbotModal
        isOpen={isGeminiChatOpen}
        onClose={() => {
          setIsGeminiChatOpen(false);
          setGeminiChatPrompt('');
        }}
        initialRole={geminiChatRole}
        initialPrompt={geminiChatPrompt}
      />

      {/* Audio Transcriber & Dictation Modal */}
      <AudioTranscriberModal
        isOpen={isGeminiTranscribeOpen}
        onClose={() => setIsGeminiTranscribeOpen(false)}
        onOpenChatWithText={(text) => {
          setGeminiChatRole('clinical_consult');
          setGeminiChatPrompt(text);
          setIsGeminiChatOpen(true);
        }}
      />

      {/* Floating Gemini AI Quick Access Widget */}
      <GeminiFloatingWidget
        onOpenChat={(role) => {
          if (role) setGeminiChatRole(role);
          setGeminiChatPrompt('');
          setIsGeminiChatOpen(true);
        }}
        onOpenTranscriber={() => setIsGeminiTranscribeOpen(true)}
      />

      {/* Global Hospital PDF Export Modal */}
      {exportReportModal.isOpen && (
        <ExportReportsModal
          initialReportType={exportReportModal.type}
          initialPatientId={exportReportModal.patientId}
          currentUser={isStaff ? staffData : null}
          onClose={() => setExportReportModal((prev) => ({ ...prev, isOpen: false }))}
        />
      )}

      {/* Windows 11 Liquid Acrylic Taskbar */}
      <Windows11Taskbar
        currentUser={currentUser}
        activePortalRole={activePortalRole}
        onSwitchRole={(role) => handleRoleSwitch(role)}
        onOpenGeminiChat={(role, prompt) => {
          if (role) setGeminiChatRole(role);
          setGeminiChatPrompt(prompt || '');
          setIsGeminiChatOpen(true);
        }}
        onOpenTranscriber={() => setIsGeminiTranscribeOpen(true)}
        onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
        onOpenExportReports={() => setExportReportModal({ isOpen: true, type: 'attendance' })}
        onLogout={handleLogout}
      />

      {/* Windows 11 Liquid Glass Inactivity Lock Screen */}
      {isScreenLocked && currentUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-2xl animate-in fade-in duration-300">
          <div className="win11-acrylic max-w-sm w-full p-8 rounded-3xl border border-white/20 shadow-2xl flex flex-col items-center text-center space-y-4">
            <div className="w-20 h-20 rounded-full bg-teal-600 text-white flex items-center justify-center text-2xl font-bold shadow-lg overflow-hidden border-2 border-teal-400">
              {(isStaff ? staffData?.photoUrl : patientData?.photoUrl) ? (
                <img
                  src={isStaff ? staffData?.photoUrl : patientData?.photoUrl}
                  alt="User"
                  className="w-full h-full object-cover"
                />
              ) : (
                (currentUser.data.name || 'U').substring(0, 2).toUpperCase()
              )}
            </div>

            <div>
              <h3 className="text-lg font-black text-white">{currentUser.data.name}</h3>
              <span className="text-[11px] font-semibold text-teal-400 uppercase tracking-wider block mt-0.5">
                {isStaff ? activePortalRole?.toUpperCase() : 'PATIENT'} • WORKSPACE LOCKED
              </span>
              <p className="text-[10px] text-slate-400 mt-1">
                Protected by AHC Cloud Hospital Zero-Trust Privacy Shield
              </p>
            </div>

            <form onSubmit={handleUnlock} className="w-full space-y-3">
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  autoFocus
                  placeholder={isStaff ? 'Enter Staff Password' : 'Enter Passcode PIN'}
                  value={unlockPassword}
                  onChange={(e) => setUnlockPassword(e.target.value)}
                  className="w-full bg-slate-900/90 border border-slate-700 focus:border-teal-400 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder:text-slate-500 outline-none"
                />
              </div>

              {unlockError && (
                <p className="text-[11px] text-rose-400 font-semibold">{unlockError}</p>
              )}

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl font-bold text-xs bg-teal-600 hover:bg-teal-500 text-white shadow-md transition-all cursor-pointer"
              >
                Unlock Terminal
              </button>
            </form>

            <button
              onClick={() => {
                setIsScreenLocked(false);
                handleLogout();
              }}
              className="text-xs text-slate-400 hover:text-white underline cursor-pointer pt-1"
            >
              Sign out / Switch User
            </button>
          </div>
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
