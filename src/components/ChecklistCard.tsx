import { useState, useRef, ChangeEvent } from 'react';
import { Camera, MessageSquare, X, Edit2, Sparkles, Trash2, Edit3, CheckCircle2, XCircle, HelpCircle, Check, Image as ImageIcon, AlertTriangle } from 'lucide-react';
import ImageEditorModal from './ImageEditorModal';
import EditSuggestionsModal from './EditSuggestionsModal';
import { getDummyTextsForQuestion, addCustomUserSuggestion } from '../utils/dummyTexts';
import { compressImageFile } from '../utils/imageCompressor';

export interface ChecklistCardProps {
  key?: string;
  point: any;
  index?: number;
  lineNumber?: string;
  onUpdate?: (data: any) => void;
  onEditPoint?: (point: any) => void;
  onDeletePoint?: (point: any) => void;
  onUpdatePointSuggestions?: (point: any, suggestions: string[]) => void;
  color: string;
  readOnly?: boolean;
}

export default function ChecklistCard({
  point,
  index,
  lineNumber,
  onUpdate,
  onEditPoint,
  onDeletePoint,
  onUpdatePointSuggestions,
  readOnly = false,
}: ChecklistCardProps) {
  const [value, setValue] = useState(point.value || '');
  const [observation, setObservation] = useState(point.observation || '');
  const [savedObservation, setSavedObservation] = useState(point.observation || '');
  const [imageUrls, setImageUrls] = useState<string[]>(point.imageUrls || []);
  const [showObservationInput, setShowObservationInput] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);
  const [deleteConfirmIndex, setDeleteConfirmIndex] = useState<number | null>(null);
  const [isEditSuggestionsOpen, setIsEditSuggestionsOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const rawSuggestions: string[] =
    point.suggestions && Array.isArray(point.suggestions) && point.suggestions.length > 0
      ? point.suggestions
      : getDummyTextsForQuestion(point.question);

  const currentSuggestions: string[] = Array.from(new Set(rawSuggestions));

  const toggleValue = (newValue: string) => {
    if (readOnly) return;
    const isOk = value === 'Ok' || value === 'Yes';
    const isNotOk = value === 'Not Ok' || value === 'No';
    let nextValue = '';
    if (newValue === 'Ok' && !isOk) nextValue = 'Ok';
    else if (newValue === 'Not Ok' && !isNotOk) nextValue = 'Not Ok';
    else if (newValue === 'N/A' && value !== 'N/A') nextValue = 'N/A';
    setValue(nextValue);
    onUpdate?.({ ...point, value: nextValue, observation: savedObservation, imageUrls });
  };

  const handleSaveObservation = () => {
    if (readOnly) return;
    setSavedObservation(observation);
    setShowObservationInput(false);
    onUpdate?.({ ...point, value, observation, imageUrls });
  };

  const handleEditObservation = () => {
    if (readOnly) return;
    setObservation(savedObservation || point.observation || '');
    setShowObservationInput(true);
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    if (readOnly) return;
    const files = e.target.files;
    if (files && files.length > 0) {
      const fileList: File[] = Array.from(files);
      try {
        const compressedImages = await Promise.all(
          fileList.map((file: File) => compressImageFile(file, 800, 800, 0.75))
        );
        setImageUrls((prev) => {
          const newUniqueImages = compressedImages.filter(img => !prev.includes(img));
          const next = [...prev, ...newUniqueImages];
          setTimeout(() => {
            onUpdate?.({ ...point, value, observation: savedObservation, imageUrls: next });
          }, 0);
          return next;
        });
      } catch (err) {
        console.error('Failed to compress image:', err);
      }
    }
  };

  const handleSaveImagesFromModal = (newImages: string[]) => {
    setImageUrls(newImages);
    onUpdate?.({ ...point, value, observation: savedObservation, imageUrls: newImages });
  };

  const isOkValue = value === 'Ok' || value === 'Yes';
  const isNotOkValue = value === 'Not Ok' || value === 'No';

  // Status Border Accent & Badge Styles
  const cardAccent = isOkValue 
    ? 'border-l-4 border-l-emerald-600 bg-gradient-to-br from-white via-[#f7faf8] to-[#edf5f0]' 
    : isNotOkValue 
    ? 'border-l-4 border-l-red-600 bg-gradient-to-br from-white via-[#faf7f7] to-[#fceeee]' 
    : value === 'N/A' 
    ? 'border-l-4 border-l-slate-600 bg-gradient-to-br from-white via-[#f8fafc] to-[#f1f5f9]' 
    : 'border-l-4 border-l-amber-400 bg-gradient-to-br from-white via-[#faf8f5] to-[#f4f0e6]';

  return (
    <div className={`p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl shadow-2xs hover:shadow-md transition-all duration-300 border border-[#ded7c8] relative space-y-2 ${cardAccent}`}>
      {/* Top Header Row: Status Badge (Left) & Edit/Delete Actions (Right) */}
      <div className="flex justify-between items-center gap-2">
        {/* Left: Status Badge */}
        <div className="flex items-center">
          {isOkValue && (
            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 border border-emerald-300/80 rounded-full text-[9px] sm:text-[10px] font-black flex items-center gap-1 shadow-2xs whitespace-nowrap">
              <CheckCircle2 size={11} className="text-emerald-700" /> Completed
            </span>
          )}
          {isNotOkValue && (
            <span className="px-2 py-0.5 bg-red-100 text-red-800 border border-red-300/80 rounded-full text-[9px] sm:text-[10px] font-black flex items-center gap-1 shadow-2xs whitespace-nowrap">
              <XCircle size={11} className="text-red-700" /> Completed
            </span>
          )}
          {value === 'N/A' && (
            <span className="px-2 py-0.5 bg-slate-100 text-slate-800 border border-slate-300/80 rounded-full text-[9px] sm:text-[10px] font-black flex items-center gap-1 shadow-2xs whitespace-nowrap">
              <HelpCircle size={11} className="text-slate-600" /> N/A
            </span>
          )}
          {value === '' && (
            <span className="px-2 py-0.5 bg-amber-100/90 text-amber-900 border border-amber-300/70 rounded-full text-[9px] sm:text-[10px] font-bold whitespace-nowrap">
              Pending
            </span>
          )}
        </div>

        {/* Right: Compact Edit / Delete Buttons */}
        {!readOnly && (onEditPoint || onDeletePoint) && (
          <div className="flex items-center gap-0.5 bg-white/90 backdrop-blur rounded-lg p-0.5 border border-[#ded7c8] shadow-2xs">
            {onEditPoint && (
              <button
                type="button"
                onClick={() => onEditPoint(point)}
                className="p-1 text-amber-700 hover:text-amber-900 hover:bg-amber-100/70 rounded transition active:scale-95 cursor-pointer"
                title="Edit checkpoint text"
              >
                <Edit2 size={11} />
              </button>
            )}
            {onDeletePoint && (
              <button
                type="button"
                onClick={() => onDeletePoint(point)}
                className="p-1 text-red-600 hover:text-red-800 hover:bg-red-100/70 rounded transition active:scale-95 cursor-pointer"
                title="Delete checkpoint"
              >
                <Trash2 size={11} />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Row 2: Full Width Question Text */}
      <div className="w-full pt-0.5">
        <p className="font-black text-[#1e2a1f] text-xs sm:text-sm leading-relaxed tracking-tight">
          {point.question}
        </p>
      </div>

      {/* Row 3: Decision Toggle Buttons (Left) & Photo Thumbnails/Upload (Right) in Same Row */}
      <div className="flex items-center justify-between gap-1 pt-1.5 border-t border-[#ded7c8]/50 w-full">
        {/* Compliance Buttons */}
        <div className="flex items-center gap-1 shrink-0">
          {readOnly ? (
            isOkValue ? (
              <span className="px-2 py-1 rounded-md bg-emerald-600 text-white font-extrabold text-[10px] shadow-2xs flex items-center gap-0.5">
                <Check size={11} /> OK
              </span>
            ) : isNotOkValue ? (
              <span className="px-2 py-1 rounded-md bg-red-600 text-white font-extrabold text-[10px] shadow-2xs flex items-center gap-0.5">
                <X size={11} /> Not OK
              </span>
            ) : value === 'N/A' ? (
              <span className="px-2 py-1 rounded-md bg-slate-700 text-white font-extrabold text-[10px] shadow-2xs flex items-center">
                N/A
              </span>
            ) : (
              <span className="px-2 py-1 rounded-md bg-gray-200 text-gray-700 font-bold text-[10px]">
                Not Checked
              </span>
            )
          ) : (
            <>
              {/* OK Button */}
              <button
                type="button"
                onClick={() => toggleValue('Ok')}
                className={`px-2 py-1 sm:px-3 sm:py-1.5 rounded-lg text-[10px] sm:text-xs font-black transition-all duration-200 cursor-pointer flex items-center gap-0.5 active:scale-95 ${
                  isOkValue
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm ring-2 ring-emerald-500/30'
                    : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200'
                }`}
              >
                <CheckCircle2 size={11} /> OK
              </button>

              {/* NOT OK Button */}
              <button
                type="button"
                onClick={() => toggleValue('Not Ok')}
                className={`px-2 py-1 sm:px-3 sm:py-1.5 rounded-lg text-[10px] sm:text-xs font-black transition-all duration-200 cursor-pointer flex items-center gap-0.5 active:scale-95 ${
                  isNotOkValue
                    ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-sm ring-2 ring-red-500/30'
                    : 'bg-red-50 hover:bg-red-100 text-red-900 border border-red-200'
                }`}
              >
                <XCircle size={11} /> Not OK
              </button>

              {/* N/A Button */}
              <button
                type="button"
                onClick={() => toggleValue('N/A')}
                className={`px-2 py-1 sm:px-3 sm:py-1.5 rounded-lg text-[10px] sm:text-xs font-black transition-all duration-200 cursor-pointer flex items-center gap-0.5 active:scale-95 ${
                  value === 'N/A'
                    ? 'bg-gradient-to-r from-slate-700 to-slate-800 text-white shadow-sm ring-2 ring-slate-500/30'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200'
                }`}
              >
                <HelpCircle size={11} /> N/A
              </button>
            </>
          )}
        </div>

        {/* Right Group: Note & Photos */}
        <div className="flex items-center gap-1.5 shrink-0 ml-auto">
          {!readOnly && (
            <button
              type="button"
              onClick={() => {
                if (!showObservationInput && (savedObservation || point.observation)) {
                  handleEditObservation();
                } else {
                  setShowObservationInput(!showObservationInput);
                }
              }}
              className={`px-2 py-1 rounded-lg text-[10px] sm:text-xs font-bold flex items-center gap-1 transition cursor-pointer border ${
                savedObservation || point.observation
                  ? 'bg-purple-50 text-purple-900 border-purple-200'
                  : 'bg-white text-gray-700 border-[#ded7c8] hover:bg-gray-50'
              }`}
            >
              <MessageSquare size={12} className={savedObservation || point.observation ? 'text-purple-600' : 'text-gray-500'} />
              <span>{savedObservation || point.observation ? 'Note' : '+ Note'}</span>
            </button>
          )}

          {/* Photo Gallery Thumbnails & Upload */}
          <div className="flex items-center gap-0.5 sm:gap-1">
            {imageUrls.map((url, idx) => (
              <div key={idx} className="relative w-5.5 h-5.5 sm:w-8 sm:h-8 rounded-md sm:rounded-lg overflow-hidden group shadow-2xs border border-[#ded7c8] shrink-0">
                <img
                  src={url}
                  alt={`Evidence ${idx + 1}`}
                  className="w-full h-full object-cover cursor-pointer"
                  onClick={() => setSelectedImageIndex(idx)}
                />
                {!readOnly && (
                  <button
                    type="button"
                    className="absolute -top-0.5 -right-0.5 bg-red-600 text-white rounded-full p-0.5 z-10 cursor-pointer hover:scale-110 transition shadow-xs"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteConfirmIndex(idx);
                    }}
                    title="Remove image"
                  >
                    <X size={7} />
                  </button>
                )}
              </div>
            ))}

            {!readOnly && (
              <>
                <input type="file" ref={fileInputRef} className="hidden" accept="image/*" multiple onChange={handleFileChange} />
                <input type="file" ref={cameraInputRef} className="hidden" accept="image/*" capture="environment" onChange={handleFileChange} />
                
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-1.5 py-0.5 sm:px-2 sm:py-1 rounded-md sm:rounded-lg text-[9px] sm:text-xs font-bold bg-white text-gray-700 border border-[#ded7c8] hover:bg-gray-50 flex items-center gap-0.5 sm:gap-1 transition cursor-pointer shadow-2xs"
                    title="Upload Photo from Gallery"
                  >
                    <ImageIcon size={11} className="text-blue-600" />
                    <span>{imageUrls.length > 0 ? `+` : 'Gallery'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="px-1.5 py-0.5 sm:px-2 sm:py-1 rounded-md sm:rounded-lg text-[9px] sm:text-xs font-bold bg-white text-gray-700 border border-[#ded7c8] hover:bg-gray-50 flex items-center gap-0.5 sm:gap-1 transition cursor-pointer shadow-2xs"
                    title="Take Photo with Camera"
                  >
                    <Camera size={11} className="text-emerald-600" />
                    <span>Camera</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Saved Observation Box */}
      {(savedObservation || point.observation) && !showObservationInput && (
        <div className="p-2 sm:p-3 bg-amber-50/90 rounded-xl sm:rounded-2xl border border-amber-200/80 text-[11px] sm:text-xs text-amber-900 flex justify-between items-start gap-2 shadow-2xs">
          <div className="flex-1 min-w-0 space-y-0.5">
            <span className="font-black text-amber-950 uppercase tracking-wider text-[9px] sm:text-[10px] flex items-center gap-1">
              <MessageSquare size={11} className="text-amber-700" /> Observation Finding:
            </span>
            <p className="whitespace-pre-wrap font-bold leading-snug">{savedObservation || point.observation}</p>
          </div>
          {!readOnly && (
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setIsEditSuggestionsOpen(true)}
                className="text-amber-800 hover:text-amber-950 font-black text-[10px] sm:text-[11px] flex items-center gap-0.5 p-1 hover:bg-amber-100/70 rounded-lg transition"
                title="Edit Suggestions"
              >
                <Sparkles size={11} /> Suggestions
              </button>
              <button
                type="button"
                onClick={handleEditObservation}
                className="text-orange-700 hover:text-orange-950 font-black text-[10px] sm:text-[11px] flex items-center gap-0.5 p-1 hover:bg-orange-100/70 rounded-lg transition"
                title="Edit Note"
              >
                <Edit2 size={11} /> Edit
              </button>
            </div>
          )}
        </div>
      )}

      {/* Observation Input Form with Preset Suggestions */}
      {showObservationInput && !readOnly && (
        <div className="space-y-2 p-2 sm:p-3 bg-white rounded-xl sm:rounded-2xl border border-orange-200 shadow-2xs">
          <div className="p-2 bg-orange-50/80 rounded-lg sm:rounded-xl border border-orange-200/70 space-y-1">
            <div className="flex justify-between items-center">
              <p className="text-[9px] sm:text-[10px] font-black text-orange-900 uppercase tracking-wider flex items-center gap-1">
                <Sparkles size={11} className="text-orange-600" /> Quick Finding Suggestions:
              </p>
              <button
                type="button"
                onClick={() => setIsEditSuggestionsOpen(true)}
                className="text-[10px] sm:text-[11px] text-orange-800 hover:text-orange-950 font-black flex items-center gap-0.5 hover:underline cursor-pointer"
              >
                <Edit3 size={11} /> Customize
              </button>
            </div>

            <div className="flex gap-1 flex-wrap max-h-24 overflow-y-auto pr-1">
              {currentSuggestions.map((suggestion, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setObservation(prev => prev ? `${prev}, ${suggestion}` : suggestion);
                  }}
                  className="text-[10px] sm:text-[11px] bg-white hover:bg-orange-600 hover:text-white border border-orange-200/90 text-gray-800 px-2 py-0.5 rounded-md shadow-2xs transition font-bold cursor-pointer"
                >
                  + {suggestion}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-1.5">
            <textarea
              placeholder="Type finding observation details here..."
              value={observation}
              onChange={(e) => setObservation(e.target.value)}
              className="w-full p-2 border border-gray-300 rounded-lg sm:rounded-xl resize-y text-xs bg-white focus:outline-none focus:ring-2 focus:ring-orange-500 font-medium"
              rows={2}
            />
            <div className="flex flex-col gap-1 justify-end shrink-0">
              <button
                type="button"
                onClick={handleSaveObservation}
                className="px-2.5 py-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-black rounded-lg sm:rounded-xl shadow-xs cursor-pointer active:scale-95"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setShowObservationInput(false)}
                className="px-2 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 text-[10px] sm:text-[11px] font-bold rounded-lg sm:rounded-xl cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Image Delete Confirmation Modal */}
      {deleteConfirmIndex !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-2xl p-4 sm:p-5 max-w-xs w-full shadow-2xl border border-gray-200 text-center space-y-3">
            <div className="w-10 h-10 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto">
              <AlertTriangle size={20} />
            </div>
            <h4 className="font-black text-sm text-gray-900">Delete Photo?</h4>
            <p className="text-xs text-gray-600 font-medium leading-relaxed">
              Are you sure you want to delete this photo evidence?
            </p>
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setDeleteConfirmIndex(null)}
                className="flex-1 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (deleteConfirmIndex !== null) {
                    const newUrls = imageUrls.filter((_, i) => i !== deleteConfirmIndex);
                    setImageUrls(newUrls);
                    onUpdate?.({ ...point, value, observation: savedObservation, imageUrls: newUrls });
                    setDeleteConfirmIndex(null);
                  }
                }}
                className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-sm transition cursor-pointer"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      {selectedImageIndex !== null && (
        <ImageEditorModal
          imageUrls={imageUrls}
          initialIndex={selectedImageIndex}
          question={point.question}
          lineNumber={lineNumber || point.line || point.lineNumber}
          suggestions={currentSuggestions}
          readOnly={readOnly}
          onClose={() => setSelectedImageIndex(null)}
          onSaveImages={handleSaveImagesFromModal}
        />
      )}

      {isEditSuggestionsOpen && (
        <EditSuggestionsModal
          isOpen={isEditSuggestionsOpen}
          pointQuestion={point.question}
          initialSuggestions={currentSuggestions}
          onSave={(newSuggestions) => {
            onUpdatePointSuggestions?.(point, newSuggestions);
          }}
          onClose={() => setIsEditSuggestionsOpen(false)}
        />
      )}
    </div>
  );
}

