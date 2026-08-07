import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight, CheckCircle2, Eye, Layers, Target, Trophy, ShieldAlert, ArrowUpRight, BarChart2 } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, LabelList } from 'recharts';

export interface LineCardData {
  floor: string;
  line: string;
  totalTarget?: number;
  target?: number;
  totalAchieved?: number;
  achieved?: number;
  totalNo?: number;
  score: number;
  auditsCount?: number;
  formattedTime?: string;
  [key: string]: any;
}

interface LineCoverflowCarouselProps {
  floorName: string;
  lines: LineCardData[];
  theme: 'blue' | 'green';
  onSelectCard: (card: LineCardData) => void;
}

export const LineCoverflowCarousel: React.FC<LineCoverflowCarouselProps> = ({
  floorName,
  lines,
  theme,
  onSelectCard,
}) => {
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(true);
  const touchStartX = useRef<number | null>(null);
  const autoPlayIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const resumeTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleNext = useCallback(() => {
    setActiveIndex((prev) => (prev < lines.length - 1 ? prev + 1 : 0));
  }, [lines.length]);

  const handlePrev = useCallback(() => {
    setActiveIndex((prev) => (prev > 0 ? prev - 1 : lines.length - 1));
  }, [lines.length]);

  useEffect(() => {
    if (isAutoPlaying && lines.length > 1) {
      autoPlayIntervalRef.current = setInterval(handleNext, 3000);
    }
    return () => {
      if (autoPlayIntervalRef.current) clearInterval(autoPlayIntervalRef.current);
    };
  }, [isAutoPlaying, handleNext, lines.length]);

  const pauseAndResetResumeTimer = useCallback(() => {
    setIsAutoPlaying(false);
    if (resumeTimeoutRef.current) clearTimeout(resumeTimeoutRef.current);
    resumeTimeoutRef.current = setTimeout(() => {
      setIsAutoPlaying(true);
    }, 5 * 60 * 1000); // 5 minutes
  }, []);

  if (!lines || lines.length === 0) {
    return (
      <div className="p-6 bg-white/60 rounded-2xl border border-[#ded7c8] text-center text-gray-500 font-bold text-sm">
        No line data available for {floorName} Floor
      </div>
    );
  }

  const handleTouchStart = (e: React.TouchEvent) => {
    pauseAndResetResumeTimer();
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 40) {
      if (diff > 0) {
        handleNext();
      } else {
        handlePrev();
      }
    }
    touchStartX.current = null;
  };

  const handleInteraction = () => {
    pauseAndResetResumeTimer();
  };

  const isBlue = theme === 'blue';

  // Construct chart dataset for Target vs Achieved comparison chart below cards
  const chartData = lines.map((card) => {
    const target = card.totalTarget ?? card.target ?? 0;
    const totalNo = card.totalNo ?? 0;
    const achieved = card.totalAchieved ?? card.achieved ?? Math.max(0, target - totalNo);
    const lineNum = card.line.toLowerCase().replace('line', '').trim().toUpperCase();
    const lineName = `Line ${lineNum || card.line}`;
    return {
      name: lineName,
      Target: target,
      Achieved: achieved,
      'No Issues': totalNo,
      Score: card.score || (target > 0 ? Math.round((achieved / target) * 100) : 0),
    };
  });

  return (
    <div className="space-y-4 my-6" onTouchStart={handleInteraction} onClick={handleInteraction} onMouseMove={handleInteraction}>
      {/* Carousel Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2.5">
          <div className={`p-2 rounded-xl text-white shadow-xs ${isBlue ? 'bg-gradient-to-br from-cyan-600 to-blue-700' : 'bg-gradient-to-br from-emerald-600 to-teal-700'}`}>
            <Layers size={18} />
          </div>
          <div>
            <h4 className="font-black text-sm sm:text-base text-[#222a23] tracking-tight flex items-center gap-2">
              {floorName} Floor Line Carousel
              <span className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full ${isBlue ? 'bg-blue-100 text-blue-800 border border-blue-200' : 'bg-emerald-100 text-emerald-800 border border-emerald-200'}`}>
                {lines.length} Lines
              </span>
            </h4>
            <p className="text-[11px] font-semibold text-[#687769]">
              Swipe or click to browse • Tap active middle card to view checkpoint details
            </p>
          </div>
        </div>

        {/* Navigation Controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handlePrev}
            className="p-1.5 bg-white hover:bg-gray-100 text-gray-800 rounded-xl border border-[#ded7c8] shadow-2xs transition active:scale-95 cursor-pointer"
            aria-label="Previous Line"
          >
            <ChevronLeft size={16} />
          </button>
          <span className="text-xs font-black px-2.5 py-1 bg-white rounded-xl border border-[#ded7c8] text-[#222a23] shadow-2xs">
            {activeIndex + 1} / {lines.length}
          </span>
          <button
            type="button"
            onClick={handleNext}
            className="p-1.5 bg-white hover:bg-gray-100 text-gray-800 rounded-xl border border-[#ded7c8] shadow-2xs transition active:scale-95 cursor-pointer"
            aria-label="Next Line"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* 3D Coverflow Container */}
      <div
        className="relative w-full overflow-hidden py-4 px-2 flex justify-center items-center min-h-[300px] sm:min-h-[320px] bg-gradient-to-b from-[#2a382d]/5 via-[#2a382d]/2 to-transparent rounded-3xl border border-[#ded7c8]/80 shadow-inner select-none"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        style={{ perspective: '1000px', touchAction: 'pan-y' }}
      >
        <div className="relative w-full max-w-4xl h-[260px] sm:h-[280px] flex justify-center items-center">
          {lines.map((card, index) => {
            const offset = index - activeIndex;
            const absOffset = Math.abs(offset);

            // Hide cards that are far away to prevent mobile GPU slowdown
            if (absOffset > 3) return null;

            const isMiddle = index === activeIndex;

            // Extract metrics safely (Achieved = Target - No Count)
            const target = card.totalTarget ?? card.target ?? 0;
            const totalNo = card.totalNo ?? 0;
            const achieved = card.totalAchieved ?? card.achieved ?? Math.max(0, target - totalNo);
            const score = card.score ?? (target > 0 ? Math.round((achieved / target) * 100) : 0);

            // Calculate 3D transforms
            let rotateY = 0;
            let translateX = 0;
            let scale = 1;
            let zIndex = 10;

            if (isMiddle) {
              rotateY = 0;
              translateX = 0;
              scale = 1.06;
              zIndex = 30;
            } else if (offset < 0) {
              rotateY = Math.min(28, 16 + absOffset * 4);
              translateX = -Math.min(260, 110 * absOffset + 35);
              scale = Math.max(0.75, 0.9 - absOffset * 0.07);
              zIndex = 30 - absOffset;
            } else {
              rotateY = -Math.min(28, 16 + absOffset * 4);
              translateX = Math.min(260, 110 * absOffset + 35);
              scale = Math.max(0.75, 0.9 - absOffset * 0.07);
              zIndex = 30 - absOffset;
            }

            // Opaque solid pastel card backgrounds
            const cardBgColor = isBlue ? 'bg-[#dbeafe]' : 'bg-[#dcfce7]';
            const accentTextColor = isBlue ? 'text-[#0284c7]' : 'text-[#15803d]';
            const badgeBgColor = isBlue ? 'bg-[#0284c7] text-white' : 'bg-[#15803d] text-white';

            const lineTitleNum = card.line.toLowerCase().replace('line', '').trim().toUpperCase();

            return (
              <motion.div
                key={`${card.floor}_${card.line}`}
                onClick={() => {
                  if (isMiddle) {
                    onSelectCard(card);
                  } else {
                    setActiveIndex(index);
                  }
                }}
                animate={{
                  rotateY,
                  x: translateX,
                  scale,
                  opacity: 1,
                }}
                transition={{
                  type: 'spring',
                  stiffness: 280,
                  damping: 24,
                  mass: 0.6,
                }}
                style={{
                  zIndex,
                  transformStyle: 'preserve-3d',
                  WebkitTransformStyle: 'preserve-3d',
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  willChange: 'transform, opacity',
                  transform: 'translateZ(0)',
                  WebkitFontSmoothing: 'antialiased',
                }}
                className={`absolute w-[235px] sm:w-[265px] h-[250px] sm:h-[270px] rounded-3xl p-4 ${cardBgColor} cursor-pointer select-none border-4 border-white shadow-xl flex flex-col justify-between transition-shadow duration-200 ${
                  isMiddle
                    ? 'ring-4 ring-black/15 shadow-2xl scale-100'
                    : 'shadow-md border-white/90'
                }`}
              >
                {/* Header: Section/Floor Tag & Score Pill */}
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-1.5 bg-white/90 px-2.5 py-0.5 rounded-full shadow-2xs border border-black/5">
                    <span className={`w-2 h-2 rounded-full ${isBlue ? 'bg-[#0284c7]' : 'bg-[#15803d]'}`}></span>
                    <span className="text-[10px] font-black uppercase tracking-wider text-gray-800">
                      {card.floor} • SEWING
                    </span>
                  </div>
                  <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full shadow-2xs ${badgeBgColor}`}>
                    {score > 0 ? `${score}%` : 'N/A'}
                  </span>
                </div>

                {/* Line Title */}
                <div className="pt-0.5">
                  <h3 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight leading-none drop-shadow-2xs">
                    Line {lineTitleNum || card.line}
                  </h3>
                </div>

                {/* Metrics Box (Target, Achieved, No Found) - Opaque White Box */}
                <div className="bg-white rounded-2xl p-3 border border-black/10 shadow-sm space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-600 font-bold flex items-center gap-1">
                      <Target size={12} className="text-gray-800" />
                      Target Pts:
                    </span>
                    <span className="font-black text-gray-900 text-xs">{target}</span>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-600 font-bold flex items-center gap-1">
                      <Trophy size={12} className={accentTextColor} />
                      Achieved:
                    </span>
                    <span className={`font-black ${accentTextColor} text-xs`}>
                      {achieved}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1 border-t border-gray-100">
                    <span className="text-gray-600 font-bold flex items-center gap-1">
                      {totalNo > 0 ? (
                        <ShieldAlert size={12} className="text-rose-500 shrink-0" />
                      ) : (
                        <CheckCircle2 size={12} className="text-emerald-600 shrink-0" />
                      )}
                      "No" Issues:
                    </span>
                    <span className={`font-black ${totalNo > 0 ? 'text-rose-600' : 'text-emerald-700'} text-xs`}>
                      {totalNo}
                    </span>
                  </div>
                </div>

                {/* Bottom Row: Score Typography & Action Button */}
                <div className="flex items-center justify-between pt-1 border-t border-black/5">
                  <div>
                    <span className="text-[9px] font-extrabold uppercase tracking-wider text-gray-500 block leading-none mb-0.5">
                      SCORE
                    </span>
                    <div className="flex items-baseline gap-1">
                      <span className="text-base sm:text-lg font-black text-gray-900 leading-none">
                        {score}%
                      </span>
                    </div>
                  </div>

                  {/* Action Icon / Button */}
                  {isMiddle ? (
                    <button
                      type="button"
                      className="px-3 py-1.5 bg-gray-900 hover:bg-black text-white rounded-xl shadow-md transition-transform active:scale-90 cursor-pointer flex items-center gap-1 text-[11px] font-black"
                      title="View Line Checkpoints & Ranking"
                    >
                      <span>Details</span>
                      <ArrowUpRight size={13} className="text-gray-300" />
                    </button>
                  ) : (
                    <div className="p-1.5 bg-white rounded-xl text-gray-500 border border-gray-300 shadow-2xs">
                      <Eye size={13} />
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Pagination Dots */}
      <div className="flex justify-center items-center gap-2 pt-1">
        {lines.map((l, i) => (
          <button
            key={`${l.floor}_${l.line}_dot`}
            type="button"
            onClick={() => setActiveIndex(i)}
            className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
              i === activeIndex
                ? `w-7 ${isBlue ? 'bg-blue-600 shadow-2xs' : 'bg-emerald-600 shadow-2xs'}`
                : 'w-2 bg-[#ded7c8] hover:bg-gray-400'
            }`}
            aria-label={`Go to line ${l.line}`}
          />
        ))}
      </div>

      {/* TARGET VS ACHIEVED BAR CHART BELOW CAROUSEL */}
      <div className="mt-5 bg-white p-4 sm:p-5 rounded-3xl border border-[#ded7c8] shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
          <div className="flex items-center gap-2">
            <div className={`p-1.5 rounded-lg text-white ${isBlue ? 'bg-blue-600' : 'bg-emerald-600'}`}>
              <BarChart2 size={16} />
            </div>
            <div>
              <h5 className="font-black text-xs sm:text-sm text-gray-900 tracking-tight flex items-center gap-2">
                {floorName} Floor — Line Target vs Achieved Chart
              </h5>
              <p className="text-[10px] font-semibold text-gray-500">
                Visual breakdown comparing target points against achieved points (Target minus "No" issues)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs font-bold">
            <div className="flex items-center gap-1.5">
              <span className={`w-3 h-3 rounded-xs ${isBlue ? 'bg-blue-300' : 'bg-emerald-300'}`}></span>
              <span className="text-gray-600 text-[11px]">Target Pts</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className={`w-3 h-3 rounded-xs ${isBlue ? 'bg-blue-600' : 'bg-emerald-600'}`}></span>
              <span className="text-gray-900 font-extrabold text-[11px]">Achieved</span>
            </div>
          </div>
        </div>

        <div className="h-[200px] sm:h-[230px] w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis 
                dataKey="name" 
                tick={{ fontSize: 11, fontWeight: 800, fill: '#334155' }} 
                axisLine={{ stroke: '#cbd5e1' }}
                tickLine={false}
              />
              <YAxis 
                tick={{ fontSize: 11, fontWeight: 600, fill: '#64748b' }} 
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip 
                content={({ active, payload, label }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    return (
                      <div className="bg-gray-900 text-white p-3 rounded-2xl shadow-xl border border-gray-800 text-xs space-y-1.5 min-w-[150px]">
                        <p className="font-black text-sm text-gray-100 border-b border-gray-800 pb-1">{label}</p>
                        <div className="flex justify-between items-center">
                          <span className="text-gray-400 font-semibold">Target Points:</span>
                          <span className="font-black text-white">{data.Target}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-emerald-400 font-semibold">Achieved:</span>
                          <span className="font-black text-emerald-300">{data.Achieved}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-rose-400 font-semibold">"No" Issues:</span>
                          <span className="font-black text-rose-300">{data['No Issues']}</span>
                        </div>
                        <div className="flex justify-between items-center pt-1 border-t border-gray-800">
                          <span className="text-gray-400 font-semibold">Compliance:</span>
                          <span className="font-black text-amber-300">{data.Score}%</span>
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Bar 
                dataKey="Target" 
                name="Target Points" 
                fill={isBlue ? '#60a5fa' : '#4ade80'} 
                radius={[6, 6, 0, 0]} 
                maxBarSize={32}
              >
                <LabelList
                  dataKey="Target"
                  position="top"
                  content={({ x, y, width, value }) => {
                    if (x === undefined || y === undefined || width === undefined || value === undefined) return null;
                    const numX = Number(x) + Number(width) / 2;
                    const numY = Number(y) - 6;
                    return (
                      <text
                        x={numX}
                        y={numY}
                        fill="#1e293b"
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="900"
                      >
                        {value}
                      </text>
                    );
                  }}
                />
                <LabelList
                  dataKey="Target"
                  position="inside"
                  content={({ x, y, width, height }) => {
                    if (x === undefined || y === undefined || width === undefined || height === undefined || Number(height) < 22) return null;
                    const numX = Number(x) + Number(width) / 2;
                    const numY = Number(y) + Number(height) / 2;
                    return (
                      <text
                        x={numX}
                        y={numY}
                        fill="#0f172a"
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="900"
                        transform={`rotate(-90 ${numX} ${numY})`}
                      >
                        Target
                      </text>
                    );
                  }}
                />
              </Bar>
              <Bar 
                dataKey="Achieved" 
                name="Achieved Points" 
                fill={isBlue ? '#1d4ed8' : '#15803d'} 
                radius={[6, 6, 0, 0]} 
                maxBarSize={32}
              >
                <LabelList
                  dataKey="Achieved"
                  position="top"
                  content={({ x, y, width, value }) => {
                    if (x === undefined || y === undefined || width === undefined || value === undefined) return null;
                    const numX = Number(x) + Number(width) / 2;
                    const numY = Number(y) - 6;
                    return (
                      <text
                        x={numX}
                        y={numY}
                        fill={isBlue ? '#1d4ed8' : '#15803d'}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="900"
                      >
                        {value}
                      </text>
                    );
                  }}
                />
                <LabelList
                  dataKey="Achieved"
                  position="inside"
                  content={({ x, y, width, height }) => {
                    if (x === undefined || y === undefined || width === undefined || height === undefined || Number(height) < 22) return null;
                    const numX = Number(x) + Number(width) / 2;
                    const numY = Number(y) + Number(height) / 2;
                    return (
                      <text
                        x={numX}
                        y={numY}
                        fill="#ffffff"
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="900"
                        transform={`rotate(-90 ${numX} ${numY})`}
                      >
                        Achieved
                      </text>
                    );
                  }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default LineCoverflowCarousel;
