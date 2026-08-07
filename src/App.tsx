/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, lazy, Suspense } from 'react';
import { checklistData } from './data';
import ChecklistCard from './components/ChecklistCard';
import { getTodayDateString } from './utils/dateUtils';

// Lazy loaded components for instant application loading
const SecurityConfirmModal = lazy(() => import('./components/SecurityConfirmModal'));
const AddChecklistModal = lazy(() => import('./components/AddChecklistModal'));
const AddSectionModal = lazy(() => import('./components/AddSectionModal'));
const ImageViewerModal = lazy(() => import('./components/ImageViewerModal'));
import FindingsGallery from './components/FindingsGallery';
import PresentationFolder from './components/PresentationFolder';
const LineCoverflowCarousel = lazy(() => import('./components/LineCoverflowCarousel'));
const AuthPage = lazy(() => import('./components/AuthPage').then(m => ({ default: m.AuthPage })));
const AccountModal = lazy(() => import('./components/AccountModal').then(m => ({ default: m.AccountModal })));
const ChatPanel = lazy(() => import('./components/ChatPanel').then(m => ({ default: m.ChatPanel })));
const NotificationsPanel = lazy(() => import('./components/NotificationsPanel').then(m => ({ default: m.NotificationsPanel })));
const SectionDistributionChart = lazy(() => import('./components/SectionDistributionChart'));

import { sortSections, sortFloors } from './utils/sectionUtils';
import { 
  LayoutDashboard, 
  ClipboardList, 
  BarChart, 
  BarChart3,
  Images,
  Presentation,
  TrendingUp,
  AlertTriangle,
  Award,
  Bookmark,
  Calendar, 
  ChevronRight, 
  ArrowLeft, 
  CheckCircle2, 
  Layers,
  Building2,
  Activity,
  ArrowUp,
  ArrowDown,
  ListFilter,
  Filter,
  Plus,
  Sparkles,
  FileText,
  Camera,
  MessageSquare,
  RotateCcw,
  Check,
  X,
  HelpCircle,
  CircleDot,
  SlidersHorizontal,
  Table,
  Search,
  XCircle,
  MinusCircle,
  ChevronDown,
  ChevronUp,
  Menu,
  ClipboardCheck,
  UserCheck,
  User as UserIcon,
  ShieldCheck
} from 'lucide-react';
import { saveAudit, auth } from './firebase';
import ChatBadge from './components/ChatBadge';
import { NotificationBell } from './components/NotificationBell';
import { UserProfile, syncUserProfile } from './utils/userManagement';
import { User, onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, query, where, onSnapshot, doc, setDoc, addDoc, deleteDoc } from 'firebase/firestore';
import { AuditorConflictModal, ActiveAuditor } from './components/AuditorConflictModal';
import { AppLogo } from './components/AppLogo';
import { db } from './firebase';
import { motion, AnimatePresence } from 'motion/react';

const CHECKLIST_STORAGE_KEY = 'qms_custom_checklist_data_v2';

// Circular Donut Progress Bar Component for Compact Modern Header KPI Display
const CircularProgress = ({ 
  value, 
  total, 
  achieved, 
  label, 
  color = 'emerald', 
  size = 38 
}: { 
  value: number; 
  total: number; 
  achieved: number; 
  label: string; 
  color?: 'emerald' | 'amber' | 'blue'; 
  size?: number; 
}) => {
  const strokeWidth = 3.5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (Math.min(100, Math.max(0, value)) / 100) * circumference;

  const colorStyles = {
    emerald: {
      ring: 'stroke-emerald-500',
      track: 'stroke-emerald-100',
      text: 'text-emerald-800',
      bg: 'bg-emerald-50/90 border-emerald-200/90',
    },
    amber: {
      ring: 'stroke-amber-500',
      track: 'stroke-amber-100',
      text: 'text-amber-800',
      bg: 'bg-amber-50/90 border-amber-200/90',
    },
    blue: {
      ring: 'stroke-blue-600',
      track: 'stroke-blue-100',
      text: 'text-blue-900',
      bg: 'bg-blue-50/90 border-blue-200/90',
    },
  }[color];

  return (
    <div className={`flex items-center gap-1 sm:gap-2 px-1.5 py-0.5 sm:px-2.5 sm:py-1 rounded-xl border ${colorStyles.bg} shadow-2xs hover:shadow-md transition-all duration-200 shrink-0`}>
      <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
        <svg className="transform -rotate-90" width={size} height={size}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            className={colorStyles.track}
            strokeWidth={strokeWidth}
            fill="transparent"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            className={`${colorStyles.ring} transition-all duration-700 ease-out`}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            fill="transparent"
          />
        </svg>
        <span className={`absolute text-[9px] sm:text-[10px] font-black tracking-tighter ${colorStyles.text}`}>
          {value}%
        </span>
      </div>
      <div className="min-w-0">
        <span className="text-[8px] sm:text-[9px] font-black uppercase text-[#687769] tracking-wider block truncate max-w-[65px] sm:max-w-none">
          {label}
        </span>
        <span className="text-[10px] sm:text-xs font-black text-[#222a23] flex items-center gap-0.5">
          {achieved} <span className="text-[8px] sm:text-[9px] font-bold text-gray-500">/ {total}</span>
        </span>
      </div>
    </div>
  );
};

// Compact Android/Mobile Style Score KPI Card
const ScoreKpiCard = ({ 
  value, 
  achieved, 
  total, 
  label, 
  color = 'blue', 
  size = 40 
}: { 
  value: number; 
  achieved: number; 
  total: number; 
  label: string; 
  color?: 'blue' | 'amber' | 'emerald'; 
  size?: number; 
}) => {
  const strokeWidth = 3.5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (Math.min(100, Math.max(0, value)) / 100) * circumference;

  const styles = {
    blue: {
      ring: 'stroke-blue-600',
      track: 'stroke-blue-100',
      text: 'text-blue-600',
      bg: 'bg-white border-blue-100/90',
    },
    amber: {
      ring: 'stroke-amber-500',
      track: 'stroke-amber-100',
      text: 'text-amber-600',
      bg: 'bg-white border-amber-100/90',
    },
    emerald: {
      ring: 'stroke-emerald-600',
      track: 'stroke-emerald-100',
      text: 'text-emerald-600',
      bg: 'bg-white border-emerald-100/90',
    },
  }[color];

  return (
    <div className={`flex items-center gap-1.5 sm:gap-2.5 p-1.5 sm:p-2 rounded-2xl border ${styles.bg} shadow-2xs w-full min-w-0`}>
      <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
        <svg className="transform -rotate-90" width={size} height={size}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            className={styles.track}
            strokeWidth={strokeWidth}
            fill="transparent"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            className={`${styles.ring} transition-all duration-700 ease-out`}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            fill="transparent"
          />
        </svg>
        <span className={`absolute text-[9px] sm:text-[10px] font-black tracking-tight ${styles.text}`}>
          {value}%
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <span className="text-[8px] sm:text-[9px] font-black uppercase text-gray-900 tracking-wider block truncate">
          {label}
        </span>
        <div className="text-[11px] sm:text-xs font-black text-[#1e2a1f] leading-tight flex items-baseline gap-0.5">
          <span className={styles.text}>{achieved}</span>
          <span className="text-[8px] sm:text-[9px] text-gray-400 font-bold">/ {total}</span>
        </div>
        <span className="text-[7px] sm:text-[8px] font-bold text-gray-400 uppercase tracking-tight block truncate">
          Checkpoints
        </span>
      </div>
    </div>
  );
};

function loadChecklistData() {
  try {
    const saved = localStorage.getItem(CHECKLIST_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') {
        return parsed;
      }
    }
  } catch (e) {
    console.error("Failed to load custom checklist data", e);
  }
  return checklistData;
}

// Helper component for Day Ribbon matching the reference image
function DateRibbon({ selectedDate, onSelectDate }: { selectedDate: string; onSelectDate: (d: string) => void }) {
  const days = [];
  const activeDateStr = selectedDate || getTodayDateString();
  const [y, m, dayVal] = activeDateStr.split('-').map(Number);
  const baseDate = new Date(y, (m || 1) - 1, dayVal || 1);
  
  for (let i = -3; i <= 3; i++) {
    const d = new Date(baseDate);
    d.setDate(baseDate.getDate() + i);
    const dateStr = getTodayDateString(d);
    const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
    const dayNum = d.getDate();
    days.push({ dateStr, dayName, dayNum });
  }

  const formattedDateTitle = baseDate.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  }).toUpperCase();

  return (
    <div className="bg-[#eae5d9] p-3.5 sm:p-4 rounded-2xl border border-[#ded7c8] shadow-xs space-y-2.5">
      <div className="flex justify-between items-center flex-wrap gap-2">
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#687769]">Days with entries</span>
          <p className="text-xs font-bold text-[#222a23] mt-0.5">{formattedDateTitle}</p>
        </div>
        
        <div className="flex items-center gap-2 bg-[#faf8f5] px-3 py-1.5 rounded-xl border border-[#ded7c8] shadow-2xs">
          <Calendar size={14} className="text-[#3c4e3f]" />
          <input 
            type="date"
            value={selectedDate}
            onChange={(e) => onSelectDate(e.target.value)}
            className="bg-transparent text-xs font-bold text-[#222b23] focus:outline-none cursor-pointer"
          />
        </div>
      </div>

      {/* Day Pill Bar */}
      <div className="flex gap-1 overflow-x-auto pb-1 no-scrollbar sm:grid sm:grid-cols-7 text-center pt-0.5">
        {days.map((item) => {
          const isSelected = item.dateStr === selectedDate;
          return (
            <button
              key={item.dateStr}
              type="button"
              onClick={() => onSelectDate(item.dateStr)}
              className={`flex flex-col items-center py-1.5 px-2 sm:px-1 rounded-xl transition min-w-[44px] sm:min-w-0 ${
                isSelected 
                  ? 'bg-[#faf8f5] ring-2 ring-[#3c4e3f] shadow-xs' 
                  : 'hover:bg-[#dfd8c9] text-[#485449]'
              }`}
            >
              <span className="text-[10px] font-bold text-[#687769] uppercase mb-0.5">{item.dayName}</span>
              <div className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs transition ${
                isSelected 
                  ? 'bg-[#3c4e3f] text-white shadow-xs' 
                  : 'bg-[#ded8c9] text-[#222b23]'
              }`}>
                {item.dayNum}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Dashboard({ auditData, checklistState }: { auditData: any; checklistState?: any }) {
    const activeChecklist = checklistState || checklistData;
    const data = Object.entries(activeChecklist).map(([key, section]: [string, any]) => {
        const total = section.points.length;
        let sectionLineAudits: Record<string, any>[] = [];
        if (auditData[key]) {
            sectionLineAudits.push(auditData[key]);
        }
        Object.keys(auditData).forEach(k => {
            if (k.startsWith(key + '_')) {
                sectionLineAudits.push(auditData[k]);
            }
        });

        if (sectionLineAudits.length > 0) {
            let totalNoCount = 0;
            section.points.forEach((p: any) => {
                sectionLineAudits.forEach(lineAudit => {
                    if ((lineAudit[p.id]?.value === 'No' || lineAudit[p.id]?.value === 'Not Ok')) {
                        totalNoCount++;
                    }
                });
            });
            const avgNoCount = Math.round(totalNoCount / sectionLineAudits.length);
            const achieved = Math.max(0, total - avgNoCount);
            const percentage = total > 0 ? Math.round((achieved / total) * 100) : 0;
            return { name: section.name, achieved, total, percentage };
        } else {
            return { name: section.name, achieved: total, total, percentage: 100 };
        }
    });

    const totalAchievedSum = data.reduce((acc, curr) => acc + curr.achieved, 0);
    const totalTargetSum = data.reduce((acc, curr) => acc + curr.total, 0);
    const overallAvgScore = totalTargetSum > 0 ? Math.round((totalAchievedSum / totalTargetSum) * 100) : 100;

    return (
        <div className="p-3.5 sm:p-6 max-w-5xl mx-auto space-y-4 sm:space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#faf8f5] p-4 sm:p-5 rounded-2xl border border-[#ded7c8] shadow-xs">
                <div>
                    <h2 className="text-xl sm:text-2xl font-black text-[#222a23] flex items-center gap-2">
                        <LayoutDashboard size={22} className="text-[#3c4e3f]" />
                        Overall Audit Summary
                    </h2>
                    <p className="text-xs font-semibold text-[#687769] mt-0.5">
                        High-level compliance overview across all factory quality sections
                    </p>
                </div>
                <div className="flex items-center gap-3 bg-white px-3.5 py-2 rounded-xl border border-[#ded7c8] shadow-2xs shrink-0 self-start sm:self-auto">
                    <span className="text-xs font-black text-[#687769]">Factory Score:</span>
                    <span className={`text-base font-black ${overallAvgScore >= 90 ? 'text-emerald-700' : overallAvgScore >= 70 ? 'text-amber-700' : 'text-rose-700'}`}>
                        {overallAvgScore}%
                    </span>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                <div className="bg-[#faf8f5] p-4 sm:p-5 rounded-2xl border border-[#ded7c8] shadow-xs space-y-3">
                    <h3 className="text-xs font-extrabold text-[#222a23] uppercase tracking-wider flex items-center gap-1.5">
                        <Table size={15} className="text-[#3c4e3f]" /> Section Performance Breakdown
                    </h3>
                    <div className="overflow-x-auto no-scrollbar">
                        <table className="w-full text-left min-w-[320px]">
                            <thead>
                                <tr className="border-b border-[#ded7c8] text-[11px] font-black text-[#687769] uppercase">
                                    <th className="pb-2 px-1">Section</th>
                                    <th className="pb-2 px-1 w-1/2">Performance (Achieved / Target)</th>
                                    <th className="pb-2 px-1 text-right">Rating</th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.map((s, i) => (
                                    <tr key={i} className="border-b border-[#ded7c8]/60 text-xs sm:text-sm hover:bg-white/60 transition">
                                        <td className="py-3 px-1 font-bold text-[#222a23]">{s.name}</td>
                                        <td className="py-3 px-1">
                                            <div className="flex items-center gap-3">
                                                <div className="flex-1 h-3.5 border-2 border-[#a8b8a9] rounded-full overflow-hidden bg-white/50">
                                                    <div className="h-full bg-[#3c4e3f] transition-all duration-500" style={{ width: `${s.total > 0 ? Math.min(100, (s.achieved / s.total) * 100) : 0}%` }}></div>
                                                </div>
                                                <span className="text-[11px] font-black text-[#38453a] w-12 text-right">{s.achieved} / {s.total}</span>
                                            </div>
                                        </td>
                                        <td className={`py-3 px-1 text-right font-black ${s.percentage >= 90 ? 'text-emerald-700' : s.percentage >= 70 ? 'text-amber-700' : 'text-rose-700'}`}>{s.percentage}%</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                <Suspense fallback={<div className="bg-[#faf8f5] p-4 rounded-2xl border border-[#ded7c8] h-80 flex items-center justify-center text-xs font-bold text-[#687769]">Loading chart...</div>}>
                    <SectionDistributionChart data={data} />
                </Suspense>
            </div>
        </div>
    );
}

function normalizeAuditDoc(docData: any, docId: string) {
    let inner = docData;
    if (docData.data && docData.data.section) {
        inner = docData.data;
    }
    
    const section = inner.section || 'Sewing';
    const floor = inner.floor || null;
    const line = inner.line || null;
    const pointsData = inner.data || docData.data || {};
    
    const sectionConfig = checklistData[section as keyof typeof checklistData];
    const totalPoints = inner.target || (sectionConfig ? sectionConfig.points.length : Object.keys(pointsData).length);
    
    const noCount = Object.values(pointsData).filter((p: any) => (p?.value === 'No' || p?.value === 'Not Ok')).length;
    const achieved = Math.max(0, totalPoints - noCount);
    const score = totalPoints > 0 ? Math.round((achieved / totalPoints) * 100) : 0;

    return {
        id: docId,
        date: inner.date || docData.date || getTodayDateString(),
        section,
        floor,
        line,
        target: totalPoints,
        achieved,
        score,
        data: pointsData,
        timestamp: inner.timestamp || docData.updatedAt || new Date().toISOString()
    };
}

function Results({ 
    auditData, 
    checklistState, 
    setViewerState, 
    currentDate, 
    onDateChange 
}: { 
    auditData: Record<string, Record<string, any>>; 
    checklistState?: any; 
    setViewerState?: any;
    currentDate?: string;
    onDateChange?: (d: string) => void;
}) { 
    const activeChecklist = checklistState || checklistData; 
    const [selectedDate, setSelectedDate] = useState(currentDate || getTodayDateString());

    useEffect(() => {
        if (currentDate) {
            setSelectedDate(currentDate);
        }
    }, [currentDate]);

    const handleDateSelect = (d: string) => {
        setSelectedDate(d);
        if (onDateChange) {
            onDateChange(d);
        }
    };
    const [timeframe, setTimeframe] = useState<'daily' | 'weekly' | 'monthly'>('daily');
    const [audits, setAudits] = useState<any[]>([]);
    const [periodAudits, setPeriodAudits] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [selectedSectionFilter, setSelectedSectionFilter] = useState<string>('Sewing');
    const [selectedDetailCard, setSelectedDetailCard] = useState<{ section: string; floor?: string | null; line?: string | null } | null>(null);
    const [showChecklistDetails, setShowChecklistDetails] = useState<boolean>(true);
    const [detailViewTab, setDetailViewTab] = useState<'checklist' | 'ranking'>('checklist');

    // Audit checklist item filter states for Results View (matching Sewing Audit section filter system)
    const [isResultsFilterDropdownOpen, setIsResultsFilterDropdownOpen] = useState<boolean>(false);
    const [resultsStatusFilters, setResultsStatusFilters] = useState<string[]>(['Ok', 'Not Ok', 'N/A', 'NOT_CHECKED']);
    const [resultsPhotoFilters, setResultsPhotoFilters] = useState<string[]>(['WITH_IMAGE', 'WITHOUT_IMAGE']);
    const [resultsNoteFilters, setResultsNoteFilters] = useState<string[]>(['WITH_NOTE', 'WITHOUT_NOTE']);
    const [resultsSearchQuery, setResultsSearchQuery] = useState<string>('');

    const toggleResultsStatus = (val: string) => {
        setResultsStatusFilters(prev => 
            prev.includes(val) ? prev.filter(s => s !== val) : [...prev, val]
        );
    };

    const toggleAllResultsStatus = () => {
        if (resultsStatusFilters.length === 4) {
            setResultsStatusFilters([]);
        } else {
            setResultsStatusFilters(['Ok', 'Not Ok', 'N/A', 'NOT_CHECKED']);
        }
    };

    const toggleResultsPhoto = (val: string) => {
        setResultsPhotoFilters(prev => 
            prev.includes(val) ? prev.filter(p => p !== val) : [...prev, val]
        );
    };

    const toggleAllResultsPhoto = () => {
        if (resultsPhotoFilters.length === 2) {
            setResultsPhotoFilters([]);
        } else {
            setResultsPhotoFilters(['WITH_IMAGE', 'WITHOUT_IMAGE']);
        }
    };

    const toggleResultsNote = (val: string) => {
        setResultsNoteFilters(prev => 
            prev.includes(val) ? prev.filter(n => n !== val) : [...prev, val]
        );
    };

    const toggleAllResultsNote = () => {
        if (resultsNoteFilters.length === 2) {
            setResultsNoteFilters([]);
        } else {
            setResultsNoteFilters(['WITH_NOTE', 'WITHOUT_NOTE']);
        }
    };

    const resetAllResultsFilters = () => {
        setResultsStatusFilters(['Ok', 'Not Ok', 'N/A', 'NOT_CHECKED']);
        setResultsPhotoFilters(['WITH_IMAGE', 'WITHOUT_IMAGE']);
        setResultsNoteFilters(['WITH_NOTE', 'WITHOUT_NOTE']);
        setResultsSearchQuery('');
    };

    // Fetch daily audits for selected date
    useEffect(() => {
        setLoading(true);
        const q = query(collection(db, 'audits'), where('date', '==', selectedDate));
        const unsubscribe = onSnapshot(
            q,
            (querySnapshot) => {
                const loaded = querySnapshot.docs.map(doc => normalizeAuditDoc(doc.data(), doc.id));
                setAudits(loaded);
                setLoading(false);
            },
            (err) => {
                console.error("Error fetching daily audits:", err);
                setLoading(false);
            }
        );
        return () => unsubscribe();
    }, [selectedDate]);

    const renderFilterableChecklist = (allCheckpoints: any[], headerTitle: string) => {
        const filteredCheckpoints = allCheckpoints.filter((pt: any) => {
                                const val = pt.value || 'NOT_CHECKED';
                                const matchesStatus = resultsStatusFilters.some(filter => {
                                    if (filter === 'Ok') return val === 'Ok' || val === 'Yes';
                                    if (filter === 'Not Ok') return val === 'Not Ok' || val === 'No';
                                    return val === filter;
                                });
                                if (!matchesStatus) return false;

                                const hasImg = pt.imageUrls && pt.imageUrls.length > 0;
                                const photoStatus = hasImg ? 'WITH_IMAGE' : 'WITHOUT_IMAGE';
                                if (!resultsPhotoFilters.includes(photoStatus)) return false;

                                const hasNote = Boolean(pt.observation && pt.observation.trim().length > 0);
                                const noteStatus = hasNote ? 'WITH_NOTE' : 'WITHOUT_NOTE';
                                if (!resultsNoteFilters.includes(noteStatus)) return false;

                                if (resultsSearchQuery.trim()) {
                                    const q = resultsSearchQuery.toLowerCase();
                                    const matchQ = pt.question.toLowerCase().includes(q);
                                    const matchObs = pt.observation ? pt.observation.toLowerCase().includes(q) : false;
                                    if (!matchQ && !matchObs) return false;
                                }

                                return true;
                            });

                            return (
                                <div className="space-y-4">
                            {/* Filter Control Bar Header */}
                            <div className="bg-white rounded-2xl border border-[#ded7c8] p-3 shadow-2xs space-y-3 relative">
                                <div className="flex items-center justify-between flex-wrap gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setIsResultsFilterDropdownOpen(!isResultsFilterDropdownOpen)}
                                        className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-black flex items-center gap-2 transition cursor-pointer border ${
                                            isResultsFilterDropdownOpen || (resultsStatusFilters.length < 4 || resultsPhotoFilters.length < 2 || resultsNoteFilters.length < 2 || resultsSearchQuery)
                                                ? 'bg-[#107c41] text-white border-[#107c41] shadow-2xs'
                                                : 'bg-gradient-to-r from-[#f8faf8] to-white text-[#222a23] border-[#ded7c8] hover:bg-[#faf8f5]'
                                        }`}
                                    >
                                        <Filter size={16} />
                                        <span>Filter Checkpoints</span>
                                        {(resultsStatusFilters.length < 4 || resultsPhotoFilters.length < 2 || resultsNoteFilters.length < 2 || resultsSearchQuery) && (
                                            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
                                        )}
                                        {isResultsFilterDropdownOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                    </button>

                                    <div className="flex items-center gap-2">
                                        <span className="px-3 py-1 bg-[#107c41]/10 text-[#107c41] border border-[#107c41]/20 rounded-full text-xs font-black">
                                            {`${filteredCheckpoints.length} / ${allCheckpoints.length} Items`}
                                        </span>

                                        {(resultsStatusFilters.length < 4 || resultsPhotoFilters.length < 2 || resultsNoteFilters.length < 2 || resultsSearchQuery) && (
                                            <button
                                                type="button"
                                                onClick={resetAllResultsFilters}
                                                className="px-2.5 py-1 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-full text-[11px] font-black transition flex items-center gap-1 cursor-pointer active:scale-95"
                                            >
                                                <RotateCcw size={12} /> Reset Filters
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {/* Dropdown Menu Panel */}
                                {isResultsFilterDropdownOpen && (
                                    <div className="pt-3 border-t border-[#ded7c8] space-y-4 animate-fadeIn">
                                        {/* Search Input Bar */}
                                        <div className="relative">
                                            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                                            <input
                                                type="text"
                                                placeholder="Search checkpoints or observation notes..."
                                                value={resultsSearchQuery}
                                                onChange={(e) => setResultsSearchQuery(e.target.value)}
                                                className="w-full pl-9 pr-8 py-2 bg-[#faf8f5] border border-[#ded7c8] rounded-xl text-xs font-bold text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#107c41]"
                                            />
                                            {resultsSearchQuery && (
                                                <button
                                                    type="button"
                                                    onClick={() => setResultsSearchQuery('')}
                                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 p-0.5 cursor-pointer"
                                                >
                                                    <X size={14} />
                                                </button>
                                            )}
                                        </div>

                                        {/* 3 Dropdown Filter Columns */}
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                            {/* Column 1: Compliance Status Multi-Select */}
                                            <div className="p-3 bg-[#faf8f5] rounded-2xl border border-gray-200 space-y-2">
                                                <div className="flex justify-between items-center border-b border-gray-200 pb-1.5">
                                                    <span className="text-[11px] font-black uppercase text-gray-800 flex items-center gap-1.5">
                                                        <Filter size={13} className="text-[#107c41]" /> Compliance Status
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={toggleAllResultsStatus}
                                                        className="text-[10px] font-extrabold text-[#107c41] hover:underline cursor-pointer"
                                                    >
                                                        {resultsStatusFilters.length === 4 ? 'Deselect All' : 'Select All'}
                                                    </button>
                                                </div>

                                                <div className="space-y-1.5 text-xs">
                                                    <label className="flex items-center justify-between p-1.5 rounded-lg hover:bg-emerald-50/70 cursor-pointer text-emerald-900 font-bold transition">
                                                        <div className="flex items-center gap-2">
                                                            <input
                                                                type="checkbox"
                                                                checked={resultsStatusFilters.includes('Ok')}
                                                                onChange={() => toggleResultsStatus('Ok')}
                                                                className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                                                            />
                                                            <span className="flex items-center gap-1">
                                                                <CheckCircle2 size={13} className="text-emerald-600" /> Ok
                                                            </span>
                                                        </div>
                                                        <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full text-[10px] font-black">
                                                            {allCheckpoints.filter(p => p.value === 'Ok' || p.value === 'Yes').length}
                                                        </span>
                                                    </label>

                                                    <label className="flex items-center justify-between p-1.5 rounded-lg hover:bg-red-50/70 cursor-pointer text-red-900 font-bold transition">
                                                        <div className="flex items-center gap-2">
                                                            <input
                                                                type="checkbox"
                                                                checked={resultsStatusFilters.includes('Not Ok')}
                                                                onChange={() => toggleResultsStatus('Not Ok')}
                                                                className="w-4 h-4 rounded text-red-600 focus:ring-red-500 cursor-pointer"
                                                            />
                                                            <span className="flex items-center gap-1">
                                                                <XCircle size={13} className="text-red-600" /> Not Ok
                                                            </span>
                                                        </div>
                                                        <span className="px-2 py-0.5 bg-red-100 text-red-800 rounded-full text-[10px] font-black">
                                                            {allCheckpoints.filter(p => p.value === 'Not Ok' || p.value === 'No').length}
                                                        </span>
                                                    </label>

                                                    <label className="flex items-center justify-between p-1.5 rounded-lg hover:bg-slate-100/70 cursor-pointer text-slate-800 font-bold transition">
                                                        <div className="flex items-center gap-2">
                                                            <input
                                                                type="checkbox"
                                                                checked={resultsStatusFilters.includes('N/A')}
                                                                onChange={() => toggleResultsStatus('N/A')}
                                                                className="w-4 h-4 rounded text-slate-600 focus:ring-slate-500 cursor-pointer"
                                                            />
                                                            <span className="flex items-center gap-1">
                                                                <MinusCircle size={13} className="text-slate-500" /> Not Applicable (N/A)
                                                            </span>
                                                        </div>
                                                        <span className="px-2 py-0.5 bg-slate-100 text-slate-800 rounded-full text-[10px] font-black">
                                                            {allCheckpoints.filter(p => p.value === 'N/A').length}
                                                        </span>
                                                    </label>

                                                    <label className="flex items-center justify-between p-1.5 rounded-lg hover:bg-gray-100/70 cursor-pointer text-gray-700 font-bold transition">
                                                        <div className="flex items-center gap-2">
                                                            <input
                                                                type="checkbox"
                                                                checked={resultsStatusFilters.includes('NOT_CHECKED')}
                                                                onChange={() => toggleResultsStatus('NOT_CHECKED')}
                                                                className="w-4 h-4 rounded text-gray-600 focus:ring-gray-500 cursor-pointer"
                                                            />
                                                            <span>Not Checked</span>
                                                        </div>
                                                        <span className="px-2 py-0.5 bg-gray-200 text-gray-800 rounded-full text-[10px] font-black">
                                                            {allCheckpoints.filter(p => p.value === 'NOT_CHECKED' || !p.value).length}
                                                        </span>
                                                    </label>
                                                </div>
                                            </div>

                                            {/* Column 2: Photo Attachments Filter */}
                                            <div className="p-3 bg-[#faf8f5] rounded-2xl border border-gray-200 space-y-2">
                                                <div className="flex justify-between items-center border-b border-gray-200 pb-1.5">
                                                    <span className="text-[11px] font-black uppercase text-gray-800 flex items-center gap-1.5">
                                                        <Camera size={13} className="text-[#107c41]" /> Photo Attachments
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={toggleAllResultsPhoto}
                                                        className="text-[10px] font-extrabold text-[#107c41] hover:underline cursor-pointer"
                                                    >
                                                        {resultsPhotoFilters.length === 2 ? 'Deselect All' : 'Select All'}
                                                    </button>
                                                </div>

                                                <div className="space-y-1.5 text-xs">
                                                    <label className="flex items-center justify-between p-1.5 rounded-lg hover:bg-blue-50/70 cursor-pointer text-blue-900 font-bold transition">
                                                        <div className="flex items-center gap-2">
                                                            <input
                                                                type="checkbox"
                                                                checked={resultsPhotoFilters.includes('WITH_IMAGE')}
                                                                onChange={() => toggleResultsPhoto('WITH_IMAGE')}
                                                                className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                                                            />
                                                            <span>With Evidence Photos</span>
                                                        </div>
                                                        <span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded-full text-[10px] font-black">
                                                            {allCheckpoints.filter(p => p.imageUrls && p.imageUrls.length > 0).length}
                                                        </span>
                                                    </label>

                                                    <label className="flex items-center justify-between p-1.5 rounded-lg hover:bg-gray-100/70 cursor-pointer text-gray-700 font-bold transition">
                                                        <div className="flex items-center gap-2">
                                                            <input
                                                                type="checkbox"
                                                                checked={resultsPhotoFilters.includes('WITHOUT_IMAGE')}
                                                                onChange={() => toggleResultsPhoto('WITHOUT_IMAGE')}
                                                                className="w-4 h-4 rounded text-gray-600 focus:ring-gray-500 cursor-pointer"
                                                            />
                                                            <span>Without Photos</span>
                                                        </div>
                                                        <span className="px-2 py-0.5 bg-gray-200 text-gray-800 rounded-full text-[10px] font-black">
                                                            {allCheckpoints.filter(p => !p.imageUrls || p.imageUrls.length === 0).length}
                                                        </span>
                                                    </label>
                                                </div>
                                            </div>

                                            {/* Column 3: Finding Notes Filter */}
                                            <div className="p-3 bg-[#faf8f5] rounded-2xl border border-gray-200 space-y-2">
                                                <div className="flex justify-between items-center border-b border-gray-200 pb-1.5">
                                                    <span className="text-[11px] font-black uppercase text-gray-800 flex items-center gap-1.5">
                                                        <FileText size={13} className="text-[#107c41]" /> Finding Notes
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={toggleAllResultsNote}
                                                        className="text-[10px] font-extrabold text-[#107c41] hover:underline cursor-pointer"
                                                    >
                                                        {resultsNoteFilters.length === 2 ? 'Deselect All' : 'Select All'}
                                                    </button>
                                                </div>

                                                <div className="space-y-1.5 text-xs">
                                                    <label className="flex items-center justify-between p-1.5 rounded-lg hover:bg-amber-50/70 cursor-pointer text-amber-900 font-bold transition">
                                                        <div className="flex items-center gap-2">
                                                            <input
                                                                type="checkbox"
                                                                checked={resultsNoteFilters.includes('WITH_NOTE')}
                                                                onChange={() => toggleResultsNote('WITH_NOTE')}
                                                                className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500 cursor-pointer"
                                                            />
                                                            <span>With Finding Notes</span>
                                                        </div>
                                                        <span className="px-2 py-0.5 bg-amber-100 text-amber-800 rounded-full text-[10px] font-black">
                                                            {allCheckpoints.filter(p => Boolean(p.observation && p.observation.trim().length > 0)).length}
                                                        </span>
                                                    </label>

                                                    <label className="flex items-center justify-between p-1.5 rounded-lg hover:bg-gray-100/70 cursor-pointer text-gray-700 font-bold transition">
                                                        <div className="flex items-center gap-2">
                                                            <input
                                                                type="checkbox"
                                                                checked={resultsNoteFilters.includes('WITHOUT_NOTE')}
                                                                onChange={() => toggleResultsNote('WITHOUT_NOTE')}
                                                                className="w-4 h-4 rounded text-gray-600 focus:ring-gray-500 cursor-pointer"
                                                            />
                                                            <span>Without Notes</span>
                                                        </div>
                                                        <span className="px-2 py-0.5 bg-gray-200 text-gray-800 rounded-full text-[10px] font-black">
                                                            {allCheckpoints.filter(p => !p.observation || !p.observation.trim().length).length}
                                                        </span>
                                                    </label>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Stored Checklist Items List */}
                            <div className="space-y-3">
                                <h4 className="text-xs font-black uppercase text-gray-600 tracking-wider px-1">
                                    {headerTitle} ({filteredCheckpoints.length} Of {allCheckpoints.length})
                                </h4>

                                {filteredCheckpoints.length > 0 ? (
                                    <div className="grid grid-cols-1 gap-3">
                                        {filteredCheckpoints.map((pt: any, idx: number) => {
                                            const cardBgClass = (pt.value === 'Yes' || pt.value === 'Ok')
                                                ? 'bg-[#f0fdf4] border-[#bbf7d0]'
                                                : (pt.value === 'No' || pt.value === 'Not Ok')
                                                ? 'bg-[#fef2f2] border-[#fecaca]'
                                                : pt.value === 'N/A'
                                                ? 'bg-[#f8fafc] border-[#e2e8f0]'
                                                : 'bg-[#faf8f5] border-[#ded7c8]';

                                            return (
                                                <div 
                                                    key={pt.id || idx} 
                                                    className={`p-4 rounded-2xl border transition shadow-2xs space-y-3 ${cardBgClass}`}
                                                >
                                                    <p className="font-extrabold text-sm text-[#222a23] leading-snug">
                                                        {pt.question}
                                                    </p>

                                                    <div className="flex flex-wrap justify-between items-center gap-2 pt-1">
                                                        <div>
                                                            {(pt.value === 'Yes' || pt.value === 'Ok') ? (
                                                                <span className="px-3 py-1 rounded-xl bg-[#16a34a] text-white font-extrabold text-xs shadow-2xs inline-flex items-center gap-1">
                                                                    <CheckCircle2 size={13} /> Ok
                                                                </span>
                                                            ) : (pt.value === 'No' || pt.value === 'Not Ok') ? (
                                                                <span className="px-3 py-1 rounded-xl bg-[#dc2626] text-white font-extrabold text-xs shadow-2xs inline-flex items-center gap-1">
                                                                    <XCircle size={13} /> Not Ok
                                                                </span>
                                                            ) : pt.value === 'N/A' ? (
                                                                <span className="px-3 py-1 rounded-xl bg-[#64748b] text-white font-extrabold text-xs shadow-2xs inline-flex items-center gap-1">
                                                                    <MinusCircle size={13} /> Not Applicable (N/A)
                                                                </span>
                                                            ) : (
                                                                <span className="px-3 py-1 rounded-xl bg-gray-100 border border-gray-300 text-gray-600 font-bold text-xs inline-flex items-center gap-1">
                                                                    Not Checked
                                                                </span>
                                                            )}
                                                        </div>

                                                        {pt.imageUrls && pt.imageUrls.length > 0 && (
                                                            <div className="flex gap-1.5 overflow-x-auto">
                                                                {pt.imageUrls.map((img: string, iIdx: number) => (
                                                                    <img 
                                                                        key={iIdx} 
                                                                        src={img} 
                                                                        alt="Evidence" 
                                                                        onClick={() => setViewerState({ isOpen: true, images: pt.imageUrls, index: iIdx })}
                                                                        className="w-10 h-10 object-cover rounded-lg border border-gray-300 shadow-2xs cursor-pointer hover:opacity-80 transition" 
                                                                    />
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>

                                                    {pt.observation && (
                                                        <div className="p-2.5 bg-white/90 rounded-xl border border-gray-200/80 text-xs text-gray-800">
                                                            <span className="font-bold text-gray-900 block mb-0.5">Observation / Note:</span>
                                                            <p className="italic font-medium text-gray-700">"{pt.observation}"</p>
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <div className="p-8 bg-white rounded-2xl border border-[#ded7c8] text-center space-y-2">
                                        <p className="text-sm font-bold text-gray-700">No checklist items match the current filter selection.</p>
                                        <button
                                            type="button"
                                            onClick={resetAllResultsFilters}
                                            className="text-xs font-black text-[#107c41] underline cursor-pointer"
                                        >
                                            Reset All Filters
                                        </button>
                                    </div>

                                )}
                            </div>
                        </div>
        );
    };

    // Fetch range audits for weekly (7 days) and monthly (30 days) views
    useEffect(() => {
        if (timeframe === 'daily') return;
        setLoading(true);
        const daysBack = timeframe === 'weekly' ? 7 : 30;
        const endDateObj = new Date(selectedDate);
        const startDateObj = new Date(selectedDate);
        startDateObj.setDate(startDateObj.getDate() - (daysBack - 1));
        
        const startDateStr = getTodayDateString(startDateObj);
        const endDateStr = selectedDate;

        const q = query(
            collection(db, 'audits'), 
            where('date', '>=', startDateStr),
            where('date', '<=', endDateStr)
        );

        const unsubscribe = onSnapshot(
            q,
            (querySnapshot) => {
                const loaded = querySnapshot.docs.map(doc => normalizeAuditDoc(doc.data(), doc.id));
                setPeriodAudits(loaded);
                setLoading(false);
            },
            (err) => {
                console.error("Error fetching period audits:", err);
                setLoading(false);
            }
        );
        return () => unsubscribe();
    }, [selectedDate, timeframe]);

    // Audits list depending on timeframe
    const currentAuditsList = timeframe === 'daily' ? [...audits] : [...periodAudits];

    // Combine local session auditData into daily view
    if (timeframe === 'daily') {
        Object.entries(auditData).forEach(([key, lineData]) => {
            if (Object.keys(lineData).length > 0) {
                const parts = key.split('_');
                const section = parts[0];
                const floor = parts[1] || null;
                const line = parts[2] || null;
                const docId = `${selectedDate}_${key}`;

                const exists = currentAuditsList.some(a => a.section === section && a.floor === floor && a.line === line);
                if (!exists) {
                    const sectionConfig = activeChecklist[section as keyof typeof activeChecklist];
                    const points = sectionConfig ? sectionConfig.points : [];
                    const target = points.length;
                    let okCount = 0;
                    let noCount = 0;
                    points.forEach(p => {
                        const val = lineData[p.id]?.value;
                        if (val === 'Yes' || val === 'Ok') okCount++;
                        else if (val === 'No' || val === 'Not Ok') noCount++;
                    });
                    const totalChecked = okCount + noCount;
                    const achieved = okCount;
                    const score = totalChecked > 0 ? Math.round((okCount / totalChecked) * 100) : 0;

                    currentAuditsList.push({
                        id: docId,
                        date: selectedDate,
                        section,
                        floor,
                        line,
                        target,
                        achieved,
                        score,
                        data: lineData,
                        timestamp: new Date().toISOString()
                    });
                }
            }
        });
    }

    // Helper: calculate summary stats for a given section
    const getSectionSummaryStats = (secName: string) => {
        const secAudits = currentAuditsList.filter(a => a.section === secName);
        let totalTarget = 0;
        let totalNo = 0;

        secAudits.forEach(a => {
            totalTarget += (a.target || 0);
            if (a.data) {
                Object.values(a.data).forEach((p: any) => {
                    if ((p?.value === 'No' || p?.value === 'Not Ok')) totalNo++;
                });
            } else {
                totalNo += Math.max(0, (a.target || 0) - (a.achieved || 0));
            }
        });

        // If no audits logged yet today/period, use standard checklist length as base target
        if (totalTarget === 0 && activeChecklist[secName]?.points) {
            totalTarget = activeChecklist[secName].points.length;
        }

        const totalAchieved = Math.max(0, totalTarget - totalNo);
        const avgScore = totalTarget > 0 && secAudits.length > 0 ? Math.round((totalAchieved / totalTarget) * 100) : 0;

        return {
            auditCount: secAudits.length,
            totalTarget,
            totalAchieved,
            totalNo,
            avgScore
        };
    };

    // Helper: calculate ranked checkpoints for any section (sorted by highest 'No' count at top)
    const getRankedCheckpoints = (secName: string, floorFilter?: string | null, lineFilter?: string | null) => {
        const points = activeChecklist[secName]?.points || [];
        const statsMap: Record<string, { id: string; question: string; noCount: number; yesCount: number; naCount: number; totalChecked: number; observations: string[] }> = {};

        points.forEach((p: any) => {
            statsMap[p.id] = {
                id: p.id,
                question: p.question,
                noCount: 0,
                yesCount: 0,
                naCount: 0,
                totalChecked: 0,
                observations: []
            };
        });

        const matchingAudits = currentAuditsList.filter(a => {
            if (a.section !== secName) return false;
            if (floorFilter && a.floor !== floorFilter) return false;
            if (lineFilter && a.line !== lineFilter) return false;
            return true;
        });

        matchingAudits.forEach(audit => {
            if (audit.data) {
                Object.entries(audit.data).forEach(([pId, valObj]: [string, any]) => {
                    if (!statsMap[pId]) {
                        statsMap[pId] = {
                            id: pId,
                            question: valObj.question || `Checklist Item (${pId})`,
                            noCount: 0,
                            yesCount: 0,
                            naCount: 0,
                            totalChecked: 0,
                            observations: []
                        };
                    }

                    const v = valObj?.value;
                    if (v === 'No' || v === 'Not Ok') {
                        statsMap[pId].noCount += 1;
                        statsMap[pId].totalChecked += 1;
                    } else if (v === 'Yes' || v === 'Ok') {
                        statsMap[pId].yesCount += 1;
                        statsMap[pId].totalChecked += 1;
                    } else if (v === 'N/A') {
                        statsMap[pId].naCount += 1;
                    }

                    if (valObj?.observation && valObj.observation.trim()) {
                        statsMap[pId].observations.push(valObj.observation);
                    }
                });
            }
        });

        // Convert map to array and sort descending by noCount
        return Object.values(statsMap).sort((a, b) => b.noCount - a.noCount);
    };

    // Helper: Sewing Both Floors Total Average Stats
    const getSewingBothFloorsStats = () => {
        const sewingAudits = currentAuditsList.filter(a => a.section === 'Sewing');
        let totalTarget = 0;
        let totalNo = 0;

        sewingAudits.forEach(a => {
            totalTarget += (a.target || 0);
            if (a.data) {
                Object.values(a.data).forEach((p: any) => {
                    if ((p?.value === 'No' || p?.value === 'Not Ok')) totalNo++;
                });
            } else {
                totalNo += Math.max(0, (a.target || 0) - (a.achieved || 0));
            }
        });

        const totalAchieved = Math.max(0, totalTarget - totalNo);
        const avgScore = totalTarget > 0 ? Math.round((totalAchieved / totalTarget) * 100) : 0;
        return {
            auditsCount: sewingAudits.length,
            totalTarget,
            totalAchieved,
            totalNo,
            avgScore
        };
    };

    // Helper: Floor-wise stats for Sewing
    const getSewingFloorStats = () => {
        const floors = activeChecklist.Sewing?.floors || {};
        return Object.entries(floors).map(([fName, lines]: [string, any]) => {
            const lineList = Array.isArray(lines) ? lines : [];
            const floorAudits = currentAuditsList.filter(a => a.section === 'Sewing' && a.floor === fName);
            let totalTarget = 0;
            let totalNo = 0;

            floorAudits.forEach(a => {
                totalTarget += (a.target || 0);
                if (a.data) {
                    Object.values(a.data).forEach((p: any) => {
                        if ((p?.value === 'No' || p?.value === 'Not Ok')) totalNo++;
                    });
                } else {
                    totalNo += Math.max(0, (a.target || 0) - (a.achieved || 0));
                }
            });

            const totalAchieved = Math.max(0, totalTarget - totalNo);
            const avgScore = totalTarget > 0 ? Math.round((totalAchieved / totalTarget) * 100) : 0;

            return {
                floor: fName,
                lineCount: lineList.length,
                auditsCount: floorAudits.length,
                totalTarget,
                totalAchieved,
                totalNo,
                avgScore
            };
        });
    };

    // Helper: Line-wise stats for Sewing
    const getSewingLineCards = () => {
        const floors = activeChecklist.Sewing?.floors || {};
        const cards: Array<{
            floor: string;
            line: string;
            auditsCount: number;
            totalTarget: number;
            totalAchieved: number;
            totalNo: number;
            score: number;
        }> = [];

        const baseSingleTarget = activeChecklist.Sewing?.points?.length || 20;
        const targetMultiplier = timeframe === 'weekly' ? 7 : timeframe === 'monthly' ? 30 : 1;

        Object.entries(floors).forEach(([fName, lines]: [string, any]) => {
            if (Array.isArray(lines)) {
                lines.forEach((lName: string) => {
                    const lineAudits = currentAuditsList.filter(a => a.section === 'Sewing' && a.floor === fName && a.line === lName);
                    let sumAuditTarget = 0;
                    let noCount = 0;

                    lineAudits.forEach(a => {
                        sumAuditTarget += (a.target || 0);
                        if (a.data) {
                            Object.values(a.data).forEach((p: any) => {
                                if ((p?.value === 'No' || p?.value === 'Not Ok')) noCount++;
                            });
                        } else {
                            noCount += Math.max(0, (a.target || 0) - (a.achieved || 0));
                        }
                    });

                    const fullTimeframeTarget = baseSingleTarget * targetMultiplier;
                    const target = Math.max(fullTimeframeTarget, sumAuditTarget);
                    const achieved = Math.max(0, target - noCount);
                    const score = target > 0 ? Math.round((achieved / target) * 100) : 100;

                    cards.push({
                        floor: fName,
                        line: lName,
                        auditsCount: lineAudits.length,
                        totalTarget: target,
                        totalAchieved: achieved,
                        totalNo: noCount,
                        score
                    });
                });
            }
        });

        return cards;
    };

    const getDetailCardData = () => {
        if (!selectedDetailCard) return null;
        const { section, floor, line } = selectedDetailCard;
        const secConfig = activeChecklist[section];
        const points = secConfig?.points || [];

        const matchingAudits = currentAuditsList.filter(a => {
            if (a.section !== section) return false;
            if (floor && a.floor !== floor) return false;
            if (line && a.line !== line) return false;
            return true;
        });

        const pointValues: Record<string, { value: string; observation?: string; imageUrls?: string[] }> = {};
        let latestTimestamp = '';

        matchingAudits.forEach(audit => {
            if (audit.timestamp && audit.timestamp > latestTimestamp) {
                latestTimestamp = audit.timestamp;
            }
            if (audit.data) {
                Object.entries(audit.data).forEach(([pId, valObj]: [string, any]) => {
                    if (valObj) {
                        pointValues[pId] = {
                            value: valObj.value || '',
                            observation: valObj.observation || '',
                            imageUrls: valObj.imageUrls || []
                        };
                    }
                });
            }
        });

        // Also check local session auditData fallback
        const sessionKey = section === 'Sewing' && floor && line
            ? `Sewing_${floor}_${line}`
            : section;
        const sessionLineAudit = auditData[sessionKey] || {};

        points.forEach((p: any) => {
            if (!pointValues[p.id] && sessionLineAudit[p.id]) {
                pointValues[p.id] = {
                    value: sessionLineAudit[p.id].value || '',
                    observation: sessionLineAudit[p.id].observation || '',
                    imageUrls: sessionLineAudit[p.id].imageUrls || []
                };
            }
        });

        let target = points.length;
        let totalNo = 0;

        points.forEach((p: any) => {
            const val = pointValues[p.id]?.value;
            if (val === 'No' || val === 'Not Ok') {
                totalNo++;
            }
        });

        const achieved = Math.max(0, target - totalNo);
        const score = target > 0 ? Math.round((achieved / target) * 100) : 0;

        let formattedTime = '02:09 AM';
        if (latestTimestamp) {
            try {
                const d = new Date(latestTimestamp);
                formattedTime = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            } catch (e) {
                formattedTime = selectedDate;
            }
        } else {
            formattedTime = `02:09 AM`;
        }

        return {
            section,
            floor,
            line,
            target,
            achieved,
            totalNo,
            score,
            formattedTime,
            points: points.map((p: any) => ({
                ...p,
                value: pointValues[p.id]?.value || '',
                observation: pointValues[p.id]?.observation || '',
                imageUrls: pointValues[p.id]?.imageUrls || []
            }))
        };
    };

    const bothFloorsStats = getSewingBothFloorsStats();
    const floorCardsData = getSewingFloorStats();
    const lineCardsData = getSewingLineCards();

    return (
        <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-6">
            {/* Sticky Header & Mode Switcher */}
            <div className="sticky top-2 z-40 flex flex-wrap justify-between items-center gap-4 bg-[#faf8f5]/95 backdrop-blur-md p-4 sm:p-5 rounded-2xl border-2 border-[#ded7c8] shadow-md">
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={() => {
                            setSelectedDetailCard(null);
                            setSelectedSectionFilter('Sewing');
                        }}
                        className="p-2.5 bg-white hover:bg-[#eae5d9] text-[#222a23] rounded-xl border border-[#ded7c8] shadow-2xs transition active:scale-95 cursor-pointer flex items-center justify-center shrink-0"
                        title="Go Back to Main Overview"
                        aria-label="Go Back"
                    >
                        <ArrowLeft size={20} className="text-[#3c4e3f]" />
                    </button>
                    <div>
                        <h2 className="text-xl sm:text-2xl font-black text-[#222a23] flex items-center gap-2">
                            <BarChart3 size={24} className="text-[#3c4e3f]" />
                            Quality Results & Analytics
                        </h2>
                        <p className="text-xs font-semibold text-[#687769] mt-0.5">
                            Section averages, floor-wise & line-wise sewing score cards, and top non-conformance checkpoint rankings
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1.5 bg-[#eae5d9] p-1.5 rounded-xl border border-[#ded7c8]">
                        <button
                            type="button"
                            onClick={() => { setTimeframe('daily'); setSelectedDetailCard(null); }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                                timeframe === 'daily'
                                    ? 'bg-[#3c4e3f] text-white shadow-2xs'
                                    : 'text-[#485449] hover:bg-[#ded7c8]'
                            }`}
                        >
                            Daily
                        </button>
                        <button
                            type="button"
                            onClick={() => { setTimeframe('weekly'); setSelectedDetailCard(null); }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                                timeframe === 'weekly'
                                    ? 'bg-[#3c4e3f] text-white shadow-2xs'
                                    : 'text-[#485449] hover:bg-[#ded7c8]'
                            }`}
                        >
                            Weekly (7 Days)
                        </button>
                        <button
                            type="button"
                            onClick={() => { setTimeframe('monthly'); setSelectedDetailCard(null); }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                                timeframe === 'monthly'
                                    ? 'bg-[#3c4e3f] text-white shadow-2xs'
                                    : 'text-[#485449] hover:bg-[#ded7c8]'
                            }`}
                        >
                            Monthly (30 Days)
                        </button>
                    </div>

                    <div className="flex items-center gap-1.5 bg-white p-2 rounded-xl border border-[#ded7c8] shadow-2xs">
                        <Calendar size={14} className="text-[#3c4e3f]" />
                        <input 
                            type="date" 
                            value={selectedDate} 
                            onChange={(e) => {
                                handleDateSelect(e.target.value);
                                setSelectedDetailCard(null);
                            }} 
                            className="text-xs font-bold text-[#222a23] bg-transparent outline-none cursor-pointer" 
                        />
                    </div>
                </div>
            </div>

            {/* Modern Compact Section Selection Grid (Fits all 9 sections without overflow) */}
            <div className="p-1.5 bg-[#f4f1ea] rounded-2xl border border-[#ded7c8] shadow-2xs">
                <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar sm:grid sm:grid-cols-5 md:grid-cols-9">
                    {Object.keys(activeChecklist).map(sec => {
                        const isSelected = selectedSectionFilter === sec;
                        const secStats = getSectionSummaryStats(sec);
                        return (
                            <button 
                                key={sec} 
                                type="button"
                                onClick={() => {
                                    setSelectedSectionFilter(sec);
                                    setSelectedDetailCard(null);
                                }} 
                                className={`px-2.5 sm:px-1.5 py-2 rounded-xl text-xs font-black transition cursor-pointer flex flex-col items-center justify-center text-center shrink-0 sm:shrink min-w-[76px] sm:min-w-0 ${
                                    isSelected 
                                        ? 'bg-[#3c4e3f] text-white shadow-sm ring-2 ring-[#3c4e3f]/20 scale-[1.02]' 
                                        : 'bg-white text-[#2a352c] hover:bg-[#e8e3d5] border border-[#ded7c8]/80 hover:border-[#3c4e3f]/30'
                                }`}
                            >
                                <span className="truncate w-full font-black leading-tight text-[11px] sm:text-xs">{sec}</span>
                                <span className={`text-[10px] font-bold mt-0.5 ${isSelected ? 'text-emerald-200' : 'text-[#687769]'}`}>
                                    {secStats.avgScore}%
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* MAIN SECTION CONTENT VIEW */}
            <div className="space-y-6">
                {/* DETAIL CARD VIEW (When a specific Line or Section Card is clicked) */}
                {selectedDetailCard ? (
                    (() => {
                        const detailData = getDetailCardData();
                        if (!detailData) return null;

                        return (
                            <div className="space-y-4">
                                {/* Sticky Top Bar: Back Button, Badges & Time */}
                                <div className="sticky top-2 z-40 flex flex-wrap justify-between items-center gap-3 p-4 bg-[#faf8f5]/95 backdrop-blur-md rounded-2xl border-2 border-[#ded7c8] shadow-md">
                                    <div className="flex flex-wrap items-center gap-3">
                                        <button 
                                            type="button"
                                            onClick={() => setSelectedDetailCard(null)}
                                            className="p-2 px-3 rounded-xl bg-white border border-[#ded7c8] text-[#3c4e3f] hover:bg-[#eae5d9] transition flex items-center gap-1.5 text-xs font-black shadow-2xs cursor-pointer shrink-0"
                                        >
                                            <ArrowLeft size={16} /> Back to Overview & Line Cards
                                        </button>

                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="px-3 py-1 rounded-lg bg-amber-100 text-amber-800 font-extrabold text-xs uppercase tracking-wider border border-amber-200">
                                                {detailData.section}
                                            </span>
                                            {detailData.section === 'Sewing' ? (
                                                <div className="flex items-center gap-1.5 bg-blue-50 border border-blue-200 text-blue-900 rounded-xl px-2.5 py-1 text-xs font-black shadow-2xs">
                                                    <span className="text-[#3c4e3f]">{detailData.floor ? `${detailData.floor} Floor` : ''} • Line:</span>
                                                    <select 
                                                        value={detailData.line || ''} 
                                                        onChange={(e) => {
                                                            const newLine = e.target.value;
                                                            const floors = activeChecklist.Sewing?.floors || {};
                                                            let foundFloor = detailData.floor || 'Modhumoti';
                                                            Object.keys(floors).forEach(f => {
                                                                if (floors[f].includes(newLine)) foundFloor = f;
                                                            });
                                                            setSelectedDetailCard({ section: 'Sewing', floor: foundFloor, line: newLine });
                                                        }}
                                                        className="bg-white border border-blue-300 text-blue-900 font-black rounded-lg px-2 py-0.5 outline-none cursor-pointer hover:bg-blue-100/50 transition text-xs"
                                                    >
                                                        {(() => {
                                                            const floors = activeChecklist.Sewing?.floors || {};
                                                            const options: React.ReactNode[] = [];
                                                            Object.keys(floors).forEach(f => {
                                                                floors[f].forEach((l: string) => {
                                                                    options.push(
                                                                        <option key={`${f}_${l}`} value={l}>
                                                                            {f} • Line {l}
                                                                        </option>
                                                                    );
                                                                });
                                                            });
                                                            return options;
                                                        })()}
                                                    </select>
                                                </div>
                                            ) : (
                                                (detailData.floor || detailData.line) && (
                                                    <span className="px-3 py-1 rounded-lg bg-blue-100 text-blue-800 font-extrabold text-xs border border-blue-200">
                                                        {detailData.floor ? `${detailData.floor} Floor` : ''} {detailData.line ? `• Line ${detailData.line}` : ''}
                                                    </span>
                                                )
                                            )}
                                            <span className="text-xs text-gray-500 font-bold ml-1">
                                                Submitted: {detailData.formattedTime}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-1 bg-[#eae5d9] p-1 rounded-xl border border-[#ded7c8]">
                                        <button
                                            type="button"
                                            onClick={() => setDetailViewTab('checklist')}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                                                detailViewTab === 'checklist'
                                                    ? 'bg-[#3c4e3f] text-white shadow-2xs'
                                                    : 'text-[#485449] hover:bg-[#ded7c8]'
                                            }`}
                                        >
                                            Checklist Cards
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setDetailViewTab('ranking')}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                                                detailViewTab === 'ranking'
                                                    ? 'bg-[#3c4e3f] text-white shadow-2xs'
                                                    : 'text-[#485449] hover:bg-[#ded7c8]'
                                            }`}
                                        >
                                            Checkpoint Ranking
                                        </button>
                                    </div>
                                </div>

                                {/* Metrics Banner Box */}
                                <div className="p-4 bg-white rounded-2xl border border-[#ded7c8] shadow-2xs flex flex-wrap justify-between items-center gap-4">
                                    <div className="flex items-center gap-6 sm:gap-10 w-full sm:w-auto flex-1">
                                        <div className="flex-1 min-w-[200px]">
                                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-1.5">PERFORMANCE (ACHIEVED / TARGET)</span>
                                            <div className="flex items-center gap-3">
                                                <div className="flex-1 h-3 border-2 border-[#a8b8a9] rounded-full overflow-hidden bg-[#eae5d9]">
                                                    <div className="h-full bg-emerald-500 transition-all duration-500" style={{ width: `${detailData.target > 0 ? (detailData.achieved / detailData.target) * 100 : 0}%` }}></div>
                                                </div>
                                                <span className="text-lg font-black text-gray-900 w-16 text-right">{detailData.achieved} / {detailData.target}</span>
                                            </div>
                                        </div>
                                        <div>
                                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-0.5">SCORE</span>
                                            <span className={`text-xl font-black ${detailData.score >= 80 ? 'text-emerald-600' : 'text-red-600'}`}>
                                                {detailData.score}%
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Detail Card Checkpoint Items / Ranking View */}
                                {detailViewTab === 'checklist' ? (
                                    renderFilterableChecklist(
                                        detailData.points.map((pt: any, i: number) => ({
                                            ...pt,
                                            id: pt.id || i.toString(),
                                            value: pt.value || 'NOT_CHECKED'
                                        })),
                                        `Checkpoint Details for ${detailData.section} ${detailData.line ? `(Line ${detailData.line})` : ''}`
                                    )
                                ) : (
                                    <div className="bg-white rounded-2xl border border-[#ded7c8] shadow-xs overflow-hidden">
                                        <div className="p-4 bg-[#faf8f5] border-b border-[#ded7c8] flex justify-between items-center">
                                            <h4 className="font-extrabold text-sm text-[#222a23] flex items-center gap-2">
                                                <ListFilter size={16} className="text-[#3c4e3f]" />
                                                {detailData.section} {detailData.line ? `Line ${detailData.line}` : ''} Non-Conformance Ranking
                                            </h4>
                                            <span className="text-xs font-semibold text-[#687769]">
                                                Sorted #1 Most Non-Compliant
                                            </span>
                                        </div>

                                        <div className="divide-y divide-[#ded7c8]/60">
                                            {getRankedCheckpoints(detailData.section, detailData.floor, detailData.line).map((cp, idx) => (
                                                <div key={cp.id} className="p-4 hover:bg-gray-50/80 transition flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                                                    <div className="flex items-start gap-3 flex-1">
                                                        <span className={`w-7 h-7 rounded-xl text-xs font-black flex items-center justify-center shrink-0 ${
                                                            idx === 0 && cp.noCount > 0 
                                                                ? 'bg-red-600 text-white shadow-2xs' 
                                                                : cp.noCount > 0 
                                                                ? 'bg-red-100 text-red-700' 
                                                                : 'bg-emerald-100 text-emerald-800'
                                                        }`}>
                                                            #{idx + 1}
                                                        </span>
                                                        <div>
                                                            <p className="font-extrabold text-sm text-[#222a23]">{cp.question}</p>
                                                            {cp.observations.length > 0 && (
                                                                <div className="mt-1 space-y-0.5">
                                                                    {cp.observations.map((obs, oIdx) => (
                                                                        <p key={oIdx} className="text-xs italic text-amber-800 bg-amber-50/80 px-2 py-0.5 rounded border border-amber-200/60 inline-block">
                                                                            Obs: "{obs}"
                                                                        </p>
                                                                    ))}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                                                        <div className="text-right">
                                                            <span className={`px-2.5 py-1 rounded-full text-xs font-black inline-block ${
                                                                cp.noCount > 0 ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-800'
                                                            }`}>
                                                                {cp.noCount} "No"
                                                            </span>
                                                            <p className="text-[10px] text-gray-500 font-bold mt-0.5">
                                                                {cp.yesCount} Passed
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })()
                ) : (
                    <div className="space-y-6">
                        {/* MAIN OVERVIEW CARDS & INLINED CHECKPOINTS VIEW */}
                        {/* 1. SEWING SPECIAL OVERVIEW CARDS */}
                        {selectedSectionFilter === 'Sewing' && (
                            <div className="space-y-6">
                                {/* Both Floors Average Card - COMPACT MODERN FOREST GREEN STYLE (MATCHING IMAGE 1) */}
                                <div className="p-4 sm:p-5 bg-[#1b281f] rounded-2xl text-white shadow-md border border-[#2d4233] relative overflow-hidden space-y-3">
                                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 relative z-10">
                                        <div className="space-y-1">
                                            <span className="text-[10px] uppercase font-black tracking-wider text-[#2ae092] bg-[#0e1e14]/80 border border-[#2ae092]/30 px-3 py-0.5 rounded-full inline-block">
                                                FACTORY OVERVIEW
                                            </span>
                                            <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                                                <Building2 size={19} className="text-[#2ae092] shrink-0" />
                                                Both Floors Total Average Scoring (Modhumoti + Ichamoti)
                                            </h3>
                                        </div>

                                        <div className="bg-[#28382d] border border-[#3b4d40] px-4 py-1.5 rounded-xl text-left sm:text-right shrink-0">
                                            <span className="text-[9px] uppercase font-black tracking-wider text-emerald-300 block">OVERALL SCORE</span>
                                            <span className="text-xl sm:text-2xl font-black text-white leading-none">{bothFloorsStats.avgScore}%</span>
                                        </div>
                                    </div>

                                    <div className="border-t border-[#2e4033] my-2"></div>

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 relative z-10">
                                        <div className="bg-[#28382d]/90 p-2.5 rounded-xl border border-[#3b4d40] col-span-1 sm:col-span-2">
                                            <span className="text-[9px] text-emerald-200/80 font-black uppercase block mb-1.5 tracking-wide">PERFORMANCE (ACHIEVED / TARGET)</span>
                                            <div className="flex items-center gap-3">
                                                <div className="flex-1 h-3 border-2 border-[#3b4d40] rounded-full overflow-hidden bg-[#1b281f]">
                                                    <div className="h-full bg-[#2ae092] transition-all duration-500" style={{ width: `${bothFloorsStats.totalTarget > 0 ? (bothFloorsStats.totalAchieved / bothFloorsStats.totalTarget) * 100 : 0}%` }}></div>
                                                </div>
                                                <span className="text-sm font-black text-white w-14 text-right">{bothFloorsStats.totalAchieved} / {bothFloorsStats.totalTarget}</span>
                                            </div>
                                        </div>
                                        <div className="bg-[#28382d]/90 p-2.5 rounded-xl border border-[#3b4d40]">
                                            <span className="text-[9px] text-rose-300/90 font-black uppercase block mb-0.5 tracking-wide">TOTAL "NO" POINTS</span>
                                            <span className="text-sm font-black text-rose-300">{bothFloorsStats.totalNo}</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Floor-Wise Cards */}
                                <div className="space-y-3">
                                    <h4 className="font-black text-base text-[#222a23] flex items-center gap-2">
                                        <Layers size={19} className="text-[#3c4e3f]" />
                                        Floor-Wise Average Scores
                                    </h4>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        {floorCardsData.map((fCard) => (
                                            <div 
                                                key={fCard.floor} 
                                                className="p-4 bg-gradient-to-br from-white to-[#faf8f5] rounded-2xl border border-[#ded7c8] shadow-2xs space-y-3 relative overflow-hidden"
                                            >
                                                <div className="flex justify-between items-start">
                                                    <div>
                                                        <span className="text-[10px] font-black uppercase text-[#687769] tracking-wider block">
                                                            Floor Score Card
                                                        </span>
                                                        <h5 className="font-black text-base text-[#222a23]">
                                                            {fCard.floor} Floor
                                                        </h5>
                                                    </div>
                                                    <span className={`px-3 py-1 rounded-xl text-xs font-black shadow-2xs ${
                                                        fCard.avgScore >= 80 ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-amber-100 text-amber-800 border border-amber-200'
                                                    }`}>
                                                        {fCard.avgScore}% Avg Score
                                                    </span>
                                                </div>

                                                <div className="w-full bg-[#ded7c8]/40 h-1.5 rounded-full overflow-hidden">
                                                    <div 
                                                        className={`h-full rounded-full transition-all duration-500 ${fCard.avgScore >= 80 ? 'bg-emerald-600' : 'bg-amber-600'}`}
                                                        style={{ width: `${fCard.avgScore}%` }}
                                                    ></div>
                                                </div>

                                                <div className="grid grid-cols-3 gap-2 text-xs pt-2 border-t border-[#ded7c8]/60 text-center">
                                                    <div className="bg-white p-2 rounded-xl border border-[#ded7c8]/80">
                                                        <span className="text-[9px] font-extrabold text-gray-500 uppercase block">Lines</span>
                                                        <span className="font-black text-gray-900 text-sm">{fCard.lineCount}</span>
                                                    </div>
                                                    <div className="bg-white p-2 rounded-xl border border-[#ded7c8]/80">
                                                        <span className="text-[9px] font-extrabold text-gray-500 uppercase block">Achieved/Target</span>
                                                        <span className="font-black text-gray-900 text-sm">{`${fCard.totalAchieved}/${fCard.totalTarget}`}</span>
                                                    </div>
                                                    <div className="bg-white p-2 rounded-xl border border-[#ded7c8]/80">
                                                        <span className="text-[9px] font-extrabold text-red-600 uppercase block">"No" Points</span>
                                                        <span className="font-black text-red-700 text-sm">{fCard.totalNo}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* 3D Coverflow Carousels for Sewing Lines */}
                                <Suspense fallback={<div className="h-48 bg-white/50 rounded-2xl animate-pulse" />}>
                                    <div className="space-y-6 pt-2">
                                        {/* Modhumoti Floor Carousel */}
                                        <LineCoverflowCarousel
                                            floorName="Modhumoti"
                                            lines={lineCardsData.filter(c => c.floor.toLowerCase() === 'modhumoti')}
                                            theme="blue"
                                            onSelectCard={(card) => setSelectedDetailCard({ section: 'Sewing', floor: card.floor, line: card.line })}
                                        />

                                        {/* Ichamoti Floor Carousel */}
                                        <LineCoverflowCarousel
                                            floorName="Ichamoti"
                                            lines={lineCardsData.filter(c => c.floor.toLowerCase() === 'ichamoti')}
                                            theme="green"
                                            onSelectCard={(card) => setSelectedDetailCard({ section: 'Sewing', floor: card.floor, line: card.line })}
                                        />
                                    </div>
                                </Suspense>
                            </div>
                        )}

                        {/* 2. NON-SEWING SECTION PERFORMANCE SUMMARY CARD - FOREST GREEN DRILL-DOWN DESIGN */}
                        {selectedSectionFilter !== 'Sewing' && (
                            <div 
                                className="p-4 sm:p-5 bg-[#1b281f] rounded-2xl text-white shadow-md border border-[#2d4233] relative overflow-hidden space-y-3"
                            >
                                {(() => {
                                    const secStats = getSectionSummaryStats(selectedSectionFilter);
                                    return (
                                        <>
                                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 relative z-10">
                                                <div className="space-y-1">
                                                    <span className="text-[10px] uppercase font-black tracking-wider text-[#2ae092] bg-[#0e1e14]/80 border border-[#2ae092]/30 px-3 py-0.5 rounded-full inline-block">
                                                        SECTION PERFORMANCE SUMMARY
                                                    </span>
                                                    <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                                                        <Activity size={19} className="text-[#2ae092] shrink-0" />
                                                        {selectedSectionFilter} Quality Summary
                                                    </h3>
                                                </div>

                                                <div className="bg-[#28382d] border border-[#3b4d40] px-4 py-1.5 rounded-xl text-left sm:text-right shrink-0">
                                                    <span className="text-[9px] uppercase font-black tracking-wider text-emerald-300 block">OVERALL SCORE</span>
                                                    <span className="text-xl sm:text-2xl font-black text-white leading-none">{secStats.avgScore}%</span>
                                                </div>
                                            </div>

                                            <div className="border-t border-[#2e4033] my-2"></div>

                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 relative z-10">
                                                <div className="bg-[#28382d]/90 p-2.5 rounded-xl border border-[#3b4d40] col-span-1 sm:col-span-2">
                                                    <span className="text-[9px] text-emerald-200/80 font-black uppercase block mb-1.5 tracking-wide">PERFORMANCE (ACHIEVED / TARGET)</span>
                                                    <div className="flex items-center gap-3">
                                                        <div className="flex-1 h-3 border-2 border-[#3b4d40] rounded-full overflow-hidden bg-[#1b281f]">
                                                            <div className="h-full bg-[#2ae092] transition-all duration-500" style={{ width: `${secStats.totalTarget > 0 ? (secStats.totalAchieved / secStats.totalTarget) * 100 : 0}%` }}></div>
                                                        </div>
                                                        <span className="text-sm font-black text-white w-14 text-right">{secStats.totalAchieved} / {secStats.totalTarget}</span>
                                                    </div>
                                                </div>
                                                <div className="bg-[#28382d]/90 p-2.5 rounded-xl border border-[#3b4d40]">
                                                    <span className="text-[9px] text-rose-300/90 font-black uppercase block mb-0.5 tracking-wide">TOTAL "NO" POINTS</span>
                                                    <span className="text-sm font-black text-rose-300">{secStats.totalNo}</span>
                                                </div>
                                            </div>
                                        </>
                                    );
                                })()}
                            </div>
                        )}

                        {/* 3. SECTION CHECKLIST DETAILS */}
                        {selectedSectionFilter !== 'Sewing' && (() => {
                            const secConfig = activeChecklist[selectedSectionFilter];
                            const rawPoints = secConfig?.points || [];

                            // Gather checkpoint evaluation values from current audits
                            const matchingAudits = currentAuditsList.filter(a => a.section === selectedSectionFilter);
                            const pointValues: Record<string, { value: string; observation?: string; imageUrls?: string[] }> = {};

                            matchingAudits.forEach(audit => {
                                if (audit.data) {
                                    Object.entries(audit.data).forEach(([pId, valObj]: [string, any]) => {
                                        if (valObj) {
                                            pointValues[pId] = {
                                                value: valObj.value || 'NOT_CHECKED',
                                                observation: valObj.observation || '',
                                                imageUrls: valObj.imageUrls || []
                                            };
                                        }
                                    });
                                }
                            });

                            const sessionAudit = auditData[selectedSectionFilter] || {};

                            const allCheckpoints = rawPoints.map((pt: any) => {
                                const evalData = (pointValues[pt.id] || {}) as any;
                                return {
                                    id: pt.id,
                                    question: pt.question,
                                    value: evalData.value || 'NOT_CHECKED',
                                    observation: evalData.observation || '',
                                    imageUrls: evalData.imageUrls || []
                                };
                            });
                            return renderFilterableChecklist(allCheckpoints, `${selectedSectionFilter} Checklist Items`);
                })()}
            </div>
        )}
    </div>
</div>
); 
}

export default function App() {
  const [checklistState, setChecklistState] = useState<any>(() => loadChecklistData());
  const [isAuditActive, setIsAuditActive] = useState<boolean>(false);
  const [activeView, setActiveView] = useState(() => {
    const hash = window.location.hash.replace('#', '');
    return ['dashboard', 'audit', 'results', 'gallery', 'presentation'].includes(hash) ? hash : 'results';
  }); // 'dashboard' | 'audit' | 'results' | 'gallery' | 'presentation'

  // Cloud persistence listener for custom checklists across app updates
  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'app_config', 'custom_checklists'), (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        if (data && data.checklistState && typeof data.checklistState === 'object') {
          setChecklistState(data.checklistState);
          try {
            localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(data.checklistState));
          } catch (e) {
            console.error(e);
          }
        }
      } else {
        const initial = loadChecklistData();
        setDoc(doc(db, 'app_config', 'custom_checklists'), {
          checklistState: initial,
          updatedAt: new Date().toISOString()
        }).catch(console.error);
      }
    }, (err) => {
      console.error("Firestore custom checklists sync error:", err);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const handlePopState = (e: PopStateEvent) => {
      const hash = window.location.hash.replace('#', '');
      
      if (e.state && e.state.isAuditActive !== undefined) {
        setIsAuditActive(e.state.isAuditActive);
      } else {
        setIsAuditActive(false);
      }

      if (['dashboard', 'audit', 'results', 'gallery'].includes(hash)) {
        setActiveView(hash);
      } else if (e.state && e.state.view) {
        setActiveView(e.state.view);
      } else {
        setActiveView('audit');
      }
    };
    window.addEventListener('popstate', handlePopState);
    if (!window.location.hash) {
      window.history.replaceState({ view: activeView, isAuditActive }, '', `#${activeView}`);
    }
    return () => window.removeEventListener('popstate', handlePopState);
  }, [activeView, isAuditActive]);

  const handleNavigate = (view: string) => {
    setActiveView(view);
    setIsAuditActive(false);
    window.history.pushState({ view, isAuditActive: false }, '', `#${view}`);
  };

  const handleStartAudit = () => {
    setIsAuditActive(true);
    window.history.pushState({ view: 'audit', isAuditActive: true }, '', `#audit-active`);
  };
  const [currentSection, setCurrentSection] = useState('Sewing');
  const [selectedFloor, setSelectedFloor] = useState<string>('Modhumoti');
  const [selectedLine, setSelectedLine] = useState<string | null>('Mdmt-1');
  const [showSewingDetail, setShowSewingDetail] = useState<boolean>(false);
  const [auditData, setAuditData] = useState<Record<string, Record<string, any>>>({});
  const [date, setDate] = useState(getTodayDateString());

  // Auth State & Listener
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    let profileUnsub: (() => void) | null = null;
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      if (profileUnsub) {
        profileUnsub();
        profileUnsub = null;
      }
      setAuthUser(u);
      if (u) {
        // Fast path: load cached profile immediately to prevent blocking
        const cached = localStorage.getItem(`userProfile_${u.uid}`);
        if (cached) {
          try {
            setUserProfile(JSON.parse(cached));
          } catch (e) { console.error(e); }
        }
        setAuthLoading(false);

        // Async sync profile in background and update state
        syncUserProfile(u).then((syncedProfile) => {
          if (syncedProfile) {
            setUserProfile(syncedProfile);
            localStorage.setItem(`userProfile_${u.uid}`, JSON.stringify(syncedProfile));
          }
        }).catch((err) => console.error("Error syncing profile:", err));

        // Real-time listener for instant profile & role updates by Admin
        profileUnsub = onSnapshot(doc(db, 'users', u.uid), (snapshot) => {
          if (snapshot.exists()) {
            const profile = { uid: u.uid, ...snapshot.data() } as UserProfile;
            setUserProfile(profile);
            localStorage.setItem(`userProfile_${u.uid}`, JSON.stringify(profile));
          }
        }, (err) => console.error("Error listening to user profile:", err));
      } else {
        setUserProfile(null);
        setAuthLoading(false);
      }
    });
    return () => {
      unsubscribe();
      if (profileUnsub) profileUnsub();
    };
  }, []);

  // Mode for Daily Audit: false = Selection/Setup Page, true = Active Checklist
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  // MS Excel Multi-Select Filter States
  const [isFilterDropdownOpen, setIsFilterDropdownOpen] = useState<boolean>(false);
  const [excelStatusFilters, setExcelStatusFilters] = useState<string[]>(['Ok', 'Not Ok', 'N/A', 'NOT_CHECKED']);
  const [excelPhotoFilters, setExcelPhotoFilters] = useState<string[]>(['WITH_IMAGE', 'WITHOUT_IMAGE']);
  const [excelNoteFilters, setExcelNoteFilters] = useState<string[]>(['WITH_NOTE', 'WITHOUT_NOTE']);
  const [excelSearchQuery, setExcelSearchQuery] = useState<string>('');

  const toggleExcelStatus = (statusVal: string) => {
    setExcelStatusFilters(prev => 
      prev.includes(statusVal) ? prev.filter(s => s !== statusVal) : [...prev, statusVal]
    );
  };

  const toggleAllExcelStatus = () => {
    if (excelStatusFilters.length === 4) {
      setExcelStatusFilters([]);
    } else {
      setExcelStatusFilters(['Ok', 'Not Ok', 'N/A', 'NOT_CHECKED']);
    }
  };

  const toggleExcelPhoto = (photoVal: string) => {
    setExcelPhotoFilters(prev => 
      prev.includes(photoVal) ? prev.filter(p => p !== photoVal) : [...prev, photoVal]
    );
  };

  const toggleAllExcelPhoto = () => {
    if (excelPhotoFilters.length === 2) {
      setExcelPhotoFilters([]);
    } else {
      setExcelPhotoFilters(['WITH_IMAGE', 'WITHOUT_IMAGE']);
    }
  };

  const toggleExcelNote = (noteVal: string) => {
    setExcelNoteFilters(prev => 
      prev.includes(noteVal) ? prev.filter(n => n !== noteVal) : [...prev, noteVal]
    );
  };

  const toggleAllExcelNote = () => {
    if (excelNoteFilters.length === 2) {
      setExcelNoteFilters([]);
    } else {
      setExcelNoteFilters(['WITH_NOTE', 'WITHOUT_NOTE']);
    }
  };

  const resetAllExcelFilters = () => {
    setExcelStatusFilters(['Ok', 'Not Ok', 'N/A', 'NOT_CHECKED']);
    setExcelPhotoFilters(['WITH_IMAGE', 'WITHOUT_IMAGE']);
    setExcelNoteFilters(['WITH_NOTE', 'WITHOUT_NOTE']);
    setExcelSearchQuery('');
  };

  // Modals state for Adding, Editing, and Deleting checklist items
  const [isAddSectionModalOpen, setIsAddSectionModalOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [viewerState, setViewerState] = useState({ isOpen: false, images: [] as string[], index: 0 });
  const [addModalDefaultSection, setAddModalDefaultSection] = useState('Sewing');

  const [securityModalState, setSecurityModalState] = useState<{
    isOpen: boolean;
    actionType: 'edit' | 'delete';
    sectionKey: string;
    pointId: string;
    pointQuestion: string;
  }>({
    isOpen: false,
    actionType: 'edit',
    sectionKey: 'Sewing',
    pointId: '',
    pointQuestion: '',
  });

  const currentSectionData = checklistState[currentSection as keyof typeof checklistState] || { name: currentSection, points: [] };
  const isSewing = currentSection === 'Sewing';

  // Construct current unique key for storing audit values
  const currentKey = isSewing && selectedFloor && selectedLine
    ? `${currentSection}_${selectedFloor}_${selectedLine}`
    : currentSection;

  const currentLineAudit = auditData[currentKey] || {};

  // Handlers for Checklist CRUD
  const handleAddSection = (
    name: string,
    type: 'section' | 'subsection',
    parentSection?: string,
    floorsObj?: Record<string, string[]>,
    initialPoints?: string[]
  ) => {
    const secKey = name.trim();
    if (type === 'section') {
      if (checklistState[secKey]) {
        alert("Section already exists!");
        return;
      }

      const formattedPoints = (initialPoints || []).map((q, idx) => ({
        id: `${secKey.toLowerCase().replace(/\s+/g, '_')}_pt_${idx + 1}`,
        question: q,
        suggestions: ['Good condition', 'Needs replacement', 'Clean and calibrated']
      }));

      setChecklistState((prev: any) => {
        const updated = {
          ...prev,
          [secKey]: {
            id: secKey.toLowerCase().replace(/\s+/g, '_'),
            name: secKey,
            floors: floorsObj || undefined,
            points: formattedPoints
          }
        };
        try {
          localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(updated));
          setDoc(doc(db, 'app_config', 'custom_checklists'), {
            checklistState: updated,
            updatedAt: new Date().toISOString()
          }).catch(console.error);
        } catch (e) { console.error(e); }
        return updated;
      });
      setCurrentSection(secKey);
    } else if (type === 'subsection' && parentSection) {
      setChecklistState((prev: any) => {
        const parent = prev[parentSection];
        if (!parent) return prev;
        
        const floors = parent.floors || {};
        const updatedFloors = { ...floors };
        
        if (!updatedFloors['Main']) {
          updatedFloors['Main'] = [];
        }
        if (!updatedFloors['Main'].includes(secKey)) {
          updatedFloors['Main'].push(secKey);
        }

        const updated = {
          ...prev,
          [parentSection]: {
            ...parent,
            floors: updatedFloors
          }
        };
        try {
          localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(updated));
          setDoc(doc(db, 'app_config', 'custom_checklists'), {
            checklistState: updated,
            updatedAt: new Date().toISOString()
          }).catch(console.error);
        } catch (e) { console.error(e); }
        return updated;
      });
      setCurrentSection(parentSection);
    }
  };

  const handleDeleteSection = (secKey: string) => {
    if (userProfile?.role !== 'admin') {
      alert("Only System Administrators can delete department sections.");
      return;
    }
    setChecklistState((prev: any) => {
      const updated = { ...prev };
      delete updated[secKey];
      try {
        localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(updated));
        setDoc(doc(db, 'app_config', 'custom_checklists'), {
          checklistState: updated,
          updatedAt: new Date().toISOString()
        }).catch(console.error);
      } catch (e) {
        console.error("Failed to persist section deletion", e);
      }
      return updated;
    });

    if (currentSection === secKey) {
      const remaining = Object.keys(checklistState).filter(k => k !== secKey);
      if (remaining.length > 0) {
        setCurrentSection(remaining[0]);
      }
    }
  };

  const handleAddPoint = (secKey: string, question: string, suggestions: string[] = []) => {
    setChecklistState((prev: any) => {
      const sec = prev[secKey] || { id: secKey.toLowerCase(), name: secKey, points: [] };
      const newPoint = {
        id: `${sec.id || secKey}_custom_${Date.now()}`,
        question,
        suggestions,
      };
      const updated = {
        ...prev,
        [secKey]: {
          ...sec,
          points: [...sec.points, newPoint],
        },
      };
      try {
        localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(updated));
        setDoc(doc(db, 'app_config', 'custom_checklists'), {
          checklistState: updated,
          updatedAt: new Date().toISOString()
        }).catch(console.error);
      } catch (e) {
        console.error("Failed to persist custom checklist point", e);
      }
      return updated;
    });
  };

  const handleUpdatePointSuggestions = (sectionKey: string, pointId: string, suggestions: string[]) => {
    setChecklistState((prev: any) => {
      const sec = prev[sectionKey];
      if (!sec) return prev;
      const updatedPoints = sec.points.map((p: any) =>
        p.id === pointId ? { ...p, suggestions } : p
      );
      const updated = {
        ...prev,
        [sectionKey]: {
          ...sec,
          points: updatedPoints,
        },
      };
      try {
        localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(updated));
        setDoc(doc(db, 'app_config', 'custom_checklists'), {
          checklistState: updated,
          updatedAt: new Date().toISOString()
        }).catch(console.error);
      } catch (e) {
        console.error("Failed to persist updated point suggestions", e);
      }
      return updated;
    });
  };

  const handleEditPointConfirm = (newQuestionText?: string) => {
    if (!newQuestionText || !securityModalState.pointId) return;

    const { sectionKey, pointId } = securityModalState;
    setChecklistState((prev: any) => {
      const sec = prev[sectionKey];
      if (!sec) return prev;
      const updatedPoints = sec.points.map((p: any) =>
        p.id === pointId ? { ...p, question: newQuestionText } : p
      );
      const updated = {
        ...prev,
        [sectionKey]: {
          ...sec,
          points: updatedPoints,
        },
      };
      try {
        localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(updated));
        setDoc(doc(db, 'app_config', 'custom_checklists'), {
          checklistState: updated,
          updatedAt: new Date().toISOString()
        }).catch(console.error);
      } catch (e) {
        console.error("Failed to persist edited checklist point", e);
      }
      return updated;
    });
  };

  const handleDeletePointConfirm = () => {
    const { sectionKey, pointId } = securityModalState;
    if (!pointId) return;

    setChecklistState((prev: any) => {
      const sec = prev[sectionKey];
      if (!sec) return prev;
      const updatedPoints = sec.points.filter((p: any) => p.id !== pointId);
      const updated = {
        ...prev,
        [sectionKey]: {
          ...sec,
          points: updatedPoints,
        },
      };
      try {
        localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(updated));
        setDoc(doc(db, 'app_config', 'custom_checklists'), {
          checklistState: updated,
          updatedAt: new Date().toISOString()
        }).catch(console.error);
      } catch (e) {
        console.error("Failed to persist deleted checklist point", e);
      }
      return updated;
    });
  };

  useEffect(() => {
    if (isSewing && selectedFloor && (!selectedLine || !(currentSectionData as any).floors?.[selectedFloor]?.includes(selectedLine))) {
        const defaultLine = (currentSectionData as any).floors?.[selectedFloor]?.[0] || null;
        setSelectedLine(defaultLine);
    }
  }, [selectedFloor, isSewing, currentSectionData, selectedLine]);

  // Load audit data for the selected date
  useEffect(() => {
    const q = query(collection(db, 'audits'), where('date', '==', date));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const loadedData: Record<string, Record<string, any>> = {};
      snapshot.docs.forEach((doc) => {
        const raw = doc.data();
        const norm = normalizeAuditDoc(raw, doc.id);
        const k = norm.floor && norm.line 
          ? `${norm.section}_${norm.floor}_${norm.line}`
          : norm.section;
        if (norm.data) {
          loadedData[k] = norm.data;
        }
      });
      setAuditData(loadedData);
    }, (err) => {
      console.error("Error loading date audit:", err);
    });
    return () => unsubscribe();
  }, [date]);

  // Active Co-Auditor Presence & Conflict Notification State
  const [activeCoAuditors, setActiveCoAuditors] = useState<ActiveAuditor[]>([]);
  const [acknowledgedConflictKey, setAcknowledgedConflictKey] = useState<string | null>(null);
  const [isConflictModalOpen, setIsConflictModalOpen] = useState<boolean>(false);

  useEffect(() => {
    if (!authUser || !isAuditActive) {
      setActiveCoAuditors([]);
      setIsConflictModalOpen(false);
      return;
    }

    const presenceId = `${date}_${currentKey}_${authUser.uid}`;
    const userDisplayName = userProfile?.displayName || authUser.displayName || authUser.email?.split('@')[0] || 'Auditor';
    const userEmailAddr = authUser.email || userProfile?.email || 'Unknown Email';

    const sendHeartbeat = () => {
      setDoc(doc(db, 'active_audits', presenceId), {
        userId: authUser.uid,
        userName: userDisplayName,
        userEmail: userEmailAddr,
        section: currentSection,
        floor: isSewing ? selectedFloor : null,
        line: isSewing ? selectedLine : null,
        date: date,
        currentKey: currentKey,
        lastActive: new Date().toISOString()
      }, { merge: true }).catch(console.error);
    };

    sendHeartbeat();
    const heartbeatTimer = setInterval(sendHeartbeat, 10000);

    const q = query(
      collection(db, 'active_audits'),
      where('date', '==', date),
      where('currentKey', '==', currentKey)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const now = Date.now();
      const otherAuditors: ActiveAuditor[] = [];

      snapshot.docs.forEach((docSnap) => {
        const data = docSnap.data();
        if (data.userId !== authUser.uid && data.lastActive) {
          const lastActiveTime = new Date(data.lastActive).getTime();
          if (now - lastActiveTime < 60000) {
            otherAuditors.push({
              userId: data.userId,
              userName: data.userName || 'Auditor',
              userEmail: data.userEmail || '',
              section: data.section,
              floor: data.floor,
              line: data.line,
              lastActive: data.lastActive
            });
          }
        }
      });

      setActiveCoAuditors(otherAuditors);

      if (otherAuditors.length > 0 && acknowledgedConflictKey !== currentKey) {
        setIsConflictModalOpen(true);
      }
    }, (err) => {
      console.error("Error listening to active auditors:", err);
    });

    return () => {
      clearInterval(heartbeatTimer);
      unsubscribe();
      deleteDoc(doc(db, 'active_audits', presenceId)).catch(console.error);
    };
  }, [authUser, userProfile, isAuditActive, date, currentKey, currentSection, selectedFloor, selectedLine, isSewing, acknowledgedConflictKey]);

  const handleUpdate = (pointId: string, updatedData: any) => {
    const updatedLineData = {
      ...(auditData[currentKey] || {}),
      [pointId]: updatedData,
    };

    setAuditData((prev) => ({
      ...prev,
      [currentKey]: updatedLineData,
    }));

    // Auto-save live checkpoint draft directly to Firestore so all members see updates in real time
    const docId = `${date}_${currentSection}${isSewing ? `_${selectedFloor}_${selectedLine || 'all'}` : ''}`;
    saveAudit(date, docId, {
      date,
      section: currentSection,
      floor: isSewing ? selectedFloor : null,
      line: isSewing ? selectedLine : null,
      data: updatedLineData,
      updatedAt: new Date().toISOString(),
      lastUpdatedBy: userProfile?.displayName || authUser?.displayName || 'Auditor'
    }).catch(err => console.error("Error auto-syncing audit checkpoint:", err));
  };

  const currentSectionPoints = currentSectionData.points;
  const totalPoints = currentSectionPoints.length;
  const noCount = currentSectionPoints.filter((p: any) => (currentLineAudit[p.id]?.value === 'No' || currentLineAudit[p.id]?.value === 'Not Ok')).length;
  const okCount = currentSectionPoints.filter((p: any) => (currentLineAudit[p.id]?.value === 'Yes' || currentLineAudit[p.id]?.value === 'Ok')).length;
  const achievedPoints = Math.max(0, totalPoints - noCount);
  const percentage = totalPoints > 0 ? Math.round((achievedPoints / totalPoints) * 100) : 0;

  // Function to calculate stats for a specific line
  const getLineStats = (floorName: string, lineName: string) => {
    const k = `${currentSection}_${floorName}_${lineName}`;
    const lineData = auditData[k] || {};
    const target = totalPoints;
    
    const lineNoCount = currentSectionPoints.filter((p: any) => (lineData[p.id]?.value === 'No' || lineData[p.id]?.value === 'Not Ok')).length;
    const achieved = Math.max(0, target - lineNoCount);
    const score = target > 0 ? Math.round((achieved / target) * 100) : 0;
    return { target, achieved, score, noCount: lineNoCount };
  };

  // Helper to calculate total stats for a specific floor (all lines in that floor)
  const getFloorStats = (floorName: string) => {
    const lines = (currentSectionData as any).floors?.[floorName] || [];
    if (lines.length === 0) return { totalTarget: 0, totalAchieved: 0, avgScore: 0, lineCount: 0 };
    let totalTarget = 0;
    let totalAchieved = 0;
    const auditedScores: number[] = [];
    lines.forEach((l: string) => {
      const st = getLineStats(floorName, l);
      totalTarget += st.target;
      totalAchieved += st.achieved;
      if (st.achieved > 0 || st.noCount > 0) {
        auditedScores.push(st.score);
      }
    });
    const avgScore = auditedScores.length > 0 ? Math.round(auditedScores.reduce((a, b) => a + b, 0) / auditedScores.length) : 0;
    return { totalTarget, totalAchieved, avgScore, lineCount: lines.length };
  };

  // Helper to calculate average score for a specific floor (all lines in that floor)
  const getFloorAverageScore = (floorName: string) => {
    return getFloorStats(floorName).avgScore;
  };

  // Helper to calculate total stats across ALL floors and ALL lines for Sewing
  const getTotalBothFloorsStats = () => {
    const floorsObj = (currentSectionData as any).floors || {};
    let totalTarget = 0;
    let totalAchieved = 0;
    let totalLinesCount = 0;
    const auditedScores: number[] = [];

    Object.keys(floorsObj).forEach((fName) => {
      const lines = floorsObj[fName] || [];
      lines.forEach((lName: string) => {
        totalLinesCount++;
        const st = getLineStats(fName, lName);
        totalTarget += st.target;
        totalAchieved += st.achieved;
        if (st.achieved > 0 || st.noCount > 0) {
          auditedScores.push(st.score);
        }
      });
    });

    const avgScore = auditedScores.length > 0 ? Math.round(auditedScores.reduce((a, b) => a + b, 0) / auditedScores.length) : 0;

    return { totalTarget, totalAchieved, avgScore, totalLinesCount };
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    setSubmitSuccess(false);
    try {
        const submissionData = {
            date,
            section: currentSection,
            floor: isSewing ? selectedFloor : null,
            line: isSewing ? selectedLine : null,
            target: totalPoints,
            achieved: achievedPoints,
            score: percentage,
            data: currentLineAudit,
            timestamp: new Date().toISOString(),
            submittedBy: userProfile?.displayName || authUser?.displayName || 'Auditor',
            submitted: true
        };
        
        const docId = `${date}_${currentSection}${isSewing ? `_${selectedFloor}_${selectedLine || 'all'}` : ''}`;
        await saveAudit(date, docId, submissionData);

        // Add real-time system notification for all members
        try {
          await addDoc(collection(db, 'notifications'), {
            type: 'audit',
            text: `${userProfile?.displayName || authUser?.displayName || 'An auditor'} submitted a ${currentSection}${selectedFloor ? ` (${selectedFloor})` : ''} audit`,
            senderId: authUser?.uid || 'system',
            createdAt: new Date().toISOString()
          });
        } catch (e) {
          console.error("Failed to post audit notification:", e);
        }

        setSubmitSuccess(true);
        setTimeout(() => setSubmitSuccess(false), 2000);
    } catch (e) {
        console.error("Audit submission error:", e);
        alert('Failed to submit audit to server! Please check internet connection.');
    } finally {
        setIsSubmitting(false);
    }
  };


  const isVisitor = userProfile?.role === 'viewer';
  const isAuditor = userProfile?.role === 'auditor';
  const isAdmin = userProfile?.role === 'admin';

  // Visitor/Member cannot access Daily Audit or Presentation Folder
  const canAccessAudit = isAdmin || isAuditor;
  const canAccessPresentation = isAdmin || (userProfile?.hasPresentationAccess === true && !isVisitor && !isAuditor);

  // Auto-redirect if user lands on an unauthorized view for their role
  useEffect(() => {
    if (userProfile) {
      if (isVisitor && (activeView === 'audit' || activeView === 'presentation')) {
        setActiveView('results');
        window.history.replaceState({ view: 'results', isAuditActive: false }, '', '#results');
      } else if (isAuditor && activeView === 'presentation') {
        setActiveView('results');
        window.history.replaceState({ view: 'results', isAuditActive: false }, '', '#results');
      }
    }
  }, [userProfile, isVisitor, isAuditor, activeView]);

  const navItems = [
    { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard },
    ...(canAccessAudit ? [{ id: 'audit', name: 'Daily Audit', icon: ClipboardList }] : []),
    { id: 'results', name: 'Quality Results & Analytics', icon: BarChart },
    { id: 'gallery', name: 'Findings Gallery', icon: Images },
    ...(canAccessPresentation ? [{ id: 'presentation', name: 'Presentation Folder', icon: Presentation }] : []),
  ];

  const formattedHeaderDate = new Date(date).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#eae5d9] flex flex-col items-center justify-center space-y-4">
        <div className="w-12 h-12 border-4 border-[#3c4e3f] border-t-transparent rounded-full animate-spin"></div>
        <p className="text-[#3c4e3f] font-black text-sm uppercase tracking-widest">Loading Quality System...</p>
      </div>
    );
  }

  if (!authUser) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-[#faf8f5] flex items-center justify-center font-bold text-[#687769]">Loading...</div>}>
        <AuthPage />
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f1ea] text-[#222a23] flex flex-col lg:flex-row font-sans antialiased relative pb-20 lg:pb-0">
      {/* 1. Desktop Sidebar (hidden on mobile/tablet screens < lg) */}
      <div className="hidden lg:flex w-64 bg-[#eae5d9] border-r border-[#ded7c8] p-5 flex-col h-screen sticky top-0 z-40 shrink-0 shadow-xs">
        {/* Brand Header */}
        <div className="mb-6 bg-white/70 p-3.5 rounded-2xl border border-[#ded7c8] shadow-2xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <AppLogo size="sm" variant="dark" />
            {authUser && (
                <div className="flex items-center gap-1">
                    <ChatBadge currentUserId={authUser.uid} onOpenChat={() => setIsChatOpen(true)} />
                    <NotificationBell currentUserId={authUser.uid} onClick={() => setIsNotificationsOpen(true)} />
                </div>
            )}
          </div>

          {/* Firebase User Auth Card Button */}
          <button
            type="button"
            onClick={() => setIsAccountModalOpen(true)}
            className="w-full flex items-center justify-between p-2 bg-[#f2eee5] hover:bg-[#ded7c8] border border-[#ded7c8] rounded-xl transition cursor-pointer text-left"
            title="Manage Login / Sign Up Account"
          >
            <div className="flex items-center gap-2 min-w-0">
              {authUser?.photoURL ? (
                <img src={authUser.photoURL} alt="Avatar" className="w-6 h-6 rounded-full border border-[#3c4e3f] object-cover" />
              ) : (
                <div className="w-6 h-6 rounded-full bg-[#3c4e3f] text-white text-[10px] font-black flex items-center justify-center shrink-0">
                  {authUser ? (authUser.displayName || authUser.email || 'U')[0].toUpperCase() : <UserIcon size={12} />}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-[11px] font-black text-[#222a23] truncate leading-tight">
                  {authUser ? (authUser.displayName || authUser.email) : 'Sign In / Register'}
                </p>
                <p className="text-[9px] font-bold text-emerald-700 leading-tight">
                  {authUser ? 'Firebase User' : 'Firebase Cloud'}
                </p>
              </div>
            </div>
            <ShieldCheck size={14} className="text-[#3c4e3f] shrink-0" />
          </button>

          <div className="pt-2 border-t border-[#ded7c8]/60 flex items-center justify-between text-[10px] font-bold text-[#5c6f5e]">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              Live System
            </span>
            <span className="bg-[#eae5d9] px-2 py-0.5 rounded-md text-[#3c4e3f]">v2.4</span>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="space-y-2 flex-1">
          <p className="text-[10px] font-black text-[#687769] uppercase tracking-widest px-1 mb-1">Navigation Bar</p>
          {navItems.map(item => {
            const isActive = activeView === item.id;
            return (
              <button 
                key={item.id} 
                onClick={() => {
                  handleNavigate(item.id);
                  if (item.id === 'audit') {
                    setIsAuditActive(false);
                    setShowSewingDetail(false);
                  }
                }} 
                className={`w-full text-left p-3 rounded-2xl flex items-center justify-between font-bold text-sm transition group relative cursor-pointer ${
                  isActive 
                    ? 'bg-[#3c4e3f] text-white shadow-xs ring-2 ring-[#3c4e3f]/20' 
                    : 'text-[#38453a] hover:bg-[#dfd8c9] hover:text-[#222a23]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`p-1.5 rounded-xl transition ${
                    isActive ? 'bg-white/15 text-white' : 'bg-[#ded7c8]/60 text-[#3c4e3f] group-hover:bg-[#ded7c8]'
                  }`}>
                    <item.icon size={17} />
                  </div>
                  <span>{item.name}</span>
                </div>
                {isActive && (
                  <span className="w-1.5 h-4 bg-emerald-400 rounded-full"></span>
                )}
              </button>
            );
          })}
        </nav>


      </div>

      {/* 2. Mobile & Tablet Sticky Top App Bar (visible on < lg) */}
      <div className="lg:hidden sticky top-0 z-40 bg-[#eae5d9]/95 backdrop-blur-md border-b border-[#ded7c8] px-4 py-2 flex items-center justify-between shadow-2xs">
        <div className="flex items-center gap-2 min-w-0">
          <AppLogo size="sm" variant="dark" />
        </div>

        <div className="flex items-center gap-1 sm:gap-2">
          {authUser && <ChatBadge currentUserId={authUser.uid} onOpenChat={() => setIsChatOpen(true)} />}
          {authUser && <NotificationBell currentUserId={authUser.uid} onClick={() => setIsNotificationsOpen(true)} />}
          {/* Account Login Button */}
          <button
            type="button"
            onClick={() => setIsAccountModalOpen(true)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-[#faf8f5] hover:bg-white text-[#222a23] rounded-xl border border-[#ded7c8] shadow-2xs active:scale-95 transition cursor-pointer text-xs font-extrabold"
          >
            <UserIcon size={15} className="text-[#3c4e3f]" />
            <span className="hidden sm:inline">{authUser ? 'Account' : 'Login'}</span>
          </button>
        </div>
      </div>


      {/* 4. Bottom Sticky Mobile Navigation Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#faf8f5]/95 backdrop-blur-md border-t border-[#ded7c8] px-2 py-1.5 flex justify-around shadow-lg">
        {navItems.map(item => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                handleNavigate(item.id);
                if (item.id === 'audit') {
                  setIsAuditActive(false);
                  setShowSewingDetail(false);
                }
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`flex flex-col items-center justify-center py-1.5 px-2 rounded-2xl min-w-[64px] transition-all duration-200 cursor-pointer ${
                isActive
                  ? 'bg-[#3c4e3f] text-white shadow-xs font-extrabold'
                  : 'text-[#5c6f5e] hover:text-[#222a23] font-bold'
              }`}
            >
              <item.icon size={19} className={isActive ? 'text-emerald-300' : 'text-[#5c6f5e]'} />
              <span className="text-[10px] mt-0.5 tracking-tight truncate max-w-[68px]">
                {item.id === 'results' ? 'Analytics' : item.id === 'gallery' ? 'Gallery' : item.name}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Area */}
      <div className="flex-1 min-w-0 pb-20 lg:pb-8">
        {activeView === 'audit' && (
            <>
                {/* MODE 1: DAILY AUDIT SETUP & SELECTION SCREEN */}
                {!isAuditActive ? (
                  <div className="max-w-4xl mx-auto p-3 sm:p-6 space-y-3.5 sm:space-y-5">
                    {/* Header Greeting */}
                    <div>
                      <p className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-widest text-[#687769] mb-0.5">
                        {formattedHeaderDate}
                      </p>
                      <h2 className="text-xl sm:text-3xl font-black text-[#222a23] flex items-center gap-1.5 sm:gap-2">
                        QMS Audit Selection 
                        <span className="text-[#3c4e3f]">✳</span>
                      </h2>
                    </div>

                    {/* Date Selector Card with Day Ribbon */}
                    <DateRibbon selectedDate={date} onSelectDate={(d) => setDate(d)} />

                    {/* Animated Transition Between Department Section Selection & Sewing Floor & Line */}
                    <AnimatePresence mode="wait">
                      {!isSewing || !showSewingDetail ? (
                        /* VIEW 1: SELECT DEPARTMENT SECTION */
                        <motion.div 
                          key="department-section-card"
                          initial={{ opacity: 0, x: -30 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -30 }}
                          transition={{ duration: 0.25, ease: "easeInOut" }}
                          className="bg-[#faf8f5] p-3.5 sm:p-6 rounded-2xl border border-[#ded7c8] shadow-xs space-y-3 sm:space-y-4">
                          <div className="flex justify-between items-center mb-1">
                            <label className="text-[11px] sm:text-xs font-extrabold text-[#222a23] uppercase tracking-wider flex items-center gap-1.5">
                              <Layers size={15} className="text-[#3c4e3f]" /> Select Department Section:
                            </label>
                            <span className="text-[10px] sm:text-xs font-bold text-[#687769] bg-[#eae5d9] px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full">
                              {Object.keys(checklistState).length} Sections
                            </span>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
                            {sortSections(Object.keys(checklistState)).map((sec) => {
                              const isSelected = currentSection === sec;
                              const pointsCount = checklistState[sec]?.points?.length || 0;
                              return (
                                <button
                                  key={sec}
                                  type="button"
                                  onClick={() => {
                                    if (userProfile?.role === 'viewer') {
                                      alert("Viewer accounts cannot start or submit audits.");
                                      return;
                                    }
                                    setCurrentSection(sec);
                                    
                                    const secData = checklistState[sec];
                                    const hasFloors = secData?.floors && Object.keys(secData.floors).length > 0;
                                    
                                    if (hasFloors) {
                                      const sortedFloors = sortFloors(Object.keys(secData.floors));
                                      const firstFloor = sortedFloors[0] || 'Modhumoti';
                                      const firstLine = secData.floors[firstFloor]?.[0] || null;
                                      setSelectedFloor(firstFloor);
                                      setSelectedLine(firstLine);
                                      setShowSewingDetail(true);
                                    } else {
                                      setSelectedFloor('Modhumoti');
                                      setSelectedLine(null);
                                      setShowSewingDetail(false);
                                      handleStartAudit();
                                    }
                                  }}
                                  className={`p-2.5 sm:p-3.5 rounded-xl border text-left transition flex flex-col justify-between min-h-[68px] sm:h-20 cursor-pointer ${
                                    isSelected
                                      ? 'bg-[#3c4e3f] text-white border-[#3c4e3f] shadow-xs ring-2 ring-[#3c4e3f]/20'
                                      : 'bg-white border-[#ded7c8] text-[#222a23] hover:bg-[#eae5d9]'
                                  }`}
                                >
                                  <div className="flex items-center justify-between">
                                    <span className="font-extrabold text-xs sm:text-sm truncate">{sec}</span>
                                    {(checklistState[sec]?.floors && Object.keys(checklistState[sec].floors).length > 0) && (
                                      <ChevronRight size={14} className={isSelected ? 'text-amber-200' : 'text-[#687769]'} />
                                    )}
                                  </div>
                                  <span className={`text-[10px] sm:text-xs font-semibold ${isSelected ? 'text-amber-200' : 'text-[#687769]'}`}>
                                    {pointsCount} Checkpoints
                                  </span>
                                </button>
                              );
                            })}
                            
                            <button
                              type="button"
                              onClick={() => {
                                if (userProfile?.role === 'viewer') {
                                  alert("Viewer accounts cannot modify structure.");
                                  return;
                                }
                                setIsAddSectionModalOpen(true);
                              }}
                              className="p-2.5 sm:p-3.5 rounded-xl border border-dashed border-[#ded7c8] hover:border-[#107c41] hover:bg-white text-[#687769] hover:text-[#107c41] text-left transition flex flex-col justify-center items-center min-h-[68px] sm:h-20 cursor-pointer"
                            >
                              <span className="font-extrabold text-xs sm:text-sm truncate">+ Add Section</span>
                            </button>
                          </div>
                        </motion.div>
                      ) : (
                        /* VIEW 2: SEWING FLOOR & LINE SELECTION (REPLACES DEPARTMENT SECTION ON CLICK) */
                        <motion.div
                          key="sewing-floor-line-card"
                          initial={{ opacity: 0, x: 40 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 40 }}
                          transition={{ duration: 0.25, ease: "easeInOut" }}
                          className="w-full bg-[#faf8f5] p-3.5 sm:p-6 rounded-2xl border border-[#ded7c8] shadow-xs space-y-3 sm:space-y-4"
                        >
                          <div className="flex justify-between items-center border-b border-[#ded7c8]/80 pb-2.5 flex-wrap gap-2">
                            <div className="flex items-center gap-2 sm:gap-3">
                              {/* Go Back Icon Button */}
                              <button
                                type="button"
                                onClick={() => setShowSewingDetail(false)}
                                className="bg-[#eae5d9] hover:bg-[#ded7c8] text-[#222a23] px-2.5 py-1 sm:px-3.5 sm:py-1.5 rounded-xl transition flex items-center gap-1 text-[11px] sm:text-xs font-black shadow-2xs border border-[#ded7c8] cursor-pointer"
                                title="Go Back to Department Sections"
                              >
                                <ArrowLeft size={14} className="text-[#3c4e3f]" />
                                <span>Go Back</span>
                              </button>
                              <div>
                                <h3 className="text-xs sm:text-base font-black text-[#222a23] flex items-center gap-1">
                                  <Building2 size={15} className="text-[#3c4e3f]" /> Sewing Floor & Line
                                </h3>
                                <p className="text-[10px] sm:text-[11px] font-semibold text-[#687769]">
                                  Select floor & line to start audit
                                </p>
                              </div>
                            </div>

                            <span className="text-[10px] sm:text-xs font-extrabold bg-[#3c4e3f] text-white px-2.5 py-1 rounded-full shadow-2xs">
                              Sewing • {selectedFloor} ({selectedLine})
                            </span>
                          </div>

                          {/* Sewing Multi-Level Scoring Summary Banner */}
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3 p-2.5 sm:p-3.5 bg-[#eae5d9]/60 rounded-xl border border-[#ded7c8]">
                            <div className="p-2 sm:p-2.5 bg-white rounded-lg border border-[#ded7c8] shadow-2xs">
                              <span className="text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-[#687769] block truncate">
                                Line ({selectedLine || 'Select'}) Score:
                              </span>
                              <p className="text-sm sm:text-base font-black text-[#3c4e3f] mt-0.5">
                                {selectedLine ? `${getLineStats(selectedFloor, selectedLine).score}%` : 'N/A'}
                                <span className="text-[10px] sm:text-xs font-semibold text-gray-500 ml-1">
                                  ({getLineStats(selectedFloor, selectedLine || '').achieved}/{getLineStats(selectedFloor, selectedLine || '').target})
                                </span>
                              </p>
                            </div>

                            <div className="p-2 sm:p-2.5 bg-white rounded-lg border border-[#ded7c8] shadow-2xs">
                              <span className="text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-[#687769] block truncate">
                                {selectedFloor} Floor Avg:
                              </span>
                              <p className="text-sm sm:text-base font-black text-amber-700 mt-0.5">
                                {getFloorAverageScore(selectedFloor)}%
                                <span className="text-[10px] sm:text-xs font-semibold text-gray-500 ml-1">
                                  ({getFloorStats(selectedFloor).totalAchieved}/{getFloorStats(selectedFloor).totalTarget})
                                </span>
                              </p>
                            </div>

                            <div className="p-2 sm:p-2.5 bg-white rounded-lg border border-[#ded7c8] shadow-2xs col-span-2 sm:col-span-1">
                              <span className="text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-[#687769] block truncate">
                                All Floors Avg:
                              </span>
                              <p className="text-sm sm:text-base font-black text-emerald-800 mt-0.5">
                                {getTotalBothFloorsStats().avgScore}%
                                <span className="text-[10px] sm:text-xs font-semibold text-gray-500 ml-1">
                                  ({getTotalBothFloorsStats().totalAchieved}/{getTotalBothFloorsStats().totalTarget})
                                </span>
                              </p>
                            </div>
                          </div>

                          {/* Floor Pills */}
                          <div className="space-y-1">
                            <span className="text-[11px] sm:text-xs font-extrabold text-[#687769] uppercase tracking-wider block">
                              Select Floor:
                            </span>
                            <div className="flex gap-1.5 sm:gap-2 flex-wrap">
                              {sortFloors(Object.keys((currentSectionData as any).floors || {})).map((f: string) => (
                                <button
                                  key={f}
                                  type="button"
                                  onClick={() => {
                                    setSelectedFloor(f);
                                    const firstLine = (currentSectionData as any).floors?.[f]?.[0] || null;
                                    setSelectedLine(firstLine);
                                  }}
                                  className={`px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl text-[11px] sm:text-xs font-extrabold transition cursor-pointer ${
                                    selectedFloor === f
                                      ? 'bg-[#3c4e3f] text-white shadow-xs ring-2 ring-[#3c4e3f]/30'
                                      : 'bg-[#eae5d9] text-[#38453a] hover:bg-[#ded7c8]'
                                  }`}
                                >
                                  {f} Floor
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Line Selection Cards */}
                          <div className="space-y-1 pt-0.5">
                            <span className="text-[11px] sm:text-xs font-extrabold text-[#687769] uppercase tracking-wider block">
                              Select Sewing Line:
                            </span>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5">
                              {(currentSectionData as any).floors?.[selectedFloor]?.map((l: string) => {
                                const stats = getLineStats(selectedFloor, l);
                                const isSelected = selectedLine === l;
                                return (
                                  <button
                                    key={l}
                                    type="button"
                                    onClick={() => {
                                      if (userProfile?.role === 'viewer') {
                                        alert("Viewer accounts cannot start or submit audits.");
                                        return;
                                      }
                                      setSelectedLine(l);
                                      handleStartAudit();
                                    }}
                                    className={`p-2.5 sm:p-3.5 rounded-xl border text-center transition cursor-pointer hover:scale-[1.02] active:scale-[0.98] ${
                                      isSelected
                                        ? 'bg-[#3c4e3f] text-white border-[#3c4e3f] shadow-2xs ring-2 ring-[#5c6f5e]'
                                        : 'bg-white border-[#ded7c8] text-[#222a23] hover:bg-[#eae5d9]'
                                    }`}
                                  >
                                    <p className="font-black text-xs sm:text-sm flex items-center justify-center gap-0.5">
                                      {l} <ChevronRight size={13} className={isSelected ? 'text-amber-200' : 'text-[#687769]'} />
                                    </p>
                                    <p className={`text-[10px] sm:text-xs font-bold mt-0.5 ${isSelected ? 'text-amber-200' : 'text-[#687769]'}`}>
                                      {stats.achieved}/{stats.target} ({stats.score}%)
                                    </p>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ) : (
                  /* MODE 2: ACTIVE CHECKLIST VIEW WITH COMPACT HEADER & SELECTORS */
                  <>
                    <div className="bg-[#faf8f5] border-b border-[#ded7c8] p-2.5 sm:p-3.5 sticky top-0 z-30 shadow-2xs">
                      <div className="max-w-3xl mx-auto">
                        {/* Header Row: Left Menu/Back Button + Title, Right Bell Notification */}
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => window.history.back()}
                              className="p-1.5 sm:p-2 bg-white hover:bg-gray-50 text-[#222a23] rounded-xl border border-[#ded7c8] shadow-2xs transition active:scale-95 cursor-pointer shrink-0"
                              title="Back / Change Selection"
                            >
                              <ArrowLeft size={18} />
                            </button>
                            <div>
                              <h2 className="text-base sm:text-xl font-black text-[#1e2a1f] leading-tight flex items-center gap-1.5">
                                {currentSection} Audit
                              </h2>
                              <p className="text-[10px] sm:text-xs font-extrabold text-emerald-700 flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span> Daily Audit
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="bg-[#faf8f5] border-b border-[#ded7c8] p-2.5 sm:p-3.5">
                      <div className="max-w-3xl mx-auto space-y-2.5">
                        {/* Live Co-Auditing Banner */}
                        {activeCoAuditors.length > 0 && (
                          <div className="bg-amber-500/10 border-2 border-amber-500/50 p-3 rounded-2xl flex items-center justify-between text-amber-900 shadow-2xs animate-pulse">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping shrink-0"></span>
                              <span className="text-xs font-black truncate">
                                👥 Live Co-Auditing: {activeCoAuditors.map(a => `${a.userName} (${a.userEmail})`).join(', ')} is also auditing this line!
                              </span>
                            </div>
                            <span className="text-[10px] font-extrabold bg-amber-500 text-white px-2 py-0.5 rounded-full shrink-0">
                              Shared Real-Time Data
                            </span>
                          </div>
                        )}

                        {/* Floor & Line Selector Cards Row */}
                        {isSewing && (
                          <div className="grid grid-cols-2 gap-2">
                            {/* Floor Dropdown */}
                            <div className="flex items-center gap-1.5 bg-white border border-[#ded7c8] px-2.5 py-1.5 rounded-2xl shadow-2xs">
                              <Building2 size={15} className="text-[#3c4e3f] shrink-0" />
                              <div className="min-w-0 flex-1">
                                <span className="text-[8px] sm:text-[9px] font-extrabold uppercase text-[#687769] block leading-none">Floor:</span>
                                <select
                                  value={selectedFloor}
                                  onChange={(e) => {
                                    const f = e.target.value;
                                    setSelectedFloor(f);
                                    const firstLine = (currentSectionData as any).floors?.[f]?.[0] || null;
                                    setSelectedLine(firstLine);
                                  }}
                                  className="bg-transparent text-xs sm:text-sm font-black text-[#222a23] focus:outline-none w-full truncate cursor-pointer pr-1"
                                >
                                  {Object.keys((currentSectionData as any).floors || {}).map((f: string) => (
                                    <option key={f} value={f} className="font-bold text-gray-900">
                                      {f} Floor
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>

                            {/* Line Dropdown with Live Score */}
                            <div className="flex items-center gap-1.5 bg-white border border-[#ded7c8] px-2.5 py-1.5 rounded-2xl shadow-2xs">
                              <ListFilter size={15} className="text-[#3c4e3f] shrink-0" />
                              <div className="min-w-0 flex-1">
                                <span className="text-[8px] sm:text-[9px] font-extrabold uppercase text-[#687769] block leading-none">Line:</span>
                                <select
                                  value={selectedLine || ''}
                                  onChange={(e) => setSelectedLine(e.target.value)}
                                  className="bg-transparent text-xs sm:text-sm font-black text-[#3c4e3f] focus:outline-none w-full truncate cursor-pointer pr-1"
                                >
                                  {(currentSectionData as any).floors?.[selectedFloor]?.map((l: string) => {
                                    const stats = getLineStats(selectedFloor, l);
                                    return (
                                      <option key={l} value={l} className="font-bold text-gray-900">
                                        {l} ({stats.achieved}/{stats.target} - {stats.score}%)
                                      </option>
                                    );
                                  })}
                                </select>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* 3 Metric Score KPI Cards */}
                        <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5 pt-0.5">
                          <ScoreKpiCard
                            value={percentage}
                            achieved={achievedPoints}
                            total={totalPoints}
                            label="LINE SCORE"
                            color="blue"
                          />
                          {isSewing ? (
                            <>
                              <ScoreKpiCard
                                value={getFloorAverageScore(selectedFloor)}
                                achieved={getFloorStats(selectedFloor).totalAchieved}
                                total={getFloorStats(selectedFloor).totalTarget}
                                label="FLOOR AVG"
                                color="amber"
                              />
                              <ScoreKpiCard
                                value={getTotalBothFloorsStats().avgScore}
                                achieved={getTotalBothFloorsStats().totalAchieved}
                                total={getTotalBothFloorsStats().totalTarget}
                                label="FACTORY AVG"
                                color="emerald"
                              />
                            </>
                          ) : (
                            <>
                              <ScoreKpiCard
                                value={percentage}
                                achieved={achievedPoints}
                                total={totalPoints}
                                label="SECTION AVG"
                                color="amber"
                              />
                              <ScoreKpiCard
                                value={percentage}
                                achieved={achievedPoints}
                                total={totalPoints}
                                label="FACTORY AVG"
                                color="emerald"
                              />
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Checklist Questions List */}
                    <div className="max-w-3xl mx-auto p-2.5 sm:p-4 space-y-2.5 sm:space-y-3.5">
                      {/* Section Title & Add Point Bar */}
                      <div className="bg-white p-3 rounded-2xl border border-[#ded7c8] flex justify-between items-center shadow-2xs">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center border border-emerald-200/80 shrink-0">
                            <ClipboardCheck size={18} />
                          </div>
                          <div>
                            <h3 className="text-xs sm:text-sm font-black text-[#1e2a1f]">
                              {currentSection} Checklist ({totalPoints})
                            </h3>
                            <p className="text-[10px] font-bold text-gray-500">
                              Active Section
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setAddModalDefaultSection(currentSection);
                            setIsAddModalOpen(true);
                          }}
                          className="px-2.5 py-1.5 text-xs font-black text-emerald-700 hover:text-emerald-900 hover:bg-emerald-50 rounded-xl transition flex items-center gap-1 border border-emerald-200/80 cursor-pointer active:scale-95"
                        >
                          <Plus size={15} /> Add Point
                        </button>
                      </div>

                      {(() => {
                        const filteredCheckpoints = currentSectionPoints.filter((point: any) => {
                          const itemData = currentLineAudit[point.id] || {};
                          const val = itemData.value || 'NOT_CHECKED';

                          const matchesStatus = excelStatusFilters.some(filter => {
                            if (filter === 'Ok') return val === 'Ok' || val === 'Yes';
                            if (filter === 'Not Ok') return val === 'Not Ok' || val === 'No';
                            return val === filter;
                          });
                          if (!matchesStatus) return false;

                          const hasImg = itemData.imageUrls && itemData.imageUrls.length > 0;
                          const photoStatus = hasImg ? 'WITH_IMAGE' : 'WITHOUT_IMAGE';
                          if (!excelPhotoFilters.includes(photoStatus)) return false;

                          const hasNote = Boolean(itemData.observation && itemData.observation.trim().length > 0);
                          const noteStatus = hasNote ? 'WITH_NOTE' : 'WITHOUT_NOTE';
                          if (!excelNoteFilters.includes(noteStatus)) return false;

                          if (excelSearchQuery.trim()) {
                            const q = excelSearchQuery.toLowerCase();
                            const matchQ = point.question.toLowerCase().includes(q);
                            const matchObs = itemData.observation ? itemData.observation.toLowerCase().includes(q) : false;
                            if (!matchQ && !matchObs) return false;
                          }

                          return true;
                        });

                        return (
                          <>
                            {/* Dropdown Filter Control Bar */}
                            <div className="bg-white rounded-2xl border border-[#ded7c8] p-3 shadow-2xs space-y-3 relative">
                              <div className="flex items-center justify-between flex-wrap gap-2">
                                {/* Dropdown Menu Toggle Button */}
                                <button
                                  type="button"
                                  onClick={() => setIsFilterDropdownOpen(!isFilterDropdownOpen)}
                                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-black flex items-center gap-2 transition cursor-pointer border ${
                                    isFilterDropdownOpen || (excelStatusFilters.length < 4 || excelPhotoFilters.length < 2 || excelNoteFilters.length < 2 || excelSearchQuery)
                                      ? 'bg-[#107c41] text-white border-[#107c41] shadow-2xs'
                                      : 'bg-gradient-to-r from-[#f8faf8] to-white text-[#222a23] border-[#ded7c8] hover:bg-[#faf8f5]'
                                  }`}
                                >
                                  <Filter size={16} />
                                  <span>Filter Checkpoints</span>
                                  {(excelStatusFilters.length < 4 || excelPhotoFilters.length < 2 || excelNoteFilters.length < 2 || excelSearchQuery) && (
                                    <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
                                  )}
                                  {isFilterDropdownOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                </button>

                                {/* Stats Badge & Quick Reset */}
                                <div className="flex items-center gap-2">
                                  <span className="px-3 py-1 bg-[#107c41]/10 text-[#107c41] border border-[#107c41]/20 rounded-full text-xs font-black">
                                    {filteredCheckpoints.length} / {currentSectionPoints.length} Checkpoints
                                  </span>

                                  {(excelStatusFilters.length < 4 || excelPhotoFilters.length < 2 || excelNoteFilters.length < 2 || excelSearchQuery) && (
                                    <button
                                      type="button"
                                      onClick={resetAllExcelFilters}
                                      className="px-2.5 py-1 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-full text-[11px] font-black transition flex items-center gap-1 cursor-pointer active:scale-95"
                                    >
                                      <RotateCcw size={12} /> Reset Filters
                                    </button>
                                  )}
                                </div>
                              </div>

                              {/* Dropdown Menu Panel - Appears when clicked */}
                              {isFilterDropdownOpen && (
                                <div className="pt-3 border-t border-[#ded7c8] space-y-4 animate-fadeIn">
                                  {/* Search Input Bar */}
                                  <div className="relative">
                                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                                    <input
                                      type="text"
                                      placeholder="Search checkpoints or observation notes..."
                                      value={excelSearchQuery}
                                      onChange={(e) => setExcelSearchQuery(e.target.value)}
                                      className="w-full pl-9 pr-8 py-2 bg-[#faf8f5] border border-[#ded7c8] rounded-xl text-xs font-bold text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#107c41]"
                                    />
                                    {excelSearchQuery && (
                                      <button
                                        type="button"
                                        onClick={() => setExcelSearchQuery('')}
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 p-0.5 cursor-pointer"
                                      >
                                        <X size={14} />
                                      </button>
                                    )}
                                  </div>

                                  {/* 3 Dropdown Filter Columns */}
                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                    {/* Column 1: Compliance Status Multi-Select */}
                                    <div className="p-3 bg-[#faf8f5] rounded-2xl border border-gray-200 space-y-2">
                                      <div className="flex justify-between items-center border-b border-gray-200 pb-1.5">
                                        <span className="text-[11px] font-black uppercase text-gray-800 flex items-center gap-1.5">
                                          <Filter size={13} className="text-[#107c41]" /> Compliance Status
                                        </span>
                                        <button
                                          type="button"
                                          onClick={toggleAllExcelStatus}
                                          className="text-[10px] font-extrabold text-[#107c41] hover:underline cursor-pointer"
                                        >
                                          {excelStatusFilters.length === 4 ? 'Deselect All' : 'Select All'}
                                        </button>
                                      </div>

                                      <div className="space-y-1.5 text-xs">
                                        <label className="flex items-center justify-between p-1.5 rounded-lg hover:bg-emerald-50/70 cursor-pointer text-emerald-900 font-bold transition">
                                          <div className="flex items-center gap-2">
                                            <input
                                              type="checkbox"
                                              checked={excelStatusFilters.includes('Ok')}
                                              onChange={() => toggleExcelStatus('Ok')}
                                              className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                                            />
                                            <span className="flex items-center gap-1">
                                              <CheckCircle2 size={13} className="text-emerald-600" /> Ok
                                            </span>
                                          </div>
                                          <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full text-[10px] font-black">
                                            {currentSectionPoints.filter(p => { const v = currentLineAudit[p.id]?.value; return v === 'Ok' || v === 'Yes'; }).length}
                                          </span>
                                        </label>

                                        <label className="flex items-center justify-between p-1.5 rounded-lg hover:bg-red-50/70 cursor-pointer text-red-900 font-bold transition">
                                          <div className="flex items-center gap-2">
                                            <input
                                              type="checkbox"
                                              checked={excelStatusFilters.includes('Not Ok')}
                                              onChange={() => toggleExcelStatus('Not Ok')}
                                              className="w-4 h-4 rounded text-red-600 focus:ring-red-500 cursor-pointer"
                                            />
                                            <span className="flex items-center gap-1">
                                              <XCircle size={13} className="text-red-600" /> Not Ok
                                            </span>
                                          </div>
                                          <span className="px-2 py-0.5 bg-red-100 text-red-800 rounded-full text-[10px] font-black">
                                            {currentSectionPoints.filter(p => { const v = currentLineAudit[p.id]?.value; return v === 'Not Ok' || v === 'No'; }).length}
                                          </span>
                                        </label>

                                        <label className="flex items-center justify-between p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer text-slate-800 font-bold transition">
                                          <div className="flex items-center gap-2">
                                            <input
                                              type="checkbox"
                                              checked={excelStatusFilters.includes('N/A')}
                                              onChange={() => toggleExcelStatus('N/A')}
                                              className="w-4 h-4 rounded text-slate-600 focus:ring-slate-500 cursor-pointer"
                                            />
                                            <span className="flex items-center gap-1">
                                              <HelpCircle size={13} className="text-slate-600" /> N/A (Not Applicable)
                                            </span>
                                          </div>
                                          <span className="px-2 py-0.5 bg-slate-200 text-slate-800 rounded-full text-[10px] font-black">
                                            {currentSectionPoints.filter(p => (currentLineAudit[p.id]?.value || '') === 'N/A').length}
                                          </span>
                                        </label>

                                        <label className="flex items-center justify-between p-1.5 rounded-lg hover:bg-amber-50 cursor-pointer text-amber-900 font-bold transition">
                                          <div className="flex items-center gap-2">
                                            <input
                                              type="checkbox"
                                              checked={excelStatusFilters.includes('NOT_CHECKED')}
                                              onChange={() => toggleExcelStatus('NOT_CHECKED')}
                                              className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500 cursor-pointer"
                                            />
                                            <span className="flex items-center gap-1">
                                              <CircleDot size={13} className="text-amber-600" /> Pending Unchecked
                                            </span>
                                          </div>
                                          <span className="px-2 py-0.5 bg-amber-100 text-amber-900 rounded-full text-[10px] font-black">
                                            {currentSectionPoints.filter(p => (currentLineAudit[p.id]?.value || '') === '').length}
                                          </span>
                                        </label>
                                      </div>
                                    </div>

                                    {/* Column 2: Photo Attachment Multi-Select */}
                                    <div className="p-3 bg-[#faf8f5] rounded-2xl border border-gray-200 space-y-2">
                                      <div className="flex justify-between items-center border-b border-gray-200 pb-1.5">
                                        <span className="text-[11px] font-black uppercase text-gray-800 flex items-center gap-1.5">
                                          <Camera size={13} className="text-blue-600" /> Photo Attachments
                                        </span>
                                        <button
                                          type="button"
                                          onClick={toggleAllExcelPhoto}
                                          className="text-[10px] font-extrabold text-blue-700 hover:underline cursor-pointer"
                                        >
                                          {excelPhotoFilters.length === 2 ? 'Deselect All' : 'Select All'}
                                        </button>
                                      </div>

                                      <div className="space-y-1.5 text-xs">
                                        <label className="flex items-center justify-between p-1.5 rounded-lg hover:bg-blue-50/70 cursor-pointer text-blue-900 font-bold transition">
                                          <div className="flex items-center gap-2">
                                            <input
                                              type="checkbox"
                                              checked={excelPhotoFilters.includes('WITH_IMAGE')}
                                              onChange={() => toggleExcelPhoto('WITH_IMAGE')}
                                              className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                                            />
                                            <span>📷 With Photo</span>
                                          </div>
                                          <span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded-full text-[10px] font-black">
                                            {currentSectionPoints.filter(p => (currentLineAudit[p.id]?.imageUrls || []).length > 0).length}
                                          </span>
                                        </label>

                                        <label className="flex items-center justify-between p-1.5 rounded-lg hover:bg-gray-50 cursor-pointer text-gray-700 font-bold transition">
                                          <div className="flex items-center gap-2">
                                            <input
                                              type="checkbox"
                                              checked={excelPhotoFilters.includes('WITHOUT_IMAGE')}
                                              onChange={() => toggleExcelPhoto('WITHOUT_IMAGE')}
                                              className="w-4 h-4 rounded text-gray-600 focus:ring-gray-500 cursor-pointer"
                                            />
                                            <span>🚫 No Photo</span>
                                          </div>
                                          <span className="px-2 py-0.5 bg-gray-100 text-gray-700 rounded-full text-[10px] font-black">
                                            {currentSectionPoints.filter(p => (currentLineAudit[p.id]?.imageUrls || []).length === 0).length}
                                          </span>
                                        </label>
                                      </div>
                                    </div>

                                    {/* Column 3: Finding Notes Multi-Select */}
                                    <div className="p-3 bg-[#faf8f5] rounded-2xl border border-gray-200 space-y-2">
                                      <div className="flex justify-between items-center border-b border-gray-200 pb-1.5">
                                        <span className="text-[11px] font-black uppercase text-gray-800 flex items-center gap-1.5">
                                          <MessageSquare size={13} className="text-purple-600" /> Finding Notes
                                        </span>
                                        <button
                                          type="button"
                                          onClick={toggleAllExcelNote}
                                          className="text-[10px] font-extrabold text-purple-700 hover:underline cursor-pointer"
                                        >
                                          {excelNoteFilters.length === 2 ? 'Deselect All' : 'Select All'}
                                        </button>
                                      </div>

                                      <div className="space-y-1.5 text-xs">
                                        <label className="flex items-center justify-between p-1.5 rounded-lg hover:bg-purple-50/70 cursor-pointer text-purple-900 font-bold transition">
                                          <div className="flex items-center gap-2">
                                            <input
                                              type="checkbox"
                                              checked={excelNoteFilters.includes('WITH_NOTE')}
                                              onChange={() => toggleExcelNote('WITH_NOTE')}
                                              className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500 cursor-pointer"
                                            />
                                            <span>💬 With Note</span>
                                          </div>
                                          <span className="px-2 py-0.5 bg-purple-100 text-purple-800 rounded-full text-[10px] font-black">
                                            {currentSectionPoints.filter(p => Boolean(currentLineAudit[p.id]?.observation?.trim())).length}
                                          </span>
                                        </label>

                                        <label className="flex items-center justify-between p-1.5 rounded-lg hover:bg-gray-50 cursor-pointer text-gray-700 font-bold transition">
                                          <div className="flex items-center gap-2">
                                            <input
                                              type="checkbox"
                                              checked={excelNoteFilters.includes('WITHOUT_NOTE')}
                                              onChange={() => toggleExcelNote('WITHOUT_NOTE')}
                                              className="w-4 h-4 rounded text-gray-600 focus:ring-gray-500 cursor-pointer"
                                            />
                                            <span>📄 No Note</span>
                                          </div>
                                          <span className="px-2 py-0.5 bg-gray-100 text-gray-700 rounded-full text-[10px] font-black">
                                            {currentSectionPoints.filter(p => !Boolean(currentLineAudit[p.id]?.observation?.trim())).length}
                                          </span>
                                        </label>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Checkpoint Cards List */}
                            {filteredCheckpoints.map((point: any, index: number) => (
                        <ChecklistCard 
                          key={`${currentKey}_${point.id}`} 
                          index={index + 1}
                          lineNumber={selectedLine || 'Line 01'}
                          color={['bg-[#faf8f5] border-[#ded7c8]', 'bg-[#f7f4ec] border-[#dbd4c5]', 'bg-[#f5f1e8] border-[#d8d0c0]'][index % 3]} 
                          point={currentLineAudit[point.id] ? { ...point, ...currentLineAudit[point.id] } : { ...point, value: '', observation: '', imageUrls: [] }} 
                          onUpdate={(data) => handleUpdate(point.id, data)}
                          onUpdatePointSuggestions={(p, suggestions) => handleUpdatePointSuggestions(currentSection, p.id, suggestions)}
                          onEditPoint={(p) => setSecurityModalState({
                            isOpen: true,
                            actionType: 'edit',
                            sectionKey: currentSection,
                            pointId: p.id,
                            pointQuestion: p.question,
                          })}
                          onDeletePoint={(p) => setSecurityModalState({
                            isOpen: true,
                            actionType: 'delete',
                            sectionKey: currentSection,
                            pointId: p.id,
                            pointQuestion: p.question,
                          })}
                        />
                      ))}
                      </>
                        );
                      })()}

                      <button 
                        type="button"
                        onClick={handleSubmit} 
                        disabled={isSubmitting}
                        className={`w-full p-4 rounded-2xl font-bold text-base shadow-lg transition-all duration-300 my-8 flex items-center justify-center gap-3 group relative overflow-hidden ${
                          submitSuccess 
                            ? 'bg-emerald-500 text-white shadow-emerald-500/30 ring-2 ring-emerald-500 ring-offset-2' 
                            : 'bg-[#3c4e3f] hover:bg-[#2d3a2f] text-white hover:shadow-xl hover:-translate-y-1'
                        } ${isSubmitting ? 'opacity-80 cursor-not-allowed scale-[0.98]' : ''}`}
                      >
                        {/* Hover Gradient Overlay */}
                        {!submitSuccess && (
                          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 ease-in-out"></div>
                        )}
                        
                        {isSubmitting ? (
                          <div className="flex items-center gap-2">
                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            Submitting...
                          </div>
                        ) : submitSuccess ? (
                          <div className="flex items-center gap-2 scale-110 transition-transform duration-300">
                            <CheckCircle2 size={22} className="text-white" />
                            Successfully Submitted!
                          </div>
                        ) : (
                          <>
                            <CheckCircle2 size={20} className="group-hover:scale-110 transition-transform duration-300" /> 
                            Submit Audit Record
                          </>
                        )}
                      </button>
                    </div>
                  </>
                )}
            </>
        )}
        {activeView === 'dashboard' && <Dashboard auditData={auditData} checklistState={checklistState} />}
        {activeView === 'results' && <Results auditData={auditData} checklistState={checklistState} setViewerState={setViewerState} currentDate={date} onDateChange={setDate} />}
        {activeView === 'gallery' && (
          <Suspense fallback={<div className="p-8 text-center font-bold text-[#687769]">Loading Findings Gallery...</div>}>
            <FindingsGallery selectedDate={date} />
          </Suspense>
        )}
        {activeView === 'presentation' && (
          <PresentationFolder selectedDate={date} userProfile={userProfile} />
        )}
      </div>

      {/* Global Modals */}
      <Suspense fallback={null}>
        <ImageViewerModal 
          isOpen={viewerState.isOpen}
          images={viewerState.images}
          initialIndex={viewerState.index}
          onClose={() => setViewerState({ ...viewerState, isOpen: false })}
        />
        <AddChecklistModal
          isOpen={isAddModalOpen}
          defaultSectionKey={addModalDefaultSection}
          sections={Object.keys(checklistState).map(k => ({ key: k, name: checklistState[k].name || k }))}
          onAddPoint={(secKey, question, suggestions) => handleAddPoint(secKey, question, suggestions)}
          onClose={() => setIsAddModalOpen(false)}
        />

        <SecurityConfirmModal
          isOpen={securityModalState.isOpen}
          actionType={securityModalState.actionType}
          pointQuestion={securityModalState.pointQuestion}
          onConfirm={(newText) => {
            if (securityModalState.actionType === 'edit') {
              handleEditPointConfirm(newText);
            } else {
              handleDeletePointConfirm();
            }
          }}
          onClose={() => setSecurityModalState((prev) => ({ ...prev, isOpen: false }))}
        />

        <AccountModal
          isOpen={isAccountModalOpen}
          onClose={() => setIsAccountModalOpen(false)}
          authUser={authUser}
          userProfile={userProfile}
          checklistState={checklistState}
          onDeleteSection={handleDeleteSection}
          onAddSectionClick={() => setIsAddSectionModalOpen(true)}
        />

        <AuditorConflictModal
          isOpen={isConflictModalOpen}
          coAuditors={activeCoAuditors}
          section={currentSection}
          floor={isSewing ? selectedFloor : null}
          line={isSewing ? selectedLine : null}
          onContinue={() => {
            setAcknowledgedConflictKey(currentKey);
            setIsConflictModalOpen(false);
          }}
          onSelectAnother={() => {
            setIsConflictModalOpen(false);
            setIsAuditActive(false);
            setShowSewingDetail(true);
          }}
        />
        
        <AddSectionModal
          isOpen={isAddSectionModalOpen}
          onClose={() => setIsAddSectionModalOpen(false)}
          onAdd={handleAddSection}
          sections={Object.keys(checklistState).map(k => ({ key: k, name: checklistState[k].name || k }))}
        />

        {authUser && userProfile && (
          <>
            <ChatPanel
              isOpen={isChatOpen}
              onClose={() => setIsChatOpen(false)}
              authUser={authUser}
              userProfile={userProfile}
            />
            <NotificationsPanel
              isOpen={isNotificationsOpen}
              onClose={() => setIsNotificationsOpen(false)}
              currentUserId={authUser.uid}
              onOpenChat={() => {
                setIsNotificationsOpen(false);
                setIsChatOpen(true);
              }}
            />
          </>
        )}
      </Suspense>
    </div>
  );
}
