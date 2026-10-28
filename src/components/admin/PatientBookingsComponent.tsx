import React, { useState, useEffect } from 'react';
import { store } from '../../services/store';
import { Token, HomeNursingBooking } from '../../types';
import {
  Calendar,
  Search,
  Filter,
  Download,
  RefreshCw,
  Clock,
  User,
  Phone,
  CheckCircle2,
  AlertCircle,
  Stethoscope,
  Home,
  DollarSign,
  Tag,
  Building,
  Printer,
  ChevronDown,
  Eye,
  FileText,
} from 'lucide-react';
import { ExportReportsModal } from '../common/ExportReportsModal';

export const PatientBookingsComponent: React.FC = () => {
  const [bookings, setBookings] = useState<any[]>([]);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [filterType, setFilterType] = useState<'all' | 'OPD Token' | 'Home Nursing'>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterDate, setFilterDate] = useState<'all' | 'today' | 'week'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBooking, setSelectedBooking] = useState<any | null>(null);

  const loadData = () => {
    setBookings(store.getAllPatientBookings());
  };

  useEffect(() => {
    loadData();
    const unsubscribe = store.subscribe(loadData);
    return () => unsubscribe();
  }, []);

  const filteredBookings = bookings.filter((b) => {
    // Type filter
    if (filterType !== 'all' && b.bookingType !== filterType) {
      return false;
    }

    // Status filter
    if (filterStatus !== 'all' && b.status !== filterStatus) {
      return false;
    }

    // Date filter
    if (filterDate === 'today') {
      const today = new Date().toISOString().split('T')[0];
      if (b.scheduledDate !== today) return false;
    } else if (filterDate === 'week') {
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      if (new Date(b.createdAt) < sevenDaysAgo) return false;
    }

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = (b.patientName || '').toLowerCase().includes(q);
      const matchPhone = (b.patientPhone || '').toLowerCase().includes(q);
      const matchNumber = (b.bookingNumber || '').toLowerCase().includes(q);
      const matchDoc = (b.doctorOrService || '').toLowerCase().includes(q);
      const matchDept = (b.departmentOrAddress || '').toLowerCase().includes(q);
      return matchName || matchPhone || matchNumber || matchDoc || matchDept;
    }

    return true;
  });

  // KPI Calculations
  const totalBookings = bookings.length;
  const opdCount = bookings.filter((b) => b.bookingType === 'OPD Token').length;
  const nursingCount = bookings.filter((b) => b.bookingType === 'Home Nursing').length;
  const totalRevenue = bookings.reduce((sum, b) => sum + (Number(b.fee) || 0), 0);
  const completedCount = bookings.filter((b) => b.status === 'completed').length;

  const handleUpdateStatus = (booking: any, newStatus: string) => {
    if (booking.bookingType === 'OPD Token') {
      store.updateTokenStatus(booking.id, newStatus as Token['queueStatus']);
      store.logActivity({
        category: 'booking',
        title: `Token Status Changed: ${booking.bookingNumber}`,
        description: `Status for token ${booking.bookingNumber} (${booking.patientName}) updated to ${newStatus}.`,
        actor: 'Admin',
        status: newStatus === 'completed' ? 'success' : 'info',
      });
    } else {
      store.updateHomeNursingStatus(booking.id, newStatus as HomeNursingBooking['status']);
      store.logActivity({
        category: 'booking',
        title: `Home Care Status Changed: ${booking.bookingNumber}`,
        description: `Home nursing service ${booking.bookingNumber} for ${booking.patientName} changed to ${newStatus}.`,
        actor: 'Admin',
        status: newStatus === 'completed' ? 'success' : 'info',
      });
    }
  };

  const handleExportCSV = () => {
    const headers = [
      'Booking ID',
      'Type',
      'Booking Number',
      'Patient Name',
      'Patient Phone',
      'Doctor / Service',
      'Department / Address',
      'Scheduled Date',
      'Time',
      'Fee (PKR)',
      'Payment Status',
      'Status',
    ];
    const rows = filteredBookings.map((b) => [
      `"${b.id}"`,
      `"${b.bookingType}"`,
      `"${b.bookingNumber}"`,
      `"${b.patientName}"`,
      `"${b.patientPhone}"`,
      `"${b.doctorOrService.replace(/"/g, '""')}"`,
      `"${b.departmentOrAddress.replace(/"/g, '""')}"`,
      `"${b.scheduledDate}"`,
      `"${b.scheduledTime || ''}"`,
      `"${b.fee}"`,
      `"${b.paymentStatus}"`,
      `"${b.status}"`,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `AHC_Patient_Bookings_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    store.addToast('Bookings Exported', 'CSV file downloaded successfully', 'success', 'Patient Bookings');
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'in_consultation':
      case 'in_progress':
      case 'assigned':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'waiting':
      case 'pending':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'cancelled':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Total Bookings
            </span>
            <div className="p-2 rounded-xl bg-teal-50 text-teal-600">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-800 mt-2">{totalBookings}</p>
          <span className="text-[10px] text-slate-400 font-medium">All patient appointments</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              OPD Tokens
            </span>
            <div className="p-2 rounded-xl bg-sky-50 text-sky-600">
              <Stethoscope className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-sky-700 mt-2">{opdCount}</p>
          <span className="text-[10px] text-slate-400 font-medium">Consultation tokens</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Home Care
            </span>
            <div className="p-2 rounded-xl bg-purple-50 text-purple-600">
              <Home className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-purple-700 mt-2">{nursingCount}</p>
          <span className="text-[10px] text-slate-400 font-medium">Home visits booked</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Completed
            </span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-emerald-700 mt-2">{completedCount}</p>
          <span className="text-[10px] text-slate-400 font-medium">Fulfilled sessions</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Booking Revenue
            </span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl font-black text-slate-800 mt-2">Rs. {totalRevenue.toLocaleString()}</p>
          <span className="text-[10px] text-slate-400 font-medium">Gross booking charges</span>
        </div>
      </div>

      {/* Control Bar: Search & Multi-Filters */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by patient name, phone, doctor name, token #, service..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 font-medium"
            />
          </div>

          {/* Type & Status Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as any)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
            >
              <option value="all">All Booking Types</option>
              <option value="OPD Token">OPD Tokens Only</option>
              <option value="Home Nursing">Home Nursing Only</option>
            </select>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="waiting">Waiting / Pending</option>
              <option value="in_consultation">In Consultation</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>

            <select
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value as any)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
            >
              <option value="all">All Dates</option>
              <option value="today">Scheduled Today</option>
              <option value="week">Past 7 Days</option>
            </select>

            <button
              onClick={handleExportCSV}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
              title="Export Bookings CSV"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>

            <button
              onClick={() => setIsExportModalOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
              title="Export Patient Clinical Records as PDF"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Export Patient PDF</span>
            </button>

            <button
              onClick={loadData}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
              title="Refresh Bookings"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Bookings Table / List */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-teal-600" />
            <h3 className="font-bold text-sm text-slate-800">
              Registered Patient Bookings ({filteredBookings.length})
            </h3>
          </div>
          <span className="text-xs text-slate-500 font-medium">
            Showing tokens and home nursing appointments
          </span>
        </div>

        {filteredBookings.length === 0 ? (
          <div className="p-12 text-center text-slate-400 space-y-2">
            <Calendar className="w-8 h-8 mx-auto text-slate-300" />
            <p className="text-sm font-semibold">No bookings found matching your filters.</p>
            <p className="text-xs text-slate-400">Try changing your filters or searching another keyword.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 border-b border-slate-200 font-bold uppercase text-[10px] tracking-wider">
                  <th className="py-3 px-4">Booking Info</th>
                  <th className="py-3 px-4">Patient</th>
                  <th className="py-3 px-4">Doctor / Service</th>
                  <th className="py-3 px-4">Schedule & Dept</th>
                  <th className="py-3 px-4">Fee & Payment</th>
                  <th className="py-3 px-4">Queue Status</th>
                  <th className="py-3 px-4 text-right">Quick Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredBookings.map((b, idx) => (
                  <tr key={`${b.id}-${idx}`} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs ${
                            b.bookingType === 'OPD Token'
                              ? 'bg-sky-50 text-sky-700 border border-sky-200'
                              : 'bg-purple-50 text-purple-700 border border-purple-200'
                          }`}
                        >
                          {b.bookingType === 'OPD Token' ? 'OPD' : 'HNC'}
                        </div>
                        <div>
                          <span className="font-extrabold text-slate-900 font-mono block">
                            {b.bookingNumber}
                          </span>
                          <span className="text-[10px] text-slate-400 uppercase font-semibold">
                            {b.bookingType}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-800">{b.patientName}</div>
                      <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                        <Phone className="w-3 h-3 text-slate-400" />
                        <span>{b.patientPhone}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800">{b.doctorOrService}</div>
                      {b.notes && (
                        <div className="text-[10px] text-slate-400 italic truncate max-w-xs mt-0.5">
                          "{b.notes}"
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>{b.scheduledDate}</span>
                        {b.scheduledTime && (
                          <span className="text-slate-400 text-[10px]">({b.scheduledTime})</span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-500 truncate max-w-xs mt-0.5">
                        {b.departmentOrAddress}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">Rs. {Number(b.fee).toLocaleString()}</div>
                      <span
                        className={`inline-block text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full border mt-0.5 ${
                          b.paymentStatus === 'Paid'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {b.paymentStatus}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <select
                        value={b.status}
                        onChange={(e) => handleUpdateStatus(b, e.target.value)}
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border focus:outline-none cursor-pointer ${getStatusBadge(
                          b.status
                        )}`}
                      >
                        <option value="waiting">Waiting / Queued</option>
                        <option value="in_consultation">In Consultation</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => setSelectedBooking(b)}
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors inline-flex items-center gap-1 text-[11px] font-bold cursor-pointer"
                        title="View Full Booking Details"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Details</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Booking Details Modal */}
      {selectedBooking && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 border border-slate-200 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center font-bold">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Booking Summary</h3>
                  <span className="text-xs font-mono text-slate-400">
                    {selectedBooking.bookingNumber} • {selectedBooking.bookingType}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setSelectedBooking(null)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200/80">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Patient Name</span>
                  <p className="font-bold text-slate-800 text-sm">{selectedBooking.patientName}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Patient Phone</span>
                  <p className="font-semibold text-slate-700">{selectedBooking.patientPhone}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200/80">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">
                    Service / Doctor
                  </span>
                  <p className="font-semibold text-slate-800">{selectedBooking.doctorOrService}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Scheduled For</span>
                  <p className="font-semibold text-slate-700">
                    {selectedBooking.scheduledDate} {selectedBooking.scheduledTime}
                  </p>
                </div>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200/80">
                <span className="text-[10px] font-bold text-slate-400 uppercase">
                  Department / Address
                </span>
                <p className="font-semibold text-slate-800 mt-0.5">
                  {selectedBooking.departmentOrAddress}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200/80">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Booking Fee</span>
                  <p className="font-extrabold text-teal-700 text-sm">
                    Rs. {Number(selectedBooking.fee).toLocaleString()}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Payment Status</span>
                  <p className="font-bold text-slate-800">{selectedBooking.paymentStatus}</p>
                </div>
              </div>

              {selectedBooking.notes && (
                <div className="bg-amber-50/50 p-3.5 rounded-2xl border border-amber-200/60">
                  <span className="text-[10px] font-bold text-amber-700 uppercase">Medical Notes</span>
                  <p className="text-slate-700 mt-0.5 leading-relaxed">{selectedBooking.notes}</p>
                </div>
              )}
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                onClick={() => setSelectedBooking(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Patient PDF Export Modal */}
      {isExportModalOpen && (
        <ExportReportsModal
          initialReportType="patients"
          onClose={() => setIsExportModalOpen(false)}
        />
      )}
    </div>
  );
};
