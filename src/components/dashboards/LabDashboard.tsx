import React, { useState, useEffect } from 'react';
import { StaffUser, LabTestOrder, LabTestResultItem } from '../../types';
import { store } from '../../services/store';
import { AttendanceWidget } from '../common/AttendanceWidget';
import { PrintModal } from '../common/PrintModal';
import {
  FlaskConical,
  CheckCircle2,
  Clock,
  Printer,
  FileText,
  Plus,
  Trash2,
  AlertTriangle,
  Search,
  LogOut,
} from 'lucide-react';

interface LabDashboardProps {
  currentUser: StaffUser;
  onLogout?: () => void;
}

export const LabDashboard: React.FC<LabDashboardProps> = ({ currentUser, onLogout }) => {
  const [labOrders, setLabOrders] = useState<LabTestOrder[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<LabTestOrder | null>(null);
  const [printableOrder, setPrintableOrder] = useState<LabTestOrder | null>(null);

  // Result Entry Form State
  const [resultSummary, setResultSummary] = useState('');
  const [detailedResults, setDetailedResults] = useState<LabTestResultItem[]>([
    { parameter: 'Hemoglobin (Hb)', value: '14.0', unit: 'g/dL', referenceRange: '13.5 - 17.5', status: 'normal' },
    { parameter: 'TLC / WBC', value: '8,500', unit: '/cmm', referenceRange: '4,000 - 11,000', status: 'normal' },
  ]);

  useEffect(() => {
    const syncData = () => {
      setLabOrders(store.getLabOrders());
    };
    syncData();
    const unsubscribe = store.subscribe(syncData);
    return () => unsubscribe();
  }, []);

  const pendingOrders = labOrders.filter((l) => l.status === 'pending');
  const completedOrders = labOrders.filter((l) => l.status === 'completed');

  const handleOpenResultEntry = (order: LabTestOrder) => {
    setSelectedOrder(order);
    setResultSummary(`Pathology analysis completed for ${order.testName}. Findings within specified clinical limits.`);
    setDetailedResults([
      { parameter: `${order.testName} Parameter 1`, value: 'Normal', unit: 'Index', referenceRange: '0 - 10', status: 'normal' },
    ]);
  };

  const handleAddParameter = () => {
    setDetailedResults([
      ...detailedResults,
      { parameter: '', value: '', unit: '', referenceRange: '', status: 'normal' },
    ]);
  };

  const handleRemoveParameter = (index: number) => {
    setDetailedResults(detailedResults.filter((_, i) => i !== index));
  };

  const handleUpdateParameter = (index: number, field: keyof LabTestResultItem, value: any) => {
    setDetailedResults(
      detailedResults.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  const handleSubmitResult = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;

    store.submitLabResult(selectedOrder.id, resultSummary, currentUser.name, detailedResults);
    setSelectedOrder(null);
  };

  return (
    <div className="space-y-6">
      <AttendanceWidget currentUser={currentUser} />

      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 sm:gap-4">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200/80 dark:border-teal-800 flex items-center justify-center font-bold text-lg shrink-0">
            <FlaskConical className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">Pathology Lab &amp; Diagnostic Desk</h2>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Technician: {currentUser.name} · Central Pathology &amp; Hematology
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs w-full md:w-auto">
          <div className="bg-amber-50/80 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 border border-amber-200/80 dark:border-amber-800/70 px-3.5 py-2 rounded-xl font-semibold flex-1 sm:flex-none text-center sm:text-left">
            <span className="text-[10px] block uppercase tracking-wider text-amber-700 dark:text-amber-300">Pending Orders</span>
            <strong className="text-amber-950 dark:text-amber-100 text-sm font-bold tabular-nums">{pendingOrders.length}</strong>
          </div>
          <div className="bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 border border-emerald-200/80 dark:border-emerald-800/70 px-3.5 py-2 rounded-xl font-semibold flex-1 sm:flex-none text-center sm:text-left">
            <span className="text-[10px] block uppercase tracking-wider text-emerald-700 dark:text-emerald-300">Completed</span>
            <strong className="text-emerald-950 dark:text-emerald-100 text-sm font-bold tabular-nums">{completedOrders.length}</strong>
          </div>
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Tests Panel */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
          <div className="flex justify-between items-center border-b pb-3">
            <h3 className="font-extrabold text-slate-900 text-sm uppercase tracking-wider flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-600" /> Pending Lab Orders ({pendingOrders.length})
            </h3>
          </div>

          <div className="space-y-3">
            {pendingOrders.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No pending lab test orders.</p>
            ) : (
              pendingOrders.map((order, idx) => (
                <div
                  key={`${order.id}-${idx}`}
                  className="bg-amber-50/50 border border-amber-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-bold text-teal-800">{order.id}</span>
                      <span className="text-[10px] bg-amber-100 text-amber-900 font-bold px-2 py-0.5 rounded uppercase">
                        Pending
                      </span>
                    </div>
                    <h4 className="font-extrabold text-slate-900 text-sm mt-0.5">{order.testName}</h4>
                    <p className="text-slate-500">
                      Patient: <strong>{order.patientName}</strong> ({order.patientId}) • Ref: {order.doctorName}
                    </p>
                  </div>

                  <button
                    onClick={() => handleOpenResultEntry(order)}
                    className="bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs px-3.5 py-2.5 sm:py-2 rounded-xl transition-colors shrink-0 shadow-sm w-full sm:w-auto cursor-pointer"
                  >
                    Input Results
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Completed Tests Archive Panel */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
          <div className="flex justify-between items-center border-b pb-3">
            <h3 className="font-extrabold text-slate-900 text-sm uppercase tracking-wider flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Completed Lab Reports ({completedOrders.length})
            </h3>
          </div>

          <div className="space-y-3 max-h-[500px] overflow-y-auto">
            {completedOrders.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No completed lab reports available.</p>
            ) : (
              completedOrders.map((order, idx) => (
                <div
                  key={`${order.id}-${idx}`}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-teal-800">{order.id}</span>
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded uppercase">
                        Completed
                      </span>
                    </div>
                    <h4 className="font-bold text-slate-900 text-sm mt-0.5">{order.testName}</h4>
                    <p className="text-slate-500">Patient: {order.patientName}</p>
                  </div>

                  <button
                    onClick={() => setPrintableOrder(order)}
                    className="p-2 bg-white hover:bg-teal-600 hover:text-white border border-slate-200 rounded-lg transition-all shadow-sm"
                    title="Print Lab Report"
                  >
                    <Printer className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Result Entry Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full border border-slate-200 overflow-hidden max-h-[92vh] overflow-y-auto my-auto">
            <div className="bg-teal-900 text-white p-4 flex justify-between items-center gap-3 sticky top-0 z-10">
              <h3 className="font-extrabold text-xs sm:text-sm uppercase tracking-wider">
                Input Lab Result: {selectedOrder.testName} ({selectedOrder.patientName})
              </h3>
              <button onClick={() => setSelectedOrder(null)} className="text-slate-300 hover:text-white p-1 shrink-0 cursor-pointer">
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitResult} className="p-4 sm:p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Overall Impression / Summary
                </label>
                <textarea
                  required
                  rows={2}
                  value={resultSummary}
                  onChange={(e) => setResultSummary(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-center border-b pb-2">
                  <span className="text-xs font-bold text-slate-700 uppercase">Test Parameter Breakdown</span>
                  <button
                    type="button"
                    onClick={handleAddParameter}
                    className="text-xs font-bold text-teal-700 bg-teal-50 px-3 py-1 rounded-lg border border-teal-200"
                  >
                    + Add Parameter
                  </button>
                </div>

                {detailedResults.map((item, idx) => (
                  <div key={idx} className="bg-slate-50 p-3 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs items-center">
                    <div className="sm:col-span-4">
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-0.5 sm:hidden">Parameter</label>
                      <input
                        type="text"
                        required
                        placeholder="Parameter Name"
                        value={item.parameter}
                        onChange={(e) => handleUpdateParameter(idx, 'parameter', e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded p-2 sm:p-1.5 font-bold"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-0.5 sm:hidden">Value</label>
                      <input
                        type="text"
                        required
                        placeholder="Value"
                        value={item.value}
                        onChange={(e) => handleUpdateParameter(idx, 'value', e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded p-2 sm:p-1.5 font-mono font-bold"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-0.5 sm:hidden">Unit</label>
                      <input
                        type="text"
                        placeholder="Unit"
                        value={item.unit}
                        onChange={(e) => handleUpdateParameter(idx, 'unit', e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded p-2 sm:p-1.5 font-mono"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-0.5 sm:hidden">Reference Range</label>
                      <input
                        type="text"
                        placeholder="Ref Range"
                        value={item.referenceRange}
                        onChange={(e) => handleUpdateParameter(idx, 'referenceRange', e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded p-2 sm:p-1.5 font-mono text-[11px]"
                      />
                    </div>
                    <div className="sm:col-span-2 flex items-center justify-between gap-2">
                      <select
                        value={item.status}
                        onChange={(e) => handleUpdateParameter(idx, 'status', e.target.value)}
                        className="flex-1 sm:flex-none bg-white border border-slate-300 rounded p-2 sm:p-1 text-[11px] sm:text-[10px] font-bold"
                      >
                        <option value="normal">Normal</option>
                        <option value="abnormal">Abnormal</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => handleRemoveParameter(idx)}
                        className="text-rose-500 hover:bg-rose-50 rounded p-1.5 cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="submit"
                className="w-full bg-teal-700 hover:bg-teal-600 text-white font-extrabold text-xs py-3.5 rounded-xl uppercase tracking-wider transition-all shadow-lg"
              >
                Publish Completed Lab Report
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Printable Report Modal */}
      {printableOrder && (
        <PrintModal
          type="lab"
          data={printableOrder}
          onClose={() => setPrintableOrder(null)}
        />
      )}
    </div>
  );
};
