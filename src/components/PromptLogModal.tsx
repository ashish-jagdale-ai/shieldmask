import React, { useEffect, useRef } from 'react';
import { BookOpen } from 'lucide-react';

interface PromptLogModalProps {
  isOpen: boolean;
  onClose: () => void;
  promptLogContent: string;
  triggerRef?: React.RefObject<HTMLButtonElement | null>;
}

export const PromptLogModal: React.FC<PromptLogModalProps> = ({
  isOpen,
  onClose,
  promptLogContent,
  triggerRef,
}) => {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    // Focus into modal on open
    closeButtonRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      // Restore focus to trigger button on close
      triggerRef?.current?.focus();
    };
  }, [isOpen, onClose, triggerRef]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="prompt-log-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn"
    >
      <div className="bg-[#111726] border border-[#1f293d] rounded-2xl w-full max-w-3xl max-h-[85vh] flex flex-col shadow-2xl p-6 text-slate-100">
        <div className="flex items-center justify-between pb-3 border-b border-[#1f293d]">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
              <BookOpen className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="prompt-log-title" className="text-lg font-bold">
                PROMPT_LOG.md Viewer
              </h2>
              <p className="text-xs text-slate-400">
                Verifiable build audit trail & hackathon prompt log
              </p>
            </div>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close prompt log dialog"
            className="text-slate-400 hover:text-slate-200 text-lg px-2 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 flex-1 overflow-y-auto bg-[#0a0d14] border border-[#1f293d] rounded-xl p-4">
          <pre className="text-xs font-mono text-slate-300 whitespace-pre-wrap leading-relaxed">
            {promptLogContent}
          </pre>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#1a2333] hover:bg-[#232e42] text-xs font-medium text-slate-300 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            Close Viewer
          </button>
        </div>
      </div>
    </div>
  );
};
