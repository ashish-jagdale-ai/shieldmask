import React, { memo } from 'react';
import { FileText, Upload } from 'lucide-react';
import { SAMPLE_PRESETS, SamplePreset } from '../engine/presets';

interface PresetBarProps {
  activePresetId: string;
  fileName: string | null;
  onSelectPreset: (presetId: string, content: string) => void;
  onFileUpload: (file: File) => void;
}

export const PresetBar: React.FC<PresetBarProps> = memo(({
  activePresetId,
  fileName,
  onSelectPreset,
  onFileUpload,
}) => {
  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileUpload(file);
    }
  };

  return (
    <section
      aria-labelledby="input-controls-title"
      className="bg-[#111726] border border-[#1f293d] rounded-xl p-4 shadow-xl"
    >
      <h2
        id="input-controls-title"
        className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-2"
      >
        <FileText className="w-4 h-4 text-cyan-400" aria-hidden="true" />
        Sample Presets & File Ingestion
      </h2>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Sample presets">
          {SAMPLE_PRESETS.map((preset: SamplePreset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectPreset(preset.id, preset.content)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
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
          <label
            htmlFor="file-upload-input"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1a2333] hover:bg-[#232e42] border border-[#2d3a52] text-xs font-medium text-slate-300 cursor-pointer transition-colors focus-within:ring-2 focus-within:ring-cyan-400"
          >
            <Upload className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
            <span>Upload .txt / .csv</span>
            <input
              id="file-upload-input"
              type="file"
              accept=".txt,.csv"
              onChange={handleFileInputChange}
              className="sr-only"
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
  );
});

PresetBar.displayName = 'PresetBar';
