import React, { useEffect, useState, useRef, useLayoutEffect } from 'react';
import { Token, Prescription, LabTestOrder, Patient, PatientBill } from '../../types';
import { store } from '../../services/store';
import {
  Printer,
  Download,
  X,
  Phone,
  Mail,
  MapPin,
  CheckCircle,
  FileText,
  ShieldCheck,
  Usb,
  Cable,
  Info,
  Check,
  Palette,
  Layers,
  Receipt,
  Globe,
  CreditCard,
  Heart,
  ClipboardList,
  Loader2,
} from 'lucide-react';
import QRCode from 'qrcode';
import { AHCLogo, AHCLogoSymbol } from './AHCLogo';
import { formatBillDate, formatBillTime, numberToWordsPKR } from '../../services/billingUtils';
import { exportElementAsPdf } from '../../services/pdfGenerator';

interface PrintModalProps {
  type: 'token' | 'prescription' | 'lab' | 'bill';
  data: Token | Prescription | LabTestOrder | PatientBill | null;
  patientData?: Patient | null;
  onClose: () => void;
}

// Al-Shaafi Healthcare SVG Logo matching official letterhead (Color or High-Contrast Black)
const AlShaafiLogoHeader: React.FC<{ size?: 'sm' | 'md' | 'lg'; isMonochrome?: boolean }> = ({ size = 'lg', isMonochrome = false }) => {
  return (
    <AHCLogo size={size} showText={true} isMonochrome={isMonochrome} />
  );
};

// Background Watermark for Official Letterhead & Medical/Billing Reports
export const AlShaafiWatermark: React.FC<{ isMonochrome?: boolean }> = ({ isMonochrome = false }) => {
  const colorClass = isMonochrome ? 'text-black' : 'text-[#C81E2B]';
  return (
    <div
      className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-0 overflow-hidden print-watermark opacity-[0.06]"
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      <div
        className={`relative text-center transform -rotate-12 space-y-3 flex flex-col items-center ${colorClass}`}
        style={{ transform: 'rotate(-12deg)' }}
      >
        <AHCLogoSymbol size="xl" isMonochrome={isMonochrome} />
        <div className="text-3xl sm:text-4xl font-black uppercase tracking-[0.25em] block font-serif">
          AL-SHAAFI HEALTH CARE
        </div>
        <div className="text-xs font-mono font-black tracking-[0.35em] uppercase">
          AHC CLOUD MEDICAL &amp; HEALTHCARE COMPLEX
        </div>
        <div className="text-2xl font-bold block" style={{ fontFamily: "'Jameel Noori Nastaleeq', 'Noto Naskh Arabic', serif" }}>
          الشافی ہیلتھ کیئر
        </div>
      </div>
    </div>
  );
};

export const PrintModal: React.FC<PrintModalProps> = ({ type, data, patientData, onClose }) => {
  const [qrUrl, setQrUrl] = useState<string>('');
  const [showPrinterGuide, setShowPrinterGuide] = useState<boolean>(false);
  const [isSavingPdf, setIsSavingPdf] = useState<boolean>(false);
  const [printColorMode, setPrintColorMode] = useState<'color' | 'monochrome' | 'preprinted'>(
    type === 'bill' ? 'color' : 'monochrome'
  );
  const settings = store.getSettings();

  useEffect(() => {
    if (data) {
      const qrData =
        type === 'token'
          ? (data as Token).qrCodeData
          : type === 'prescription'
          ? `AHC-RX-${(data as Prescription).id}`
          : type === 'lab'
          ? `AHC-LAB-${(data as LabTestOrder).id}`
          : `AHC-BILL-${(data as PatientBill).billNumber}`;

      QRCode.toDataURL(qrData, { width: 160, margin: 1 })
        .then((url) => setQrUrl(url))
        .catch((err) => console.error('QR code generation error:', err));
    }
  }, [data, type]);

  if (!data) return null;

  const handlePrint = () => {
    try {
      window.focus();
      // Use setTimeout to ensure focus is registered before window.print call
      setTimeout(() => {
        try {
          window.print();
        } catch (err) {
          console.warn('Direct window.print failed, using iframe printer fallback:', err);
          triggerIframePrint();
        }
      }, 50);
    } catch (e) {
      console.warn('Window focus failed, attempting iframe print:', e);
      triggerIframePrint();
    }
  };

  const triggerIframePrint = () => {
    const printableElement = document.getElementById('printable-letterhead-content');
    if (!printableElement) return;

    // Create a hidden iframe for direct printing
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const styleTags = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
      .map((tag) => tag.outerHTML)
      .join('\n');

    const frameDoc = iframe.contentWindow?.document || iframe.contentDocument;
    if (frameDoc) {
      frameDoc.open();
      frameDoc.write(`
        <!DOCTYPE html>
        <html class="light">
          <head>
            <title>Al-Shaafi Healthcare Printout</title>
            ${styleTags}
            <style>
              @page { size: A4 portrait; margin: 0; }
              html, body { margin: 0; padding: 0; background: #ffffff !important; background-color: #ffffff !important; color: #000000 !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
              .bg-slate-900, .bg-slate-800, .bg-slate-950 { background-color: #ffffff !important; color: #000000 !important; }
              .print-a4-sheet { width: 210mm !important; height: 297mm !important; max-height: 297mm !important; background: #ffffff !important; background-color: #ffffff !important; color: #000000 !important; margin: 0 auto !important; box-shadow: none !important; border: none !important; padding: 6mm 8mm !important; box-sizing: border-box !important; overflow: hidden !important; }
            </style>
          </head>
          <body class="bg-white text-black">
            ${printableElement.innerHTML}
          </body>
        </html>
      `);
      frameDoc.close();

      setTimeout(() => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        setTimeout(() => {
          if (document.body.contains(iframe)) {
            document.body.removeChild(iframe);
          }
        }, 1000);
      }, 300);
    }
  };

  const handleSaveAsPdf = async () => {
    if (isSavingPdf) return;
    setIsSavingPdf(true);

    try {
      let title = '';
      let category: 'Prescription' | 'OPD Slip' | 'Lab Report' | 'Pharmacy Stock' | 'Attendance Report' | 'Patient Bill' | 'Other' = 'Other';
      let patientName = '';
      let doctorName = '';
      let summaryText = '';

      if (type === 'token') {
        const t = data as Token;
        title = `OPD Token Slip - ${t.patientName} (#${t.tokenNumber})`;
        category = 'OPD Slip';
        patientName = t.patientName;
        doctorName = t.doctorName;
        summaryText = `OPD Slip #${t.tokenNumber} issued for ${t.doctorName}. Consultation fee Rs. ${t.consultationFee}.`;
      } else if (type === 'prescription') {
        const rx = data as Prescription;
        title = `Prescription - ${rx.patientName}`;
        category = 'Prescription';
        patientName = rx.patientName;
        doctorName = rx.doctorName;
        summaryText = `Prescription with ${rx.medicines?.length || 0} prescribed medicines issued by ${rx.doctorName}.`;
      } else if (type === 'lab') {
        const lab = data as LabTestOrder;
        title = `Lab Test Order - ${lab.patientName} (${lab.testName})`;
        category = 'Lab Report';
        patientName = lab.patientName;
        summaryText = `Lab test order for ${lab.testName}. Status: ${lab.status}.`;
      } else if (type === 'bill') {
        const bill = data as PatientBill;
        title = `Patient Invoice - ${bill.patientName} (${bill.billNumber})`;
        category = 'Patient Bill';
        patientName = bill.patientName;
        doctorName = bill.doctorName || '';
        summaryText = `Official Invoice ${bill.billNumber} for ${bill.patientName}. Total: Rs. ${bill.grandTotal}, Paid: Rs. ${bill.amountPaid}, Status: ${bill.paymentStatus}.`;
      }

      const elem = document.getElementById('printable-letterhead-content');
      const contentHtml = elem
        ? elem.innerHTML
        : `<div style="padding:20px; font-family:sans-serif;"><h2>${title}</h2><p>${summaryText}</p></div>`;

      store.addSavedDocument({
        title,
        category,
        patientName,
        doctorName,
        savedBy: 'System / Print Session',
        fileSize: '185 KB',
        summaryText,
        contentHtml,
      });

      if (elem) {
        await exportElementAsPdf(elem, { filename: title });
        store.addToast('PDF Downloaded', `${title}.pdf saved in official A4 format.`, 'success', 'PDF Export');
      }
    } catch (err) {
      console.error('PDF export error:', err);
      store.addToast('PDF Export Notice', 'Could not generate PDF directly. Opening Print dialog instead.', 'warning', 'PDF Export');
      handlePrint();
    } finally {
      setIsSavingPdf(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-md p-2 sm:p-4 overflow-y-auto print-modal-backdrop">
      <div className="bg-slate-900/90 rounded-2xl shadow-2xl max-w-4xl w-full max-h-[98vh] flex flex-col border border-slate-700 overflow-hidden print-modal-box">
        {/* Action Header - hidden in print */}
        <div className="flex flex-wrap items-center justify-between p-3.5 sm:p-4 bg-slate-900 text-white border-b border-slate-800 no-print">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
              <Printer className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm sm:text-base text-white flex items-center gap-2">
                <span>Al-Shaafi Healthcare Letterhead Printout</span>
                <span className="text-[10px] bg-rose-950 text-rose-300 border border-rose-800 px-2 py-0.5 rounded-full font-mono">
                  A4 Ready
                </span>
              </h3>
              <p className="text-[11px] text-slate-400 font-mono">
                Supports Direct USB/Cable Printers & System Print Spooler
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 mt-2 sm:mt-0">
            {/* Print Mode Selector: Colour vs Black & White vs Pre-Printed Pad */}
            <div className="flex items-center bg-slate-800 p-1 rounded-xl border border-slate-700">
              <button
                type="button"
                onClick={() => setPrintColorMode('color')}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  printColorMode === 'color'
                    ? 'bg-[#D91B36] text-white shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
                title="Full Color Letterhead (Official Red & Color Accents)"
              >
                <Palette className="w-3.5 h-3.5" />
                <span>Colour</span>
              </button>
              <button
                type="button"
                onClick={() => setPrintColorMode('monochrome')}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  printColorMode === 'monochrome'
                    ? 'bg-slate-100 text-slate-950 font-black shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
                title="High-Contrast Solid Black & White Mode (Matches Pad Paper)"
              >
                <Layers className="w-3.5 h-3.5 text-slate-900" />
                <span>B&W Pad</span>
              </button>
              <button
                type="button"
                onClick={() => setPrintColorMode('preprinted')}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  printColorMode === 'preprinted'
                    ? 'bg-amber-400 text-slate-950 font-black shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
                title="Pre-Printed Pad Mode: Prints ONLY written data onto physical pre-printed pad paper"
              >
                <FileText className="w-3.5 h-3.5 text-slate-900" />
                <span>Pre-Printed Pad</span>
              </button>
            </div>

            <button
              onClick={() => setShowPrinterGuide(!showPrinterGuide)}
              className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold px-3 py-2 rounded-lg border border-slate-700 transition-colors"
              title="How to print via USB Cable"
            >
              <Usb className="w-4 h-4 text-emerald-400" />
              <span>Printer Help</span>
            </button>

            <button
              onClick={handleSaveAsPdf}
              disabled={isSavingPdf}
              className="flex items-center gap-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-70 text-white text-xs font-extrabold px-3 py-2 rounded-lg transition-all shadow-md active:scale-95 border border-rose-500 cursor-pointer"
              title="Download official A4 PDF file & archive to Saved Documents"
            >
              {isSavingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              <span>{isSavingPdf ? 'Saving PDF...' : 'Save PDF'}</span>
            </button>

            <button
              onClick={handlePrint}
              className="flex items-center gap-2 bg-[#D91B36] hover:bg-rose-700 text-white text-xs font-extrabold px-3.5 py-2 rounded-lg transition-all shadow-md active:scale-95"
            >
              <Cable className="w-4 h-4" />
              Print ({printColorMode === 'color' ? 'Colour' : printColorMode === 'monochrome' ? 'B&W' : 'Pad Mode'})
            </button>

            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 p-2 rounded-lg transition-colors border border-slate-700"
              title="Close Preview"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Cable Printer Quick Guide Banner */}
        {showPrinterGuide && (
          <div className="bg-slate-800 border-b border-slate-700 p-4 text-slate-200 text-xs space-y-2 no-print">
            <div className="flex items-center justify-between font-bold text-emerald-400 text-xs">
              <span className="flex items-center gap-2">
                <Usb className="w-4 h-4" /> How to Print Hard Copies via USB Cable to Laptop
              </span>
              <button
                onClick={() => setShowPrinterGuide(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px] pt-1">
              <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-700">
                <strong className="text-white block mb-0.5">1. Plug USB Cable</strong>
                Connect your laptop/PC to your printer (HP, Canon, Epson, Thermal POS) using the printer USB cable.
              </div>
              <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-700">
                <strong className="text-white block mb-0.5">2. Select Print Mode</strong>
                Toggle between <strong>Colour Copy</strong> or <strong>Black & White (Ink Saver)</strong> for crisp black wording on white paper.
              </div>
              <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-700">
                <strong className="text-white block mb-0.5">3. Click 'Print Hard Copy'</strong>
                Select your printer from system dialog. Works on all black & white or color laser printers!
              </div>
            </div>
          </div>
        )}

        {/* Printable Paper Document Canvas */}
        <div id="printable-letterhead-content" className={`p-3 sm:p-8 overflow-auto bg-slate-800/50 flex justify-start md:justify-center print:p-0 print:m-0 print:bg-white print:overflow-visible ${printColorMode === 'monochrome' ? 'print-monochrome-mode' : ''}`}>
          {type === 'token' && (
            <TokenSlipPrintout token={data as Token} qrUrl={qrUrl} settings={settings} isMonochrome={printColorMode !== 'color'} />
          )}

          {type === 'prescription' && (
            <AlShaafiPrescriptionPrintout
              prescription={data as Prescription}
              patientData={patientData}
              qrUrl={qrUrl}
              settings={settings}
              printColorMode={printColorMode}
              isMonochrome={printColorMode !== 'color'}
            />
          )}

          {type === 'lab' && (
            <LabReportPrintout labOrder={data as LabTestOrder} qrUrl={qrUrl} settings={settings} isMonochrome={printColorMode !== 'color'} />
          )}

          {type === 'bill' && (
            <BillInvoicePrintout
              bill={data as PatientBill}
              qrUrl={qrUrl}
              settings={settings}
              isMonochrome={printColorMode === 'monochrome'}
              isPreprinted={printColorMode === 'preprinted'}
            />
          )}
        </div>
      </div>
    </div>
  );
};

// --- Token Slip Printable ---
const TokenSlipPrintout: React.FC<{ token: Token; qrUrl: string; settings: any; isMonochrome?: boolean }> = ({
  token,
  qrUrl,
  settings,
  isMonochrome = false,
}) => {
  return (
    <div className={`relative max-w-md w-full mx-auto border p-6 sm:p-8 rounded-2xl bg-white shadow-xl print-a4-sheet font-sans text-slate-900 print:border-none print:shadow-none print:p-0 ${
      isMonochrome ? 'border-slate-800 text-black' : 'border-slate-200'
    }`}>
      <AlShaafiWatermark isMonochrome={isMonochrome} />

      <div className="relative z-10">
        <div className="text-center border-b border-slate-300 pb-4 mb-4">
          <AlShaafiLogoHeader size="md" isMonochrome={isMonochrome} />
          <p className="text-[11px] text-slate-700 mt-2 font-medium">Al-Shaafi Healthcare, 1-B, Guldasht Town Zarar Shaheed Road Lahore Cantt.</p>
          <p className="text-[11px] font-mono text-slate-900 font-bold">Ph: 0423-6630654 | 0304-4441447</p>
        </div>

        <div className={`rounded-xl p-4 text-center mb-5 shadow-xs border ${
          isMonochrome
            ? 'bg-white text-black border-2 border-black'
            : 'bg-[#D91B36] text-white border-transparent'
        }`}>
          <span className={`text-[11px] uppercase font-bold tracking-widest block ${
            isMonochrome ? 'text-black' : 'text-rose-100'
          }`}>
            CONSULTATION TOKEN SLIP
          </span>
          <div className="text-5xl font-black font-mono my-1 tracking-wider">
            {token.tokenNumber}
          </div>
          <p className={`text-xs font-bold ${isMonochrome ? 'text-black' : 'text-rose-100'}`}>{token.roomNo}</p>
        </div>

        <div className="space-y-2 text-xs text-slate-800 border-b border-slate-300 pb-4 mb-4">
          <div className="flex justify-between">
            <span className="font-semibold text-slate-700">Token ID:</span>
            <span className="font-mono font-bold text-slate-900">{token.id}</span>
          </div>
          <div className="flex justify-between">
            <span className="font-semibold text-slate-700">Patient Name:</span>
            <span className="font-bold text-slate-900">{token.patientName}</span>
          </div>
          <div className="flex justify-between">
            <span className="font-semibold text-slate-700">Patient ID:</span>
            <span className="font-mono font-bold text-slate-900">{token.patientId}</span>
          </div>
          <div className="flex justify-between">
            <span className="font-semibold text-slate-700">Doctor Assigned:</span>
            <span className={`font-bold ${isMonochrome ? 'text-black font-black' : 'text-[#D91B36]'}`}>{token.doctorName}</span>
          </div>
          <div className="flex justify-between">
            <span className="font-semibold text-slate-700">Department:</span>
            <span className="font-bold">{token.department}</span>
          </div>
          <div className="flex justify-between">
            <span className="font-semibold text-slate-700">Issued On:</span>
            <span className="font-mono font-bold text-slate-900">
              {new Date(token.createdAt).toLocaleString()}
            </span>
          </div>
        </div>

        <div className={`rounded-xl p-3 mb-5 border text-xs ${
          isMonochrome ? 'bg-white border-slate-800' : 'bg-slate-50 border-slate-200'
        }`}>
          <div className="flex justify-between mb-1 text-slate-800">
            <span>Consultation Fee:</span>
            <span className="font-mono font-bold">Rs. {token.consultationFee}</span>
          </div>
          {token.discount > 0 && (
            <div className={`flex justify-between mb-1 font-bold ${isMonochrome ? 'text-black' : 'text-emerald-700'}`}>
              <span>Discount:</span>
              <span className="font-mono">- Rs. {token.discount}</span>
            </div>
          )}
          <div className="flex justify-between pt-2 border-t border-slate-300 font-bold text-sm text-slate-900">
            <span>Net Fee Paid:</span>
            <span className={`font-mono font-black ${isMonochrome ? 'text-black' : 'text-[#D91B36]'}`}>Rs. {token.netFee}</span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div>
            <span className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${
              isMonochrome ? 'bg-white text-black border-black' : 'bg-emerald-50 text-emerald-800 border-emerald-200'
            }`}>
              <CheckCircle className="w-3 h-3" /> PAYMENT VERIFIED
            </span>
            <p className="text-[10px] text-slate-700 font-medium mt-2 max-w-[180px] leading-tight">
              Please wait in reception lobby until your token number is called.
            </p>
          </div>
          {qrUrl && (
            <div className="text-center">
              <img src={qrUrl} alt="Token QR Code" className="w-20 h-20 border border-slate-800 rounded-lg p-1 bg-white shadow-xs mx-auto" />
              <span className="text-[9px] font-mono text-slate-700 font-bold block mt-0.5">Scan at Counter</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// --- Official Al-Shaafi Healthcare Letterhead Prescription ---
const AlShaafiPrescriptionPrintout: React.FC<{
  prescription: Prescription;
  patientData?: Patient | null;
  qrUrl: string;
  settings: any;
  printColorMode?: 'color' | 'monochrome' | 'preprinted';
  isMonochrome?: boolean;
}> = ({ prescription, patientData, qrUrl, settings, printColorMode = 'monochrome', isMonochrome = false }) => {
  const sheetRef = useRef<HTMLDivElement>(null);
  const [scaleFactor, setScaleFactor] = useState<number>(1);

  const isMono = isMonochrome || printColorMode === 'monochrome' || printColorMode === 'preprinted';
  const isPreprinted = printColorMode === 'preprinted';

  const medCount = prescription.medicines?.length || 0;
  
  // Calculate dynamic line count for "Others" in vitals column based on medicine count
  const othersLineCount = medCount >= 8 ? 2 : medCount >= 5 ? 4 : medCount >= 3 ? 6 : 8;

  // Calculate text volume score
  const totalTextLength = 
    (prescription.chiefComplaints || '').length + 
    (prescription.diagnosis || '').length + 
    (prescription.specialInstructions || '').length;
  const labCount = prescription.labOrders?.length || 0;
  const contentScore = medCount * 12 + Math.floor(totalTextLength / 20) + labCount * 6;

  // Auto-fit height detection: if inner content exceeds A4 sheet height, dynamically scale down slightly
  useLayoutEffect(() => {
    if (sheetRef.current) {
      const el = sheetRef.current;
      if (el.scrollHeight > el.clientHeight && el.clientHeight > 0) {
        const ratio = el.clientHeight / el.scrollHeight;
        setScaleFactor(Math.max(0.75, Math.min(1, Math.floor(ratio * 100) / 100)));
      } else {
        setScaleFactor(1);
      }
    }
  }, [prescription, contentScore]);

  return (
    <div className={`relative w-full min-w-[680px] sm:min-w-0 max-w-[210mm] min-h-[297mm] h-[297mm] mx-auto bg-white border shadow-2xl rounded-sm print-a4-sheet font-sans text-black print:border-none print:shadow-none print:p-0 overflow-hidden flex flex-col justify-between ${
      isMono ? 'border-black text-black' : 'border-slate-200'
    }`}>
      {!isPreprinted && <AlShaafiWatermark isMonochrome={isMono} />}

      {/* Top Right Curved Red Accent Geometry */}
      {!isPreprinted && (
        <div className={`absolute top-0 right-0 w-36 h-10 rounded-bl-full pointer-events-none z-10 ${
          isMono ? 'bg-black' : 'bg-[#D91B36]'
        }`} />
      )}

      {/* Outer Letterhead Container with Dynamic Content Scaling */}
      <div 
        ref={sheetRef}
        className="relative z-10 p-5 sm:p-7 flex-1 flex flex-col justify-between h-full box-sizing-border transition-transform duration-200"
        style={{
          transform: scaleFactor < 1 ? `scale(${scaleFactor})` : undefined,
          transformOrigin: 'top center',
        }}
      >
        {/* TOP HEADER SECTION */}
        <div>
          <div className={`flex flex-col sm:flex-row items-start justify-between gap-3 border-b-2 pb-3 ${
            isPreprinted ? 'border-transparent opacity-0 pointer-events-none' : 'border-slate-800'
          }`}>
            {/* Top Left: Al-Shaafi Logo */}
            <div className="shrink-0 pt-1">
              <AlShaafiLogoHeader size="md" isMonochrome={isMono} />
            </div>

            {/* Top Right: Doctor Information */}
            <div className="text-right sm:pr-6 space-y-0.5 pt-0.5">
              <h2 className="text-lg sm:text-xl font-black text-black tracking-tight font-serif">
                {prescription.doctorName || 'Dr. Farrukh Iqbal'}
              </h2>
              <p className="text-[11px] font-bold text-black">
                MBBS, MCPS (Pediatric)
              </p>
              <p className={`text-[11px] font-black ${isMono ? 'text-black' : 'text-[#D91B36]'}`}>
                {prescription.doctorSpecialty || 'Consultant Child Specialist & General Physician'}
              </p>
              <p className="text-xs font-bold text-black font-serif pt-0.5" dir="rtl">
                ماہر امراض بچگان اینڈ فیملی فیزیشن
              </p>
            </div>
          </div>

          {/* Sub-Header Row: Patient Name & Age / Sex */}
          <div className={`border-b-2 border-black py-1.5 my-2 flex flex-wrap items-center justify-between text-xs font-semibold text-black ${
            isPreprinted ? 'border-transparent' : ''
          }`}>
            <div className="flex items-center gap-2 flex-1 min-w-[240px]">
              <span className={`font-black text-black uppercase ${isPreprinted ? 'opacity-0' : ''}`}>PT. Name:</span>
              <span className="font-extrabold text-black text-sm border-b border-black flex-1 px-2">
                {prescription.patientName}
              </span>
            </div>
            <div className="flex items-center gap-2 min-w-[150px] justify-end">
              <span className={`font-black text-black uppercase ${isPreprinted ? 'opacity-0' : ''}`}>Age / Sex:</span>
              <span className="font-extrabold text-black border-b border-black px-2">
                {patientData?.age ? `${patientData.age} Yrs` : '___'} / {patientData?.gender || 'M'}
              </span>
            </div>
          </div>

          {/* TWO COLUMN CLINICAL BODY */}
          <div className="grid grid-cols-12 gap-3.5 mt-1 flex-1">
            {/* LEFT COLUMN: Vitals & Observation Lines (~25% width = col-span-3) */}
            <div className={`col-span-3 border-r-2 pr-2.5 flex flex-col justify-between relative text-xs space-y-2 ${
              isPreprinted ? 'border-transparent' : isMono ? 'border-black' : 'border-[#D91B36]'
            }`}>
              <div className="space-y-2">
                <div>
                  <span className={`font-black text-black block text-[10.5px] ${isPreprinted ? 'opacity-0' : ''}`}>Date:</span>
                  <p className="font-mono font-black text-black border-b border-black pb-0.5 text-xs">
                    {prescription.date || new Date().toLocaleDateString()}
                  </p>
                </div>

                <div>
                  <span className={`font-black text-black block text-[10.5px] ${isPreprinted ? 'opacity-0' : ''}`}>B.P.</span>
                  <p className="font-mono font-bold text-black border-b border-black pb-0.5 text-xs">
                    {prescription.vitals?.bp || (isPreprinted ? '' : '___________')}
                  </p>
                </div>

                <div>
                  <span className={`font-black text-black block text-[10.5px] ${isPreprinted ? 'opacity-0' : ''}`}>Temp</span>
                  <p className="font-mono font-bold text-black border-b border-black pb-0.5 text-xs">
                    {prescription.vitals?.temp ? `${prescription.vitals.temp} °F` : (isPreprinted ? '' : '___________')}
                  </p>
                </div>

                <div>
                  <span className={`font-black text-black block text-[10.5px] ${isPreprinted ? 'opacity-0' : ''}`}>Sugar</span>
                  <p className="font-mono font-bold text-black border-b border-black pb-0.5 text-xs">
                    {isPreprinted ? '' : '___________'}
                  </p>
                </div>

                <div>
                  <span className={`font-black text-black block text-[10.5px] ${isPreprinted ? 'opacity-0' : ''}`}>Weight</span>
                  <p className="font-mono font-bold text-black border-b border-black pb-0.5 text-xs">
                    {prescription.vitals?.weight ? `${prescription.vitals.weight} KG` : (isPreprinted ? '' : '___________ KG')}
                  </p>
                </div>

                <div className="pt-1">
                  <span className={`font-black text-black block text-[10.5px] mb-0.5 ${isPreprinted ? 'opacity-0' : ''}`}>Others:</span>
                  <div className="space-y-2">
                    {[...Array(othersLineCount)].map((_, idx) => (
                      <div key={idx} className={`border-b h-2 ${isPreprinted ? 'border-transparent' : 'border-black'}`} />
                    ))}
                  </div>
                </div>

                <div className="pt-2">
                  <span className={`font-black text-black block text-[10.5px] ${isPreprinted ? 'opacity-0' : ''}`}>Next Visit</span>
                  <p className={`font-mono font-black border-b border-black pb-0.5 text-xs ${
                    isMono ? 'text-black' : 'text-[#D91B36]'
                  }`}>
                    {prescription.followUpDate || (isPreprinted ? '' : '___________')}
                  </p>
                </div>
              </div>

              {/* Vertical Warning Text Along Divider Line */}
              {!isPreprinted && (
                <div className={`absolute -right-3 bottom-10 transform rotate-90 origin-bottom-right pointer-events-none select-none font-black tracking-[0.2em] text-[9.5px] uppercase whitespace-nowrap ${
                  isMono ? 'text-black' : 'text-[#D91B36]'
                }`}>
                  NOT VALID FOR COURT
                </div>
              )}
            </div>

            {/* RIGHT COLUMN: Prescription Writeup & Rx Area (col-span-9) */}
            <div className="col-span-9 pl-2 relative flex flex-col justify-between min-h-[460px]">
              {/* Dashed Horizontal Background Grid Lines */}
              {!isPreprinted && (
                <div className="absolute inset-0 pointer-events-none opacity-20 space-y-6 pt-8">
                  {[...Array(medCount >= 8 ? 8 : 12)].map((_, i) => (
                    <div key={i} className="border-b border-dashed border-slate-300 w-full" />
                  ))}
                </div>
              )}

              {/* Foreground Prescription Content */}
              <div className="relative z-10 space-y-2.5">
                {/* Rx Symbol */}
                <div className={`flex items-center gap-2 ${isPreprinted ? 'opacity-0' : ''}`}>
                  <span className="text-3xl sm:text-4xl font-serif font-black text-black tracking-tight italic">
                    R<sub>x</sub>
                  </span>
                </div>

                {/* Chief Complaints & Diagnosis (if entered) */}
                {(prescription.chiefComplaints || prescription.diagnosis) && (
                  <div className="bg-white p-2 text-xs space-y-0.5 my-1 border-b border-slate-200">
                    {prescription.chiefComplaints && (
                      <p className="text-black font-semibold">
                        <strong className="text-black">Chief Complaints:</strong> {prescription.chiefComplaints}
                      </p>
                    )}
                    {prescription.diagnosis && (
                      <p className="font-extrabold text-black">
                        <strong>Clinical Diagnosis:</strong> {prescription.diagnosis}
                      </p>
                    )}
                  </div>
                )}

                {/* Prescribed Drugs List */}
                {medCount >= 8 ? (
                  /* High Density 2-Column Grid for 8+ Medicines */
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    {prescription.medicines.map((med, idx) => (
                      <div
                        key={`${med.id || 'med'}-${idx}`}
                        className="bg-transparent p-1.5 px-2 text-[11px] leading-snug flex flex-col justify-between border-b border-slate-200/80"
                      >
                        <div className="font-black text-black flex items-start gap-1">
                          <span className="font-mono font-black shrink-0 text-black">{idx + 1}.</span>
                          <span className="truncate">{med.name}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-black font-bold mt-0.5">
                          <span className="bg-slate-100 px-1.5 py-0.2 rounded font-mono text-black font-extrabold">
                            {med.dosage}
                          </span>
                          <span className="font-black text-black">
                            {med.frequency}
                          </span>
                          <span className="font-mono text-black font-bold">({med.duration})</span>
                        </div>
                        {med.instructions && (
                          <p className="text-black italic font-medium text-[9.5px] mt-0.5 truncate">
                            • {med.instructions}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  /* Single Column List for 1 to 7 Medicines */
                  <div className="space-y-2 pt-1">
                    {prescription.medicines.map((med, idx) => (
                      <div
                        key={`${med.id || 'med'}-${idx}`}
                        className={`bg-transparent text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 border-b border-slate-200/80 pb-2 ${
                          medCount <= 2
                            ? 'p-2 text-sm'
                            : medCount <= 4
                            ? 'p-1.5 text-xs'
                            : 'p-1 text-xs'
                        }`}
                      >
                        <div className="font-black text-black flex items-center gap-1.5">
                          <span className="font-mono font-black text-black">{idx + 1}.</span>
                          <span>{med.name}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-black font-bold">
                          <span className="bg-slate-100 px-2 py-0.5 rounded font-mono text-black text-[11px] font-extrabold">
                            {med.dosage}
                          </span>
                          <span className="font-black text-black">
                            {med.frequency}
                          </span>
                          <span className="font-mono text-black text-[11px]">
                            ({med.duration})
                          </span>
                          {med.instructions && (
                            <span className="text-black italic font-semibold text-[11px]">
                              • {med.instructions}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Lab Tests Advised */}
                {prescription.labOrders && prescription.labOrders.length > 0 && (
                  <div className="pt-1 text-xs">
                    <strong className="text-black block mb-0.5 uppercase font-black text-[11px]">
                      🔬 Lab Tests / Investigations Advised:
                    </strong>
                    <div className="flex flex-wrap gap-1">
                      {prescription.labOrders.map((test, i) => (
                        <span
                          key={i}
                          className="font-black px-2 py-0.5 rounded text-[10px] border bg-white text-black border-black"
                        >
                          {test}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Advice & Special Instructions */}
                {prescription.specialInstructions && (
                  <div className="pt-1 text-xs">
                    <strong className="text-black block uppercase font-black text-[11px]">Doctor's Advice:</strong>
                    <p className="text-black font-semibold italic text-[11px]">{prescription.specialInstructions}</p>
                  </div>
                )}
              </div>

              {/* Digital Doctor Signature Box */}
              <div className="relative z-10 pt-3 flex items-end justify-between border-t border-black mt-auto">
                {qrUrl && (
                  <div className="flex items-center gap-2">
                    <img src={qrUrl} alt="Rx QR" className="w-11 h-11 border border-black rounded p-0.5 bg-white" />
                    <span className="text-[8.5px] font-mono text-black font-bold leading-tight">
                      AHC Verified Record<br />Ref: {prescription.id}
                    </span>
                  </div>
                )}

                <div className="text-center w-48 border-t-2 border-black pt-0.5">
                  <p className="font-black text-xs text-black">
                    {prescription.doctorName || 'Dr. Farrukh Iqbal'}
                  </p>
                  <p className="text-[9px] text-black font-black uppercase">
                    Doctor's Signature & Stamp
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* BOTTOM FOOTER SECTION */}
        <div className={`border-t-2 pt-1.5 mt-2 text-center space-y-0.5 ${
          isPreprinted ? 'border-transparent opacity-0 pointer-events-none' : 'border-black text-black'
        }`}>
          <p className="font-black text-[11px] uppercase tracking-widest">
            C O N S U L T A T I O N &nbsp; B Y &nbsp; A P P O I N T M E N T
          </p>
          <p className="font-extrabold text-xs font-mono">
            0423-6630654 &nbsp;|&nbsp; 0304-4441447
          </p>
          <p className="text-[10px] font-bold">
            Al-Shaafi Healthcare, 1-B, Guldasht Town Zarar Shaheed Road Lahore Cantt.
          </p>
        </div>
      </div>
    </div>
  );
};

// --- Lab Report Printable ---
const LabReportPrintout: React.FC<{ labOrder: LabTestOrder; qrUrl: string; settings: any; isMonochrome?: boolean }> = ({
  labOrder,
  qrUrl,
  settings,
  isMonochrome = false,
}) => {
  return (
    <div className={`relative w-full min-w-[680px] sm:min-w-0 max-w-[210mm] min-h-[297mm] h-[297mm] mx-auto bg-white border shadow-2xl rounded-sm print-a4-sheet font-sans text-slate-900 print:border-none print:shadow-none print:p-0 overflow-hidden flex flex-col justify-between ${
      isMonochrome ? 'border-slate-800 text-black' : 'border-slate-200'
    }`}>
      <AlShaafiWatermark isMonochrome={isMonochrome} />

      <div className="relative z-10 p-5 sm:p-7 flex-1 flex flex-col justify-between h-full">
        <div>
          <div className={`flex items-start justify-between border-b-2 pb-4 mb-4 ${
            isMonochrome ? 'border-black' : 'border-[#D91B36]'
          }`}>
            <AlShaafiLogoHeader size="lg" isMonochrome={isMonochrome} />
            <div className="text-right text-xs text-slate-700 space-y-1">
              <p className="font-bold text-slate-900">Department of Clinical Pathology</p>
              <p className={`font-mono font-black ${isMonochrome ? 'text-black' : 'text-[#D91B36]'}`}>Lab Order: {labOrder.id}</p>
              <p className="text-[10px] text-slate-700 font-bold">Date: {new Date(labOrder.orderedAt).toLocaleDateString()}</p>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-300 rounded-xl p-3.5 mb-5 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <span className="text-slate-600 text-[10px] font-bold block uppercase">Patient Name</span>
              <span className="font-bold text-slate-900">{labOrder.patientName}</span>
            </div>
            <div>
              <span className="text-slate-600 text-[10px] font-bold block uppercase">Patient ID</span>
              <span className="font-mono font-bold text-slate-900">{labOrder.patientId}</span>
            </div>
            <div>
              <span className="text-slate-600 text-[10px] font-bold block uppercase">Referred By</span>
              <span className={`font-bold ${isMonochrome ? 'text-black' : 'text-[#D91B36]'}`}>{labOrder.doctorName}</span>
            </div>
            <div>
              <span className="text-slate-600 text-[10px] font-bold block uppercase">Test Category</span>
              <span className="font-bold text-slate-900">{labOrder.category}</span>
            </div>
          </div>

          <div className="mb-6">
            <h3 className="text-base font-extrabold text-slate-900 mb-2 border-b border-slate-300 pb-1">
              Test Report: {labOrder.testName}
            </h3>
            <p className={`text-xs text-slate-900 mb-4 p-3 rounded-lg border font-bold ${
              isMonochrome ? 'bg-white border-slate-800' : 'bg-rose-50/80 border-rose-200'
            }`}>
              <strong>Summary / Impression:</strong> {labOrder.resultSummary || 'Normal findings recorded.'}
            </p>

            {labOrder.detailedResults && labOrder.detailedResults.length > 0 && (
              <div className="overflow-x-auto border border-slate-300 rounded-lg mb-6">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-900 font-black uppercase text-[10px] border-b border-slate-300">
                    <tr>
                      <th className="p-3">Test Parameter</th>
                      <th className="p-3">Observed Value</th>
                      <th className="p-3">Unit</th>
                      <th className="p-3">Reference Range</th>
                      <th className="p-3">Flag / Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {labOrder.detailedResults.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="p-3 font-bold text-slate-900">{item.parameter}</td>
                        <td
                          className={`p-3 font-mono font-black ${
                            isMonochrome
                              ? 'text-black'
                              : item.status === 'abnormal'
                              ? 'text-amber-800'
                              : item.status === 'critical'
                              ? 'text-red-700'
                              : 'text-slate-900'
                          }`}
                        >
                          {item.value}
                        </td>
                        <td className="p-3 text-slate-700 font-mono font-bold">{item.unit}</td>
                        <td className="p-3 text-slate-800 font-mono font-bold">{item.referenceRange}</td>
                        <td className="p-3">
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[10px] font-black uppercase border ${
                              isMonochrome
                                ? 'bg-white text-black border-black'
                                : item.status === 'normal'
                                ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                                : item.status === 'abnormal'
                                ? 'bg-amber-100 text-amber-900 border-amber-300'
                                : 'bg-red-100 text-red-900 border-red-300'
                            }`}
                          >
                            {item.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className={`border-t-2 pt-3 text-center space-y-0.5 ${
          isMonochrome ? 'border-black text-black' : 'border-[#D91B36] text-[#D91B36]'
        }`}>
          <p className="font-black text-xs uppercase tracking-widest">
            C O N S U L T A T I O N &nbsp; B Y &nbsp; A P P O I N T M E N T
          </p>
          <p className="font-extrabold text-sm font-mono">
            0423-6630654 &nbsp;|&nbsp; 0304-4441447
          </p>
          <p className="text-[11px] font-bold">
            Al-Shaafi Healthcare, 1-B, Guldasht Town Zarar Shaheed Road Lahore Cantt.
          </p>
        </div>
      </div>
    </div>
  );
};

// Circular Official PAID Stamp for Bills
const PaidStamp: React.FC<{ isPaid?: boolean; isMonochrome?: boolean }> = ({ isPaid = true, isMonochrome = false }) => {
  if (!isPaid) return null;
  const stampColor = isMonochrome ? '#000000' : '#C81E2B';
  return (
    <div className="flex items-center justify-center pointer-events-none select-none my-1">
      <svg
        className="w-24 h-24 transform -rotate-12"
        style={{ transform: 'rotate(-12deg)' }}
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Outer Circular Ring */}
        <circle cx="60" cy="60" r="54" stroke={stampColor} strokeWidth="2.5" strokeDasharray="3 3" />
        {/* Inner Solid Ring */}
        <circle cx="60" cy="60" r="47" stroke={stampColor} strokeWidth="1.8" />

        {/* Top 3 Stars */}
        <g fill={stampColor}>
          <path d="M42 24 L43 27 L46 27.5 L43.5 29.5 L44.5 32.5 L42 31 L39.5 32.5 L40.5 29.5 L38 27.5 L41 27 Z" />
          <path d="M60 20 L61.5 24 L65.5 24.5 L62.5 27.5 L63.5 31.5 L60 29.5 L56.5 31.5 L57.5 27.5 L54.5 24.5 L58.5 24 Z" />
          <path d="M78 24 L79 27 L82 27.5 L79.5 29.5 L80.5 32.5 L78 31 L75.5 32.5 L76.5 29.5 L74 27.5 L77 27 Z" />
        </g>

        {/* Center Rectangular Banner */}
        <rect x="18" y="44" width="84" height="32" rx="4" fill={stampColor} fillOpacity="0.08" stroke={stampColor} strokeWidth="2" />
        <text x="60" y="67" textAnchor="middle" fill={stampColor} fontSize="20" fontWeight="900" fontFamily="Arial, Helvetica, sans-serif" letterSpacing="3">
          PAID
        </text>

        {/* Bottom 3 Stars */}
        <g fill={stampColor}>
          <path d="M42 94 L43 97 L46 97.5 L43.5 99.5 L44.5 102.5 L42 101 L39.5 102.5 L40.5 99.5 L38 97.5 L41 97 Z" />
          <path d="M60 98 L61.5 102 L65.5 102.5 L62.5 105.5 L63.5 109.5 L60 107.5 L56.5 109.5 L57.5 105.5 L54.5 102.5 L58.5 102 Z" />
          <path d="M78 94 L79 97 L82 97.5 L79.5 99.5 L80.5 102.5 L78 101 L75.5 102.5 L76.5 99.5 L74 97.5 L77 97 Z" />
        </g>
      </svg>
    </div>
  );
};

// Handwritten Stylized Digital Signature Graphic
const StylizedSignature: React.FC<{ isMonochrome?: boolean }> = ({ isMonochrome = false }) => {
  return (
    <svg className="w-28 h-9 mx-auto" viewBox="0 0 140 45" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M15 32 C25 14, 30 9, 40 11 C50 13, 35 40, 45 38 C55 35, 65 16, 75 20 C85 24, 80 36, 95 34 C105 32, 118 14, 128 22 C132 26, 110 38, 132 40"
        stroke={isMonochrome ? '#000000' : '#111827'}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

// --- Patient Bill / Invoice Printable ---
const BillInvoicePrintout: React.FC<{
  bill: PatientBill;
  qrUrl: string;
  settings: any;
  isMonochrome?: boolean;
  isPreprinted?: boolean;
}> = ({ bill, qrUrl, settings, isMonochrome = false, isPreprinted = false }) => {
  const serviceName = bill.serviceName || bill.items[0]?.description || 'SpeeCh Therapy Sessions';
  const servicePeriod = bill.servicePeriod || (bill.items[0]?.quantity > 1 ? `${bill.items[0]?.quantity} Days` : '12 Days');
  const serviceDescription =
    bill.serviceDescription ||
    bill.notes ||
    `${serviceName} provided to the patient for improved communication and speech development.`;

  return (
    <div
      className={`relative w-full min-w-[680px] sm:min-w-0 max-w-[210mm] min-h-[297mm] mx-auto p-6 sm:p-8 rounded-none bg-white shadow-xl print-a4-sheet font-sans print:border-none print:shadow-none print:p-0 print:m-0 flex flex-col ${
        isPreprinted
          ? 'bg-transparent text-black border-transparent'
          : isMonochrome
          ? 'border-2 border-black text-black'
          : 'border-2 border-[#C81E2B] text-black'
      }`}
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      {!isPreprinted && <AlShaafiWatermark isMonochrome={isMonochrome} />}

      <div className="relative z-10 flex-1 flex flex-col justify-between">
        <div>
          {/* Top Header */}
          {!isPreprinted && (
            <div className="flex flex-col mb-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
                {/* Left: Al-Shaafi Healthcare Official Logo */}
                <div className="flex items-center">
                  <AHCLogo size="md" showText={true} isMonochrome={isMonochrome} />
                </div>

                {/* Right: Hospital Contact Details */}
                <div className="text-right text-[11px] font-bold space-y-0.5 leading-tight text-black">
                  <div className="flex items-center justify-end gap-1.5 font-bold">
                    <MapPin className={`w-3.5 h-3.5 shrink-0 ${isMonochrome ? 'text-black' : 'text-[#C81E2B]'}`} />
                    <span className="text-black">1-B Guldasta Town, Lahore Cantt.</span>
                  </div>
                  <div className="flex items-center justify-end gap-1.5 font-bold">
                    <Phone className={`w-3.5 h-3.5 shrink-0 ${isMonochrome ? 'text-black' : 'text-[#C81E2B]'}`} />
                    <span className="text-black">0304-4441447</span>
                  </div>
                  <div className="flex items-center justify-end gap-1.5 font-bold">
                    <Mail className={`w-3.5 h-3.5 shrink-0 ${isMonochrome ? 'text-black' : 'text-[#C81E2B]'}`} />
                    <span className="text-black">info@alshaafi.pk</span>
                  </div>
                  <div className="flex items-center justify-end gap-1.5 font-bold">
                    <Globe className={`w-3.5 h-3.5 shrink-0 ${isMonochrome ? 'text-black' : 'text-[#C81E2B]'}`} />
                    <span className="text-black">www.alshaafi.pk</span>
                  </div>
                </div>
              </div>

              {/* Center Red Line with BILL / INVOICE Badge */}
              <div className="relative flex items-center justify-center my-2">
                <div className={`w-full border-t-2 ${isMonochrome ? 'border-black' : 'border-[#C81E2B]'}`}></div>
                <div
                  className={`absolute px-6 py-0.5 rounded-none text-white font-black text-xs sm:text-sm tracking-widest uppercase shadow-xs ${
                    isMonochrome ? 'bg-black' : 'bg-[#C81E2B]'
                  }`}
                >
                  BILL / INVOICE
                </div>
              </div>
            </div>
          )}

          {/* Patient & Invoice Meta Box - Squared Corners */}
          <div
            className={`rounded-none border p-3 sm:p-3.5 mb-3 text-xs ${
              isPreprinted
                ? 'border-transparent'
                : isMonochrome
                ? 'border-black bg-white'
                : 'border-[#C81E2B]/50 bg-white shadow-2xs'
            }`}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-1.5">
              {/* Left Column: Invoice Meta */}
              <div className="space-y-1">
                <div className="flex justify-between items-baseline border-b border-dotted border-slate-300 pb-0.5">
                  <span className="font-bold text-black">Invoice No.</span>
                  <span className={`font-black ${isMonochrome ? 'text-black' : 'text-black'}`}>
                    {bill.invoiceNo || bill.billNumber}
                  </span>
                </div>
                <div className="flex justify-between items-baseline border-b border-dotted border-slate-300 pb-0.5">
                  <span className="font-bold text-black">Date</span>
                  <span className={`font-black ${isMonochrome ? 'text-black' : 'text-black'}`}>
                    {formatBillDate(bill.date)}
                  </span>
                </div>
                {bill.time && (
                  <div className="flex justify-between items-baseline border-b border-dotted border-slate-300 pb-0.5">
                    <span className="font-bold text-black">Time</span>
                    <span className={`font-black ${isMonochrome ? 'text-black' : 'text-black'}`}>
                      {formatBillTime(bill.time)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between items-baseline border-b border-dotted border-slate-300 pb-0.5">
                  <span className="font-bold text-black">MR No.</span>
                  <span className={`font-black ${isMonochrome ? 'text-black' : 'text-black'}`}>
                    {bill.mrNumber || bill.patientId}
                  </span>
                </div>
                <div className="flex justify-between items-baseline">
                  <span className="font-bold text-black">Receipt No.</span>
                  <span className={`font-black ${isMonochrome ? 'text-black' : 'text-black'}`}>
                    {bill.receiptNo || ('RCP-' + (bill.invoiceNo || bill.billNumber).replace(/^(INV-|AHC-)/, ''))}
                  </span>
                </div>
              </div>

              {/* Right Column: Patient Info */}
              <div className="space-y-1">
                <div className="flex justify-between items-baseline border-b border-dotted border-slate-300 pb-0.5">
                  <span className="font-bold text-black">Patient Name</span>
                  <span
                    className={`font-black uppercase tracking-wide text-xs sm:text-sm ${
                      isMonochrome ? 'text-black' : 'text-black'
                    }`}
                  >
                    {bill.patientName}
                  </span>
                </div>
                <div className="flex justify-between items-baseline border-b border-dotted border-slate-300 pb-0.5">
                  <span className="font-bold text-black">Father Name</span>
                  <span className={`font-black ${isMonochrome ? 'text-black' : 'text-black'}`}>
                    {bill.fatherName || 'Ahmed Hammad'}
                  </span>
                </div>
                <div className="flex justify-between items-baseline border-b border-dotted border-slate-300 pb-0.5">
                  <span className="font-bold text-black">Age / Gender</span>
                  <span className={`font-black ${isMonochrome ? 'text-black' : 'text-black'}`}>
                    {bill.patientAge && bill.patientAge !== '—'
                      ? `${bill.patientAge} ${typeof bill.patientAge === 'number' ? 'Yrs' : ''}`
                      : '—'}{' '}
                    / {bill.patientGender && bill.patientGender !== '—' ? bill.patientGender : '—'}
                  </span>
                </div>
                <div className="flex justify-between items-baseline">
                  <span className="font-bold text-black">Contact No.</span>
                  <span className={`font-black ${isMonochrome ? 'text-black' : 'text-black'}`}>
                    {bill.patientPhone && bill.patientPhone !== '—' ? bill.patientPhone : '—'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* SERVICE DETAILS Box - Squared Corners */}
          <div
            className={`rounded-none border p-3.5 mb-3 relative overflow-hidden ${
              isPreprinted
                ? 'border-transparent'
                : isMonochrome
                ? 'border-black bg-white'
                : 'border-[#C81E2B]/50 bg-white shadow-2xs'
            }`}
          >
            {!isPreprinted && (
              <div
                className={`inline-flex items-center gap-1.5 text-white text-[10.5px] font-black px-3 py-0.5 rounded-none uppercase tracking-wider mb-2.5 shadow-2xs ${
                  isMonochrome ? 'bg-black' : 'bg-[#C81E2B]'
                }`}
              >
                <ClipboardList className="w-3 h-3" />
                <span>SERVICE DETAILS</span>
              </div>
            )}

            <div className="flex items-center justify-between gap-4">
              {/* Left Details */}
              <div className="flex-1 space-y-1 text-xs">
                <div className="flex items-baseline gap-4 py-0.5 border-b border-dotted border-slate-300">
                  <span className="font-bold text-black w-28 shrink-0">Service Name</span>
                  <span className={`font-black ${isMonochrome ? 'text-black' : 'text-black'}`}>
                    {serviceName}
                  </span>
                </div>

                <div className="flex items-baseline gap-4 py-0.5 border-b border-dotted border-slate-300">
                  <span className="font-bold text-black w-28 shrink-0">Service Period</span>
                  <span className={`font-black ${isMonochrome ? 'text-black' : 'text-black'}`}>
                    {servicePeriod}
                  </span>
                </div>

                <div className="flex items-start gap-4 py-0.5">
                  <span className="font-bold text-black w-28 shrink-0">Description</span>
                  <span className="text-[12px] text-black leading-relaxed font-semibold">
                    {serviceDescription}
                  </span>
                </div>
              </div>

              {/* Right Speech Therapy / Clinical SVG Artwork matching image */}
              {!isPreprinted && (
                <div className="shrink-0 w-20 h-20 sm:w-24 sm:h-24 flex items-center justify-center pointer-events-none">
                  <svg className="w-full h-full" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                    {/* Person Head Profile */}
                    <path
                      d="M42 22C31.5 22 23 30.5 23 41C23 46.5 25.5 51.5 29.5 55L29.5 63C29.5 64.5 31 65.5 32.5 65.5L38.5 65.5C38.5 70 40.5 74 43.5 77L45.5 79C46 79.5 47 79.5 47.5 79L48.5 71C53.5 71 57.5 68 59.5 63C60 62 61 61.5 62 61.5H63.5C65 61.5 66 60 65.5 58.5L63.5 52C66 48.5 67.5 44.5 67.5 41C67.5 30.5 59 22 48.5 22H42Z"
                      fill={isMonochrome ? '#E2E8F0' : '#FECDD3'}
                    />
                    {/* Speech Wave Arc 1 */}
                    <path
                      d="M71 36C73 38 74 40.5 74 43C74 45.5 73 48 71 50"
                      stroke={isMonochrome ? '#000000' : '#F87171'}
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                    {/* Speech Wave Arc 2 */}
                    <path
                      d="M77 31C80 34 82 38.5 82 43C82 47.5 80 52 77 55"
                      stroke={isMonochrome ? '#000000' : '#F87171'}
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                    {/* Speech Wave Arc 3 */}
                    <path
                      d="M83 26C88 30.5 90 36.5 90 43C90 49.5 88 55.5 83 60"
                      stroke={isMonochrome ? '#000000' : '#F87171'}
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                    {/* Speech Bubble Above */}
                    <path
                      d="M72 14C72 9.5 76.5 6 82 6C87.5 6 92 9.5 92 14C92 16.5 90.5 18.7 88.5 20.1L89 24L84.5 21.7C83.7 21.9 82.9 22 82 22C76.5 22 72 18.5 72 14Z"
                      fill={isMonochrome ? '#CBD5E1' : '#FCA5A5'}
                    />
                    <circle cx="78.5" cy="14" r="1.2" fill="#FFFFFF" />
                    <circle cx="82" cy="14" r="1.2" fill="#FFFFFF" />
                    <circle cx="85.5" cy="14" r="1.2" fill="#FFFFFF" />
                  </svg>
                </div>
              )}
            </div>
          </div>

          {/* Line Items Table - Squared Corners */}
          <div
            className={`relative mb-3 overflow-hidden rounded-none border ${
              isPreprinted
                ? 'border-transparent'
                : isMonochrome
                ? 'border-black bg-white'
                : 'border-[#C81E2B]/50 bg-white shadow-2xs'
            }`}
          >
            <table className="w-full text-left text-xs border-collapse relative z-10">
              <thead>
                <tr
                  className={`text-white font-black uppercase text-[10.5px] tracking-wider rounded-none ${
                    isMonochrome ? 'bg-black' : 'bg-[#C81E2B]'
                  }`}
                >
                  <th className="py-2.5 px-3 w-14 text-center">S. No.</th>
                  <th className="py-2.5 px-3 text-left">DESCRIPTION</th>
                  <th className="py-2.5 px-3 text-center w-48">PER DAY CHARGES (PKR)</th>
                  <th className="py-2.5 px-3 text-center w-28">NO. OF DAYS</th>
                  <th className="py-2.5 px-3 text-right w-40">TOTAL AMOUNT (PKR)</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isMonochrome ? 'divide-slate-300' : 'divide-red-200/80'}`}>
                {bill.items.map((item, idx) => (
                  <tr key={`${item.id || 'item'}-${idx}`} className="border-b border-dashed border-red-200/60 font-bold text-black">
                    <td className="py-2.5 px-3 text-center font-bold text-black">{idx + 1}</td>
                    <td className="py-2.5 px-3 font-bold text-black">{item.description}</td>
                    <td className="py-2.5 px-3 text-center font-mono font-bold text-black">{item.unitPrice.toLocaleString()}</td>
                    <td className="py-2.5 px-3 text-center font-mono font-bold text-black">{item.quantity}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-black text-black">{item.total.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Payment Method & Financial Summary Grid - Squared Corners */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 mb-3 items-stretch">
            {/* Left: Payment Method Box */}
            <div
              className={`sm:col-span-5 rounded-none border overflow-hidden flex flex-col justify-between ${
                isPreprinted
                  ? 'border-transparent'
                  : isMonochrome
                  ? 'border-black bg-white'
                  : 'border-[#C81E2B]/50 bg-white shadow-2xs'
              }`}
            >
              {!isPreprinted && (
                <div
                  className={`px-3 py-1.5 text-white font-black text-xs uppercase tracking-wider flex items-center gap-1.5 rounded-none ${
                    isMonochrome ? 'bg-black' : 'bg-[#C81E2B]'
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>PAYMENT METHOD</span>
                </div>
              )}

              <div className="p-3 grid grid-cols-2 gap-x-2 gap-y-2 text-xs font-bold text-black flex-1 content-center">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`w-3.5 h-3.5 rounded-none border flex items-center justify-center text-[9px] font-black ${
                      bill.paymentMode === 'Cash'
                        ? isMonochrome
                          ? 'border-black bg-black text-white'
                          : 'border-[#C81E2B] bg-[#C81E2B] text-white'
                        : 'border-black bg-white text-transparent'
                    }`}
                  >
                    ✓
                  </span>
                  <span className="text-black">Cash</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <span
                    className={`w-3.5 h-3.5 rounded-none border flex items-center justify-center text-[9px] font-black ${
                      bill.paymentMode === 'EasyPaisa' || bill.paymentMode === 'Online / EasyPaisa'
                        ? isMonochrome
                          ? 'border-black bg-black text-white'
                          : 'border-[#C81E2B] bg-[#C81E2B] text-white'
                        : 'border-black bg-white text-transparent'
                    }`}
                  >
                    ✓
                  </span>
                  <span className="text-black">EasyPaisa</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <span
                    className={`w-3.5 h-3.5 rounded-none border flex items-center justify-center text-[9px] font-black ${
                      bill.paymentMode === 'Card'
                        ? isMonochrome
                          ? 'border-black bg-black text-white'
                          : 'border-[#C81E2B] bg-[#C81E2B] text-white'
                        : 'border-black bg-white text-transparent'
                    }`}
                  >
                    ✓
                  </span>
                  <span className="text-black">Card</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <span
                    className={`w-3.5 h-3.5 rounded-none border flex items-center justify-center text-[9px] font-black ${
                      bill.paymentMode === 'Bank Transfer'
                        ? isMonochrome
                          ? 'border-black bg-black text-white'
                          : 'border-[#C81E2B] bg-[#C81E2B] text-white'
                        : 'border-black bg-white text-transparent'
                    }`}
                  >
                    ✓
                  </span>
                  <span className="text-black">Bank Transfer</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <span
                    className={`w-3.5 h-3.5 rounded-none border flex items-center justify-center text-[9px] font-black ${
                      bill.paymentMode === 'JazzCash'
                        ? isMonochrome
                          ? 'border-black bg-black text-white'
                          : 'border-[#C81E2B] bg-[#C81E2B] text-white'
                        : 'border-black bg-white text-transparent'
                    }`}
                  >
                    ✓
                  </span>
                  <span className="text-black">JazzCash</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <span
                    className={`w-3.5 h-3.5 rounded-none border flex items-center justify-center text-[9px] font-black ${
                      bill.paymentMode === 'Other' || bill.paymentMode === 'Insurance' || bill.paymentMode === 'Credit'
                        ? isMonochrome
                          ? 'border-black bg-black text-white'
                          : 'border-[#C81E2B] bg-[#C81E2B] text-white'
                        : 'border-black bg-white text-transparent'
                    }`}
                  >
                    ✓
                  </span>
                  <span className="text-black">Other: _____</span>
                </div>
              </div>
            </div>

            {/* Right: Financial Summary Grid - Squared Corners */}
            <div
              className={`sm:col-span-7 rounded-none border overflow-hidden text-xs ${
                isPreprinted
                  ? 'border-transparent'
                  : isMonochrome
                  ? 'border-black bg-white'
                  : 'border-[#C81E2B]/50 bg-white shadow-2xs'
              }`}
            >
              <div className="divide-y divide-slate-200">
                <div className="flex justify-between items-center px-4 py-1 bg-white font-bold text-black">
                  <span>Subtotal</span>
                  <span className="font-mono font-bold text-black">PKR {bill.subtotal.toLocaleString()}</span>
                </div>

                <div className="flex justify-between items-center px-4 py-1 bg-white font-bold text-black">
                  <span>Discount</span>
                  <span className="font-mono font-bold text-black">PKR {bill.discount.toLocaleString()}</span>
                </div>

                <div
                  className={`flex justify-between items-center px-4 py-1.5 font-black text-white rounded-none ${
                    isMonochrome ? 'bg-black' : 'bg-[#C81E2B]'
                  }`}
                >
                  <span className="uppercase tracking-wider text-xs sm:text-sm">GRAND TOTAL</span>
                  <span className="font-mono font-black text-sm sm:text-base">PKR {bill.grandTotal.toLocaleString()}</span>
                </div>

                <div className="flex justify-between items-center px-4 py-1 bg-white font-bold text-black">
                  <span>Amount Paid</span>
                  <span className="font-mono font-bold text-black">PKR {bill.amountPaid.toLocaleString()}</span>
                </div>

                <div className="flex justify-between items-center px-4 py-1 bg-white font-bold text-black">
                  <span>Balance</span>
                  <span className="font-mono font-black text-black">
                    PKR {bill.balanceDue.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Amount in Words Box - Squared Corners */}
          <div
            className={`rounded-none border p-2.5 mb-3 flex items-center gap-3 text-xs ${
              isPreprinted
                ? 'border-transparent'
                : isMonochrome
                ? 'border-black bg-white'
                : 'border-[#C81E2B]/50 bg-red-50/30'
            }`}
          >
            {!isPreprinted && (
              <div
                className={`w-6 h-6 rounded-none flex items-center justify-center shrink-0 ${
                  isMonochrome ? 'bg-black text-white' : 'bg-[#C81E2B] text-white'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
              </div>
            )}
            <div className="flex flex-wrap items-baseline gap-1.5">
              <span className="font-bold text-black">Amount in Words:</span>
              <span
                className={`font-black text-xs sm:text-sm uppercase tracking-wide ${
                  isMonochrome ? 'text-black' : 'text-black'
                }`}
              >
                {bill.amountInWords || numberToWordsPKR(bill.grandTotal)}
              </span>
            </div>
          </div>

          {/* Terms, PAID Stamp, Signature Section */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center mb-1 pt-1 text-xs">
            {/* Left: Terms & Notes (5 cols) */}
            <div className="sm:col-span-5 space-y-1">
              <div
                className={`font-black uppercase tracking-wider text-[11px] ${
                  isMonochrome ? 'text-black' : 'text-[#C81E2B]'
                }`}
              >
                TERMS &amp; NOTES
              </div>
              <ul className="text-[10.5px] space-y-0.5 text-black font-semibold list-disc list-inside leading-tight">
                <li>This bill is valid for the service period mentioned above.</li>
                <li>Please keep this bill for future reference.</li>
                <li>In case of any query, contact our reception.</li>
                <li>Computer generated bill, does not require signature.</li>
              </ul>
            </div>

            {/* Middle: PAID Stamp (3 cols) */}
            <div className="sm:col-span-3 flex items-center justify-center">
              {!isPreprinted && bill.paymentStatus === 'Paid' && (
                <PaidStamp isPaid={true} isMonochrome={isMonochrome} />
              )}
            </div>

            {/* Right: Signature (4 cols) */}
            <div className="sm:col-span-4 text-center flex flex-col items-center justify-end">
              {!isPreprinted && <StylizedSignature isMonochrome={isMonochrome} />}
              <div className="w-36 border-b border-dashed border-black mb-1"></div>
              <span className="text-[11px] font-black text-black block uppercase tracking-wider">
                Authorized Signature
              </span>
              <span className="text-[10px] font-black text-black block uppercase tracking-widest">
                AL-SHAAFI HEALTH CARE
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Red Banner: "Your Health, Our Priority" - Squared Corners */}
        {!isPreprinted && (
          <div
            className={`mt-3 -mx-6 -mb-6 sm:-mx-8 sm:-mb-8 rounded-none py-2 px-4 flex items-center justify-center gap-2 text-white font-serif italic text-xs sm:text-sm font-semibold shadow-inner ${
              isMonochrome ? 'bg-black' : 'bg-[#C81E2B]'
            }`}
          >
            <Heart className="w-4 h-4 fill-white text-white shrink-0" />
            <span>Your Health, Our Priority</span>
          </div>
        )}
      </div>
    </div>
  );
};

