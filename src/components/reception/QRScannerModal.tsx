import React, { useState } from 'react';
import { store } from '../../services/store';
import { Token, Patient } from '../../types';
import { QrCode, X, Search, CheckCircle, Camera, Upload, AlertCircle } from 'lucide-react';

interface QRScannerModalProps {
  onClose: () => void;
  onSelectToken: (token: Token, patient: Patient | null) => void;
}

export const QRScannerModal: React.FC<QRScannerModalProps> = ({ onClose, onSelectToken }) => {
  const [manualCode, setManualCode] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [foundResult, setFoundResult] = useState<{ token: Token; patient: Patient | null } | null>(null);

  const handleScanCode = (code: string) => {
    setErrorMsg('');
    setFoundResult(null);

    const cleanCode = code.trim();
    if (!cleanCode) return;

    // Search tokens in store
    const tokens = store.getTokens();
    const matchedToken = tokens.find(
      (t) =>
        t.qrCodeData === cleanCode ||
        t.id.toLowerCase() === cleanCode.toLowerCase() ||
        t.tokenNumber.toLowerCase() === cleanCode.toLowerCase()
    );

    if (matchedToken) {
      const patients = store.getPatients();
      const patient = patients.find((p) => p.id === matchedToken.patientId) || null;
      setFoundResult({ token: matchedToken, patient });
    } else {
      setErrorMsg(`No active token found matching QR Code: "${cleanCode}"`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full border border-slate-200 overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-4 bg-teal-900 text-white">
          <div className="flex items-center gap-2">
            <QrCode className="w-5 h-5 text-teal-300" />
            <h3 className="font-bold text-sm uppercase tracking-wider">
              Token Slip QR Code Scanner
            </h3>
          </div>
          <button onClick={onClose} className="text-slate-300 hover:text-white p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Virtual Scanner Box */}
          <div className="bg-slate-900 rounded-2xl p-6 text-center text-white relative overflow-hidden border-2 border-dashed border-teal-500/50">
            <div className="w-32 h-32 mx-auto border-2 border-teal-400 rounded-xl relative flex items-center justify-center bg-teal-950/40">
              <div className="absolute inset-x-2 top-0 h-0.5 bg-cyan-400 animate-pulse shadow-[0_0_15px_#22d3ee]" />
              <QrCode className="w-16 h-16 text-teal-300/40" />
            </div>
            <p className="text-xs text-slate-300 mt-4 font-medium">
              Scan token barcode / QR code with scanner gun or enter Token ID below
            </p>
          </div>

          {/* Input Box */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Enter / Paste Token Barcode String
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="e.g. AHC-TKN-8901-PAT-1001 or T-101"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleScanCode(manualCode)}
                className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
              <button
                onClick={() => handleScanCode(manualCode)}
                className="bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-colors flex items-center gap-1.5 shrink-0"
              >
                <Search className="w-4 h-4" />
                Scan
              </button>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Sample QR strings to try: <code className="bg-slate-100 px-1 rounded text-teal-800">AHC-TKN-8901-PAT-1001</code> or <code className="bg-slate-100 px-1 rounded text-teal-800">T-101</code>
            </p>
          </div>

          {errorMsg && (
            <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs p-3 rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Matched Token Summary */}
          {foundResult && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-emerald-200/60 pb-2">
                <span className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-900">
                  <CheckCircle className="w-4 h-4 text-emerald-600" /> TOKEN VERIFIED & FOUND
                </span>
                <span className="font-mono font-black text-emerald-900 text-lg">
                  {foundResult.token.tokenNumber}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase">Patient Name</span>
                  <strong className="text-slate-900">{foundResult.token.patientName}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase">Patient ID</span>
                  <strong className="font-mono text-slate-900">{foundResult.token.patientId}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase">Doctor</span>
                  <strong className="text-teal-800">{foundResult.token.doctorName}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase">Status</span>
                  <span className="font-bold uppercase text-emerald-800">
                    {foundResult.token.queueStatus}
                  </span>
                </div>
              </div>

              <button
                onClick={() => {
                  onSelectToken(foundResult.token, foundResult.patient);
                  onClose();
                }}
                className="w-full bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs py-2.5 rounded-xl transition-colors shadow-sm"
              >
                Open Patient & Token Profile
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
