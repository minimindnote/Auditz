import React, { useState } from 'react';
import { db } from '../firebase';
import { collection, query, where, getDocs, deleteDoc, doc } from 'firebase/firestore';
import { Trash2, AlertTriangle, X, Loader2, Download, Calendar, RefreshCw, Database } from 'lucide-react';

interface DataManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type FilterType = 'date_range' | 'week_range' | 'month_range' | 'exact_month' | 'exact_day';

export default function DataManagementModal({ isOpen, onClose }: DataManagementModalProps) {
  const todayStr = new Date().toISOString().split('T')[0];
  const currentMonthStr = todayStr.substring(0, 7);

  const [filterType, setFilterType] = useState<FilterType>('date_range');
  const [actionType, setActionType] = useState<'delete' | 'export'>('delete');

  // Dates state
  const [fromDate, setFromDate] = useState<string>(todayStr);
  const [toDate, setToDate] = useState<string>(todayStr);

  const [fromWeekDate, setFromWeekDate] = useState<string>(todayStr);
  const [toWeekDate, setToWeekDate] = useState<string>(todayStr);

  const [exactMonth, setExactMonth] = useState<string>(currentMonthStr);
  const [fromMonth, setFromMonth] = useState<string>(currentMonthStr);
  const [toMonth, setToMonth] = useState<string>(currentMonthStr);

  const [exactDay, setExactDay] = useState<string>(todayStr);

  const [isProcessing, setIsProcessing] = useState(false);
  const [resultMessage, setResultMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  if (!isOpen) return null;

  // Calculate Start & End Date strings (YYYY-MM-DD) based on selected filter
  const getCalculatedDateRange = (): { startDate: string; endDate: string } => {
    if (filterType === 'exact_day') {
      return { startDate: exactDay, endDate: exactDay };
    }

    if (filterType === 'date_range') {
      const s = fromDate <= toDate ? fromDate : toDate;
      const e = fromDate <= toDate ? toDate : fromDate;
      return { startDate: s, endDate: e };
    }

    if (filterType === 'week_range') {
      // Calculate start of week for fromWeekDate and end of week for toWeekDate
      const d1 = new Date(fromWeekDate);
      const day1 = d1.getDay(); // 0 = Sun
      const startOfWeek = new Date(d1);
      startOfWeek.setDate(d1.getDate() - day1);

      const d2 = new Date(toWeekDate);
      const day2 = d2.getDay();
      const endOfWeek = new Date(d2);
      endOfWeek.setDate(d2.getDate() + (6 - day2));

      return {
        startDate: startOfWeek.toISOString().split('T')[0],
        endDate: endOfWeek.toISOString().split('T')[0],
      };
    }

    if (filterType === 'exact_month') {
      const [year, month] = exactMonth.split('-').map(Number);
      const lastDay = new Date(year, month, 0).getDate();
      const padM = String(month).padStart(2, '0');
      const padD = String(lastDay).padStart(2, '0');
      return {
        startDate: `${year}-${padM}-01`,
        endDate: `${year}-${padM}-${padD}`,
      };
    }

    if (filterType === 'month_range') {
      const startM = fromMonth <= toMonth ? fromMonth : toMonth;
      const endM = fromMonth <= toMonth ? toMonth : fromMonth;

      const [startYear, startMonthNum] = startM.split('-').map(Number);
      const [endYear, endMonthNum] = endM.split('-').map(Number);

      const lastDay = new Date(endYear, endMonthNum, 0).getDate();

      return {
        startDate: `${startYear}-${String(startMonthNum).padStart(2, '0')}-01`,
        endDate: `${endYear}-${String(endMonthNum).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`,
      };
    }

    return { startDate: todayStr, endDate: todayStr };
  };

  const handleExecute = async () => {
    const { startDate, endDate } = getCalculatedDateRange();

    if (actionType === 'delete') {
      const confirmMsg = `WARNING: Are you sure you want to PERMANENTLY DELETE all audit data from ${startDate} to ${endDate}? This action CANNOT be undone!`;
      if (!window.confirm(confirmMsg)) return;
    }

    setIsProcessing(true);
    setResultMessage(null);

    try {
      const q = query(
        collection(db, 'audits'),
        where('date', '>=', startDate),
        where('date', '<=', endDate)
      );

      const snapshot = await getDocs(q);

      if (snapshot.empty) {
        setResultMessage({
          type: 'error',
          text: `No audit records found for period: ${startDate} to ${endDate}.`
        });
        setIsProcessing(false);
        return;
      }

      if (actionType === 'export') {
        const records = snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() }));
        const jsonStr = JSON.stringify(records, null, 2);
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `qms_audit_backup_${startDate}_to_${endDate}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);

        setResultMessage({
          type: 'success',
          text: `Successfully exported ${records.length} audit records (${startDate} to ${endDate}).`
        });
      } else {
        // Delete records
        const deletePromises = snapshot.docs.map(docSnap => deleteDoc(doc(db, 'audits', docSnap.id)));
        await Promise.all(deletePromises);

        setResultMessage({
          type: 'success',
          text: `Successfully deleted ${snapshot.size} audit records from ${startDate} to ${endDate}.`
        });
      }
    } catch (err: any) {
      console.error("Data management error:", err);
      setResultMessage({
        type: 'error',
        text: `Error processing request: ${err.message || 'Unknown error'}`
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const { startDate, endDate } = getCalculatedDateRange();

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-xs z-[100] flex items-center justify-center p-3 sm:p-4 animate-fadeIn">
      <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden border border-red-200 relative">
        
        {/* Modal Header */}
        <div className="bg-red-50 p-4 sm:p-5 border-b border-red-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-red-800">
            <div className="p-2 bg-red-600 text-white rounded-xl shadow-xs">
              <Database size={20} />
            </div>
            <div>
              <h2 className="font-extrabold text-base sm:text-lg leading-tight">Data Management & Backup</h2>
              <p className="text-[11px] font-semibold text-red-600">Export or purge audit logs by exact range</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-red-400 hover:text-red-700 hover:bg-red-100/50 rounded-xl transition cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          
          {/* Action Selector: Export vs Delete */}
          <div className="space-y-1.5">
            <label className="text-xs font-black uppercase tracking-wider text-gray-700 block">
              Operation Mode:
            </label>
            <div className="grid grid-cols-2 gap-2 p-1 bg-gray-100 rounded-2xl border border-gray-200">
              <button
                type="button"
                onClick={() => setActionType('delete')}
                className={`py-2 px-3 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  actionType === 'delete' ? 'bg-red-600 text-white shadow-sm' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <Trash2 size={15} /> Delete / Purge
              </button>
              <button
                type="button"
                onClick={() => setActionType('export')}
                className={`py-2 px-3 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  actionType === 'export' ? 'bg-[#3c4e3f] text-amber-300 shadow-sm' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <Download size={15} /> Export Backup
              </button>
            </div>
          </div>

          {/* Filter Range Selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-black uppercase tracking-wider text-gray-700 block">
              Filter Date / Timeframe By:
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 p-1 bg-gray-50 rounded-2xl border border-gray-200">
              <button
                type="button"
                onClick={() => setFilterType('date_range')}
                className={`py-2 px-2.5 rounded-xl text-[11px] font-black transition text-center cursor-pointer ${
                  filterType === 'date_range' ? 'bg-[#3c4e3f] text-white shadow-2xs' : 'text-gray-600 hover:bg-gray-200/60'
                }`}
              >
                From–To Date
              </button>

              <button
                type="button"
                onClick={() => setFilterType('week_range')}
                className={`py-2 px-2.5 rounded-xl text-[11px] font-black transition text-center cursor-pointer ${
                  filterType === 'week_range' ? 'bg-[#3c4e3f] text-white shadow-2xs' : 'text-gray-600 hover:bg-gray-200/60'
                }`}
              >
                Week Range
              </button>

              <button
                type="button"
                onClick={() => setFilterType('month_range')}
                className={`py-2 px-2.5 rounded-xl text-[11px] font-black transition text-center cursor-pointer ${
                  filterType === 'month_range' ? 'bg-[#3c4e3f] text-white shadow-2xs' : 'text-gray-600 hover:bg-gray-200/60'
                }`}
              >
                Month to Month
              </button>

              <button
                type="button"
                onClick={() => setFilterType('exact_month')}
                className={`py-2 px-2.5 rounded-xl text-[11px] font-black transition text-center cursor-pointer ${
                  filterType === 'exact_month' ? 'bg-[#3c4e3f] text-white shadow-2xs' : 'text-gray-600 hover:bg-gray-200/60'
                }`}
              >
                Exact Month
              </button>

              <button
                type="button"
                onClick={() => setFilterType('exact_day')}
                className={`py-2 px-2.5 rounded-xl text-[11px] font-black transition text-center cursor-pointer col-span-2 sm:col-span-1 ${
                  filterType === 'exact_day' ? 'bg-[#3c4e3f] text-white shadow-2xs' : 'text-gray-600 hover:bg-gray-200/60'
                }`}
              >
                Exact Day
              </button>
            </div>
          </div>

          {/* Dynamic Input Controls Based on Filter Selection */}
          <div className="p-4 bg-[#faf8f5] border border-[#ded7c8] rounded-2xl space-y-3">
            
            {/* 1. Date Range: From Date to To Date */}
            {filterType === 'date_range' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-gray-600 mb-1">From Date:</label>
                  <input
                    type="date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#ded7c8] rounded-xl text-xs font-bold text-gray-800 outline-none focus:border-[#3c4e3f]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-600 mb-1">To Date:</label>
                  <input
                    type="date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#ded7c8] rounded-xl text-xs font-bold text-gray-800 outline-none focus:border-[#3c4e3f]"
                  />
                </div>
              </div>
            )}

            {/* 2. Week Range: From Week Date to To Week Date */}
            {filterType === 'week_range' && (
              <div className="space-y-2">
                <p className="text-[11px] font-medium text-gray-500">
                  Select week anchor dates. The range will automatically calculate full 7-day weeks (Sunday–Saturday).
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">From Week Date:</label>
                    <input
                      type="date"
                      value={fromWeekDate}
                      onChange={(e) => setFromWeekDate(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-[#ded7c8] rounded-xl text-xs font-bold text-gray-800 outline-none focus:border-[#3c4e3f]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">To Week Date:</label>
                    <input
                      type="date"
                      value={toWeekDate}
                      onChange={(e) => setToWeekDate(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-[#ded7c8] rounded-xl text-xs font-bold text-gray-800 outline-none focus:border-[#3c4e3f]"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 3. Month to Month Range */}
            {filterType === 'month_range' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-gray-600 mb-1">From Month:</label>
                  <input
                    type="month"
                    value={fromMonth}
                    onChange={(e) => setFromMonth(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#ded7c8] rounded-xl text-xs font-bold text-gray-800 outline-none focus:border-[#3c4e3f]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-600 mb-1">To Month:</label>
                  <input
                    type="month"
                    value={toMonth}
                    onChange={(e) => setToMonth(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#ded7c8] rounded-xl text-xs font-bold text-gray-800 outline-none focus:border-[#3c4e3f]"
                  />
                </div>
              </div>
            )}

            {/* 4. Exact Month */}
            {filterType === 'exact_month' && (
              <div>
                <label className="block text-[11px] font-bold text-gray-600 mb-1">Select Exact Month:</label>
                <input
                  type="month"
                  value={exactMonth}
                  onChange={(e) => setExactMonth(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#ded7c8] rounded-xl text-xs font-bold text-gray-800 outline-none focus:border-[#3c4e3f]"
                />
              </div>
            )}

            {/* 5. Exact Day */}
            {filterType === 'exact_day' && (
              <div>
                <label className="block text-[11px] font-bold text-gray-600 mb-1">Select Exact Day:</label>
                <input
                  type="date"
                  value={exactDay}
                  onChange={(e) => setExactDay(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#ded7c8] rounded-xl text-xs font-bold text-gray-800 outline-none focus:border-[#3c4e3f]"
                />
              </div>
            )}

            {/* Computed Range Target Display */}
            <div className="p-2.5 bg-amber-50 border border-amber-200/80 rounded-xl flex items-center gap-2 text-xs text-amber-900 font-bold">
              <Calendar size={15} className="text-amber-700 shrink-0" />
              <span>Target Period: <strong className="text-gray-900 font-extrabold">{startDate}</strong> to <strong className="text-gray-900 font-extrabold">{endDate}</strong></span>
            </div>
          </div>

          {/* Feedback Result Message */}
          {resultMessage && (
            <div className={`p-3 rounded-2xl text-xs font-bold flex items-center gap-2 ${
              resultMessage.type === 'success' 
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' 
                : 'bg-red-50 text-red-800 border border-red-200'
            }`}>
              {resultMessage.text}
            </div>
          )}

          {/* Submit Button */}
          <button
            type="button"
            onClick={handleExecute}
            disabled={isProcessing}
            className={`w-full py-3 text-white font-black rounded-2xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 ${
              actionType === 'delete' 
                ? 'bg-red-600 hover:bg-red-700' 
                : 'bg-[#3c4e3f] hover:bg-[#2d3b30]'
            }`}
          >
            {isProcessing ? (
              <Loader2 size={18} className="animate-spin" />
            ) : actionType === 'delete' ? (
              <Trash2 size={18} />
            ) : (
              <Download size={18} />
            )}
            {isProcessing
              ? 'Processing Data...'
              : actionType === 'delete'
              ? `Permanently Delete Data (${startDate} to ${endDate})`
              : `Export Backup JSON (${startDate} to ${endDate})`}
          </button>
        </div>
      </div>
    </div>
  );
}
