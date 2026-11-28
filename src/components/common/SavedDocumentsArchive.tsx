import React, { useState, useEffect } from 'react';
import { SavedDocument, StaffUser } from '../../types';
import { store } from '../../services/store';
import {
  FileText,
  Search,
  Download,
  Printer,
  Trash2,
  Eye,
  X,
  FileCheck,
  Calendar,
  User,
  Tag,
  Sparkles,
  ShieldCheck,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { exportHtmlAsPdf } from '../../services/pdfGenerator';

interface SavedDocumentsArchiveProps {
  currentUser?: StaffUser | null;
}

export const SavedDocumentsArchive: React.FC<SavedDocumentsArchiveProps> = ({ currentUser }) => {
  const [documents, setDocuments] = useState<SavedDocument[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [viewingDoc, setViewingDoc] = useState<SavedDocument | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    const syncDocs = () => {
      setDocuments(store.getSavedDocuments());
    };
    syncDocs();
    const unsubscribe = store.subscribe(syncDocs);
    return () => unsubscribe();
  }, []);

  const handleDelete = (id: string, title: string) => {
    if (confirm(`Are you sure you want to delete "${title}" from the Saved PDF Vault?`)) {
      store.deleteSavedDocument(id);
      if (viewingDoc?.id === id) setViewingDoc(null);
    }
  };

  const handlePrintDocument = (doc: SavedDocument) => {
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
            <title>${doc.title}</title>
            ${styleTags}
            <style>
              @page { size: A4 portrait; margin: 0; }
              html, body { margin: 0; padding: 0; background: #ffffff !important; color: #000000 !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
              .print-a4-sheet { width: 210mm !important; min-height: 297mm !important; background: #ffffff !important; color: #000000 !important; margin: 0 auto !important; box-shadow: none !important; box-sizing: border-box !important; }
            </style>
          </head>
          <body class="bg-white text-black">
            ${doc.contentHtml}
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

  const handleDownloadPdf = async (doc: SavedDocument) => {
    if (downloadingId) return;
    setDownloadingId(doc.id);
    try {
      await exportHtmlAsPdf(doc.contentHtml, `${doc.title}_${doc.id}`);
      store.addToast('PDF File Downloaded', `Downloaded "${doc.title}.pdf" in A4 format`, 'success', 'Saved Vault');
    } catch (err) {
      console.error('Vault PDF export error:', err);
      store.addToast('PDF Export Notice', 'Could not generate PDF directly. Opening Print dialog instead.', 'warning', 'Saved Vault');
      handlePrintDocument(doc);
    } finally {
      setDownloadingId(null);
    }
  };

  const filteredDocs = documents.filter((doc) => {
    const matchesSearch =
      doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (doc.patientName && doc.patientName.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (doc.doctorName && doc.doctorName.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (doc.summaryText && doc.summaryText.toLowerCase().includes(searchQuery.toLowerCase())) ||
      doc.id.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCat =
      selectedCategory === 'all' ||
      doc.category.toLowerCase() === selectedCategory.toLowerCase();

    return matchesSearch && matchesCat;
  });

  const categories = ['all', 'Patient Bill', 'Prescription', 'OPD Slip', 'Lab Report', 'Pharmacy Stock', 'Attendance Report'];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-700 border border-rose-100 flex items-center justify-center font-bold text-lg shrink-0">
            <FileCheck className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <span>Saved PDF & Document Vault Session</span>
              <span className="bg-rose-100 text-rose-800 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full border border-rose-200">
                Official Archives
              </span>
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              Centralized repository for generated prescriptions, OPD slips, stock sheets, and hospital printouts.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-mono text-slate-600">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Total Vault Records: <strong className="text-slate-900">{documents.length}</strong></span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by Document Title, Patient Name, Doctor, or Doc ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
          />
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-1 md:pb-0 text-xs font-semibold">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg transition-all capitalize shrink-0 ${
                selectedCategory.toLowerCase() === cat.toLowerCase()
                  ? 'bg-slate-900 text-white font-extrabold shadow-2xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Documents Grid / Table */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredDocs.length === 0 ? (
          <div className="col-span-full bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 space-y-2">
            <FileText className="w-10 h-10 mx-auto text-slate-300" />
            <p className="text-xs italic font-medium">No saved PDF documents match your search or filter.</p>
          </div>
        ) : (
          filteredDocs.map((doc, idx) => (
            <div
              key={`${doc.id}-${idx}`}
              className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 hover:shadow-md transition-all flex flex-col justify-between group"
            >
              <div className="space-y-2">
                <div className="flex justify-between items-start gap-2">
                  <span className="font-mono text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200">
                    {doc.id}
                  </span>
                  <span className="bg-rose-50 text-rose-800 font-extrabold text-[10px] px-2 py-0.5 rounded-full border border-rose-100">
                    {doc.category}
                  </span>
                </div>

                <h3 className="font-extrabold text-slate-900 text-sm group-hover:text-rose-700 transition-colors line-clamp-2">
                  {doc.title}
                </h3>

                {doc.summaryText && (
                  <p className="text-xs text-slate-600 line-clamp-2 bg-slate-50 p-2 rounded-lg border border-slate-100">
                    {doc.summaryText}
                  </p>
                )}

                <div className="space-y-1 text-[11px] text-slate-500 pt-1 font-medium">
                  {doc.patientName && (
                    <div className="flex items-center gap-1.5 text-slate-800 font-semibold">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      <span>Patient: {doc.patientName}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>Saved: {doc.date}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-400">
                    <Tag className="w-3.5 h-3.5 text-slate-400" />
                    <span>Saved By: {doc.savedBy}</span>
                  </div>
                </div>
              </div>

              {/* Document Action Buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <button
                  onClick={() => setViewingDoc(doc)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs py-2 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5"
                >
                  <Eye className="w-3.5 h-3.5 text-slate-600" />
                  Preview
                </button>

                <button
                  onClick={() => handleDownloadPdf(doc)}
                  disabled={downloadingId === doc.id}
                  className="bg-rose-50 hover:bg-rose-100 disabled:opacity-60 text-rose-800 border border-rose-200 font-extrabold text-xs p-2 rounded-xl transition-all cursor-pointer"
                  title="Download Official A4 PDF"
                >
                  {downloadingId === doc.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                </button>

                <button
                  onClick={() => handlePrintDocument(doc)}
                  className="bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 font-extrabold text-xs p-2 rounded-xl transition-all"
                  title="Print Hard Copy"
                >
                  <Printer className="w-4 h-4" />
                </button>

                <button
                  onClick={() => handleDelete(doc.id, doc.title)}
                  className="text-slate-400 hover:text-red-600 hover:bg-red-50 p-2 rounded-xl transition-all"
                  title="Delete Document"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* PREVIEW DOCUMENT MODAL */}
      {viewingDoc && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-xs z-50 flex items-center justify-center p-2 sm:p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[94vh] flex flex-col overflow-hidden border border-slate-200">
            <div className="p-3 sm:p-4 bg-slate-900 text-white flex flex-wrap justify-between items-center gap-2 border-b border-slate-800">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="w-5 h-5 text-rose-400 shrink-0" />
                <div className="min-w-0">
                  <h3 className="font-bold text-xs sm:text-sm text-white truncate">{viewingDoc.title}</h3>
                  <p className="text-[10px] text-slate-400 font-mono truncate">ID: {viewingDoc.id} • Saved on {viewingDoc.date}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => handleDownloadPdf(viewingDoc)}
                  disabled={downloadingId === viewingDoc.id}
                  className="bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white font-extrabold text-xs px-3 py-1.5 rounded-lg transition-all flex items-center gap-1 cursor-pointer"
                >
                  {downloadingId === viewingDoc.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                  {downloadingId === viewingDoc.id ? 'Generating...' : 'Download PDF'}
                </button>
                <button
                  onClick={() => handlePrintDocument(viewingDoc)}
                  className="bg-teal-600 hover:bg-teal-700 text-white font-extrabold text-xs px-3 py-1.5 rounded-lg transition-all flex items-center gap-1 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> Print
                </button>
                <button
                  onClick={() => setViewingDoc(null)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Render HTML content safely in an isolated pure-white A4 preview box */}
            <div className="p-3 sm:p-6 overflow-auto flex-1 bg-slate-200 flex justify-start md:justify-center">
              <div
                className="bg-white text-black shadow-lg min-w-[680px] sm:min-w-0"
                style={{ backgroundColor: '#ffffff', color: '#000000', colorScheme: 'light' }}
                dangerouslySetInnerHTML={{ __html: viewingDoc.contentHtml }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
