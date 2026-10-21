import React, { useState, useEffect } from 'react';
import { store } from '../../services/store';
import { ActivityLog } from '../../types';
import {
  Activity,
  Calendar,
  Search,
  Filter,
  Download,
  RefreshCw,
  Clock,
  User,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  FileText,
  DollarSign,
  Heart,
  Pill,
  FlaskConical,
  Stethoscope,
  Building,
} from 'lucide-react';

export const ActivitiesExplorerComponent: React.FC = () => {
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'week'>('all');

  const loadActivities = () => {
    setActivities(store.getActivities());
  };

  useEffect(() => {
    loadActivities();
    const unsubscribe = store.subscribe(loadActivities);
    return () => unsubscribe();
  }, []);

  const filteredActivities = activities.filter((act) => {
    // Category match
    if (selectedCategory !== 'all' && act.category !== selectedCategory) {
      return false;
    }

    // Date filter
    if (dateFilter === 'today') {
      const isToday =
        new Date(act.timestamp).toDateString() === new Date().toDateString();
      if (!isToday) return false;
    } else if (dateFilter === 'week') {
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      if (new Date(act.timestamp) < sevenDaysAgo) return false;
    }

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = act.title.toLowerCase().includes(q);
      const matchDesc = act.description.toLowerCase().includes(q);
      const matchActor = act.actor.toLowerCase().includes(q);
      const matchMeta = act.metadata ? JSON.stringify(act.metadata).toLowerCase().includes(q) : false;
      return matchTitle || matchDesc || matchActor || matchMeta;
    }

    return true;
  });

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'booking':
        return <Calendar className="w-4 h-4 text-sky-600" />;
      case 'patient':
        return <Heart className="w-4 h-4 text-rose-600" />;
      case 'billing':
        return <DollarSign className="w-4 h-4 text-emerald-600" />;
      case 'prescription':
        return <Stethoscope className="w-4 h-4 text-indigo-600" />;
      case 'lab':
        return <FlaskConical className="w-4 h-4 text-amber-600" />;
      case 'pharmacy':
        return <Pill className="w-4 h-4 text-purple-600" />;
      case 'staff':
      case 'auth':
        return <ShieldCheck className="w-4 h-4 text-teal-600" />;
      default:
        return <Activity className="w-4 h-4 text-slate-600" />;
    }
  };

  const getCategoryBadgeClass = (category: string) => {
    switch (category) {
      case 'booking':
        return 'bg-sky-50 text-sky-700 border-sky-200';
      case 'patient':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'billing':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'prescription':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'lab':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'pharmacy':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'staff':
      case 'auth':
        return 'bg-teal-50 text-teal-700 border-teal-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const handleExportCSV = () => {
    const headers = ['ID', 'Category', 'Title', 'Description', 'Actor', 'Timestamp', 'Status'];
    const rows = filteredActivities.map((a) => [
      `"${a.id}"`,
      `"${a.category}"`,
      `"${a.title.replace(/"/g, '""')}"`,
      `"${a.description.replace(/"/g, '""')}"`,
      `"${a.actor}"`,
      `"${a.timestamp}"`,
      `"${a.status || 'info'}"`,
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `AHC_Activities_Audit_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    store.addToast('Activity Log Exported', 'CSV file downloaded successfully', 'success', 'Audit');
  };

  // Metrics
  const totalActivities = activities.length;
  const bookingActivities = activities.filter((a) => a.category === 'booking').length;
  const billingActivities = activities.filter((a) => a.category === 'billing').length;
  const patientActivities = activities.filter((a) => a.category === 'patient').length;

  return (
    <div className="space-y-6">
      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Total Activities
            </span>
            <div className="p-2 rounded-xl bg-teal-50 text-teal-600">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-800 mt-2">{totalActivities}</p>
          <span className="text-[11px] text-slate-400 font-medium">Full website event log</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Bookings Done
            </span>
            <div className="p-2 rounded-xl bg-sky-50 text-sky-600">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-sky-700 mt-2">{bookingActivities}</p>
          <span className="text-[11px] text-slate-400 font-medium">OPD Tokens & Home Care</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Billing Events
            </span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-emerald-700 mt-2">{billingActivities}</p>
          <span className="text-[11px] text-slate-400 font-medium">Invoices & payments</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Patients Registered
            </span>
            <div className="p-2 rounded-xl bg-rose-50 text-rose-600">
              <Heart className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-rose-700 mt-2">{patientActivities}</p>
          <span className="text-[11px] text-slate-400 font-medium">Patient registrations</span>
        </div>
      </div>

      {/* Control Bar: Filters & Search */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search activities by keyword, patient name, doctor, actor, bill #, token #..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 font-medium"
            />
          </div>

          {/* Time Filter & Export Buttons */}
          <div className="flex items-center gap-2">
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as any)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
            >
              <option value="all">All Dates</option>
              <option value="today">Today Only</option>
              <option value="week">Past 7 Days</option>
            </select>

            <button
              onClick={handleExportCSV}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
              title="Export Activity Log CSV"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>

            <button
              onClick={loadActivities}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
              title="Refresh Activities"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Category Pills Filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          {[
            { id: 'all', label: 'All Activities' },
            { id: 'booking', label: 'Bookings & Tokens' },
            { id: 'patient', label: 'Patient Registrations' },
            { id: 'billing', label: 'Billing & Invoices' },
            { id: 'prescription', label: 'Prescriptions' },
            { id: 'lab', label: 'Lab Diagnostics' },
            { id: 'pharmacy', label: 'Pharmacy' },
            { id: 'auth', label: 'Admin & Auth' },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all cursor-pointer ${
                selectedCategory === cat.id
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Activity Timeline List */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-teal-600" />
            <h3 className="font-bold text-sm text-slate-800">
              Live Activities & Audit Stream ({filteredActivities.length})
            </h3>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            Real-Time Synchronization
          </span>
        </div>

        {filteredActivities.length === 0 ? (
          <div className="p-12 text-center text-slate-400 space-y-2">
            <Activity className="w-8 h-8 mx-auto text-slate-300" />
            <p className="text-sm font-semibold">No activities match your current search criteria.</p>
            <p className="text-xs text-slate-400">Try changing the category or clearing the search bar.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredActivities.map((act, idx) => {
              const dateObj = new Date(act.timestamp);
              const formattedDate = dateObj.toLocaleDateString('en-GB', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              });
              const formattedTime = dateObj.toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              });

              return (
                <div
                  key={`${act.id}-${idx}`}
                  className="p-4 hover:bg-slate-50/80 transition-colors flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0 mt-0.5">
                      {getCategoryIcon(act.category)}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full border ${getCategoryBadgeClass(
                            act.category
                          )}`}
                        >
                          {act.category}
                        </span>
                        <h4 className="text-xs font-bold text-slate-900">{act.title}</h4>
                      </div>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">{act.description}</p>
                      <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-1.5 font-medium">
                        <span className="flex items-center gap-1">
                          <User className="w-3 h-3 text-slate-400" />
                          <span>{act.actor}</span>
                        </span>
                        <span>•</span>
                        <span className="font-mono text-slate-500">ID: {act.id}</span>
                      </div>
                    </div>
                  </div>

                  <div className="sm:text-right shrink-0">
                    <div className="flex items-center sm:justify-end gap-1.5 text-xs font-semibold text-slate-700">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>{formattedTime}</span>
                    </div>
                    <span className="text-[11px] text-slate-400 font-mono block mt-0.5">
                      {formattedDate}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
