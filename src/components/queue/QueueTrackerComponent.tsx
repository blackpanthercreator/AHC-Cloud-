import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Token, StaffUser, Patient } from '../../types';
import { store, deduplicateById } from '../../services/store';
import {
  Clock,
  RefreshCw,
  Users,
  CheckCircle2,
  AlertCircle,
  Volume2,
  VolumeX,
  Play,
  ArrowRight,
  UserCheck,
  Search,
  Filter,
  Stethoscope,
  Building,
  Phone,
  Timer,
  Calendar,
  Layers,
  ChevronRight,
  Maximize2,
  Tv,
  Printer,
  RotateCcw,
  Sparkles,
  Activity,
  AlertTriangle,
  X,
} from 'lucide-react';

interface QueueTrackerComponentProps {
  currentUser?: StaffUser;
  onPrintToken?: (token: Token) => void;
  onNavigateToLobby?: () => void;
  onIssueTokenForDoctor?: (doctorId: string) => void;
}

// Web Audio API Hospital Chime
const playHospitalChime = () => {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();

    // 3-tone ascending hospital chime: C5 (523.25Hz) -> E5 (659.25Hz) -> G5 (783.99Hz)
    const tones = [523.25, 659.25, 783.99];
    tones.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.22);

      gain.gain.setValueAtTime(0, ctx.currentTime + idx * 0.22);
      gain.gain.linearRampToValueAtTime(0.25, ctx.currentTime + idx * 0.22 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.22 + 0.45);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(ctx.currentTime + idx * 0.22);
      osc.stop(ctx.currentTime + idx * 0.22 + 0.5);
    });
  } catch (e) {
    // AudioContext blocked or not supported
  }
};

// Text-to-speech announcement
const speakAnnouncement = (text: string) => {
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.95;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;
      window.speechSynthesis.speak(utterance);
    }
  } catch (e) {
    // Speech synthesis error
  }
};

export const QueueTrackerComponent: React.FC<QueueTrackerComponentProps> = ({
  currentUser,
  onPrintToken,
  onNavigateToLobby,
  onIssueTokenForDoctor,
}) => {
  // Real-time data states
  const [tokens, setTokens] = useState<Token[]>([]);
  const [doctors, setDoctors] = useState<StaffUser[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);

  // UI & Filter States
  const [activeView, setActiveView] = useState<'rooms' | 'master_table' | 'analytics'>('rooms');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDoctorFilter, setSelectedDoctorFilter] = useState<string>('all');
  const [selectedDepartmentFilter, setSelectedDepartmentFilter] = useState<string>('all');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<'today' | 'all'>('today');

  // Real-time Refresh states
  const [autoRefreshInterval, setAutoRefreshInterval] = useState<number>(10); // 10s
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date>(new Date());
  const [secondsAgo, setSecondsAgo] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Active announcement banner
  const [latestAnnouncement, setLatestAnnouncement] = useState<{
    tokenNumber: string;
    patientName: string;
    doctorName: string;
    roomNo: string;
    timestamp: Date;
  } | null>(null);

  // Transfer Doctor Modal State
  const [transferToken, setTransferToken] = useState<Token | null>(null);
  const [transferTargetDoctorId, setTransferTargetDoctorId] = useState('');

  // Elapsed time tracker for currently in consultation
  const [currentTimestamp, setCurrentTimestamp] = useState<number>(Date.now());

  // Load latest data from store
  const refreshData = (showSpinner = false) => {
    if (showSpinner) {
      setIsRefreshing(true);
    }
    const freshTokens = store.getTokens();
    const freshStaff = store.getStaff();
    const freshPatients = store.getPatients();

    setTokens(deduplicateById(freshTokens));
    setDoctors(deduplicateById(freshStaff.filter((s) => s.role === 'doctor')));
    setPatients(deduplicateById(freshPatients));
    setLastRefreshedAt(new Date());
    setSecondsAgo(0);

    if (showSpinner) {
      setTimeout(() => {
        setIsRefreshing(false);
      }, 300);
    }
  };

  // Initial load and store subscription (Firestore + LocalStorage)
  useEffect(() => {
    refreshData(false);
    const unsubscribe = store.subscribe(() => {
      refreshData(false);
    });
    return () => unsubscribe();
  }, []);

  // Auto-refresh interval timer
  useEffect(() => {
    if (autoRefreshInterval <= 0) return;
    const interval = setInterval(() => {
      refreshData(false);
    }, autoRefreshInterval * 1000);

    return () => clearInterval(interval);
  }, [autoRefreshInterval]);

  // Tick seconds elapsed since last refresh & live clock for consultation cards
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTimestamp(Date.now());
      setSecondsAgo(Math.floor((Date.now() - lastRefreshedAt.getTime()) / 1000));
    }, 10000);
    return () => clearInterval(timer);
  }, [lastRefreshedAt]);

  // Map patient data by patientId for fast lookup
  const patientMap = useMemo(() => {
    const map = new Map<string, Patient>();
    patients.forEach((p) => {
      if (p.id) map.set(p.id, p);
    });
    return map;
  }, [patients]);

  // Today's ISO date string
  const todayDateStr = new Date().toISOString().split('T')[0];

  // Base tokens filtered by date (today or all)
  const dateScopedTokens = useMemo(() => {
    if (dateFilter === 'all') return tokens;
    return tokens.filter((t) => {
      if (!t.createdAt) return true;
      const tDate = new Date(t.createdAt).toISOString().split('T')[0];
      return tDate === todayDateStr;
    });
  }, [tokens, dateFilter, todayDateStr]);

  // Real-time Queue KPIs
  const metrics = useMemo(() => {
    const totalToday = dateScopedTokens.length;
    const waiting = dateScopedTokens.filter((t) => t.queueStatus === 'waiting');
    const inConsultation = dateScopedTokens.filter((t) => t.queueStatus === 'in_consultation');
    const completed = dateScopedTokens.filter((t) => t.queueStatus === 'completed');
    const cancelled = dateScopedTokens.filter((t) => t.queueStatus === 'cancelled');

    // Calculate approximate average wait time for today's tokens
    let totalWaitMins = 0;
    let countedWait = 0;
    waiting.forEach((t) => {
      if (t.createdAt) {
        const diffMins = Math.max(0, Math.floor((currentTimestamp - new Date(t.createdAt).getTime()) / 60000));
        totalWaitMins += diffMins;
        countedWait++;
      }
    });
    const avgWaitMins = countedWait > 0 ? Math.round(totalWaitMins / countedWait) : 12;

    return {
      totalToday,
      waitingCount: waiting.length,
      inConsultationCount: inConsultation.length,
      completedCount: completed.length,
      cancelledCount: cancelled.length,
      avgWaitMins,
      activeDoctorsCount: doctors.length,
    };
  }, [dateScopedTokens, currentTimestamp, doctors]);

  // List of unique departments for filter
  const departmentsList = useMemo(() => {
    const set = new Set<string>();
    doctors.forEach((d) => {
      if (d.department) set.add(d.department);
      if (d.specialty) set.add(d.specialty);
    });
    tokens.forEach((t) => {
      if (t.department) set.add(t.department);
    });
    return Array.from(set).filter(Boolean);
  }, [doctors, tokens]);

  // Handle Announce Token
  const handleAnnounceToken = (token: Token) => {
    if (soundEnabled) {
      playHospitalChime();
      setTimeout(() => {
        const voiceText = `Attention please. Token ${token.tokenNumber}. Patient ${token.patientName}. Please proceed to ${token.roomNo || 'Doctor Consultation Room'} for ${token.doctorName}.`;
        speakAnnouncement(voiceText);
      }, 500);
    }

    setLatestAnnouncement({
      tokenNumber: token.tokenNumber,
      patientName: token.patientName,
      doctorName: token.doctorName,
      roomNo: token.roomNo || 'Consultation Room',
      timestamp: new Date(),
    });

    store.addToast(
      'Token Announced',
      `Calling Token ${token.tokenNumber} (${token.patientName}) to ${token.roomNo}`,
      'info',
      token.department
    );
  };

  // Handle Call Next Patient for Doctor
  const handleCallNext = (doctorId: string) => {
    const calledToken = store.callNextDoctorToken(doctorId);
    if (calledToken) {
      handleAnnounceToken(calledToken);
    } else {
      store.addToast('Queue Empty', 'No more waiting patients for this doctor.', 'warning', 'Queue');
    }
    refreshData();
  };

  // Handle Update Status
  const handleUpdateStatus = (tokenId: string, newStatus: Token['queueStatus']) => {
    store.updateTokenStatus(tokenId, newStatus);
    refreshData();
  };

  // Handle Transfer Token
  const handleConfirmTransfer = () => {
    if (!transferToken || !transferTargetDoctorId) return;
    const targetDoc = doctors.find((d) => d.id === transferTargetDoctorId);
    if (!targetDoc) return;

    store.transferTokenDoctor(
      transferToken.id,
      targetDoc.id,
      targetDoc.name,
      targetDoc.department || targetDoc.specialty || 'General',
      targetDoc.department === 'Pediatrics' ? 'Room 102' : 'Room 105'
    );
    setTransferToken(null);
    setTransferTargetDoctorId('');
    refreshData();
  };

  // Helper to calculate minutes waiting
  const getWaitDuration = (createdAt: string) => {
    try {
      const created = new Date(createdAt).getTime();
      const diffMs = currentTimestamp - created;
      const mins = Math.max(0, Math.floor(diffMs / 60000));
      if (mins < 60) return `${mins}m`;
      const hrs = Math.floor(mins / 60);
      const rem = mins % 60;
      return `${hrs}h ${rem}m`;
    } catch {
      return '1m';
    }
  };

  // Filtered tokens for Master Table view
  const filteredMasterTokens = useMemo(() => {
    return dateScopedTokens.filter((token) => {
      // Doctor filter
      if (selectedDoctorFilter !== 'all' && token.doctorId !== selectedDoctorFilter) {
        return false;
      }
      // Department filter
      if (selectedDepartmentFilter !== 'all' && token.department !== selectedDepartmentFilter) {
        return false;
      }
      // Status filter
      if (selectedStatusFilter !== 'all' && token.queueStatus !== selectedStatusFilter) {
        return false;
      }
      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const patient = patientMap.get(token.patientId);
        const matchesToken = token.tokenNumber.toLowerCase().includes(q);
        const matchesName = token.patientName.toLowerCase().includes(q);
        const matchesPhone = token.patientPhone && token.patientPhone.includes(q);
        const matchesDoctor = token.doctorName.toLowerCase().includes(q);
        const matchesMr = patient?.mrNumber && patient.mrNumber.toLowerCase().includes(q);
        if (!matchesToken && !matchesName && !matchesPhone && !matchesDoctor && !matchesMr) {
          return false;
        }
      }
      return true;
    });
  }, [
    dateScopedTokens,
    selectedDoctorFilter,
    selectedDepartmentFilter,
    selectedStatusFilter,
    searchQuery,
    patientMap,
  ]);

  // Filtered doctors list for Rooms View
  const filteredDoctors = useMemo(() => {
    return doctors.filter((doc) => {
      if (selectedDoctorFilter !== 'all' && doc.id !== selectedDoctorFilter) {
        return false;
      }
      if (selectedDepartmentFilter !== 'all') {
        const dept = doc.department || doc.specialty || '';
        if (dept !== selectedDepartmentFilter) return false;
      }
      return true;
    });
  }, [doctors, selectedDoctorFilter, selectedDepartmentFilter]);

  return (
    <div className="space-y-6">
      {/* Top Header & Real-Time Sync Bar */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-teal-50 text-teal-700 rounded-xl border border-teal-200">
              <Activity className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-black text-slate-900 text-lg tracking-tight">
                  Real-Time Doctor Queue Tracker
                </h3>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                  Live Sync
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Real-time OPD patient queue, consulting rooms status, and public audio chime caller
              </p>
            </div>
          </div>

          {/* Sync Controls & Audio Chime */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Last updated timestamp indicator */}
            <div className="text-right hidden sm:block px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl">
              <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                Real-time Sync
              </span>
              <span className="text-xs font-mono font-medium text-slate-700">
                {secondsAgo === 0 ? 'Updated just now' : `Updated ${secondsAgo}s ago`}
              </span>
            </div>

            {/* Auto Refresh Interval selector */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
              <Clock className="w-3.5 h-3.5 text-slate-500 ml-2 mr-1" />
              <select
                aria-label="Auto-refresh interval"
                value={autoRefreshInterval}
                onChange={(e) => setAutoRefreshInterval(Number(e.target.value))}
                className="bg-transparent text-xs font-bold text-slate-700 py-1 pr-2 outline-none cursor-pointer"
              >
                <option value={5}>Auto 5s</option>
                <option value={10}>Auto 10s</option>
                <option value={20}>Auto 20s</option>
                <option value={30}>Auto 30s</option>
                <option value={0}>Manual Only</option>
              </select>
            </div>

            {/* Manual Refresh Button */}
            <button
              onClick={() => refreshData(true)}
              disabled={isRefreshing}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shadow-xs ${
                isRefreshing
                  ? 'bg-teal-700 text-white cursor-wait'
                  : 'bg-teal-600 hover:bg-teal-700 text-white active:scale-95'
              }`}
              title="Click to fetch latest queue data from Firestore immediately"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>{isRefreshing ? 'Syncing...' : 'Refresh Queue Now'}</span>
            </button>

            {/* Sound Toggle */}
            <button
              onClick={() => {
                const nextState = !soundEnabled;
                setSoundEnabled(nextState);
                if (nextState) playHospitalChime();
              }}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all ${
                soundEnabled
                  ? 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
                  : 'bg-slate-50 text-slate-400 border-slate-200 hover:bg-slate-100'
              }`}
              title={soundEnabled ? 'Hospital Chime & Voice Enabled' : 'Audio announcements muted'}
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-amber-600" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{soundEnabled ? 'Chime ON' : 'Chime Muted'}</span>
            </button>

            {/* Lobby Screen shortcut */}
            {onNavigateToLobby && (
              <button
                onClick={onNavigateToLobby}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-slate-900 text-cyan-300 hover:bg-black transition-all border border-slate-800 shadow-xs"
                title="Open Public Waiting Lobby Display Board"
              >
                <Tv className="w-3.5 h-3.5 text-cyan-400" />
                <span className="hidden md:inline">Lobby Screen</span>
              </button>
            )}
          </div>
        </div>

        {/* Live Audio Announcement Toast Banner */}
        {latestAnnouncement && (
          <div className="mt-4 p-3.5 bg-gradient-to-r from-amber-500 via-amber-600 to-orange-500 text-white rounded-xl shadow-md flex items-center justify-between animate-fadeIn">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center animate-bounce">
                <Volume2 className="w-4 h-4 text-white" />
              </div>
              <div>
                <span className="text-[10px] font-black tracking-widest uppercase bg-white/20 px-2 py-0.5 rounded-full inline-block mr-2">
                  Live Announcement
                </span>
                <span className="text-sm font-black">
                  Token {latestAnnouncement.tokenNumber} — {latestAnnouncement.patientName}
                </span>
                <span className="text-xs text-amber-100 ml-2 font-medium">
                  proceed to {latestAnnouncement.roomNo} ({latestAnnouncement.doctorName})
                </span>
              </div>
            </div>
            <button
              onClick={() => setLatestAnnouncement(null)}
              className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10"
              title="Dismiss announcement"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Real-time KPI Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex flex-col justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
            Total Tokens
          </span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl sm:text-3xl font-black font-mono text-slate-900">
              {metrics.totalToday}
            </span>
            <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
              {dateFilter === 'today' ? 'Today' : 'All'}
            </span>
          </div>
        </div>

        <div className="bg-amber-50/70 rounded-2xl p-4 border border-amber-200 shadow-xs flex flex-col justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800 block">
            In Consultation
          </span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl sm:text-3xl font-black font-mono text-amber-900">
              {metrics.inConsultationCount}
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping" />
          </div>
        </div>

        <div className="bg-teal-50/70 rounded-2xl p-4 border border-teal-200 shadow-xs flex flex-col justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-teal-800 block">
            Waiting in Line
          </span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl sm:text-3xl font-black font-mono text-teal-900">
              {metrics.waitingCount}
            </span>
            <span className="text-[10px] font-bold text-teal-700 bg-teal-100 px-2 py-0.5 rounded-full">
              OPD Queue
            </span>
          </div>
        </div>

        <div className="bg-emerald-50/70 rounded-2xl p-4 border border-emerald-200 shadow-xs flex flex-col justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 block">
            Completed Today
          </span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl sm:text-3xl font-black font-mono text-emerald-900">
              {metrics.completedCount}
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
        </div>

        <div className="bg-sky-50/70 rounded-2xl p-4 border border-sky-200 shadow-xs flex flex-col justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-sky-800 block">
            Est. Avg Wait
          </span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl sm:text-3xl font-black font-mono text-sky-900">
              ~{metrics.avgWaitMins}m
            </span>
            <Timer className="w-4 h-4 text-sky-600" />
          </div>
        </div>

        <div className="bg-indigo-50/70 rounded-2xl p-4 border border-indigo-200 shadow-xs flex flex-col justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-800 block">
            Active Doctors
          </span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl sm:text-3xl font-black font-mono text-indigo-900">
              {metrics.activeDoctorsCount}
            </span>
            <Stethoscope className="w-4 h-4 text-indigo-600" />
          </div>
        </div>
      </div>

      {/* View Switcher & Filters */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* View Modes */}
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setActiveView('rooms')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeView === 'rooms'
                  ? 'bg-white text-teal-900 shadow-xs font-extrabold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Building className="w-3.5 h-3.5" />
              Doctor Room Cards
            </button>
            <button
              onClick={() => setActiveView('master_table')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeView === 'master_table'
                  ? 'bg-white text-teal-900 shadow-xs font-extrabold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Master Queue Table ({filteredMasterTokens.length})
            </button>
            <button
              onClick={() => setActiveView('analytics')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeView === 'analytics'
                  ? 'bg-white text-teal-900 shadow-xs font-extrabold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              OPD Load & Insights
            </button>
          </div>

          {/* Date Scope Toggle */}
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-bold text-slate-700">
              <button
                onClick={() => setDateFilter('today')}
                className={`px-3 py-1 rounded-lg transition-all ${
                  dateFilter === 'today' ? 'bg-white text-teal-800 shadow-xs' : 'text-slate-500'
                }`}
              >
                Today's Queue
              </button>
              <button
                onClick={() => setDateFilter('all')}
                className={`px-3 py-1 rounded-lg transition-all ${
                  dateFilter === 'all' ? 'bg-white text-teal-800 shadow-xs' : 'text-slate-500'
                }`}
              >
                All Tokens
              </button>
            </div>
          </div>
        </div>

        {/* Filter Controls Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
          {/* Search Box */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search token #, patient, phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
            />
          </div>

          {/* Doctor Filter */}
          <div>
            <select
              aria-label="Filter by doctor"
              value={selectedDoctorFilter}
              onChange={(e) => setSelectedDoctorFilter(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
            >
              <option value="all">All Doctors ({doctors.length})</option>
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.department || d.specialty || 'General'})
                </option>
              ))}
            </select>
          </div>

          {/* Department Filter */}
          <div>
            <select
              aria-label="Filter by department"
              value={selectedDepartmentFilter}
              onChange={(e) => setSelectedDepartmentFilter(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
            >
              <option value="all">All Departments ({departmentsList.length})</option>
              {departmentsList.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <select
              aria-label="Filter by status"
              value={selectedStatusFilter}
              onChange={(e) => setSelectedStatusFilter(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
            >
              <option value="all">All Queue Statuses</option>
              <option value="waiting">Waiting in Line</option>
              <option value="in_consultation">In Consultation (Active)</option>
              <option value="completed">Completed Today</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>
      </div>

      {/* VIEW 1: Doctor Room Cards Board */}
      {activeView === 'rooms' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredDoctors.length === 0 ? (
            <div className="col-span-full bg-white rounded-2xl p-12 text-center border border-slate-200">
              <Stethoscope className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h4 className="font-bold text-slate-700">No doctors match your filter criteria</h4>
              <p className="text-xs text-slate-500 mt-1">
                Try selecting "All Doctors" or resetting the specialty filter.
              </p>
            </div>
          ) : (
            filteredDoctors.map((doc, idx) => {
              const docTokens = dateScopedTokens.filter((t) => t.doctorId === doc.id);
              const serving = docTokens.find((t) => t.queueStatus === 'in_consultation');
              const waiting = docTokens.filter((t) => t.queueStatus === 'waiting');
              const completed = docTokens.filter((t) => t.queueStatus === 'completed');
              const nextInLine = waiting[0];

              // Patient record for serving
              const servingPatient = serving ? patientMap.get(serving.patientId) : null;
              const nextPatient = nextInLine ? patientMap.get(nextInLine.patientId) : null;

              // Doctor Room Number
              const roomNo = doc.department === 'Pediatrics' ? 'Room 102' : 'Room 105';

              return (
                <div
                  key={`${doc.id}-${idx}`}
                  className="bg-white border border-slate-200 rounded-2xl shadow-sm hover:shadow-md transition-all flex flex-col justify-between overflow-hidden"
                >
                  {/* Doctor Suite Header */}
                  <div className="p-5 border-b border-slate-100 bg-slate-50/50">
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-teal-600 text-white flex items-center justify-center font-bold text-sm shadow-xs">
                          {doc.name
                            .split(' ')
                            .filter(Boolean)
                            .slice(0, 2)
                            .map((p) => p[0])
                            .join('')}
                        </div>
                        <div>
                          <h4 className="font-extrabold text-slate-900 text-sm">{doc.name}</h4>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-xs text-teal-700 font-semibold">
                              {doc.specialty || doc.department || 'Consultant'}
                            </span>
                            <span className="text-slate-300">•</span>
                            <span className="text-[11px] font-mono font-bold text-slate-500">
                              {roomNo}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Doctor Status Badge */}
                      {serving ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-200">
                          <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                          Consulting
                        </span>
                      ) : waiting.length > 0 ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-teal-100 text-teal-900 border border-teal-200">
                          <span className="w-2 h-2 rounded-full bg-teal-500" />
                          Ready
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-slate-100 text-slate-500">
                          Idle
                        </span>
                      )}
                    </div>

                    {/* Room Quick Stats Strip */}
                    <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-slate-200/60 text-center">
                      <div className="bg-white p-2 rounded-xl border border-slate-100">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">
                          Waiting
                        </span>
                        <span className="text-base font-black font-mono text-teal-800">
                          {waiting.length}
                        </span>
                      </div>
                      <div className="bg-white p-2 rounded-xl border border-slate-100">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">
                          Done
                        </span>
                        <span className="text-base font-black font-mono text-emerald-800">
                          {completed.length}
                        </span>
                      </div>
                      <div className="bg-white p-2 rounded-xl border border-slate-100">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">
                          Total
                        </span>
                        <span className="text-base font-black font-mono text-slate-700">
                          {docTokens.length}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Room Content */}
                  <div className="p-5 space-y-4 flex-1">
                    {/* Active In-Consultation Box */}
                    {serving ? (
                      <div className="bg-gradient-to-br from-amber-50 to-orange-50 border-2 border-amber-300 rounded-2xl p-4 relative overflow-hidden shadow-xs">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[10px] font-black tracking-wider uppercase text-amber-900 bg-amber-200/80 px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-600 animate-ping" />
                            Inside Consultation Room
                          </span>
                          <span className="text-[10px] font-mono font-bold text-amber-800 flex items-center gap-1">
                            <Timer className="w-3 h-3" />
                            Wait: {getWaitDuration(serving.createdAt)}
                          </span>
                        </div>

                        <div className="flex items-baseline justify-between">
                          <div>
                            <span className="text-2xl font-black font-mono text-amber-950 tracking-wide block">
                              {serving.tokenNumber}
                            </span>
                            <span className="text-sm font-black text-slate-900 mt-0.5 block">
                              {serving.patientName}
                            </span>
                          </div>

                          <span className="text-xs font-bold text-emerald-800 bg-emerald-100 px-2 py-1 rounded-lg border border-emerald-200">
                            Rs. {serving.netFee} Paid
                          </span>
                        </div>

                        {/* Patient info details */}
                        <div className="mt-2.5 pt-2 border-t border-amber-200/60 flex flex-wrap items-center gap-2 text-xs text-amber-950">
                          {servingPatient?.mrNumber && (
                            <span className="font-mono bg-white/70 px-1.5 py-0.5 rounded text-[11px] font-bold">
                              {servingPatient.mrNumber}
                            </span>
                          )}
                          {servingPatient?.gender && (
                            <span className="text-slate-600 font-medium">
                              {servingPatient.gender}
                              {servingPatient.age ? `, ${servingPatient.age} Y` : ''}
                            </span>
                          )}
                          {serving.patientPhone && (
                            <span className="text-slate-500 font-mono text-[11px] flex items-center gap-1">
                              <Phone className="w-3 h-3" />
                              {serving.patientPhone}
                            </span>
                          )}
                        </div>

                        {/* Direct Consultation Actions */}
                        <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-amber-200">
                          <button
                            onClick={() => handleAnnounceToken(serving)}
                            className="flex items-center justify-center gap-1 py-1.5 px-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold transition-all shadow-xs"
                            title="Play audio chime announcement for this patient"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>Recall</span>
                          </button>

                          <button
                            onClick={() => handleUpdateStatus(serving.id, 'completed')}
                            className="flex items-center justify-center gap-1 py-1.5 px-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs"
                            title="Mark consultation as completed"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Complete</span>
                          </button>

                          <button
                            onClick={() => handleCallNext(doc.id)}
                            className="flex items-center justify-center gap-1 py-1.5 px-2 bg-slate-900 hover:bg-black text-white rounded-xl text-xs font-bold transition-all shadow-xs"
                            title="Complete current and call next waiting patient"
                          >
                            <ArrowRight className="w-3.5 h-3.5" />
                            <span>Call Next</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-slate-50 border border-dashed border-slate-300 rounded-2xl p-4 text-center">
                        <p className="text-xs text-slate-500 font-medium">
                          No patient currently inside consultation room.
                        </p>
                        {waiting.length > 0 ? (
                          <button
                            onClick={() => handleCallNext(doc.id)}
                            className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            Call First Patient ({waiting[0].tokenNumber})
                          </button>
                        ) : (
                          <p className="text-[11px] text-slate-400 italic mt-1">Queue is clear.</p>
                        )}
                      </div>
                    )}

                    {/* Next in Line Preview */}
                    {nextInLine && !serving && (
                      <div className="p-3 bg-teal-50 border border-teal-200 rounded-xl flex items-center justify-between">
                        <div>
                          <span className="text-[10px] font-bold text-teal-800 uppercase block">
                            Up Next
                          </span>
                          <span className="text-xs font-black text-teal-950">
                            {nextInLine.tokenNumber} — {nextInLine.patientName}
                          </span>
                        </div>
                        <button
                          onClick={() => handleUpdateStatus(nextInLine.id, 'in_consultation')}
                          className="px-2.5 py-1 bg-teal-600 text-white rounded-lg text-xs font-bold hover:bg-teal-700"
                        >
                          Admit Room
                        </button>
                      </div>
                    )}

                    {/* Waiting Queue List */}
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                          Waiting Queue ({waiting.length})
                        </span>
                        {waiting.length > 0 && (
                          <span className="text-[10px] text-slate-400 font-mono">
                            Est. ~{waiting.length * 10}m total
                          </span>
                        )}
                      </div>

                      {waiting.length === 0 ? (
                        <p className="text-xs text-slate-400 italic py-2">No patients waiting in queue.</p>
                      ) : (
                        <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                          {waiting.map((token, qIdx) => {
                            const pData = patientMap.get(token.patientId);
                            return (
                              <div
                                key={token.id}
                                className="p-2.5 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200/80 transition-all flex items-center justify-between gap-2 text-xs"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-[10px]">
                                    {qIdx + 1}
                                  </span>
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5">
                                      <span className="font-mono font-bold text-slate-900">
                                        {token.tokenNumber}
                                      </span>
                                      <span className="text-slate-300">•</span>
                                      <span className="font-bold text-slate-800 truncate">
                                        {token.patientName}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-2 text-[10px] text-slate-500">
                                      <span>Wait: {getWaitDuration(token.createdAt)}</span>
                                      {pData?.age && <span>Age: {pData.age}</span>}
                                    </div>
                                  </div>
                                </div>

                                {/* Actions for Waiting Token */}
                                <div className="flex items-center gap-1 flex-shrink-0">
                                  <button
                                    onClick={() => handleAnnounceToken(token)}
                                    className="p-1 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded"
                                    title="Play chime announcement"
                                  >
                                    <Volume2 className="w-3.5 h-3.5" />
                                  </button>

                                  <button
                                    onClick={() => handleUpdateStatus(token.id, 'in_consultation')}
                                    className="px-2 py-0.5 bg-teal-100 hover:bg-teal-200 text-teal-900 rounded font-bold text-[10px]"
                                    title="Call into consultation room directly"
                                  >
                                    Call In
                                  </button>

                                  <button
                                    onClick={() => {
                                      setTransferToken(token);
                                      setTransferTargetDoctorId('');
                                    }}
                                    className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded"
                                    title="Transfer token to another doctor"
                                  >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Card Footer: Issue New Token shortcut */}
                  <div className="p-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[11px] text-slate-500 font-medium">
                      Consultation Fee: Rs. {doc.department === 'Pediatrics' ? '2,000' : '2,500'}
                    </span>
                    {onIssueTokenForDoctor && (
                      <button
                        onClick={() => onIssueTokenForDoctor(doc.id)}
                        className="text-xs font-bold text-teal-700 hover:text-teal-900 hover:underline"
                      >
                        + Issue Token
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* VIEW 2: Master Real-Time Queue Table */}
      {activeView === 'master_table' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="font-extrabold text-slate-900 text-sm">
                Master OPD Token Register ({filteredMasterTokens.length} Tokens)
              </h4>
              <p className="text-xs text-slate-500">
                Full live audit of all consultation tokens with direct status dispatch
              </p>
            </div>
            <span className="text-xs font-mono font-bold bg-white px-3 py-1 rounded-lg border border-slate-200 text-slate-700">
              {filteredMasterTokens.filter((t) => t.queueStatus === 'waiting').length} Waiting •{' '}
              {filteredMasterTokens.filter((t) => t.queueStatus === 'in_consultation').length} Active
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100/70 text-slate-600 font-bold uppercase text-[10px] tracking-wider border-b">
                <tr>
                  <th className="py-3 px-4">Token #</th>
                  <th className="py-3 px-4">Patient Information</th>
                  <th className="py-3 px-4">Doctor & Department</th>
                  <th className="py-3 px-4">Room</th>
                  <th className="py-3 px-4">Wait Time</th>
                  <th className="py-3 px-4">Fee Status</th>
                  <th className="py-3 px-4">Current Status</th>
                  <th className="py-3 px-4 text-right">Quick Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMasterTokens.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      No tokens found matching the selected filters.
                    </td>
                  </tr>
                ) : (
                  filteredMasterTokens.map((token) => {
                    const patient = patientMap.get(token.patientId);

                    return (
                      <tr key={token.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4 font-mono font-black text-slate-900 text-sm">
                          {token.tokenNumber}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900">{token.patientName}</div>
                          <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                            {patient?.mrNumber && (
                              <span className="font-mono bg-slate-100 px-1 py-0.2 rounded font-semibold">
                                {patient.mrNumber}
                              </span>
                            )}
                            {token.patientPhone && <span>{token.patientPhone}</span>}
                            {patient?.age && <span>({patient.age} Y)</span>}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-800">{token.doctorName}</div>
                          <div className="text-[11px] text-teal-700">{token.department}</div>
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-600 font-semibold">
                          {token.roomNo || 'Room 102'}
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-600">
                          {token.queueStatus === 'completed' ? (
                            <span className="text-emerald-700 text-[11px]">Completed</span>
                          ) : (
                            <span className="text-amber-800 font-bold">
                              {getWaitDuration(token.createdAt)}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-bold text-slate-900">Rs. {token.netFee}</span>
                          <span className="block text-[10px] text-emerald-600 font-semibold">
                            {token.isPaid ? 'Paid' : 'Unpaid'}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <select
                            aria-label={`Status for token ${token.tokenNumber}`}
                            value={token.queueStatus}
                            onChange={(e) =>
                              handleUpdateStatus(token.id, e.target.value as Token['queueStatus'])
                            }
                            className={`text-xs font-bold px-2 py-1 rounded-lg border outline-none cursor-pointer ${
                              token.queueStatus === 'in_consultation'
                                ? 'bg-amber-100 text-amber-900 border-amber-300'
                                : token.queueStatus === 'waiting'
                                ? 'bg-teal-50 text-teal-900 border-teal-200'
                                : token.queueStatus === 'completed'
                                ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                                : 'bg-slate-100 text-slate-600 border-slate-300'
                            }`}
                          >
                            <option value="waiting">Waiting</option>
                            <option value="in_consultation">In Consultation</option>
                            <option value="completed">Completed</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleAnnounceToken(token)}
                              className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                              title="Announce token over speakers"
                            >
                              <Volume2 className="w-4 h-4" />
                            </button>

                            {onPrintToken && (
                              <button
                                onClick={() => onPrintToken(token)}
                                className="p-1.5 text-slate-500 hover:text-teal-700 hover:bg-teal-50 rounded-lg transition-colors"
                                title="Print thermal token receipt"
                              >
                                <Printer className="w-4 h-4" />
                              </button>
                            )}

                            <button
                              onClick={() => {
                                setTransferToken(token);
                                setTransferTargetDoctorId('');
                              }}
                              className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                              title="Reassign to another doctor"
                            >
                              <RotateCcw className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 3: Analytics & Queue Load */}
      {activeView === 'analytics' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
            <h4 className="font-extrabold text-slate-900 text-sm">
              Department Queue Load Distribution
            </h4>
            <div className="space-y-3">
              {departmentsList.map((dept) => {
                const count = dateScopedTokens.filter((t) => t.department === dept).length;
                const percentage =
                  metrics.totalToday > 0 ? Math.round((count / metrics.totalToday) * 100) : 0;
                return (
                  <div key={dept} className="space-y-1">
                    <div className="flex justify-between text-xs font-bold text-slate-700">
                      <span>{dept}</span>
                      <span className="font-mono text-slate-500">
                        {count} Tokens ({percentage}%)
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-teal-600 rounded-full transition-all"
                        style={{ width: `${Math.max(4, percentage)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
            <h4 className="font-extrabold text-slate-900 text-sm">Doctor Consultation Throughput</h4>
            <div className="space-y-3">
              {doctors.map((doc) => {
                const docTokens = dateScopedTokens.filter((t) => t.doctorId === doc.id);
                const done = docTokens.filter((t) => t.queueStatus === 'completed').length;
                const waiting = docTokens.filter((t) => t.queueStatus === 'waiting').length;
                const total = docTokens.length;

                return (
                  <div
                    key={doc.id}
                    className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-bold text-slate-900 block">{doc.name}</span>
                      <span className="text-[11px] text-teal-700">{doc.department || doc.specialty}</span>
                    </div>
                    <div className="flex items-center gap-3 font-mono">
                      <span className="text-emerald-700 font-bold">{done} Completed</span>
                      <span className="text-slate-300">•</span>
                      <span className="text-amber-800 font-bold">{waiting} Waiting</span>
                      <span className="text-slate-300">•</span>
                      <span className="text-slate-600 font-bold">{total} Total</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Transfer Doctor Modal */}
      {transferToken && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-slate-200 space-y-4 animate-scaleUp">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="font-extrabold text-slate-900 text-base">
                Transfer Patient Token
              </h3>
              <button
                onClick={() => setTransferToken(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs space-y-1">
              <div>
                <span className="text-slate-400">Token Number:</span>{' '}
                <span className="font-mono font-bold text-slate-800">{transferToken.tokenNumber}</span>
              </div>
              <div>
                <span className="text-slate-400">Patient:</span>{' '}
                <span className="font-bold text-slate-800">{transferToken.patientName}</span>
              </div>
              <div>
                <span className="text-slate-400">Current Doctor:</span>{' '}
                <span className="font-medium text-slate-700">{transferToken.doctorName}</span>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Select Destination Doctor / Suite
              </label>
              <select
                aria-label="Destination Doctor"
                value={transferTargetDoctorId}
                onChange={(e) => setTransferTargetDoctorId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="">-- Choose New Doctor --</option>
                {doctors
                  .filter((d) => d.id !== transferToken.doctorId)
                  .map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.department || d.specialty || 'OPD'})
                    </option>
                  ))}
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <button
                type="button"
                onClick={() => setTransferToken(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!transferTargetDoctorId}
                onClick={handleConfirmTransfer}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-teal-600 text-white hover:bg-teal-700 disabled:opacity-50"
              >
                Confirm Transfer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
