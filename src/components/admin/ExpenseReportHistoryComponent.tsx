import React, { useState, useEffect, useMemo, useRef } from 'react';
import { StaffUser, HospitalExpense, ExpenseCategory } from '../../types';
import { store } from '../../services/store';
import { AHCLogo, AHCLogoSymbol } from '../common/AHCLogo';
import { formatBillDate } from '../../services/billingUtils';
import {
  Receipt,
  Filter,
  Calendar,
  Building,
  DollarSign,
  Download,
  Printer,
  Search,
  Plus,
  Trash2,
  Edit2,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  TrendingDown,
  Layers,
  Sparkles,
  ShieldCheck,
  FileSpreadsheet,
  Users,
  Zap,
  Package,
  Wrench,
  Fuel,
  Clock,
  ArrowUpDown,
  Lock,
  Tag,
  Briefcase,
  ExternalLink,
  ChevronRight,
  Eye,
  FileText,
} from 'lucide-react';

interface ExpenseReportHistoryComponentProps {
  currentUser: StaffUser;
}

const CATEGORY_META: Record<
  ExpenseCategory,
  { label: string; bg: string; text: string; border: string; icon: any }
> = {
  salaries: {
    label: 'Staff Salaries',
    bg: 'bg-indigo-50 dark:bg-indigo-900/30',
    text: 'text-indigo-800 dark:text-indigo-300',
    border: 'border-indigo-200 dark:border-indigo-800',
    icon: Users,
  },
  utilities: {
    label: 'Utilities (Elec/Water/Gas)',
    bg: 'bg-amber-50 dark:bg-amber-900/30',
    text: 'text-amber-800 dark:text-amber-300',
    border: 'border-amber-200 dark:border-amber-800',
    icon: Zap,
  },
  medical_supplies: {
    label: 'Medical Supplies',
    bg: 'bg-emerald-50 dark:bg-emerald-900/30',
    text: 'text-emerald-800 dark:text-emerald-300',
    border: 'border-emerald-200 dark:border-emerald-800',
    icon: Package,
  },
  pharmacy_stock: {
    label: 'Pharmacy Stock',
    bg: 'bg-cyan-50 dark:bg-cyan-900/30',
    text: 'text-cyan-800 dark:text-cyan-300',
    border: 'border-cyan-200 dark:border-cyan-800',
    icon: Package,
  },
  maintenance: {
    label: 'Facility Maintenance',
    bg: 'bg-slate-100 dark:bg-slate-800',
    text: 'text-slate-800 dark:text-slate-300',
    border: 'border-slate-300 dark:border-slate-700',
    icon: Wrench,
  },
  rent: {
    label: 'Building Rent',
    bg: 'bg-purple-50 dark:bg-purple-900/30',
    text: 'text-purple-800 dark:text-purple-300',
    border: 'border-purple-200 dark:border-purple-800',
    icon: Building,
  },
  equipment: {
    label: 'Medical Equipment',
    bg: 'bg-blue-50 dark:bg-blue-900/30',
    text: 'text-blue-800 dark:text-blue-300',
    border: 'border-blue-200 dark:border-blue-800',
    icon: Wrench,
  },
  marketing: {
    label: 'Public Awareness',
    bg: 'bg-pink-50 dark:bg-pink-900/30',
    text: 'text-pink-800 dark:text-pink-300',
    border: 'border-pink-200 dark:border-pink-800',
    icon: Sparkles,
  },
  other: {
    label: 'General / Miscellaneous',
    bg: 'bg-stone-100 dark:bg-stone-800',
    text: 'text-stone-800 dark:text-stone-300',
    border: 'border-stone-300 dark:border-stone-700',
    icon: Receipt,
  },
};

export const ExpenseReportHistoryComponent: React.FC<ExpenseReportHistoryComponentProps> = ({ currentUser }) => {
  // Strict Role Guard
  const isAdmin = currentUser.role === 'admin' || currentUser.isMasterAdmin === true;

  const [expenses, setExpenses] = useState<HospitalExpense[]>(() => store.getExpenses());
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedVendor, setSelectedVendor] = useState<string>('all');
  const [paymentModeFilter, setPaymentModeFilter] = useState<string>('all');

  // Date Range Filtering
  const [datePreset, setDatePreset] = useState<'all' | 'today' | 'last7' | 'this_month' | 'last_month' | 'custom'>('all');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  // Sorting
  const [sortBy, setSortBy] = useState<'date_desc' | 'date_asc' | 'amount_desc' | 'amount_asc' | 'vendor_asc'>('date_desc');

  // Add / Edit Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<HospitalExpense | null>(null);
  const [expenseForm, setExpenseForm] = useState({
    title: '',
    category: 'utilities' as ExpenseCategory,
    amount: '',
    date: new Date().toISOString().split('T')[0],
    paidTo: '',
    paymentMode: 'Cash' as HospitalExpense['paymentMode'],
    voucherNumber: '',
    notes: '',
  });

  // Single Voucher Print Modal
  const [selectedVoucherForPrint, setSelectedVoucherForPrint] = useState<HospitalExpense | null>(null);

  // Full Audit Report Print Modal
  const [isAuditReportModalOpen, setIsAuditReportModalOpen] = useState(false);

  useEffect(() => {
    const handleSync = () => {
      setExpenses(store.getExpenses());
    };
    handleSync();
    const unsubscribe = store.subscribe(handleSync);
    return () => unsubscribe();
  }, []);

  // Handle Quick Date Presets
  const applyDatePreset = (preset: 'all' | 'today' | 'last7' | 'this_month' | 'last_month' | 'custom') => {
    setDatePreset(preset);
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    if (preset === 'all') {
      setStartDate('');
      setEndDate('');
    } else if (preset === 'today') {
      setStartDate(todayStr);
      setEndDate(todayStr);
    } else if (preset === 'last7') {
      const past7 = new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0];
      setStartDate(past7);
      setEndDate(todayStr);
    } else if (preset === 'this_month') {
      const firstDay = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
      setStartDate(firstDay);
      setEndDate(todayStr);
    } else if (preset === 'last_month') {
      const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);
      setStartDate(lastMonthDate.toISOString().split('T')[0]);
      setEndDate(lastMonthEnd.toISOString().split('T')[0]);
    }
  };

  // Derive all unique vendors dynamically with statistics
  const vendorStats = useMemo(() => {
    const stats: Record<string, { count: number; totalAmount: number }> = {};
    expenses.forEach((e) => {
      const v = (e.paidTo || 'Unspecified Vendor').trim();
      if (!stats[v]) {
        stats[v] = { count: 0, totalAmount: 0 };
      }
      stats[v].count += 1;
      stats[v].totalAmount += e.amount || 0;
    });
    return stats;
  }, [expenses]);

  const uniqueVendors = useMemo(() => {
    return Object.keys(vendorStats).sort((a, b) => a.localeCompare(b));
  }, [vendorStats]);

  // Filtered & Sorted Expenses
  const filteredExpenses = useMemo(() => {
    return expenses
      .filter((e) => {
        // Date range
        const itemDate = (e.date || e.createdAt || '').split('T')[0];
        if (startDate && itemDate < startDate) return false;
        if (endDate && itemDate > endDate) return false;

        // Category
        if (selectedCategory !== 'all' && e.category !== selectedCategory) return false;

        // Vendor
        if (selectedVendor !== 'all') {
          const v = (e.paidTo || 'Unspecified Vendor').trim();
          if (v.toLowerCase() !== selectedVendor.toLowerCase()) return false;
        }

        // Payment Mode
        if (paymentModeFilter !== 'all' && e.paymentMode !== paymentModeFilter) return false;

        // Search Query (title, voucherNumber, notes, vendor, addedBy)
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchTitle = e.title.toLowerCase().includes(q);
          const matchVoucher = (e.voucherNumber || '').toLowerCase().includes(q);
          const matchVendor = (e.paidTo || '').toLowerCase().includes(q);
          const matchNotes = (e.notes || '').toLowerCase().includes(q);
          const matchAddedBy = (e.addedBy || '').toLowerCase().includes(q);
          if (!matchTitle && !matchVoucher && !matchVendor && !matchNotes && !matchAddedBy) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'date_desc') {
          return new Date(b.date || b.createdAt).getTime() - new Date(a.date || a.createdAt).getTime();
        }
        if (sortBy === 'date_asc') {
          return new Date(a.date || a.createdAt).getTime() - new Date(b.date || b.createdAt).getTime();
        }
        if (sortBy === 'amount_desc') {
          return b.amount - a.amount;
        }
        if (sortBy === 'amount_asc') {
          return a.amount - b.amount;
        }
        if (sortBy === 'vendor_asc') {
          return (a.paidTo || '').localeCompare(b.paidTo || '');
        }
        return 0;
      });
  }, [expenses, startDate, endDate, selectedCategory, selectedVendor, paymentModeFilter, searchQuery, sortBy]);

  // Filtered Aggregate Metrics for Auditing
  const auditMetrics = useMemo(() => {
    const totalAmount = filteredExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);
    const count = filteredExpenses.length;
    const avgPerVoucher = count > 0 ? Math.round(totalAmount / count) : 0;

    // Largest expense
    let largestExpense: HospitalExpense | null = null;
    filteredExpenses.forEach((e) => {
      if (!largestExpense || e.amount > largestExpense.amount) {
        largestExpense = e;
      }
    });

    // Category breakdown
    const categoryTotals: Record<string, { total: number; count: number }> = {};
    filteredExpenses.forEach((e) => {
      if (!categoryTotals[e.category]) {
        categoryTotals[e.category] = { total: 0, count: 0 };
      }
      categoryTotals[e.category].total += e.amount;
      categoryTotals[e.category].count += 1;
    });

    // Vendor breakdown
    const vendorTotals: Record<string, number> = {};
    filteredExpenses.forEach((e) => {
      const v = (e.paidTo || 'Other Payee').trim();
      vendorTotals[v] = (vendorTotals[v] || 0) + e.amount;
    });

    const topVendors = Object.entries(vendorTotals)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    return {
      totalAmount,
      count,
      avgPerVoucher,
      largestExpense,
      categoryTotals,
      topVendors,
    };
  }, [filteredExpenses]);

  // Security check
  if (!isAdmin) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/50 rounded-2xl p-8 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
          <Lock className="w-8 h-8" />
        </div>
        <h3 className="text-lg font-black text-slate-900 dark:text-white">Confidential Expense Audit Vault</h3>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Access is strictly restricted. Historical expenditure logs and audit reporting are accessible solely to authorized Hospital Administrators.
        </p>
      </div>
    );
  }

  // Handle Add/Edit Expense
  const handleOpenAddExpense = () => {
    setEditingExpense(null);
    setExpenseForm({
      title: '',
      category: 'utilities',
      amount: '',
      date: new Date().toISOString().split('T')[0],
      paidTo: '',
      paymentMode: 'Cash',
      voucherNumber: `VCH-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      notes: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEditExpense = (expense: HospitalExpense) => {
    setEditingExpense(expense);
    setExpenseForm({
      title: expense.title,
      category: expense.category,
      amount: String(expense.amount),
      date: expense.date,
      paidTo: expense.paidTo,
      paymentMode: expense.paymentMode,
      voucherNumber: expense.voucherNumber || '',
      notes: expense.notes || '',
    });
    setIsModalOpen(true);
  };

  const handleSaveExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = parseFloat(expenseForm.amount);
    if (!expenseForm.title.trim() || isNaN(amountNum) || amountNum <= 0) {
      alert('Please enter a valid expense title and amount.');
      return;
    }

    if (editingExpense) {
      store.updateExpense({
        ...editingExpense,
        title: expenseForm.title.trim(),
        category: expenseForm.category,
        amount: amountNum,
        date: expenseForm.date,
        paidTo: expenseForm.paidTo.trim() || 'Vendor',
        paymentMode: expenseForm.paymentMode,
        voucherNumber: expenseForm.voucherNumber.trim(),
        notes: expenseForm.notes.trim(),
      });
    } else {
      store.addExpense({
        title: expenseForm.title.trim(),
        category: expenseForm.category,
        amount: amountNum,
        date: expenseForm.date,
        paidTo: expenseForm.paidTo.trim() || 'Vendor',
        paymentMode: expenseForm.paymentMode,
        voucherNumber: expenseForm.voucherNumber.trim(),
        addedBy: currentUser.name,
        notes: expenseForm.notes.trim(),
      });
    }

    setIsModalOpen(false);
  };

  const handleDeleteExpense = (expense: HospitalExpense) => {
    if (confirm(`Are you sure you want to permanently remove expense voucher "${expense.voucherNumber || expense.title}" (Rs. ${expense.amount.toLocaleString()})?`)) {
      store.deleteExpense(expense.id);
    }
  };

  // Export Filtered Records as CSV
  const handleExportCSV = () => {
    if (filteredExpenses.length === 0) {
      alert('No expense entries match your current filter criteria to export.');
      return;
    }

    const headers = ['Voucher No', 'Date', 'Category', 'Expense Title', 'Vendor / Payee', 'Payment Mode', 'Amount (PKR)', 'Authorized By', 'Remarks'];
    const rows = filteredExpenses.map((e) => [
      `"${e.voucherNumber || e.id}"`,
      `"${e.date}"`,
      `"${CATEGORY_META[e.category]?.label || e.category}"`,
      `"${e.title.replace(/"/g, '""')}"`,
      `"${(e.paidTo || '').replace(/"/g, '""')}"`,
      `"${e.paymentMode}"`,
      e.amount,
      `"${(e.addedBy || '').replace(/"/g, '""')}"`,
      `"${(e.notes || '').replace(/"/g, '""')}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    const dateStamp = new Date().toISOString().split('T')[0];
    link.setAttribute('download', `AHC_Hospital_Expense_Audit_${dateStamp}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    store.addToast('Audit CSV Exported', `Exported ${filteredExpenses.length} expense records`, 'success', 'Finance Audit');
  };

  // Reset All Filters
  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedVendor('all');
    setPaymentModeFilter('all');
    setDatePreset('all');
    setStartDate('');
    setEndDate('');
    setSortBy('date_desc');
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedCategory !== 'all' ||
    selectedVendor !== 'all' ||
    paymentModeFilter !== 'all' ||
    datePreset !== 'all' ||
    startDate !== '' ||
    endDate !== '';

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-rose-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-rose-900/40 relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-xl bg-rose-600/30 text-rose-300 border border-rose-500/30">
                <FileSpreadsheet className="w-5 h-5" />
              </span>
              <span className="text-xs font-black uppercase tracking-widest text-rose-300 font-mono">
                Financial Audit &amp; Expenditure Ledger
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Hospital Expense Report History
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
              Audit historical hospital expenses with granular filtering by date range, category, and vendor. Generate certified audit statements and export verified financial vouchers.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start md:self-center">
            <button
              type="button"
              onClick={handleOpenAddExpense}
              className="px-4 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs rounded-xl shadow-lg flex items-center gap-2 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Record Expense</span>
            </button>
            <button
              type="button"
              onClick={() => setIsAuditReportModalOpen(true)}
              className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold text-xs rounded-xl shadow-xs flex items-center gap-2 transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4 text-rose-300" />
              <span>Print Audit Statement</span>
            </button>
            <button
              type="button"
              onClick={handleExportCSV}
              className="px-4 py-2.5 bg-emerald-700/80 hover:bg-emerald-600 text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-2 transition-all cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Stat Cards (Reflecting Active Filters) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-1">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-rose-700 dark:text-rose-400 block">
            Audited Expenditures
          </span>
          <div className="text-2xl sm:text-3xl font-black font-mono text-slate-900 dark:text-white">
            Rs. {auditMetrics.totalAmount.toLocaleString()}
          </div>
          <p className="text-[10px] text-slate-500 font-medium">
            Across {auditMetrics.count} filtered voucher{auditMetrics.count === 1 ? '' : 's'}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-1">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 block">
            Filtered Vouchers
          </span>
          <div className="text-2xl sm:text-3xl font-black font-mono text-slate-900 dark:text-white">
            {auditMetrics.count}{' '}
            <span className="text-xs font-normal text-slate-400">/ {expenses.length} total</span>
          </div>
          <p className="text-[10px] text-slate-500 font-medium">
            Active audit scope
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-1">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-400 block">
            Average per Voucher
          </span>
          <div className="text-2xl sm:text-3xl font-black font-mono text-slate-900 dark:text-white">
            Rs. {auditMetrics.avgPerVoucher.toLocaleString()}
          </div>
          <p className="text-[10px] text-slate-500 font-medium">
            Mean transaction outflow
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-1">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-400 block">
            Highest Single Outflow
          </span>
          <div className="text-2xl sm:text-3xl font-black font-mono text-slate-900 dark:text-white">
            Rs. {auditMetrics.largestExpense ? auditMetrics.largestExpense.amount.toLocaleString() : 0}
          </div>
          <p className="text-[10px] text-slate-500 truncate" title={auditMetrics.largestExpense?.title || 'None'}>
            {auditMetrics.largestExpense ? auditMetrics.largestExpense.paidTo : 'No transactions'}
          </p>
        </div>
      </div>

      {/* Audit Filtering Controls Panel */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-rose-600" />
            <h3 className="font-extrabold text-slate-900 dark:text-white text-sm uppercase tracking-wider">
              Audit Filters &amp; Parameters
            </h3>
            {hasActiveFilters && (
              <span className="bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300 text-[10px] font-bold px-2 py-0.5 rounded-full">
                Filters Active
              </span>
            )}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-xs text-rose-600 hover:text-rose-700 font-bold flex items-center gap-1 cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset All Filters</span>
            </button>
          )}
        </div>

        {/* 1. Date Range Section */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-500" />
              <span>Filter by Date Range</span>
            </label>
            <span className="text-[11px] text-slate-400 font-mono">
              {startDate && endDate ? `${formatBillDate(startDate)} to ${formatBillDate(endDate)}` : startDate ? `From ${formatBillDate(startDate)}` : endDate ? `Up to ${formatBillDate(endDate)}` : 'All Available Records'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pb-1">
            {[
              { id: 'all', label: 'All Time' },
              { id: 'today', label: 'Today' },
              { id: 'last7', label: 'Last 7 Days' },
              { id: 'this_month', label: 'This Month' },
              { id: 'last_month', label: 'Last Month' },
              { id: 'custom', label: 'Custom Range' },
            ].map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyDatePreset(preset.id as any)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  datePreset === preset.id
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {/* Date Picker Range Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase mb-1">
                Start Date (From)
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setDatePreset('custom');
                }}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase mb-1">
                End Date (To)
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setDatePreset('custom');
                }}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>
          </div>
        </div>

        {/* 2. Category, Vendor & Payment Mode Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
          {/* Category Filter */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-slate-500" />
              <span>Expense Category</span>
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
            >
              <option value="all">All Categories ({expenses.length} records)</option>
              {Object.entries(CATEGORY_META).map(([key, meta]) => {
                const count = expenses.filter((e) => e.category === key).length;
                return (
                  <option key={key} value={key}>
                    {meta.label} ({count})
                  </option>
                );
              })}
            </select>
          </div>

          {/* Vendor / Payee Filter */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5 text-slate-500" />
              <span>Vendor / Payee</span>
            </label>
            <select
              value={selectedVendor}
              onChange={(e) => setSelectedVendor(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
            >
              <option value="all">All Vendors ({uniqueVendors.length} unique)</option>
              {uniqueVendors.map((vendor) => {
                const stats = vendorStats[vendor];
                return (
                  <option key={vendor} value={vendor}>
                    {vendor} ({stats.count} vouchers • Rs. {stats.totalAmount.toLocaleString()})
                  </option>
                );
              })}
            </select>
          </div>

          {/* Payment Mode */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <DollarSign className="w-3.5 h-3.5 text-slate-500" />
              <span>Payment Mode</span>
            </label>
            <select
              value={paymentModeFilter}
              onChange={(e) => setPaymentModeFilter(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
            >
              <option value="all">All Payment Modes</option>
              <option value="Cash">Cash</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Cheque">Cheque</option>
              <option value="Online">Online / Mobile Wallet</option>
            </select>
          </div>
        </div>

        {/* 3. Search Bar and Sort Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="sm:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by expense title, voucher number, remarks, vendor, or authorized staff..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>

          <div>
            <div className="flex items-center gap-1.5">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-200"
              >
                <option value="date_desc">Sort: Newest Date First</option>
                <option value="date_asc">Sort: Oldest Date First</option>
                <option value="amount_desc">Sort: Highest Amount</option>
                <option value="amount_asc">Sort: Lowest Amount</option>
                <option value="vendor_asc">Sort: Vendor Name (A-Z)</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Visual Audit Insights (Category Share & Top Vendors) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Category Share */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-rose-600" />
              <span>Audited Category Distribution</span>
            </h4>
            <span className="text-[11px] text-slate-400 font-mono">
              {Object.keys(auditMetrics.categoryTotals).length} Active Categories
            </span>
          </div>

          {filteredExpenses.length === 0 ? (
            <p className="text-xs text-slate-400 italic py-4 text-center">No transactions match current filters.</p>
          ) : (
            <div className="space-y-3">
              {(Object.entries(auditMetrics.categoryTotals) as [string, { total: number; count: number }][])
                .sort((a, b) => b[1].total - a[1].total)
                .map(([catKey, catData]) => {
                  const meta = CATEGORY_META[catKey as ExpenseCategory] || CATEGORY_META.other;
                  const IconComp = meta.icon;
                  const percent = auditMetrics.totalAmount > 0 ? Math.round((catData.total / auditMetrics.totalAmount) * 100) : 0;

                  return (
                    <div key={catKey} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className={`p-1.5 rounded-lg ${meta.bg} ${meta.text}`}>
                            <IconComp className="w-3.5 h-3.5" />
                          </span>
                          <span className="font-bold text-slate-800 dark:text-slate-200">{meta.label}</span>
                          <span className="text-[10px] text-slate-400 font-mono">({catData.count} vouchers)</span>
                        </div>
                        <div className="font-mono text-right">
                          <span className="font-black text-slate-900 dark:text-white">Rs. {catData.total.toLocaleString()}</span>
                          <span className="ml-2 text-[10px] text-slate-400">({percent}%)</span>
                        </div>
                      </div>
                      <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-rose-600 h-full rounded-full transition-all duration-300"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>

        {/* Top Vendors Spent */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-amber-600" />
              <span>Top Vendors / Payees</span>
            </h4>
            <span className="text-[11px] text-slate-400 font-mono">Ranked by Outflow</span>
          </div>

          {auditMetrics.topVendors.length === 0 ? (
            <p className="text-xs text-slate-400 italic py-4 text-center">No vendor records found.</p>
          ) : (
            <div className="space-y-2.5">
              {auditMetrics.topVendors.map(([vendor, total], idx) => {
                const percent = auditMetrics.totalAmount > 0 ? Math.round((total / auditMetrics.totalAmount) * 100) : 0;
                return (
                  <div
                    key={vendor}
                    onClick={() => setSelectedVendor(vendor)}
                    className="p-2.5 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between cursor-pointer transition-colors"
                    title={`Filter by ${vendor}`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 text-[10px] font-mono font-bold flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <div>
                        <span className="font-bold text-xs text-slate-900 dark:text-white block truncate max-w-[140px]">
                          {vendor}
                        </span>
                        <span className="text-[10px] text-slate-400">{percent}% of audit total</span>
                      </div>
                    </div>
                    <span className="font-mono font-black text-xs text-rose-600 dark:text-rose-400">
                      Rs. {total.toLocaleString()}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Audited Expense Entries Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <Receipt className="w-4 h-4 text-rose-600" />
              <h3 className="font-black text-slate-900 dark:text-white text-base">
                Historical Expense Entries Ledger
              </h3>
              <span className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full">
                {filteredExpenses.length} Records
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Verified chronological record of hospital expenditures.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 font-mono">
              Total: <strong className="text-slate-900 dark:text-white font-black">Rs. {auditMetrics.totalAmount.toLocaleString()}</strong>
            </span>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-400 font-extrabold uppercase text-[10px] border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="p-3 w-32">Voucher / Date</th>
                <th className="p-3">Expense Particulars</th>
                <th className="p-3">Category</th>
                <th className="p-3">Vendor / Payee</th>
                <th className="p-3">Mode</th>
                <th className="p-3 text-right">Amount (PKR)</th>
                <th className="p-3">Authorized By</th>
                <th className="p-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-sans">
              {filteredExpenses.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-12 text-center text-slate-400 space-y-2">
                    <Receipt className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600" />
                    <p className="font-bold text-slate-600 dark:text-slate-400">No expense entries match your audit filters.</p>
                    <p className="text-[11px] text-slate-400">Try broadening your date range, clearing the vendor, or resetting search.</p>
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="mt-2 text-xs font-bold text-rose-600 hover:underline cursor-pointer"
                    >
                      Clear all filters
                    </button>
                  </td>
                </tr>
              ) : (
                filteredExpenses.map((exp, idx) => {
                  const meta = CATEGORY_META[exp.category] || CATEGORY_META.other;
                  const IconComp = meta.icon;

                  return (
                    <tr
                      key={`${exp.id}-${idx}`}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="p-3 font-mono">
                        <span className="font-bold text-rose-700 dark:text-rose-400 block text-[11px]">
                          {exp.voucherNumber || exp.id}
                        </span>
                        <span className="text-[10px] text-slate-500 font-medium">
                          {formatBillDate(exp.date)}
                        </span>
                      </td>

                      <td className="p-3">
                        <strong className="text-slate-900 dark:text-white block text-xs">
                          {exp.title}
                        </strong>
                        {exp.notes && (
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 block line-clamp-1">
                            {exp.notes}
                          </span>
                        )}
                      </td>

                      <td className="p-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold border ${meta.bg} ${meta.text} ${meta.border}`}
                        >
                          <IconComp className="w-3 h-3" />
                          <span>{meta.label}</span>
                        </span>
                      </td>

                      <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">
                        <div className="flex items-center gap-1.5">
                          <Building className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="truncate max-w-[160px]">{exp.paidTo || 'Vendor'}</span>
                        </div>
                      </td>

                      <td className="p-3">
                        <span className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-bold px-2 py-0.5 rounded">
                          {exp.paymentMode}
                        </span>
                      </td>

                      <td className="p-3 text-right font-mono font-black text-rose-600 dark:text-rose-400 text-sm">
                        Rs. {exp.amount.toLocaleString()}
                      </td>

                      <td className="p-3 text-slate-600 dark:text-slate-400 font-medium text-[11px]">
                        {exp.addedBy || 'Administrator'}
                      </td>

                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => setSelectedVoucherForPrint(exp)}
                            className="p-1.5 text-sky-700 hover:bg-sky-50 dark:hover:bg-sky-900/40 rounded-lg transition-colors cursor-pointer"
                            title="Print Official Payment Voucher"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEditExpense(exp)}
                            className="p-1.5 text-amber-700 hover:bg-amber-50 dark:hover:bg-amber-900/40 rounded-lg transition-colors cursor-pointer"
                            title="Edit Expense Details"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteExpense(exp)}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/40 rounded-lg transition-colors cursor-pointer"
                            title="Delete Expense"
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

      {/* ADD / EDIT EXPENSE MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl max-w-lg w-full p-4 sm:p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4 max-h-[92vh] overflow-y-auto my-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-100 dark:bg-rose-900/40 text-rose-600 dark:text-rose-400 flex items-center justify-center font-bold">
                  <Receipt className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 dark:text-white text-base">
                    {editingExpense ? 'Edit Expense Record' : 'Record Hospital Expenditure'}
                  </h3>
                  <p className="text-xs text-slate-500 font-mono">Official Treasury Outflow Voucher</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveExpense} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Expense Title / Purpose *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. LESCO Electricity Bill for Oct 2026"
                  value={expenseForm.title}
                  onChange={(e) => setExpenseForm({ ...expenseForm, title: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Category *
                  </label>
                  <select
                    value={expenseForm.category}
                    onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value as ExpenseCategory })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-rose-500"
                  >
                    {Object.entries(CATEGORY_META).map(([key, meta]) => (
                      <option key={key} value={key}>
                        {meta.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Amount Paid (PKR) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="e.g. 15000"
                    value={expenseForm.amount}
                    onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs font-mono font-bold text-rose-600 dark:text-rose-400 focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Expense Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={expenseForm.date}
                    onChange={(e) => setExpenseForm({ ...expenseForm, date: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Vendor / Payee Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. LESCO, CleanCare Ltd"
                    value={expenseForm.paidTo}
                    onChange={(e) => setExpenseForm({ ...expenseForm, paidTo: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Payment Mode
                  </label>
                  <select
                    value={expenseForm.paymentMode}
                    onChange={(e) => setExpenseForm({ ...expenseForm, paymentMode: e.target.value as any })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-rose-500"
                  >
                    <option value="Cash">Cash</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cheque">Cheque</option>
                    <option value="Online">Online / Mobile Wallet</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Voucher Number
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. VCH-2026-0091"
                    value={expenseForm.voucherNumber}
                    onChange={(e) => setExpenseForm({ ...expenseForm, voucherNumber: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Audit Remarks / Notes
                </label>
                <textarea
                  rows={2}
                  placeholder="Reason, invoice reference, or payment voucher details..."
                  value={expenseForm.notes}
                  onChange={(e) => setExpenseForm({ ...expenseForm, notes: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white rounded-xl shadow-md transition-colors cursor-pointer"
                >
                  {editingExpense ? 'Save Voucher Changes' : 'Confirm & Record Expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SINGLE VOUCHER PRINT MODAL */}
      {selectedVoucherForPrint && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/70 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-4 sm:p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto my-auto">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
              <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">Official Hospital Payment Voucher</h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 sm:px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Voucher</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedVoucherForPrint(null)}
                  className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Standard A4 Printable Single Voucher Box */}
            <div className="overflow-x-auto">
              <div className="p-6 border-2 border-slate-900 rounded-none bg-white font-sans space-y-5 text-black min-w-[560px] sm:min-w-0">
              {/* Header */}
              <div className="flex items-center justify-between border-b-2 border-black pb-3">
                <div className="flex items-center">
                  <AHCLogo size="md" showText={true} />
                </div>
                <div className="text-right text-xs font-bold leading-tight">
                  <p className="font-black text-sm uppercase">PAYMENT DISBURSEMENT VOUCHER</p>
                  <p className="text-[10px] text-slate-600 font-mono">Voucher #: {selectedVoucherForPrint.voucherNumber || selectedVoucherForPrint.id}</p>
                  <p className="text-[10px] text-slate-600">Date: {formatBillDate(selectedVoucherForPrint.date)}</p>
                </div>
              </div>

              {/* Voucher Particulars */}
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="p-3 bg-slate-50 border border-slate-300 space-y-1">
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Paid To / Payee:</span>
                  <span className="text-base font-black text-slate-900 block">{selectedVoucherForPrint.paidTo || 'Vendor'}</span>
                  <span className="text-[10px] text-slate-600 font-mono">Mode: {selectedVoucherForPrint.paymentMode}</span>
                </div>
                <div className="p-3 bg-rose-50 border border-rose-300 text-right space-y-1">
                  <span className="text-[10px] font-bold text-rose-800 uppercase block">Total Amount Disbursed:</span>
                  <span className="text-2xl font-black font-mono text-rose-900 block">
                    Rs. {selectedVoucherForPrint.amount.toLocaleString()}
                  </span>
                  <span className="text-[10px] text-rose-700 font-bold block uppercase">
                    Category: {CATEGORY_META[selectedVoucherForPrint.category]?.label || selectedVoucherForPrint.category}
                  </span>
                </div>
              </div>

              {/* Purpose & Description */}
              <div className="border border-slate-300 p-3 text-xs space-y-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Account Particulars &amp; Purpose:</span>
                <p className="font-bold text-slate-900 text-sm">{selectedVoucherForPrint.title}</p>
                {selectedVoucherForPrint.notes && (
                  <p className="text-xs text-slate-600 pt-1 border-t border-slate-200 mt-1">{selectedVoucherForPrint.notes}</p>
                )}
              </div>

              {/* Sign-off Stamps */}
              <div className="pt-8 border-t-2 border-black grid grid-cols-3 gap-4 text-xs text-center">
                <div className="border-t border-black pt-1">
                  <p className="font-bold">{selectedVoucherForPrint.addedBy || 'Accountant'}</p>
                  <p className="text-[9px] text-slate-500">Prepared By</p>
                </div>
                <div className="border-t border-black pt-1">
                  <p className="font-bold">Finance Manager</p>
                  <p className="text-[9px] text-slate-500">Audited &amp; Verified</p>
                </div>
                <div className="border-t border-black pt-1">
                  <p className="font-bold">Medical Superintendent</p>
                  <p className="text-[9px] text-slate-500">Approved for Payment</p>
                </div>
              </div>

              {/* Contact Footer */}
              <div className="pt-2 text-center text-[9px] text-slate-500 border-t border-slate-200">
                Al-Shaafi Healthcare • 1-B, Guldasht Town Zarar Shaheed Road, Lahore Cantt. • 0423-6630654
              </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FULL AUDIT REPORT PRINT MODAL */}
      {isAuditReportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/75 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-4xl w-full p-4 sm:p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto my-auto">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
              <div>
                <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">Print Certified Expense Audit Statement</h3>
                <p className="text-xs text-slate-500">Official statement matching active filters</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 sm:px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Document</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsAuditReportModalOpen(false)}
                  className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Printable A4 Container */}
            <div className="overflow-x-auto">
              <div className="p-6 sm:p-8 border-2 border-black bg-white text-black font-sans space-y-6 min-w-[680px] sm:min-w-0">
              {/* Official Letterhead */}
              <div className="flex items-center justify-between border-b-2 border-black pb-4">
                <AHCLogo size="md" showText={true} />
                <div className="text-right text-xs space-y-0.5">
                  <p className="font-black text-sm uppercase tracking-wider text-rose-700">EXPENDITURE AUDIT STATEMENT</p>
                  <p className="text-[10px] text-slate-600">Generated: {new Date().toLocaleString()}</p>
                  <p className="text-[10px] text-slate-600">Authorized Auditor: {currentUser.name}</p>
                </div>
              </div>

              {/* Audit Scope / Applied Parameters */}
              <div className="bg-slate-50 border border-slate-300 p-3 text-xs grid grid-cols-3 gap-3">
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Audit Date Scope:</span>
                  <span className="font-bold">
                    {startDate && endDate ? `${formatBillDate(startDate)} to ${formatBillDate(endDate)}` : startDate ? `From ${formatBillDate(startDate)}` : endDate ? `Up to ${formatBillDate(endDate)}` : 'All Available Records'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Selected Category:</span>
                  <span className="font-bold">{selectedCategory === 'all' ? 'All Expense Categories' : (CATEGORY_META[selectedCategory as ExpenseCategory]?.label || selectedCategory)}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Vendor Filter:</span>
                  <span className="font-bold">{selectedVendor === 'all' ? 'All Vendors & Payees' : selectedVendor}</span>
                </div>
              </div>

              {/* Summary KPIs */}
              <div className="grid grid-cols-3 gap-3 text-center border-t border-b border-black py-3">
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Total Expenditure</span>
                  <span className="text-xl font-black font-mono text-rose-700">Rs. {auditMetrics.totalAmount.toLocaleString()}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Audited Vouchers</span>
                  <span className="text-xl font-black font-mono">{auditMetrics.count}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Average per Voucher</span>
                  <span className="text-xl font-black font-mono">Rs. {auditMetrics.avgPerVoucher.toLocaleString()}</span>
                </div>
              </div>

              {/* Audited Entries List */}
              <div className="space-y-2">
                <span className="text-xs font-black uppercase tracking-wider block">Audited Itemized Disbursements:</span>
                <table className="w-full text-left text-xs border border-black">
                  <thead className="bg-slate-100 text-black border-b border-black text-[10px] uppercase font-bold">
                    <tr>
                      <th className="p-1.5 border-r border-black w-24">Voucher</th>
                      <th className="p-1.5 border-r border-black w-24">Date</th>
                      <th className="p-1.5 border-r border-black">Particulars &amp; Purpose</th>
                      <th className="p-1.5 border-r border-black">Vendor</th>
                      <th className="p-1.5 border-r border-black w-20">Category</th>
                      <th className="p-1.5 border-r border-black w-16">Mode</th>
                      <th className="p-1.5 text-right w-28">Amount (PKR)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-300">
                    {filteredExpenses.map((e, idx) => (
                      <tr key={idx} className="text-[11px]">
                        <td className="p-1.5 font-mono font-bold border-r border-slate-300">{e.voucherNumber || e.id}</td>
                        <td className="p-1.5 border-r border-slate-300">{formatBillDate(e.date)}</td>
                        <td className="p-1.5 border-r border-slate-300 font-semibold">{e.title}</td>
                        <td className="p-1.5 border-r border-slate-300">{e.paidTo}</td>
                        <td className="p-1.5 border-r border-slate-300">{CATEGORY_META[e.category]?.label || e.category}</td>
                        <td className="p-1.5 border-r border-slate-300">{e.paymentMode}</td>
                        <td className="p-1.5 text-right font-mono font-bold">Rs. {e.amount.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="border-t-2 border-black bg-slate-100 font-black">
                    <tr>
                      <td colSpan={6} className="p-2 text-right uppercase">Audited Grand Total:</td>
                      <td className="p-2 text-right font-mono text-rose-700">Rs. {auditMetrics.totalAmount.toLocaleString()}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Sign-offs */}
              <div className="pt-8 border-t-2 border-black grid grid-cols-2 gap-8 text-xs text-center">
                <div className="border-t border-black pt-1">
                  <p className="font-bold">Chief Finance &amp; Audit Officer</p>
                  <p className="text-[9px] text-slate-500">Signature &amp; Verification</p>
                </div>
                <div className="border-t border-black pt-1">
                  <p className="font-bold">Medical Superintendent (M.S.)</p>
                  <p className="text-[9px] text-slate-500">Official Seal &amp; Approval</p>
                </div>
              </div>

              {/* Footer */}
              <div className="pt-3 border-t border-slate-300 text-center text-[10px] text-slate-600 space-y-0.5">
                <p className="font-bold">
                  Al-Shaafi Healthcare, 1-B, Guldasht Town Zarar Shaheed Road, Lahore Cantt. • Phone: 0423-6630654 | 0304-4441447
                </p>
                <p className="text-[9px] text-slate-500 uppercase">
                  CONFIDENTIAL FINANCIAL AUDIT RECORD • STRICTLY FOR HOSPITAL AUDIT &amp; REGULATORY COMPLIANCE
                </p>
              </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
