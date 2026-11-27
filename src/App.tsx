import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import {
  Shield,
  Download,
  Copy,
  CheckCircle,
  Eye,
  EyeOff,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import { PIICategory } from './engine/types';
import { SAMPLE_PRESETS } from './engine/presets';
import { PrivacyPanel } from './components/PrivacyPanel';
import { FalsePositiveCounter } from './components/FalsePositiveCounter';
import { TokenMappingTable } from './components/TokenMappingTable';
import { PresetBar } from './components/PresetBar';
import { DiffPanels } from './components/DiffPanels';
import { usePiiSanitizer } from './hooks/usePiiSanitizer';
import promptLogRaw from '../PROMPT_LOG.md?raw';

// Lazy-load heavier or modal components
const GoogleEntityChart = lazy(() =>
  import('./components/GoogleEntityChart').then((module) => ({
    default: module.GoogleEntityChart,
  }))
);

const GeminiComplianceModal = lazy(() =>
  import('./components/GeminiComplianceModal').then((module) => ({
    default: module.GeminiComplianceModal,
  }))
);

const PromptLogModal = lazy(() =>
  import('./components/PromptLogModal').then((module) => ({
    default: module.PromptLogModal,
  }))
);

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
  const {
    inputText,
    debouncedText,
    activePresetId,
    fileName,
    mode,
    setMode,
    useTypedMask,
    setUseTypedMask,
    copied,
    enabledCategories,
    toggleCategory,
    detectionResult,
    handleCopy,
    handleDownloadSanitized,
    handleExportAudit,
    handleSelectPreset,
    handleTextChange,
    handleFileUpload,
  } = usePiiSanitizer();

  const [isComplianceOpen, setIsComplianceOpen] = useState<boolean>(false);
  const [isPromptLogOpen, setIsPromptLogOpen] = useState<boolean>(false);
  const [promptLogText, setPromptLogText] = useState<string>('');

  const complianceTriggerRef = useRef<HTMLButtonElement>(null);
  const promptLogTriggerRef = useRef<HTMLButtonElement>(null);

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

  return (
    <div className="min-h-screen bg-[#0a0d14] text-slate-100 flex flex-col">
      {/* Skip to Content for Accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 bg-cyan-500 text-slate-950 px-4 py-2 rounded font-bold z-50 focus:outline-none focus:ring-2 focus:ring-cyan-300"
      >
        Skip to main content
      </a>

      {/* Header */}
      <header className="border-b border-[#1f293d] bg-[#111726]/80 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 text-slate-950 shadow-lg shadow-cyan-500/20">
              <Shield className="w-6 h-6" aria-hidden="true" />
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
              ref={promptLogTriggerRef}
              type="button"
              onClick={() => setIsPromptLogOpen(true)}
              aria-label="View Prompt Log PROMPT_LOG.md"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1a2333] hover:bg-[#243147] border border-[#2d3a52] text-xs font-medium text-slate-300 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <BookOpen className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
              <span>Prompt Log</span>
            </button>

            <button
              ref={complianceTriggerRef}
              type="button"
              onClick={() => setIsComplianceOpen(true)}
              aria-label="Generate Gemini Regulatory Compliance Brief"
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-semibold text-xs shadow-md shadow-cyan-500/20 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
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
        <PresetBar
          activePresetId={activePresetId}
          fileName={fileName}
          onSelectPreset={handleSelectPreset}
          onFileUpload={handleFileUpload}
        />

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
                    type="button"
                    role="switch"
                    aria-checked={isEnabled}
                    onClick={() => toggleCategory(cat)}
                    aria-label={`Toggle ${CATEGORY_NAMES[cat]} category detection`}
                    className="text-slate-400 hover:text-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded"
                  >
                    {isEnabled ? (
                      <Eye className="w-3 h-3 text-cyan-400" aria-hidden="true" />
                    ) : (
                      <EyeOff className="w-3 h-3 text-slate-600" aria-hidden="true" />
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
            <span id="redaction-mode-label" className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Redaction Mode:
            </span>
            <div
              role="radiogroup"
              aria-labelledby="redaction-mode-label"
              className="flex rounded-lg bg-[#0a0d14] p-1 border border-[#1f293d]"
            >
              <button
                type="button"
                role="radio"
                aria-checked={mode === 'full'}
                onClick={() => setMode('full')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                  mode === 'full'
                    ? 'bg-cyan-500 text-slate-950 font-bold shadow-md'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Full Mask
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={mode === 'partial'}
                onClick={() => setMode('partial')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                  mode === 'partial'
                    ? 'bg-cyan-500 text-slate-950 font-bold shadow-md'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Partial Mask
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={mode === 'pseudonym'}
                onClick={() => setMode('pseudonym')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                  mode === 'pseudonym'
                    ? 'bg-cyan-500 text-slate-950 font-bold shadow-md'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Consistent Pseudonymization
              </button>
            </div>

            {mode === 'full' && (
              <label htmlFor="typed-masks-checkbox" className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer pl-2">
                <input
                  id="typed-masks-checkbox"
                  type="checkbox"
                  checked={useTypedMask}
                  onChange={(e) => setUseTypedMask(e.target.checked)}
                  className="rounded border-[#2d3a52] bg-[#0a0d14] text-cyan-500 focus:ring-2 focus:ring-cyan-500"
                />
                <span>Typed masks ([EMAIL_REDACTED], etc.)</span>
              </label>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportAudit}
              aria-label="Export 1-Click JSON Audit Report"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1a2333] hover:bg-[#232e42] border border-[#2d3a52] text-xs font-medium text-slate-300 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <Download className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
              <span>JSON Audit Report</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy sanitized output"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1a2333] hover:bg-[#232e42] border border-[#2d3a52] text-xs font-medium text-slate-300 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              {copied ? (
                <>
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                  <span className="text-emerald-400">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                  <span>Copy Output</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadSanitized}
              aria-label="Download sanitized file"
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs shadow-md shadow-cyan-500/20 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Download File</span>
            </button>
          </div>
        </section>

        {/* Side-by-side Diff View */}
        <DiffPanels
          inputText={inputText}
          debouncedText={debouncedText}
          detectionResult={detectionResult}
          mode={mode}
          onTextChange={handleTextChange}
          onFileUpload={handleFileUpload}
          categoryNames={CATEGORY_NAMES}
          categoryColors={CATEGORY_COLORS}
        />

        {/* Charts and False Positive Counter */}
        <section aria-label="Visual statistics and false positive breakdown" className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Suspense fallback={<div className="bg-[#111726] border border-[#1f293d] rounded-xl p-4 text-xs text-slate-400 h-48 flex items-center justify-center">Loading chart...</div>}>
            <GoogleEntityChart counts={detectionResult.categoryCounts} />
          </Suspense>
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

      {/* Modals with Lazy Loading & Suspense */}
      <Suspense fallback={null}>
        {isComplianceOpen && (
          <GeminiComplianceModal
            isOpen={isComplianceOpen}
            onClose={() => setIsComplianceOpen(false)}
            result={detectionResult}
            mode={mode}
            triggerRef={complianceTriggerRef}
            documentType={
              activePresetId
                ? SAMPLE_PRESETS.find((p) => p.id === activePresetId)?.name || 'Custom'
                : fileName
                ? 'Uploaded File'
                : 'Custom Text'
            }
          />
        )}

        {isPromptLogOpen && (
          <PromptLogModal
            isOpen={isPromptLogOpen}
            onClose={() => setIsPromptLogOpen(false)}
            triggerRef={promptLogTriggerRef}
            promptLogContent={promptLogText}
          />
        )}
      </Suspense>
    </div>
  );
};

export default App;
