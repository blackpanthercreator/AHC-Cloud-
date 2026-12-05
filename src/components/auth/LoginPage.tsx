import React, { useState } from 'react';
import { AHCLogo } from '../common/AHCLogo';
import { ThemeToggle } from '../common/ThemeToggle';
import { store } from '../../services/store';
import { Role, StaffUser, Patient } from '../../types';
import { AdminAuthModal } from './AdminAuthModal';
import { PWAInstallButton } from '../common/PWAInstallButton';
import hospitalHeroImg from '../../assets/images/ahc_hospital_hero_1796206242853.jpg';
import {
  Lock,
  User,
  ShieldCheck,
  ArrowRight,
  AlertCircle,
  Eye,
  EyeOff,
  Sparkles,
  Clock,
  Stethoscope,
  FlaskConical,
  Home,
  MapPin,
  Smartphone,
  Building2,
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
  const [heroImgError, setHeroImgError] = useState(false);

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

  const quickPrompts = [
    {
      text: 'What are the OPD clinic timings and doctor consultation fees?',
      icon: Clock,
      label: 'OPD & Fees',
    },
    {
      text: 'Which specialist doctors are available and what are their room numbers?',
      icon: Stethoscope,
      label: 'Specialists',
    },
    {
      text: 'What diagnostic lab tests & checkup packages do you offer?',
      icon: FlaskConical,
      label: 'Diagnostics',
    },
    {
      text: 'How do I book Home Nursing visits for elder care in Lahore?',
      icon: Home,
      label: 'Home Nursing',
    },
    {
      text: 'Where is the hospital located and what are the emergency numbers?',
      icon: MapPin,
      label: 'Location & ER',
    },
    {
      text: 'How does the online Patient Portal work to view reports and bills?',
      icon: Smartphone,
      label: 'Patient Portal',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col justify-between relative overflow-x-clip font-sans text-slate-900 dark:text-slate-100">
      {/* Top Clinical Navigation Bar */}
      <header className="sticky top-0 z-20 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <AHCLogo size="md" showText={true} />
            <span className="hidden lg:inline-block h-5 w-px bg-slate-200 dark:bg-slate-700" />
            <span className="hidden lg:inline text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
              Unified Clinical & Patient Access · Lahore
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleAskGemini('')}
              className="inline-flex items-center gap-1.5 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/70 text-teal-800 dark:text-teal-200 border border-teal-200/80 dark:border-teal-800/80 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap"
              title="Ask questions about hospital timings, doctors, and services"
            >
              <Sparkles className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
              <span className="hidden sm:inline">Ask Hospital AI</span>
              <span className="sm:hidden">Ask AI</span>
            </button>

            <PWAInstallButton variant="light" alwaysVisible={true} label="Download Offline" />
            <ThemeToggle showLabel={true} />
          </div>
        </div>
      </header>

      {/* Main Architectural Split Workspace */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-10 relative z-10 my-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* Left Column (Desktop): Architectural Showcase + AI Information Desk */}
          <div className="lg:col-span-7 flex flex-col gap-6 order-2 lg:order-1">
            {/* Hospital Architectural Hero Panel */}
            <div className="relative rounded-2xl overflow-hidden border border-slate-200/80 dark:border-slate-800 shadow-sm min-h-[240px] sm:min-h-[290px] flex flex-col justify-end bg-slate-900">
              {!heroImgError ? (
                <img
                  src={hospitalHeroImg}
                  alt="Al-Shaafi Healthcare Complex modern clinical campus in Lahore"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgError(true)}
                  className="absolute inset-0 w-full h-full object-cover object-center"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-teal-900 via-slate-900 to-slate-950 flex items-center justify-center">
                  <Building2 className="w-20 h-20 text-teal-500/20" />
                </div>
              )}

              {/* Legibility Gradient Scrim */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-slate-950/92 via-slate-950/50 to-slate-950/15"
              />

              <div className="relative z-10 p-5 sm:p-7 space-y-2.5">
                <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-teal-300 font-semibold">
                  Al-Shaafi Healthcare · Lahore
                </p>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight [text-wrap:balance]">
                  Clinical Care &amp; Operations, Unified
                </h1>
                <p className="text-xs sm:text-sm text-slate-200/90 max-w-xl leading-relaxed">
                  Integrated outpatient clinics, diagnostics, pharmacy dispensing, and real-time patient records in one seamless digital workspace.
                </p>
                <div className="pt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono text-teal-200/90">
                  <span>24/7 Emergency</span>
                  <span className="text-slate-400">·</span>
                  <span>OPD 08:00 AM – 10:00 PM</span>
                  <span className="text-slate-400">·</span>
                  <span>Gulberg III &amp; Cantt</span>
                </div>
              </div>
            </div>

            {/* Hospital Information AI Desk */}
            <section className="bg-white border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm flex-1 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/70 border border-teal-200/80 dark:border-teal-800/70 flex items-center justify-center text-teal-700 dark:text-teal-300 shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                      Hospital Information AI Desk
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Instant answers on specialist schedules, diagnostic fees, and patient services.
                    </p>
                  </div>
                </div>
              </div>

              {/* Crisp Quick Prompt Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {quickPrompts.map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleAskGemini(item.text)}
                      className="text-left bg-slate-50 dark:bg-slate-800/60 hover:bg-teal-50/70 dark:hover:bg-teal-950/40 border border-slate-200/80 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700 rounded-xl p-3 transition-all duration-150 flex items-start gap-2.5 group cursor-pointer"
                    >
                      <div className="w-7 h-7 rounded-lg bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center text-teal-700 dark:text-teal-300 shrink-0 mt-0.5 group-hover:border-teal-300">
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                          {item.label}
                        </span>
                        <span className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white line-clamp-2 leading-snug mt-0.5">
                          {item.text}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Direct Custom Query Input */}
              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <input
                  type="text"
                  placeholder="Ask anything about timings, lab fees, or specialists..."
                  value={customerQuery}
                  onChange={(e) => setCustomerQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && customerQuery.trim()) {
                      e.preventDefault();
                      const q = customerQuery.trim();
                      setCustomerQuery('');
                      handleAskGemini(q);
                    }
                  }}
                  className="flex-1 min-h-[42px] bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-600 transition-all"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (customerQuery.trim()) {
                      const q = customerQuery.trim();
                      setCustomerQuery('');
                      handleAskGemini(q);
                    } else {
                      handleAskGemini('Can you give me an overview of AHC Cloud Medical & Healthcare Complex services and doctors?');
                    }
                  }}
                  className="min-h-[42px] bg-teal-700 hover:bg-teal-600 text-white font-semibold text-xs px-4 py-2.5 rounded-xl transition-all duration-150 shadow-xs flex items-center justify-center gap-1.5 cursor-pointer shrink-0 w-full sm:w-auto"
                >
                  <span>Ask AI</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </section>
          </div>

          {/* Right Column (Desktop) / First on Mobile: Unified Portal Sign-In Card */}
          <div className="lg:col-span-5 flex flex-col order-1 lg:order-2">
            <div className="bg-white border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-lg shadow-slate-900/5 dark:shadow-black/30 flex-1 flex flex-col justify-between">
              <div>
                {/* Crest & Heading */}
                <div className="mb-6">
                  <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-teal-700 dark:text-teal-400 font-semibold mb-2">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Unified Directory Sign-In</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white leading-tight">
                    Sign In to Your Portal
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                    Enter your ID, phone number, or username along with your password or PIN. You will be routed automatically to your assigned clinical or patient portal.
                  </p>
                </div>

                {errorMsg && (
                  <div className="bg-rose-50 dark:bg-rose-950/70 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs p-3.5 rounded-xl mb-5 flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{errorMsg}</span>
                  </div>
                )}

                {/* Unified Login Form */}
                <form onSubmit={handleUnifiedLogin} className="space-y-4">
                  <div>
                    <label
                      htmlFor="ahc-login-identifier"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      ID, Phone Number, or Username
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="ahc-login-identifier"
                        type="text"
                        required
                        autoFocus
                        placeholder="e.g., 0300-1234567, MR number, or username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className="w-full min-h-[46px] bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-sm sm:text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-600 transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="ahc-login-password"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      Password / Passcode PIN
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="ahc-login-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        placeholder="Enter password or patient PIN"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full min-h-[46px] bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-xl pl-10 pr-11 py-2.5 text-sm sm:text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-600 font-mono transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full min-h-[46px] py-3 rounded-xl font-bold text-xs tracking-wide uppercase transition-all duration-150 shadow-sm flex items-center justify-center gap-2 bg-teal-700 hover:bg-teal-600 text-white active:scale-[0.99] cursor-pointer mt-2"
                  >
                    <span>Access My Portal</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <PWAInstallButton
                    variant="outline"
                    alwaysVisible={true}
                    label="Download Offline Version App"
                    className="w-full min-h-[42px]"
                  />
                </form>
              </div>

              {/* Security & Role Routing Summary */}
              <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <div className="flex items-start gap-2.5 text-xs text-slate-500 dark:text-slate-400">
                  <ShieldCheck className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    Strict role isolation: Staff and patients are verified directly against encrypted hospital directories.
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] font-mono text-slate-400">
                    256-Bit TLS Session
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsAdminModalOpen(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-300 px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-teal-950/50 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                  >
                    <Lock className="w-3 h-3 text-teal-600 dark:text-teal-400" />
                    <span>Admin Portal</span>
                    {!store.isMasterAdminSlotClaimed() && (
                      <span className="text-[10px] font-mono font-bold text-teal-700 dark:text-teal-300 ml-0.5">
                        · Setup Open
                      </span>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Clean Architectural Footer */}
      <footer className="px-4 sm:px-6 pt-4 pb-24 sm:pb-20 text-xs text-slate-500 dark:text-slate-400 relative z-10 border-t border-slate-200/70 dark:border-slate-800/70 bg-white/60 dark:bg-slate-900/60 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
          <p>© 2026 Al-Shaafi Healthcare Complex (AHC Cloud). All Rights Reserved.</p>
          <p className="font-mono text-[11px] text-slate-400">
            Reception · Doctors · Pathology Lab · Pharmacy · Patient Portal
          </p>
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
