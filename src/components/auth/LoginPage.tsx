import React, { useState, useEffect } from 'react';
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
  Stethoscope,
  Building,
  FlaskConical,
  Pill,
  Heart,
  ArrowRight,
  AlertCircle,
  KeyRound,
  Eye,
  EyeOff,
  Sparkles,
} from 'lucide-react';

interface LoginPageProps {
  onLoginSuccess: (user: { type: 'staff' | 'patient'; data: StaffUser | Patient }, portalRole?: Role) => void;
  initialRole?: Role | 'portal';
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess, initialRole = 'receptionist' }) => {
  const [portalType, setPortalType] = useState<Role>(initialRole === 'portal' || initialRole === 'admin' ? 'receptionist' : initialRole);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [customerQuery, setCustomerQuery] = useState('');

  useEffect(() => {
    if (initialRole && initialRole !== 'portal') {
      if (initialRole === 'admin') {
        setIsAdminModalOpen(true);
      } else {
        setPortalType(initialRole);
        setErrorMsg('');
      }
    }
  }, [initialRole]);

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

  const handleStaffLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const staffMembers = store.getStaff();
    const cleanInput = username.trim().toLowerCase();
    const cleanPassword = password.trim();

    // Authenticate staff against Staff Directory (by username, Staff ID, or full name)
    const match = staffMembers.find((s) => {
      const unameMatch =
        s.username.trim().toLowerCase() === cleanInput ||
        s.id.trim().toLowerCase() === cleanInput ||
        s.name.trim().toLowerCase() === cleanInput;
      const passMatch = s.password === password || s.password.trim() === cleanPassword;
      return unameMatch && passMatch;
    });

    if (!match) {
      setErrorMsg('Invalid Staff ID / Username or Password. Please check your Staff Directory credentials.');
      return;
    }

    const staffRole = (match.role || '').trim().toLowerCase() as Role;
    const isAdmin = staffRole === 'admin' || match.isMasterAdmin === true;

    // Strict Staff Directory Role-to-Portal Enforcement:
    // Only Super Admin / Admin can access all portals.
    // Every other staff member (doctor, receptionist, lab, pharmacy) can ONLY log in to their own assigned portal.
    if (!isAdmin && staffRole !== portalType) {
      const requiredPortal = getPortalLabel(staffRole);
      const attemptedPortal = getPortalLabel(portalType);
      store.logActivity({
        category: 'auth',
        title: 'Unauthorized Portal Login Blocked',
        description: `${match.name} (${staffRole.toUpperCase()}) attempted to log in via the ${attemptedPortal} Portal.`,
        actor: match.name,
        status: 'warning',
        metadata: { staffId: match.id, staffRole, attemptedPortal: portalType },
      });
      setErrorMsg(
        `Access Denied: ${match.name} is registered as ${staffRole.toUpperCase()} in the Staff Directory and cannot log in to the ${attemptedPortal} Portal. Please switch to the ${requiredPortal} Portal tab.`
      );
      return;
    }

    const resolvedRole: Role = isAdmin ? portalType : staffRole;

    store.logActivity({
      category: 'auth',
      title: 'Staff Signed In',
      description: `${match.name} (${staffRole.toUpperCase()}) signed into the ${getPortalLabel(resolvedRole)} Portal.`,
      actor: match.name,
      status: 'success',
      metadata: { staffId: match.id, role: staffRole, portal: resolvedRole },
    });

    onLoginSuccess({ type: 'staff', data: match }, resolvedRole);
  };

  const handlePatientLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const patients = store.getPatients();
    const cleanInput = username.trim().toLowerCase();
    const cleanPin = password.trim();

    const match = patients.find(
      (p) =>
        (p.id.trim().toLowerCase() === cleanInput ||
          p.mrNumber?.trim().toLowerCase() === cleanInput ||
          p.phone.trim() === username.trim()) &&
        (p.pin === password || p.pin.trim() === cleanPin)
    );

    if (!match) {
      setErrorMsg('Invalid Patient ID / Phone Number or Passcode PIN. Staff accounts must sign in using their assigned Staff Portal tab.');
      return;
    }

    onLoginSuccess({ type: 'patient', data: match }, 'patient');
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-between relative overflow-hidden font-sans text-slate-100">
      {/* Background Decorative Gradient Blobs */}
      <div className="absolute top-0 -left-20 w-96 h-96 bg-teal-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 -right-20 w-96 h-96 bg-red-600/15 rounded-full blur-3xl pointer-events-none" />

      {/* Header Bar */}
      <header className="p-6 max-w-7xl mx-auto w-full flex items-center justify-between relative z-10">
        <AHCLogo size="md" className="bg-white/95 rounded-xl px-3 py-1 shadow-md border border-slate-200 backdrop-blur-xs" showText={true} />
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => handleAskGemini('')}
            className="flex items-center gap-1.5 bg-gradient-to-r from-teal-500/20 to-emerald-500/20 hover:from-teal-500/30 hover:to-emerald-500/30 text-teal-300 border border-teal-500/40 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all shadow-xs hover:scale-105 cursor-pointer"
            title="Ask questions about hospital timings, doctors, and services"
          >
            <Sparkles className="w-3.5 h-3.5 text-teal-300 animate-pulse" />
            <span>Ask Hospital AI</span>
          </button>
          <PWAInstallButton variant="dark" />
          <ThemeToggle showLabel={true} />
          <div className="hidden md:flex items-center gap-2 text-xs font-semibold text-teal-300 bg-teal-950/60 border border-teal-800/60 px-3.5 py-1.5 rounded-full">
            <ShieldCheck className="w-4 h-4" /> 256-Bit Encrypted Healthcare Portal
          </div>
        </div>
      </header>

      {/* Main Login Card */}
      <main className="max-w-xl w-full mx-auto px-4 py-8 relative z-10 my-auto">
        {/* Dedicated Portal Selector Tabs */}
        <div className="bg-slate-800/90 border border-slate-700/80 p-1.5 rounded-2xl mb-6 shadow-xl grid grid-cols-2 sm:grid-cols-5 gap-1.5 text-[11px] font-bold">
          <button
            type="button"
            onClick={() => {
              setPortalType('receptionist');
              setErrorMsg('');
            }}
            className={`py-2 px-1 rounded-xl transition-all flex flex-col items-center gap-1 ${
              portalType === 'receptionist'
                ? 'bg-teal-600 text-white shadow-lg shadow-teal-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <Building className="w-4 h-4" />
            <span>Reception</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setPortalType('doctor');
              setErrorMsg('');
            }}
            className={`py-2 px-1 rounded-xl transition-all flex flex-col items-center gap-1 ${
              portalType === 'doctor'
                ? 'bg-teal-600 text-white shadow-lg shadow-teal-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <Stethoscope className="w-4 h-4" />
            <span>Doctors</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setPortalType('lab');
              setErrorMsg('');
            }}
            className={`py-2 px-1 rounded-xl transition-all flex flex-col items-center gap-1 ${
              portalType === 'lab'
                ? 'bg-teal-600 text-white shadow-lg shadow-teal-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <FlaskConical className="w-4 h-4" />
            <span>Lab</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setPortalType('pharmacy');
              setErrorMsg('');
            }}
            className={`py-2 px-1 rounded-xl transition-all flex flex-col items-center gap-1 ${
              portalType === 'pharmacy'
                ? 'bg-teal-600 text-white shadow-lg shadow-teal-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <Pill className="w-4 h-4" />
            <span>Pharmacy</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setPortalType('patient');
              setErrorMsg('');
            }}
            className={`py-2 px-1 rounded-xl transition-all flex flex-col items-center gap-1 col-span-2 sm:col-span-1 ${
              portalType === 'patient'
                ? 'bg-rose-600 text-white shadow-lg shadow-rose-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <Heart className="w-4 h-4" />
            <span>Patients</span>
          </button>
        </div>

        {/* Portal Login Form Container */}
        <div className="bg-slate-800/90 border border-slate-700 rounded-3xl p-8 shadow-2xl backdrop-blur-xl">
          <div className="text-center mb-6">
            <div className="flex justify-center mb-4">
              <AHCLogo size="lg" className="bg-white/95 rounded-2xl px-4 py-2 shadow-lg shadow-black/25 border border-slate-200" showText={true} />
            </div>
            <span className="inline-block px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest bg-teal-500/10 text-teal-400 border border-teal-500/20 mb-2">
              {portalType === 'patient'
                ? 'Patient Access Portal'
                : `${portalType.toUpperCase()} STAFF PORTAL`}
            </span>
            <h2 className="text-2xl font-black text-white">
              {portalType === 'receptionist' && 'Receptionist & Token Desk'}
              {portalType === 'doctor' && 'Doctor Consultation Workspace'}
              {portalType === 'lab' && 'Pathology Lab Diagnostics'}
              {portalType === 'pharmacy' && 'Pharmacy Dispensing Desk'}
              {portalType === 'admin' && 'Super Admin Management'}
              {portalType === 'patient' && 'Patient Medical Records Portal'}
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {portalType === 'patient'
                ? 'Enter your Patient ID or Mobile Phone number and assigned Password PIN'
                : 'Sign in with your authorized hospital staff credentials'}
            </p>
          </div>

          {errorMsg && (
            <div className="bg-rose-950/80 border border-rose-800 text-rose-200 text-xs p-3.5 rounded-xl mb-5 flex items-start gap-2.5 animate-shake">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Standard Login Form */}
          <form onSubmit={portalType === 'patient' ? handlePatientLogin : handleStaffLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                  {portalType === 'patient' ? 'Patient ID / Phone Number' : 'Staff Username / ID'}
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    placeholder={
                      portalType === 'patient'
                        ? 'Enter Patient ID or Mobile Number'
                        : 'Enter Staff Username or ID'
                    }
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-slate-900/90 border border-slate-700 rounded-xl pl-10 pr-4 py-3 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                  {portalType === 'patient' ? 'Password / Passcode PIN' : 'Password'}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder={portalType === 'patient' ? 'Enter Password / PIN' : 'Enter Staff Password'}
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
                className={`w-full py-3.5 rounded-xl font-extrabold text-xs tracking-wider uppercase transition-all shadow-lg flex items-center justify-center gap-2 ${
                  portalType === 'patient'
                    ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-600/30'
                    : 'bg-teal-600 hover:bg-teal-500 text-white shadow-teal-600/30'
                }`}
              >
                <span>Access Portal</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

          {/* Quick Demo Credentials for Fast Testing */}
          <div className="mt-4 pt-3 border-t border-slate-700/50">
            <div className="flex items-center justify-between text-[11px] text-slate-400 mb-2">
              <span className="font-bold flex items-center gap-1 text-slate-300">
                <KeyRound className="w-3 h-3 text-teal-400" />
                Quick Test Accounts ({portalType.toUpperCase()}):
              </span>
              <span className="text-[10px] text-teal-400">Click to autofill</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {portalType === 'doctor' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setUsername('dr.farrukh');
                      setPassword('1991');
                      setErrorMsg('');
                    }}
                    className="text-[11px] bg-slate-700/60 hover:bg-teal-900/60 border border-slate-600 hover:border-teal-500 text-teal-300 px-2.5 py-1 rounded-lg transition-all font-medium cursor-pointer"
                  >
                    🩺 Dr. Farrukh (Pediatrics) • 1991
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setUsername('dr.umair');
                      setPassword('4746');
                      setErrorMsg('');
                    }}
                    className="text-[11px] bg-slate-700/60 hover:bg-teal-900/60 border border-slate-600 hover:border-teal-500 text-teal-300 px-2.5 py-1 rounded-lg transition-all font-medium cursor-pointer"
                  >
                    🩺 Dr. Umair (ENT) • 4746
                  </button>
                </>
              )}
              {portalType === 'receptionist' && (
                <button
                  type="button"
                  onClick={() => {
                    setUsername('gulab');
                    setPassword('1313');
                    setErrorMsg('');
                  }}
                  className="text-[11px] bg-slate-700/60 hover:bg-sky-900/60 border border-slate-600 hover:border-sky-500 text-sky-300 px-2.5 py-1 rounded-lg transition-all font-medium cursor-pointer"
                >
                  🏢 Gulab Khan (Admin / Reception) • 1313
                </button>
              )}
              {portalType === 'lab' && (
                <button
                  type="button"
                  onClick={() => {
                    setUsername('lab.tech');
                    setPassword('lab123');
                    setErrorMsg('');
                  }}
                  className="text-[11px] bg-slate-700/60 hover:bg-purple-900/60 border border-slate-600 hover:border-purple-500 text-purple-300 px-2.5 py-1 rounded-lg transition-all font-medium cursor-pointer"
                >
                  🧪 Tariq Mehmood (Lab) • lab123
                </button>
              )}
              {portalType === 'pharmacy' && (
                <button
                  type="button"
                  onClick={() => {
                    setUsername('pharmacy');
                    setPassword('pharma123');
                    setErrorMsg('');
                  }}
                  className="text-[11px] bg-slate-700/60 hover:bg-amber-900/60 border border-slate-600 hover:border-amber-500 text-amber-300 px-2.5 py-1 rounded-lg transition-all font-medium cursor-pointer"
                >
                  💊 Saima Bano (Pharmacy) • pharma123
                </button>
              )}
              {portalType === 'patient' && (
                <button
                  type="button"
                  onClick={() => {
                    setUsername('PAT-1001');
                    setPassword('1234');
                    setErrorMsg('');
                  }}
                  className="text-[11px] bg-slate-700/60 hover:bg-rose-900/60 border border-slate-600 hover:border-rose-500 text-rose-300 px-2.5 py-1 rounded-lg transition-all font-medium cursor-pointer"
                >
                  ❤️ Muhammad Ali • PIN: 1234
                </button>
              )}
            </div>
          </div>

          {/* Hospital Official Security Notice */}
          <div className="mt-6 pt-4 border-t border-slate-700/60 text-[11px] text-slate-400 text-center flex items-center justify-center gap-2">
            <ShieldCheck className="w-4 h-4 text-teal-400 shrink-0" />
            <span>Authorized hospital personnel and registered patients only.</span>
          </div>
        </div>

        {/* Customer Hospital Questions & Information Section (Gemini AI Powered) */}
        <div className="mt-6 bg-slate-800/85 border border-teal-500/30 rounded-3xl p-5 shadow-2xl backdrop-blur-md">
          <div className="flex items-start justify-between gap-3 mb-3.5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-teal-500/20 border border-teal-500/40 flex items-center justify-center text-teal-300 shrink-0 shadow-inner">
                <Sparkles className="w-4 h-4 text-teal-300 animate-pulse" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-white flex items-center gap-2">
                  Customer Hospital Information Desk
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
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Ask anything (e.g. Do you have an ENT specialist? What are your lab timings?)..."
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
              className="bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-all shadow-md shadow-teal-600/20 flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <span>Ask AI</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="p-6 text-xs text-slate-500 relative z-10 border-t border-slate-800">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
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
