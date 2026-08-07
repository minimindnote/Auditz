import React, { useState, useEffect } from 'react';
import { Plus, X, Sparkles, Check, Trash2, Edit3, Tag } from 'lucide-react';
import { getDummyTextsForQuestion } from '../utils/dummyTexts';

interface AddChecklistModalProps {
  isOpen: boolean;
  defaultSectionKey?: string;
  sections: { key: string; name: string }[];
  onAddPoint: (sectionKey: string, question: string, suggestions: string[]) => void;
  onClose: () => void;
}

export default function AddChecklistModal({
  isOpen,
  defaultSectionKey = 'Sewing',
  sections,
  onAddPoint,
  onClose,
}: AddChecklistModalProps) {
  const [selectedSection, setSelectedSection] = useState<string>(defaultSectionKey);
  const [questionText, setQuestionText] = useState<string>('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [newSuggInput, setNewSuggInput] = useState<string>('');
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [editingText, setEditingText] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      setSelectedSection(defaultSectionKey);
      setQuestionText('');
      setSuggestions([]);
      setNewSuggInput('');
      setEditingIdx(null);
      setEditingText('');
    }
  }, [isOpen, defaultSectionKey]);

  // When question text changes, if suggestions are empty, auto-generate defaults
  useEffect(() => {
    if (questionText.trim().length > 3 && suggestions.length === 0) {
      const generated = getDummyTextsForQuestion(questionText);
      setSuggestions(generated);
    }
  }, [questionText]);

  if (!isOpen) return null;

  const handleAddSugg = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = newSuggInput.trim();
    if (!trimmed) return;
    if (!suggestions.some(s => s.toLowerCase() === trimmed.toLowerCase())) {
      setSuggestions(prev => [...prev, trimmed]);
    }
    setNewSuggInput('');
  };

  const handleRemoveSugg = (index: number) => {
    setSuggestions(prev => prev.filter((_, i) => i !== index));
  };

  const handleSaveEditSugg = (index: number) => {
    const trimmed = editingText.trim();
    if (!trimmed) return;
    setSuggestions(prev => {
      const next = [...prev];
      next[index] = trimmed;
      return next;
    });
    setEditingIdx(null);
    setEditingText('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionText.trim()) return;

    onAddPoint(selectedSection, questionText.trim(), suggestions);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4 animate-fade-in">
      <div className="bg-white rounded-2xl max-w-lg w-full p-4 sm:p-6 shadow-2xl border border-gray-100 relative overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Top Accent */}
        <div className="h-2 -mx-4 -mt-4 sm:-mx-6 sm:-mt-6 mb-4 sm:mb-5 bg-gradient-to-r from-blue-600 to-indigo-600 shrink-0" />

        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 sm:top-4 sm:right-4 text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100 transition cursor-pointer"
        >
          <X size={18} />
        </button>

        <div className="flex items-center gap-2.5 mb-3 sm:mb-4 shrink-0">
          <div className="p-2.5 sm:p-3 bg-blue-100 text-blue-600 rounded-xl">
            <Plus size={20} />
          </div>
          <div>
            <h3 className="font-bold text-base sm:text-lg text-gray-900 leading-tight">Add New Audit Checklist Point</h3>
            <p className="text-[11px] sm:text-xs text-gray-500">Create a requirement checkpoint with custom suggestions</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 overflow-y-auto pr-1 flex-1">
          
          {/* Target Section Select */}
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
              Select Department Section:
            </label>
            <select
              value={selectedSection}
              onChange={(e) => setSelectedSection(e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-xl text-sm font-semibold bg-gray-50 focus:ring-2 focus:ring-blue-500 focus:outline-none"
            >
              {sections.map((sec) => (
                <option key={sec.key} value={sec.key}>
                  {sec.name} Section
                </option>
              ))}
            </select>
          </div>

          {/* New Question Text Input */}
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
              Checklist Question / Requirement:
            </label>
            <textarea
              placeholder="e.g. Does the section maintain needle calibration log & safety guard?"
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              rows={3}
              required
              className="w-full p-3 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white"
            />
          </div>

          {/* Suggestions Management Section */}
          <div className="p-3 bg-indigo-50/80 rounded-xl border border-indigo-100 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-indigo-900 flex items-center gap-1">
                <Sparkles size={14} className="text-indigo-600" /> Custom Suggestions for Notes & Image Tags:
              </span>
              <span className="text-[10px] bg-indigo-200 text-indigo-800 font-bold px-2 py-0.5 rounded-full">
                {suggestions.length} items
              </span>
            </div>

            {/* Input to add a new suggestion */}
            <div className="flex gap-1.5">
              <input
                type="text"
                placeholder="Type a new suggestion..."
                value={newSuggInput}
                onChange={(e) => setNewSuggInput(e.target.value)}
                className="flex-1 p-2 border border-indigo-200 rounded-lg text-xs bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
              <button
                type="button"
                onClick={handleAddSugg}
                disabled={!newSuggInput.trim()}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-xs rounded-lg shadow-2xs transition flex items-center gap-1"
              >
                <Plus size={14} /> Add
              </button>
            </div>

            {/* Suggestions Chips List with Edit and Delete */}
            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
              {suggestions.length === 0 ? (
                <p className="text-xs text-indigo-500 italic text-center py-2">
                  Type a checklist question or add custom suggestions above.
                </p>
              ) : (
                suggestions.map((sugg, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-1 p-1.5 bg-white border border-indigo-100 rounded-lg text-xs"
                  >
                    {editingIdx === idx ? (
                      <div className="flex-1 flex gap-1 items-center">
                        <input
                          type="text"
                          value={editingText}
                          onChange={(e) => setEditingText(e.target.value)}
                          className="flex-1 p-1 border border-indigo-400 rounded text-xs"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveEditSugg(idx)}
                          className="px-2 py-0.5 bg-green-600 text-white rounded text-[11px] font-bold"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingIdx(null)}
                          className="px-2 py-0.5 bg-gray-200 text-gray-700 rounded text-[11px]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <>
                        <span className="text-xs font-medium text-gray-800 flex-1 truncate">
                          • {sugg}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingIdx(idx);
                              setEditingText(sugg);
                            }}
                            className="p-1 text-amber-600 hover:text-amber-800 rounded"
                            title="Edit suggestion"
                          >
                            <Edit3 size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveSugg(idx)}
                            className="p-1 text-red-600 hover:text-red-800 rounded"
                            title="Delete suggestion"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Buttons */}
          <div className="flex gap-2 pt-2 border-t border-gray-100 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-semibold rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!questionText.trim()}
              className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-bold rounded-xl shadow transition flex items-center justify-center gap-1.5"
            >
              <Check size={18} /> Add Checklist Item
            </button>
          </div>

        </form>

      </div>
    </div>
  );
}
