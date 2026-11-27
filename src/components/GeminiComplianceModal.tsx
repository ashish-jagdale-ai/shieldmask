import React, { useState } from 'react';
import { Sparkles, CheckCircle2, AlertTriangle, Key, ArrowRight, Loader2 } from 'lucide-react';
import { DetectionResult, RedactionMode } from '../engine/types';

interface ComplianceModalProps {
  isOpen: boolean;
  onClose: () => void;
  result: DetectionResult;
  mode: RedactionMode;
  documentType: string;
}

export const GeminiComplianceModal: React.FC<ComplianceModalProps> = ({
  isOpen,
  onClose,
  result,
  mode,
  documentType,
}) => {
  const [apiKey, setApiKey] = useState('');
  const [showKeyInput, setShowKeyInput] = useState(false);
  const [loading, setLoading] = useState(false);
  const [complianceReport, setComplianceReport] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  // Exact allowlisted metadata payload to be previewed
  const metadataPayload = {
    documentType: documentType || 'Custom Text',
    redactionMode: mode,
    totalCharacters: result.sanitizedText.length,
    aggregateCounts: result.categoryCounts,
    falsePositivesCount: result.totalFalsePositives,
    falsePositiveReasons: Array.from(new Set(result.falsePositives.map((fp) => fp.reason))),
  };

  const handleRequestBrief = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/compliance-brief', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(metadataPayload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Compliance brief generation failed');
      }
      setComplianceReport(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to reach compliance API');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="compliance-brief-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn"
    >
      <div className="bg-[#111726] border border-[#1f293d] rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl p-6 text-slate-100 space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-[#1f293d]">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-tr from-cyan-500/20 to-purple-500/20 border border-cyan-500/30 text-cyan-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 id="compliance-brief-title" className="text-lg font-bold">
                Gemini Compliance Brief
              </h2>
              <p className="text-xs text-slate-400">
                Automated regulatory risk analysis powered by Gemini 3.8 Flash
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close dialog"
            className="text-slate-400 hover:text-slate-200 text-lg px-2"
          >
            ✕
          </button>
        </div>

        {/* Verification Guarantee */}
        <div className="p-3.5 bg-emerald-950/20 border border-emerald-500/30 rounded-xl flex items-start gap-3 text-xs text-emerald-300">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
          <div>
            <span className="font-semibold">Privacy Boundary Guarantee: </span>
            This inspection transmits <strong>ZERO raw document text or PII</strong>. Only the aggregate metadata shown below is evaluated.
          </div>
        </div>

        {/* Outbound JSON Preview */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Outbound Allowlisted Metadata Preview
          </label>
          <pre className="p-3.5 bg-[#0a0d14] border border-[#1f293d] rounded-xl text-xs font-mono text-cyan-300 overflow-x-auto max-h-40">
            {JSON.stringify(metadataPayload, null, 2)}
          </pre>
        </div>

        {/* API Key configuration prompt */}
        <div className="p-3.5 bg-[#151c2e] border border-[#232e42] rounded-xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5 text-amber-400" />
              Gemini API Key (Optional — in-memory only)
            </span>
            <button
              onClick={() => setShowKeyInput(!showKeyInput)}
              className="text-xs text-cyan-400 hover:underline"
            >
              {showKeyInput ? 'Hide' : 'Configure custom key'}
            </button>
          </div>
          {showKeyInput && (
            <input
              type="password"
              placeholder="Paste your Gemini API key (never written to disk)"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              className="w-full bg-[#0a0d14] border border-[#1f293d] rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
            />
          )}
          <p className="text-[11px] text-slate-400">
            If no key is configured, the system provides a deterministic local regulatory risk analysis.
          </p>
        </div>

        {/* Error notification */}
        {error && (
          <div className="p-3 bg-red-950/30 border border-red-500/30 rounded-xl text-xs text-red-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Compliance Results View */}
        {complianceReport && (
          <div className="p-4 bg-[#0a0d14] border border-[#1f293d] rounded-xl space-y-3 animate-fadeIn text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-[#1f293d]">
              <span className="font-semibold text-slate-200">
                Risk Assessment Level:
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full font-bold uppercase text-[11px] ${
                  complianceReport.riskLevel === 'High'
                    ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                    : complianceReport.riskLevel === 'Medium'
                    ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                    : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                }`}
              >
                {complianceReport.riskLevel} Risk
              </span>
            </div>

            {complianceReport.dpdpAct2023Risk && (
              <div>
                <span className="font-semibold text-cyan-300">DPDP Act 2023: </span>
                <span className="text-slate-300">{complianceReport.dpdpAct2023Risk}</span>
              </div>
            )}

            {complianceReport.gdprRisk && (
              <div>
                <span className="font-semibold text-cyan-300">GDPR: </span>
                <span className="text-slate-300">{complianceReport.gdprRisk}</span>
              </div>
            )}

            {complianceReport.hipaaRisk && (
              <div>
                <span className="font-semibold text-cyan-300">HIPAA Safe Harbor: </span>
                <span className="text-slate-300">{complianceReport.hipaaRisk}</span>
              </div>
            )}

            {complianceReport.sharingChecklist && (
              <div className="space-y-1 pt-1">
                <span className="font-semibold text-slate-200">Sharing Checklist:</span>
                <ul className="list-disc pl-4 space-y-1 text-slate-300">
                  {complianceReport.sharingChecklist.map((item: string, i: number) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="text-[10px] text-slate-400 pt-2 border-t border-[#1f293d]">
              Source: {complianceReport.source} {complianceReport.notice && `• ${complianceReport.notice}`}
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#1a2333] hover:bg-[#232e42] text-xs font-medium text-slate-300 transition-colors"
          >
            Close
          </button>
          <button
            onClick={handleRequestBrief}
            disabled={loading}
            className="px-4 py-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-xs font-semibold text-slate-950 flex items-center gap-2 shadow-lg shadow-cyan-500/20 transition-all disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Auditing Metadata...
              </>
            ) : (
              <>
                Confirm & Request Brief
                <ArrowRight className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
