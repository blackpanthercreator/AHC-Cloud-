import React, { useState, useEffect } from 'react';
import { StaffUser, Token, Patient, Prescription, PrescribedMedicine, Vitals } from '../../types';
import { store } from '../../services/store';
import { AttendanceWidget } from '../common/AttendanceWidget';
import { PrintModal } from '../common/PrintModal';
import { MedicalRecordPrintModal } from '../common/MedicalRecordPrintModal';
import { VoiceInputButton } from '../common/VoiceInputButton';
import {
  Stethoscope,
  UserCheck,
  Clock,
  Plus,
  Trash2,
  Printer,
  FileText,
  Activity,
  History,
  CheckCircle2,
  FlaskConical,
  ChevronRight,
  AlertCircle,
  Sparkles,
  Bot,
  LogOut,
} from 'lucide-react';

interface DoctorDashboardProps {
  currentUser: StaffUser;
  onLogout?: () => void;
}

export const DoctorDashboard: React.FC<DoctorDashboardProps> = ({ currentUser, onLogout }) => {
  const [tokens, setTokens] = useState<Token[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedToken, setSelectedToken] = useState<Token | null>(null);
  const [activePatient, setActivePatient] = useState<Patient | null>(null);
  const [patientHistory, setPatientHistory] = useState<Prescription[]>([]);

  const [createdPrescription, setCreatedPrescription] = useState<Prescription | null>(null);
  const [isMedicalRecordPrintOpen, setIsMedicalRecordPrintOpen] = useState(false);

  // Prescription Form State
  const [vitals, setVitals] = useState<Vitals>({
    bp: '120/80',
    pulse: 78,
    temp: 98.6,
    weight: 70,
    spo2: 98,
  });

  const [chiefComplaints, setChiefComplaints] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [labOrdersText, setLabOrdersText] = useState('');

  const [medicines, setMedicines] = useState<PrescribedMedicine[]>([
    {
      id: 'MED-1',
      name: 'Tab. Paracetamol 500mg',
      dosage: '1 tablet',
      frequency: '1-1-1 (Every 8 hours)',
      duration: '5 Days',
      instructions: 'Take after meals',
    },
  ]);

  useEffect(() => {
    const syncData = () => {
      const allTokens = store.getTokens();
      // Filter active tokens assigned to this doctor (e.g., Dr. Farrukh or Dr. Umair)
      const myTokens = allTokens.filter((t) => t.doctorId === currentUser.id);
      setTokens(myTokens);
      setPatients(store.getPatients());
    };

    syncData();
    const unsubscribe = store.subscribe(syncData);
    return () => unsubscribe();
  }, [currentUser.id]);

  // Auto select active token if none selected
  useEffect(() => {
    if (!selectedToken && tokens.length > 0) {
      const waiting = tokens.find((t) => t.queueStatus === 'in_consultation' || t.queueStatus === 'waiting');
      if (waiting) {
        setSelectedToken(waiting);
        const patient = patients.find((p) => p.id === waiting.patientId) || null;
        setActivePatient(patient);
        if (patient) {
          const history = store.getPrescriptions().filter((p) => p.patientId === patient.id);
          setPatientHistory(history);
        }
      }
    }
  }, [tokens, selectedToken, patients]);

  const handleCallPatient = (token: Token) => {
    setSelectedToken(token);
    // Update token status to in_consultation
    store.updateTokenStatus(token.id, 'in_consultation');

    const patient = patients.find((p) => p.id === token.patientId) || null;
    setActivePatient(patient);

    if (patient) {
      const history = store.getPrescriptions().filter((p) => p.patientId === patient.id);
      setPatientHistory(history);
    }
  };

  const handleCallNextPatient = () => {
    const waiting = tokens.filter((t) => t.queueStatus === 'waiting');
    if (waiting.length > 0) {
      const nextToken = waiting[0];
      handleCallPatient(nextToken);
      store.addToast(
        'Calling Patient',
        `Token ${nextToken.tokenNumber} (${nextToken.patientName}) called to ${currentUser.name}'s room.`,
        'info',
        'Doctor'
      );
    } else {
      store.addToast(
        'Queue Empty',
        'There are no waiting patients in your queue right now.',
        'warning',
        'Doctor'
      );
    }
  };

  const [activeTab, setActiveTab] = useState<'consultation' | 'history'>('consultation');

  const handleAddMedicine = () => {
    setMedicines([
      ...medicines,
      {
        id: `MED-${Date.now()}`,
        name: '',
        dosage: '1 tablet',
        frequency: '1-0-1 (Morning & Night)',
        duration: '5 Days',
        instructions: 'Take after meals',
      },
    ]);
  };

  // Quick preset helper functions
  const handleSetFollowUpDays = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    setFollowUpDate(d.toISOString().split('T')[0]);
  };

  const handleQuickAddMedicine = (medName: string, defaultFreq = '1-0-1 (Morning & Night)') => {
    // Check if empty slot exists or append new
    const hasEmpty = medicines.some((m) => !m.name.trim());
    if (hasEmpty) {
      setMedicines(
        medicines.map((m) => (!m.name.trim() ? { ...m, name: medName, frequency: defaultFreq } : m))
      );
    } else {
      setMedicines([
        ...medicines,
        {
          id: `MED-${Date.now()}`,
          name: medName,
          dosage: '1 tablet',
          frequency: defaultFreq,
          duration: '5 Days',
          instructions: 'Take after meals',
        },
      ]);
    }
  };

  const handleRemoveMedicine = (id: string) => {
    setMedicines(medicines.filter((m) => m.id !== id));
  };

  const handleUpdateMedicine = (id: string, field: keyof PrescribedMedicine, value: string) => {
    setMedicines(
      medicines.map((m) => (m.id === id ? { ...m, [field]: value } : m))
    );
  };

  const handleSavePrescription = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedToken || !activePatient) return;

    const labOrdersList = labOrdersText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const newRx = store.savePrescription({
      tokenId: selectedToken.id,
      patientId: activePatient.id,
      patientName: activePatient.name,
      doctorId: currentUser.id,
      doctorName: currentUser.name,
      doctorSpecialty: currentUser.specialty || currentUser.department || 'Specialist Consultant',
      date: new Date().toLocaleDateString('en-CA'),
      chiefComplaints,
      diagnosis,
      vitals,
      medicines,
      specialInstructions,
      followUpDate,
      labOrders: labOrdersList,
    });

    setCreatedPrescription(newRx);

    // Notify Receptionist Desk
    store.addToast(
      'Medical Record & Rx Sent to Reception',
      `Prescription ${newRx.id} for ${newRx.patientName} is dispatched to Reception Desk for printing & patient hand-off.`,
      'success',
      'Reception & Admin'
    );

    // Reset form
    setChiefComplaints('');
    setDiagnosis('');
    setSpecialInstructions('');
    setFollowUpDate('');
    setLabOrdersText('');
  };

  const waitingTokens = tokens.filter((t) => t.queueStatus === 'waiting');
  const inConsultation = tokens.find((t) => t.queueStatus === 'in_consultation');

  return (
    <div className="space-y-6">
      <AttendanceWidget currentUser={currentUser} />

      {/* Doctor Header Banner */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-3.5 sm:gap-4">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200/80 dark:border-teal-800 flex items-center justify-center font-bold text-lg shrink-0">
            <Stethoscope className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">{currentUser.name}</h2>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              {currentUser.specialty || currentUser.department} · Specialist OPD Clinic
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs w-full md:w-auto">
          <div className="bg-sky-50/80 dark:bg-sky-950/50 border border-sky-200/80 dark:border-sky-800/70 px-3.5 py-2 rounded-xl flex-1 sm:flex-none">
            <span className="text-[10px] text-sky-700 dark:text-sky-300 block font-semibold uppercase tracking-wider">Waiting Queue</span>
            <strong className="text-sky-900 dark:text-sky-100 text-sm font-bold tabular-nums">{waitingTokens.length} Patients</strong>
          </div>
          <div className="bg-emerald-50/80 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-800/70 px-3.5 py-2 rounded-xl flex-1 sm:flex-none">
            <span className="text-[10px] text-emerald-700 dark:text-emerald-300 block font-semibold uppercase tracking-wider">Completed</span>
            <strong className="text-emerald-900 dark:text-emerald-100 text-sm font-bold tabular-nums">
              {tokens.filter((t) => t.queueStatus === 'completed').length} Seen
            </strong>
          </div>
          <button
            onClick={handleCallNextPatient}
            className="flex items-center justify-center gap-2 bg-teal-700 hover:bg-teal-600 text-white font-semibold text-xs px-4 py-2.5 rounded-xl transition-all duration-150 shadow-xs shrink-0 active:scale-95 cursor-pointer w-full sm:w-auto tabular-nums"
          >
            <UserCheck className="w-4 h-4" />
            Call Next Patient ({waitingTokens.length})
          </button>
          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="flex items-center justify-center gap-1.5 bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 text-xs font-semibold px-3.5 py-2.5 rounded-xl border border-rose-200 dark:border-rose-800 transition-colors w-full sm:w-auto cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log Out</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left Side: Active Queue */}
        <div className="lg:col-span-1 bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
          <h3 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider border-b pb-2 flex items-center justify-between">
            <span>Today's Patient Queue</span>
            <span className="bg-teal-100 text-teal-900 text-[10px] font-bold px-2 py-0.5 rounded-full">
              {tokens.length}
            </span>
          </h3>

          <div className="space-y-3 max-h-[260px] lg:max-h-[600px] overflow-y-auto pr-1">
            {tokens.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No patients assigned today.</p>
            ) : (
              tokens.map((token, idx) => {
                const isSelected = selectedToken?.id === token.id;
                const isConsulting = token.queueStatus === 'in_consultation';

                return (
                  <div
                    key={`${token.id}-${idx}`}
                    onClick={() => handleCallPatient(token)}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-teal-900 text-white border-teal-800 shadow-md'
                        : isConsulting
                        ? 'bg-amber-50 border-amber-300 text-slate-900'
                        : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className={`font-mono font-black text-sm ${isSelected ? 'text-teal-300' : 'text-teal-800'}`}>
                        {token.tokenNumber}
                      </span>
                      <span
                        className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded ${
                          token.queueStatus === 'completed'
                            ? 'bg-emerald-100 text-emerald-800'
                            : isConsulting
                            ? 'bg-amber-200 text-amber-900 font-extrabold'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {token.queueStatus.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="font-bold text-xs">{token.patientName}</p>
                    <p className={`text-[11px] ${isSelected ? 'text-teal-200' : 'text-slate-500'}`}>
                      Phone: {token.patientPhone}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Side: Consultation Workspace */}
        <div className="lg:col-span-3 space-y-6">
          {activePatient ? (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              {/* Patient Profile Bar */}
              <div className="bg-slate-900 text-white p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-extrabold">{activePatient.name}</h3>
                    <span className="font-mono text-xs text-teal-400 bg-slate-800 px-2.5 py-0.5 rounded border border-slate-700">
                      {activePatient.id}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1">
                    Gender: {activePatient.gender} • Age: {activePatient.age ? `${activePatient.age} Yrs` : activePatient.dob || 'N/A'} • Blood: <strong className="text-rose-400 font-mono">{activePatient.bloodGroup}</strong>
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="bg-rose-950/80 text-rose-300 border border-rose-800 px-3 py-1 rounded-lg">
                    Allergies: {activePatient.allergies || 'None'}
                  </span>
                  <span className="bg-slate-800 text-slate-200 border border-slate-700 px-3 py-1 rounded-lg">
                    History: {activePatient.medicalConditions || 'Clear'}
                  </span>
                </div>
              </div>

              {/* Tab Navigation: Consultation vs History */}
              <div className="bg-slate-100 border-b border-slate-200 px-3 sm:px-6 py-2.5 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar w-full xl:w-auto">
                  <button
                    onClick={() => setActiveTab('consultation')}
                    className={`flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                      activeTab === 'consultation'
                        ? 'bg-sky-600 text-white shadow-xs'
                        : 'text-slate-600 hover:bg-slate-200/60'
                    }`}
                  >
                    <FileText className="w-4 h-4" />
                    Write Prescription & Clinical Record
                  </button>
                  <button
                    onClick={() => setActiveTab('history')}
                    className={`flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                      activeTab === 'history'
                        ? 'bg-sky-600 text-white shadow-xs'
                        : 'text-slate-600 hover:bg-slate-200/60'
                    }`}
                  >
                    <History className="w-4 h-4" />
                    Medical History & Past Rx ({patientHistory.length})
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const prompt = activePatient
                        ? `Clinical Consultation Review for ${activePatient.name} (${activePatient.gender}, ${activePatient.age}y):
Vitals: BP ${vitals.bp}, Pulse ${vitals.pulse} bpm, Temp ${vitals.temp}°F, SpO2 ${vitals.spo2}%.
Chief Complaints: "${chiefComplaints || 'Pending'}"
Current Prescriptions/Diagnosis: "${diagnosis || 'Under evaluation'}"
Please provide clinical differential diagnoses, red-flag symptoms, and evidence-based treatment suggestions.`
                        : 'Review clinical symptoms and recommend evidence-based differential diagnosis.';
                      
                      window.dispatchEvent(
                        new CustomEvent('ahc_open_gemini_chat', {
                          detail: {
                            role: 'clinical_consult',
                            prompt,
                          },
                        })
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-teal-50 to-emerald-50 hover:from-teal-100 hover:to-emerald-100 text-teal-800 border border-teal-300 rounded-xl text-xs font-bold transition-all shadow-2xs cursor-pointer group whitespace-nowrap"
                    title="Open Gemini AI Clinical Consult with current patient case"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-teal-600 group-hover:rotate-12 transition-transform" />
                    <span>Gemini AI Consult</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsMedicalRecordPrintOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-300 rounded-xl text-xs font-bold transition-all shadow-2xs cursor-pointer whitespace-nowrap"
                    title="Print standard A4 Medical Record dossier for this patient"
                  >
                    <Printer className="w-3.5 h-3.5 text-rose-600" />
                    <span>Print A4 Record</span>
                  </button>

                  <div className="text-[11px] font-mono text-slate-500 hidden sm:block">
                    Doctor: <strong className="text-slate-800">{currentUser.name}</strong>
                  </div>
                </div>
              </div>

              {/* Tab 1: Active Consultation Form */}
              {activeTab === 'consultation' && (
                <div className="p-4 sm:p-6 space-y-6">
                  {/* Vitals Bar Input */}
                  <div className="bg-sky-50/80 border border-sky-200 p-4 rounded-xl">
                    <span className="text-[10px] font-bold text-sky-900 uppercase tracking-wider block mb-2 flex items-center gap-1.5">
                      <Activity className="w-3.5 h-3.5 text-sky-600" /> Record Patient Vitals
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500">BP (mmHg)</label>
                        <input
                          type="text"
                          value={vitals.bp}
                          onChange={(e) => setVitals({ ...vitals, bp: e.target.value })}
                          className="w-full bg-white border border-sky-300 rounded-lg px-2.5 py-1.5 font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500">Pulse (bpm)</label>
                        <input
                          type="number"
                          value={vitals.pulse}
                          onChange={(e) => setVitals({ ...vitals, pulse: Number(e.target.value) })}
                          className="w-full bg-white border border-sky-300 rounded-lg px-2.5 py-1.5 font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500">Temp (°F)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={vitals.temp}
                          onChange={(e) => setVitals({ ...vitals, temp: Number(e.target.value) })}
                          className="w-full bg-white border border-sky-300 rounded-lg px-2.5 py-1.5 font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500">Weight (kg)</label>
                        <input
                          type="number"
                          value={vitals.weight}
                          onChange={(e) => setVitals({ ...vitals, weight: Number(e.target.value) })}
                          className="w-full bg-white border border-sky-300 rounded-lg px-2.5 py-1.5 font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500">SpO2 (%)</label>
                        <input
                          type="number"
                          value={vitals.spo2}
                          onChange={(e) => setVitals({ ...vitals, spo2: Number(e.target.value) })}
                          className="w-full bg-white border border-sky-300 rounded-lg px-2.5 py-1.5 font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                        />
                      </div>
                    </div>
                  </div>

                  <form onSubmit={handleSavePrescription} className="space-y-6">
                    {/* Clinical Assessment */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-xs font-bold text-slate-700 uppercase">
                            Chief Complaints & History *
                          </label>
                          <VoiceInputButton
                            onTranscript={(text) => setChiefComplaints(text)}
                            currentValue={chiefComplaints}
                            size="xs"
                            label="Voice Dictate"
                          />
                        </div>
                        <textarea
                          required
                          rows={3}
                          placeholder="e.g. High grade fever (102°F) for 2 days, severe sore throat, body aches"
                          value={chiefComplaints}
                          onChange={(e) => setChiefComplaints(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-xs font-bold text-slate-700 uppercase">
                            Clinical Diagnosis & Notes *
                          </label>
                          <VoiceInputButton
                            onTranscript={(text) => setDiagnosis(text)}
                            currentValue={diagnosis}
                            size="xs"
                            label="Voice Dictate"
                          />
                        </div>
                        <textarea
                          required
                          rows={3}
                          placeholder="e.g. Acute Bacterial Pharyngitis / Upper Respiratory Tract Infection"
                          value={diagnosis}
                          onChange={(e) => setDiagnosis(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                        />
                      </div>
                    </div>

                    {/* Prescribed Medicines Generator */}
                    <div className="space-y-3 bg-slate-50 border border-slate-200 p-4 rounded-2xl">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
                        <div>
                          <h4 className="font-extrabold text-xs text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                            <FileText className="w-4 h-4 text-sky-600" /> Prescribed Medications (Rx)
                          </h4>
                          <p className="text-[11px] text-slate-500">
                            Add drugs with specific dosages, frequencies, and duration instructions.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={handleAddMedicine}
                          className="inline-flex items-center gap-1.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold px-3.5 py-1.5 rounded-lg transition-colors shadow-xs"
                        >
                          <Plus className="w-4 h-4" /> Add Medication
                        </button>
                      </div>

                      {/* Quick-Pick Popular Drug Chips */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-1">
                          Quick Pick:
                        </span>
                        {[
                          { name: 'Tab. Paracetamol 500mg', freq: '1-1-1 (TDS)' },
                          { name: 'Cap. Amoxicillin 500mg', freq: '1-0-1 (BD)' },
                          { name: 'Tab. Omeprazole 20mg', freq: '1-0-0 (Before Food)' },
                          { name: 'Tab. Ciprofloxacin 500mg', freq: '1-0-1 (BD)' },
                          { name: 'Tab. Ibuprofen 400mg', freq: '1-0-1 (After Food)' },
                          { name: 'Tab. Cetirizine 10mg', freq: '0-0-1 (Night)' },
                          { name: 'Syr. Augmentin 156mg', freq: '1 tsp BD' },
                        ].map((item, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleQuickAddMedicine(item.name, item.freq)}
                            className="bg-white border border-slate-200 hover:border-sky-400 hover:bg-sky-50 text-slate-700 hover:text-sky-900 text-[10px] font-semibold px-2 py-1 rounded-md transition-all shadow-2xs"
                          >
                            + {item.name}
                          </button>
                        ))}
                      </div>

                      {/* Medicines List */}
                      <div className="space-y-2.5 pt-2">
                        {medicines.map((med, idx) => (
                          <div
                            key={`${med.id || 'med'}-${idx}`}
                            className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs items-center"
                          >
                            <div className="sm:col-span-4">
                              <div className="flex items-center justify-between mb-0.5 sm:mb-0">
                                <label className="block text-[10px] font-semibold text-slate-400 sm:hidden">
                                  Drug Name & Strength
                                </label>
                                <VoiceInputButton
                                  onTranscript={(text) => handleUpdateMedicine(med.id, 'name', text)}
                                  currentValue={med.name}
                                  size="xs"
                                  label="Mic"
                                />
                              </div>
                              <input
                                type="text"
                                required
                                placeholder="Drug Name (e.g. Tab. Paracetamol 500mg)"
                                value={med.name}
                                onChange={(e) => handleUpdateMedicine(med.id, 'name', e.target.value)}
                                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-sky-500"
                              />
                            </div>

                            <div className="sm:col-span-2">
                              <label className="block text-[10px] font-semibold text-slate-400 sm:hidden">
                                Dosage
                              </label>
                              <input
                                type="text"
                                placeholder="Dosage (1 tab)"
                                value={med.dosage}
                                onChange={(e) => handleUpdateMedicine(med.id, 'dosage', e.target.value)}
                                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-sky-500"
                              />
                            </div>

                            <div className="sm:col-span-3">
                              <label className="block text-[10px] font-semibold text-slate-400 sm:hidden">
                                Frequency
                              </label>
                              <input
                                type="text"
                                placeholder="Frequency (1-0-1 BD)"
                                value={med.frequency}
                                onChange={(e) => handleUpdateMedicine(med.id, 'frequency', e.target.value)}
                                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-semibold text-sky-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-sky-500"
                              />
                            </div>

                            <div className="sm:col-span-2">
                              <label className="block text-[10px] font-semibold text-slate-400 sm:hidden">
                                Duration
                              </label>
                              <input
                                type="text"
                                placeholder="Duration (5 Days)"
                                value={med.duration}
                                onChange={(e) => handleUpdateMedicine(med.id, 'duration', e.target.value)}
                                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-mono text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-sky-500"
                              />
                            </div>

                            <div className="sm:col-span-1 text-right">
                              <button
                                type="button"
                                onClick={() => handleRemoveMedicine(med.id)}
                                className="text-rose-500 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 p-1.5 rounded-lg transition-colors"
                                title="Remove Drug"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>

                            <div className="sm:col-span-12">
                              <input
                                type="text"
                                placeholder="Instructions (e.g. Take after meals, warm water)"
                                value={med.instructions}
                                onChange={(e) => handleUpdateMedicine(med.id, 'instructions', e.target.value)}
                                className="w-full bg-slate-50/60 border border-slate-200 rounded-lg px-2.5 py-1 text-[11px] text-slate-600 placeholder:text-slate-400"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Lab Investigations & Follow-Up Section */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Lab Orders */}
                      <div className="bg-white border border-slate-200 p-4 rounded-xl space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="block text-xs font-bold text-slate-700 uppercase">
                            <span>Lab Tests & Investigations</span>
                          </label>
                          <VoiceInputButton
                            onTranscript={(text) => setLabOrdersText(text)}
                            currentValue={labOrdersText}
                            size="xs"
                            label="Voice Dictate"
                          />
                        </div>
                        <input
                          type="text"
                          placeholder="e.g. CBC, Serum CRP, Throat Swab Culture, X-Ray Chest"
                          value={labOrdersText}
                          onChange={(e) => setLabOrdersText(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                        />
                        <div className="flex flex-wrap gap-1 pt-1">
                          {['CBC', 'Serum CRP', 'LFT', 'RFT', 'Urine R/E', 'Blood Sugar', 'X-Ray Chest'].map((test, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() =>
                                setLabOrdersText((prev) =>
                                  prev ? `${prev}, ${test}` : test
                                )
                              }
                              className="text-[10px] bg-slate-100 hover:bg-amber-100 hover:text-amber-900 text-slate-600 font-medium px-2 py-0.5 rounded transition-colors"
                            >
                              + {test}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Follow-up Date */}
                      <div className="bg-white border border-slate-200 p-4 rounded-xl space-y-2">
                        <label className="block text-xs font-bold text-slate-700 uppercase flex items-center justify-between">
                          <span>Follow-up Date</span>
                          <span className="text-[10px] font-semibold text-sky-700">Scheduled Visit</span>
                        </label>
                        <input
                          type="date"
                          value={followUpDate}
                          onChange={(e) => setFollowUpDate(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                        />
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          <span className="text-[10px] text-slate-400 self-center mr-1">Preset:</span>
                          <button
                            type="button"
                            onClick={() => handleSetFollowUpDays(3)}
                            className="text-[10px] bg-sky-50 hover:bg-sky-100 text-sky-800 font-semibold px-2 py-1 rounded transition-colors"
                          >
                            +3 Days
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSetFollowUpDays(7)}
                            className="text-[10px] bg-sky-50 hover:bg-sky-100 text-sky-800 font-semibold px-2 py-1 rounded transition-colors"
                          >
                            +1 Week
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSetFollowUpDays(14)}
                            className="text-[10px] bg-sky-50 hover:bg-sky-100 text-sky-800 font-semibold px-2 py-1 rounded transition-colors"
                          >
                            +2 Weeks
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSetFollowUpDays(30)}
                            className="text-[10px] bg-sky-50 hover:bg-sky-100 text-sky-800 font-semibold px-2 py-1 rounded transition-colors"
                          >
                            +1 Month
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Doctor Advice & Special Instructions */}
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs font-bold text-slate-700 uppercase">
                          Doctor's Advice & Special Instructions
                        </label>
                        <VoiceInputButton
                          onTranscript={(text) => setSpecialInstructions(text)}
                          currentValue={specialInstructions}
                          size="xs"
                          label="Voice Dictate"
                        />
                      </div>
                      <input
                        type="text"
                        placeholder="e.g. Drink warm water, steam inhalation twice daily, avoid cold beverages"
                        value={specialInstructions}
                        onChange={(e) => setSpecialInstructions(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                      />
                    </div>

                    {/* Submit Button */}
                    <button
                      type="submit"
                      className="w-full bg-sky-700 hover:bg-sky-800 text-white font-extrabold text-xs py-3.5 rounded-xl uppercase tracking-wider transition-all shadow-md active:scale-98 flex items-center justify-center gap-2"
                    >
                      <Printer className="w-4 h-4" />
                      Save Medical Record & Dispatch to Receptionist Desk
                    </button>
                  </form>
                </div>
              )}

              {/* Tab 2: Patient Medical History */}
              {activeTab === 'history' && (
                <div className="p-4 sm:p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3">
                    <h4 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                      <History className="w-4 h-4 text-sky-600" />
                      Past Consultation Records for {activePatient.name}
                    </h4>
                    <button
                      type="button"
                      onClick={() => setIsMedicalRecordPrintOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-black transition-all shadow-sm cursor-pointer self-start sm:self-auto"
                      title="Open standard A4 medical record view"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print Complete A4 Record</span>
                    </button>
                  </div>

                  {patientHistory.length === 0 ? (
                    <div className="bg-slate-50 rounded-xl p-8 text-center border border-slate-200 text-slate-400">
                      <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      <p className="text-xs italic">No prior medical records found for this patient.</p>
                    </div>
                  ) : (
                    <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
                      {patientHistory.map((rx, idx) => (
                        <div key={`${rx.id}-${idx}`} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-2">
                            <div>
                              <span className="font-mono font-bold text-sky-700 text-xs">{rx.id}</span>
                              <span className="text-[11px] text-slate-500 block">Consultation Date: {rx.date}</span>
                            </div>
                            <span className="bg-sky-100 text-sky-900 text-[10px] font-bold px-2.5 py-1 rounded-full self-start sm:self-auto">
                              Dr. {rx.doctorName} ({rx.doctorSpecialty})
                            </span>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                            <div>
                              <span className="text-[10px] font-bold text-slate-400 uppercase">Diagnosis:</span>
                              <p className="font-semibold text-slate-800">{rx.diagnosis || 'General Checkup'}</p>
                            </div>
                            <div>
                              <span className="text-[10px] font-bold text-slate-400 uppercase">Complaints:</span>
                              <p className="text-slate-600">{rx.chiefComplaints || 'N/A'}</p>
                            </div>
                          </div>

                          {/* Prescribed Drugs */}
                          <div>
                            <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                              Prescribed Medications:
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {rx.medicines.map((m, idx) => (
                                <span
                                  key={idx}
                                  className="bg-white border border-slate-200 text-slate-800 px-2.5 py-1 rounded text-[11px] font-medium"
                                >
                                  💊 <strong>{m.name}</strong> • {m.frequency} ({m.duration})
                                </span>
                              ))}
                            </div>
                          </div>

                          {rx.followUpDate && (
                            <p className="text-xs font-bold text-sky-800">
                              🗓️ Next Follow-Up Date: {rx.followUpDate}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
              <Stethoscope className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="font-bold text-slate-700 text-sm">No Patient Called</h3>
              <p className="text-xs text-slate-400 mt-1">
                Select a waiting patient from the queue list on the left to begin consultation.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Printable Letterhead Modal */}
      {createdPrescription && (
        <PrintModal
          type="prescription"
          data={createdPrescription}
          patientData={activePatient}
          onClose={() => setCreatedPrescription(null)}
        />
      )}
    </div>
  );
};
