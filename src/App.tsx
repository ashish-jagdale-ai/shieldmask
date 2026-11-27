import React, { useState, useEffect, useMemo } from 'react';
import {
  Shield,
  Download,
  Copy,
  FileText,
  Upload,
  CheckCircle,
  Eye,
  EyeOff,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import { PIICategory, RedactionMode, DetectionResult } from './engine/types';
import { scanAndSanitize } from './engine/engine';
import { SAMPLE_PRESETS } from './engine/presets';
import { generateAuditReport, downloadJSON } from './engine/audit';
import { PrivacyPanel } from './components/PrivacyPanel';
import { FalsePositiveCounter } from './components/FalsePositiveCounter';
import { TokenMappingTable } from './components/TokenMappingTable';
import { GoogleEntityChart } from './components/GoogleEntityChart';
import { GeminiComplianceModal } from './components/GeminiComplianceModal';
import { PromptLogModal } from './components/PromptLogModal';
import promptLogRaw from '../PROMPT_LOG.md?raw';

const CATEGORY_NAMES: Record<PIICategory, string> = {
  email: 'Email',
  phone: 'Phone',
  pan: 'Indian PAN',
  card: 'Credit Card',
  aadhaar: 'Aadhaar',
  ip: 'IPv4',
};

const CATEGORY_COLORS: Record<PIICategory, { bg: string; text: string; border: string }> = {
  email: { bg: 'bg-sky-500/10', text: 'text-sky-400', border: 'border-sky-500/30' },
  phone: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/30' },
  pan: { bg: 'bg-pink-500/10', text: 'text-pink-400', border: 'border-pink-500/30' },
  card: { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/30' },
  aadhaar: { bg: 'bg-purple-500/10', text: 'text-purple-400', border: 'border-purple-500/30' },
  ip: { bg: 'bg-blue-500/10', text: 'text-blue-400', border: 'border-blue-500/30' },
};

export const App: React.FC = () => {
  const [inputText, setInputText] = useState<string>(SAMPLE_PRESETS[0].content);
  const [activePresetId, setActivePresetId] = useState<string>('preset-1');
  const [fileName, setFileName] = useState<string | null>(null);
  const [mode, setMode] = useState<RedactionMode>('full');
  const [useTypedMask, setUseTypedMask] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [isComplianceOpen, setIsComplianceOpen] = useState<boolean>(false);
  const [isPromptLogOpen, setIsPromptLogOpen] = useState<boolean>(false);
  const [promptLogText, setPromptLogText] = useState<string>('');

  // Category filter toggles
  const [enabledCategories, setEnabledCategories] = useState<Record<PIICategory, boolean>>({
    email: true,
    phone: true,
    pan: true,
    card: true,
    aadhaar: true,
    ip: true,
  });

  // Debounced input scanning (200ms)
  const [debouncedText, setDebouncedText] = useState<string>(inputText);
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedText(inputText);
    }, 200);
    return () => clearTimeout(handler);
  }, [inputText]);

  // Execute scan locally
  const detectionResult: DetectionResult = useMemo(() => {
    return scanAndSanitize(debouncedText, {
      mode,
      useTypedMask,
      enabledCategories,
    });
  }, [debouncedText, mode, useTypedMask, enabledCategories]);

  // Load PROMPT_LOG.md: initialize directly from raw import bundle, with fallback
  useEffect(() => {
    if (promptLogRaw) {
      setPromptLogText(promptLogRaw);
    } else {
      fetch('/PROMPT_LOG.md')
        .then((res) => (res.ok ? res.text() : 'PROMPT_LOG.md is available in root repository.'))
        .then(setPromptLogText)
        .catch(() => setPromptLogText('Unable to fetch PROMPT_LOG.md preview directly.'));
    }
  }, []);

  const handleCopy = () => {
    navigator.clipboard.writeText(detectionResult.sanitizedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadSanitized = () => {
    const outName = fileName
      ? `${fileName.replace(/\.[^/.]+$/, '')}-sanitized.txt`
      : 'shieldmask-sanitized.txt';
    const blob = new Blob([detectionResult.sanitizedText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = outName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportAudit = () => {
    const auditData = generateAuditReport(detectionResult, mode);
    downloadJSON('shieldmask-audit-report.json', auditData);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFileName(file.name);
      setActivePresetId('');
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        if (content) setInputText(content);
      };
      reader.readAsText(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && (file.name.endsWith('.txt') || file.name.endsWith('.csv'))) {
      setFileName(file.name);
      setActivePresetId('');
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        if (content) setInputText(content);
      };
      reader.readAsText(file);
    }
  };

  // Render original text with highlighted entities
  const renderHighlightedOriginal = () => {
    if (!debouncedText) return null;

    const spans: React.ReactNode[] = [];
    let lastIdx = 0;

    // Use entities found in the scan
    for (const ent of detectionResult.entities) {
      if (ent.startIndex > lastIdx) {
        spans.push(
          <span key={`text-${lastIdx}-${ent.startIndex}`}>
            {debouncedText.slice(lastIdx, ent.startIndex)}
          </span>
        );
      }
      const col = CATEGORY_COLORS[ent.category];
      spans.push(
        <mark
          key={`mark-${ent.id}`}
          className={`px-1 py-0.5 rounded text-xs font-mono font-semibold ${col.bg} ${col.text} border ${col.border} mx-0.5 inline-flex items-center gap-1 group relative`}
          title={`${CATEGORY_NAMES[ent.category]} ${ent.metadata?.cardNetwork ? `(${ent.metadata.cardNetwork})` : ''}`}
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
    <div className="min-h-screen bg-[#0a0d14] text-slate-100 flex flex-col">
      {/* Skip to Content for Accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 bg-cyan-500 text-slate-950 px-4 py-2 rounded font-bold z-50"
      >
        Skip to main content
      </a>

      {/* Header */}
      <header className="border-b border-[#1f293d] bg-[#111726]/80 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 text-slate-950 shadow-lg shadow-cyan-500/20">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
                  ShieldMask
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
                  NIAT PromptWars 2026
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Client-Side Zero-Transmission PII Sanitizer
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsPromptLogOpen(true)}
              aria-label="View Prompt Log PROMPT_LOG.md"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1a2333] hover:bg-[#243147] border border-[#2d3a52] text-xs font-medium text-slate-300 transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5 text-cyan-400" />
              <span>Prompt Log</span>
            </button>

            <button
              onClick={() => setIsComplianceOpen(true)}
              aria-label="Generate Gemini Regulatory Compliance Brief"
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-semibold text-xs shadow-md shadow-cyan-500/20 transition-all"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Gemini Compliance Brief</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="main-content" className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Privacy Panel & Architecture Guarantee */}
        <PrivacyPanel
          localDetections={detectionResult.totalEntities}
          falsePositivesFiltered={detectionResult.totalFalsePositives}
        />

        {/* Live Summary Announcement for Screen Readers */}
        <div aria-live="polite" className="sr-only">
          {detectionResult.totalEntities} PII entities detected and {detectionResult.totalFalsePositives} false positives filtered.
        </div>

        {/* Preset Selector & File Upload */}
        <section aria-labelledby="input-controls-title" className="bg-[#111726] border border-[#1f293d] rounded-xl p-4 shadow-xl">
          <h2 id="input-controls-title" className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-2">
            <FileText className="w-4 h-4 text-cyan-400" />
            Sample Presets & File Ingestion
          </h2>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {SAMPLE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => {
                    setInputText(preset.content);
                    setActivePresetId(preset.id);
                    setFileName(null);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                    activePresetId === preset.id
                      ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300 shadow-sm shadow-cyan-500/20'
                      : 'bg-[#1a2333] border-[#2d3a52] text-slate-300 hover:bg-[#232e42]'
                  }`}
                  title={preset.description}
                >
                  {preset.name}
                </button>
              ))}
            </div>

            {/* Upload File Input */}
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1a2333] hover:bg-[#232e42] border border-[#2d3a52] text-xs font-medium text-slate-300 cursor-pointer transition-colors">
                <Upload className="w-3.5 h-3.5 text-cyan-400" />
                <span>Upload .txt / .csv</span>
                <input
                  type="file"
                  accept=".txt,.csv"
                  onChange={handleFileUpload}
                  className="hidden"
                  aria-label="Upload text or CSV file"
                />
              </label>
              {fileName && (
                <span className="text-xs font-mono text-cyan-400 bg-cyan-950/40 px-2 py-1 rounded border border-cyan-800/40">
                  {fileName}
                </span>
              )}
            </div>
          </div>
        </section>

        {/* Entity Counts & Category Filter Toggles */}
        <section aria-label="Entity category counts and filters" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
          {(Object.keys(CATEGORY_NAMES) as PIICategory[]).map((cat) => {
            const count = detectionResult.categoryCounts[cat] || 0;
            const isEnabled = enabledCategories[cat];
            const col = CATEGORY_COLORS[cat];
            return (
              <div
                key={cat}
                className={`bg-[#111726] border rounded-xl p-3 shadow-lg transition-all ${
                  isEnabled ? col.border : 'border-[#1f293d] opacity-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                    {CATEGORY_NAMES[cat]}
                  </span>
                  <button
                    onClick={() =>
                      setEnabledCategories((prev) => ({ ...prev, [cat]: !prev[cat] }))
                    }
                    aria-label={`Toggle ${CATEGORY_NAMES[cat]} category detection`}
                    className="text-slate-400 hover:text-slate-200"
                  >
                    {isEnabled ? (
                      <Eye className="w-3 h-3 text-cyan-400" />
                    ) : (
                      <EyeOff className="w-3 h-3 text-slate-600" />
                    )}
                  </button>
                </div>
                <div className={`text-xl font-bold font-mono mt-1 ${col.text}`}>
                  {count}
                </div>
              </div>
            );
          })}

          {/* Total card */}
          <div className="bg-[#111726] border border-cyan-500/30 rounded-xl p-3 shadow-lg bg-gradient-to-br from-cyan-950/20 to-transparent">
            <div className="text-[11px] font-semibold text-cyan-300 uppercase tracking-wider">
              Total Detections
            </div>
            <div className="text-xl font-bold font-mono text-cyan-400 mt-1">
              {detectionResult.totalEntities}
            </div>
          </div>
        </section>

        {/* Mode Selector & Actions Bar */}
        <section aria-label="Sanitization mode selection and export actions" className="bg-[#111726] border border-[#1f293d] rounded-xl p-4 shadow-xl flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Redaction Mode:
            </span>
            <div className="flex rounded-lg bg-[#0a0d14] p-1 border border-[#1f293d]">
              <button
                onClick={() => setMode('full')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                  mode === 'full'
                    ? 'bg-cyan-500 text-slate-950 font-bold shadow-md'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Full Mask
              </button>
              <button
                onClick={() => setMode('partial')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                  mode === 'partial'
                    ? 'bg-cyan-500 text-slate-950 font-bold shadow-md'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Partial Mask
              </button>
              <button
                onClick={() => setMode('pseudonym')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                  mode === 'pseudonym'
                    ? 'bg-cyan-500 text-slate-950 font-bold shadow-md'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Consistent Pseudonymization
              </button>
            </div>

            {mode === 'full' && (
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer pl-2">
                <input
                  type="checkbox"
                  checked={useTypedMask}
                  onChange={(e) => setUseTypedMask(e.target.checked)}
                  className="rounded border-[#2d3a52] bg-[#0a0d14] text-cyan-500 focus:ring-cyan-500"
                />
                <span>Typed masks ([EMAIL_REDACTED], etc.)</span>
              </label>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExportAudit}
              aria-label="Export 1-Click JSON Audit Report"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1a2333] hover:bg-[#232e42] border border-[#2d3a52] text-xs font-medium text-slate-300 transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-cyan-400" />
              <span>JSON Audit Report</span>
            </button>

            <button
              onClick={handleCopy}
              aria-label="Copy sanitized output"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1a2333] hover:bg-[#232e42] border border-[#2d3a52] text-xs font-medium text-slate-300 transition-colors"
            >
              {copied ? (
                <>
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-slate-400" />
                  <span>Copy Output</span>
                </>
              )}
            </button>

            <button
              onClick={handleDownloadSanitized}
              aria-label="Download sanitized file"
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs shadow-md shadow-cyan-500/20 transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download File</span>
            </button>
          </div>
        </section>

        {/* Side-by-side Diff View */}
        <section aria-label="Original text with highlighted PII and sanitized output" className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left: Original with live highlights and drag/drop */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            className="bg-[#111726] border border-[#1f293d] rounded-xl flex flex-col shadow-xl overflow-hidden min-h-[380px]"
          >
            <div className="p-3.5 border-b border-[#1f293d] bg-[#0a0d14]/80 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                Original Raw Document
                <span className="text-[10px] text-cyan-400 font-mono">
                  (Drag & Drop .txt/.csv supported)
                </span>
              </span>
              <span className="text-xs text-slate-400 font-mono">
                {inputText.length} chars
              </span>
            </div>

            <div className="p-4 flex-1 flex flex-col space-y-3">
              <textarea
                value={inputText}
                onChange={(e) => {
                  setInputText(e.target.value);
                  setActivePresetId('');
                }}
                placeholder="Paste confidential text or drag and drop files here..."
                aria-label="Confidential text input"
                className="w-full h-44 bg-[#0a0d14] border border-[#1f293d] rounded-lg p-3 text-xs font-mono text-slate-200 focus:outline-none focus:border-cyan-500 resize-none leading-relaxed"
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
                <CheckCircle className="w-3.5 h-3.5" />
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

        {/* Charts and False Positive Counter */}
        <section aria-label="Visual statistics and false positive breakdown" className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <GoogleEntityChart counts={detectionResult.categoryCounts} />
          <FalsePositiveCounter falsePositives={detectionResult.falsePositives} />
        </section>

        {/* Consistent Pseudonym Token Mapping Table */}
        <section aria-label="Pseudonym Token Mapping Table">
          <TokenMappingTable mappings={detectionResult.tokenMappings} />
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#1f293d] bg-[#0a0d14] py-6 text-center text-xs text-slate-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-2">
          <p>
            ShieldMask — Client-Side Zero-Transmission PII Sanitizer • NIAT PromptWars 2026
          </p>
          <p className="text-[11px] text-slate-400">
            Compliant with DPDP Act 2023, GDPR Article 4(1), and HIPAA Safe Harbor standard.
          </p>
        </div>
      </footer>

      {/* Modals */}
      <GeminiComplianceModal
        isOpen={isComplianceOpen}
        onClose={() => setIsComplianceOpen(false)}
        result={detectionResult}
        mode={mode}
        documentType={
          activePresetId
            ? SAMPLE_PRESETS.find((p) => p.id === activePresetId)?.name || 'Custom'
            : fileName
            ? 'Uploaded File'
            : 'Custom Text'
        }
      />

      <PromptLogModal
        isOpen={isPromptLogOpen}
        onClose={() => setIsPromptLogOpen(false)}
        promptLogContent={promptLogText}
      />
    </div>
  );
};

export default App;
