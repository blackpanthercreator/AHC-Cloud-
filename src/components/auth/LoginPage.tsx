import React, { useState } from 'react';
import { AHCLogo } from '../common/AHCLogo';
import { ThemeToggle } from '../common/ThemeToggle';
import { store } from '../../services/store';
import { Role, StaffUser, Patient } from '../../types';
import { AdminAuthModal } from './AdminAuthModal';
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

  const handleStaffLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const staffMembers = store.getStaff();
    const cleanUsername = username.trim().toLowerCase();

    // Authenticate staff
    const match = staffMembers.find((s) => {
      const unameMatch = s.username.toLowerCase() === cleanUsername || s.name.toLowerCase() === cleanUsername;
      const passMatch = s.password === password;
      return unameMatch && passMatch;
    });

    if (!match) {
      setErrorMsg('Invalid Staff ID / Username or Password. Please check credentials.');
      return;
    }

    // Role check: Admin (like Awais) has universal access across all portals.
    if (match.role !== 'admin') {
      if (portalType === 'doctor' && match.role !== 'doctor') {
        setErrorMsg(`Access Denied: ${match.name} is registered as ${match.role.toUpperCase()}, not a Doctor.`);
        return;
      }
      if (portalType === 'lab' && match.role !== 'lab') {
        setErrorMsg(`Access Denied: ${match.name} is not registered for Lab Pathology access.`);
        return;
      }
      if (portalType === 'pharmacy' && match.role !== 'pharmacy') {
        setErrorMsg(`Access Denied: ${match.name} is not registered for Pharmacy access.`);
        return;
      }
      if ((portalType as string) === 'admin' && !match.isReceptionistAndAdmin) {
        setErrorMsg(`Access Denied: ${match.name} does not have Super Admin credentials.`);
        return;
      }
    }

    onLoginSuccess({ type: 'staff', data: match }, portalType);
  };

  const handlePatientLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const patients = store.getPatients();
    const cleanInput = username.trim();

    const match = patients.find(
      (p) => (p.id.toLowerCase() === cleanInput.toLowerCase() || p.phone === cleanInput) && p.pin === password
    );

    if (!match) {
      setErrorMsg('Invalid Patient ID / Phone Number or Passcode PIN. Please contact Hospital Reception Desk.');
      return;
    }

    onLoginSuccess({ type: 'patient', data: match });
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-between relative overflow-hidden font-sans text-slate-100">
      {/* Background Decorative Gradient Blobs */}
      <div className="absolute top-0 -left-20 w-96 h-96 bg-teal-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 -right-20 w-96 h-96 bg-red-600/15 rounded-full blur-3xl pointer-events-none" />

      {/* Header Bar */}
      <header className="p-6 max-w-7xl mx-auto w-full flex items-center justify-between relative z-10">
        <AHCLogo size="md" className="bg-white/95 rounded-xl px-3 py-1 shadow-md border border-slate-200 backdrop-blur-xs" showText={true} />
        <div className="flex items-center gap-3">
          <ThemeToggle showLabel={true} />
          <div className="hidden sm:flex items-center gap-2 text-xs font-semibold text-teal-300 bg-teal-950/60 border border-teal-800/60 px-3.5 py-1.5 rounded-full">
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

          {/* Hospital Official Security Notice */}
          <div className="mt-6 pt-4 border-t border-slate-700/60 text-[11px] text-slate-400 text-center flex items-center justify-center gap-2">
            <ShieldCheck className="w-4 h-4 text-teal-400 shrink-0" />
            <span>Authorized hospital personnel and registered patients only.</span>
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
