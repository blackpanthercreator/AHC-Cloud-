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
} from 'lucide-react';

interface SavedDocumentsArchiveProps {
  currentUser?: StaffUser | null;
}

export const SavedDocumentsArchive: React.FC<SavedDocumentsArchiveProps> = ({ currentUser }) => {
  const [documents, setDocuments] = useState<SavedDocument[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [viewingDoc, setViewingDoc] = useState<SavedDocument | null>(null);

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

    const frameDoc = iframe.contentWindow?.document || iframe.contentDocument;
    if (frameDoc) {
      frameDoc.open();
      frameDoc.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>${doc.title}</title>
            <style>
              body { font-family: system-ui, -apple-system, sans-serif; padding: 25px; color: #0f172a; }
              @media print { body { padding: 0; } }
            </style>
          </head>
          <body>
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

  const handleDownloadPdf = (doc: SavedDocument) => {
    // Generate downloadable HTML / PDF file blob
    const element = document.createElement('a');
    const file = new Blob([`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>${doc.title}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 25px; color: #1e293b; line-height: 1.5; }
            h1, h2, h3 { color: #0f172a; }
            .header { border-bottom: 2px solid #cbd5e1; padding-bottom: 12px; margin-bottom: 20px; }
            .footer { font-size: 10px; color: #64748b; margin-top: 40px; border-top: 1px solid #e2e8f0; padding-top: 10px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h2 style="margin:0; color:#D91B36;">AL-SHAAFI HEALTHCARE - SAVED PDF DOCUMENT</h2>
            <p style="margin:4px 0; font-size:12px;">Saved on: ${doc.date} | Saved By: ${doc.savedBy}</p>
          </div>
          ${doc.contentHtml}
          <div class="footer">
            Generated & Archived by AHC Cloud Hospital Portal • Document ID: ${doc.id}
          </div>
        </body>
      </html>
    `], { type: 'text/html' });
    element.href = URL.createObjectURL(file);
    element.download = `${doc.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_${doc.id}.html`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    store.addToast('PDF File Downloaded', `Downloaded document "${doc.title}"`, 'success', 'Saved Vault');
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

  const categories = ['all', 'Prescription', 'OPD Slip', 'Lab Report', 'Pharmacy Stock', 'Attendance Report'];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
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
        <div className="flex items-center gap-1 overflow-x-auto pb-1 md:pb-0 text-xs font-semibold">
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
                  className="bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 font-extrabold text-xs p-2 rounded-xl transition-all"
                  title="Download HTML / PDF"
                >
                  <Download className="w-4 h-4" />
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
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-200">
            <div className="p-4 bg-slate-900 text-white flex justify-between items-center border-b border-slate-800">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-rose-400" />
                <div>
                  <h3 className="font-bold text-sm text-white">{viewingDoc.title}</h3>
                  <p className="text-[10px] text-slate-400 font-mono">ID: {viewingDoc.id} • Saved on {viewingDoc.date}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleDownloadPdf(viewingDoc)}
                  className="bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs px-3 py-1.5 rounded-lg transition-all flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" /> Download
                </button>
                <button
                  onClick={() => handlePrintDocument(viewingDoc)}
                  className="bg-teal-600 hover:bg-teal-700 text-white font-extrabold text-xs px-3 py-1.5 rounded-lg transition-all flex items-center gap-1"
                >
                  <Printer className="w-3.5 h-3.5" /> Print
                </button>
                <button
                  onClick={() => setViewingDoc(null)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Render HTML content safely in a contained preview box */}
            <div className="p-6 overflow-y-auto flex-1 bg-slate-50">
              <div
                className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm"
                dangerouslySetInnerHTML={{ __html: viewingDoc.contentHtml }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
