import React, { useEffect, useState, useRef } from 'react';
import { Patient, Prescription, LabTestOrder, Token, PatientBill, StaffUser } from '../../types';
import { store } from '../../services/store';
import { AHCLogo, AHCLogoSymbol } from './AHCLogo';
import QRCode from 'qrcode';
import {
  Printer,
  Download,
  X,
  Phone,
  Mail,
  MapPin,
  CheckCircle,
  AlertTriangle,
  FileText,
  Calendar,
  Clock,
  User,
  ShieldCheck,
  Stethoscope,
  FlaskConical,
  HeartPulse,
  Eye,
  Layers,
  Sparkles,
} from 'lucide-react';

interface MedicalRecordPrintModalProps {
  patient: Patient;
  onClose: () => void;
  currentUser?: StaffUser | null;
  initialFilter?: 'all' | 'prescriptions' | 'labs' | 'tokens';
}

export const MedicalRecordPrintModal: React.FC<MedicalRecordPrintModalProps> = ({
  patient,
  onClose,
  currentUser,
  initialFilter = 'all',
}) => {
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [labOrders, setLabOrders] = useState<LabTestOrder[]>([]);
  const [tokens, setTokens] = useState<Token[]>([]);
  const [bills, setBills] = useState<PatientBill[]>([]);
  const [qrUrl, setQrUrl] = useState<string>('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'prescriptions' | 'labs' | 'tokens'>(initialFilter);
  const [printColorMode, setPrintColorMode] = useState<'color' | 'monochrome'>('color');
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);

  const settings = store.getSettings();

  useEffect(() => {
    const allRx = store.getPrescriptions().filter((p) => p.patientId === patient.id);
    const allLabs = store.getLabOrders().filter((l) => l.patientId === patient.id);
    const allTokens = store.getTokens().filter((t) => t.patientId === patient.id);
    const allBills = store.getBills().filter((b) => b.patientId === patient.id);

    setPrescriptions(allRx);
    setLabOrders(allLabs);
    setTokens(allTokens);
    setBills(allBills);

    // Generate validation QR code
    const verificationPayload = `AHC-MRD-PAT:${patient.id}|NAME:${encodeURIComponent(patient.name)}|GEN:${new Date().toISOString().split('T')[0]}`;
    QRCode.toDataURL(verificationPayload, { width: 140, margin: 1 })
      .then((url) => setQrUrl(url))
      .catch((err) => console.error('Failed to generate QR:', err));
  }, [patient.id, patient.name]);

  const handlePrint = () => {
    try {
      window.focus();
      setTimeout(() => {
        try {
          window.print();
        } catch (err) {
          triggerIframePrint();
        }
      }, 50);
    } catch {
      triggerIframePrint();
    }
  };

  const triggerIframePrint = () => {
    const printableElement = document.getElementById('printable-medical-record-content');
    if (!printableElement) return;

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) return;

    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
      .map((el) => el.outerHTML)
      .join('\n');

    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Medical Record - ${patient.name} (${patient.id})</title>
          ${styles}
          <style>
            @page { size: A4 portrait; margin: 8mm 10mm; }
            body { background: #fff !important; color: #000 !important; margin: 0; padding: 0; font-family: system-ui, -apple-system, sans-serif; }
            .print-a4-sheet { width: 100% !important; max-width: 210mm !important; margin: 0 auto !important; box-shadow: none !important; border: none !important; padding: 0 !important; }
            .avoid-break { page-break-inside: avoid !important; break-inside: avoid !important; }
            .page-break { page-break-after: always !important; break-after: page !important; }
          </style>
        </head>
        <body>
          ${printableElement.outerHTML}
          <script>
            window.onload = function() {
              window.focus();
              window.print();
              setTimeout(function() { window.frameElement.remove(); }, 1500);
            };
          </script>
        </body>
      </html>
    `);
    doc.close();
  };

  const handleSaveToArchive = () => {
    try {
      const printableElement = document.getElementById('printable-medical-record-content');
      const html = printableElement ? printableElement.innerHTML : `<div>Medical Record for ${patient.name}</div>`;
      store.addSavedDocument({
        title: `Medical Record - ${patient.name} (${patient.id})`,
        category: 'Clinical Summary',
        patientName: patient.name,
        doctorName: prescriptions[0]?.doctorName || 'Medical Board',
        savedBy: currentUser?.name || 'Medical Records',
        contentHtml: html,
        summaryText: `Patient dossier: ${prescriptions.length} prescriptions, ${labOrders.length} lab orders, ${tokens.length} OPD visits.`,
        fileSize: `${Math.max(1, Math.round(html.length / 1024))} KB`,
      });
      setSavedSuccess(true);
      store.addToast(
        'Medical Record Archived',
        `Record dossier for ${patient.name} has been archived successfully.`,
        'success',
        currentUser?.name || 'Medical Records'
      );
      setTimeout(() => setSavedSuccess(false), 2500);
    } catch (e) {
      console.error(e);
    }
  };

  const isMono = printColorMode === 'monochrome';

  // Filtered records based on active selection
  const showPrescriptions = activeFilter === 'all' || activeFilter === 'prescriptions';
  const showLabs = activeFilter === 'all' || activeFilter === 'labs';
  const showTokens = activeFilter === 'all' || activeFilter === 'tokens';

  const recordRefNumber = `MRD-AHC-${patient.id.replace('PAT-', '')}-${new Date().getFullYear()}`;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto print:p-0 print:bg-white print-modal-backdrop">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-5xl rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[96vh] print:max-h-none print:border-none print:shadow-none print:rounded-none print-modal-box">
        
        {/* Screen Controls Header (Hidden during print) */}
        <div className="p-4 sm:p-5 border-b border-slate-700 bg-slate-850 flex flex-wrap items-center justify-between gap-3 text-white no-print">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-500/20 border border-teal-500/30 flex items-center justify-center text-teal-400">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-black text-base text-white">Dedicated A4 Medical Record View</h3>
                <span className="text-[11px] font-mono bg-teal-500/20 text-teal-300 px-2 py-0.5 rounded-full border border-teal-500/30 font-bold">
                  Standard A4 Format
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Official Clinical Summary &amp; Medical History Dossier for <strong className="text-white">{patient.name}</strong> ({patient.id})
              </p>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Color mode toggle */}
            <div className="flex items-center bg-slate-800 p-1 rounded-xl border border-slate-700 text-xs">
              <button
                type="button"
                onClick={() => setPrintColorMode('color')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                  printColorMode === 'color'
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Hospital Color
              </button>
              <button
                type="button"
                onClick={() => setPrintColorMode('monochrome')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                  printColorMode === 'monochrome'
                    ? 'bg-slate-700 text-white shadow-xs'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                B&amp;W Laser
              </button>
            </div>

            {/* Section Filter Pills */}
            <div className="hidden sm:flex items-center bg-slate-800 p-1 rounded-xl border border-slate-700 text-xs">
              <button
                type="button"
                onClick={() => setActiveFilter('all')}
                className={`px-2.5 py-1.5 rounded-lg font-bold transition-all ${
                  activeFilter === 'all' ? 'bg-teal-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                All Sections
              </button>
              <button
                type="button"
                onClick={() => setActiveFilter('prescriptions')}
                className={`px-2.5 py-1.5 rounded-lg font-bold transition-all ${
                  activeFilter === 'prescriptions' ? 'bg-teal-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Rx ({prescriptions.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveFilter('labs')}
                className={`px-2.5 py-1.5 rounded-lg font-bold transition-all ${
                  activeFilter === 'labs' ? 'bg-teal-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Labs ({labOrders.length})
              </button>
            </div>

            {/* Archive button */}
            <button
              type="button"
              onClick={handleSaveToArchive}
              className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 ${
                savedSuccess
                  ? 'bg-emerald-600 text-white border-emerald-500'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
              }`}
              title="Save a snapshot to Saved Documents Archive"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{savedSuccess ? 'Saved!' : 'Archive'}</span>
            </button>

            {/* Primary Print Button */}
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white rounded-xl text-xs font-extrabold flex items-center gap-2 shadow-lg shadow-rose-900/30 transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print A4 Hard Copy</span>
            </button>

            {/* Close button */}
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors"
              title="Close Preview"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Canvas (Preview on screen, pristine A4 layout in print) */}
        <div
          id="printable-letterhead-content"
          className="p-3 sm:p-8 overflow-auto bg-slate-950/60 flex justify-start md:justify-center print:p-0 print:m-0 print:bg-white print:overflow-visible printable-medical-record"
        >
          {/* A4 Sheet Container */}
          <div
            id="printable-medical-record-content"
            className={`relative w-full min-w-[680px] sm:min-w-0 max-w-[210mm] min-h-[297mm] mx-auto bg-white border rounded-sm font-sans text-black shadow-2xl print:border-none print:shadow-none print:p-0 print-a4-sheet ${
              isMono ? 'border-black text-black' : 'border-slate-300'
            }`}
            style={{
              boxSizing: 'border-box',
            }}
          >
            {/* Subtle Hospital Background Watermark */}
            <div
              className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-0 overflow-hidden print-watermark opacity-[0.04]"
              style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
            >
              <div className={`relative text-center transform -rotate-12 space-y-4 flex flex-col items-center ${isMono ? 'text-black' : 'text-[#C81E2B]'}`}>
                <AHCLogoSymbol size="xl" isMonochrome={isMono} />
                <div className="text-4xl font-black uppercase tracking-[0.25em] block font-serif">
                  AL-SHAAFI HEALTH CARE
                </div>
                <div className="text-sm font-mono font-black tracking-[0.35em] uppercase">
                  AHC CLOUD MEDICAL &amp; HEALTHCARE COMPLEX
                </div>
                <div className="text-2xl font-bold" style={{ fontFamily: "'Jameel Noori Nastaleeq', 'Noto Naskh Arabic', serif" }}>
                  الشافی ہیلتھ کیئر
                </div>
              </div>
            </div>

            {/* Inner Content Padding for Standard A4 Margins */}
            <div className="relative z-10 p-6 sm:p-8 flex flex-col justify-between min-h-[297mm]">
              
              {/* TOP HEADER SECTION */}
              <div className="avoid-break">
                {/* Official Letterhead Bar */}
                <div className={`flex flex-row items-center justify-between pb-3.5 border-b-2 ${
                  isMono ? 'border-black' : 'border-[#C81E2B]'
                }`}>
                  {/* Left: Official Hospital Logo */}
                  <div className="flex items-center gap-3">
                    <AHCLogo size="md" showText={true} isMonochrome={isMono} />
                  </div>

                  {/* Right: Hospital Credentials & Document Meta */}
                  <div className="text-right space-y-1">
                    <span className={`inline-block px-2.5 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${
                      isMono ? 'bg-black text-white' : 'bg-[#C81E2B] text-white'
                    }`}>
                      Official Medical Record
                    </span>
                    <p className="text-[11px] font-bold text-slate-800">
                      PMDC Reg. Hospital • ISO 9001:2015
                    </p>
                    <p className="text-[10px] font-mono text-slate-600">
                      Doc Ref: <strong className="text-black font-extrabold">{recordRefNumber}</strong>
                    </p>
                    <p className="text-[10px] font-mono text-slate-600">
                      Date of Issue: <strong>{new Date().toLocaleDateString('en-GB')}</strong> ({new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})
                    </p>
                  </div>
                </div>

                {/* Sub-Header Banner */}
                <div className={`py-1.5 px-3 my-2.5 flex items-center justify-between rounded-sm ${
                  isMono ? 'bg-slate-100 border border-black' : 'bg-red-50 border border-red-200'
                }`}>
                  <div className="flex items-center gap-2">
                    <HeartPulse className={`w-4 h-4 ${isMono ? 'text-black' : 'text-[#C81E2B]'}`} />
                    <span className="text-[11px] font-black uppercase tracking-widest text-slate-900">
                      COMPREHENSIVE PATIENT CLINICAL HISTORY &amp; HEALTH DOSSIER
                    </span>
                  </div>
                  <span className="text-xs font-bold text-slate-700" dir="rtl" style={{ fontFamily: "'Jameel Noori Nastaleeq', 'Noto Naskh Arabic', serif" }}>
                    جامع طبی ریکارڈ و معائنہ رپورٹ
                  </span>
                </div>

                {/* Patient Profile Demographics Box */}
                <div className={`border-2 rounded-lg p-3.5 mb-4 text-xs ${
                  isMono ? 'border-black bg-white' : 'border-slate-800 bg-slate-50/60'
                }`}>
                  <div className="grid grid-cols-12 gap-3">
                    <div className="col-span-12 sm:col-span-4 border-b sm:border-b-0 sm:border-r border-slate-300 pb-2 sm:pb-0 pr-2">
                      <span className="text-[9.5px] uppercase font-bold text-slate-500 block">Patient Full Name</span>
                      <h4 className="font-black text-sm text-black uppercase tracking-tight">{patient.name}</h4>
                      {patient.fatherName && (
                        <p className="text-[11px] text-slate-700">S/O, D/O: <strong>{patient.fatherName}</strong></p>
                      )}
                      <div className="mt-1 flex items-center gap-2">
                        <span className="bg-black text-white text-[9.5px] font-mono font-bold px-1.5 py-0.5 rounded">
                          {patient.mrNumber || patient.id}
                        </span>
                        <span className="text-[10px] text-slate-600 font-mono">ID: {patient.id}</span>
                      </div>
                    </div>

                    <div className="col-span-12 sm:col-span-5 border-b sm:border-b-0 sm:border-r border-slate-300 pb-2 sm:pb-0 pr-2 space-y-1">
                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <div>
                          <span className="text-[9.5px] uppercase font-bold text-slate-500 block">Age / Gender</span>
                          <strong className="text-black">{patient.age ? `${patient.age} Yrs` : 'N/A'}</strong> / {patient.gender}
                        </div>
                        <div>
                          <span className="text-[9.5px] uppercase font-bold text-slate-500 block">Blood Group</span>
                          <span className={`inline-block font-mono font-black text-xs px-2 py-0.2 rounded ${
                            isMono ? 'bg-slate-200 text-black' : 'bg-rose-100 text-[#C81E2B]'
                          }`}>
                            {patient.bloodGroup || 'Not Tested'}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[11px] pt-1 border-t border-slate-200">
                        <div>
                          <span className="text-[9.5px] uppercase font-bold text-slate-500 block">Contact Phone</span>
                          <span className="font-mono font-bold text-black">{patient.phone}</span>
                        </div>
                        <div>
                          <span className="text-[9.5px] uppercase font-bold text-slate-500 block">CNIC / Identity</span>
                          <span className="font-mono text-[10px] text-slate-800">{patient.cnic || '—'}</span>
                        </div>
                      </div>
                    </div>

                    {/* QR Code & Clinical Baseline */}
                    <div className="col-span-12 sm:col-span-3 flex sm:flex-col items-center justify-center text-center">
                      {qrUrl && (
                        <img
                          src={qrUrl}
                          alt="Verification QR"
                          className="w-16 h-16 border border-black p-0.5 rounded bg-white shrink-0"
                        />
                      )}
                      <span className="text-[8.5px] font-mono text-slate-700 font-bold mt-1 block">
                        Scan to Verify Record
                      </span>
                    </div>
                  </div>

                  {/* Allergies & Chronic Conditions Highlight Bar */}
                  <div className="mt-2.5 pt-2.5 border-t border-slate-300 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div className={`p-2 rounded border flex items-center gap-2 ${
                      patient.allergies && patient.allergies.toLowerCase() !== 'none'
                        ? isMono
                          ? 'bg-slate-100 border-black text-black'
                          : 'bg-amber-50 border-amber-300 text-amber-900 font-bold'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}>
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <div>
                        <span className="text-[9px] font-extrabold uppercase block">Allergies &amp; Drug Alerts:</span>
                        <span className="text-[11px] font-bold">
                          {patient.allergies || 'No Known Drug Allergies (NKDA)'}
                        </span>
                      </div>
                    </div>

                    <div className="p-2 rounded border border-slate-200 bg-slate-50 text-slate-800 flex items-center gap-2">
                      <Stethoscope className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                      <div>
                        <span className="text-[9px] font-extrabold uppercase text-slate-500 block">Chronic Conditions / History:</span>
                        <span className="text-[11px] font-semibold">
                          {patient.medicalConditions || 'No Chronic Medical Conditions Recorded'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* CLINICAL RECORDS BODY */}
              <div className="space-y-4 flex-1">

                {/* Section 1: Clinical Consultations & Prescriptions */}
                {showPrescriptions && (
                  <div className="avoid-break space-y-2">
                    <div className="flex items-center justify-between border-b-2 border-black pb-1">
                      <h4 className="font-black text-xs uppercase tracking-wider text-black flex items-center gap-1.5">
                        <Stethoscope className="w-3.5 h-3.5" />
                        1. Outpatient Consultations &amp; Clinical Prescriptions ({prescriptions.length})
                      </h4>
                      <span className="text-[10px] font-mono text-slate-500">Clinical Evaluation Records</span>
                    </div>

                    {prescriptions.length === 0 ? (
                      <p className="text-xs text-slate-500 italic py-2 pl-2">No past consultation records on file.</p>
                    ) : (
                      <div className="space-y-3">
                        {prescriptions.map((rx, idx) => (
                          <div
                            key={`${rx.id}-${idx}`}
                            className="border border-slate-300 rounded-md p-3 bg-white text-xs space-y-2 avoid-break"
                          >
                            <div className="flex flex-wrap items-center justify-between border-b border-slate-200 pb-1.5 gap-2">
                              <div>
                                <span className="font-mono font-bold text-black text-xs">{rx.id}</span>
                                <span className="text-slate-600 text-[11px] ml-2 font-medium">Date: <strong>{rx.date}</strong></span>
                              </div>
                              <div className="text-right">
                                <span className="font-extrabold text-black text-xs">{rx.doctorName}</span>
                                <span className="text-slate-600 text-[10px] block">{rx.doctorSpecialty}</span>
                              </div>
                            </div>

                            {/* Vitals, Complaints & Diagnosis */}
                            <div className="grid grid-cols-12 gap-2 text-xs bg-slate-50 p-2 rounded border border-slate-200">
                              <div className="col-span-12 sm:col-span-4">
                                <span className="text-[9px] font-bold uppercase text-slate-500 block">Vitals:</span>
                                <p className="font-mono text-[10.5px]">
                                  BP: <strong>{rx.vitals?.bp || '—'}</strong> | Temp: <strong>{rx.vitals?.temp ? `${rx.vitals.temp}°F` : '—'}</strong> | Pulse: <strong>{rx.vitals?.pulse || '—'}</strong>
                                </p>
                              </div>
                              <div className="col-span-12 sm:col-span-4">
                                <span className="text-[9px] font-bold uppercase text-slate-500 block">Chief Complaints:</span>
                                <p className="font-medium text-slate-800">{rx.chiefComplaints || 'Routine Evaluation'}</p>
                              </div>
                              <div className="col-span-12 sm:col-span-4">
                                <span className="text-[9px] font-bold uppercase text-slate-500 block">Diagnosis:</span>
                                <p className="font-extrabold text-black">{rx.diagnosis || 'Clinical Assessment'}</p>
                              </div>
                            </div>

                            {/* Prescribed Drugs Table */}
                            {rx.medicines && rx.medicines.length > 0 && (
                              <div>
                                <span className="text-[9.5px] font-black uppercase text-slate-600 block mb-1">
                                  Prescribed Medications:
                                </span>
                                <table className="w-full text-left text-xs border border-slate-300">
                                  <thead className="bg-slate-100 text-[9.5px] font-black uppercase border-b border-slate-300">
                                    <tr>
                                      <th className="p-1.5 w-8 text-center">#</th>
                                      <th className="p-1.5">Medicine Name</th>
                                      <th className="p-1.5 w-24">Dosage</th>
                                      <th className="p-1.5 w-36">Frequency</th>
                                      <th className="p-1.5 w-24">Duration</th>
                                      <th className="p-1.5">Instructions</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-200 text-[10.5px]">
                                    {rx.medicines.map((m, mIdx) => (
                                      <tr key={`${m.id || 'med'}-${mIdx}`}>
                                        <td className="p-1 text-center font-mono text-slate-500">{mIdx + 1}</td>
                                        <td className="p-1 font-bold text-black">{m.name}</td>
                                        <td className="p-1 font-mono">{m.dosage || '1 Tab'}</td>
                                        <td className="p-1 font-medium">{m.frequency}</td>
                                        <td className="p-1">{m.duration}</td>
                                        <td className="p-1 text-slate-600">{m.instructions || 'After meals'}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}

                            {rx.specialInstructions && (
                              <p className="text-[10px] text-slate-700 italic border-t border-slate-100 pt-1">
                                <strong>Instructions:</strong> {rx.specialInstructions}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Section 2: Diagnostic & Laboratory Test Reports */}
                {showLabs && (
                  <div className="avoid-break space-y-2 mt-4">
                    <div className="flex items-center justify-between border-b-2 border-black pb-1">
                      <h4 className="font-black text-xs uppercase tracking-wider text-black flex items-center gap-1.5">
                        <FlaskConical className="w-3.5 h-3.5" />
                        2. Diagnostic &amp; Laboratory Test Reports ({labOrders.length})
                      </h4>
                      <span className="text-[10px] font-mono text-slate-500">Pathology &amp; Diagnostics</span>
                    </div>

                    {labOrders.length === 0 ? (
                      <p className="text-xs text-slate-500 italic py-2 pl-2">No laboratory investigations recorded for this patient.</p>
                    ) : (
                      <div className="space-y-3">
                        {labOrders.map((lab, idx) => (
                          <div
                            key={`${lab.id}-${idx}`}
                            className="border border-slate-300 rounded-md p-3 bg-white text-xs space-y-2 avoid-break"
                          >
                            <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                              <div>
                                <span className="font-mono font-bold text-black">{lab.id}</span>
                                <span className="font-extrabold text-black text-xs ml-2">{lab.testName}</span>
                                <span className="text-[10px] text-slate-500 ml-2">({lab.category})</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] text-slate-600 font-mono">
                                  {lab.orderedAt ? new Date(lab.orderedAt).toLocaleDateString() : '—'}
                                </span>
                                <span className={`text-[9.5px] font-black uppercase px-2 py-0.5 rounded ${
                                  lab.status === 'completed'
                                    ? isMono ? 'bg-black text-white' : 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                                    : 'bg-amber-100 text-amber-900'
                                }`}>
                                  {lab.status}
                                </span>
                              </div>
                            </div>

                            {/* Detailed Test Results Table */}
                            {lab.detailedResults && lab.detailedResults.length > 0 && (
                              <table className="w-full text-left text-xs border border-slate-300">
                                <thead className="bg-slate-100 text-[9.5px] font-black uppercase border-b border-slate-300">
                                  <tr>
                                    <th className="p-1.5">Parameter Investigated</th>
                                    <th className="p-1.5 w-32">Observed Result</th>
                                    <th className="p-1.5 w-32">Reference Range</th>
                                    <th className="p-1.5 w-20 text-center">Status</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200 text-[10.5px]">
                                  {lab.detailedResults.map((param, pIdx) => (
                                    <tr key={`${param.parameter}-${pIdx}`}>
                                      <td className="p-1 font-bold text-slate-900">{param.parameter}</td>
                                      <td className="p-1 font-mono font-bold text-black">{param.value} {param.unit}</td>
                                      <td className="p-1 font-mono text-slate-600">{param.referenceRange}</td>
                                      <td className="p-1 text-center">
                                        <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded uppercase ${
                                          param.status === 'normal'
                                            ? 'text-emerald-700'
                                            : 'text-amber-800 font-black'
                                        }`}>
                                          {param.status}
                                        </span>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            )}

                            {lab.resultSummary && (
                              <p className="text-[10.5px] text-slate-800 bg-slate-50 p-2 rounded border border-slate-200">
                                <strong>Pathologist Summary:</strong> {lab.resultSummary}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Section 3: OPD Encounters & Token History */}
                {showTokens && (
                  <div className="avoid-break space-y-2 mt-4">
                    <div className="flex items-center justify-between border-b-2 border-black pb-1">
                      <h4 className="font-black text-xs uppercase tracking-wider text-black flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        3. Outpatient Visits &amp; Consultation Encounters ({tokens.length})
                      </h4>
                      <span className="text-[10px] font-mono text-slate-500">Reception Log</span>
                    </div>

                    {tokens.length === 0 ? (
                      <p className="text-xs text-slate-500 italic py-2 pl-2">No OPD visits recorded.</p>
                    ) : (
                      <table className="w-full text-left text-xs border border-slate-300">
                        <thead className="bg-slate-100 text-[9.5px] font-black uppercase border-b border-slate-300">
                          <tr>
                            <th className="p-1.5 w-20">Token #</th>
                            <th className="p-1.5 w-28">Visit Date</th>
                            <th className="p-1.5">Consulting Doctor</th>
                            <th className="p-1.5">Department</th>
                            <th className="p-1.5 w-20 text-right">Fee (Rs.)</th>
                            <th className="p-1.5 w-24 text-center">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 text-[10.5px]">
                          {tokens.map((t, idx) => (
                            <tr key={`${t.id}-${idx}`}>
                              <td className="p-1 font-mono font-bold text-black">{t.tokenNumber}</td>
                              <td className="p-1 font-mono text-slate-600">
                                {new Date(t.createdAt).toLocaleDateString()}
                              </td>
                              <td className="p-1 font-semibold text-black">{t.doctorName}</td>
                              <td className="p-1 text-slate-600">{t.department} ({t.roomNo})</td>
                              <td className="p-1 font-mono text-right font-bold">Rs. {t.netFee}</td>
                              <td className="p-1 text-center">
                                <span className="text-[9.5px] font-bold uppercase px-1.5 py-0.2 rounded bg-slate-100 text-slate-800">
                                  {t.queueStatus}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                )}

                {/* Section 4: Physician Attestation & Official Sign-off Box */}
                <div className="avoid-break mt-6 pt-4 border-t-2 border-black">
                  <div className="grid grid-cols-12 gap-6 text-xs">
                    {/* Clinical Attestation Clause */}
                    <div className="col-span-12 sm:col-span-6 space-y-1.5">
                      <span className="text-[10px] font-black uppercase text-black block tracking-wider">
                        Clinical Certification &amp; Medical Audit
                      </span>
                      <p className="text-[10.5px] text-slate-700 leading-relaxed font-serif">
                        Certified that the clinical entries, diagnostic laboratory findings, and prescriptions compiled in this dossier represent the official medical records maintained at Al-Shaafi Health Care.
                      </p>
                      <p className="text-[10px] font-mono text-slate-500">
                        Record Generated by: {currentUser?.name || 'Authorized Medical Records Officer'}
                      </p>
                    </div>

                    {/* Signatures */}
                    <div className="col-span-12 sm:col-span-6 grid grid-cols-2 gap-4 items-end">
                      <div className="text-center border-t-2 border-black pt-1">
                        <p className="font-extrabold text-xs text-black">Treating Physician</p>
                        <p className="text-[9px] uppercase font-bold text-slate-500">Signature &amp; Stamp</p>
                      </div>

                      <div className="text-center border-t-2 border-black pt-1">
                        <p className="font-extrabold text-xs text-black">Medical Superintendent</p>
                        <p className="text-[9px] uppercase font-bold text-slate-500">Official Hospital Seal</p>
                      </div>
                    </div>
                  </div>
                </div>

              </div>

              {/* CLEAN, PROFESSIONAL FOOTER CONTAINING HOSPITAL CONTACT DETAILS */}
              <div className="avoid-break mt-6 pt-3 border-t-2 border-black text-center text-xs space-y-1 text-black">
                {/* Hospital Contact Details */}
                <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] font-bold">
                  <span className="flex items-center gap-1 font-mono">
                    <Phone className="w-3 h-3 text-black" />
                    <strong>0423-6630654</strong> &nbsp;|&nbsp; <strong>0304-4441447</strong>
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-black" />
                    <span>1-B, Guldasht Town, Zarar Shaheed Road, Lahore Cantt, Pakistan</span>
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1 font-mono">
                    <Mail className="w-3 h-3 text-black" />
                    <span>info@ahccloud.com</span>
                  </span>
                </div>

                {/* Secondary campus / Emergency line */}
                <p className="text-[10px] text-slate-600 font-medium">
                  Main Boulevard, Gulberg III, Lahore • 24/7 Emergency Helpline: <strong>1122 / 042-35789001</strong> • Web: <strong>www.ahccloud.com</strong>
                </p>

                {/* Confidentiality Disclaimer */}
                <div className="pt-1 border-t border-slate-300">
                  <p className="text-[9px] text-slate-500 uppercase tracking-tight leading-tight">
                    <strong>CONFIDENTIAL MEDICAL RECORD:</strong> This document contains privileged, protected health information (PHI) governed by medical confidentiality regulations. Intended strictly for the designated patient and licensed medical practitioners. Unauthorized duplication or alteration is prohibited by law.
                  </p>
                </div>
              </div>

            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
