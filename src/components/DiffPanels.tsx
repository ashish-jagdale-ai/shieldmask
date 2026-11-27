import React, { memo } from 'react';
import { CheckCircle } from 'lucide-react';
import { PIICategory, DetectionResult, RedactionMode } from '../engine/types';

interface DiffPanelsProps {
  inputText: string;
  debouncedText: string;
  detectionResult: DetectionResult;
  mode: RedactionMode;
  onTextChange: (text: string) => void;
  onFileUpload: (file: File) => void;
  categoryNames: Record<PIICategory, string>;
  categoryColors: Record<PIICategory, { bg: string; text: string; border: string }>;
}

export const DiffPanels: React.FC<DiffPanelsProps> = memo(({
  inputText,
  debouncedText,
  detectionResult,
  mode,
  onTextChange,
  onFileUpload,
  categoryNames,
  categoryColors,
}) => {
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && (file.name.endsWith('.txt') || file.name.endsWith('.csv'))) {
      onFileUpload(file);
    }
  };

  // Render original text with highlighted entities
  const renderHighlightedOriginal = () => {
    if (!debouncedText) return null;

    const spans: React.ReactNode[] = [];
    let lastIdx = 0;

    for (const ent of detectionResult.entities) {
      if (ent.startIndex > lastIdx) {
        spans.push(
          <span key={`text-${lastIdx}-${ent.startIndex}`}>
            {debouncedText.slice(lastIdx, ent.startIndex)}
          </span>
        );
      }
      const col = categoryColors[ent.category];
      spans.push(
        <mark
          key={`mark-${ent.id}`}
          className={`px-1 py-0.5 rounded text-xs font-mono font-semibold ${col.bg} ${col.text} border ${col.border} mx-0.5 inline-flex items-center gap-1 group relative`}
          title={`${categoryNames[ent.category]} ${ent.metadata?.cardNetwork ? `(${ent.metadata.cardNetwork})` : ''}`}
        >
          {debouncedText.slice(ent.startIndex, ent.endIndex)}
          {ent.metadata?.cardNetwork && (
            <span className="text-[10px] uppercase font-bold opacity-80 bg-[#0a0d14]/40 px-1 rounded">
              {ent.metadata.cardNetwork}
            </span>
          )}
        </mark>
      );
      lastIdx = ent.endIndex;
    }

    if (lastIdx < debouncedText.length) {
      spans.push(
        <span key={`text-${lastIdx}-${debouncedText.length}`}>
          {debouncedText.slice(lastIdx)}
        </span>
      );
    }

    return spans;
  };

  return (
    <section
      aria-label="Original text with highlighted PII and sanitized output"
      className="grid grid-cols-1 lg:grid-cols-2 gap-6"
    >
      {/* Left: Original with live highlights and drag/drop */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        className="bg-[#111726] border border-[#1f293d] rounded-xl flex flex-col shadow-xl overflow-hidden min-h-[380px]"
      >
        <div className="p-3.5 border-b border-[#1f293d] bg-[#0a0d14]/80 flex items-center justify-between">
          <label
            htmlFor="raw-document-textarea"
            className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-2 cursor-pointer"
          >
            Original Raw Document
            <span className="text-[10px] text-cyan-400 font-mono">
              (Drag & Drop .txt/.csv supported)
            </span>
          </label>
          <span className="text-xs text-slate-400 font-mono">
            {inputText.length} chars
          </span>
        </div>

        <div className="p-4 flex-1 flex flex-col space-y-3">
          <textarea
            id="raw-document-textarea"
            value={inputText}
            onChange={(e) => onTextChange(e.target.value)}
            placeholder="Paste confidential text or drag and drop files here..."
            aria-label="Confidential text input"
            className="w-full h-44 bg-[#0a0d14] border border-[#1f293d] rounded-lg p-3 text-xs font-mono text-slate-200 focus:outline-none focus:border-cyan-500 focus-visible:ring-2 focus-visible:ring-cyan-400 resize-none leading-relaxed"
          />

          <div className="pt-2 border-t border-[#1f293d]">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
              Live Detected Highlights:
            </div>
            <div className="p-3 bg-[#0a0d14] border border-[#1f293d] rounded-lg text-xs font-mono text-slate-300 max-h-48 overflow-y-auto whitespace-pre-wrap leading-relaxed">
              {renderHighlightedOriginal()}
            </div>
          </div>
        </div>
      </div>

      {/* Right: Sanitized Diff Output */}
      <div className="bg-[#111726] border border-[#1f293d] rounded-xl flex flex-col shadow-xl overflow-hidden min-h-[380px]">
        <div className="p-3.5 border-b border-[#1f293d] bg-[#0a0d14]/80 flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400 flex items-center gap-2">
            <CheckCircle className="w-3.5 h-3.5" aria-hidden="true" />
            Sanitized Output ({mode} mode)
          </span>
          <span className="text-xs text-slate-400 font-mono">
            {detectionResult.sanitizedText.length} chars
          </span>
        </div>

        <div className="p-4 flex-1">
          <pre
            aria-label="Sanitized text output preview"
            className="w-full h-full min-h-[320px] bg-[#0a0d14] border border-[#1f293d] rounded-lg p-3 text-xs font-mono text-emerald-300/90 overflow-y-auto whitespace-pre-wrap leading-relaxed"
          >
            {detectionResult.sanitizedText}
          </pre>
        </div>
      </div>
    </section>
  );
});

DiffPanels.displayName = 'DiffPanels';
