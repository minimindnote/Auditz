import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, Edit3, Check, Sparkles, AlertCircle } from 'lucide-react';

interface EditSuggestionsModalProps {
  isOpen: boolean;
  pointQuestion: string;
  initialSuggestions: string[];
  onSave: (updatedSuggestions: string[]) => void;
  onClose: () => void;
}

export default function EditSuggestionsModal({
  isOpen,
  pointQuestion,
  initialSuggestions,
  onSave,
  onClose,
}: EditSuggestionsModalProps) {
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [newInput, setNewInput] = useState<string>('');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingText, setEditingText] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      setSuggestions([...(initialSuggestions || [])]);
      setNewInput('');
      setEditingIndex(null);
      setEditingText('');
    }
  }, [isOpen, initialSuggestions]);

  if (!isOpen) return null;

  const handleAddSuggestion = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = newInput.trim();
    if (!trimmed) return;
    if (suggestions.some(s => s.toLowerCase() === trimmed.toLowerCase())) {
      setNewInput('');
      return;
    }
    setSuggestions(prev => [...prev, trimmed]);
    setNewInput('');
  };

  const handleRemoveSuggestion = (index: number) => {
    setSuggestions(prev => prev.filter((_, i) => i !== index));
    if (editingIndex === index) {
      setEditingIndex(null);
    }
  };

  const handleStartEdit = (index: number, text: string) => {
    setEditingIndex(index);
    setEditingText(text);
  };

  const handleSaveEdit = (index: number) => {
    const trimmed = editingText.trim();
    if (!trimmed) return;
    setSuggestions(prev => {
      const next = [...prev];
      next[index] = trimmed;
      return next;
    });
    setEditingIndex(null);
    setEditingText('');
  };

  const handleFinalSave = () => {
    onSave(suggestions);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-100 relative overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Top Accent Bar */}
        <div className="h-2 -mx-6 -mt-6 mb-5 bg-gradient-to-r from-amber-500 to-orange-500" />

        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100 transition"
        >
          <X size={20} />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-4 shrink-0">
          <div className="p-3 bg-amber-100 text-amber-600 rounded-xl">
            <Sparkles size={24} />
          </div>
          <div>
            <h3 className="font-bold text-lg text-gray-900">Manage Note & Image Suggestions</h3>
            <p className="text-xs text-gray-500">Customize auto-suggestions for this specific checklist requirement</p>
          </div>
        </div>

        {/* Target Question Preview */}
        <div className="p-3 bg-amber-50 rounded-xl border border-amber-200/80 mb-4 shrink-0">
          <span className="text-[11px] font-bold text-amber-900 uppercase tracking-wider block mb-1">
            Checklist Item:
          </span>
          <p className="text-xs text-gray-800 font-medium italic">"{pointQuestion}"</p>
        </div>

        {/* Add New Suggestion Input */}
        <form onSubmit={handleAddSuggestion} className="flex gap-2 mb-4 shrink-0">
          <input
            type="text"
            placeholder="Type a new custom suggestion..."
            value={newInput}
            onChange={(e) => setNewInput(e.target.value)}
            className="flex-1 p-2.5 border border-gray-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-amber-500 focus:outline-none bg-gray-50/50"
          />
          <button
            type="submit"
            disabled={!newInput.trim()}
            className="px-4 py-2.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-2xs transition flex items-center gap-1 shrink-0"
          >
            <Plus size={16} /> Add
          </button>
        </form>

        {/* List of Suggestions */}
        <div className="flex-1 overflow-y-auto pr-1 space-y-2 mb-4">
          <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
            Current Suggestions ({suggestions.length}):
          </label>

          {suggestions.length === 0 ? (
            <div className="text-center py-8 text-gray-400 bg-gray-50 rounded-xl border border-dashed border-gray-200">
              <AlertCircle size={28} className="mx-auto mb-2 text-gray-300" />
              <p className="text-xs font-medium">No custom suggestions added yet.</p>
              <p className="text-[11px]">Type above to create suggestions for notes & image tags.</p>
            </div>
          ) : (
            suggestions.map((item, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-2 p-2.5 bg-white border border-gray-200 rounded-xl shadow-2xs hover:border-amber-300 transition"
              >
                {editingIndex === idx ? (
                  <div className="flex-1 flex gap-2 items-center">
                    <input
                      type="text"
                      value={editingText}
                      onChange={(e) => setEditingText(e.target.value)}
                      className="flex-1 p-1.5 border border-amber-400 rounded-lg text-xs font-medium focus:outline-none"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveEdit(idx)}
                      className="p-1.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
                      title="Save edit"
                    >
                      <Check size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingIndex(null)}
                      className="p-1.5 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition"
                      title="Cancel edit"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <>
                    <span className="text-xs font-medium text-gray-800 flex-1 leading-normal">
                      • {item}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleStartEdit(idx, item)}
                        className="p-1.5 text-amber-600 hover:text-amber-800 hover:bg-amber-50 rounded-lg transition"
                        title="Edit suggestion"
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveSuggestion(idx)}
                        className="p-1.5 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-lg transition"
                        title="Delete suggestion"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))
          )}
        </div>

        {/* Footer Buttons */}
        <div className="flex gap-2 pt-2 border-t border-gray-100 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-semibold rounded-xl transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleFinalSave}
            className="flex-1 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-sm font-bold rounded-xl shadow transition flex items-center justify-center gap-1.5"
          >
            <Check size={18} /> Save Suggestions
          </button>
        </div>

      </div>
    </div>
  );
}
