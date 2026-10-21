import React, { useEffect, useState } from 'react';
import { Patient, Prescription, LabTestOrder, Token, HomeNursingBooking } from '../../types';
import { store } from '../../services/store';
import { ProfilePhotoModal } from '../common/ProfilePhotoModal';
import { MedicalRecordPrintModal } from '../common/MedicalRecordPrintModal';
import { PrintModal } from '../common/PrintModal';
import {
  FileText,
  FlaskConical,
  Clock,
  Search,
  Calendar,
  Home,
  PlusCircle,
  CheckCircle2,
  AlertCircle,
  MapPin,
  Phone,
  UserCheck,
  Camera,
  Printer,
} from 'lucide-react';

interface PatientHistoryComponentProps {
  patient: Patient;
}

export const PatientHistoryComponent: React.FC<PatientHistoryComponentProps> = ({ patient }) => {
  const [activeTab, setActiveTab] = useState<'prescriptions' | 'labs' | 'tokens' | 'nursing'>('prescriptions');
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [labOrders, setLabOrders] = useState<LabTestOrder[]>([]);
  const [tokens, setTokens] = useState<Token[]>([]);
  const [homeNursing, setHomeNursing] = useState<HomeNursingBooking[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);

  // Print Modals State
  const [isMedicalRecordPrintOpen, setIsMedicalRecordPrintOpen] = useState(false);
  const [selectedPrintPrescription, setSelectedPrintPrescription] = useState<Prescription | null>(null);
  const [selectedPrintLab, setSelectedPrintLab] = useState<LabTestOrder | null>(null);

  // Password / PIN Change State
  const [isChangingPin, setIsChangingPin] = useState(false);
  const [newPinInput, setNewPinInput] = useState(patient.pin);
  const [pinChangeMsg, setPinChangeMsg] = useState('');

  // Home Nursing Booking State
  const [isBookingNursing, setIsBookingNursing] = useState(false);
  const [nursingMsg, setNursingMsg] = useState('');
  const [nursingForm, setNursingForm] = useState({
    serviceType: 'Elderly Care & Health Monitoring',
    address: 'House #, Street Address, City',
    preferredDate: new Date().toISOString().split('T')[0],
    preferredTime: '10:00 AM',
    notes: '',
    fee: 1500,
  });

  const handleCreateHomeNursing = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nursingForm.serviceType || !nursingForm.address.trim()) return;

    store.createHomeNursing({
      patientName: patient.name,
      phone: patient.phone,
      address: nursingForm.address.trim(),
      serviceType: nursingForm.serviceType,
      preferredDate: nursingForm.preferredDate,
      preferredTime: nursingForm.preferredTime,
      fee: nursingForm.fee,
      notes: nursingForm.notes.trim(),
    });

    setNursingMsg('Home nursing service requested successfully! Our team will contact you shortly.');
    setTimeout(() => {
      setIsBookingNursing(false);
      setNursingMsg('');
    }, 1800);
  };

  const handleUpdatePin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPinInput.trim()) return;

    store.updatePatient({
      ...patient,
      pin: newPinInput.trim(),
    });

    setPinChangeMsg('Password / PIN updated successfully!');
    setTimeout(() => {
      setIsChangingPin(false);
      setPinChangeMsg('');
    }, 1500);
  };

  useEffect(() => {
    const fetchData = () => {
      const allRx = store.getPrescriptions().filter((p) => p.patientId === patient.id);
      const allLabs = store.getLabOrders().filter((l) => l.patientId === patient.id);
      const allTokens = store.getTokens().filter((t) => t.patientId === patient.id);
      const allNursing = store.getHomeNursing().filter((h) => h.patientName === patient.name || h.phone === patient.phone);

      setPrescriptions(allRx);
      setLabOrders(allLabs);
      setTokens(allTokens);
      setHomeNursing(allNursing);
    };

    fetchData();
    const unsubscribe = store.subscribe(fetchData);
    return () => unsubscribe();
  }, [patient.id, patient.name, patient.phone]);

  const filteredPrescriptions = prescriptions.filter(
    (p) =>
      p.diagnosis.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.doctorName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredLabs = labOrders.filter(
    (l) =>
      l.testName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.doctorName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Patient Vitals & Medical Profile Card */}
      <div className="bg-gradient-to-r from-teal-900 via-teal-800 to-slate-900 text-white rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-1/4 -translate-y-1/4 w-64 h-64 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative z-10">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsPhotoModalOpen(true)}
              className="relative group cursor-pointer shrink-0"
              title="Click to change profile photo"
            >
              <div className="w-16 h-16 rounded-2xl bg-white/10 backdrop-blur border border-white/20 overflow-hidden flex items-center justify-center font-bold text-xl text-teal-300 shadow-md">
                {patient.photoUrl ? (
                  <img
                    src={patient.photoUrl}
                    alt={patient.name}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  patient.name.charAt(0)
                )}
              </div>
              <div className="absolute inset-0 bg-slate-900/60 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-[10px] font-bold gap-1">
                <Camera className="w-4 h-4" />
              </div>
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black">{patient.name}</h2>
                <span className="bg-teal-500/20 text-teal-300 text-xs px-2.5 py-0.5 rounded-full font-mono border border-teal-500/30">
                  {patient.id}
                </span>
                <button
                  onClick={() => setIsPhotoModalOpen(true)}
                  className="bg-white/10 hover:bg-white/20 text-teal-200 text-[10px] font-bold px-2.5 py-1 rounded-full border border-white/20 flex items-center gap-1 transition-colors"
                >
                  <Camera className="w-3 h-3 text-teal-300" />
                  <span>Update Photo</span>
                </button>
              </div>
              <p className="text-xs text-teal-200/80 mt-1 flex flex-wrap items-center gap-3">
                <span>Phone: {patient.phone}</span>
                <span>•</span>
                <span>Age: {patient.age ? `${patient.age} Yrs` : 'N/A'}</span>
                <span>•</span>
                <span>Gender: {patient.gender}</span>
                <span>•</span>
                <span>Blood Group: <strong className="text-rose-300 font-mono">{patient.bloodGroup}</strong></span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            <div className="bg-white/10 backdrop-blur px-3 py-2 rounded-xl border border-white/10 flex flex-col justify-between">
              <span className="text-[10px] text-teal-200 block uppercase font-bold">Portal Passcode PIN</span>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="font-mono font-bold text-amber-300 text-sm">{patient.pin}</span>
                <button
                  onClick={() => setIsChangingPin(true)}
                  className="bg-amber-400/20 hover:bg-amber-400/30 text-amber-200 text-[10px] font-bold px-2 py-0.5 rounded border border-amber-300/30 transition-colors"
                >
                  Change
                </button>
              </div>
            </div>
            <div className="bg-white/10 backdrop-blur px-3 py-2 rounded-xl border border-white/10">
              <span className="text-[10px] text-teal-200 block uppercase font-bold">Allergies</span>
              <span className="font-semibold text-rose-300">{patient.allergies || 'None Recorded'}</span>
            </div>
            <div className="bg-white/10 backdrop-blur px-3 py-2 rounded-xl border border-white/10">
              <span className="text-[10px] text-teal-200 block uppercase font-bold">Medical History</span>
              <span className="font-semibold text-teal-100">{patient.medicalConditions || 'No Chronic Disease'}</span>
            </div>
            <button
              type="button"
              onClick={() => setIsMedicalRecordPrintOpen(true)}
              className="bg-rose-500 hover:bg-rose-400 text-white font-black px-3.5 py-2 rounded-xl border border-rose-400/40 flex items-center gap-1.5 shadow-md shadow-rose-950/40 transition-all cursor-pointer"
              title="Print official standard A4 medical record dossier"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>A4 Printout</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tabs Header & Filter Search */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-2 sm:pb-0">
          <button
            onClick={() => setActiveTab('prescriptions')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === 'prescriptions'
                ? 'bg-teal-600 text-white shadow-md shadow-teal-600/20'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <FileText className="w-4 h-4" />
            Prescriptions ({prescriptions.length})
          </button>

          <button
            onClick={() => setActiveTab('labs')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === 'labs'
                ? 'bg-teal-600 text-white shadow-md shadow-teal-600/20'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <FlaskConical className="w-4 h-4" />
            Lab Test Reports ({labOrders.length})
          </button>

          <button
            onClick={() => setActiveTab('tokens')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === 'tokens'
                ? 'bg-teal-600 text-white shadow-md shadow-teal-600/20'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Clock className="w-4 h-4" />
            Tokens & Visits ({tokens.length})
          </button>

          <button
            onClick={() => setActiveTab('nursing')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === 'nursing'
                ? 'bg-teal-600 text-white shadow-md shadow-teal-600/20'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Home className="w-4 h-4" />
            Home Nursing ({homeNursing.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setIsMedicalRecordPrintOpen(true)}
            className="bg-rose-600 hover:bg-rose-500 text-white text-xs font-black px-4 py-2 rounded-xl flex items-center gap-2 shadow-md shadow-rose-900/30 transition-all cursor-pointer whitespace-nowrap"
            title="Open Dedicated A4 Medical Record Print View"
          >
            <Printer className="w-4 h-4" />
            <span>Print Medical Record (A4)</span>
          </button>

          <div className="relative flex-1 sm:w-64 min-w-[180px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search records..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
        </div>
      </div>

      {/* Tab Content 1: Historical Prescriptions */}
      {activeTab === 'prescriptions' && (
        <div className="space-y-4">
          {filteredPrescriptions.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
              <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-sm font-bold text-slate-700">No Prescriptions Found</h3>
              <p className="text-xs text-slate-400 mt-1">
                When doctors issue prescriptions during consultation, they will appear here.
              </p>
            </div>
          ) : (
            filteredPrescriptions.map((rx, idx) => (
              <div
                key={`${rx.id}-${idx}`}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4 mb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-teal-700 text-sm">{rx.id}</span>
                      <span className="text-slate-300">•</span>
                      <span className="text-xs text-slate-500 flex items-center gap-1 font-mono">
                        <Calendar className="w-3.5 h-3.5" /> {rx.date}
                      </span>
                    </div>
                    <h3 className="text-base font-extrabold text-slate-900 mt-0.5">
                      {rx.doctorName} <span className="text-xs font-normal text-teal-700">({rx.doctorSpecialty})</span>
                    </h3>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedPrintPrescription(rx)}
                      className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold px-3 py-1.5 rounded-xl border border-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer"
                      title="Print Official Prescription Slip"
                    >
                      <Printer className="w-3.5 h-3.5 text-slate-600" />
                      <span>Print Rx</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      Chief Complaints
                    </span>
                    <p className="text-xs font-medium text-slate-800 mt-1">{rx.chiefComplaints}</p>
                  </div>
                  <div className="bg-teal-50/50 p-3.5 rounded-xl border border-teal-100">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-teal-800 block">
                      Diagnosis
                    </span>
                    <p className="text-xs font-bold text-teal-900 mt-1">{rx.diagnosis}</p>
                  </div>
                </div>

                {/* Medicines List */}
                <div className="mb-4">
                  <span className="text-xs font-bold text-slate-700 block mb-2">Prescribed Medicines ({rx.medicines.length}):</span>
                  <div className="divide-y divide-slate-100 border rounded-xl overflow-hidden text-xs">
                    {rx.medicines.map((med, i) => (
                      <div key={i} className="p-3 bg-white flex flex-col sm:flex-row justify-between sm:items-center gap-1">
                        <div>
                          <span className="font-bold text-slate-900">{med.name}</span>
                          <span className="text-slate-400 text-[11px] ml-2">({med.dosage})</span>
                        </div>
                        <div className="text-slate-600 flex items-center gap-3 font-mono text-[11px]">
                          <span className="text-teal-700 font-semibold">{med.frequency}</span>
                          <span>Duration: {med.duration}</span>
                          {med.dispensed && (
                            <span className="bg-emerald-100 text-emerald-800 text-[9px] px-2 py-0.5 rounded font-bold">
                              Dispensed
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {rx.followUpDate && (
                  <div className="text-xs font-semibold text-teal-800 bg-teal-50 p-3 rounded-xl border border-teal-100 flex items-center justify-between">
                    <span>🗓️ Recommended Follow-up Date:</span>
                    <span className="font-mono font-bold text-teal-900">{rx.followUpDate}</span>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab Content 2: Lab Test Reports */}
      {activeTab === 'labs' && (
        <div className="space-y-4">
          {filteredLabs.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
              <FlaskConical className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-sm font-bold text-slate-700">No Lab Reports Found</h3>
              <p className="text-xs text-slate-400 mt-1">
                Pathology test orders and results will be listed here.
              </p>
            </div>
          ) : (
            filteredLabs.map((lab, idx) => (
              <div key={`${lab.id}-${idx}`} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-3 mb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-teal-700 text-sm">{lab.id}</span>
                      <span
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase ${
                          lab.status === 'completed'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {lab.status}
                      </span>
                    </div>
                    <h3 className="text-base font-extrabold text-slate-900 mt-1">{lab.testName}</h3>
                    <p className="text-xs text-slate-500">Ordered by: {lab.doctorName}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedPrintLab(lab)}
                      className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold px-3 py-1.5 rounded-xl border border-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer"
                      title="Print Official Lab Report"
                    >
                      <Printer className="w-3.5 h-3.5 text-slate-600" />
                      <span>Print Lab Report</span>
                    </button>
                  </div>
                </div>

                {lab.status === 'completed' ? (
                  <div>
                    <div className="bg-teal-50 border border-teal-100 p-3.5 rounded-xl text-xs text-slate-800 mb-3">
                      <strong>Technician Impression:</strong> {lab.resultSummary}
                    </div>

                    {lab.detailedResults && (
                      <div className="overflow-x-auto border border-slate-200 rounded-xl">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 text-slate-500 font-semibold uppercase text-[10px]">
                            <tr>
                              <th className="p-2.5">Parameter</th>
                              <th className="p-2.5">Observed Value</th>
                              <th className="p-2.5">Reference</th>
                              <th className="p-2.5">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {lab.detailedResults.map((r, i) => (
                              <tr key={i}>
                                <td className="p-2.5 font-bold text-slate-900">{r.parameter}</td>
                                <td className="p-2.5 font-mono font-bold">{r.value} {r.unit}</td>
                                <td className="p-2.5 text-slate-500 font-mono">{r.referenceRange}</td>
                                <td className="p-2.5">
                                  <span
                                    className={`text-[9px] font-bold px-2 py-0.5 rounded uppercase ${
                                      r.status === 'normal'
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : 'bg-amber-100 text-amber-800'
                                    }`}
                                  >
                                    {r.status}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 p-3 rounded-xl flex items-center gap-2">
                    <Clock className="w-4 h-4 animate-spin text-amber-600" />
                    <span>Sample collected. Pathology analysis in progress...</span>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab Content 3: Active Tokens & Appointments */}
      {activeTab === 'tokens' && (
        <div className="space-y-4">
          {tokens.map((token, idx) => (
            <div
              key={`${token.id}-${idx}`}
              className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-teal-900 text-teal-300 font-mono font-black text-xl flex items-center justify-center shrink-0">
                  {token.tokenNumber}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-slate-400">{token.id}</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                        token.queueStatus === 'in_consultation'
                          ? 'bg-amber-100 text-amber-900'
                          : token.queueStatus === 'completed'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-teal-100 text-teal-800'
                      }`}
                    >
                      {token.queueStatus.replace('_', ' ')}
                    </span>
                  </div>
                  <h4 className="font-bold text-slate-900 text-base">{token.doctorName}</h4>
                  <p className="text-xs text-slate-500">
                    Department: {token.department} • Room: {token.roomNo}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right text-xs">
                  <span className="text-slate-400 block">Fee Paid</span>
                  <span className="font-mono font-bold text-slate-900">Rs. {token.netFee}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab Content 4: Home Nursing Visits */}
      {activeTab === 'nursing' && (
        <div className="space-y-4">
          {/* Header Action to Book Service */}
          <div className="bg-gradient-to-r from-teal-50 to-emerald-50 rounded-2xl p-5 border border-teal-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-extrabold text-teal-950 flex items-center gap-2">
                <Home className="w-5 h-5 text-teal-600" />
                Home Nursing & Healthcare Services
              </h3>
              <p className="text-xs text-teal-800 mt-0.5">
                Request certified nurses, elder care monitoring, or post-surgical care directly to your doorstep.
              </p>
            </div>

            <button
              onClick={() => setIsBookingNursing(true)}
              className="flex items-center gap-2 bg-teal-600 hover:bg-teal-500 text-white font-extrabold text-xs px-4 py-2.5 rounded-xl shadow-lg shadow-teal-600/20 transition-all shrink-0"
            >
              <PlusCircle className="w-4 h-4" />
              Book Home Nurse Visit
            </button>
          </div>

          {homeNursing.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
              <Home className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-sm font-bold text-slate-700">No Home Nursing Requests Yet</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                Click "+ Book Home Nurse Visit" above to request a certified nurse for home visits, IV therapy, or elder care.
              </p>
            </div>
          ) : (
            homeNursing.map((booking, idx) => (
              <div key={`${booking.id}-${idx}`} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
                <div className="flex justify-between items-start border-b pb-3">
                  <div>
                    <span className="font-mono font-bold text-teal-700 text-xs">{booking.id}</span>
                    <h4 className="font-bold text-slate-900 text-base mt-0.5">{booking.serviceType}</h4>
                    <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" /> {booking.address}
                    </p>
                  </div>
                  <span
                    className={`text-[10px] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider ${
                      booking.status === 'completed'
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        : booking.status === 'assigned'
                        ? 'bg-cyan-100 text-cyan-800 border border-cyan-200'
                        : 'bg-amber-100 text-amber-800 border border-amber-200'
                    }`}
                  >
                    {booking.status}
                  </span>
                </div>

                {booking.notes && (
                  <p className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100 italic">
                    "{booking.notes}"
                  </p>
                )}

                <div className="flex flex-wrap justify-between items-center text-xs font-mono text-slate-700 border-t pt-2 gap-2">
                  <span>🗓️ Schedule: {booking.preferredDate} ({booking.preferredTime})</span>
                  {booking.assignedNurse && (
                    <span className="text-teal-700 font-sans font-bold flex items-center gap-1">
                      <UserCheck className="w-3.5 h-3.5 text-teal-600" /> Nurse Assigned: {booking.assignedNurse}
                    </span>
                  )}
                  <span className="font-bold text-slate-900">Estimated Fee: Rs. {booking.fee}</span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Book Home Nursing Service Modal */}
      {isBookingNursing && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-scale-up">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-teal-50 text-teal-600 border border-teal-100 flex items-center justify-center">
                <Home className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Book Home Nursing Service</h3>
                <p className="text-xs text-slate-500">Certified healthcare professionals delivered to your doorstep</p>
              </div>
            </div>

            {nursingMsg && (
              <div className="bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs p-3.5 rounded-xl mb-4 font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{nursingMsg}</span>
              </div>
            )}

            <form onSubmit={handleCreateHomeNursing} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Select Nursing Service</label>
                <select
                  value={nursingForm.serviceType}
                  onChange={(e) => setNursingForm({ ...nursingForm, serviceType: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 font-bold focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="Elderly Care & Health Monitoring">Elderly Care & Health Monitoring (Rs. 1,500)</option>
                  <option value="Post-Surgical Nursing Care">Post-Surgical Nursing Care (Rs. 2,000)</option>
                  <option value="IV Fluid & Injection Administration">IV Fluid & Injection Administration (Rs. 1,200)</option>
                  <option value="Wound Dressing & Bed Sore Care">Wound Dressing & Bed Sore Care (Rs. 1,800)</option>
                  <option value="General Home Nursing Visit">General Home Nursing Visit (Rs. 1,000)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Preferred Date</label>
                  <input
                    type="date"
                    required
                    value={nursingForm.preferredDate}
                    onChange={(e) => setNursingForm({ ...nursingForm, preferredDate: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Preferred Time</label>
                  <select
                    value={nursingForm.preferredTime}
                    onChange={(e) => setNursingForm({ ...nursingForm, preferredTime: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  >
                    <option value="09:00 AM">Morning (09:00 AM)</option>
                    <option value="12:00 PM">Noon (12:00 PM)</option>
                    <option value="03:00 PM">Afternoon (03:00 PM)</option>
                    <option value="06:00 PM">Evening (06:00 PM)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Complete Home Address *</label>
                <input
                  type="text"
                  required
                  placeholder="House #, Street Address, Area, City"
                  value={nursingForm.address}
                  onChange={(e) => setNursingForm({ ...nursingForm, address: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Patient Health Notes / Instructions</label>
                <textarea
                  rows={2}
                  placeholder="Mention any specific patient conditions or instructions..."
                  value={nursingForm.notes}
                  onChange={(e) => setNursingForm({ ...nursingForm, notes: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsBookingNursing(false)}
                  className="flex-1 py-2.5 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl text-xs font-bold text-white bg-teal-600 hover:bg-teal-500 shadow-md shadow-teal-600/20 transition-all"
                >
                  Confirm Booking
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Change Password / PIN Modal */}
      {isChangingPin && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-800">Update Portal Password / PIN</h3>
            <p className="text-xs text-slate-500 mt-1 mb-4">
              Set a new security passcode to log into your Patient Portal.
            </p>

            {pinChangeMsg && (
              <div className="bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs p-3 rounded-xl mb-4 font-semibold">
                {pinChangeMsg}
              </div>
            )}

            <form onSubmit={handleUpdatePin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  New Password / PIN
                </label>
                <input
                  type="text"
                  required
                  value={newPinInput}
                  onChange={(e) => setNewPinInput(e.target.value)}
                  placeholder="Enter new password or 4-digit PIN"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-sm text-slate-900 font-mono font-bold focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsChangingPin(false)}
                  className="flex-1 py-2 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl text-xs font-bold text-white bg-teal-600 hover:bg-teal-500 shadow-md shadow-teal-600/20 transition-all"
                >
                  Save New Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Profile Photo Upload Modal */}
      {isPhotoModalOpen && (
        <ProfilePhotoModal
          user={patient}
          userType="patient"
          onClose={() => setIsPhotoModalOpen(false)}
        />
      )}

      {/* Dedicated A4 Medical Record Print Modal */}
      {isMedicalRecordPrintOpen && (
        <MedicalRecordPrintModal
          patient={patient}
          onClose={() => setIsMedicalRecordPrintOpen(false)}
        />
      )}

      {/* Individual Prescription Print Modal */}
      {selectedPrintPrescription && (
        <PrintModal
          type="prescription"
          data={selectedPrintPrescription}
          patientData={patient}
          onClose={() => setSelectedPrintPrescription(null)}
        />
      )}

      {/* Individual Lab Report Print Modal */}
      {selectedPrintLab && (
        <PrintModal
          type="lab"
          data={selectedPrintLab}
          patientData={patient}
          onClose={() => setSelectedPrintLab(null)}
        />
      )}
    </div>
  );
};
