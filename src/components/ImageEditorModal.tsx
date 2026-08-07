import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  ChevronLeft, 
  ChevronRight, 
  Sliders, 
  Type, 
  Tag, 
  RotateCcw, 
  Check, 
  Move, 
  Trash2, 
  Maximize2, 
  Square, 
  Circle, 
  Shapes,
  Plus
} from 'lucide-react';
import { getDummyTextsForQuestion, addCustomUserSuggestion } from '../utils/dummyTexts';

export interface TextOverlay {
  id: string;
  text: string;
  color: string;
  bgColor: string;
  fontSize: number;
  fontFamily: string;
  xRatio: number; // 0 to 1 relative position on image
  yRatio: number; // 0 to 1 relative position on image
}

export interface ShapeOverlay {
  id: string;
  type: 'rect' | 'circle';
  xRatio: number;      // 0 to 1 top-left x
  yRatio: number;      // 0 to 1 top-left y
  wRatio: number;      // 0 to 1 width
  hRatio: number;      // 0 to 1 height
  strokeColor: string; // Hex or CSS color
  strokeWidth: number; // 1 to 20 px
  fillColor: string;   // Hex or 'transparent'
  opacity: number;     // 0 to 1 (fill transparency / opacity)
}

export interface ImageEditorModalProps {
  imageUrls: string[];
  initialIndex: number;
  question: string;
  lineNumber?: string;
  suggestions?: string[];
  onClose: () => void;
  onSaveImages: (newImageUrls: string[]) => void;
  readOnly?: boolean;
}

export default function ImageEditorModal({
  imageUrls,
  initialIndex,
  question,
  lineNumber,
  suggestions,
  onClose,
  onSaveImages,
  readOnly = false,
}: ImageEditorModalProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [activeTab, setActiveTab] = useState<'tags' | 'shapes' | 'text' | 'adjust'>('tags');

  // Working images array state
  const [currentImages, setCurrentImages] = useState<string[]>([...imageUrls]);

  // Adjustments state for current image
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [grayscale, setGrayscale] = useState(0);
  const [sepia, setSepia] = useState(0);
  const [blur, setBlur] = useState(0);

  // Text annotations state
  const [customText, setCustomText] = useState('');
  const [textColor, setTextColor] = useState('#FFFFFF');
  const [textBgColor, setTextBgColor] = useState('#000000cc');
  const [fontSize, setFontSize] = useState(24);
  const [fontFamily, setFontFamily] = useState('sans-serif');
  const [textPosition, setTextPosition] = useState<'top-left' | 'top-center' | 'center' | 'bottom-left' | 'bottom-right'>('bottom-left');
  const [textOverlays, setTextOverlays] = useState<TextOverlay[]>([]);
  const [selectedOverlayId, setSelectedOverlayId] = useState<string | null>(null);

  // Shape annotations state
  const [shapeOverlays, setShapeOverlays] = useState<ShapeOverlay[]>([]);
  const [selectedShapeId, setSelectedShapeId] = useState<string | null>(null);

  // Dragging & Resizing state for Text & Shapes
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [resizingId, setResizingId] = useState<string | null>(null);
  const [draggingShapeId, setDraggingShapeId] = useState<string | null>(null);
  const [resizingShapeId, setResizingShapeId] = useState<string | null>(null);

  const initialResizeRef = useRef<{ startX: number; startY: number; startFontSize?: number; startWRatio?: number; startHRatio?: number } | null>(null);

  const [savedSuccess, setSavedSuccess] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageObjRef = useRef<HTMLImageElement | null>(null);

  const [dummyTexts, setDummyTexts] = useState<string[]>([]);

  useEffect(() => {
    let rawList: string[] = [];
    if (suggestions && suggestions.length > 0) {
      rawList = suggestions;
    } else {
      rawList = getDummyTextsForQuestion(question);
    }
    setDummyTexts(Array.from(new Set(rawList)));
  }, [question, suggestions, activeTab]);

  // Reset controls when switching image index
  useEffect(() => {
    resetImageAdjustments();
  }, [currentIndex]);

  const resetImageAdjustments = () => {
    setBrightness(100);
    setContrast(100);
    setSaturation(100);
    setGrayscale(0);
    setSepia(0);
    setBlur(0);
    setCustomText('');
    setTextOverlays([]);
    setSelectedOverlayId(null);
    setShapeOverlays([]);
    setSelectedShapeId(null);
  };

  // Load image object when currentIndex or currentImages changes
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = currentImages[currentIndex];
    img.onload = () => {
      imageObjRef.current = img;
      renderCanvas();
    };
  }, [currentIndex, currentImages]);

  // Re-render canvas whenever filter sliders, text overlays, or shape overlays change
  useEffect(() => {
    renderCanvas();
  }, [
    brightness, 
    contrast, 
    saturation, 
    grayscale, 
    sepia, 
    blur, 
    textOverlays, 
    selectedOverlayId, 
    shapeOverlays, 
    selectedShapeId
  ]);

  const renderCanvas = () => {
    const canvas = canvasRef.current;
    const img = imageObjRef.current;
    if (!canvas || !img) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas dimensions to match image natural aspect ratio
    canvas.width = img.naturalWidth || img.width || 800;
    canvas.height = img.naturalHeight || img.height || 600;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Apply CSS filters directly to canvas context
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%) grayscale(${grayscale}%) sepia(${sepia}%) blur(${blur}px)`;

    // Draw image
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    // Reset filter for shape and text drawing
    ctx.filter = 'none';

    // 1. Draw Shape Overlays
    shapeOverlays.forEach((shape) => {
      ctx.save();
      const x = shape.xRatio * canvas.width;
      const y = shape.yRatio * canvas.height;
      const w = shape.wRatio * canvas.width;
      const h = shape.hRatio * canvas.height;

      // Draw Fill with Transparency
      if (shape.fillColor && shape.fillColor !== 'transparent') {
        ctx.globalAlpha = shape.opacity ?? 0.3;
        ctx.fillStyle = shape.fillColor;
        if (shape.type === 'circle') {
          ctx.beginPath();
          ctx.ellipse(x + w / 2, y + h / 2, Math.abs(w / 2), Math.abs(h / 2), 0, 0, 2 * Math.PI);
          ctx.fill();
        } else {
          ctx.fillRect(x, y, w, h);
        }
      }

      // Draw Stroke
      ctx.globalAlpha = 1;
      if (shape.strokeColor && shape.strokeColor !== 'transparent') {
        ctx.strokeStyle = shape.strokeColor;
        ctx.lineWidth = Math.max(1, Math.round((shape.strokeWidth * canvas.width) / 600));
        if (shape.type === 'circle') {
          ctx.beginPath();
          ctx.ellipse(x + w / 2, y + h / 2, Math.abs(w / 2), Math.abs(h / 2), 0, 0, 2 * Math.PI);
          ctx.stroke();
        } else {
          ctx.strokeRect(x, y, w, h);
        }
      }

      // Draw Selection Bounding Box & Corner Handle for selected shape
      if (shape.id === selectedShapeId) {
        ctx.strokeStyle = '#f97316'; // orange-500
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(x - 3, y - 3, w + 6, h + 6);

        // Interactive corner handle circle at bottom-right
        ctx.setLineDash([]);
        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.arc(x + w + 3, y + h + 3, 8, 0, 2 * Math.PI);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.restore();
    });

    // 2. Draw Text Overlays
    textOverlays.forEach((overlay) => {
      ctx.save();
      const scaledFontSize = Math.max(12, Math.round((overlay.fontSize * canvas.width) / 600));
      const fontFace = overlay.fontFamily || 'sans-serif';
      ctx.font = `bold ${scaledFontSize}px ${fontFace}`;

      const x = overlay.xRatio * canvas.width;
      const y = overlay.yRatio * canvas.height;

      const textMetrics = ctx.measureText(overlay.text);
      const textWidth = textMetrics.width;
      const textHeight = scaledFontSize;
      const padding = scaledFontSize * 0.4;

      const bgX = x - padding;
      const bgY = y - textHeight;
      const bgWidth = textWidth + padding * 2;
      const bgHeight = textHeight + padding * 1.2;

      // Draw background tag pill
      if (overlay.bgColor && overlay.bgColor !== 'transparent') {
        ctx.fillStyle = overlay.bgColor;
        const borderRadius = 6;

        ctx.beginPath();
        ctx.roundRect
          ? ctx.roundRect(bgX, bgY, bgWidth, bgHeight, borderRadius)
          : ctx.rect(bgX, bgY, bgWidth, bgHeight);
        ctx.fill();
      }

      // Draw text
      ctx.fillStyle = overlay.color;
      ctx.fillText(overlay.text, x, y);

      // Highlight active selected/dragged overlay with dashed box & corner resize handle
      if (overlay.id === selectedOverlayId) {
        ctx.strokeStyle = '#f97316'; // orange-500
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(bgX - 2, bgY - 2, bgWidth + 4, bgHeight + 4);

        // Draw interactive corner resize handle circle at bottom-right
        ctx.setLineDash([]);
        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.arc(bgX + bgWidth + 2, bgY + bgHeight + 2, Math.max(7, scaledFontSize * 0.28), 0, 2 * Math.PI);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.restore();
    });
  };

  const handleUpdateSelectedOverlay = (id: string, updates: Partial<TextOverlay>) => {
    setTextOverlays((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
  };

  const handleAddTextOverlay = (textToAdd?: string) => {
    const txt = textToAdd || customText;
    if (!txt.trim()) return;

    let xRatio = 0.05;
    let yRatio = 0.85;

    if (textPosition === 'top-left') {
      xRatio = 0.05;
      yRatio = 0.15;
    } else if (textPosition === 'top-center') {
      xRatio = 0.35;
      yRatio = 0.15;
    } else if (textPosition === 'center') {
      xRatio = 0.25;
      yRatio = 0.5;
    } else if (textPosition === 'bottom-right') {
      xRatio = 0.5;
      yRatio = 0.85;
    }

    // Offset based on existing overlays so they don't overlap exactly
    const offset = (textOverlays.length * 0.08) % 0.4;

    const newOverlay: TextOverlay = {
      id: Date.now().toString(),
      text: txt.trim(),
      color: textColor,
      bgColor: textBgColor,
      fontSize,
      fontFamily,
      xRatio,
      yRatio: Math.min(0.9, yRatio + offset),
    };

    setTextOverlays((prev) => [...prev, newOverlay]);
    setSelectedOverlayId(newOverlay.id);
    setSelectedShapeId(null);
    setActiveTab('text');
    if (!textToAdd) setCustomText('');

    // Immediately trigger dragging mode on canvas so user can drag right away
    setDraggingId(newOverlay.id);
  };

  const handleAddLineNumberOverlay = (lineTextToUse?: string) => {
    const textVal = lineTextToUse || lineNumber || 'Line 01';
    const newOverlay: TextOverlay = {
      id: Date.now().toString(),
      text: textVal,
      color: '#FFFFFF', // White color text
      bgColor: '#ea580c', // Orange color box
      fontSize: 22,
      fontFamily: 'sans-serif',
      xRatio: 0.05, // Top-left corner X
      yRatio: 0.10, // Top-left corner Y
    };
    setTextOverlays((prev) => [...prev, newOverlay]);
    setSelectedOverlayId(newOverlay.id);
    setSelectedShapeId(null);
    setActiveTab('text');
  };

  const handleRemoveTextOverlay = (id: string) => {
    setTextOverlays((prev) => prev.filter((item) => item.id !== id));
    if (selectedOverlayId === id) setSelectedOverlayId(null);
  };

  // Shape Management Handlers
  const handleAddShape = (type: 'rect' | 'circle') => {
    const offset = (shapeOverlays.length * 0.05) % 0.3;
    const newShape: ShapeOverlay = {
      id: Date.now().toString(),
      type,
      xRatio: 0.35 + offset,
      yRatio: 0.35 + offset,
      wRatio: 0.25,
      hRatio: 0.25,
      strokeColor: '#EF4444', // Default bright red stroke
      strokeWidth: 4,
      fillColor: '#EF4444',
      opacity: 0.25, // 25% transparent fill highlight
    };

    setShapeOverlays((prev) => [...prev, newShape]);
    setSelectedShapeId(newShape.id);
    setSelectedOverlayId(null);
    setActiveTab('shapes');

    // Immediately allow drag moving
    setDraggingShapeId(newShape.id);
  };

  const handleUpdateSelectedShape = (id: string, updates: Partial<ShapeOverlay>) => {
    setShapeOverlays((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
  };

  const handleRemoveShape = (id: string) => {
    setShapeOverlays((prev) => prev.filter((item) => item.id !== id));
    if (selectedShapeId === id) setSelectedShapeId(null);
  };

  // Canvas Mouse & Touch Pointer Handlers for Dragging & Resizing Text & Shapes
  const handleCanvasPointerDown = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || readOnly) return;

    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    const canvasX = ((clientX - rect.left) / rect.width) * canvas.width;
    const canvasY = ((clientY - rect.top) / rect.height) * canvas.height;

    const clickXRatio = (clientX - rect.left) / rect.width;
    const clickYRatio = (clientY - rect.top) / rect.height;

    // 1. Check if clicked on selected SHAPE'S bottom-right resize handle
    if (selectedShapeId) {
      const activeShape = shapeOverlays.find((s) => s.id === selectedShapeId);
      if (activeShape) {
        const handleX = (activeShape.xRatio + activeShape.wRatio) * canvas.width + 3;
        const handleY = (activeShape.yRatio + activeShape.hRatio) * canvas.height + 3;
        const dist = Math.hypot(canvasX - handleX, canvasY - handleY);

        if (dist <= 25) {
          setResizingShapeId(activeShape.id);
          initialResizeRef.current = {
            startX: clientX,
            startY: clientY,
            startWRatio: activeShape.wRatio,
            startHRatio: activeShape.hRatio,
          };
          return;
        }
      }
    }

    // 2. Check if clicked on selected TEXT OVERLAY'S bottom-right resize handle
    if (selectedOverlayId) {
      const activeOverlay = textOverlays.find((o) => o.id === selectedOverlayId);
      if (activeOverlay) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const scaledFontSize = Math.max(12, Math.round((activeOverlay.fontSize * canvas.width) / 600));
          const fontFace = activeOverlay.fontFamily || 'sans-serif';
          ctx.font = `bold ${scaledFontSize}px ${fontFace}`;

          const x = activeOverlay.xRatio * canvas.width;
          const y = activeOverlay.yRatio * canvas.height;
          const textMetrics = ctx.measureText(activeOverlay.text);
          const padding = scaledFontSize * 0.4;
          const bgX = x - padding;
          const bgY = y - scaledFontSize;
          const bgWidth = textMetrics.width + padding * 2;
          const bgHeight = scaledFontSize + padding * 1.2;

          const handleX = bgX + bgWidth + 2;
          const handleY = bgY + bgHeight + 2;

          const distToHandle = Math.hypot(canvasX - handleX, canvasY - handleY);
          if (distToHandle <= Math.max(25, scaledFontSize * 0.8)) {
            setResizingId(activeOverlay.id);
            initialResizeRef.current = {
              startX: clientX,
              startY: clientY,
              startFontSize: activeOverlay.fontSize,
            };
            return;
          }
        }
      }
    }

    // 3. Check if clicked inside any SHAPE OVERLAY to move/drag or select
    for (let i = shapeOverlays.length - 1; i >= 0; i--) {
      const shape = shapeOverlays[i];
      if (
        clickXRatio >= shape.xRatio &&
        clickXRatio <= shape.xRatio + shape.wRatio &&
        clickYRatio >= shape.yRatio &&
        clickYRatio <= shape.yRatio + shape.hRatio
      ) {
        setDraggingShapeId(shape.id);
        setSelectedShapeId(shape.id);
        setSelectedOverlayId(null);
        setActiveTab('shapes');
        return;
      }
    }

    // 4. Check if clicked near any TEXT OVERLAY to move/drag or select
    for (let i = textOverlays.length - 1; i >= 0; i--) {
      const overlay = textOverlays[i];
      const dx = Math.abs(overlay.xRatio - clickXRatio);
      const dy = Math.abs(overlay.yRatio - clickYRatio);

      if (dx < 0.25 && dy < 0.2) {
        setDraggingId(overlay.id);
        setSelectedOverlayId(overlay.id);
        setSelectedShapeId(null);
        setActiveTab('text');
        return;
      }
    }
  };

  const handleCanvasPointerMove = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (readOnly) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    // Resizing shape
    if (resizingShapeId && initialResizeRef.current) {
      const deltaXRatio = (clientX - initialResizeRef.current.startX) / rect.width;
      const deltaYRatio = (clientY - initialResizeRef.current.startY) / rect.height;

      const newWRatio = Math.max(0.04, Math.min(0.9, (initialResizeRef.current.startWRatio || 0.2) + deltaXRatio));
      const newHRatio = Math.max(0.04, Math.min(0.9, (initialResizeRef.current.startHRatio || 0.2) + deltaYRatio));

      setShapeOverlays((prev) =>
        prev.map((s) => (s.id === resizingShapeId ? { ...s, wRatio: newWRatio, hRatio: newHRatio } : s))
      );
      return;
    }

    // Dragging shape position
    if (draggingShapeId) {
      const activeShape = shapeOverlays.find((s) => s.id === draggingShapeId);
      if (activeShape) {
        const newXRatio = Math.max(0.01, Math.min(0.98 - activeShape.wRatio, (clientX - rect.left) / rect.width - activeShape.wRatio / 2));
        const newYRatio = Math.max(0.01, Math.min(0.98 - activeShape.hRatio, (clientY - rect.top) / rect.height - activeShape.hRatio / 2));

        setShapeOverlays((prev) =>
          prev.map((s) => (s.id === draggingShapeId ? { ...s, xRatio: newXRatio, yRatio: newYRatio } : s))
        );
      }
      return;
    }

    // Resizing text font size
    if (resizingId && initialResizeRef.current) {
      const dx = clientX - initialResizeRef.current.startX;
      const dy = clientY - initialResizeRef.current.startY;
      const delta = (dx + dy) / 2;
      const newFontSize = Math.max(8, Math.min(90, Math.round((initialResizeRef.current.startFontSize || 24) + delta / 3)));

      setTextOverlays((prev) =>
        prev.map((overlay) => (overlay.id === resizingId ? { ...overlay, fontSize: newFontSize } : overlay))
      );
      return;
    }

    // Dragging text overlay position
    if (draggingId) {
      const newXRatio = Math.max(0.01, Math.min(0.98, (clientX - rect.left) / rect.width));
      const newYRatio = Math.max(0.01, Math.min(0.98, (clientY - rect.top) / rect.height));

      setTextOverlays((prev) =>
        prev.map((overlay) =>
          overlay.id === draggingId ? { ...overlay, xRatio: newXRatio, yRatio: newYRatio } : overlay
        )
      );
    }
  };

  const handleCanvasPointerUp = () => {
    setDraggingId(null);
    setResizingId(null);
    setDraggingShapeId(null);
    setResizingShapeId(null);
    initialResizeRef.current = null;
  };

  const handleSaveCurrentEdit = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Temporarily clear selection box before exporting
    const prevSelectedText = selectedOverlayId;
    const prevSelectedShape = selectedShapeId;
    setSelectedOverlayId(null);
    setSelectedShapeId(null);

    setTimeout(() => {
      renderCanvas();
      const editedBase64 = canvas.toDataURL('image/jpeg', 0.85);

      const updatedList = [...currentImages];
      updatedList[currentIndex] = editedBase64;
      setCurrentImages(updatedList);

      onSaveImages(updatedList);

      setSelectedOverlayId(prevSelectedText);
      setSelectedShapeId(prevSelectedShape);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 2000);
    }, 50);
  };

  const fontFamiliesList = [
    { label: 'Sans-Serif (Standard)', value: 'sans-serif' },
    { label: 'Serif (Classic)', value: 'serif' },
    { label: 'Monospace (Code)', value: 'monospace' },
    { label: 'Impact (Bold)', value: 'Impact, sans-serif' },
    { label: 'Cursive / Handwriting', value: 'Brush Script MT, cursive' },
    { label: 'Dancing Script', value: 'Dancing Script, cursive' },
    { label: 'Caveat (Handdrawn)', value: 'Caveat, cursive' },
  ];

  const colorsList = [
    { label: 'Red', hex: '#EF4444' },
    { label: 'Yellow', hex: '#F59E0B' },
    { label: 'Green', hex: '#10B981' },
    { label: 'Blue', hex: '#3B82F6' },
    { label: 'Orange', hex: '#F97316' },
    { label: 'White', hex: '#FFFFFF' },
    { label: 'Black', hex: '#000000' },
  ];

  const bgColorsList = [
    { label: 'Dark Tag', hex: '#000000cc' },
    { label: 'Red Tag', hex: '#ef4444ee' },
    { label: 'Yellow Tag', hex: '#f59e0bee' },
    { label: 'White Tag', hex: '#ffffffee' },
    { label: 'Transparent', hex: 'transparent' },
  ];

  return (
    <div className="fixed inset-0 bg-black/85 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-6 animate-fade-in">
      <div className="bg-gray-900 border border-gray-800 text-white rounded-2xl w-full max-w-6xl h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        
        {/* Header Bar */}
        <div className="p-4 bg-gray-950 border-b border-gray-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="bg-orange-600 text-white font-bold text-xs px-3 py-1 rounded-full uppercase tracking-wider">
              Photo Inspection & Editor
            </span>
            <span className="text-xs text-gray-400 hidden sm:inline">
              Image {currentIndex + 1} of {currentImages.length}
            </span>
          </div>

          <p className="text-xs text-gray-300 truncate max-w-md hidden md:block font-medium">
            "{question}"
          </p>

          <div className="flex items-center gap-2">
            {currentImages.length > 1 && (
              <div className="flex items-center bg-gray-800 rounded-lg p-1 border border-gray-700">
                <button
                  onClick={() => setCurrentIndex((prev) => (prev > 0 ? prev - 1 : currentImages.length - 1))}
                  className="p-1.5 hover:bg-gray-700 rounded transition text-gray-300 hover:text-white"
                  title="Previous Image"
                >
                  <ChevronLeft size={18} />
                </button>
                <span className="text-xs font-semibold px-2 text-gray-300">
                  {currentIndex + 1}/{currentImages.length}
                </span>
                <button
                  onClick={() => setCurrentIndex((prev) => (prev < currentImages.length - 1 ? prev + 1 : 0))}
                  className="p-1.5 hover:bg-gray-700 rounded transition text-gray-300 hover:text-white"
                  title="Next Image"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            )}

            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-800 rounded-lg text-gray-400 hover:text-white transition"
              title="Close"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Main Body */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden bg-gray-950/60">
          
          {/* Top / Center Canvas Preview with Drag & Resize Support */}
          <div className="w-full lg:flex-1 h-[260px] sm:h-[340px] lg:h-auto shrink-0 relative flex flex-col items-center justify-center p-2 sm:p-4 bg-black/40 overflow-hidden select-none">
            {!readOnly && (textOverlays.length > 0 || shapeOverlays.length > 0) && (
              <div className="absolute top-2 left-2 sm:top-3 sm:left-4 bg-gray-900/80 backdrop-blur text-[9px] sm:text-xs text-orange-300 px-2.5 py-1 rounded-full border border-orange-500/30 flex items-center gap-1 sm:gap-1.5 z-10">
                <Move size={12} className="shrink-0" /> 
                <span className="truncate">Click & Drag any shape or text to move or resize</span>
              </div>
            )}

            <canvas
              ref={canvasRef}
              onMouseDown={handleCanvasPointerDown}
              onMouseMove={handleCanvasPointerMove}
              onMouseUp={handleCanvasPointerUp}
              onTouchStart={handleCanvasPointerDown}
              onTouchMove={handleCanvasPointerMove}
              onTouchEnd={handleCanvasPointerUp}
              className={`max-w-full max-h-full object-contain rounded-xl shadow-2xl border border-gray-800/80 ${
                draggingId || draggingShapeId ? 'cursor-grabbing' : 'cursor-grab'
              }`}
              style={{ touchAction: 'none' }}
            />

            {savedSuccess && (
              <div className="absolute top-6 bg-emerald-600 text-white px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl shadow-lg flex items-center gap-1.5 text-xs sm:text-sm font-bold animate-bounce z-10">
                <Check size={16} /> Saved & Applied!
              </div>
            )}
          </div>

          {/* Right/Bottom Panel Tools (Hidden in ReadOnly Mode) */}
          {!readOnly ? (
            <div className="w-full lg:w-80 bg-gray-900 border-t lg:border-t-0 lg:border-l border-gray-800 flex flex-col flex-1 lg:flex-initial shrink-0">
              
              {/* Tool Tabs */}
              <div className="flex border-b border-gray-800 bg-gray-950/50 p-1 sm:p-1.5 gap-0.5 sm:gap-1">
                <button
                  onClick={() => setActiveTab('tags')}
                  className={`flex-1 py-1.5 px-1 sm:px-2 text-[10px] sm:text-xs font-bold rounded-lg flex items-center justify-center gap-1 transition ${
                    activeTab === 'tags'
                      ? 'bg-orange-600 text-white shadow'
                      : 'text-gray-400 hover:text-white hover:bg-gray-800'
                  }`}
                  title="Suggestions"
                >
                  <Tag size={12} /> Suggestions
                </button>
                <button
                  onClick={() => setActiveTab('shapes')}
                  className={`flex-1 py-1.5 px-1 sm:px-2 text-[10px] sm:text-xs font-bold rounded-lg flex items-center justify-center gap-1 transition ${
                    activeTab === 'shapes'
                      ? 'bg-orange-600 text-white shadow'
                      : 'text-gray-400 hover:text-white hover:bg-gray-800'
                  }`}
                  title="Circle & Square Shapes"
                >
                  <Shapes size={12} /> Shapes
                </button>
                <button
                  onClick={() => setActiveTab('text')}
                  className={`flex-1 py-1.5 px-1 sm:px-2 text-[10px] sm:text-xs font-bold rounded-lg flex items-center justify-center gap-1 transition ${
                    activeTab === 'text'
                      ? 'bg-orange-600 text-white shadow'
                      : 'text-gray-400 hover:text-white hover:bg-gray-800'
                  }`}
                  title="Text & Fonts"
                >
                  <Type size={12} /> Text
                </button>
                <button
                  onClick={() => setActiveTab('adjust')}
                  className={`flex-1 py-1.5 px-1 sm:px-2 text-[10px] sm:text-xs font-bold rounded-lg flex items-center justify-center gap-1 transition ${
                    activeTab === 'adjust'
                      ? 'bg-orange-600 text-white shadow'
                      : 'text-gray-400 hover:text-white hover:bg-gray-800'
                  }`}
                  title="Colors"
                >
                  <Sliders size={12} /> Filters
                </button>
              </div>

              {/* Tab Contents Container */}
              <div className="flex-1 p-3 sm:p-4 overflow-y-auto space-y-3.5 text-xs">
                
                {/* TAB 1: SUGGESTIONS (INSTANT CLICK & DRAG) */}
                {activeTab === 'tags' && (
                  <div className="space-y-3">
                    {/* Line Number Auto-Suggestion Box */}
                    <div className="p-2.5 sm:p-3 bg-gradient-to-r from-orange-950/80 to-amber-950/80 border border-orange-500/50 rounded-xl space-y-2 shadow-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-black uppercase tracking-wider text-orange-400 flex items-center gap-1">
                          📍 Line Number Tag
                        </span>
                        <span className="text-[9px] bg-orange-500/20 text-orange-300 px-2 py-0.5 rounded font-mono font-bold">
                          Top-Left Corner
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-300 font-medium leading-snug">
                        Place line number tag automatically in top-left corner:
                      </p>
                      <button
                        type="button"
                        onClick={() => handleAddLineNumberOverlay(lineNumber || 'Line 01')}
                        className="w-full py-2 px-3 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white font-extrabold rounded-lg shadow-md transition flex items-center justify-between cursor-pointer active:scale-98"
                      >
                        <span className="flex items-center gap-2 text-xs">
                          <span className="bg-white/20 px-1.5 py-0.5 rounded text-[10px]">Line</span>
                          {lineNumber ? lineNumber : 'Line 01'}
                        </span>
                        <span className="text-[10px] bg-white text-orange-900 px-2 py-0.5 rounded-full font-black shadow-xs">
                          + Add to Top-Left
                        </span>
                      </button>
                    </div>

                    <p className="text-gray-300 font-semibold leading-relaxed pt-1 flex items-center gap-1.5">
                      <Move size={14} className="text-orange-400 shrink-0" />
                      Click any suggestion below to instantly place & drag on image:
                    </p>

                    <div className="space-y-2">
                      {dummyTexts.length === 0 ? (
                        <p className="text-gray-500 italic text-center py-2 text-xs">No suggestions remaining</p>
                      ) : (
                        dummyTexts.map((tagText, idx) => (
                          <div
                            key={idx}
                            onClick={() => handleAddTextOverlay(tagText)}
                            className="w-full p-2.5 bg-gray-800/90 hover:bg-gray-750 border border-gray-700 hover:border-orange-500/60 rounded-xl transition text-gray-200 font-medium flex items-center justify-between gap-2 group cursor-pointer active:scale-98 shadow-xs"
                            title="Click to place on image & drag"
                          >
                            <span className="truncate flex-1 font-bold text-xs text-orange-200 group-hover:text-white">
                              "{tagText}"
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="text-[10px] bg-orange-600 group-hover:bg-orange-500 text-white px-2 py-0.5 rounded-full font-bold shadow-xs transition flex items-center gap-1">
                                <Plus size={10} /> Place & Drag
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDummyTexts((prev) => prev.filter((_, i) => i !== idx));
                                }}
                                className="p-1 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition cursor-pointer"
                                title="Delete suggestion"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* TAB 2: CIRCLE & SQUARE SHAPE SELECTION TOOLS */}
                {activeTab === 'shapes' && (
                  <div className="space-y-4">
                    {/* Add Shape Quick Buttons */}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleAddShape('rect')}
                        className="p-3 bg-gray-800 hover:bg-gray-750 border border-gray-700 hover:border-orange-500 rounded-xl flex flex-col items-center justify-center gap-1.5 text-xs font-bold text-white transition shadow-xs group"
                      >
                        <Square size={20} className="text-orange-400 group-hover:scale-110 transition-transform" />
                        <span>+ Square / Box</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAddShape('circle')}
                        className="p-3 bg-gray-800 hover:bg-gray-750 border border-gray-700 hover:border-orange-500 rounded-xl flex flex-col items-center justify-center gap-1.5 text-xs font-bold text-white transition shadow-xs group"
                      >
                        <Circle size={20} className="text-orange-400 group-hover:scale-110 transition-transform" />
                        <span>+ Circle / Ring</span>
                      </button>
                    </div>

                    {/* Active Selected Shape Customization Card */}
                    {selectedShapeId && shapeOverlays.some((s) => s.id === selectedShapeId) ? (() => {
                      const activeShape = shapeOverlays.find((s) => s.id === selectedShapeId)!;
                      return (
                        <div className="p-3 bg-orange-950/40 border border-orange-500/60 rounded-2xl space-y-3">
                          <div className="flex items-center justify-between border-b border-orange-800/40 pb-2">
                            <span className="text-xs font-bold text-orange-400 uppercase tracking-wide flex items-center gap-1">
                              <Shapes size={14} /> Customize Selected Shape
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveShape(activeShape.id)}
                              className="px-2 py-1 bg-red-600/80 hover:bg-red-500 text-white text-xs font-bold rounded-lg flex items-center gap-1 transition"
                            >
                              <Trash2 size={12} /> Remove
                            </button>
                          </div>

                          {/* Shape Type Switcher */}
                          <div>
                            <label className="block text-[11px] text-gray-300 font-bold mb-1">Shape Form:</label>
                            <div className="grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                onClick={() => handleUpdateSelectedShape(activeShape.id, { type: 'rect' })}
                                className={`py-1.5 px-2 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                                  activeShape.type === 'rect'
                                    ? 'bg-orange-600 text-white border-orange-500'
                                    : 'bg-gray-800 text-gray-300 border-gray-700 hover:bg-gray-700'
                                }`}
                              >
                                <Square size={13} /> Square
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdateSelectedShape(activeShape.id, { type: 'circle' })}
                                className={`py-1.5 px-2 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                                  activeShape.type === 'circle'
                                    ? 'bg-orange-600 text-white border-orange-500'
                                    : 'bg-gray-800 text-gray-300 border-gray-700 hover:bg-gray-700'
                                }`}
                              >
                                <Circle size={13} /> Circle
                              </button>
                            </div>
                          </div>

                          {/* Stroke Color */}
                          <div>
                            <label className="block text-[11px] text-gray-300 font-bold mb-1">Stroke / Border Color:</label>
                            <div className="flex gap-1.5 items-center flex-wrap">
                              {colorsList.map((c) => (
                                <button
                                  key={c.hex}
                                  type="button"
                                  onClick={() => handleUpdateSelectedShape(activeShape.id, { strokeColor: c.hex })}
                                  className={`w-6 h-6 rounded-full border-2 transition ${
                                    activeShape.strokeColor === c.hex ? 'border-orange-500 scale-110 shadow-md ring-2 ring-orange-500/50' : 'border-gray-600'
                                  }`}
                                  style={{ backgroundColor: c.hex }}
                                  title={c.label}
                                />
                              ))}
                              <input
                                type="color"
                                value={activeShape.strokeColor}
                                onChange={(e) => handleUpdateSelectedShape(activeShape.id, { strokeColor: e.target.value })}
                                className="w-6 h-6 rounded border border-gray-600 bg-transparent cursor-pointer p-0"
                                title="Custom Color"
                              />
                            </div>
                          </div>

                          {/* Stroke Thickness */}
                          <div>
                            <div className="flex justify-between text-xs text-gray-300 font-bold mb-1">
                              <span>Stroke Thickness:</span>
                              <span className="text-orange-400 font-bold">{activeShape.strokeWidth}px</span>
                            </div>
                            <input
                              type="range"
                              min="1"
                              max="20"
                              value={activeShape.strokeWidth}
                              onChange={(e) => handleUpdateSelectedShape(activeShape.id, { strokeWidth: Number(e.target.value) })}
                              className="w-full accent-orange-500"
                            />
                          </div>

                          {/* Fill Background Color */}
                          <div>
                            <label className="block text-[11px] text-gray-300 font-bold mb-1">Fill Background Color:</label>
                            <div className="flex gap-1.5 items-center flex-wrap">
                              <button
                                type="button"
                                onClick={() => handleUpdateSelectedShape(activeShape.id, { fillColor: 'transparent' })}
                                className={`px-2 py-1 rounded-md border text-[10px] font-bold ${
                                  activeShape.fillColor === 'transparent'
                                    ? 'bg-orange-600 text-white border-orange-500'
                                    : 'bg-gray-800 text-gray-300 border-gray-700'
                                }`}
                              >
                                None
                              </button>
                              {colorsList.map((c) => (
                                <button
                                  key={c.hex}
                                  type="button"
                                  onClick={() => handleUpdateSelectedShape(activeShape.id, { fillColor: c.hex })}
                                  className={`w-6 h-6 rounded-full border-2 transition ${
                                    activeShape.fillColor === c.hex ? 'border-orange-500 scale-110 shadow-md ring-2 ring-orange-500/50' : 'border-gray-600'
                                  }`}
                                  style={{ backgroundColor: c.hex }}
                                  title={c.label}
                                />
                              ))}
                            </div>
                          </div>

                          {/* Fill Opacity / Transparency */}
                          <div>
                            <div className="flex justify-between text-xs text-gray-300 font-bold mb-1">
                              <span>Background Transparency / Opacity:</span>
                              <span className="text-orange-400 font-bold">{Math.round((activeShape.opacity ?? 0.3) * 100)}%</span>
                            </div>
                            <input
                              type="range"
                              min="0"
                              max="1"
                              step="0.05"
                              value={activeShape.opacity ?? 0.3}
                              onChange={(e) => handleUpdateSelectedShape(activeShape.id, { opacity: Number(e.target.value) })}
                              className="w-full accent-orange-500"
                            />
                          </div>

                          <button
                            type="button"
                            onClick={() => setSelectedShapeId(null)}
                            className="w-full py-1.5 bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs font-bold rounded-xl transition"
                          >
                            Deselect Shape
                          </button>
                        </div>
                      );
                    })() : null}

                    {/* Shapes List */}
                    {shapeOverlays.length > 0 && (
                      <div className="pt-2 border-t border-gray-800 space-y-2">
                        <label className="block text-gray-400 font-bold text-xs">
                          Added Shapes ({shapeOverlays.length}):
                        </label>
                        {shapeOverlays.map((shape) => (
                          <div
                            key={shape.id}
                            onClick={() => setSelectedShapeId(shape.id)}
                            className={`p-2.5 rounded-xl flex items-center justify-between text-gray-200 border cursor-pointer transition ${
                              selectedShapeId === shape.id
                                ? 'bg-orange-950/80 border-orange-500 text-orange-200 shadow-sm ring-1 ring-orange-500/50'
                                : 'bg-gray-800 border-gray-700 hover:bg-gray-750'
                            }`}
                          >
                            <div className="flex items-center gap-2 truncate flex-1 pr-2">
                              {shape.type === 'circle' ? <Circle size={15} className="text-orange-400 shrink-0" /> : <Square size={15} className="text-orange-400 shrink-0" />}
                              <div>
                                <p className="font-bold text-xs capitalize">{shape.type} Shape</p>
                                <p className="text-[10px] text-gray-400">
                                  Border: {shape.strokeWidth}px • Fill: {Math.round(shape.opacity * 100)}%
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemoveShape(shape.id);
                              }}
                              className="text-red-400 hover:text-red-300 p-1 font-bold shrink-0"
                              title="Delete Shape"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 3: CUSTOM TEXT ANNOTATION & FONT STYLING */}
                {activeTab === 'text' && (
                  <div className="space-y-4">
                    {/* Selected Overlay Active Editor Card */}
                    {selectedOverlayId && textOverlays.some((o) => o.id === selectedOverlayId) ? (() => {
                      const activeOverlay = textOverlays.find((o) => o.id === selectedOverlayId)!;
                      return (
                        <div className="p-3 bg-orange-950/40 border border-orange-500/60 rounded-2xl space-y-3">
                          <div className="flex items-center justify-between border-b border-orange-800/40 pb-2">
                            <span className="text-xs font-bold text-orange-400 uppercase tracking-wide flex items-center gap-1">
                              <Type size={14} /> Edit Selected Text
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveTextOverlay(activeOverlay.id)}
                              className="px-2 py-1 bg-red-600/80 hover:bg-red-500 text-white text-xs font-bold rounded-lg flex items-center gap-1 transition"
                            >
                              <X size={12} /> Remove Text
                            </button>
                          </div>

                          {/* Editable Text Content */}
                          <div>
                            <label className="block text-[11px] text-gray-300 font-bold mb-1">Text Content:</label>
                            <input
                              type="text"
                              value={activeOverlay.text}
                              onChange={(e) => handleUpdateSelectedOverlay(activeOverlay.id, { text: e.target.value })}
                              className="w-full bg-gray-900 border border-orange-500/50 rounded-xl p-2 text-white text-xs focus:outline-none focus:border-orange-400 font-semibold"
                            />
                          </div>

                          {/* Font Size & Resizing (Smaller / Bigger) */}
                          <div>
                            <div className="flex items-center justify-between text-xs text-gray-300 font-bold mb-1">
                              <span>Font Size (Resize):</span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleUpdateSelectedOverlay(activeOverlay.id, { fontSize: Math.max(10, activeOverlay.fontSize - 2) })}
                                  className="px-2 py-0.5 bg-gray-800 hover:bg-gray-700 text-white font-black rounded-md border border-gray-700 text-xs"
                                  title="Make Smaller"
                                >
                                  - Smaller
                                </button>
                                <span className="text-orange-400 font-bold px-1">{activeOverlay.fontSize}px</span>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateSelectedOverlay(activeOverlay.id, { fontSize: Math.min(80, activeOverlay.fontSize + 2) })}
                                  className="px-2 py-0.5 bg-gray-800 hover:bg-gray-700 text-white font-black rounded-md border border-gray-700 text-xs"
                                  title="Make Bigger"
                                >
                                  + Bigger
                                </button>
                              </div>
                            </div>
                            <input
                              type="range"
                              min="10"
                              max="80"
                              value={activeOverlay.fontSize}
                              onChange={(e) => handleUpdateSelectedOverlay(activeOverlay.id, { fontSize: Number(e.target.value) })}
                              className="w-full accent-orange-500"
                            />
                          </div>

                          {/* Font Style */}
                          <div>
                            <label className="block text-[11px] text-gray-300 font-bold mb-1">Font Family:</label>
                            <select
                              value={activeOverlay.fontFamily || 'sans-serif'}
                              onChange={(e) => handleUpdateSelectedOverlay(activeOverlay.id, { fontFamily: e.target.value })}
                              className="w-full bg-gray-900 border border-gray-700 rounded-xl p-2 text-white text-xs focus:outline-none focus:border-orange-500 font-medium"
                            >
                              {fontFamiliesList.map((f) => (
                                <option key={f.value} value={f.value} style={{ fontFamily: f.value }}>
                                  {f.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* Text Color */}
                          <div>
                            <label className="block text-[11px] text-gray-300 font-bold mb-1">Text Color:</label>
                            <div className="flex gap-2">
                              {colorsList.map((c) => (
                                <button
                                  key={c.hex}
                                  type="button"
                                  onClick={() => handleUpdateSelectedOverlay(activeOverlay.id, { color: c.hex })}
                                  className={`w-6 h-6 rounded-full border-2 transition ${
                                    activeOverlay.color === c.hex ? 'border-orange-500 scale-110 shadow-md ring-2 ring-orange-500/50' : 'border-gray-600'
                                  }`}
                                  style={{ backgroundColor: c.hex }}
                                  title={c.label}
                                />
                              ))}
                            </div>
                          </div>

                          {/* Tag Background Fill */}
                          <div>
                            <label className="block text-[11px] text-gray-300 font-bold mb-1">Tag Background Fill:</label>
                            <div className="flex gap-1.5 flex-wrap">
                              {bgColorsList.map((bg) => (
                                <button
                                  key={bg.hex}
                                  type="button"
                                  onClick={() => handleUpdateSelectedOverlay(activeOverlay.id, { bgColor: bg.hex })}
                                  className={`px-2 py-0.5 rounded-lg border text-[10px] font-semibold transition ${
                                    activeOverlay.bgColor === bg.hex
                                      ? 'bg-orange-600 text-white border-orange-500'
                                      : 'bg-gray-800 text-gray-300 border-gray-700 hover:bg-gray-700'
                                  }`}
                                >
                                  {bg.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => setSelectedOverlayId(null)}
                            className="w-full py-1.5 bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs font-bold rounded-xl transition"
                          >
                            Deselect Text
                          </button>
                        </div>
                      );
                    })() : null}

                    {/* New Overlay Creator Section */}
                    <div className="space-y-3 pt-1">
                      <label className="block text-gray-300 font-bold text-xs uppercase tracking-wide">
                        + Add Custom Text:
                      </label>
                      <input
                        type="text"
                        value={customText}
                        onChange={(e) => setCustomText(e.target.value)}
                        placeholder="e.g. Broken seam line"
                        className="w-full bg-gray-800 border border-gray-700 rounded-xl p-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-orange-500 text-xs"
                      />

                      {/* Font Family Selection */}
                      <div>
                        <label className="block text-gray-400 font-bold mb-1 text-xs">Font Style:</label>
                        <select
                          value={fontFamily}
                          onChange={(e) => setFontFamily(e.target.value)}
                          className="w-full bg-gray-800 border border-gray-700 rounded-xl p-2 text-white focus:outline-none focus:border-orange-500 text-xs font-medium"
                        >
                          {fontFamiliesList.map((f) => (
                            <option key={f.value} value={f.value} style={{ fontFamily: f.value }}>
                              {f.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Font Size Slider */}
                      <div>
                        <div className="flex justify-between text-gray-400 font-bold text-xs mb-1">
                          <span>Font Size:</span>
                          <span className="text-orange-400">{fontSize}px</span>
                        </div>
                        <input
                          type="range"
                          min="12"
                          max="60"
                          value={fontSize}
                          onChange={(e) => setFontSize(Number(e.target.value))}
                          className="w-full accent-orange-500"
                        />
                      </div>

                      {/* Text Color Selection */}
                      <div>
                        <label className="block text-gray-400 font-bold mb-1 text-xs">Text Color:</label>
                        <div className="flex gap-2">
                          {colorsList.map((c) => (
                            <button
                              key={c.hex}
                              type="button"
                              onClick={() => setTextColor(c.hex)}
                              className={`w-6 h-6 rounded-full border-2 transition ${
                                textColor === c.hex ? 'border-orange-500 scale-110 shadow-md' : 'border-gray-600'
                              }`}
                              style={{ backgroundColor: c.hex }}
                              title={c.label}
                            />
                          ))}
                        </div>
                      </div>

                      {/* Background Tag Selection */}
                      <div>
                        <label className="block text-gray-400 font-bold mb-1 text-xs">Tag Background Fill:</label>
                        <div className="flex gap-1.5 flex-wrap">
                          {bgColorsList.map((bg) => (
                            <button
                              key={bg.hex}
                              type="button"
                              onClick={() => setTextBgColor(bg.hex)}
                              className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition ${
                                textBgColor === bg.hex
                                  ? 'bg-orange-600 text-white border-orange-500'
                                  : 'bg-gray-800 text-gray-300 border-gray-700 hover:bg-gray-700'
                              }`}
                            >
                              {bg.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleAddTextOverlay()}
                        disabled={!customText.trim()}
                        className="w-full py-2.5 bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow transition"
                      >
                        + Add Text Overlay
                      </button>
                    </div>

                    {/* Applied Text Overlays List */}
                    {textOverlays.length > 0 && (
                      <div className="pt-2 border-t border-gray-800 space-y-2">
                        <label className="block text-gray-400 font-bold text-xs">Applied Overlays ({textOverlays.length}):</label>
                        {textOverlays.map((item) => (
                          <div
                            key={item.id}
                            onClick={() => setSelectedOverlayId(item.id)}
                            className={`p-2.5 rounded-xl flex items-center justify-between text-gray-200 border cursor-pointer transition ${
                              selectedOverlayId === item.id
                                ? 'bg-orange-950/80 border-orange-500 text-orange-200 shadow-sm ring-1 ring-orange-500/50'
                                : 'bg-gray-800 border-gray-700 hover:bg-gray-750'
                            }`}
                          >
                            <div className="truncate flex-1 pr-2">
                              <p className="font-semibold text-xs truncate">{item.text}</p>
                              <p className="text-[10px] text-gray-400">
                                Size: {item.fontSize}px • Click to edit / drag to position
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemoveTextOverlay(item.id);
                              }}
                              className="text-red-400 hover:text-red-300 p-1 font-bold shrink-0"
                              title="Delete Text"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 4: COLOR ADJUSTMENTS */}
                {activeTab === 'adjust' && (
                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between font-bold text-gray-300 mb-1">
                        <span>Brightness</span>
                        <span>{brightness}%</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="200"
                        value={brightness}
                        onChange={(e) => setBrightness(Number(e.target.value))}
                        className="w-full accent-orange-500"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between font-bold text-gray-300 mb-1">
                        <span>Contrast</span>
                        <span>{contrast}%</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="200"
                        value={contrast}
                        onChange={(e) => setContrast(Number(e.target.value))}
                        className="w-full accent-orange-500"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between font-bold text-gray-300 mb-1">
                        <span>Saturation</span>
                        <span>{saturation}%</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="200"
                        value={saturation}
                        onChange={(e) => setSaturation(Number(e.target.value))}
                        className="w-full accent-orange-500"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between font-bold text-gray-300 mb-1">
                        <span>Grayscale</span>
                        <span>{grayscale}%</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={grayscale}
                        onChange={(e) => setGrayscale(Number(e.target.value))}
                        className="w-full accent-orange-500"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between font-bold text-gray-300 mb-1">
                        <span>Sepia</span>
                        <span>{sepia}%</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={sepia}
                        onChange={(e) => setSepia(Number(e.target.value))}
                        className="w-full accent-orange-500"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between font-bold text-gray-300 mb-1">
                        <span>Blur</span>
                        <span>{blur}px</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="10"
                        value={blur}
                        onChange={(e) => setBlur(Number(e.target.value))}
                        className="w-full accent-orange-500"
                      />
                    </div>

                    <button
                      onClick={resetImageAdjustments}
                      className="w-full py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 font-semibold rounded-xl flex items-center justify-center gap-1.5 transition mt-2"
                    >
                      <RotateCcw size={14} /> Reset Color Filters
                    </button>
                  </div>
                )}
              </div>

              {/* Sidebar Footer Action */}
              <div className="p-4 bg-gray-950 border-t border-gray-800 flex gap-2">
                <button
                  onClick={resetImageAdjustments}
                  className="px-3 py-2.5 bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs font-bold rounded-xl transition"
                >
                  Reset
                </button>
                <button
                  onClick={handleSaveCurrentEdit}
                  className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow transition flex items-center justify-center gap-1.5"
                >
                  <Check size={16} /> Save & Apply Edits
                </button>
              </div>
            </div>
          ) : (
            /* ReadOnly view sidebar or close button */
            <div className="p-4 bg-gray-900 border-l border-gray-800 flex flex-col justify-between w-full lg:w-64">
              <div>
                <span className="text-xs font-bold text-orange-400 uppercase block mb-1">View Mode</span>
                <p className="text-xs text-gray-400">Viewing saved audit findings photo.</p>
              </div>
              <button
                onClick={onClose}
                className="w-full py-2.5 bg-gray-800 hover:bg-gray-700 text-white text-xs font-bold rounded-xl transition"
              >
                Close Preview
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
