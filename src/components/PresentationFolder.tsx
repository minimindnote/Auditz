import React, { useState, useEffect, useMemo, useRef } from 'react';
import { collection, query, where, onSnapshot, doc, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { UserProfile } from '../utils/userManagement';
import { 
  Presentation, 
  ChevronLeft, 
  ChevronRight, 
  Maximize2, 
  Minimize2, 
  Filter, 
  Calendar, 
  Layers, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  Grid, 
  Lock, 
  MapPin, 
  Eye, 
  Sparkles,
  ShieldAlert,
  Edit3,
  Check,
  Plus,
  Trash2,
  Tag,
  Maximize,
  Sliders,
  ZoomIn,
  ZoomOut,
  Move,
  Crop,
  RotateCcw,
  CheckSquare,
  X
} from 'lucide-react';
import ImageViewerModal from './ImageViewerModal';
import { sortSections, sortFloors } from '../utils/sectionUtils';

interface PresentationFolderProps {
  selectedDate: string;
  userProfile: UserProfile | null;
}

interface ShapeAnnotation {
  id: string;
  text: string;
  bg: string;
  textColor: string;
}

interface ImageTransform {
  scale: number;
  offsetX: number;
  offsetY: number;
}

interface ItemCustomization {
  imageBoxHeight?: number;
  imageBoxWidthPercent?: number;
  textBoxHeight?: number;
  textBoxWidthPercent?: number;
  textSize?: 'xs' | 'sm' | 'base' | 'lg' | 'xl';
  textColor?: string;
  scoreBoxHeight?: number;
  scoreBoxWidthPercent?: number;
  scoreTextSize?: 'xs' | 'sm' | 'base' | 'lg';
  scoreTextColor?: string;
}

interface SlideOverride {
  question?: string;
  observation?: string;
  annotations?: ShapeAnnotation[];
  imageTransforms?: Record<number, ImageTransform>; // key is image index
  imageBoxHeight?: number; // px
  imageBoxWidthPercent?: number; // %
  textBoxHeight?: number; // px
  textBoxWidthPercent?: number; // %
  textSize?: 'xs' | 'sm' | 'base' | 'lg' | 'xl';
  textColor?: string;
  scoreBoxHeight?: number; // px
  scoreBoxWidthPercent?: number; // %
  scoreTextSize?: 'xs' | 'sm' | 'base' | 'lg';
  scoreTextColor?: string;
  itemOverrides?: Record<number, ItemCustomization>;
}

interface FindingItem {
  question: string;
  value: string;
  observation: string;
  imageUrl: string;
  date: string;
  totalAudits: number;
  noCount: number;
  scorePercent: number;
}

interface SlideItem {
  type: 'intro' | 'finding';
  id: string;
  section: string;
  floor?: string | null;
  line?: string | null;
  // Intro Slide Data
  stats?: {
    totalEvaluated: number;
    yesCount: number;
    noCount: number;
    scorePercent: number;
    findingCount: number;
  };
  // Finding Slide Data (up to 3 items per slide max)
  findings?: FindingItem[];
}

export default function PresentationFolder({ selectedDate, userProfile }: PresentationFolderProps) {
  // Authorization check: Admin OR user with hasPresentationAccess === true
  const isAuthorized = userProfile?.role === 'admin' || userProfile?.hasPresentationAccess === true;

  const [date, setDate] = useState<string>(selectedDate);
  const [timeframe, setTimeframe] = useState<'daily' | 'weekly' | 'monthly'>('weekly'); // Default weekly for full period view
  const [filterSection, setFilterSection] = useState<string>('All');
  const [filterFloor, setFilterFloor] = useState<string>('All');
  const [filterLine, setFilterLine] = useState<string>('All');

  const [audits, setAudits] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Carousel & Fullscreen State
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [viewMode, setViewMode] = useState<'carousel' | 'grid'>('carousel');

  // Slide Edit Mode State
  const [isEditMode, setIsEditMode] = useState(false);
  const [slideOverrides, setSlideOverrides] = useState<Record<string, SlideOverride>>({});

  // Cloud persistence listener for presentation overrides across app updates
  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'app_config', 'presentation_overrides'), (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        if (data && data.slideOverrides && typeof data.slideOverrides === 'object') {
          setSlideOverrides(data.slideOverrides);
          try {
            localStorage.setItem('qms_presentation_overrides_v1', JSON.stringify(data.slideOverrides));
          } catch (e) {
            console.error(e);
          }
        }
      }
    }, (err) => {
      console.error("Firestore presentation overrides sync error:", err);
    });
    return () => unsub();
  }, []);

  const saveOverridesToFirestore = (updated: Record<string, SlideOverride>) => {
    try {
      localStorage.setItem('qms_presentation_overrides_v1', JSON.stringify(updated));
      setDoc(doc(db, 'app_config', 'presentation_overrides'), {
        slideOverrides: updated,
        updatedAt: new Date().toISOString()
      }).catch(console.error);
    } catch (e) {
      console.error("Failed to save presentation overrides", e);
    }
  };

  // Crop / Zoom Modal Active State
  const [croppingImage, setCroppingImage] = useState<{
    slideId: string;
    imageIndex: number;
    imageUrl: string;
  } | null>(null);

  // Zoom Image Viewer Modal State
  const [viewerState, setViewerState] = useState<{ isOpen: boolean; images: string[]; index: number }>({
    isOpen: false,
    images: [],
    index: 0
  });

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (selectedDate) setDate(selectedDate);
  }, [selectedDate]);

  // Fetch Audits for the chosen date / timeframe
  useEffect(() => {
    if (!isAuthorized) return;
    setLoading(true);

    let q;
    if (timeframe === 'daily') {
      q = query(collection(db, 'audits'), where('date', '==', date));
    } else {
      const daysBack = timeframe === 'weekly' ? 7 : 30;
      const endDateObj = new Date(date);
      const startDateObj = new Date(date);
      startDateObj.setDate(startDateObj.getDate() - daysBack);
      const startDateStr = startDateObj.toISOString().split('T')[0];
      const endDateStr = endDateObj.toISOString().split('T')[0];

      q = query(
        collection(db, 'audits'),
        where('date', '>=', startDateStr),
        where('date', '<=', endDateStr)
      );
    }

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const loaded = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
        setAudits(loaded);
        setLoading(false);
      },
      (err) => {
        console.error('Error loading presentation audits:', err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [date, timeframe, isAuthorized]);

  // Calculate comprehensive question stats map across the timeframe
  const questionStatsMap = useMemo(() => {
    const map: Record<string, { total: number; yes: number; no: number }> = {};
    const IGNORE_KEYS = ['date', 'updatedAt', 'id', 'timestamp', 'section', 'floor', 'line', 'data', 'userEmail', 'userName', 'auditor'];

    audits.forEach((audit) => {
      let dataObj = audit.data || audit;
      if (dataObj.data && typeof dataObj.data === 'object' && !dataObj.question && !dataObj.value) {
        dataObj = dataObj.data;
      }

      Object.keys(dataObj).forEach((key) => {
        if (IGNORE_KEYS.includes(key)) return;
        const pt = dataObj[key];
        if (pt && typeof pt === 'object' && pt.value) {
          const qName = pt.question || key;
          if (!map[qName]) {
            map[qName] = { total: 0, yes: 0, no: 0 };
          }
          map[qName].total += 1;
          if (pt.value === 'yes') map[qName].yes += 1;
          if (pt.value === 'no') map[qName].no += 1;
        }
      });
    });
    return map;
  }, [audits]);

  // Process Audits into structured slides with MAXIMUM 3 images per slide
  const { slides, sectionsList, floorsList, linesList } = useMemo(() => {
    const rawFindingItems: any[] = [];
    const sectionStatsMap: Record<string, { total: number; yes: number; no: number; findingCount: number }> = {};
    const IGNORE_KEYS = ['date', 'updatedAt', 'id', 'timestamp', 'section', 'floor', 'line', 'data', 'userEmail', 'userName', 'auditor'];

    let overallTotal = 0;
    let overallYes = 0;
    let overallNo = 0;
    let overallFindingCount = 0;

    audits.forEach((audit) => {
      const parts = audit.id.split('_');
      // Use explicit audit.section if available, otherwise parts[1]
      const section = audit.section || parts[1] || 'General';
      const isSewing = section === 'Sewing';
      const floor = isSewing ? (audit.floor || parts[2] || null) : null;
      const line = isSewing ? (audit.line || parts[3] || null) : null;

      const groupKey = isSewing && floor && line ? `${section}_${floor}_${line}` : section;

      if (!sectionStatsMap[groupKey]) {
        sectionStatsMap[groupKey] = { total: 0, yes: 0, no: 0, findingCount: 0 };
      }

      let dataObj = audit.data || audit;
      if (dataObj.data && typeof dataObj.data === 'object' && !dataObj.question && !dataObj.value) {
        dataObj = dataObj.data;
      }

      Object.keys(dataObj).forEach((key) => {
        if (IGNORE_KEYS.includes(key)) return;
        const pt = dataObj[key];
        if (pt && typeof pt === 'object' && pt.value) {
          sectionStatsMap[groupKey].total += 1;
          overallTotal += 1;

          if (pt.value === 'yes' || pt.value === 'Yes' || pt.value === 'Ok') {
            sectionStatsMap[groupKey].yes += 1;
            overallYes += 1;
          }
          if (pt.value === 'no' || pt.value === 'No' || pt.value === 'Not Ok') {
            sectionStatsMap[groupKey].no += 1;
            overallNo += 1;
          }

          if (pt.imageUrls && pt.imageUrls.length > 0) {
            const qName = pt.question || key;
            const stats = questionStatsMap[qName] || { total: 1, yes: (pt.value === 'yes' || pt.value === 'Yes' || pt.value === 'Ok') ? 1 : 0, no: (pt.value === 'no' || pt.value === 'No' || pt.value === 'Not Ok') ? 1 : 0 };
            const scorePercent = stats.total > 0 ? Math.round((stats.yes / stats.total) * 100) : 100;

            pt.imageUrls.forEach((imgUrl: string, imgIdx: number) => {
              sectionStatsMap[groupKey].findingCount += 1;
              overallFindingCount += 1;
              rawFindingItems.push({
                id: `${audit.id}_${key}_img${imgIdx}`,
                groupKey,
                section,
                floor,
                line,
                finding: {
                  question: qName,
                  value: pt.value,
                  observation: pt.observation || '',
                  imageUrl: imgUrl,
                  date: audit.date,
                  totalAudits: stats.total,
                  noCount: stats.no,
                  scorePercent
                }
              });
            });
          }
        }
      });
    });

    // Extract sections, floors, and lines exclusively from submitted audit findings
    const sectionsFound = Array.from(
      new Set([
        ...rawFindingItems.map((f) => f.section),
        ...Object.keys(sectionStatsMap)
          .filter((k) => sectionStatsMap[k].total > 0)
          .map((k) => k.split('_')[0])
      ])
    );
    const floorsFound = Array.from(new Set(rawFindingItems.map((f) => f.floor).filter(Boolean)));
    const linesFound = Array.from(new Set(rawFindingItems.map((f) => f.line).filter(Boolean)));

    // Filter raw findings based on selected filters
    const filtered = rawFindingItems.filter((f) => {
      if (filterSection !== 'All' && f.section !== filterSection) return false;
      if (filterFloor !== 'All' && f.floor !== filterFloor) return false;
      if (filterLine !== 'All' && f.line !== filterLine) return false;
      return true;
    });

    const generatedSlides: SlideItem[] = [];

    // Calculate Overall Executive Summary Stats for current selection
    const evalTotal = filterSection === 'All' ? overallTotal : Object.keys(sectionStatsMap)
      .filter(k => k.startsWith(filterSection))
      .reduce((acc, k) => acc + sectionStatsMap[k].total, 0);

    const yesTotal = filterSection === 'All' ? overallYes : Object.keys(sectionStatsMap)
      .filter(k => k.startsWith(filterSection))
      .reduce((acc, k) => acc + sectionStatsMap[k].yes, 0);

    const noTotal = filterSection === 'All' ? overallNo : Object.keys(sectionStatsMap)
      .filter(k => k.startsWith(filterSection))
      .reduce((acc, k) => acc + sectionStatsMap[k].no, 0);

    const execScorePercent = evalTotal > 0 ? Math.round((yesTotal / evalTotal) * 100) : 100;

    // 1. Executive Summary Intro Slide ONLY if there are findings/data for the selection
    if (filtered.length > 0) {
      generatedSlides.push({
        type: 'intro',
        id: `executive_summary_slide`,
        section: filterSection === 'All' ? 'QMS Factory Overview' : filterSection,
        floor: filterFloor === 'All' ? null : filterFloor,
        line: filterLine === 'All' ? null : filterLine,
        stats: {
          totalEvaluated: evalTotal,
          yesCount: yesTotal,
          noCount: noTotal,
          scorePercent: execScorePercent,
          findingCount: filtered.length
        }
      });
    }

    // 2. Finding Slides grouped by section / floor / line — CHUNKED BY MAXIMUM 3 ITEMS PER SLIDE
    const groupKeys = Array.from(new Set(filtered.map((f) => f.groupKey)));

    groupKeys.forEach((key) => {
      const groupFindings = filtered.filter((f) => f.groupKey === key);
      if (groupFindings.length === 0) return;

      const sample = groupFindings[0];

      const chunkSize = 3;
      for (let i = 0; i < groupFindings.length; i += chunkSize) {
        const chunk = groupFindings.slice(i, i + chunkSize);
        generatedSlides.push({
          type: 'finding',
          id: `finding_slide_${key}_${i}`,
          section: sample.section,
          floor: sample.floor,
          line: sample.line,
          findings: chunk.map((item) => item.finding)
        });
      }
    });

    return {
      slides: generatedSlides,
      sectionsList: ['All', ...sortSections(sectionsFound)],
      floorsList: ['All', ...sortFloors(floorsFound)],
      linesList: ['All', ...linesFound]
    };
  }, [audits, filterSection, filterFloor, filterLine, questionStatsMap]);

  // Reset slide index if filters change
  useEffect(() => {
    setCurrentSlideIndex(0);
  }, [filterSection, filterFloor, filterLine, date, timeframe]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isAuthorized || viewMode !== 'carousel' || slides.length === 0 || croppingImage) return;
      if (e.key === 'ArrowRight' || e.key === 'Space') {
        setCurrentSlideIndex((prev) => Math.min(prev + 1, slides.length - 1));
      } else if (e.key === 'ArrowLeft') {
        setCurrentSlideIndex((prev) => Math.max(prev - 1, 0));
      } else if (e.key === 'f' || e.key === 'F') {
        toggleFullscreen();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [slides, isAuthorized, viewMode, croppingImage]);

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(console.error);
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(console.error);
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const currentSlide = slides[currentSlideIndex];
  const currentOverride = currentSlide ? slideOverrides[currentSlide.id] || {} : {};

  const findingsList = currentSlide?.findings || [];
  const count = findingsList.length;

  const [selectedCardIndices, setSelectedCardIndices] = useState<number[]>([0, 1, 2]);

  useEffect(() => {
    if (count > 0) {
      setSelectedCardIndices(Array.from({ length: count }, (_, i) => i));
    }
  }, [currentSlideIndex, count]);

  const getItemProps = (idx: number) => {
    const itemCustom = currentOverride?.itemOverrides?.[idx] || {};

    const imgHeight = itemCustom.imageBoxHeight ?? currentOverride?.imageBoxHeight ?? (count === 1 ? 480 : count === 2 ? 430 : 380);
    const imgWidthPct = itemCustom.imageBoxWidthPercent ?? currentOverride?.imageBoxWidthPercent ?? 100;

    const txtHeight = itemCustom.textBoxHeight ?? currentOverride?.textBoxHeight ?? 170;
    const txtWidthPct = itemCustom.textBoxWidthPercent ?? currentOverride?.textBoxWidthPercent ?? 100;
    const txtSize = itemCustom.textSize ?? currentOverride?.textSize ?? 'sm';
    const txtColor = itemCustom.textColor ?? currentOverride?.textColor ?? '#374151';

    const scoreHeight = itemCustom.scoreBoxHeight ?? currentOverride?.scoreBoxHeight ?? 56;
    const scoreWidthPct = itemCustom.scoreBoxWidthPercent ?? currentOverride?.scoreBoxWidthPercent ?? 100;
    const scoreTextSize = itemCustom.scoreTextSize ?? currentOverride?.scoreTextSize ?? 'sm';
    const scoreColor = itemCustom.scoreTextColor ?? currentOverride?.scoreTextColor ?? '#1f2937';

    const txtSizeClass = 
      txtSize === 'xs' ? 'text-[11px] sm:text-xs font-bold' :
      txtSize === 'base' ? 'text-sm sm:text-base font-black' :
      txtSize === 'lg' ? 'text-base sm:text-lg font-black' :
      txtSize === 'xl' ? 'text-lg sm:text-xl font-black' :
      'text-xs sm:text-sm font-extrabold';

    const scoreLabelClass = 
      scoreTextSize === 'xs' ? 'text-[9px] font-bold tracking-tight' :
      scoreTextSize === 'base' ? 'text-xs font-black tracking-tight' :
      scoreTextSize === 'lg' ? 'text-sm font-black tracking-tight' :
      'text-[10px] font-extrabold tracking-tight';

    const scoreValueClass = 
      scoreTextSize === 'xs' ? 'text-[11px] font-bold' :
      scoreTextSize === 'base' ? 'text-sm font-black' :
      scoreTextSize === 'lg' ? 'text-base sm:text-lg font-black' :
      'text-xs sm:text-sm font-black';

    return {
      imgHeight,
      imgWidthPct,
      txtHeight,
      txtWidthPct,
      txtSizeClass,
      txtColorStyle: { color: txtColor },
      scoreHeight,
      scoreWidthPct,
      scoreLabelClass,
      scoreValueClass,
      scoreColorStyle: { color: scoreColor },
      txtSize,
      txtColor,
      scoreTextSize,
      scoreColor
    };
  };

  const updateTargetedItemOverrides = (updates: Partial<ItemCustomization>) => {
    if (!currentSlide) return;
    setSlideOverrides((prev) => {
      const existingSlide = prev[currentSlide.id] || {};
      const existingItems = existingSlide.itemOverrides || {};
      const updatedItems = { ...existingItems };

      const activeIndices = selectedCardIndices.length > 0 ? selectedCardIndices : Array.from({ length: count }, (_, i) => i);

      activeIndices.forEach((idx) => {
        updatedItems[idx] = {
          ...(updatedItems[idx] || {}),
          ...updates
        };
      });

      const updatedSlideLevel = activeIndices.length === count ? { ...updates } : {};

      const nextOverrides = {
        ...prev,
        [currentSlide.id]: {
          ...existingSlide,
          ...updatedSlideLevel,
          itemOverrides: updatedItems
        }
      };
      saveOverridesToFirestore(nextOverrides);
      return nextOverrides;
    });
  };

  // First active item properties for control values display
  const firstActiveIndex = selectedCardIndices[0] ?? 0;
  const firstActiveProps = getItemProps(firstActiveIndex);

  const updateImageTransform = (slideId: string, imageIdx: number, transformUpdates: Partial<ImageTransform>) => {
    setSlideOverrides((prev) => {
      const existingSlideOverride = prev[slideId] || {};
      const existingTransforms = existingSlideOverride.imageTransforms || {};
      const currentTF = existingTransforms[imageIdx] || { scale: 1, offsetX: 0, offsetY: 0 };

      const nextOverrides = {
        ...prev,
        [slideId]: {
          ...existingSlideOverride,
          imageTransforms: {
            ...existingTransforms,
            [imageIdx]: {
              ...currentTF,
              ...transformUpdates
            }
          }
        }
      };
      saveOverridesToFirestore(nextOverrides);
      return nextOverrides;
    });
  };

  const updateCurrentSlideOverride = (updates: Partial<SlideOverride>) => {
    if (!currentSlide) return;
    setSlideOverrides((prev) => {
      const existingSlide = prev[currentSlide.id] || {};
      const nextOverrides = {
        ...prev,
        [currentSlide.id]: {
          ...existingSlide,
          ...updates
        }
      };
      saveOverridesToFirestore(nextOverrides);
      return nextOverrides;
    });
  };

  const addAnnotationToCurrentSlide = (presetText: string, bg: string, textColor: string) => {
    if (!currentSlide) return;
    const existing = currentOverride.annotations || [];
    const newAnn: ShapeAnnotation = {
      id: Date.now().toString(),
      text: presetText,
      bg,
      textColor
    };
    updateCurrentSlideOverride({ annotations: [...existing, newAnn] });
  };

  const removeAnnotation = (id: string) => {
    if (!currentSlide) return;
    const existing = currentOverride.annotations || [];
    updateCurrentSlideOverride({ annotations: existing.filter((a) => a.id !== id) });
  };

  // Restricted Access View
  if (!isAuthorized) {
    return (
      <div className="p-4 sm:p-8 max-w-3xl mx-auto my-12 animate-fadeIn">
        <div className="bg-white rounded-3xl p-8 border border-red-200 shadow-xl text-center space-y-4">
          <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto shadow-sm">
            <Lock size={32} />
          </div>
          <h2 className="text-2xl font-black text-[#222a23]">Presentation Folder Restricted</h2>
          <p className="text-sm font-semibold text-[#687769] max-w-md mx-auto">
            You do not currently have permission to access the Presentation Folder. Only administrators or members with granted presentation access can view this section.
          </p>
          <div className="pt-4 border-t border-gray-100 flex items-center justify-center gap-2 text-xs font-bold text-amber-700 bg-amber-50 p-3 rounded-2xl">
            <ShieldAlert size={16} /> Contact your administrator to request Presentation Access in Member Settings.
          </div>
        </div>
      </div>
    );
  }

  // Pure Immersive Fullscreen Mode Component Rendering
  if (isFullscreen) {
    const findingsList = currentSlide?.findings || [];
    const count = findingsList.length;

    return (
      <div ref={containerRef} className="fixed inset-0 z-50 bg-[#0c100d] text-white flex flex-col justify-between p-3 sm:p-6 select-none overflow-hidden">
        {/* Minimal Fullscreen Floating Header */}
        <div className="flex justify-between items-center bg-black/60 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-white/10 shadow-lg">
          <div className="flex items-center gap-3">
            <span className="bg-purple-600 text-white font-black text-xs px-3 py-1 rounded-full shadow-sm">
              SLIDE {currentSlideIndex + 1} / {slides.length}
            </span>
            <span className="text-xs sm:text-sm font-black text-amber-400 truncate max-w-md">
              {currentSlide?.section} Section {currentSlide?.floor ? `• ${currentSlide.floor} Floor` : ''} {currentSlide?.line ? `• Line ${currentSlide.line}` : ''}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleFullscreen}
              className="bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 border border-white/20 transition cursor-pointer"
            >
              <Minimize2 size={16} /> Exit Fullscreen
            </button>
          </div>
        </div>

        {/* Presentation Slide Canvas */}
        <div className="flex-1 my-3 flex items-center justify-center overflow-hidden">
          <div className={`w-full max-w-7xl aspect-16/9 max-h-[82vh] rounded-3xl border border-white/15 shadow-2xl p-4 sm:p-8 flex flex-col justify-between overflow-y-auto relative ${
            currentSlide?.type === 'intro'
              ? 'bg-gradient-to-br from-[#1b231c] via-[#222a23] to-[#2a372c]'
              : 'bg-[#18201a]'
          }`}>
            {currentSlide?.type === 'intro' ? (
              /* INTRO SLIDE FULLSCREEN */
              <div className="h-full flex flex-col justify-center max-w-4xl mx-auto w-full space-y-6 text-center animate-fadeIn my-auto">
                <div className="inline-flex items-center justify-center gap-2 px-4 py-1.5 bg-amber-500/20 text-amber-300 rounded-full border border-amber-500/30 text-xs font-black uppercase tracking-widest mx-auto">
                  <Sparkles size={14} /> Executive Summary Slide
                </div>

                <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight">
                  {currentSlide.section} Section Inspection
                </h1>

                {(currentSlide.floor || currentSlide.line) && (
                  <p className="text-lg sm:text-2xl font-bold text-emerald-400 flex items-center justify-center gap-2">
                    <MapPin size={22} />
                    {currentSlide.floor} Floor {currentSlide.line ? `— Sewing Line ${currentSlide.line}` : ''}
                  </p>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4">
                  <div className="bg-white/10 backdrop-blur border border-white/15 p-4 sm:p-6 rounded-2xl">
                    <div className="text-3xl sm:text-4xl font-black text-emerald-400">{currentSlide.stats?.scorePercent}%</div>
                    <div className="text-[11px] font-bold text-gray-300 uppercase mt-1">Quality Score</div>
                  </div>
                  <div className="bg-white/10 backdrop-blur border border-white/15 p-4 sm:p-6 rounded-2xl">
                    <div className="text-3xl sm:text-4xl font-black text-blue-400">{currentSlide.stats?.yesCount} / {currentSlide.stats?.totalEvaluated}</div>
                    <div className="text-[11px] font-bold text-gray-300 uppercase mt-1">Passed Items</div>
                  </div>
                  <div className="bg-white/10 backdrop-blur border border-white/15 p-4 sm:p-6 rounded-2xl">
                    <div className="text-3xl sm:text-4xl font-black text-red-400">{currentSlide.stats?.noCount}</div>
                    <div className="text-[11px] font-bold text-gray-300 uppercase mt-1">Defects / No</div>
                  </div>
                  <div className="bg-white/10 backdrop-blur border border-white/15 p-4 sm:p-6 rounded-2xl">
                    <div className="text-3xl sm:text-4xl font-black text-purple-400">{currentSlide.stats?.findingCount}</div>
                    <div className="text-[11px] font-bold text-gray-300 uppercase mt-1">Evidence Photos</div>
                  </div>
                </div>
              </div>
            ) : (
              /* FINDING SLIDE FULLSCREEN - ADAPTIVE GRID WITH EXACT IMAGE WIDTH MATCHING CARD BELOW */
              <div className="h-full flex flex-col justify-between space-y-4 animate-fadeIn my-auto">
                <div className={`grid gap-6 w-full mx-auto ${
                  count === 1
                    ? 'grid-cols-1 max-w-2xl'
                    : count === 2
                    ? 'grid-cols-1 md:grid-cols-2 max-w-5xl'
                    : 'grid-cols-1 md:grid-cols-3 max-w-7xl'
                }`}>
                  {findingsList.map((item, idx) => {
                    const tf = currentOverride.imageTransforms?.[idx] || { scale: 1, offsetX: 0, offsetY: 0 };
                    const cardProps = getItemProps(idx);
                    const isTargetedInEditMode = isEditMode && selectedCardIndices.includes(idx);

                    return (
                      <div key={idx} className={`flex flex-col space-y-3 items-center relative transition-all duration-200 ${
                        isTargetedInEditMode ? 'ring-2 ring-purple-500/80 ring-offset-2 rounded-3xl p-1 bg-purple-50/30' : ''
                      }`}>
                        {/* Target Badge in Edit Mode */}
                        {isEditMode && (
                          <div className="absolute -top-3 left-2 z-20">
                            <button
                              type="button"
                              onClick={() => {
                                if (selectedCardIndices.includes(idx)) {
                                  if (selectedCardIndices.length > 1) {
                                    setSelectedCardIndices(selectedCardIndices.filter((i) => i !== idx));
                                  }
                                } else {
                                  setSelectedCardIndices([...selectedCardIndices, idx]);
                                }
                              }}
                              className={`px-2 py-0.5 rounded-full text-[10px] font-black shadow-xs flex items-center gap-1 cursor-pointer transition ${
                                isTargetedInEditMode ? 'bg-purple-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                              }`}
                            >
                              <span>Card {idx + 1}</span>
                              {isTargetedInEditMode && <Check size={10} />}
                            </button>
                          </div>
                        )}

                        {/* TOP: Image Box with crisp white border and soft shadow - DYNAMIC SIZE */}
                        <div
                          style={{
                            height: `${cardProps.imgHeight}px`,
                            width: `${cardProps.imgWidthPct}%`
                          }}
                          onClick={() => setViewerState({ isOpen: true, images: findingsList.map((f) => f.imageUrl), index: idx })}
                          className="bg-white p-2.5 rounded-2xl border-4 border-white shadow-xl overflow-hidden relative cursor-pointer group flex items-center justify-center transition-all duration-150"
                        >
                          <div className="w-full h-full overflow-hidden rounded-xl flex items-center justify-center bg-gray-900">
                            <img
                              src={item.imageUrl}
                              alt={`Finding ${idx + 1}`}
                              style={{
                                transform: `scale(${tf.scale}) translate(${tf.offsetX}px, ${tf.offsetY}px)`,
                                transformOrigin: 'center'
                              }}
                              className="w-full h-full object-cover transition-transform duration-200"
                            />
                          </div>
                        </div>

                        {/* BOTTOM: Checklist Details Box with DYNAMIC SIZE, TEXT SIZE & COLOR */}
                        <div
                          style={{
                            height: `${cardProps.txtHeight}px`,
                            width: `${cardProps.txtWidthPct}%`
                          }}
                          className="bg-[#f6f6f4] border border-[#e0ddd4] p-3 rounded-2xl text-left flex flex-col justify-between overflow-hidden shadow-2xs transition-all duration-150"
                        >
                          <div>
                            <h3 
                              style={cardProps.txtColorStyle}
                              className={`leading-snug line-clamp-3 ${cardProps.txtSizeClass}`}
                            >
                              {item.question}
                            </h3>
                            {item.observation && (
                              <p className="text-[10px] font-medium text-gray-500 line-clamp-1 bg-white/80 px-2 py-0.5 rounded-md border border-gray-200/80 mt-1">
                                <span className="font-bold text-purple-700 mr-1">Note:</span>{item.observation}
                              </p>
                            )}
                          </div>

                          {/* Metric / Score Details Box with Dynamic Dimensions, Text Size & Color */}
                          <div 
                            style={{
                              height: `${cardProps.scoreHeight}px`,
                              width: `${cardProps.scoreWidthPct}%`
                            }}
                            className="bg-white rounded-xl p-2 border border-gray-200 grid grid-cols-3 gap-1 text-center items-center overflow-hidden transition-all duration-150 mx-auto"
                          >
                            <div>
                              <div className={`text-gray-400 uppercase ${cardProps.scoreLabelClass}`}>Audited</div>
                              <div style={cardProps.scoreColorStyle} className={cardProps.scoreValueClass}>{item.totalAudits} Times</div>
                            </div>
                            <div className="border-x border-gray-100">
                              <div className={`text-gray-400 uppercase ${cardProps.scoreLabelClass}`}>Marked NO</div>
                              <div className={`text-red-600 ${cardProps.scoreValueClass}`}>{item.noCount} Times</div>
                            </div>
                            <div>
                              <div className={`text-gray-400 uppercase ${cardProps.scoreLabelClass}`}>Score</div>
                              <div className={`text-emerald-700 ${cardProps.scoreValueClass}`}>{item.scorePercent}%</div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Fullscreen Controls */}
        <div className="flex items-center justify-between max-w-7xl mx-auto w-full px-2">
          <button
            type="button"
            disabled={currentSlideIndex === 0}
            onClick={() => setCurrentSlideIndex((prev) => Math.max(prev - 1, 0))}
            className="px-6 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-black disabled:opacity-30 transition flex items-center gap-2 cursor-pointer"
          >
            <ChevronLeft size={20} /> Previous
          </button>

          <span className="text-xs text-gray-400 font-bold hidden sm:inline">
            Press ← → Arrow keys to navigate slides
          </span>

          <button
            type="button"
            disabled={currentSlideIndex === slides.length - 1}
            onClick={() => setCurrentSlideIndex((prev) => Math.min(prev + 1, slides.length - 1))}
            className="px-6 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-black disabled:opacity-30 transition flex items-center gap-2 cursor-pointer shadow-lg"
          >
            Next <ChevronRight size={20} />
          </button>
        </div>

        <ImageViewerModal
          isOpen={viewerState.isOpen}
          images={viewerState.images}
          initialIndex={viewerState.index}
          onClose={() => setViewerState({ ...viewerState, isOpen: false })}
        />
      </div>
    );
  }

  // Standard Page View Rendering
  return (
    <div ref={containerRef} className="p-3 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 animate-fadeIn">
      {/* Header Card */}
      <div className="bg-white border-[#ded7c8] p-4 sm:p-6 rounded-2xl sm:rounded-3xl shadow-sm border">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-[#222a23] tracking-tight flex items-center gap-2.5">
              <Presentation className="text-purple-600 shrink-0" size={26} />
              Presentation Folder
            </h2>
            <p className="text-xs sm:text-sm font-bold text-[#687769] mt-0.5">
              Executive slideshow & section-wise inspection reports
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {/* Timeframe selector */}
            <div className="flex bg-[#f4f1ea] p-1 rounded-xl border border-[#ded7c8] flex-1 sm:flex-initial">
              {(['daily', 'weekly', 'monthly'] as const).map((tf) => (
                <button
                  key={tf}
                  onClick={() => setTimeframe(tf)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black transition capitalize flex-1 text-center cursor-pointer ${
                    timeframe === tf ? 'bg-[#3c4e3f] text-white shadow-md' : 'text-[#687769] hover:bg-black/5'
                  }`}
                >
                  {tf}
                </button>
              ))}
            </div>

            {/* Edit Presentation Button */}
            <button
              type="button"
              onClick={() => setIsEditMode(!isEditMode)}
              className={`p-2 sm:px-3 rounded-xl text-xs font-black border transition flex items-center gap-1.5 cursor-pointer ${
                isEditMode
                  ? 'bg-amber-500 text-white border-amber-600 shadow-md'
                  : 'bg-white text-gray-700 border-[#ded7c8] hover:bg-amber-50 hover:text-amber-700'
              }`}
              title="Edit Slide Text & Layout"
            >
              <Edit3 size={16} />
              <span>{isEditMode ? 'Done Editing' : 'Edit Presentation'}</span>
            </button>

            {/* View Mode Switcher */}
            <button
              type="button"
              onClick={() => setViewMode(viewMode === 'carousel' ? 'grid' : 'carousel')}
              className={`p-2 rounded-xl text-xs font-black border transition flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-purple-600 text-white border-purple-700'
                  : 'bg-white text-gray-700 border-[#ded7c8] hover:bg-gray-50'
              }`}
              title="Toggle Overview Grid"
            >
              <Grid size={16} />
              <span className="hidden sm:inline">{viewMode === 'carousel' ? 'Grid Overview' : 'Slideshow'}</span>
            </button>

            {/* Fullscreen Button */}
            <button
              type="button"
              onClick={toggleFullscreen}
              className="p-2 sm:px-3 bg-purple-100 hover:bg-purple-200 text-purple-800 rounded-xl font-black text-xs border border-purple-200 transition flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Maximize2 size={16} />
              <span className="hidden sm:inline">Fullscreen</span>
            </button>
          </div>
        </div>
      </div>

      {/* Smart Filters Bar */}
      <div className="bg-white border-[#ded7c8] p-3 sm:p-4 rounded-2xl sm:rounded-3xl shadow-sm border flex flex-wrap items-center gap-2.5 sm:gap-4">
        <div className="flex items-center gap-1.5">
          <Filter size={15} className="text-purple-500" />
          <span className="text-xs sm:text-sm font-black text-gray-700">Presentation Filters:</span>
        </div>

        {/* Date Selector */}
        <div className="flex items-center gap-1.5 bg-[#faf8f5] border border-[#ded7c8] px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl">
          <Calendar size={13} className="text-[#3c4e3f]" />
          <span className="text-[11px] sm:text-xs font-black text-gray-700">Date:</span>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="bg-white text-gray-800 font-bold rounded-lg px-1.5 py-0.5 text-xs border border-[#ded7c8] outline-none cursor-pointer"
          />
        </div>

        {/* Section Filter */}
        <select
          value={filterSection}
          onChange={(e) => setFilterSection(e.target.value)}
          className="bg-[#faf8f5] border border-[#ded7c8] text-gray-800 font-bold rounded-xl px-2.5 py-1.5 outline-none text-xs"
        >
          {sectionsList.map((s) => (
            <option key={s} value={s}>{s === 'All' ? 'All Sections' : `${s} Section`}</option>
          ))}
        </select>

        {/* Floor Filter */}
        {(filterSection === 'All' || filterSection === 'Sewing') && floorsList.length > 1 && (
          <select
            value={filterFloor}
            onChange={(e) => setFilterFloor(e.target.value)}
            className="bg-[#faf8f5] border border-[#ded7c8] text-gray-800 font-bold rounded-xl px-2.5 py-1.5 outline-none text-xs"
          >
            {floorsList.map((f) => (
              <option key={f} value={f}>{f === 'All' ? 'All Floors' : `${f} Floor`}</option>
            ))}
          </select>
        )}

        {/* Line Filter */}
        {(filterSection === 'All' || filterSection === 'Sewing') && linesList.length > 1 && (
          <select
            value={filterLine}
            onChange={(e) => setFilterLine(e.target.value)}
            className="bg-[#faf8f5] border border-[#ded7c8] text-gray-800 font-bold rounded-xl px-2.5 py-1.5 outline-none text-xs"
          >
            {linesList.map((l) => (
              <option key={l} value={l}>{l === 'All' ? 'All Lines' : `Line ${l}`}</option>
            ))}
          </select>
        )}

        <div className="ml-auto text-xs font-black text-purple-600 bg-purple-50 px-3 py-1 rounded-full border border-purple-200">
          {slides.length} Presentation Slides Total
        </div>
      </div>

      {/* Loading state */}
      {loading ? (
        <div className="flex justify-center items-center py-20">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-purple-600"></div>
        </div>
      ) : slides.length === 0 ? (
        <div className="bg-white p-12 rounded-3xl border border-[#ded7c8] text-center shadow-sm space-y-3">
          <Presentation size={36} className="mx-auto text-gray-300" />
          <h3 className="text-lg font-black text-gray-800">No Inspection Findings for Selected Filters</h3>
          <p className="text-xs font-semibold text-gray-500 max-w-md mx-auto">
            Try selecting a different date, timeframe, or section filter to view presentation slides.
          </p>
        </div>
      ) : viewMode === 'grid' ? (
        /* Grid Overview Mode */
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {slides.map((slide, idx) => (
              <div
                key={slide.id}
                onClick={() => {
                  setCurrentSlideIndex(idx);
                  setViewMode('carousel');
                }}
                className={`p-4 rounded-2xl border transition cursor-pointer flex flex-col justify-between h-52 group shadow-xs hover:shadow-md ${
                  slide.type === 'intro'
                    ? 'bg-gradient-to-br from-[#222a23] to-[#3c4e3f] text-white border-[#3c4e3f]'
                    : 'bg-white text-gray-900 border-[#ded7c8] hover:border-purple-400'
                }`}
              >
                <div>
                  <div className="flex justify-between items-center mb-2 text-[10px] font-black uppercase tracking-wider">
                    <span className={slide.type === 'intro' ? 'text-amber-400' : 'text-purple-600'}>
                      Slide {idx + 1} • {slide.type === 'intro' ? 'SECTION SUMMARY' : `${slide.findings?.length || 0} ITEMS`}
                    </span>
                    <span className="opacity-75">{slide.line ? `Line ${slide.line}` : slide.section}</span>
                  </div>

                  {slide.type === 'intro' ? (
                    <div>
                      <h4 className="text-base font-black leading-tight text-white mb-1">
                        {slide.section} {slide.floor ? `— ${slide.floor}` : ''} {slide.line ? `(Line ${slide.line})` : ''}
                      </h4>
                      <p className="text-xs text-emerald-300 font-bold mt-2">
                        Score: {slide.stats?.scorePercent}% • {slide.stats?.findingCount} Photos
                      </p>
                    </div>
                  ) : (
                    <div>
                      <p className="text-xs font-black line-clamp-2 text-gray-800 mb-2">
                        {slide.findings?.[0]?.question || 'Finding Slide'}
                      </p>
                      {slide.findings && slide.findings.length > 0 && (
                        <div className="grid grid-cols-3 gap-1 h-16 w-full rounded-lg overflow-hidden bg-gray-100 p-1 border">
                          {slide.findings.slice(0, 3).map((f, i) => (
                            <img
                              key={i}
                              src={f.imageUrl}
                              alt="preview"
                              className="w-full h-full object-cover rounded"
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="text-[10px] font-bold text-right opacity-60 mt-2">Click to view slide</div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Slideshow View Mode */
        <div className="space-y-4">
          {/* Edit Toolbar Panel if isEditMode is active */}
          {isEditMode && currentSlide && (
            <div className="bg-amber-50/95 border border-amber-300 p-4 rounded-2xl space-y-3.5 animate-fadeIn shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-200/80 pb-3">
                <div className="flex items-center gap-2">
                  <Edit3 size={18} className="text-amber-800 shrink-0" />
                  <div>
                    <h4 className="text-xs font-black text-amber-950 uppercase tracking-wide">Presentation Edit Section — Slide {currentSlideIndex + 1}</h4>
                    <p className="text-[11px] font-semibold text-amber-800">
                      Select target cards below to customize Image Box, Question Text Box, and Score Box dimensions, text size, and colors.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (!currentSlide) return;
                      setSlideOverrides((prev) => {
                        const copy = { ...prev };
                        delete copy[currentSlide.id];
                        return copy;
                      });
                    }}
                    className="px-2.5 py-1 bg-white hover:bg-red-50 text-red-700 rounded-lg text-xs font-bold border border-red-200 transition flex items-center gap-1 cursor-pointer shadow-2xs"
                  >
                    <RotateCcw size={12} /> Reset Formatting
                  </button>
                </div>
              </div>

              {/* TARGET CARD SELECTOR BAR */}
              {count > 0 && (
                <div className="flex flex-wrap items-center gap-2 bg-white/90 p-2.5 rounded-xl border border-amber-200">
                  <span className="text-[11px] font-black uppercase text-amber-950 flex items-center gap-1">
                    <CheckSquare size={13} className="text-amber-700" /> Apply Changes To:
                  </span>

                  {/* All Items Toggle */}
                  <button
                    type="button"
                    onClick={() => setSelectedCardIndices(Array.from({ length: count }, (_, i) => i))}
                    className={`px-3 py-1 rounded-lg text-xs font-black transition cursor-pointer border ${
                      selectedCardIndices.length === count
                        ? 'bg-purple-700 text-white border-purple-800 shadow-2xs'
                        : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-100'
                    }`}
                  >
                    All Items ({count})
                  </button>

                  {/* Individual Card Multi-select Buttons */}
                  {findingsList.map((_, idx) => {
                    const isSelected = selectedCardIndices.includes(idx);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          if (isSelected) {
                            if (selectedCardIndices.length > 1) {
                              setSelectedCardIndices(selectedCardIndices.filter((i) => i !== idx));
                            }
                          } else {
                            setSelectedCardIndices([...selectedCardIndices, idx]);
                          }
                        }}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer border flex items-center gap-1.5 ${
                          isSelected
                            ? 'bg-amber-600 text-white border-amber-700 shadow-2xs'
                            : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        <span>Card {idx + 1}</span>
                        {isSelected && <Check size={12} />}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Slide Customization Grid (4 Columns) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                {/* 1. Image Box Controls */}
                <div className="bg-white/90 p-3 rounded-xl border border-amber-200 space-y-2 shadow-2xs">
                  <span className="font-black text-gray-800 flex items-center gap-1.5 text-[11px] uppercase tracking-wider">
                    <Crop size={14} className="text-amber-700" /> Image Box
                  </span>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-bold text-gray-700">
                      <span>Height:</span>
                      <span className="text-purple-700 font-extrabold">{firstActiveProps.imgHeight}px</span>
                    </div>
                    <input
                      type="range"
                      min={200}
                      max={650}
                      step={10}
                      value={firstActiveProps.imgHeight}
                      onChange={(e) => updateTargetedItemOverrides({ imageBoxHeight: Number(e.target.value) })}
                      className="w-full accent-purple-600 cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-bold text-gray-700">
                      <span>Width:</span>
                      <span className="text-purple-700 font-extrabold">{firstActiveProps.imgWidthPct}%</span>
                    </div>
                    <input
                      type="range"
                      min={50}
                      max={100}
                      step={5}
                      value={firstActiveProps.imgWidthPct}
                      onChange={(e) => updateTargetedItemOverrides({ imageBoxWidthPercent: Number(e.target.value) })}
                      className="w-full accent-purple-600 cursor-pointer"
                    />
                  </div>
                </div>

                {/* 2. Text Box Controls */}
                <div className="bg-white/90 p-3 rounded-xl border border-amber-200 space-y-2 shadow-2xs">
                  <span className="font-black text-gray-800 flex items-center gap-1.5 text-[11px] uppercase tracking-wider">
                    <Sliders size={14} className="text-amber-700" /> Question Text Box
                  </span>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-bold text-gray-700">
                      <span>Height:</span>
                      <span className="text-purple-700 font-extrabold">{firstActiveProps.txtHeight}px</span>
                    </div>
                    <input
                      type="range"
                      min={100}
                      max={350}
                      step={10}
                      value={firstActiveProps.txtHeight}
                      onChange={(e) => updateTargetedItemOverrides({ textBoxHeight: Number(e.target.value) })}
                      className="w-full accent-purple-600 cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-bold text-gray-700">
                      <span>Width:</span>
                      <span className="text-purple-700 font-extrabold">{firstActiveProps.txtWidthPct}%</span>
                    </div>
                    <input
                      type="range"
                      min={50}
                      max={100}
                      step={5}
                      value={firstActiveProps.txtWidthPct}
                      onChange={(e) => updateTargetedItemOverrides({ textBoxWidthPercent: Number(e.target.value) })}
                      className="w-full accent-purple-600 cursor-pointer"
                    />
                  </div>
                </div>

                {/* 3. Text Size & Color Controls */}
                <div className="bg-white/90 p-3 rounded-xl border border-amber-200 space-y-2 shadow-2xs">
                  <span className="font-black text-gray-800 flex items-center gap-1.5 text-[11px] uppercase tracking-wider">
                    <Tag size={14} className="text-amber-700" /> Text Style
                  </span>

                  <div>
                    <span className="text-[10px] font-bold text-gray-600 block mb-1">Text Size:</span>
                    <div className="flex gap-1">
                      {[
                        { id: 'xs', label: 'XS' },
                        { id: 'sm', label: 'SM' },
                        { id: 'base', label: 'MD' },
                        { id: 'lg', label: 'LG' },
                        { id: 'xl', label: 'XL' }
                      ].map((sizeObj) => (
                        <button
                          key={sizeObj.id}
                          type="button"
                          onClick={() => updateTargetedItemOverrides({ textSize: sizeObj.id as any })}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold flex-1 border transition cursor-pointer ${
                            firstActiveProps.txtSize === sizeObj.id
                              ? 'bg-purple-600 text-white border-purple-700'
                              : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                          }`}
                        >
                          {sizeObj.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold text-gray-600 block mb-1">Text Color:</span>
                    <div className="flex items-center gap-1">
                      {[
                        { color: '#374151', label: 'Gray' },
                        { color: '#000000', label: 'Black' },
                        { color: '#047857', label: 'Green' },
                        { color: '#1e3a8a', label: 'Blue' },
                        { color: '#581c87', label: 'Purple' }
                      ].map((swatch) => (
                        <button
                          key={swatch.color}
                          type="button"
                          onClick={() => updateTargetedItemOverrides({ textColor: swatch.color })}
                          style={{ backgroundColor: swatch.color }}
                          className={`w-4 h-4 rounded-full border transition cursor-pointer ${
                            firstActiveProps.txtColor === swatch.color ? 'border-purple-600 scale-125 ring-2 ring-purple-300' : 'border-white'
                          }`}
                          title={swatch.label}
                        />
                      ))}
                      <input
                        type="color"
                        value={firstActiveProps.txtColor}
                        onChange={(e) => updateTargetedItemOverrides({ textColor: e.target.value })}
                        className="w-5 h-5 rounded cursor-pointer border border-gray-300 p-0 ml-1"
                        title="Custom Color"
                      />
                    </div>
                  </div>
                </div>

                {/* 4. Score / Metrics Box Controls */}
                <div className="bg-white/90 p-3 rounded-xl border border-amber-200 space-y-2 shadow-2xs">
                  <span className="font-black text-gray-800 flex items-center gap-1.5 text-[11px] uppercase tracking-wider">
                    <Sliders size={14} className="text-amber-700" /> Score / Metrics Box
                  </span>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-bold text-gray-700">
                      <span>Height:</span>
                      <span className="text-purple-700 font-extrabold">{firstActiveProps.scoreHeight}px</span>
                    </div>
                    <input
                      type="range"
                      min={40}
                      max={120}
                      step={5}
                      value={firstActiveProps.scoreHeight}
                      onChange={(e) => updateTargetedItemOverrides({ scoreBoxHeight: Number(e.target.value) })}
                      className="w-full accent-purple-600 cursor-pointer"
                    />
                  </div>

                  <div>
                    <span className="text-[10px] font-bold text-gray-600 block mb-1">Score Text Size:</span>
                    <div className="flex gap-1">
                      {[
                        { id: 'xs', label: 'XS' },
                        { id: 'sm', label: 'SM' },
                        { id: 'base', label: 'MD' },
                        { id: 'lg', label: 'LG' }
                      ].map((sizeObj) => (
                        <button
                          key={sizeObj.id}
                          type="button"
                          onClick={() => updateTargetedItemOverrides({ scoreTextSize: sizeObj.id as any })}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold flex-1 border transition cursor-pointer ${
                            firstActiveProps.scoreTextSize === sizeObj.id
                              ? 'bg-purple-600 text-white border-purple-700'
                              : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                          }`}
                        >
                          {sizeObj.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Slide Tags Bar */}
              <div className="flex items-center gap-2 pt-1.5 border-t border-amber-200/60">
                <span className="text-[10px] font-black uppercase text-amber-900">Add Slide Tag:</span>
                <button
                  type="button"
                  onClick={() => addAnnotationToCurrentSlide('CRITICAL DEFECT', 'bg-red-600 text-white', 'text-white')}
                  className="px-2 py-0.5 bg-red-100 hover:bg-red-200 text-red-800 rounded-md text-xs font-bold border border-red-300 flex items-center gap-1 cursor-pointer"
                >
                  <Plus size={11} /> Red Flag
                </button>
                <button
                  type="button"
                  onClick={() => addAnnotationToCurrentSlide('ACTION REQUIRED', 'bg-amber-500 text-white', 'text-white')}
                  className="px-2 py-0.5 bg-amber-100 hover:bg-amber-200 text-amber-800 rounded-md text-xs font-bold border border-amber-300 flex items-center gap-1 cursor-pointer"
                >
                  <Plus size={11} /> Action Tag
                </button>
                <button
                  type="button"
                  onClick={() => addAnnotationToCurrentSlide('VERIFIED PASSED', 'bg-emerald-600 text-white', 'text-white')}
                  className="px-2 py-0.5 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 rounded-md text-xs font-bold border border-emerald-300 flex items-center gap-1 cursor-pointer"
                >
                  <Plus size={11} /> Passed Tag
                </button>
              </div>
            </div>
          )}

          {/* Main Fixed Slide Container */}
          <div className="relative rounded-3xl border border-[#ded7c8] shadow-xl overflow-hidden transition-all duration-300 min-h-[680px] sm:min-h-[720px] flex flex-col justify-between bg-white text-gray-900">
            {/* Top Slide Header */}
            <div className="p-4 sm:p-6 border-b border-gray-100 flex justify-between items-center bg-[#faf8f5]">
              <div className="flex items-center gap-3">
                <span className="px-3 py-1 rounded-full bg-purple-600 text-white font-black text-xs shadow-xs">
                  SLIDE {currentSlideIndex + 1} OF {slides.length}
                </span>

                <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-gray-700">
                  <Layers size={14} />
                  <span>{currentSlide?.section} Section</span>
                  {currentSlide?.floor && <span>• {currentSlide.floor} Floor</span>}
                  {currentSlide?.line && (
                    <span className="bg-amber-500 text-black px-2 py-0.5 rounded-md text-[11px] font-black">
                      LINE {currentSlide.line}
                    </span>
                  )}
                </div>
              </div>

              <div className="text-xs font-bold text-gray-400 hidden sm:block">
                Press ← → Arrow keys to navigate
              </div>
            </div>

            {/* Slide Body */}
            <div className="p-6 sm:p-10 flex-1 flex flex-col justify-center">
              {currentSlide?.type === 'intro' ? (
                /* INTRO SUMMARY SLIDE */
                <div className="max-w-3xl mx-auto w-full space-y-8 animate-fadeIn">
                  <div className="text-center space-y-3">
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-amber-100 text-amber-800 rounded-full border border-amber-300 text-xs font-black uppercase tracking-widest">
                      <Sparkles size={14} /> Executive Summary Slide
                    </div>
                    
                    <h1 className="text-3xl sm:text-5xl font-black text-[#222a23] tracking-tight leading-tight">
                      {currentSlide.section} Section Inspection
                    </h1>

                    {(currentSlide.floor || currentSlide.line) && (
                      <p className="text-lg sm:text-xl font-bold text-emerald-700 flex items-center justify-center gap-2">
                        <MapPin size={20} />
                        {currentSlide.floor} Floor {currentSlide.line ? `— Sewing Line ${currentSlide.line}` : ''}
                      </p>
                    )}
                  </div>

                  {/* Summary Metric Stat Cards Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="bg-[#f7f4ec] border border-[#ded7c8] p-5 rounded-2xl text-center space-y-1 shadow-xs">
                      <div className="text-3xl sm:text-4xl font-black text-emerald-700">
                        {currentSlide.stats?.scorePercent}%
                      </div>
                      <div className="text-xs font-bold text-gray-600 uppercase tracking-wider">Quality Score</div>
                    </div>

                    <div className="bg-[#f7f4ec] border border-[#ded7c8] p-5 rounded-2xl text-center space-y-1 shadow-xs">
                      <div className="text-3xl sm:text-4xl font-black text-blue-700">
                        {currentSlide.stats?.yesCount} / {currentSlide.stats?.totalEvaluated}
                      </div>
                      <div className="text-xs font-bold text-gray-600 uppercase tracking-wider">Targets Achieved</div>
                    </div>

                    <div className="bg-[#f7f4ec] border border-[#ded7c8] p-5 rounded-2xl text-center space-y-1 shadow-xs">
                      <div className="text-3xl sm:text-4xl font-black text-red-600">
                        {currentSlide.stats?.noCount}
                      </div>
                      <div className="text-xs font-bold text-gray-600 uppercase tracking-wider">Defects / No Count</div>
                    </div>

                    <div className="bg-[#f7f4ec] border border-[#ded7c8] p-5 rounded-2xl text-center space-y-1 shadow-xs">
                      <div className="text-3xl sm:text-4xl font-black text-purple-700">
                        {currentSlide.stats?.findingCount}
                      </div>
                      <div className="text-xs font-bold text-gray-600 uppercase tracking-wider">Evidence Photos</div>
                    </div>
                  </div>

                  <div className="bg-gray-50 border border-gray-200 p-4 rounded-2xl text-center text-xs sm:text-sm font-semibold text-gray-600">
                    Audit summary for <span className="font-bold text-gray-900">{date}</span> ({timeframe} period). Use the controls below to review findings.
                  </div>
                </div>
              ) : (
                /* FINDING SLIDE WITH EXACT MATCHING IMAGE AND DETAIL BOX LAYOUT */
                <div className="space-y-6 animate-fadeIn">
                  {/* Display Custom PowerPoint-style Annotations/Tags */}
                  {currentOverride.annotations && currentOverride.annotations.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pb-2">
                      {currentOverride.annotations.map((ann) => (
                        <div key={ann.id} className={`${ann.bg} ${ann.textColor} px-3 py-1 rounded-lg text-xs font-black shadow-xs flex items-center gap-1.5`}>
                          <span>{ann.text}</span>
                          {isEditMode && (
                            <button
                              type="button"
                              onClick={() => removeAnnotation(ann.id)}
                              className="text-white hover:text-red-200 cursor-pointer"
                            >
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Adaptive Grid: 3 items (3 columns), 2 items (2 columns), 1 item (1 column hero) */}
                  <div className={`grid gap-6 w-full mx-auto ${
                    count === 1
                      ? 'grid-cols-1 max-w-2xl'
                      : count === 2
                      ? 'grid-cols-1 md:grid-cols-2 max-w-5xl'
                      : 'grid-cols-1 md:grid-cols-3 max-w-7xl'
                  }`}>
                    {findingsList.map((item, idx) => {
                      const tf = currentOverride.imageTransforms?.[idx] || { scale: 1, offsetX: 0, offsetY: 0 };
                      const cardProps = getItemProps(idx);
                      const isTargetedInEditMode = isEditMode && selectedCardIndices.includes(idx);

                      return (
                        <div key={idx} className={`flex flex-col space-y-3 items-center relative transition-all duration-200 ${
                          isTargetedInEditMode ? 'ring-2 ring-purple-500/80 ring-offset-2 rounded-3xl p-1 bg-purple-50/30' : ''
                        }`}>
                          {/* Target Badge in Edit Mode */}
                          {isEditMode && (
                            <div className="absolute -top-3 left-2 z-20">
                              <button
                                type="button"
                                onClick={() => {
                                  if (selectedCardIndices.includes(idx)) {
                                    if (selectedCardIndices.length > 1) {
                                      setSelectedCardIndices(selectedCardIndices.filter((i) => i !== idx));
                                    }
                                  } else {
                                    setSelectedCardIndices([...selectedCardIndices, idx]);
                                  }
                                }}
                                className={`px-2 py-0.5 rounded-full text-[10px] font-black shadow-xs flex items-center gap-1 cursor-pointer transition ${
                                  isTargetedInEditMode ? 'bg-purple-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                                }`}
                              >
                                <span>Card {idx + 1}</span>
                                {isTargetedInEditMode && <Check size={10} />}
                              </button>
                            </div>
                          )}

                          {/* TOP: Image Box with crisp white border and soft shadow - DYNAMIC SIZE */}
                          <div
                            style={{
                              height: `${cardProps.imgHeight}px`,
                              width: `${cardProps.imgWidthPct}%`
                            }}
                            className="bg-white p-2.5 rounded-2xl border-4 border-white shadow-xl overflow-hidden relative group flex items-center justify-center transition-all duration-150"
                          >
                            <div className="w-full h-full overflow-hidden rounded-xl flex items-center justify-center bg-gray-900 relative">
                              <img
                                src={item.imageUrl}
                                alt={`Finding ${idx + 1}`}
                                style={{
                                  transform: `scale(${tf.scale}) translate(${tf.offsetX}px, ${tf.offsetY}px)`,
                                  transformOrigin: 'center'
                                }}
                                className="w-full h-full object-cover transition-transform duration-200"
                              />

                              {/* Hover Zoom Overlay */}
                              <div
                                onClick={() => setViewerState({ isOpen: true, images: findingsList.map((f) => f.imageUrl), index: idx })}
                                className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-bold gap-1 cursor-pointer"
                              >
                                <Maximize size={16} /> Zoom Photo
                              </div>

                              {/* Edit Mode Crop / Pan Trigger */}
                              {isEditMode && (
                                <button
                                  type="button"
                                  onClick={() => setCroppingImage({ slideId: currentSlide.id, imageIndex: idx, imageUrl: item.imageUrl })}
                                  className="absolute top-2 right-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-black px-2.5 py-1.5 rounded-xl border border-amber-300 shadow-md flex items-center gap-1 z-10 cursor-pointer"
                                >
                                  <Crop size={14} /> Crop / Pan
                                </button>
                              )}
                            </div>
                          </div>

                          {/* BOTTOM: Checklist Details Box with DYNAMIC SIZE, TEXT SIZE & COLOR */}
                          <div
                            style={{
                              height: `${cardProps.txtHeight}px`,
                              width: `${cardProps.txtWidthPct}%`
                            }}
                            className="bg-[#f6f6f4] border border-[#e0ddd4] p-3 rounded-2xl text-left flex flex-col justify-between overflow-hidden shadow-2xs transition-all duration-150"
                          >
                            <div>
                              <h3 
                                style={cardProps.txtColorStyle}
                                className={`leading-snug line-clamp-3 ${cardProps.txtSizeClass}`}
                              >
                                {item.question}
                              </h3>
                              {item.observation && (
                                <p className="text-[10px] font-medium text-gray-500 line-clamp-1 bg-white/80 px-2 py-0.5 rounded-md border border-gray-200/80 mt-1">
                                  <span className="font-bold text-purple-700 mr-1">Note:</span>{item.observation}
                                </p>
                              )}
                            </div>

                            {/* Metric / Score Details Box with Dynamic Dimensions, Text Size & Color */}
                            <div 
                              style={{
                                height: `${cardProps.scoreHeight}px`,
                                width: `${cardProps.scoreWidthPct}%`
                              }}
                              className="bg-white rounded-xl p-2 border border-gray-200 grid grid-cols-3 gap-1 text-center items-center overflow-hidden transition-all duration-150 mx-auto"
                            >
                              <div>
                                <div className={`text-gray-400 uppercase ${cardProps.scoreLabelClass}`}>Audited</div>
                                <div style={cardProps.scoreColorStyle} className={cardProps.scoreValueClass}>{item.totalAudits} Times</div>
                              </div>
                              <div className="border-x border-gray-100">
                                <div className={`text-gray-400 uppercase ${cardProps.scoreLabelClass}`}>Marked NO</div>
                                <div className={`text-red-600 ${cardProps.scoreValueClass}`}>{item.noCount} Times</div>
                              </div>
                              <div>
                                <div className={`text-gray-400 uppercase ${cardProps.scoreLabelClass}`}>Score</div>
                                <div className={`text-emerald-700 ${cardProps.scoreValueClass}`}>{item.scorePercent}%</div>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Carousel Navigation Controls */}
            <div className="p-4 sm:p-6 border-t border-gray-100 bg-[#faf8f5] flex flex-wrap items-center justify-between gap-4">
              <button
                type="button"
                disabled={currentSlideIndex === 0}
                onClick={() => setCurrentSlideIndex((prev) => Math.max(prev - 1, 0))}
                className="px-5 py-2.5 rounded-2xl bg-white text-gray-900 border border-gray-200 font-black text-sm hover:bg-gray-50 disabled:opacity-40 transition flex items-center gap-2 cursor-pointer shadow-xs"
              >
                <ChevronLeft size={18} /> Previous Slide
              </button>

              {/* Slide Jump Selector */}
              <div className="flex items-center gap-2">
                <select
                  value={currentSlideIndex}
                  onChange={(e) => setCurrentSlideIndex(Number(e.target.value))}
                  className="bg-white text-gray-900 border border-gray-300 font-bold text-xs rounded-xl px-3 py-2 outline-none cursor-pointer"
                >
                  {slides.map((s, idx) => (
                    <option key={s.id} value={idx}>
                      Slide {idx + 1}: {s.type === 'intro' ? `[SUMMARY] ${s.section}` : `${s.findings?.length || 0} Findings (${s.section})`}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                disabled={currentSlideIndex === slides.length - 1}
                onClick={() => setCurrentSlideIndex((prev) => Math.min(prev + 1, slides.length - 1))}
                className="px-6 py-2.5 rounded-2xl bg-purple-600 text-white font-black text-sm hover:bg-purple-700 disabled:opacity-40 transition flex items-center gap-2 cursor-pointer shadow-md"
              >
                Next Slide <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Image Crop / Zoom / Pan Editing Modal */}
      {croppingImage && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 space-y-6 border border-gray-200 shadow-2xl relative">
            <div className="flex justify-between items-center border-b border-gray-100 pb-3">
              <div className="flex items-center gap-2 text-gray-900">
                <Crop size={20} className="text-amber-600" />
                <h3 className="font-black text-lg">Crop, Zoom & Position Image</h3>
              </div>
              <button
                type="button"
                onClick={() => setCroppingImage(null)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-full cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            {/* Live Interactive Crop Preview Box */}
            <div className="w-full h-64 bg-gray-900 rounded-2xl overflow-hidden border-4 border-amber-400 relative flex items-center justify-center">
              {(() => {
                const tf = slideOverrides[croppingImage.slideId]?.imageTransforms?.[croppingImage.imageIndex] || { scale: 1, offsetX: 0, offsetY: 0 };
                return (
                  <img
                    src={croppingImage.imageUrl}
                    alt="Crop preview"
                    style={{
                      transform: `scale(${tf.scale}) translate(${tf.offsetX}px, ${tf.offsetY}px)`,
                      transformOrigin: 'center'
                    }}
                    className="w-full h-full object-cover transition-transform duration-75"
                  />
                );
              })()}
              <div className="absolute inset-0 border-2 border-dashed border-white/50 pointer-events-none flex items-center justify-center text-white/70 text-xs font-bold">
                Slide Frame Preview Area
              </div>
            </div>

            {/* Controls Sliders */}
            <div className="space-y-4">
              {(() => {
                const tf = slideOverrides[croppingImage.slideId]?.imageTransforms?.[croppingImage.imageIndex] || { scale: 1, offsetX: 0, offsetY: 0 };
                return (
                  <>
                    {/* Zoom Level Slider */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-black text-gray-700">
                        <span className="flex items-center gap-1"><ZoomIn size={14} /> Zoom Level</span>
                        <span className="text-amber-600 font-bold">{Math.round(tf.scale * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min="1"
                        max="3"
                        step="0.05"
                        value={tf.scale}
                        onChange={(e) => updateImageTransform(croppingImage.slideId, croppingImage.imageIndex, { scale: parseFloat(e.target.value) })}
                        className="w-full accent-amber-500 cursor-pointer"
                      />
                    </div>

                    {/* Horizontal Offset Slider */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-black text-gray-700">
                        <span className="flex items-center gap-1"><Move size={14} /> Move Horizontal (Left / Right)</span>
                        <span className="text-amber-600 font-bold">{tf.offsetX}px</span>
                      </div>
                      <input
                        type="range"
                        min="-150"
                        max="150"
                        step="1"
                        value={tf.offsetX}
                        onChange={(e) => updateImageTransform(croppingImage.slideId, croppingImage.imageIndex, { offsetX: parseInt(e.target.value) })}
                        className="w-full accent-amber-500 cursor-pointer"
                      />
                    </div>

                    {/* Vertical Offset Slider */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-black text-gray-700">
                        <span className="flex items-center gap-1"><Move size={14} /> Move Vertical (Up / Down)</span>
                        <span className="text-amber-600 font-bold">{tf.offsetY}px</span>
                      </div>
                      <input
                        type="range"
                        min="-150"
                        max="150"
                        step="1"
                        value={tf.offsetY}
                        onChange={(e) => updateImageTransform(croppingImage.slideId, croppingImage.imageIndex, { offsetY: parseInt(e.target.value) })}
                        className="w-full accent-amber-500 cursor-pointer"
                      />
                    </div>

                    {/* Action buttons */}
                    <div className="flex justify-between items-center pt-2">
                      <button
                        type="button"
                        onClick={() => updateImageTransform(croppingImage.slideId, croppingImage.imageIndex, { scale: 1, offsetX: 0, offsetY: 0 })}
                        className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw size={14} /> Reset Fit
                      </button>

                      <button
                        type="button"
                        onClick={() => setCroppingImage(null)}
                        className="px-5 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer shadow-md"
                      >
                        <Check size={16} /> Apply Crop Settings
                      </button>
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* Full Resolution Zoom Modal */}
      <ImageViewerModal
        isOpen={viewerState.isOpen}
        images={viewerState.images}
        initialIndex={viewerState.index}
        onClose={() => setViewerState({ ...viewerState, isOpen: false })}
      />
    </div>
  );
}
