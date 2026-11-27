// Detection and Redaction types and specifications

export type PIICategory = 'email' | 'pan' | 'card' | 'aadhaar' | 'ip' | 'phone';

export type RedactionMode = 'full' | 'partial' | 'pseudonym';

export interface EntityMatch {
  id: string;
  category: PIICategory;
  value: string;
  startIndex: number;
  endIndex: number;
  maskedValue: string;
  metadata?: {
    cardNetwork?: 'Visa' | 'Mastercard' | 'Amex' | 'Discover' | 'Unknown';
    panType?: string;
  };
}

export interface FalsePositive {
  id: string;
  category: PIICategory;
  value: string;
  startIndex: number;
  endIndex: number;
  reason: 'Failed Luhn checksum' | 'Failed Verhoeff checksum' | 'Invalid PAN entity character' | 'Invalid IPv4 octet';
}

export interface DetectionResult {
  entities: EntityMatch[];
  falsePositives: FalsePositive[];
  sanitizedText: string;
  categoryCounts: Record<PIICategory, number>;
  totalEntities: number;
  totalFalsePositives: number;
  tokenMappings: Array<{
    token: string;
    category: PIICategory;
    maskedPreview: string;
    originalValue: string;
    occurrences: number;
  }>;
}

export interface SanitizerOptions {
  mode: RedactionMode;
  useTypedMask?: boolean; // For full mask: [EMAIL_REDACTED] vs [REDACTED]
  enabledCategories?: Record<PIICategory, boolean>;
}
