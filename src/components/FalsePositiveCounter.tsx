import React, { useState, memo } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react';
import { FalsePositive } from '../engine/types';

interface FalsePositiveCounterProps {
  falsePositives: FalsePositive[];
}

export const FalsePositiveCounter: React.FC<FalsePositiveCounterProps> = memo(({ falsePositives }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  // Group by reason
  const breakdown: Record<string, number> = {};
  for (const fp of falsePositives) {
    breakdown[fp.reason] = (breakdown[fp.reason] || 0) + 1;
  }

  return (
    <div className="bg-[#111726] border border-[#1f293d] rounded-xl p-4 shadow-xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400">
            <AlertTriangle className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <div className="text-xs uppercase tracking-wider text-slate-400 font-medium">
              False Positives Filtered
            </div>
            <div className="text-2xl font-bold font-mono text-amber-400">
              {falsePositives.length}
            </div>
          </div>
        </div>

        {falsePositives.length > 0 && (
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            aria-expanded={isExpanded}
            aria-label="Toggle false positive breakdown details"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1a2333] hover:bg-[#232e42] border border-[#2d3a52] text-xs font-medium text-slate-300 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            {isExpanded ? (
              <>
                <span>Hide details</span>
                <ChevronUp className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
              </>
            ) : (
              <>
                <span>View reasons ({falsePositives.length})</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
              </>
            )}
          </button>
        )}
      </div>

      {/* Expandable breakdown per specification */}
      {isExpanded && falsePositives.length > 0 && (
        <div className="mt-3 pt-3 border-t border-[#1f293d] space-y-2.5 animate-fadeIn">
          <div className="text-xs font-semibold text-slate-300 mb-1">
            Reason breakdown:
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            {Object.entries(breakdown).map(([reason, count]) => (
              <div
                key={reason}
                className="flex items-center justify-between p-2 rounded bg-[#0a0d14]/60 border border-[#1f293d]"
              >
                <span className="text-slate-300">{reason}</span>
                <span className="font-mono font-semibold text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded">
                  {count}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-2 text-[11px] text-slate-400">
            <span className="font-medium text-slate-300">Filtered candidates: </span>
            {falsePositives.map((fp) => (
              <span
                key={fp.id}
                className="inline-block bg-[#1a2333] px-1.5 py-0.5 rounded text-[10px] font-mono mr-1 mb-1 border border-[#2d3a52]"
              >
                {fp.value} ({fp.reason})
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
});

FalsePositiveCounter.displayName = 'FalsePositiveCounter';
