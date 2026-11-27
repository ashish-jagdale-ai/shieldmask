import { DetectionResult, RedactionMode } from './types';

export interface AuditReportData {
  reportId: string;
  timestamp: string;
  redactionMode: RedactionMode;
  totalEntitiesDetected: number;
  totalFalsePositivesFiltered: number;
  categoryBreakdown: Record<string, number>;
  falsePositivesBreakdown: Array<{
    category: string;
    reason: string;
    spanLength: number;
  }>;
  tokenSummary: Array<{
    token: string;
    category: string;
    maskedPreview: string;
    occurrences: number;
  }>;
  complianceAttestation: {
    clientSideProcessingOnly: boolean;
    zeroDataTransmission: boolean;
    rawPiiContainedInReport: boolean;
  };
}

export function generateAuditReport(
  result: DetectionResult,
  mode: RedactionMode
): AuditReportData {
  const reportId = `SHIELD-AUDIT-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

  return {
    reportId,
    timestamp: new Date().toISOString(),
    redactionMode: mode,
    totalEntitiesDetected: result.totalEntities,
    totalFalsePositivesFiltered: result.totalFalsePositives,
    categoryBreakdown: result.categoryCounts,
    falsePositivesBreakdown: result.falsePositives.map((fp) => ({
      category: fp.category,
      reason: fp.reason,
      spanLength: fp.endIndex - fp.startIndex,
    })),
    tokenSummary: result.tokenMappings.map((tm) => ({
      token: tm.token,
      category: tm.category,
      maskedPreview: tm.maskedPreview,
      occurrences: tm.occurrences,
    })),
    complianceAttestation: {
      clientSideProcessingOnly: true,
      zeroDataTransmission: true,
      rawPiiContainedInReport: false,
    },
  };
}

export function downloadJSON(filename: string, data: unknown): void {
  const jsonStr = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
