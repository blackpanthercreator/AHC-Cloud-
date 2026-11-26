import React, { useState, useEffect } from 'react';
import { store } from '../../services/store';
import { StaffUser } from '../../types';
import {
  ShieldCheck,
  Lock,
  User,
  KeyRound,
  Mail,
  Phone,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  X,
  Eye,
  EyeOff,
  UserCheck,
  Sparkles,
} from 'lucide-react';

interface AdminAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: { type: 'staff'; data: StaffUser }, portalRole: 'admin') => void;
}

export const AdminAuthModal: React.FC<AdminAuthModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
}) => {
  const [isSlotClaimed, setIsSlotClaimed] = useState(false);
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Login Form state
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Single Slot Register Form state
  const [regName, setRegName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regRecoveryPin, setRegRecoveryPin] = useState('');

  useEffect(() => {
    if (isOpen) {
      const claimed = store.isMasterAdminSlotClaimed();
      setIsSlotClaimed(claimed);
      // If slot is still available, default to the registration tab so user can claim it
      setActiveTab(claimed ? 'login' : 'register');
      setErrorMsg('');
      setSuccessMsg('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const staffMembers = store.getStaff();
    const cleanInput = loginUsername.trim().toLowerCase();
    const cleanPassword = loginPassword.trim();

    const match = staffMembers.find((s) => {
      const unameMatch =
        s.username.trim().toLowerCase() === cleanInput ||
        s.id.trim().toLowerCase() === cleanInput ||
        s.name.trim().toLowerCase() === cleanInput;
      const passMatch = s.password === loginPassword || s.password.trim() === cleanPassword;
      return unameMatch && passMatch;
    });

    if (!match) {
      setErrorMsg('Invalid Admin credentials. Please check your username and password.');
      return;
    }

    const staffRole = (match.role || '').trim().toLowerCase();
    const isAdmin = staffRole === 'admin' || match.isMasterAdmin === true;

    if (!isAdmin) {
      store.logActivity({
        category: 'auth',
        title: 'Unauthorized Admin Portal Login Blocked',
        description: `${match.name} (${staffRole.toUpperCase()}) attempted to sign into the Master Admin Portal.`,
        actor: match.name,
        status: 'warning',
        metadata: { staffId: match.id, role: staffRole },
      });
      setErrorMsg(
        `Access Denied: ${match.name} is registered as ${staffRole.toUpperCase()} and cannot access the Admin Portal. Only Super Admin or Admin can log in here.`
      );
      return;
    }

    // Success
    store.logActivity({
      category: 'auth',
      title: 'Admin Signed In',
      description: `Admin ${match.name} signed into the Master Admin Command Center.`,
      actor: match.name,
      status: 'success',
      metadata: { adminId: match.id, role: match.role },
    });

    onLoginSuccess({ type: 'staff', data: match }, 'admin');
    onClose();
  };

  const handleAdminRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (store.isMasterAdminSlotClaimed()) {
      setErrorMsg(
        'The single Master Admin account slot has already been claimed. Nobody else is allowed to create an admin account.'
      );
      setIsSlotClaimed(true);
      setActiveTab('login');
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setErrorMsg('Passwords do not match. Please verify.');
      return;
    }

    if (regPassword.length < 4) {
      setErrorMsg('Password should be at least 4 characters long.');
      return;
    }

    const res = store.registerMasterAdmin({
      name: regName,
      username: regUsername,
      password: regPassword,
      email: regEmail,
      phone: regPhone,
      recoveryPin: regRecoveryPin,
    });

    if (!res.success || !res.admin) {
      setErrorMsg(res.message);
      return;
    }

    setSuccessMsg('Master Admin Account successfully created! Registration slot is now permanently locked.');
    setIsSlotClaimed(true);

    setTimeout(() => {
      onLoginSuccess({ type: 'staff', data: res.admin! }, 'admin');
      onClose();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl max-w-lg w-full p-6 sm:p-8 text-white shadow-2xl relative animate-in fade-in zoom-in-95 duration-200">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute right-5 top-5 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          title="Close Modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Top Header */}
        <div className="flex items-center gap-3.5 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-teal-500/10 border border-teal-500/30 flex items-center justify-center text-teal-400 shadow-inner shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-black text-white">Master Admin Portal</h2>
              <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/30">
                Root Access
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Secure hospital management, activities monitor & patient bookings
            </p>
          </div>
        </div>

        {/* Single Slot Banner / Badge */}
        {!isSlotClaimed ? (
          <div className="bg-gradient-to-r from-teal-950/60 to-emerald-950/60 border border-teal-700/50 rounded-2xl p-3.5 mb-5 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-teal-400 shrink-0" />
              <div>
                <span className="font-bold text-teal-200">1 Single Slot Available:</span>{' '}
                <span className="text-slate-300">Create your admin account. Once registered, the slot locks forever.</span>
              </div>
            </div>
            <span className="bg-teal-500 text-slate-950 font-black text-[10px] uppercase px-2.5 py-1 rounded-lg shrink-0 shadow-xs">
              1 Slot Open
            </span>
          </div>
        ) : (
          <div className="bg-slate-800/80 border border-amber-500/30 rounded-2xl p-3 mb-5 flex items-center gap-2.5 text-xs text-amber-200/90">
            <Lock className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              <strong>Registration Locked:</strong> The single Master Admin account has already been registered. Nobody else is allowed to create an admin account.
            </span>
          </div>
        )}

        {/* Tab Switcher */}
        <div className="bg-slate-800/90 border border-slate-700/80 p-1 rounded-xl mb-5 grid grid-cols-2 gap-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setActiveTab('login');
              setErrorMsg('');
            }}
            className={`py-2 px-3 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'login'
                ? 'bg-teal-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Admin Sign In</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (isSlotClaimed) {
                setErrorMsg('Master admin slot has already been claimed. New admin registration is disabled.');
                return;
              }
              setActiveTab('register');
              setErrorMsg('');
            }}
            className={`py-2 px-3 rounded-lg transition-all flex items-center justify-center gap-1.5 relative ${
              activeTab === 'register'
                ? 'bg-teal-600 text-white shadow-md'
                : isSlotClaimed
                ? 'text-slate-500 cursor-not-allowed opacity-60'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Single-Slot Sign-Up</span>
            {!isSlotClaimed && (
              <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
            )}
          </button>
        </div>

        {/* Error / Success Messages */}
        {errorMsg && (
          <div className="bg-rose-950/80 border border-rose-800 text-rose-200 text-xs p-3.5 rounded-xl mb-4 flex items-start gap-2.5 animate-shake">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="bg-emerald-950/80 border border-emerald-800 text-emerald-200 text-xs p-3.5 rounded-xl mb-4 flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* TAB 1: LOGIN FORM */}
        {activeTab === 'login' && (
          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                Admin Username / Staff ID
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  placeholder="e.g. awais, gulab, hassan or your created username"
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  className="w-full bg-slate-800/90 border border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                Admin Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="Enter your admin password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full bg-slate-800/90 border border-slate-700 rounded-xl pl-10 pr-10 py-2.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono"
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
              className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-extrabold text-xs tracking-wider uppercase transition-all shadow-lg shadow-teal-600/30 flex items-center justify-center gap-2 cursor-pointer mt-2"
            >
              <span>Authenticate & Enter Admin Panel</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {/* TAB 2: SINGLE-SLOT REGISTRATION FORM */}
        {activeTab === 'register' && (
          <div>
            {isSlotClaimed ? (
              <div className="text-center py-6 space-y-3">
                <div className="w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mx-auto">
                  <Lock className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-slate-200">Admin Registration Locked</h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  The single Master Admin account slot has already been claimed. Nobody else is allowed to create an admin account on this website.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('login')}
                  className="mt-3 px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold rounded-xl transition-all"
                >
                  Switch to Admin Sign In
                </button>
              </div>
            ) : (
              <form onSubmit={handleAdminRegister} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Awais Gondal"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      className="w-full bg-slate-800/90 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1">
                      Admin Username *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. awais_admin"
                      value={regUsername}
                      onChange={(e) => setRegUsername(e.target.value)}
                      className="w-full bg-slate-800/90 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      placeholder="admin@hospital.com"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      className="w-full bg-slate-800/90 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1">
                      Phone Number
                    </label>
                    <input
                      type="text"
                      placeholder="+92 300 1234567"
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      className="w-full bg-slate-800/90 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1">
                      Password *
                    </label>
                    <input
                      type="password"
                      required
                      placeholder="Choose strong password"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      className="w-full bg-slate-800/90 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1">
                      Confirm Password *
                    </label>
                    <input
                      type="password"
                      required
                      placeholder="Re-enter password"
                      value={regConfirmPassword}
                      onChange={(e) => setRegConfirmPassword(e.target.value)}
                      className="w-full bg-slate-800/90 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1">
                    Security Recovery PIN (4 Digits)
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    placeholder="e.g. 7860"
                    value={regRecoveryPin}
                    onChange={(e) => setRegRecoveryPin(e.target.value)}
                    className="w-full bg-slate-800/90 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono"
                  />
                  <span className="text-[10px] text-slate-400 mt-1 block">
                    Use this PIN to verify high-privilege emergency commands.
                  </span>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white font-extrabold text-xs tracking-wider uppercase transition-all shadow-lg shadow-teal-600/30 flex items-center justify-center gap-2 cursor-pointer mt-3"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Claim Slot & Register Master Admin</span>
                </button>
              </form>
            )}
          </div>
        )}

        {/* Security Footer Notice */}
        <div className="mt-5 pt-3 border-t border-slate-800 text-[10px] text-slate-400 text-center flex items-center justify-center gap-2">
          <Lock className="w-3.5 h-3.5 text-teal-400 shrink-0" />
          <span>Strict Access Control: Only 1 Master Admin account allowed per instance.</span>
        </div>
      </div>
    </div>
  );
};
