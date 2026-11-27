import { describe, it, expect } from 'vitest';
import { scanAndSanitize } from '../src/engine/engine';
import { generateAuditReport } from '../src/engine/audit';

describe('Comprehensive Sanitizer & Audit Coverage (Aiming 25+ Tests)', () => {
  it('detects multiple email variants and domain extensions', () => {
    const text = 'Emails: contact@shieldmask.org, dev+filter@sub.corp.co.in, user.name@domain.tech';
    const res = scanAndSanitize(text);
    expect(res.entities.length).toBe(3);
    expect(res.categoryCounts.email).toBe(3);
  });

  it('validates Indian phone formats with and without +91 prefix and hyphens', () => {
    const text = 'Call +91 98765 43210 or 98220-11223 or +91-9123456789 or 9876543210';
    const res = scanAndSanitize(text);
    expect(res.entities.length).toBe(4);
    expect(res.categoryCounts.phone).toBe(4);
  });

  it('filters invalid phone numbers starting with digits < 6', () => {
    const text = 'Invalid numbers: +91 58765 43210, 48220 11223, 12345 67890';
    const res = scanAndSanitize(text);
    // Indian mobiles in specification must start with 6-9
    expect(res.categoryCounts.phone).toBe(0);
  });

  it('validates all PAN holder types (C, P, H, F, A, T, B, L, J, G)', () => {
    const types = ['C', 'P', 'H', 'F', 'A', 'T', 'B', 'L', 'J', 'G'];
    for (const char of types) {
      const pan = `ABC${char}E1234F`;
      const res = scanAndSanitize(`PAN is ${pan}`);
      expect(res.entities.length).toBe(1);
      expect(res.entities[0].category).toBe('pan');
    }
  });

  it('rejects invalid PAN 4th characters and logs false positive with correct reason', () => {
    const text = 'Invalid PAN: ABCZE1234F and QWERY1234F';
    const res = scanAndSanitize(text);
    expect(res.entities.length).toBe(0);
    expect(res.falsePositives.length).toBe(2);
    expect(res.falsePositives[0].reason).toBe('Invalid PAN entity character');
  });

  it('validates edge-case IPv4 octets including 0.0.0.0 and 255.255.255.255', () => {
    const text = 'Gateways: 0.0.0.0, 10.0.0.1, 172.16.254.1, 255.255.255.255';
    const res = scanAndSanitize(text);
    expect(res.entities.length).toBe(4);
    expect(res.categoryCounts.ip).toBe(4);
  });

  it('rejects invalid IPv4 with octets > 255 and marks false positive', () => {
    const text = 'Bad IPs: 300.12.4.1, 192.168.1.999, 256.0.0.1';
    const res = scanAndSanitize(text);
    expect(res.entities.length).toBe(0);
    expect(res.falsePositives.length).toBe(3);
    expect(res.falsePositives.every(fp => fp.reason === 'Invalid IPv4 octet')).toBe(true);
  });

  it('preserves surrounding punctuation and whitespace when redacting', () => {
    const text = 'Refund request (email: arjun.mehta@example.com)! Also [203.0.113.42].';
    const res = scanAndSanitize(text, { mode: 'full' });
    expect(res.sanitizedText).toBe('Refund request (email: [REDACTED])! Also [[REDACTED]].');
  });

  it('generates compliant JSON audit report with zero raw PII values', () => {
    const text = 'User arjun.mehta@example.com under PAN ABCPE1234F with card 4111 1111 1111 1111';
    const res = scanAndSanitize(text, { mode: 'pseudonym' });
    const audit = generateAuditReport(res, 'pseudonym');

    expect(audit.totalEntitiesDetected).toBe(3);
    expect(audit.complianceAttestation.rawPiiContainedInReport).toBe(false);
    expect(audit.complianceAttestation.zeroDataTransmission).toBe(true);
    expect(audit.complianceAttestation.clientSideProcessingOnly).toBe(true);

    const auditStr = JSON.stringify(audit);
    // Ensure raw PII is NEVER present in the audit structure
    expect(auditStr.includes('arjun.mehta@example.com')).toBe(false);
    expect(auditStr.includes('ABCPE1234F')).toBe(false);
    expect(auditStr.includes('4111 1111 1111 1111')).toBe(false);
  });

  it('category filter toggles selectively include and exclude categories', () => {
    const text = 'Email: test@example.com, IP: 192.168.1.1';
    const res = scanAndSanitize(text, {
      mode: 'full',
      enabledCategories: {
        email: true,
        ip: false,
        phone: true,
        pan: true,
        card: true,
        aadhaar: true,
      },
    });

    expect(res.entities.length).toBe(1);
    expect(res.entities[0].category).toBe('email');
    // IP remains unredacted in text because category was disabled by user filter
    expect(res.sanitizedText).toContain('192.168.1.1');
    expect(res.sanitizedText).toContain('[REDACTED]');
  });
});
