import React, { useState, useEffect } from 'react';
import { ShieldAlert, AlertTriangle, X, Edit3, Trash2, KeyRound, Layers } from 'lucide-react';

interface SecurityConfirmModalProps {
  isOpen: boolean;
  actionType: 'edit' | 'delete' | 'delete_section';
  pointQuestion?: string;
  sectionName?: string;
  onConfirm: (newText?: string) => void;
  onClose: () => void;
}

export default function SecurityConfirmModal({
  isOpen,
  actionType,
  pointQuestion = '',
  sectionName = '',
  onConfirm,
  onClose,
}: SecurityConfirmModalProps) {
  const [randomCode, setRandomCode] = useState<string>('');
  const [userInputCode, setUserInputCode] = useState<string>('');
  const [newQuestion, setNewQuestion] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      // Generate a new 4-digit random security code every time the modal opens
      const code = Math.floor(1000 + Math.random() * 9000).toString();
      setRandomCode(code);
      setUserInputCode('');
      setNewQuestion(pointQuestion);
      setErrorMsg(null);
    }
  }, [isOpen, pointQuestion]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (userInputCode.trim() !== randomCode) {
      setErrorMsg(`Security code mismatch! Please type/dial the exact code (${randomCode}).`);
      return;
    }

    if (actionType === 'edit' && !newQuestion.trim()) {
      setErrorMsg('Checklist question cannot be empty.');
      return;
    }

    onConfirm(actionType === 'edit' ? newQuestion.trim() : undefined);
    onClose();
  };

  const isDeleteType = actionType === 'delete' || actionType === 'delete_section';

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-gray-100 relative overflow-hidden">
        
        {/* Top Accent Bar */}
        <div className={`h-2.5 -mx-6 -mt-6 mb-5 ${isDeleteType ? 'bg-red-600' : 'bg-amber-500'}`} />

        <button
          onClick={onClose}
          type="button"
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 p-1.5 rounded-full hover:bg-gray-100 transition cursor-pointer"
        >
          <X size={20} />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className={`p-3 rounded-2xl ${isDeleteType ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-600'}`}>
            {actionType === 'delete_section' ? <Layers size={24} /> : isDeleteType ? <Trash2 size={24} /> : <Edit3 size={24} />}
          </div>
          <div>
            <h3 className="font-extrabold text-lg text-gray-900">
              {actionType === 'delete_section'
                ? 'Confirm Section Deletion'
                : actionType === 'delete'
                ? 'Delete Checklist Notification'
                : 'Edit Checklist Notification'}
            </h3>
            <p className="text-xs text-gray-500 font-medium">
              {actionType === 'delete_section'
                ? 'Admin security verification required to delete department section.'
                : isDeleteType
                ? 'Do you really want to delete this checklist point?'
                : 'Do you really want to edit this checklist point?'}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Target Section or Question Preview */}
          {actionType === 'delete_section' ? (
            <div className="p-3.5 bg-red-50 rounded-2xl border border-red-200 text-xs text-red-900 space-y-1">
              <span className="font-extrabold block flex items-center gap-1.5 text-red-700">
                <AlertTriangle size={15} className="text-red-600 shrink-0" /> Target Department Section:
              </span>
              <p className="italic font-black text-gray-900 bg-white p-2.5 rounded-xl border border-red-200 text-sm">
                "{sectionName}"
              </p>
              <p className="text-[11px] text-red-700 font-medium pt-1">
                Warning: Deleting this section will remove all its associated checkpoints and sub-sections for everyone.
              </p>
            </div>
          ) : actionType === 'edit' ? (
            <div>
              <label className="block text-xs font-extrabold text-gray-700 uppercase tracking-wider mb-1">
                Edit Checklist Question Text:
              </label>
              <textarea
                value={newQuestion}
                onChange={(e) => setNewQuestion(e.target.value)}
                rows={3}
                required
                className="w-full p-3 border border-gray-300 rounded-xl text-sm font-medium focus:ring-2 focus:ring-amber-500 focus:outline-none bg-gray-50"
              />
            </div>
          ) : (
            <div className="p-3 bg-red-50 rounded-2xl border border-red-100 text-xs text-red-900">
              <span className="font-bold block mb-1 flex items-center gap-1">
                <AlertTriangle size={14} className="text-red-600" /> Target Checklist Item:
              </span>
              <p className="italic font-medium text-gray-800 bg-white p-2 rounded-lg border border-red-200">
                "{pointQuestion}"
              </p>
            </div>
          )}

          {/* Random Security Code Display */}
          <div className="p-4 bg-slate-900 text-white rounded-2xl border border-slate-800 space-y-2 shadow-inner">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <KeyRound size={15} className="text-amber-400" /> Dial Security Verification Code:
              </span>
              <span className="bg-amber-400 text-slate-950 font-black text-2xl px-3.5 py-1 rounded-xl tracking-widest font-mono shadow-md">
                {randomCode}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 leading-tight">
              To confirm, please dial/type the exact code <span className="text-amber-300 font-bold">{randomCode}</span> in the box below and press Confirm.
            </p>
          </div>

          {/* User Code Input */}
          <div>
            <label className="block text-xs font-extrabold text-gray-700 uppercase tracking-wider mb-1">
              Type / Dial Code ({randomCode}) to confirm:
            </label>
            <input
              type="text"
              pattern="[0-9]*"
              inputMode="numeric"
              placeholder={`Dial ${randomCode}`}
              value={userInputCode}
              onChange={(e) => setUserInputCode(e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-xl text-center text-xl font-mono font-black tracking-widest focus:ring-2 focus:ring-[#3c4e3f] focus:outline-none bg-white"
              autoFocus
            />
          </div>

          {/* Error Message */}
          {errorMsg && (
            <div className="p-2.5 bg-red-100 text-red-700 text-xs font-bold rounded-xl border border-red-200 flex items-center gap-1.5 animate-shake">
              <ShieldAlert size={16} className="shrink-0" /> {errorMsg}
            </div>
          )}

          {/* Modal Action Buttons */}
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-bold text-xs transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`px-5 py-2.5 text-white font-black text-xs rounded-xl transition cursor-pointer shadow-md ${
                isDeleteType ? 'bg-red-600 hover:bg-red-700' : 'bg-amber-600 hover:bg-amber-700'
              }`}
            >
              {isDeleteType ? 'Confirm Delete' : 'Confirm Edit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
