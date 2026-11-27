import {
  EntityMatch,
  FalsePositive,
  PIICategory,
  SanitizerOptions,
  DetectionResult,
} from './types';
import {
  luhnValid,
  verhoeffValid,
  panHolderValid,
  ipv4Valid,
  getCardNetwork,
  PAN_HOLDER_TYPES,
} from './validators';

interface SpanClaim {
  startIndex: number;
  endIndex: number;
  isValid: boolean;
  match?: EntityMatch;
  falsePositive?: FalsePositive;
}

function overlaps(start: number, end: number, claims: SpanClaim[]): boolean {
  for (const claim of claims) {
    // If ranges overlap: max(start1, start2) < min(end1, end2)
    if (Math.max(start, claim.startIndex) < Math.min(end, claim.endIndex)) {
      return true;
    }
  }
  return false;
}

/**
 * Normalizes sensitive entity values to ensure deterministic and consistent pseudonym mapping.
 *
 * @param category - The PII category of the entity (e.g. email, pan, card, etc.)
 * @param val - The raw text value detected in the document
 * @returns The normalized string representation for token lookup
 */
export function normalizeValue(category: PIICategory, val: string): string {
  if (category === 'email') {
    return val.trim().toLowerCase();
  }
  if (category === 'pan') {
    return val.trim().toUpperCase();
  }
  if (category === 'ip') {
    return val.trim();
  }
  // card, aadhaar, phone: strip non-digits or standardise
  if (category === 'card' || category === 'aadhaar') {
    return val.replace(/\D/g, '');
  }
  if (category === 'phone') {
    return val.replace(/[\s-]/g, '');
  }
  return val.trim();
}

/**
 * Formats a sensitive entity into a safe partial mask preview preserving verification context.
 *
 * @param category - The PII category of the entity
 * @param value - The raw text value of the entity
 * @returns The masked string according to category-specific partial masking rules
 */
export function formatPartialMask(category: PIICategory, value: string): string {
  switch (category) {
    case 'email': {
      const parts = value.split('@');
      if (parts.length === 2) {
        const local = parts[0];
        const domain = parts[1];
        const first = local.length > 0 ? local[0] : '';
        return `${first}***@${domain}`;
      }
      return `${value[0]}***`;
    }
    case 'phone': {
      // phone `+91-XXXXXX7890`
      const digits = value.replace(/\D/g, '');
      const last4 = digits.slice(-4);
      return `+91-XXXXXX${last4}`;
    }
    case 'pan': {
      // PAN `ABCDE****F`
      const clean = value.toUpperCase();
      if (clean.length === 10) {
        return `${clean.slice(0, 5)}****${clean.slice(9)}`;
      }
      return `${clean.slice(0, 3)}****`;
    }
    case 'card': {
      // card `XXXX-XXXX-XXXX-1111`
      const digits = value.replace(/\D/g, '');
      const last4 = digits.slice(-4);
      return `XXXX-XXXX-XXXX-${last4}`;
    }
    case 'aadhaar': {
      // aadhaar `XXXX-XXXX-0124`
      const digits = value.replace(/\D/g, '');
      const last4 = digits.slice(-4);
      return `XXXX-XXXX-${last4}`;
    }
    case 'ip': {
      // IP `203.0.***.42`
      const octets = value.split('.');
      if (octets.length === 4) {
        return `${octets[0]}.${octets[1]}.***.${octets[3]}`;
      }
      return value;
    }
  }
}

/**
 * Scans input text and redacts sensitive PII entities using a deterministic ordered pipeline:
 * email -> PAN -> card -> Aadhaar -> IP -> phone.
 *
 * Spans that match regex patterns but fail validation (checksums, octets, etc.)
 * are silently consumed to prevent downstream detector overlap.
 *
 * @param text - The raw input document text to scan and sanitize
 * @param options - Configuration options including redaction mode and category filters
 * @returns DetectionResult containing sanitized text, detected entities, and filtered false positives
 */
export function scanAndSanitize(
  text: string,
  options: SanitizerOptions = { mode: 'full', useTypedMask: false }
): DetectionResult {
  const claims: SpanClaim[] = [];
  const falsePositives: FalsePositive[] = [];
  const entities: EntityMatch[] = [];

  const enabled = {
    email: options.enabledCategories?.email ?? true,
    pan: options.enabledCategories?.pan ?? true,
    card: options.enabledCategories?.card ?? true,
    aadhaar: options.enabledCategories?.aadhaar ?? true,
    ip: options.enabledCategories?.ip ?? true,
    phone: options.enabledCategories?.phone ?? true,
  };

  // 1. EMAIL
  // /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g
  {
    const regex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      if (!overlaps(start, end, claims)) {
        const val = match[0];
        const matchObj: EntityMatch = {
          id: `email-${start}-${end}`,
          category: 'email',
          value: val,
          startIndex: start,
          endIndex: end,
          maskedValue: '',
        };
        claims.push({ startIndex: start, endIndex: end, isValid: true, match: matchObj });
        entities.push(matchObj);
      }
    }
  }

  // 2. PAN
  // /\b[A-Z]{5}[0-9]{4}[A-Z]\b/g, then 4th char in C, P, H, F, A, T, B, L, J, G
  {
    const regex = /\b[A-Z]{5}[0-9]{4}[A-Z]\b/g;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      if (!overlaps(start, end, claims)) {
        const val = match[0];
        if (panHolderValid(val)) {
          const fourth = val[3].toUpperCase();
          const matchObj: EntityMatch = {
            id: `pan-${start}-${end}`,
            category: 'pan',
            value: val,
            startIndex: start,
            endIndex: end,
            maskedValue: '',
            metadata: {
              panType: PAN_HOLDER_TYPES[fourth] || 'Unknown',
            },
          };
          claims.push({ startIndex: start, endIndex: end, isValid: true, match: matchObj });
          entities.push(matchObj);
        } else {
          // Candidate matched pattern but failed validation: span claimed silently!
          const fp: FalsePositive = {
            id: `fp-pan-${start}-${end}`,
            category: 'pan',
            value: val,
            startIndex: start,
            endIndex: end,
            reason: 'Invalid PAN entity character',
          };
          claims.push({ startIndex: start, endIndex: end, isValid: false, falsePositive: fp });
          falsePositives.push(fp);
        }
      }
    }
  }

  // 3. CARD
  // /\b(?:\d[ -]?){12,18}\d\b/g, strip separators, then Luhn validation. Flag only if Luhn passes.
  {
    const regex = /\b(?:\d[ -]?){12,18}\d\b/g;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      if (!overlaps(start, end, claims)) {
        const val = match[0];
        if (luhnValid(val)) {
          const matchObj: EntityMatch = {
            id: `card-${start}-${end}`,
            category: 'card',
            value: val,
            startIndex: start,
            endIndex: end,
            maskedValue: '',
            metadata: {
              cardNetwork: getCardNetwork(val),
            },
          };
          claims.push({ startIndex: start, endIndex: end, isValid: true, match: matchObj });
          entities.push(matchObj);
        } else {
          const fp: FalsePositive = {
            id: `fp-card-${start}-${end}`,
            category: 'card',
            value: val,
            startIndex: start,
            endIndex: end,
            reason: 'Failed Luhn checksum',
          };
          claims.push({ startIndex: start, endIndex: end, isValid: false, falsePositive: fp });
          falsePositives.push(fp);
        }
      }
    }
  }

  // 4. AADHAAR
  // /\b\d{4}\s\d{4}\s\d{4}\b/g and /\b\d{12}\b/g, then 1st digit 2–9 AND Verhoeff checksum
  {
    const regexAadhaar = /\b(?:\d{4}\s\d{4}\s\d{4}|\d{12})\b/g;
    let match: RegExpExecArray | null;
    while ((match = regexAadhaar.exec(text)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      if (!overlaps(start, end, claims)) {
        const val = match[0];
        if (verhoeffValid(val)) {
          const matchObj: EntityMatch = {
            id: `aadhaar-${start}-${end}`,
            category: 'aadhaar',
            value: val,
            startIndex: start,
            endIndex: end,
            maskedValue: '',
          };
          claims.push({ startIndex: start, endIndex: end, isValid: true, match: matchObj });
          entities.push(matchObj);
        } else {
          const fp: FalsePositive = {
            id: `fp-aadhaar-${start}-${end}`,
            category: 'aadhaar',
            value: val,
            startIndex: start,
            endIndex: end,
            reason: 'Failed Verhoeff checksum',
          };
          claims.push({ startIndex: start, endIndex: end, isValid: false, falsePositive: fp });
          falsePositives.push(fp);
        }
      }
    }
  }

  // 5. IPv4
  // /\b(?:\d{1,3}\.){3}\d{1,3}\b/g, then validate every octet is 0–255. Reject 300.12.4.1.
  {
    const regex = /\b(?:\d{1,3}\.){3}\d{1,3}\b/g;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      if (!overlaps(start, end, claims)) {
        const val = match[0];
        if (ipv4Valid(val)) {
          const matchObj: EntityMatch = {
            id: `ip-${start}-${end}`,
            category: 'ip',
            value: val,
            startIndex: start,
            endIndex: end,
            maskedValue: '',
          };
          claims.push({ startIndex: start, endIndex: end, isValid: true, match: matchObj });
          entities.push(matchObj);
        } else {
          const fp: FalsePositive = {
            id: `fp-ip-${start}-${end}`,
            category: 'ip',
            value: val,
            startIndex: start,
            endIndex: end,
            reason: 'Invalid IPv4 octet',
          };
          claims.push({ startIndex: start, endIndex: end, isValid: false, falsePositive: fp });
          falsePositives.push(fp);
        }
      }
    }
  }

  // 6. INDIAN MOBILE PHONE
  // /(?:\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/g
  {
    const regex = /(?:\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/g;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      if (!overlaps(start, end, claims)) {
        const val = match[0];
        const matchObj: EntityMatch = {
          id: `phone-${start}-${end}`,
          category: 'phone',
          value: val,
          startIndex: start,
          endIndex: end,
          maskedValue: '',
        };
        claims.push({ startIndex: start, endIndex: end, isValid: true, match: matchObj });
        entities.push(matchObj);
      }
    }
  }

  // Sort entities by their position in original text
  entities.sort((a, b) => a.startIndex - b.startIndex);

  // Setup pseudonym mappings:
  // "one mapping per type, created on first appearance and never reset mid-document.
  // Labels: EMAIL_01, PHONE_01, IP_01, PAN_01, AADHAAR_01, CARD_01, numbered per type in first-appearance order.
  // Normalize before mapping so the same value always maps to the same token:
  // lowercase emails, strip spaces and hyphens from numbers. The same original value always maps to the same placeholder everywhere."
  const categoryCounters: Record<PIICategory, number> = {
    email: 0,
    pan: 0,
    card: 0,
    aadhaar: 0,
    ip: 0,
    phone: 0,
  };

  const normalizedToTokenMap = new Map<string, string>();
  const tokenOccurrences = new Map<string, {
    token: string;
    category: PIICategory;
    maskedPreview: string;
    originalValue: string;
    occurrences: number;
  }>();

  // First pass to assign tokens and previews
  for (const entity of entities) {
    const normKey = `${entity.category}:${normalizeValue(entity.category, entity.value)}`;
    let token = normalizedToTokenMap.get(normKey);

    if (!token) {
      categoryCounters[entity.category] += 1;
      const countPadded = String(categoryCounters[entity.category]).padStart(2, '0');
      token = `${entity.category.toUpperCase()}_${countPadded}`;
      normalizedToTokenMap.set(normKey, token);
    }

    // Determine masked value based on active mode
    if (options.mode === 'full') {
      if (options.useTypedMask) {
        entity.maskedValue = `[${entity.category.toUpperCase()}_REDACTED]`;
      } else {
        entity.maskedValue = '[REDACTED]';
      }
    } else if (options.mode === 'partial') {
      entity.maskedValue = formatPartialMask(entity.category, entity.value);
    } else if (options.mode === 'pseudonym') {
      entity.maskedValue = token;
    }

    // Record token mapping info for UI
    const existing = tokenOccurrences.get(token);
    if (existing) {
      existing.occurrences += 1;
    } else {
      tokenOccurrences.set(token, {
        token,
        category: entity.category,
        maskedPreview: formatPartialMask(entity.category, entity.value),
        originalValue: entity.value,
        occurrences: 1,
      });
    }
  }

  // Filter entities according to enabledCategories for the final sanitized output and counts
  const filteredEntities = entities.filter(e => enabled[e.category]);

  // Construct sanitized string: replace entities in order from left to right
  let sanitizedText = '';
  let lastIndex = 0;

  for (const entity of filteredEntities) {
    sanitizedText += text.slice(lastIndex, entity.startIndex);
    sanitizedText += entity.maskedValue;
    lastIndex = entity.endIndex;
  }
  sanitizedText += text.slice(lastIndex);

  // Compute category counts
  const categoryCounts: Record<PIICategory, number> = {
    email: 0,
    pan: 0,
    card: 0,
    aadhaar: 0,
    ip: 0,
    phone: 0,
  };

  for (const entity of filteredEntities) {
    categoryCounts[entity.category] += 1;
  }

  return {
    entities: filteredEntities,
    falsePositives,
    sanitizedText,
    categoryCounts,
    totalEntities: filteredEntities.length,
    totalFalsePositives: falsePositives.length,
    tokenMappings: Array.from(tokenOccurrences.values()),
  };
}
