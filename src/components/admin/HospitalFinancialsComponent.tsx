import React, { useState, useEffect } from 'react';
import { StaffUser, HospitalExpense, ExpenseCategory, DailyEarningBreakdown, MonthlyEarningBreakdown } from '../../types';
import { store } from '../../services/store';
import { AHCLogo, AHCLogoSymbol } from '../common/AHCLogo';
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  Receipt,
  Plus,
  Trash2,
  Edit2,
  Calendar,
  Filter,
  Search,
  CheckCircle2,
  AlertCircle,
  Clock,
  Printer,
  Download,
  Building,
  Zap,
  ShieldCheck,
  Users,
  Package,
  Wrench,
  Fuel,
  Sparkles,
  RefreshCw,
  FileText,
  Lock,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
} from 'lucide-react';
import { ExpenseReportHistoryComponent } from './ExpenseReportHistoryComponent';

interface HospitalFinancialsComponentProps {
  currentUser: StaffUser;
}

const CATEGORY_META: Record<
  ExpenseCategory,
  { label: string; bg: string; text: string; icon: any }
> = {
  salaries: { label: 'Staff Salaries', bg: 'bg-indigo-100 dark:bg-indigo-900/40', text: 'text-indigo-800 dark:text-indigo-300', icon: Users },
  utilities: { label: 'Utilities (Elec/Water/Gas)', bg: 'bg-amber-100 dark:bg-amber-900/40', text: 'text-amber-800 dark:text-amber-300', icon: Zap },
  medical_supplies: { label: 'Medical Supplies', bg: 'bg-emerald-100 dark:bg-emerald-900/40', text: 'text-emerald-800 dark:text-emerald-300', icon: Package },
  pharmacy_stock: { label: 'Pharmacy Stock', bg: 'bg-cyan-100 dark:bg-cyan-900/40', text: 'text-cyan-800 dark:text-cyan-300', icon: Package },
  maintenance: { label: 'Facility Maintenance', bg: 'bg-slate-100 dark:bg-slate-800', text: 'text-slate-800 dark:text-slate-300', icon: Wrench },
  rent: { label: 'Building Rent', bg: 'bg-purple-100 dark:bg-purple-900/40', text: 'text-purple-800 dark:text-purple-300', icon: Building },
  equipment: { label: 'Medical Equipment', bg: 'bg-blue-100 dark:bg-blue-900/40', text: 'text-blue-800 dark:text-blue-300', icon: Wrench },
  marketing: { label: 'Public Awareness', bg: 'bg-pink-100 dark:bg-pink-900/40', text: 'text-pink-800 dark:text-pink-300', icon: Sparkles },
  other: { label: 'General / Miscellaneous', bg: 'bg-stone-100 dark:bg-stone-800', text: 'text-stone-800 dark:text-stone-300', icon: Receipt },
};

const EXPENSE_PRESETS = [
  { title: 'Hospital Electricity Bill (LESCO)', category: 'utilities' as ExpenseCategory, amount: 15000, paidTo: 'LESCO Lahore' },
  { title: 'Oxygen Cylinder Refills (2x Tanks)', category: 'medical_supplies' as ExpenseCategory, amount: 6000, paidTo: 'Pakistan Oxygen Ltd' },
  { title: 'Staff Payroll / Salary Disbursement', category: 'salaries' as ExpenseCategory, amount: 75000, paidTo: 'Nursing & Duty Staff' },
  { title: 'Surgical Consumables & Gauze Stock', category: 'medical_supplies' as ExpenseCategory, amount: 8500, paidTo: 'Lahore Surgical Mart' },
  { title: 'Generator Diesel Fuel (Backup Power)', category: 'utilities' as ExpenseCategory, amount: 12000, paidTo: 'PSO Fuel Station' },
  { title: 'Sanitization & Infection Control Fluids', category: 'maintenance' as ExpenseCategory, amount: 4500, paidTo: 'CleanCare Supplies' },
  { title: 'Central Pharmacy Wholesale Medicines Refill', category: 'pharmacy_stock' as ExpenseCategory, amount: 35000, paidTo: 'Glaxo / Searle Distribution' },
];

export const HospitalFinancialsComponent: React.FC<HospitalFinancialsComponentProps> = ({ currentUser }) => {
  // Strict admin access verification
  const isAdmin = currentUser.role === 'admin' || currentUser.isMasterAdmin === true;

  const [financials, setFinancials] = useState(() => store.getRealtimeFinancials());
  const [expenses, setExpenses] = useState<HospitalExpense[]>(() => store.getExpenses());
  const [activeSubTab, setActiveSubTab] = useState<'overview' | 'daily' | 'monthly' | 'expenses' | 'expense_history'>('overview');

  // Expenses filtering & search
  const [expenseSearch, setExpenseSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [paymentModeFilter, setPaymentModeFilter] = useState<string>('all');

  // Add / Edit Expense Modal State
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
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

  // Daily tracker view filters
  const [dailyDaysRange, setDailyDaysRange] = useState<'7' | '30' | 'all'>('30');
  const [dailySearch, setDailySearch] = useState('');

  // Print Report Modal State
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  useEffect(() => {
    const handleSync = () => {
      setFinancials(store.getRealtimeFinancials());
      setExpenses(store.getExpenses());
    };
    handleSync();
    const unsubscribe = store.subscribe(handleSync);
    return () => unsubscribe();
  }, []);

  // Security guard for non-admins
  if (!isAdmin) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900/50 rounded-2xl p-8 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto">
          <Lock className="w-8 h-8" />
        </div>
        <h3 className="text-lg font-black text-slate-900 dark:text-white">Confidential Financials &amp; Expenses Console</h3>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Access restricted. Hospital expenses, financial ledgers, and real-time revenue analytics are accessible exclusively to authorized Hospital Administrators.
        </p>
      </div>
    );
  }

  const handleOpenAddExpense = (preset?: typeof EXPENSE_PRESETS[0]) => {
    setEditingExpense(null);
    setExpenseForm({
      title: preset?.title || '',
      category: preset?.category || 'utilities',
      amount: preset ? String(preset.amount) : '',
      date: new Date().toISOString().split('T')[0],
      paidTo: preset?.paidTo || '',
      paymentMode: 'Cash',
      voucherNumber: `VCH-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      notes: '',
    });
    setIsExpenseModalOpen(true);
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
    setIsExpenseModalOpen(true);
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

    setIsExpenseModalOpen(false);
  };

  const handleDeleteExpense = (id: string, title: string) => {
    if (confirm(`Are you sure you want to delete the expense record for "${title}"?`)) {
      store.deleteExpense(id);
    }
  };

  // Filtered expenses list
  const filteredExpenses = expenses.filter((e) => {
    const matchesSearch =
      e.title.toLowerCase().includes(expenseSearch.toLowerCase()) ||
      e.paidTo.toLowerCase().includes(expenseSearch.toLowerCase()) ||
      (e.voucherNumber || '').toLowerCase().includes(expenseSearch.toLowerCase()) ||
      e.id.toLowerCase().includes(expenseSearch.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || e.category === categoryFilter;
    const matchesMode = paymentModeFilter === 'all' || e.paymentMode === paymentModeFilter;
    return matchesSearch && matchesCategory && matchesMode;
  });

  // Filtered daily breakdown
  const filteredDailyBreakdown = financials.dailyBreakdown
    .filter((d) => {
      if (!dailySearch) return true;
      return d.date.includes(dailySearch) || d.dateLabel.toLowerCase().includes(dailySearch.toLowerCase());
    })
    .slice(0, dailyDaysRange === '7' ? 7 : dailyDaysRange === '30' ? 30 : undefined);

  return (
    <div className="space-y-6">
      {/* Top Banner: Real-Time Earnings Engine Indicator */}
      <div className="bg-gradient-to-r from-teal-900 via-slate-900 to-indigo-950 text-white rounded-3xl p-6 shadow-xl border border-teal-500/20 relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-1/4 -translate-y-1/4 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="bg-teal-500/20 text-teal-300 font-mono text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-teal-500/30 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Live Real-Time Earnings Engine
              </span>
              <span className="bg-rose-500/20 text-rose-300 font-mono text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-rose-500/30">
                Admin-Restricted Financials
              </span>
              <span className="text-[11px] text-slate-400">
                Previous mock earnings removed • 100% Dynamic ledger
              </span>
            </div>
            <h2 className="text-2xl font-black tracking-tight text-white flex items-center gap-2">
              <TrendingUp className="w-6 h-6 text-emerald-400" />
              <span>Real-Time Hospital Earnings &amp; Expenses Ledger</span>
            </h2>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
              Updates in real time with every OPD token, patient bill, home nursing booking, and hospital expense voucher. Calculated dynamically by day and by month.
            </p>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleOpenAddExpense()}
              className="px-4 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs rounded-xl shadow-lg shadow-rose-900/30 flex items-center gap-2 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Hospital Expense</span>
            </button>

            <button
              type="button"
              onClick={() => setIsPrintModalOpen(true)}
              className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold text-xs rounded-xl flex items-center gap-2 transition-colors cursor-pointer"
              title="Print standard A4 financial report"
            >
              <Printer className="w-4 h-4 text-teal-300" />
              <span>Print A4 Financials</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (confirm('Do you want to purge any lingering previous mock demo bills and recalculate all real-time stats?')) {
                  store.clearPreviousMockEarnings();
                }
              }}
              className="p-2.5 bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 rounded-xl text-xs transition-colors cursor-pointer"
              title="Purge previous mock demo bills"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Real-Time Live Stat Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mt-6">
          {/* 1. Today's Earning */}
          <div className="bg-slate-900/80 border border-teal-500/30 p-3.5 rounded-2xl">
            <span className="text-[10px] font-extrabold uppercase text-teal-300 tracking-wider block">
              Today's Earning
            </span>
            <div className="text-xl sm:text-2xl font-black font-mono text-emerald-400 mt-1">
              Rs. {financials.todayEarnings.toLocaleString()}
            </div>
            <span className="text-[10px] text-slate-400 font-mono block mt-0.5">
              {financials.todayBreakdown.tokenCount} tokens • {financials.todayBreakdown.billCount} bills
            </span>
          </div>

          {/* 2. Today's Expenses */}
          <div className="bg-slate-900/80 border border-rose-500/30 p-3.5 rounded-2xl">
            <span className="text-[10px] font-extrabold uppercase text-rose-300 tracking-wider block">
              Today's Expenses
            </span>
            <div className="text-xl sm:text-2xl font-black font-mono text-rose-400 mt-1">
              Rs. {financials.todayExpenses.toLocaleString()}
            </div>
            <span className="text-[10px] text-slate-400 font-mono block mt-0.5">
              Admin-verified vouchers
            </span>
          </div>

          {/* 3. Today's Net Profit */}
          <div className="bg-slate-900/80 border border-emerald-500/30 p-3.5 rounded-2xl">
            <span className="text-[10px] font-extrabold uppercase text-emerald-300 tracking-wider block">
              Today's Net Profit
            </span>
            <div className={`text-xl sm:text-2xl font-black font-mono mt-1 ${
              financials.todayNetProfit >= 0 ? 'text-teal-300' : 'text-rose-400'
            }`}>
              Rs. {financials.todayNetProfit.toLocaleString()}
            </div>
            <span className="text-[10px] text-slate-400 font-mono block mt-0.5">
              Net margin: {financials.todayEarnings > 0 ? Math.round((financials.todayNetProfit / financials.todayEarnings) * 100) : 0}%
            </span>
          </div>

          {/* 4. This Month's Earning */}
          <div className="bg-slate-900/80 border border-teal-500/30 p-3.5 rounded-2xl">
            <span className="text-[10px] font-extrabold uppercase text-teal-300 tracking-wider block">
              This Month's Earning
            </span>
            <div className="text-xl sm:text-2xl font-black font-mono text-white mt-1">
              Rs. {financials.monthlyEarnings.toLocaleString()}
            </div>
            <span className="text-[10px] text-slate-400 font-mono block mt-0.5">
              Current Month Total
            </span>
          </div>

          {/* 5. This Month's Expenses */}
          <div className="bg-slate-900/80 border border-rose-500/30 p-3.5 rounded-2xl">
            <span className="text-[10px] font-extrabold uppercase text-rose-300 tracking-wider block">
              Monthly Expenses
            </span>
            <div className="text-xl sm:text-2xl font-black font-mono text-rose-300 mt-1">
              Rs. {financials.monthlyExpenses.toLocaleString()}
            </div>
            <span className="text-[10px] text-slate-400 font-mono block mt-0.5">
              Month-to-date total
            </span>
          </div>

          {/* 6. Monthly Net Profit */}
          <div className="bg-slate-900/80 border border-indigo-500/30 p-3.5 rounded-2xl">
            <span className="text-[10px] font-extrabold uppercase text-indigo-300 tracking-wider block">
              Monthly Net Profit
            </span>
            <div className={`text-xl sm:text-2xl font-black font-mono mt-1 ${
              financials.monthlyNetProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}>
              Rs. {financials.monthlyNetProfit.toLocaleString()}
            </div>
            <span className="text-[10px] text-slate-400 font-mono block mt-0.5">
              Net balance in treasury
            </span>
          </div>
        </div>
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-3 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <button
            type="button"
            onClick={() => setActiveSubTab('overview')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeSubTab === 'overview'
                ? 'bg-teal-700 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>Financial Overview</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('daily')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeSubTab === 'daily'
                ? 'bg-teal-700 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Daily-by-Daily Earnings ({financials.dailyBreakdown.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('monthly')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeSubTab === 'monthly'
                ? 'bg-teal-700 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Monthly Earnings ({financials.monthlyBreakdown.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('expenses')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeSubTab === 'expenses'
                ? 'bg-rose-700 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Receipt className="w-4 h-4" />
            <span>Hospital Expenses ({expenses.length})</span>
            <span className="bg-rose-200 dark:bg-rose-900/60 text-rose-900 dark:text-rose-200 text-[10px] font-mono px-1.5 py-0.2 rounded-full">
              Admin Only
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('expense_history')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeSubTab === 'expense_history'
                ? 'bg-rose-700 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Expense Report History</span>
            <span className="bg-rose-100 dark:bg-rose-900/60 text-rose-800 dark:text-rose-200 text-[10px] font-mono px-1.5 py-0.2 rounded-full">
              Audit
            </span>
          </button>
        </div>

        <div className="text-xs text-slate-500 font-mono flex items-center gap-2">
          <span>Total Genuine Collections:</span>
          <strong className="text-slate-900 dark:text-white font-black text-sm">
            Rs. {financials.totalEarnings.toLocaleString()}
          </strong>
        </div>
      </div>

      {/* SUB-TAB 1: OVERVIEW & EXPENSE PRESETS */}
      {activeSubTab === 'overview' && (
        <div className="space-y-6">
          {/* Quick Expense Preset Bar for Admins */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-500" />
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-white">
                  Quick Add Hospital Expense (Common Presets)
                </h4>
              </div>
              <span className="text-[10px] text-slate-400">Click any preset to prefill expense voucher</span>
            </div>

            <div className="flex flex-wrap gap-2">
              {EXPENSE_PRESETS.map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleOpenAddExpense(preset)}
                  className="bg-slate-50 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-900/30 border border-slate-200 dark:border-slate-700 hover:border-rose-300 dark:hover:border-rose-700 px-3 py-2 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-200 hover:text-rose-700 dark:hover:text-rose-300 flex items-center gap-2 transition-all cursor-pointer group"
                >
                  <Plus className="w-3.5 h-3.5 text-slate-400 group-hover:text-rose-600 transition-colors" />
                  <span>{preset.title}</span>
                  <span className="font-mono font-bold text-slate-500 dark:text-slate-400 group-hover:text-rose-700 dark:group-hover:text-rose-300 text-[11px]">
                    (Rs. {preset.amount.toLocaleString()})
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Revenue Sources & Expense Category Breakdown Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Real-time Collections by Source */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <h3 className="font-black text-slate-900 dark:text-white text-sm flex items-center justify-between">
                <span>Real-Time Earning Distribution</span>
                <span className="text-[10px] font-mono text-teal-600 font-bold">● Active Ledger</span>
              </h3>

              <div className="space-y-3">
                {/* OPD Consultation Tokens */}
                <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-teal-100 dark:bg-teal-900/50 text-teal-800 dark:text-teal-300 flex items-center justify-center font-bold">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="font-extrabold text-xs text-slate-900 dark:text-white">OPD Consultation Tokens</h4>
                      <p className="text-[10px] text-slate-500">Reception desk registration &amp; OPD clinics</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="font-mono font-black text-sm text-slate-900 dark:text-white block">
                      Rs. {financials.dailyBreakdown.reduce((sum, d) => sum + d.tokensRevenue, 0).toLocaleString()}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {financials.dailyBreakdown.reduce((sum, d) => sum + d.tokensCount, 0)} visits
                    </span>
                  </div>
                </div>

                {/* Patient Invoices / Billing */}
                <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-sky-100 dark:bg-sky-900/50 text-sky-800 dark:text-sky-300 flex items-center justify-center font-bold">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="font-extrabold text-xs text-slate-900 dark:text-white">Invoices, Lab &amp; Pharmacy Bills</h4>
                      <p className="text-[10px] text-slate-500">Paid patient invoices &amp; therapy services</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="font-mono font-black text-sm text-slate-900 dark:text-white block">
                      Rs. {financials.dailyBreakdown.reduce((sum, d) => sum + d.billsRevenue, 0).toLocaleString()}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {financials.dailyBreakdown.reduce((sum, d) => sum + d.billsCount, 0)} bills paid
                    </span>
                  </div>
                </div>

                {/* Home Nursing & Clinical Services */}
                <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-purple-100 dark:bg-purple-900/50 text-purple-800 dark:text-purple-300 flex items-center justify-center font-bold">
                      <Building className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="font-extrabold text-xs text-slate-900 dark:text-white">Home Nursing Services</h4>
                      <p className="text-[10px] text-slate-500">Completed home nursing clinical visits</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="font-mono font-black text-sm text-slate-900 dark:text-white block">
                      Rs. {financials.dailyBreakdown.reduce((sum, d) => sum + d.nursingRevenue, 0).toLocaleString()}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {financials.dailyBreakdown.reduce((sum, d) => sum + d.nursingCount, 0)} home visits
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Hospital Expenses by Category */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-black text-slate-900 dark:text-white text-sm">Expenses by Category</h3>
                  <p className="text-xs text-slate-500">Total hospital expenditures recorded by admins</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSubTab('expenses')}
                  className="text-xs font-bold text-rose-600 hover:text-rose-500 transition-colors"
                >
                  View All &rarr;
                </button>
              </div>

              {Object.keys(financials.categoryExpenses).length === 0 ? (
                <div className="p-8 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl text-slate-400 text-xs">
                  No hospital expenses recorded yet. Use the "Add Hospital Expense" button above.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {Object.entries(financials.categoryExpenses).map(([catKey, totalAmt]) => {
                    const meta = CATEGORY_META[catKey as ExpenseCategory] || CATEGORY_META.other;
                    const IconComp = meta.icon;
                    const amtNumber = Number(totalAmt) || 0;
                    const percentage = financials.totalExpenses > 0 ? Math.round((amtNumber / financials.totalExpenses) * 100) : 0;
                    return (
                      <div key={catKey} className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <span className={`p-2 rounded-lg ${meta.bg} ${meta.text}`}>
                            <IconComp className="w-3.5 h-3.5" />
                          </span>
                          <div>
                            <span className="font-extrabold text-xs text-slate-900 dark:text-white block">{meta.label}</span>
                            <span className="text-[10px] text-slate-400 font-mono">{percentage}% of total expenses</span>
                          </div>
                        </div>
                        <span className="font-mono font-bold text-xs text-rose-600 dark:text-rose-400">
                          Rs. {totalAmt.toLocaleString()}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: DAILY-BY-DAILY EARNINGS UPDATE */}
      {activeSubTab === 'daily' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h3 className="font-black text-slate-900 dark:text-white text-base flex items-center gap-2">
                <Calendar className="w-5 h-5 text-teal-600" />
                <span>Daily by Daily Earnings Ledger</span>
              </h3>
              <p className="text-xs text-slate-500">
                Live chronological day-by-day record of hospital collections, daily expenses, and net profit.
              </p>
            </div>

            {/* Filter pills & search */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300">
                <button
                  type="button"
                  onClick={() => setDailyDaysRange('7')}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    dailyDaysRange === '7' ? 'bg-teal-700 text-white' : 'hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Last 7 Days
                </button>
                <button
                  type="button"
                  onClick={() => setDailyDaysRange('30')}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    dailyDaysRange === '30' ? 'bg-teal-700 text-white' : 'hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Last 30 Days
                </button>
                <button
                  type="button"
                  onClick={() => setDailyDaysRange('all')}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    dailyDaysRange === 'all' ? 'bg-teal-700 text-white' : 'hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  All Days
                </button>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter by date (YYYY-MM-DD)..."
                  value={dailySearch}
                  onChange={(e) => setDailySearch(e.target.value)}
                  className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>
          </div>

          {/* Daily Table */}
          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-400 font-extrabold uppercase text-[10px] border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="p-3">Date / Day</th>
                  <th className="p-3 text-right">OPD Tokens (Rs.)</th>
                  <th className="p-3 text-right">Invoices &amp; Bills (Rs.)</th>
                  <th className="p-3 text-right">Home Nursing (Rs.)</th>
                  <th className="p-3 text-right bg-teal-50/60 dark:bg-teal-950/20 font-black text-teal-900 dark:text-teal-200">
                    Gross Daily Earning
                  </th>
                  <th className="p-3 text-right text-rose-700 dark:text-rose-300">Daily Expenses</th>
                  <th className="p-3 text-right font-black">Net Daily Profit</th>
                  <th className="p-3 text-center">Activity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-mono">
                {filteredDailyBreakdown.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-slate-400 italic">
                      No earnings records found for the selected date filter.
                    </td>
                  </tr>
                ) : (
                  filteredDailyBreakdown.map((row) => {
                    const isToday = row.dateLabel.startsWith('Today');
                    return (
                      <tr
                        key={row.date}
                        className={`hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors ${
                          isToday ? 'bg-teal-50/30 dark:bg-teal-950/20 font-semibold' : ''
                        }`}
                      >
                        <td className="p-3 font-sans">
                          <span className="font-extrabold text-slate-900 dark:text-white block">
                            {row.dateLabel}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">{row.date}</span>
                        </td>
                        <td className="p-3 text-right">
                          <span className="font-bold text-slate-800 dark:text-slate-200">
                            Rs. {row.tokensRevenue.toLocaleString()}
                          </span>
                          <span className="text-[10px] text-slate-400 block">{row.tokensCount} tokens</span>
                        </td>
                        <td className="p-3 text-right">
                          <span className="font-bold text-slate-800 dark:text-slate-200">
                            Rs. {row.billsRevenue.toLocaleString()}
                          </span>
                          <span className="text-[10px] text-slate-400 block">{row.billsCount} bills</span>
                        </td>
                        <td className="p-3 text-right">
                          <span className="font-bold text-slate-800 dark:text-slate-200">
                            Rs. {row.nursingRevenue.toLocaleString()}
                          </span>
                          <span className="text-[10px] text-slate-400 block">{row.nursingCount} visits</span>
                        </td>
                        <td className="p-3 text-right bg-teal-50/40 dark:bg-teal-950/10">
                          <span className="text-sm font-black text-teal-800 dark:text-teal-300 font-mono">
                            Rs. {row.totalEarnings.toLocaleString()}
                          </span>
                        </td>
                        <td className="p-3 text-right font-bold text-rose-600 dark:text-rose-400">
                          Rs. {row.expenses.toLocaleString()}
                        </td>
                        <td className="p-3 text-right font-black text-sm">
                          <span
                            className={
                              row.netProfit >= 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }
                          >
                            Rs. {row.netProfit.toLocaleString()}
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          <span className="text-[10px] font-sans font-bold bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-slate-700 dark:text-slate-300">
                            {row.transactionCount} txn
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: MONTHLY EARNINGS UPDATE */}
      {activeSubTab === 'monthly' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
            <h3 className="font-black text-slate-900 dark:text-white text-base flex items-center gap-2">
              <Clock className="w-5 h-5 text-indigo-600" />
              <span>Monthly Hospital Earnings Update</span>
            </h3>
            <p className="text-xs text-slate-500">
              Aggregated monthly financial summary updated in real time as daily collections occur.
            </p>
          </div>

          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-400 font-extrabold uppercase text-[10px] border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="p-3">Month / Year</th>
                  <th className="p-3 text-right">OPD Revenue</th>
                  <th className="p-3 text-right">Bills &amp; Invoices</th>
                  <th className="p-3 text-right">Home Care</th>
                  <th className="p-3 text-right font-black text-indigo-900 dark:text-indigo-200 bg-indigo-50/50 dark:bg-indigo-950/20">
                    Gross Monthly Earning
                  </th>
                  <th className="p-3 text-right text-rose-700 dark:text-rose-300">Monthly Expenses</th>
                  <th className="p-3 text-right font-black">Net Hospital Profit</th>
                  <th className="p-3 text-center">Margin %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-mono">
                {financials.monthlyBreakdown.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-slate-400 italic">
                      No monthly financial records available yet.
                    </td>
                  </tr>
                ) : (
                  financials.monthlyBreakdown.map((mRow) => {
                    const margin =
                      mRow.totalEarnings > 0
                        ? Math.round((mRow.netProfit / mRow.totalEarnings) * 100)
                        : 0;
                    return (
                      <tr key={mRow.monthKey} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="p-3 font-sans">
                          <span className="font-black text-sm text-slate-900 dark:text-white block">
                            {mRow.monthLabel}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">{mRow.monthKey}</span>
                        </td>
                        <td className="p-3 text-right text-slate-700 dark:text-slate-300 font-bold">
                          Rs. {mRow.tokensRevenue.toLocaleString()}
                        </td>
                        <td className="p-3 text-right text-slate-700 dark:text-slate-300 font-bold">
                          Rs. {mRow.billsRevenue.toLocaleString()}
                        </td>
                        <td className="p-3 text-right text-slate-700 dark:text-slate-300 font-bold">
                          Rs. {mRow.nursingRevenue.toLocaleString()}
                        </td>
                        <td className="p-3 text-right bg-indigo-50/40 dark:bg-indigo-950/10 font-black text-sm text-indigo-900 dark:text-indigo-300 font-mono">
                          Rs. {mRow.totalEarnings.toLocaleString()}
                        </td>
                        <td className="p-3 text-right font-bold text-rose-600 dark:text-rose-400">
                          Rs. {mRow.expenses.toLocaleString()}
                        </td>
                        <td className="p-3 text-right font-black text-sm">
                          <span
                            className={
                              mRow.netProfit >= 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }
                          >
                            Rs. {mRow.netProfit.toLocaleString()}
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          <span
                            className={`text-[10px] font-sans font-bold px-2 py-0.5 rounded ${
                              margin >= 0
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                                : 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300'
                            }`}
                          >
                            {margin}%
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: HOSPITAL EXPENSES MANAGEMENT (ADMIN ONLY) */}
      {activeSubTab === 'expenses' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-rose-600" />
                <h3 className="font-black text-slate-900 dark:text-white text-base">
                  Hospital Expenses Voucher Ledger
                </h3>
                <span className="bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300 text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                  Admin Exclusive Access
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Only Hospital Administrators can view, record, or modify hospital expenditures.
              </p>
            </div>

            <button
              type="button"
              onClick={() => handleOpenAddExpense()}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs rounded-xl shadow-md flex items-center gap-2 transition-all cursor-pointer self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Record Expense</span>
            </button>
          </div>

          {/* Filters & Search Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search expense, vendor, voucher..."
                value={expenseSearch}
                onChange={(e) => setExpenseSearch(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-8 pr-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            <div>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-800 dark:text-slate-200"
              >
                <option value="all">All Categories ({expenses.length})</option>
                {Object.entries(CATEGORY_META).map(([key, meta]) => (
                  <option key={key} value={key}>
                    {meta.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <select
                value={paymentModeFilter}
                onChange={(e) => setPaymentModeFilter(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-800 dark:text-slate-200"
              >
                <option value="all">All Payment Modes</option>
                <option value="Cash">Cash</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Cheque">Cheque</option>
                <option value="Online">Online</option>
              </select>
            </div>
          </div>

          {/* Expenses Table */}
          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-400 font-extrabold uppercase text-[10px] border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="p-3 w-28">Voucher / Date</th>
                  <th className="p-3">Expense Title &amp; Description</th>
                  <th className="p-3 w-36">Category</th>
                  <th className="p-3">Paid To / Vendor</th>
                  <th className="p-3 w-28">Mode</th>
                  <th className="p-3 text-right w-32">Amount (Rs.)</th>
                  <th className="p-3 text-center w-24">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {filteredExpenses.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400 italic">
                      No expense records found matching the filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredExpenses.map((exp) => {
                    const meta = CATEGORY_META[exp.category] || CATEGORY_META.other;
                    const IconComp = meta.icon;
                    return (
                      <tr key={exp.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                        <td className="p-3">
                          <span className="font-mono font-bold text-rose-700 dark:text-rose-400 block">
                            {exp.voucherNumber || exp.id}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">{exp.date}</span>
                        </td>
                        <td className="p-3">
                          <strong className="text-slate-900 dark:text-white font-extrabold block">
                            {exp.title}
                          </strong>
                          {exp.notes && (
                            <span className="text-[10px] text-slate-500 line-clamp-1">{exp.notes}</span>
                          )}
                          <span className="text-[9.5px] text-slate-400 font-mono block">Added by: {exp.addedBy}</span>
                        </td>
                        <td className="p-3">
                          <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10.5px] font-bold ${meta.bg} ${meta.text}`}>
                            <IconComp className="w-3 h-3" />
                            <span>{meta.label}</span>
                          </span>
                        </td>
                        <td className="p-3 font-medium text-slate-800 dark:text-slate-200">
                          {exp.paidTo}
                        </td>
                        <td className="p-3 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                          {exp.paymentMode}
                        </td>
                        <td className="p-3 text-right font-mono font-black text-sm text-rose-600 dark:text-rose-400">
                          Rs. {exp.amount.toLocaleString()}
                        </td>
                        <td className="p-3 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleOpenEditExpense(exp)}
                              className="p-1 text-slate-500 hover:text-sky-600 rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                              title="Edit expense"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteExpense(exp.id, exp.title)}
                              className="p-1 text-slate-500 hover:text-rose-600 rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                              title="Delete expense"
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
      )}

      {/* SUB-TAB 5: EXPENSE REPORT HISTORY & AUDITING VIEW */}
      {activeSubTab === 'expense_history' && (
        <ExpenseReportHistoryComponent currentUser={currentUser} />
      )}

      {/* EXPENSE ENTRY MODAL (ADMIN ONLY) */}
      {isExpenseModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-850">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-100 dark:bg-rose-900/40 text-rose-600 dark:text-rose-400 flex items-center justify-center font-bold">
                  <Receipt className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-sm text-slate-900 dark:text-white">
                    {editingExpense ? 'Edit Hospital Expense Voucher' : 'Record Hospital Expenditure'}
                  </h3>
                  <p className="text-[10px] text-slate-500">Only authorized hospital admins can record expenses</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsExpenseModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1 rounded-lg"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSaveExpense} className="p-5 space-y-4 overflow-y-auto text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase text-[10px] mb-1">
                  Expense Title / Purpose *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Electricity Bill (LESCO), Staff Salaries, Oxygen Cylinder Refill"
                  value={expenseForm.title}
                  onChange={(e) => setExpenseForm({ ...expenseForm, title: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase text-[10px] mb-1">
                    Expense Category *
                  </label>
                  <select
                    value={expenseForm.category}
                    onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value as ExpenseCategory })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs"
                  >
                    {Object.entries(CATEGORY_META).map(([key, meta]) => (
                      <option key={key} value={key}>
                        {meta.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase text-[10px] mb-1">
                    Amount (PKR / Rs.) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    step="any"
                    placeholder="e.g. 15000"
                    value={expenseForm.amount}
                    onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase text-[10px] mb-1">
                    Expense Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={expenseForm.date}
                    onChange={(e) => setExpenseForm({ ...expenseForm, date: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase text-[10px] mb-1">
                    Payment Mode *
                  </label>
                  <select
                    value={expenseForm.paymentMode}
                    onChange={(e) => setExpenseForm({ ...expenseForm, paymentMode: e.target.value as HospitalExpense['paymentMode'] })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs"
                  >
                    <option value="Cash">Cash</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cheque">Cheque</option>
                    <option value="Online">Online / Card</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase text-[10px] mb-1">
                    Paid To / Vendor Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. LESCO, Ali Surgical, Staff Payroll"
                    value={expenseForm.paidTo}
                    onChange={(e) => setExpenseForm({ ...expenseForm, paidTo: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase text-[10px] mb-1">
                    Voucher / Invoice Number
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. VCH-2026-0812"
                    value={expenseForm.voucherNumber}
                    onChange={(e) => setExpenseForm({ ...expenseForm, voucherNumber: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase text-[10px] mb-1">
                  Additional Notes / Comments
                </label>
                <textarea
                  rows={2}
                  placeholder="Optional internal justification or approval reference..."
                  value={expenseForm.notes}
                  onChange={(e) => setExpenseForm({ ...expenseForm, notes: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsExpenseModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-black text-white bg-rose-600 hover:bg-rose-500 shadow-md shadow-rose-900/30 transition-all cursor-pointer"
                >
                  {editingExpense ? 'Save Changes' : 'Record Expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PRINTABLE A4 FINANCIAL REPORT MODAL */}
      {isPrintModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-3 overflow-y-auto print:p-0 print:bg-white print-modal-backdrop">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-4xl w-full overflow-hidden shadow-2xl max-h-[96vh] flex flex-col print:border-none print:shadow-none print:max-h-none print:rounded-none print-modal-box">
            <div className="p-3 sm:p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 no-print bg-slate-50 dark:bg-slate-850">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-teal-600 shrink-0" />
                <h3 className="font-black text-xs sm:text-sm text-slate-900 dark:text-white">
                  Hospital Real-Time Financial Statement (A4 Preview)
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 sm:px-4 py-2 bg-teal-700 hover:bg-teal-600 text-white font-extrabold text-xs rounded-xl flex items-center gap-2 shadow cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print A4 Hard Copy</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsPrintModalOpen(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-xl cursor-pointer"
                >
                  &times;
                </button>
              </div>
            </div>

            <div className="p-3 sm:p-8 overflow-auto flex justify-start md:justify-center print:p-0 print:overflow-visible printable-medical-record">
              <div className="print-a4-sheet min-w-[680px] sm:min-w-0 w-full max-w-[210mm] mx-auto bg-white text-black p-6 space-y-5 border border-slate-200 print:border-none">
                {/* Official Header */}
                <div className="border-b-2 border-black pb-3 flex items-center justify-between gap-4">
                  <AHCLogo size="md" showText={true} />
                  <div className="text-right">
                    <span className="text-xs font-black uppercase tracking-wider bg-black text-white px-2 py-0.5 rounded">
                      Financial Statement
                    </span>
                    <p className="text-[10px] font-mono text-slate-700 mt-1">
                      Generated: {new Date().toLocaleDateString('en-GB')} {new Date().toLocaleTimeString()}
                    </p>
                    <p className="text-[10px] text-slate-600">Generated by: {currentUser.name} (Admin)</p>
                  </div>
                </div>

                <div className="text-center py-1 bg-slate-100 border border-slate-300">
                  <h2 className="text-sm font-black uppercase tracking-widest text-black">
                    OFFICIAL HOSPITAL EARNINGS &amp; EXPENDITURE AUDIT REPORT
                  </h2>
                </div>

                {/* Key Metrics */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center border-2 border-black p-3 text-xs">
                  <div>
                    <span className="text-[9px] uppercase font-bold text-slate-600 block">Today's Collections</span>
                    <strong className="text-sm font-mono text-black">Rs. {financials.todayEarnings.toLocaleString()}</strong>
                  </div>
                  <div>
                    <span className="text-[9px] uppercase font-bold text-slate-600 block">Today's Expenses</span>
                    <strong className="text-sm font-mono text-rose-700">Rs. {financials.todayExpenses.toLocaleString()}</strong>
                  </div>
                  <div>
                    <span className="text-[9px] uppercase font-bold text-slate-600 block">Monthly Collections</span>
                    <strong className="text-sm font-mono text-black">Rs. {financials.monthlyEarnings.toLocaleString()}</strong>
                  </div>
                  <div>
                    <span className="text-[9px] uppercase font-bold text-slate-600 block">Monthly Net Profit</span>
                    <strong className="text-sm font-mono text-emerald-800">Rs. {financials.monthlyNetProfit.toLocaleString()}</strong>
                  </div>
                </div>

                {/* Daily Breakdown Snapshot */}
                <div className="space-y-2">
                  <h4 className="text-xs font-black uppercase border-b border-black pb-1">
                    Recent Daily Collections Log
                  </h4>
                  <table className="w-full text-left text-[11px] border border-black">
                    <thead className="bg-slate-100 font-bold border-b border-black">
                      <tr>
                        <th className="p-1.5">Date</th>
                        <th className="p-1.5 text-right">OPD Revenue</th>
                        <th className="p-1.5 text-right">Bills Revenue</th>
                        <th className="p-1.5 text-right">Home Care</th>
                        <th className="p-1.5 text-right">Total Earnings</th>
                        <th className="p-1.5 text-right">Expenses</th>
                        <th className="p-1.5 text-right">Net Profit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-300 font-mono">
                      {financials.dailyBreakdown.slice(0, 10).map((d) => (
                        <tr key={d.date}>
                          <td className="p-1 font-sans">{d.dateLabel}</td>
                          <td className="p-1 text-right">Rs. {d.tokensRevenue.toLocaleString()}</td>
                          <td className="p-1 text-right">Rs. {d.billsRevenue.toLocaleString()}</td>
                          <td className="p-1 text-right">Rs. {d.nursingRevenue.toLocaleString()}</td>
                          <td className="p-1 text-right font-bold">Rs. {d.totalEarnings.toLocaleString()}</td>
                          <td className="p-1 text-right text-rose-700">Rs. {d.expenses.toLocaleString()}</td>
                          <td className="p-1 text-right font-black">Rs. {d.netProfit.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Sign-off */}
                <div className="pt-8 border-t-2 border-black grid grid-cols-2 gap-8 text-xs text-center">
                  <div className="border-t border-black pt-1">
                    <p className="font-bold">Hospital Finance Officer</p>
                    <p className="text-[9px] text-slate-500">Signature</p>
                  </div>
                  <div className="border-t border-black pt-1">
                    <p className="font-bold">Medical Superintendent (M.S.)</p>
                    <p className="text-[9px] text-slate-500">Official Stamp &amp; Approval</p>
                  </div>
                </div>

                {/* Footer with contact details */}
                <div className="pt-3 border-t border-slate-300 text-center text-[10px] text-slate-600 space-y-0.5">
                  <p className="font-bold">
                    Al-Shaafi Healthcare, 1-B, Guldasht Town Zarar Shaheed Road, Lahore Cantt. • Phone: 0423-6630654 | 0304-4441447
                  </p>
                  <p className="text-[9px] text-slate-500 uppercase">
                    CONFIDENTIAL FINANCIAL RECORD • FOR HOSPITAL ADMINISTRATION &amp; AUDIT PURPOSES ONLY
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
