import React, { useState } from 'react';
import { AHCLogo } from '../common/AHCLogo';
import { ThemeToggle } from '../common/ThemeToggle';
import { store } from '../../services/store';
import { Role, StaffUser, Patient } from '../../types';
import { AdminAuthModal } from './AdminAuthModal';
import { PWAInstallButton } from '../common/PWAInstallButton';
import {
  Lock,
  User,
  ShieldCheck,
  ArrowRight,
  AlertCircle,
  Eye,
  EyeOff,
  Sparkles,
} from 'lucide-react';

interface LoginPageProps {
  onLoginSuccess: (user: { type: 'staff' | 'patient'; data: StaffUser | Patient }, portalRole?: Role) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [customerQuery, setCustomerQuery] = useState('');

  const handleAskGemini = (promptText: string) => {
    window.dispatchEvent(
      new CustomEvent('ahc_open_gemini_chat', {
        detail: {
          role: 'hospital_info',
          prompt: promptText || '',
        },
      })
    );
  };

  const getPortalLabel = (role: Role): string => {
    switch (role) {
      case 'receptionist':
        return 'Reception';
      case 'doctor':
        return 'Doctors';
      case 'lab':
        return 'Lab';
      case 'pharmacy':
        return 'Pharmacy';
      case 'admin':
        return 'Admin';
      case 'patient':
        return 'Patients';
      default:
        return String(role).toUpperCase();
    }
  };

  const normalizePhone = (value?: string): string => {
    if (!value) return '';
    const digits = value.replace(/\D/g, '');
    if (!digits) return '';
    if (digits.startsWith('0092') && digits.length === 14) return '0' + digits.slice(4);
    if (digits.startsWith('92') && digits.length === 12) return '0' + digits.slice(2);
    return digits;
  };

  const handleUnifiedLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const rawInput = username.trim();
    const cleanInput = rawInput.toLowerCase();
    const cleanPassword = password.trim();
    const normInputPhone = normalizePhone(rawInput);

    if (!cleanInput || !cleanPassword) {
      setErrorMsg('Please enter your ID, Phone Number, or Username along with your Password / PIN.');
      return;
    }

    const matchesIdentifier = (candidates: Array<string | undefined>, phoneVal?: string): boolean => {
      for (const candidate of candidates) {
        if (candidate && candidate.trim().toLowerCase() === cleanInput) {
          return true;
        }
      }
      if (phoneVal) {
        if (phoneVal.trim().toLowerCase() === cleanInput) return true;
        const normRecordPhone = normalizePhone(phoneVal);
        if (normInputPhone.length >= 7 && normRecordPhone === normInputPhone) return true;
      }
      return false;
    };

    // 1. Check Staff Directory (ID, username, phone, email, or name + password)
    const staffMembers = store.getStaff();
    const staffMatch =
      staffMembers.find((s) => {
        const passMatch = s.password === password || s.password.trim() === cleanPassword;
        if (!passMatch) return false;
        return matchesIdentifier([s.username, s.id, s.email], s.phone);
      }) ||
      staffMembers.find((s) => {
        const passMatch = s.password === password || s.password.trim() === cleanPassword;
        if (!passMatch) return false;
        return s.name.trim().toLowerCase() === cleanInput;
      });

    if (staffMatch) {
      const staffRole = (staffMatch.role || '').trim().toLowerCase() as Role;
      const isAdmin = staffRole === 'admin' || staffMatch.isMasterAdmin === true;
      const resolvedRole: Role = isAdmin ? 'admin' : staffRole;

      store.logActivity({
        category: 'auth',
        title: 'Staff Signed In',
        description: `${staffMatch.name} (${staffRole.toUpperCase()}) automatically routed to the ${getPortalLabel(resolvedRole)} Portal.`,
        actor: staffMatch.name,
        status: 'success',
        metadata: { staffId: staffMatch.id, role: staffRole, portal: resolvedRole },
      });

      onLoginSuccess({ type: 'staff', data: staffMatch }, resolvedRole);
      return;
    }

    // 2. Check Patient Directory (Patient ID, MR Number, phone, or name + passcode PIN)
    const patients = store.getPatients();
    const patientMatch =
      patients.find((p) => {
        const pinMatch = p.pin === password || p.pin.trim() === cleanPassword;
        if (!pinMatch) return false;
        return matchesIdentifier([p.id, p.mrNumber], p.phone);
      }) ||
      patients.find((p) => {
        const pinMatch = p.pin === password || p.pin.trim() === cleanPassword;
        if (!pinMatch) return false;
        return p.name.trim().toLowerCase() === cleanInput;
      });

    if (patientMatch) {
      store.logActivity({
        category: 'auth',
        title: 'Patient Signed In',
        description: `Patient ${patientMatch.name} (${patientMatch.id}) signed into the Patient Portal.`,
        actor: patientMatch.name,
        status: 'success',
        metadata: { patientId: patientMatch.id, portal: 'patient' },
      });

      onLoginSuccess({ type: 'patient', data: patientMatch }, 'patient');
      return;
    }

    setErrorMsg('Invalid ID, Phone Number / Username, or Password / PIN. Please verify your record in the Staff or Patient Directory.');
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-between relative overflow-hidden font-sans text-slate-100">
      {/* Background Decorative Gradient Blobs */}
      <div className="absolute top-0 -left-20 w-96 h-96 bg-teal-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 -right-20 w-96 h-96 bg-red-600/15 rounded-full blur-3xl pointer-events-none" />

      {/* Header Bar */}
      <header className="px-3 sm:px-6 py-3 sm:py-5 max-w-7xl mx-auto w-full flex flex-wrap items-center justify-between gap-2 relative z-10">
        <AHCLogo size="md" className="bg-white/95 rounded-xl px-2.5 sm:px-3 py-1 shadow-md border border-slate-200 backdrop-blur-xs" showText={true} />
        <div className="flex items-center gap-1.5 sm:gap-3">
          <button
            type="button"
            onClick={() => handleAskGemini('')}
            className="flex items-center gap-1.5 bg-gradient-to-r from-teal-500/20 to-emerald-500/20 hover:from-teal-500/30 hover:to-emerald-500/30 text-teal-300 border border-teal-500/40 px-2.5 sm:px-3.5 py-1.5 rounded-full text-xs font-bold transition-all shadow-xs hover:scale-105 cursor-pointer whitespace-nowrap"
            title="Ask questions about hospital timings, doctors, and services"
          >
            <Sparkles className="w-3.5 h-3.5 text-teal-300 animate-pulse shrink-0" />
            <span className="hidden sm:inline">Ask Hospital AI</span>
            <span className="sm:hidden">Ask AI</span>
          </button>
          <PWAInstallButton variant="dark" />
          <ThemeToggle showLabel={true} />
          <div className="hidden md:flex items-center gap-2 text-xs font-semibold text-teal-300 bg-teal-950/60 border border-teal-800/60 px-3.5 py-1.5 rounded-full">
            <ShieldCheck className="w-4 h-4" /> 256-Bit Encrypted Healthcare Portal
          </div>
        </div>
      </header>

      {/* Main Login Card */}
      <main className="max-w-xl w-full mx-auto px-3 sm:px-4 py-4 sm:py-8 relative z-10 my-auto">
        {/* Portal Login Form Container */}
        <div className="bg-slate-800/90 border border-slate-700 rounded-2xl sm:rounded-3xl p-5 sm:p-8 shadow-2xl backdrop-blur-xl">
          <div className="text-center mb-5 sm:mb-6">
            <div className="flex justify-center mb-3 sm:mb-4">
              <AHCLogo size="lg" className="bg-white/95 rounded-2xl px-4 py-2 shadow-lg shadow-black/25 border border-slate-200" showText={true} />
            </div>
            <span className="inline-block px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest bg-teal-500/10 text-teal-400 border border-teal-500/20 mb-2">
              AHC Cloud Unified Portal Login
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-white">
              Sign In to Your Portal
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Enter your ID, Phone Number, or Username and Password / PIN — the system will automatically open your assigned portal.
            </p>
          </div>

          {errorMsg && (
            <div className="bg-rose-950/80 border border-rose-800 text-rose-200 text-xs p-3.5 rounded-xl mb-5 flex items-start gap-2.5 animate-shake">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Unified Login Form */}
          <form onSubmit={handleUnifiedLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                  ID, Phone Number, or Username
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    autoFocus
                    placeholder="Enter ID, Phone Number, or Username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-slate-900/90 border border-slate-700 rounded-xl pl-10 pr-4 py-3 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                  Password / Passcode PIN
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Enter Password or Patient PIN"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-900/90 border border-slate-700 rounded-xl pl-10 pr-10 py-3 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-xl font-extrabold text-xs tracking-wider uppercase transition-all shadow-lg flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-500 text-white shadow-teal-600/30 cursor-pointer"
              >
                <span>Access My Portal</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

          {/* Hospital Official Security Notice */}
          <div className="mt-6 pt-4 border-t border-slate-700/60 text-[11px] text-slate-400 text-center flex items-center justify-center gap-2">
            <ShieldCheck className="w-4 h-4 text-teal-400 shrink-0" />
            <span>Authorized hospital personnel and registered patients only.</span>
          </div>
        </div>

        {/* Customer Hospital Questions & Information Section (Gemini AI Powered) */}
        <div className="mt-5 sm:mt-6 bg-slate-800/85 border border-teal-500/30 rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-2xl backdrop-blur-md">
          <div className="flex items-start justify-between gap-3 mb-3.5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-teal-500/20 border border-teal-500/40 flex items-center justify-center text-teal-300 shrink-0 shadow-inner">
                <Sparkles className="w-4 h-4 text-teal-300 animate-pulse" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-white flex flex-wrap items-center gap-2">
                  <span>Customer Hospital Information Desk</span>
                  <span className="text-[10px] bg-gradient-to-r from-teal-500/30 to-emerald-500/30 text-teal-200 px-2 py-0.5 rounded-full border border-teal-400/40 font-mono font-bold">
                    Gemini AI
                  </span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Have a question about our hospital? Ask Gemini AI for immediate, professional answers.
                </p>
              </div>
            </div>
          </div>

          {/* Quick Clickable Customer Prompt Chips */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3.5">
            {[
              {
                text: 'What are the OPD clinic timings and doctor consultation fees?',
                icon: '⏰',
              },
              {
                text: 'Which specialist doctors are available and what are their room numbers?',
                icon: '🩺',
              },
              {
                text: 'What diagnostic lab tests & checkup packages do you offer?',
                icon: '🧪',
              },
              {
                text: 'How do I book Home Nursing visits for elder care in Lahore?',
                icon: '🏠',
              },
              {
                text: 'Where is the hospital located and what are the emergency numbers?',
                icon: '📍',
              },
              {
                text: 'How does the online Patient Portal work to view reports and bills?',
                icon: '📱',
              },
            ].map((item, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleAskGemini(item.text)}
                className="text-left text-[11px] font-medium text-slate-300 hover:text-white bg-slate-900/80 hover:bg-teal-950/60 border border-slate-700/70 hover:border-teal-500/50 rounded-xl p-2.5 transition-all flex items-start gap-2 group cursor-pointer shadow-xs hover:shadow-teal-500/10"
              >
                <span className="text-sm shrink-0">{item.icon}</span>
                <span className="line-clamp-2 leading-relaxed">{item.text}</span>
              </button>
            ))}
          </div>

          {/* Direct Custom Query Input */}
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              placeholder="Ask anything (e.g. ENT timings, lab fees)..."
              value={customerQuery}
              onChange={(e) => setCustomerQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && customerQuery.trim()) {
                  e.preventDefault();
                  handleAskGemini(customerQuery);
                }
              }}
              className="flex-1 bg-slate-900/90 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            <button
              type="button"
              onClick={() => {
                if (customerQuery.trim()) {
                  handleAskGemini(customerQuery);
                } else {
                  handleAskGemini('Can you give me an overview of AHC Cloud Medical & Healthcare Complex services and doctors?');
                }
              }}
              className="bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-all shadow-md shadow-teal-600/20 flex items-center justify-center gap-1.5 cursor-pointer shrink-0 w-full sm:w-auto"
            >
              <span>Ask AI</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="px-4 sm:px-6 pt-5 pb-24 sm:pb-20 text-xs text-slate-500 relative z-10 border-t border-slate-800">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
          <p>© 2026 AHC Cloud Medical & Healthcare Complex. All Rights Reserved.</p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsAdminModalOpen(true)}
              className="inline-flex items-center gap-2 text-xs text-slate-400 hover:text-teal-300 font-bold px-3 py-1.5 rounded-xl hover:bg-slate-800/90 transition-all cursor-pointer border border-slate-800 hover:border-teal-500/30"
            >
              <Lock className="w-3.5 h-3.5 text-teal-400" />
              <span>Admin Portal (Sign-Up / Login)</span>
              {!store.isMasterAdminSlotClaimed() ? (
                <span className="text-[10px] bg-teal-500/20 text-teal-300 px-2 py-0.5 rounded-full border border-teal-500/40 font-black animate-pulse">
                  1 Slot Open
                </span>
              ) : (
                <span className="text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded-full border border-slate-700">
                  Protected
                </span>
              )}
            </button>
          </div>
        </div>
      </footer>

      {/* Admin Auth Modal (Single-slot sign up or admin login) */}
      <AdminAuthModal
        isOpen={isAdminModalOpen}
        onClose={() => setIsAdminModalOpen(false)}
        onLoginSuccess={(user, role) => onLoginSuccess(user, role)}
      />
    </div>
  );
};
