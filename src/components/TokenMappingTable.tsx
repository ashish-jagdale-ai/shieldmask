import React, { memo } from 'react';
import { Database } from 'lucide-react';
import { PIICategory } from '../engine/types';

interface TokenMapping {
  token: string;
  category: PIICategory;
  maskedPreview: string;
  originalValue: string;
  occurrences: number;
}

interface TokenMappingTableProps {
  mappings: TokenMapping[];
}

export const TokenMappingTable: React.FC<TokenMappingTableProps> = memo(({ mappings }) => {
  if (mappings.length === 0) {
    return (
      <div className="bg-[#111726] border border-[#1f293d] rounded-xl p-5 shadow-xl">
        <h4 className="text-sm font-semibold text-slate-200 flex items-center gap-2 mb-2">
          <Database className="w-4 h-4 text-cyan-400" aria-hidden="true" />
          Consistent Pseudonym Token Mappings
        </h4>
        <p className="text-xs text-slate-400">
          No unique entities detected yet. Load a preset or paste text to inspect deterministic pseudonym token assignments.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-[#111726] border border-[#1f293d] rounded-xl p-5 shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h4 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
          <Database className="w-4 h-4 text-cyan-400" aria-hidden="true" />
          Consistent Pseudonym Token Mappings
        </h4>
        <div className="text-[11px] px-2.5 py-1 rounded bg-cyan-950/40 text-cyan-300 border border-cyan-800/40">
          Displayed in UI only — never written to file downloads
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-[#1f293d]">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#0a0d14] text-slate-400 uppercase tracking-wider font-semibold border-b border-[#1f293d]">
            <tr>
              <th scope="col" className="p-3">Token</th>
              <th scope="col" className="p-3">Category</th>
              <th scope="col" className="p-3">Masked Preview</th>
              <th scope="col" className="p-3">Occurrences</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1f293d] font-mono">
            {mappings.map((m) => (
              <tr key={m.token} className="hover:bg-[#151c2e] transition-colors">
                <td className="p-3 font-bold text-cyan-400">{m.token}</td>
                <td className="p-3 font-sans capitalize text-slate-300">
                  <span className="px-2 py-0.5 rounded text-[11px] bg-[#1a2333] border border-[#2d3a52]">
                    {m.category}
                  </span>
                </td>
                <td className="p-3 text-slate-400">{m.maskedPreview}</td>
                <td className="p-3">
                  <span className="px-2 py-0.5 rounded text-[11px] bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
                    {m.occurrences}×
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
});

TokenMappingTable.displayName = 'TokenMappingTable';
