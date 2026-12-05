import React, { useState, useEffect } from 'react';
import { StaffUser, Prescription, MedicineStock } from '../../types';
import { store } from '../../services/store';
import { AttendanceWidget } from '../common/AttendanceWidget';
import { PrintModal } from '../common/PrintModal';
import { AHCLogo } from '../common/AHCLogo';
import { exportElementAsPdf } from '../../services/pdfGenerator';
import {
  Pill,
  CheckCircle2,
  Clock,
  Printer,
  Search,
  PackageCheck,
  Plus,
  Edit2,
  Trash2,
  AlertTriangle,
  Boxes,
  FileText,
  Calendar,
  Layers,
  Palette,
  X,
  PlusCircle,
  MinusCircle,
  Download,
  LogOut,
} from 'lucide-react';

interface PharmacyDashboardProps {
  currentUser: StaffUser;
  onLogout?: () => void;
}

export const PharmacyDashboard: React.FC<PharmacyDashboardProps> = ({ currentUser, onLogout }) => {
  const [activeTab, setActiveTab] = useState<'inventory' | 'queue'>('inventory');
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [medicines, setMedicines] = useState<MedicineStock[]>([]);
  const [selectedPrintRx, setSelectedPrintRx] = useState<Prescription | null>(null);
  
  // Search and Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [alertFilter, setAlertFilter] = useState<'all' | 'low_stock' | 'expiring' | 'critical'>('all');

  const getExpiryStatus = (expiryDateStr?: string) => {
    if (!expiryDateStr) return { days: null, status: 'normal' };
    const expiry = new Date(expiryDateStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diffMs = expiry.getTime() - today.getTime();
    const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

    if (days <= 0) {
      return { days, status: 'expired' };
    } else if (days <= 90) {
      return { days, status: 'expiring_soon' };
    }
    return { days, status: 'normal' };
  };

  // Modal States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingMed, setEditingMed] = useState<MedicineStock | null>(null);
  const [isPrintStockListOpen, setIsPrintStockListOpen] = useState(false);
  const [pharmacyPrintMode, setPharmacyPrintMode] = useState<'color' | 'monochrome'>('color');

  // Form State
  const [medForm, setMedForm] = useState<Omit<MedicineStock, 'id'>>({
    sNo: 1,
    name: '',
    salt: '',
    quantity: 100,
    remarks: '',
    category: 'Tablet',
    batchNo: '',
    issueDate: new Date().toISOString().split('T')[0],
    expiryDate: new Date(Date.now() + 365 * 2 * 86400000).toISOString().split('T')[0],
    unitPrice: 20,
  });

  useEffect(() => {
    const syncData = () => {
      setPrescriptions(store.getPrescriptions());
      setMedicines(store.getMedicines());
    };
    syncData();
    const unsubscribe = store.subscribe(syncData);
    return () => unsubscribe();
  }, []);

  const handleDispense = (rxId: string) => {
    store.markPrescriptionDispensed(rxId);
  };

  const handleOpenAddModal = () => {
    setMedForm({
      sNo: medicines.length + 1,
      name: '',
      salt: '',
      quantity: 100,
      remarks: '',
      category: 'Tablet',
      batchNo: `BCH-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      issueDate: new Date().toISOString().split('T')[0],
      expiryDate: new Date(Date.now() + 365 * 2 * 86400000).toISOString().split('T')[0],
      unitPrice: 20,
    });
    setEditingMed(null);
    setIsAddModalOpen(true);
  };

  const handleOpenEditModal = (med: MedicineStock) => {
    setEditingMed(med);
    setMedForm({
      sNo: med.sNo || 1,
      name: med.name,
      salt: med.salt,
      quantity: med.quantity,
      remarks: med.remarks || '',
      category: med.category || 'Tablet',
      batchNo: med.batchNo || '',
      issueDate: med.issueDate || new Date().toISOString().split('T')[0],
      expiryDate: med.expiryDate || '',
      unitPrice: med.unitPrice || 0,
    });
    setIsAddModalOpen(true);
  };

  const handleSaveMedicine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!medForm.name.trim()) return;

    if (editingMed) {
      store.updateMedicine({
        ...editingMed,
        ...medForm,
      });
    } else {
      store.addMedicine(medForm);
    }

    setIsAddModalOpen(false);
    setEditingMed(null);
  };

  const handleDeleteMedicine = (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete ${name} from pharmacy stock?`)) {
      store.deleteMedicine(id);
    }
  };

  const handleSaveStockListAsPdf = async () => {
    const elem = document.getElementById('pharmacy-stock-sheet-content');
    const title = `Official Pharmacy Stock Sheet (${new Date().toLocaleDateString()})`;
    const contentHtml = elem ? elem.outerHTML : `<p>Pharmacy Stock Sheet</p>`;

    store.addSavedDocument({
      title,
      category: 'Pharmacy Stock',
      savedBy: currentUser.name,
      fileSize: '240 KB',
      summaryText: `Official medicine inventory stock sheet containing ${medicines.length} items.`,
      contentHtml,
    });

    if (elem) {
      try {
        await exportElementAsPdf(elem, { filename: title });
        store.addToast('PDF Downloaded', `${title}.pdf saved in official A4 format.`, 'success', 'Pharmacy PDF');
      } catch (err) {
        console.error('Pharmacy PDF export error:', err);
      }
    }
  };

  const handleAdjustQuantity = (id: string, delta: number) => {
    store.adjustMedicineStock(id, delta);
  };

  // Metrics & Automated Alert Calculations
  const totalStockItems = medicines.length;
  const totalQuantitySum = medicines.reduce((acc, curr) => acc + curr.quantity, 0);

  const lowStockMedicines = medicines.filter((m) => m.quantity <= 15);
  const lowStockCount = lowStockMedicines.length;

  const expiringMedicines = medicines.filter((m) => getExpiryStatus(m.expiryDate).status !== 'normal');
  const expiredCount = medicines.filter((m) => getExpiryStatus(m.expiryDate).status === 'expired').length;
  const expiringSoonCount = medicines.filter((m) => getExpiryStatus(m.expiryDate).status === 'expiring_soon').length;
  const totalAlertsCount = new Set([
    ...lowStockMedicines.map((m) => m.id),
    ...expiringMedicines.map((m) => m.id),
  ]).size;

  // Filtered Stock Data
  const filteredMedicines = medicines.filter((m) => {
    const matchesSearch =
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.salt.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.remarks && m.remarks.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (m.batchNo && m.batchNo.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesCategory =
      categoryFilter === 'all' ||
      (m.category && m.category.toLowerCase() === categoryFilter.toLowerCase());

    const exp = getExpiryStatus(m.expiryDate);
    let matchesAlert = true;
    if (alertFilter === 'low_stock') {
      matchesAlert = m.quantity <= 15;
    } else if (alertFilter === 'expiring') {
      matchesAlert = exp.status !== 'normal';
    } else if (alertFilter === 'critical') {
      matchesAlert = m.quantity <= 15 || exp.status !== 'normal';
    }

    return matchesSearch && matchesCategory && matchesAlert;
  });

  // Filtered Prescriptions
  const filteredPrescriptions = prescriptions.filter(
    (p) =>
      p.patientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.doctorName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const pendingDispense = filteredPrescriptions.filter((p) => p.status !== 'dispensed');
  const dispensedArchive = filteredPrescriptions.filter((p) => p.status === 'dispensed');

  return (
    <div className="space-y-6">
      <AttendanceWidget currentUser={currentUser} />

      {/* Header Banner & Navigation Tabs */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 sm:gap-4">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200/80 dark:border-teal-800 flex items-center justify-center font-bold text-lg shrink-0">
            <Pill className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">Central Pharmacy &amp; Medicine Stock</h2>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Pharmacist: <span className="text-teal-700 dark:text-teal-400 font-semibold">{currentUser.name}</span> · AHC Cloud Pharmacy
            </p>
          </div>
        </div>

        {/* Tab Selector & Logout */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full md:w-auto">
          <div className="flex items-center bg-slate-100 border border-slate-200/90 p-1.5 rounded-xl text-xs font-semibold w-full sm:w-auto overflow-x-auto no-scrollbar">
            <button
              onClick={() => setActiveTab('inventory')}
              className={`flex-1 md:flex-none px-4 py-2 rounded-lg transition-all duration-150 flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                activeTab === 'inventory'
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Boxes className="w-4 h-4" />
              <span>Stock Inventory ({medicines.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('queue')}
              className={`flex-1 md:flex-none px-4 py-2 rounded-lg transition-all flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'queue'
                  ? 'bg-teal-700 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>Dispensing Queue ({pendingDispense.length})</span>
            </button>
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

      {/* TAB 1: MEDICINE STOCK INVENTORY */}
      {activeTab === 'inventory' && (
        <div className="space-y-6">
          {/* AUTOMATED INVENTORY ALERT SYSTEM BANNER */}
          <div className="bg-gradient-to-r from-red-900 via-rose-900 to-slate-900 rounded-2xl p-4 sm:p-5 text-white shadow-md border border-red-700/60 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-red-600/30 text-red-300 border border-red-500/40 flex items-center justify-center shrink-0 mt-0.5">
                <AlertTriangle className="w-6 h-6 text-red-400 animate-bounce" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-extrabold text-sm sm:text-base tracking-tight text-white flex items-center gap-2">
                    Automated Pharmacy Inventory Alert System
                  </h3>
                  <span className="bg-red-500/30 text-red-200 border border-red-400/40 text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full font-mono flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-red-400 animate-ping"></span> Live Monitoring Active
                  </span>
                </div>
                <p className="text-xs text-red-200/90 font-medium mt-1">
                  Automated detection system highlighting low stock (&le; 15 units) and upcoming or past medicine expiry dates in <strong className="text-white underline decoration-red-400">RED</strong> for proactive restocking and disposal.
                </p>

                {/* Quick Alert Filter Controls */}
                <div className="flex flex-wrap items-center gap-2 mt-3">
                  <button
                    onClick={() => setAlertFilter(alertFilter === 'low_stock' ? 'all' : 'low_stock')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all border flex items-center gap-1.5 ${
                      alertFilter === 'low_stock'
                        ? 'bg-red-600 text-white border-white shadow-md scale-105'
                        : 'bg-red-950/70 text-red-200 border-red-700/60 hover:bg-red-800/80'
                    }`}
                  >
                    🚨 Low Stock: <strong className="font-mono text-white text-sm">{lowStockCount}</strong> Items
                  </button>

                  <button
                    onClick={() => setAlertFilter(alertFilter === 'expiring' ? 'all' : 'expiring')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all border flex items-center gap-1.5 ${
                      alertFilter === 'expiring'
                        ? 'bg-rose-600 text-white border-white shadow-md scale-105'
                        : 'bg-rose-950/70 text-rose-200 border-rose-700/60 hover:bg-rose-800/80'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5 text-rose-300" />
                    ⏰ Expiring / Expired: <strong className="font-mono text-white text-sm">{expiringMedicines.length}</strong> Items
                  </button>

                  <button
                    onClick={() => setAlertFilter(alertFilter === 'critical' ? 'all' : 'critical')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all border flex items-center gap-1.5 ${
                      alertFilter === 'critical'
                        ? 'bg-amber-600 text-white border-white shadow-md scale-105'
                        : 'bg-amber-950/70 text-amber-200 border-amber-700/60 hover:bg-amber-800/80'
                    }`}
                  >
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-300" />
                    ⚠️ Total Critical Alerts: <strong className="font-mono text-white text-sm">{totalAlertsCount}</strong>
                  </button>

                  {alertFilter !== 'all' && (
                    <button
                      onClick={() => setAlertFilter('all')}
                      className="px-2.5 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-semibold flex items-center gap-1 border border-white/20 transition-all"
                    >
                      <X className="w-3.5 h-3.5" /> Show All
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end md:self-center shrink-0">
              <button
                onClick={() => {
                  store.addToast(
                    'Stock Audit Generated',
                    `Alert Report: ${lowStockCount} Low Stock, ${expiredCount} Expired, ${expiringSoonCount} Expiring Soon.`,
                    'warning',
                    'Automated Alert Audit'
                  );
                  setAlertFilter('critical');
                }}
                className="bg-red-600 hover:bg-red-500 text-white text-xs font-extrabold px-3.5 py-2.5 rounded-xl border border-red-400 transition-all shadow-md flex items-center gap-1.5 active:scale-95"
              >
                <AlertTriangle className="w-4 h-4 text-white" />
                View Critical Items
              </button>
            </div>
          </div>

          {/* Summary Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center gap-3 shadow-2xs">
              <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
                <Boxes className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Medicines</span>
                <span className="text-xl font-extrabold text-slate-900 font-mono">{totalStockItems} Items</span>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center gap-3 shadow-2xs">
              <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
                <Pill className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Units in Stock</span>
                <span className="text-xl font-extrabold text-slate-900 font-mono">{totalQuantitySum.toLocaleString()}</span>
              </div>
            </div>

            <div className={`border rounded-2xl p-4 flex items-center gap-3 shadow-2xs transition-all ${
              lowStockCount > 0 ? 'bg-red-50 border-red-200' : 'bg-white border-slate-200'
            }`}>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                lowStockCount > 0 ? 'bg-red-600 text-white animate-pulse' : 'bg-slate-100 text-slate-600'
              }`}>
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">🚨 Low Stock Items</span>
                <span className={`text-xl font-extrabold font-mono ${lowStockCount > 0 ? 'text-red-700' : 'text-slate-900'}`}>
                  {lowStockCount} Items
                </span>
              </div>
            </div>

            <div className={`border rounded-2xl p-4 flex items-center gap-3 shadow-2xs transition-all ${
              expiringMedicines.length > 0 ? 'bg-rose-50 border-rose-200' : 'bg-white border-slate-200'
            }`}>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                expiringMedicines.length > 0 ? 'bg-rose-600 text-white' : 'bg-slate-100 text-slate-600'
              }`}>
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">⏰ Expiring / Expired</span>
                <span className={`text-xl font-extrabold font-mono ${expiringMedicines.length > 0 ? 'text-rose-700' : 'text-slate-900'}`}>
                  {expiringMedicines.length} Items
                </span>
              </div>
            </div>
          </div>

          {/* Action Control Bar */}
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by Medicine Name, Salt / Formula, or Batch..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
              />
            </div>

            {/* Category Pills */}
            <div className="flex items-center gap-1 overflow-x-auto pb-1 lg:pb-0 text-xs font-semibold">
              {['all', 'Tablet', 'Capsule', 'Syrup'].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-lg transition-all capitalize shrink-0 ${
                    categoryFilter.toLowerCase() === cat.toLowerCase()
                      ? 'bg-slate-800 text-white font-bold'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setIsPrintStockListOpen(true)}
                className="bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 font-extrabold text-xs px-3.5 py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 shrink-0 flex-1 sm:flex-none cursor-pointer"
              >
                <Printer className="w-4 h-4 text-slate-600" />
                <span>Print Stock List Sheet</span>
              </button>
              <button
                onClick={handleOpenAddModal}
                className="bg-teal-700 hover:bg-teal-600 text-white font-extrabold text-xs px-4 py-2.5 rounded-xl transition-all shadow-sm flex items-center justify-center gap-1.5 shrink-0 flex-1 sm:flex-none cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Medicine Stock</span>
              </button>
            </div>
          </div>

          {/* Available Medicine List Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-wrap justify-between items-center gap-2 bg-slate-50/50">
              <h3 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-2">
                <FileText className="w-4 h-4 text-teal-700" /> AVAILABLE MEDICINE (Inventory List)
              </h3>
              <span className="text-xs font-mono font-bold text-slate-500">
                Showing {filteredMedicines.length} of {medicines.length} items
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100/80 border-b border-slate-200 text-slate-600 font-extrabold uppercase text-[10px] tracking-wider">
                    <th className="py-3 px-3 text-center w-12">S.NO</th>
                    <th className="py-3 px-4">MEDICINE NAME</th>
                    <th className="py-3 px-4">SALT / ACTIVE FORMULA</th>
                    <th className="py-3 px-3 text-center">CATEGORY</th>
                    <th className="py-3 px-3 text-center">QUANTITY</th>
                    <th className="py-3 px-3 text-center">ISSUE DATE</th>
                    <th className="py-3 px-3 text-center">EXPIRY DATE</th>
                    <th className="py-3 px-4">REMARKS</th>
                    <th className="py-3 px-4 text-right">ACTIONS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredMedicines.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-slate-400 italic">
                        No medicine stock items found matching search criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredMedicines.map((med, index) => {
                      const isLowStock = med.quantity <= 15;
                      const expStatus = getExpiryStatus(med.expiryDate);
                      const isExpired = expStatus.status === 'expired';
                      const isExpiringSoon = expStatus.status === 'expiring_soon';
                      const hasAlert = isLowStock || isExpired || isExpiringSoon;

                      return (
                        <tr
                          key={`${med.id}-${index}`}
                          className={`transition-colors ${
                            isExpired
                              ? 'bg-red-100/80 hover:bg-red-200/90 border-l-4 border-l-red-700'
                              : isLowStock || isExpiringSoon
                              ? 'bg-red-50/80 hover:bg-red-100/90 border-l-4 border-l-red-500'
                              : 'hover:bg-teal-50/30'
                          }`}
                        >
                          <td className="py-3 px-3 text-center font-mono font-bold text-slate-500">
                            {med.sNo || index + 1}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-extrabold text-slate-900">{med.name}</span>
                              {isLowStock && (
                                <span className="bg-red-600 text-white font-extrabold text-[9px] px-1.5 py-0.5 rounded-md uppercase tracking-wider inline-flex items-center gap-1 shadow-2xs">
                                  <AlertTriangle className="w-2.5 h-2.5" /> Low Stock
                                </span>
                              )}
                              {isExpired && (
                                <span className="bg-red-700 text-white font-extrabold text-[9px] px-1.5 py-0.5 rounded-md uppercase tracking-wider inline-flex items-center gap-1 shadow-2xs">
                                  <X className="w-2.5 h-2.5" /> Expired
                                </span>
                              )}
                              {isExpiringSoon && (
                                <span className="bg-rose-600 text-white font-extrabold text-[9px] px-1.5 py-0.5 rounded-md uppercase tracking-wider inline-flex items-center gap-1 shadow-2xs">
                                  <Clock className="w-2.5 h-2.5 text-rose-200" /> Expiring ({expStatus.days}d)
                                </span>
                              )}
                            </div>
                            {med.batchNo && (
                              <span className="text-[10px] text-slate-400 font-mono block">Batch: {med.batchNo}</span>
                            )}
                          </td>
                          <td className="py-3 px-4 font-medium text-slate-700">
                            {med.salt}
                          </td>
                          <td className="py-3 px-3 text-center">
                            <span className="bg-slate-100 text-slate-700 font-bold text-[10px] px-2 py-0.5 rounded-full border border-slate-200">
                              {med.category || 'Tablet'}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-center">
                            <div className="inline-flex items-center gap-1.5">
                              <span
                                className={`font-mono font-extrabold text-xs px-2.5 py-1 rounded-lg ${
                                  isLowStock
                                    ? 'bg-red-600 text-white border border-red-700 animate-pulse shadow-2xs'
                                    : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                }`}
                              >
                                {med.quantity} Units
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-center font-mono text-slate-500 text-[11px]">
                            {med.issueDate || '2026-07-01'}
                          </td>
                          <td className="py-3 px-3 text-center font-mono text-[11px]">
                            {isExpired ? (
                              <span className="bg-red-600 text-white font-extrabold text-[10px] px-2 py-1 rounded-md border border-red-700 shadow-2xs block text-center uppercase tracking-wider">
                                🚨 EXPIRED ({med.expiryDate})
                              </span>
                            ) : isExpiringSoon ? (
                              <span className="bg-red-100 text-red-900 font-extrabold text-[10px] px-2 py-1 rounded-md border border-red-300 shadow-2xs block text-center">
                                ⏰ In {expStatus.days} days ({med.expiryDate})
                              </span>
                            ) : (
                              <span className="text-slate-700 font-semibold">{med.expiryDate || '2028-06-30'}</span>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            {hasAlert ? (
                              <span className="bg-red-100 text-red-900 font-bold text-[10px] px-2 py-0.5 rounded border border-red-300 inline-block">
                                {isExpired
                                  ? 'Dispose Expired Stock'
                                  : isLowStock
                                  ? 'Reorder Urgently'
                                  : 'Expiring Soon'}
                              </span>
                            ) : med.remarks ? (
                              <span className="bg-sky-50 text-sky-800 font-semibold text-[11px] px-2 py-0.5 rounded border border-sky-100 inline-block">
                                {med.remarks}
                              </span>
                            ) : (
                              <span className="text-slate-300 italic">-</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              {/* Stock adjust quick buttons */}
                              <button
                                onClick={() => handleAdjustQuantity(med.id, 10)}
                                className="p-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-md transition-all font-mono font-bold text-[10px]"
                                title="Add 10 Units"
                              >
                                +10
                              </button>
                              <button
                                onClick={() => handleAdjustQuantity(med.id, -1)}
                                className="p-1 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 rounded-md transition-all font-mono font-bold text-[10px]"
                                title="Deduct 1 Unit"
                              >
                                -1
                              </button>

                              <button
                                onClick={() => handleOpenEditModal(med)}
                                className="p-1.5 text-slate-600 hover:text-teal-700 hover:bg-slate-100 rounded-lg transition-all ml-1"
                                title="Edit Medicine Details"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteMedicine(med.id, med.name)}
                                className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                                title="Delete Medicine"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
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
        </div>
      )}

      {/* TAB 2: DISPENSING QUEUE */}
      {activeTab === 'queue' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Active Queue for Dispensing */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="font-extrabold text-slate-900 text-sm uppercase tracking-wider flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-600" /> Pending Medicine Dispensing ({pendingDispense.length})
              </h3>
            </div>

            <div className="space-y-4">
              {pendingDispense.length === 0 ? (
                <p className="text-xs text-slate-400 italic py-6 text-center">No pending prescriptions in dispensing queue.</p>
              ) : (
                pendingDispense.map((rx, idx) => (
                  <div key={`${rx.id}-${idx}`} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 text-xs">
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2.5">
                      <div>
                        <span className="font-mono font-bold text-teal-800 text-xs">{rx.id}</span>
                        <h4 className="font-extrabold text-slate-900 text-sm">{rx.patientName}</h4>
                        <p className="text-slate-500">Prescribed by: {rx.doctorName} ({rx.doctorSpecialty})</p>
                      </div>
                      <button
                        onClick={() => handleDispense(rx.id)}
                        className="bg-emerald-700 hover:bg-emerald-600 text-white font-extrabold text-xs px-3.5 py-2 rounded-xl transition-all shadow-sm flex items-center justify-center gap-1.5 w-full sm:w-auto cursor-pointer"
                      >
                        <PackageCheck className="w-4 h-4" />
                        Mark Dispensed
                      </button>
                    </div>

                    {/* Medicines Checklist */}
                    <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-1.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase block">Prescribed Medicines:</span>
                      {rx.medicines.map((m, i) => (
                        <div key={i} className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1 text-xs border-b border-slate-100 last:border-0 pb-1.5 sm:pb-1">
                          <span className="font-bold text-slate-900">{m.name}</span>
                          <span className="font-mono text-teal-800 text-[11px]">{m.dosage} ({m.frequency}) • {m.duration}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Dispensed Archive */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="font-extrabold text-slate-900 text-sm uppercase tracking-wider flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Dispensed Archive ({dispensedArchive.length})
              </h3>
            </div>

            <div className="space-y-3 max-h-[550px] overflow-y-auto">
              {dispensedArchive.length === 0 ? (
                <p className="text-xs text-slate-400 italic py-6 text-center">No dispensed prescriptions yet.</p>
              ) : (
                dispensedArchive.map((rx, idx) => (
                  <div key={`${rx.id}-${idx}`} className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center justify-between text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-teal-800">{rx.id}</span>
                        <span className="bg-emerald-100 text-emerald-800 font-bold text-[9px] px-2 py-0.5 rounded uppercase">
                          Dispensed
                        </span>
                      </div>
                      <h4 className="font-bold text-slate-900 text-sm mt-0.5">{rx.patientName}</h4>
                      <p className="text-slate-500">Doctor: {rx.doctorName}</p>
                    </div>

                    <button
                      onClick={() => setSelectedPrintRx(rx)}
                      className="p-2 bg-white hover:bg-teal-600 hover:text-white border border-slate-200 rounded-lg transition-all shadow-sm"
                      title="Print Letterhead"
                    >
                      <Printer className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ADD / EDIT MEDICINE STOCK MODAL */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-4 sm:p-6 space-y-4 max-h-[92vh] overflow-y-auto my-auto">
            <div className="flex justify-between items-center border-b border-slate-200 pb-3">
              <h3 className="font-extrabold text-slate-900 text-xs sm:text-sm uppercase tracking-wider flex items-center gap-2">
                <Pill className="w-4 h-4 text-teal-700 shrink-0" />
                {editingMed ? 'Edit Medicine Stock Record' : 'Enter New Pharmacy Medicine Stock'}
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMedicine} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">S.NO</label>
                  <input
                    type="number"
                    value={medForm.sNo || 1}
                    onChange={(e) => setMedForm({ ...medForm, sNo: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-mono"
                    required
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 uppercase mb-1">Medicine Name (e.g. Tab. C-Kast 10mg)</label>
                  <input
                    type="text"
                    value={medForm.name}
                    onChange={(e) => setMedForm({ ...medForm, name: e.target.value })}
                    placeholder="Tab. C-Kast 10mg"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-bold text-slate-900"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">Salt / Formula (e.g. Montelukast Sodium BP)</label>
                <input
                  type="text"
                  value={medForm.salt}
                  onChange={(e) => setMedForm({ ...medForm, salt: e.target.value })}
                  placeholder="(Montelukast Sodium BP)"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Stock Quantity</label>
                  <input
                    type="number"
                    value={medForm.quantity}
                    onChange={(e) => setMedForm({ ...medForm, quantity: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-mono font-bold"
                    required
                    min={0}
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Category</label>
                  <select
                    value={medForm.category || 'Tablet'}
                    onChange={(e) => setMedForm({ ...medForm, category: e.target.value as any })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-medium"
                  >
                    <option value="Tablet">Tablet</option>
                    <option value="Capsule">Capsule</option>
                    <option value="Syrup">Syrup</option>
                    <option value="Injection">Injection</option>
                    <option value="Ointment">Ointment</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Issue / Received Date</label>
                  <input
                    type="date"
                    value={medForm.issueDate || ''}
                    onChange={(e) => setMedForm({ ...medForm, issueDate: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Expiry Date</label>
                  <input
                    type="date"
                    value={medForm.expiryDate || ''}
                    onChange={(e) => setMedForm({ ...medForm, expiryDate: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Batch Number</label>
                  <input
                    type="text"
                    value={medForm.batchNo || ''}
                    onChange={(e) => setMedForm({ ...medForm, batchNo: e.target.value })}
                    placeholder="BCH-2026-101"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Unit Price (Rs.)</label>
                  <input
                    type="number"
                    value={medForm.unitPrice || 0}
                    onChange={(e) => setMedForm({ ...medForm, unitPrice: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">Remarks / Notes</label>
                <input
                  type="text"
                  value={medForm.remarks || ''}
                  onChange={(e) => setMedForm({ ...medForm, remarks: e.target.value })}
                  placeholder="e.g. Fast Acting, High Demand, Reorder"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-teal-700 hover:bg-teal-600 text-white font-extrabold rounded-xl shadow-sm"
                >
                  {editingMed ? 'Update Stock Item' : 'Save to Pharmacy Stock'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PRINT OFFICIAL MEDICINE STOCK SHEET MODAL */}
      {isPrintStockListOpen && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs z-50 flex items-center justify-center p-2 sm:p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full p-3 sm:p-6 space-y-4 sm:space-y-6 overflow-y-auto max-h-[92vh]">
            <div className="flex flex-wrap justify-between items-center border-b pb-3 print:hidden gap-2">
              <h3 className="font-extrabold text-slate-900 text-xs sm:text-sm uppercase tracking-wider flex items-center gap-2">
                <Printer className="w-4 h-4 text-teal-700" /> Printable Official Medicine Stock Sheet
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                {/* Print Mode Selector */}
                <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setPharmacyPrintMode('color')}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                      pharmacyPrintMode === 'color'
                        ? 'bg-[#D91B36] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Palette className="w-3.5 h-3.5" />
                    <span>Colour</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPharmacyPrintMode('monochrome')}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                      pharmacyPrintMode === 'monochrome'
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>B & W</span>
                  </button>
                </div>

                <button
                  onClick={handleSaveStockListAsPdf}
                  className="bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs px-3.5 py-2 rounded-xl flex items-center gap-1.5 shadow-xs"
                  title="Save PDF file & archive to Saved Documents"
                >
                  <Download className="w-4 h-4" /> Save as PDF / Vault
                </button>
                <button
                  onClick={() => window.print()}
                  className="bg-teal-700 hover:bg-teal-600 text-white font-extrabold text-xs px-4 py-2 rounded-xl flex items-center gap-1.5 shadow-xs"
                >
                  <Printer className="w-4 h-4" /> Print Sheet ({pharmacyPrintMode === 'color' ? 'Colour' : 'B&W'})
                </button>
                <button
                  onClick={() => setIsPrintStockListOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Print Document Content matching uploaded sheet format on A4 Letterhead */}
            <div className="overflow-x-auto">
              <div id="pharmacy-stock-sheet-content" className={`p-6 border rounded-xl space-y-4 bg-white text-slate-900 font-sans print-a4-sheet min-w-[680px] max-w-[210mm] min-h-[297mm] mx-auto relative overflow-hidden flex flex-col justify-between ${
                pharmacyPrintMode === 'monochrome' ? 'border-slate-800 text-black' : 'border-slate-200'
              }`}>
              {/* Header Letterhead */}
              <div>
                <div className={`flex items-start justify-between border-b-2 pb-4 mb-4 ${
                  pharmacyPrintMode === 'monochrome' ? 'border-black' : 'border-[#D91B36]'
                }`}>
                  <AHCLogo size="md" showText={true} isMonochrome={pharmacyPrintMode === 'monochrome'} />
                  <div className="text-right text-xs text-slate-700 space-y-0.5 font-bold">
                    <p className="font-bold text-slate-900 uppercase">Pharmacy & Medical Supplies Dept</p>
                    <p className={`font-mono font-black ${pharmacyPrintMode === 'monochrome' ? 'text-black' : 'text-[#D91B36]'}`}>Official Stock Sheet (A4)</p>
                    <p className="text-[10px] text-slate-600">Printed: {new Date().toLocaleDateString()}</p>
                  </div>
                </div>

                <div className="flex justify-between items-center text-xs font-mono text-slate-900 bg-slate-50 border border-slate-300 p-2.5 rounded-lg mb-4 font-bold">
                  <span><strong>Date:</strong> {new Date().toLocaleDateString()}</span>
                  <span><strong>Pharmacist:</strong> {currentUser.name}</span>
                  <span><strong>Total Medicines Listed:</strong> {medicines.length}</span>
                </div>

                <table className="w-full text-left border-collapse border border-slate-800 text-xs mb-6">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-800 font-bold text-slate-900 uppercase">
                      <th className="p-2 border border-slate-800 text-center w-12">S.NO</th>
                      <th className="p-2 border border-slate-800">MEDICINE NAME</th>
                      <th className="p-2 border border-slate-800">SALT / COMPOSITION</th>
                      <th className="p-2 border border-slate-800 text-center w-24">QUANTITY</th>
                      <th className="p-2 border border-slate-800">REMARKS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {medicines.map((med, index) => (
                      <tr key={`${med.id}-${index}`} className="border-b border-slate-400">
                        <td className="p-2 border border-slate-800 text-center font-bold">{med.sNo || index + 1}.</td>
                        <td className="p-2 border border-slate-800 font-extrabold text-slate-900">{med.name}</td>
                        <td className="p-2 border border-slate-800 font-medium text-slate-800">{med.salt}</td>
                        <td className="p-2 border border-slate-800 text-center font-bold font-mono text-slate-900">{med.quantity}</td>
                        <td className="p-2 border border-slate-800 text-slate-700">{med.remarks || ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Bottom Signatures & Footer */}
              <div>
                <div className="pt-6 flex justify-between items-end text-xs font-semibold text-slate-700 mb-6">
                  <div>
                    <p className="border-t border-slate-800 pt-1 w-48 text-center font-bold">Pharmacist Signature</p>
                  </div>
                  <div>
                    <p className="border-t border-slate-800 pt-1 w-48 text-center font-bold">Medical Superintendent</p>
                  </div>
                </div>

                <div className={`border-t-2 pt-2 text-center space-y-0.5 ${
                  pharmacyPrintMode === 'monochrome' ? 'border-black text-black' : 'border-[#D91B36] text-[#D91B36]'
                }`}>
                  <p className="font-black text-[11px] uppercase tracking-widest">
                    AL-SHAAFI HEALTHCARE COMPLEX - PHARMACY DIVISION
                  </p>
                  <p className="font-extrabold text-xs font-mono">
                    1-B Guldasht Town Zarar Shaheed Road Lahore Cantt | Ph: 0423-6630654
                  </p>
                </div>
              </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Print Prescription Modal */}
      {selectedPrintRx && (
        <PrintModal
          type="prescription"
          data={selectedPrintRx}
          onClose={() => setSelectedPrintRx(null)}
        />
      )}
    </div>
  );
};
