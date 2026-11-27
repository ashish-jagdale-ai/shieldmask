import React, { memo } from 'react';
import { Shield, Lock } from 'lucide-react';

interface PrivacyPanelProps {
  localDetections: number;
  falsePositivesFiltered: number;
}

export const PrivacyPanel: React.FC<PrivacyPanelProps> = memo(({
  localDetections,
  falsePositivesFiltered,
}) => {
  return (
    <div className="bg-[#111726]/90 border border-[#1f293d] rounded-xl p-5 shadow-2xl backdrop-blur-md relative overflow-hidden">
      {/* Glow highlight */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="flex flex-wrap items-center justify-between gap-4 mb-4 pb-4 border-b border-[#1f293d]">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
            <Shield className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-100 flex items-center gap-2">
              Privacy Verification Boundary
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                <Lock className="w-3 h-3" aria-hidden="true" /> 100% Local Document Processing
              </span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Client-side isolated execution with zero outbound document transmission
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Metric 1 */}
        <div className="bg-[#0a0d14]/70 border border-[#1f293d] p-3.5 rounded-lg">
          <div className="text-xs font-medium text-slate-400 uppercase tracking-wider">
            Raw Document Transmission
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-400 mt-1 flex items-baseline gap-1">
            0 <span className="text-xs font-normal text-slate-400">bytes</span>
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Structural guarantee (no XHR/Fetch)
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-[#0a0d14]/70 border border-[#1f293d] p-3.5 rounded-lg">
          <div className="text-xs font-medium text-slate-400 uppercase tracking-wider">
            PII Sent to AI
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-400 mt-1 flex items-baseline gap-1">
            0 <span className="text-xs font-normal text-slate-400">bytes</span>
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Strict schema rejects raw text
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-[#0a0d14]/70 border border-[#1f293d] p-3.5 rounded-lg">
          <div className="text-xs font-medium text-slate-400 uppercase tracking-wider">
            Local Detections
          </div>
          <div className="text-2xl font-bold font-mono text-cyan-400 mt-1">
            {localDetections}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Deterministic TypeScript engine
          </div>
        </div>

        {/* Metric 4 */}
        <div className="bg-[#0a0d14]/70 border border-[#1f293d] p-3.5 rounded-lg">
          <div className="text-xs font-medium text-slate-400 uppercase tracking-wider">
            False Positives Filtered
          </div>
          <div className="text-2xl font-bold font-mono text-amber-400 mt-1">
            {falsePositivesFiltered}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Luhn, Verhoeff, Octet & PAN checks
          </div>
        </div>
      </div>

      {/* Mandatory exact privacy explanation banner */}
      <div className="mt-4 p-3.5 bg-cyan-950/20 border border-cyan-800/30 rounded-lg text-xs text-cyan-200/90 leading-relaxed">
        <span className="font-semibold text-cyan-300">How privacy works: </span>
        "Your document never leaves this browser tab. Detection, redaction and the download all run locally in JavaScript. The only thing this page ever downloads is its own code. Your document is never sent anywhere."
      </div>
    </div>
  );
});

PrivacyPanel.displayName = 'PrivacyPanel';
