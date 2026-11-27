import { useState, useEffect, useMemo, useCallback } from 'react';
import { PIICategory, RedactionMode, DetectionResult } from '../engine/types';
import { scanAndSanitize } from '../engine/engine';
import { SAMPLE_PRESETS } from '../engine/presets';
import { generateAuditReport, downloadJSON } from '../engine/audit';

export function usePiiSanitizer() {
  const [inputText, setInputText] = useState<string>(SAMPLE_PRESETS[0].content);
  const [activePresetId, setActivePresetId] = useState<string>('preset-1');
  const [fileName, setFileName] = useState<string | null>(null);
  const [mode, setMode] = useState<RedactionMode>('full');
  const [useTypedMask, setUseTypedMask] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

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

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(detectionResult.sanitizedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [detectionResult.sanitizedText]);

  const handleDownloadSanitized = useCallback(() => {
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
  }, [fileName, detectionResult.sanitizedText]);

  const handleExportAudit = useCallback(() => {
    const auditData = generateAuditReport(detectionResult, mode);
    downloadJSON('shieldmask-audit-report.json', auditData);
  }, [detectionResult, mode]);

  const handleSelectPreset = useCallback((presetId: string, content: string) => {
    setInputText(content);
    setActivePresetId(presetId);
    setFileName(null);
  }, []);

  const handleTextChange = useCallback((text: string) => {
    setInputText(text);
    setActivePresetId('');
  }, []);

  const handleFileUpload = useCallback((file: File) => {
    setFileName(file.name);
    setActivePresetId('');
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) setInputText(content);
    };
    reader.readAsText(file);
  }, []);

  const toggleCategory = useCallback((category: PIICategory) => {
    setEnabledCategories((prev) => ({
      ...prev,
      [category]: !prev[category],
    }));
  }, []);

  return {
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
  };
}
