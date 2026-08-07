import React from 'react';
import { UserCheck, ShieldAlert, ArrowLeft, CheckCircle2, Users } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export interface ActiveAuditor {
  userId: string;
  userName: string;
  userEmail: string;
  section: string;
  floor?: string | null;
  line?: string | null;
  lastActive?: string;
}

interface AuditorConflictModalProps {
  isOpen: boolean;
  coAuditors: ActiveAuditor[];
  section: string;
  floor?: string | null;
  line?: string | null;
  onContinue: () => void;
  onSelectAnother: () => void;
}

export const AuditorConflictModal: React.FC<AuditorConflictModalProps> = ({
  isOpen,
  coAuditors,
  section,
  floor,
  line,
  onContinue,
  onSelectAnother,
}) => {
  if (!isOpen || coAuditors.length === 0) return null;

  const primaryAuditor = coAuditors[0];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="bg-[#faf8f5] border-2 border-amber-500/80 rounded-2xl shadow-2xl max-w-md w-full overflow-hidden"
        >
          {/* Header */}
          <div className="bg-amber-500 text-white px-5 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white/20 rounded-xl">
                <ShieldAlert size={22} className="text-white" />
              </div>
              <div>
                <h3 className="font-black text-base leading-tight">Line Already Under Audit</h3>
                <p className="text-amber-100 text-xs font-semibold">Active Auditor Detected</p>
              </div>
            </div>
          </div>

          {/* Body */}
          <div className="p-5 space-y-4">
            <div className="bg-amber-50 border border-amber-200/90 rounded-xl p-3.5 space-y-2">
              <div className="flex items-start gap-2.5">
                <Users size={18} className="text-amber-700 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900 font-semibold space-y-1">
                  <p>
                    <span className="font-black text-amber-950">{primaryAuditor.userName}</span>{' '}
                    <span className="text-amber-800 font-mono">({primaryAuditor.userEmail})</span> is currently auditing this line:
                  </p>
                  <p className="font-black text-amber-900 bg-amber-200/60 px-2 py-1 rounded-md inline-block">
                    📍 {section} {floor ? `• ${floor} Floor` : ''} {line ? `• Line ${line}` : ''}
                  </p>
                </div>
              </div>
            </div>

            <div className="text-xs font-bold text-[#38453a] space-y-2 bg-white p-3.5 rounded-xl border border-[#ded7c8]">
              <p className="flex items-center gap-2 text-emerald-800">
                <CheckCircle2 size={15} className="shrink-0 text-emerald-600" />
                <span>You can continue and share real-time audit data.</span>
              </p>
              <ul className="list-disc list-inside text-gray-600 space-y-1 pl-1 text-[11px] font-semibold">
                <li>You will see all points already audited and checked by {primaryAuditor.userName}.</li>
                <li>You can carry on auditing remaining points together.</li>
                <li>If the first auditor leaves, you can complete and submit the audit.</li>
                <li>The last submitted data will be saved to Firestore.</li>
              </ul>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={onSelectAnother}
                className="flex-1 py-2.5 px-3 bg-[#eae5d9] hover:bg-[#ded7c8] text-[#222a23] font-black text-xs rounded-xl border border-[#ded7c8] transition flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
              >
                <ArrowLeft size={15} /> Select Another
              </button>
              <button
                type="button"
                onClick={onContinue}
                className="flex-1 py-2.5 px-3 bg-[#3c4e3f] hover:bg-[#2c3e2f] text-white font-black text-xs rounded-xl shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
              >
                <UserCheck size={15} /> Continue Audit
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
