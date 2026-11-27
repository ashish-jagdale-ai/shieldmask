import { describe, it, expect } from 'vitest';
import { luhnValid, verhoeffValid, panHolderValid, ipv4Valid, getCardNetwork } from '../src/engine/validators';
import { scanAndSanitize, normalizeValue, formatPartialMask } from '../src/engine/engine';
import { SAMPLE_PRESETS } from '../src/engine/presets';

describe('Validators Unit Tests', () => {
  it('validates Luhn algorithm for credit card numbers', () => {
    // Valid cards
    expect(luhnValid('4111 1111 1111 1111')).toBe(true);
    expect(luhnValid('5500 0000 0000 0004')).toBe(true);
    expect(luhnValid('378282246310005')).toBe(true);
    expect(luhnValid('4111111111111111')).toBe(true);

    // Invalid cards
    expect(luhnValid('1234 5678 9012 3456')).toBe(false);
    expect(luhnValid('1234567890123456')).toBe(false);
    expect(luhnValid('4111 1111 1111 1112')).toBe(false);
    expect(luhnValid('123')).toBe(false); // too short
  });

  it('validates Verhoeff algorithm for Indian Aadhaar', () => {
    // Valid Aadhaar
    expect(verhoeffValid('2345 6789 0124')).toBe(true);
    expect(verhoeffValid('9876 5432 1090')).toBe(true);
    expect(verhoeffValid('8765 4321 0982')).toBe(true);
    expect(verhoeffValid('234567890124')).toBe(true);

    // Invalid Aadhaar (starts with 0 or 1, or checksum fail)
    expect(verhoeffValid('1111 2222 3333')).toBe(false); // starts with 1
    expect(verhoeffValid('0123 4567 8901')).toBe(false); // starts with 0
    expect(verhoeffValid('2345 6789 0125')).toBe(false); // bad checksum
  });

  it('validates PAN 4th character holder type', () => {
    expect(panHolderValid('ABCPE1234F')).toBe(true); // P = Person
    expect(panHolderValid('BQXPR4821K')).toBe(true); // P = Person
    expect(panHolderValid('ABCCE1234F')).toBe(true); // C = Company
    expect(panHolderValid('ABCTE1234F')).toBe(true); // T = Trust
    expect(panHolderValid('XXXXX0000X')).toBe(false); // X is invalid holder type
    expect(panHolderValid('ABCZE1234F')).toBe(false); // Z is invalid holder type
  });

  it('validates IPv4 octets range (0-255) and format', () => {
    expect(ipv4Valid('203.0.113.42')).toBe(true);
    expect(ipv4Valid('192.0.2.146')).toBe(true);
    expect(ipv4Valid('127.0.0.1')).toBe(true);
    expect(ipv4Valid('0.0.0.0')).toBe(true);
    expect(ipv4Valid('255.255.255.255')).toBe(true);

    expect(ipv4Valid('300.12.4.1')).toBe(false); // 300 > 255
    expect(ipv4Valid('192.168.1.256')).toBe(false); // 256 > 255
    expect(ipv4Valid('192.168.1')).toBe(false); // 3 octets
    expect(ipv4Valid('192.168.1.1.1')).toBe(false); // 5 octets
    expect(ipv4Valid('192.168.01.1')).toBe(false); // leading zero
  });

  it('identifies card network correctly', () => {
    expect(getCardNetwork('4111 1111 1111 1111')).toBe('Visa');
    expect(getCardNetwork('5500 0000 0000 0004')).toBe('Mastercard');
    expect(getCardNetwork('2221 0000 0000 0000')).toBe('Mastercard');
    expect(getCardNetwork('378282246310005')).toBe('Amex');
    expect(getCardNetwork('6011 0000 0000 0000')).toBe('Discover');
  });
});

describe('Sanitizer Engine Core Logic', () => {
  it('correctly normalizes values for pseudonymization', () => {
    expect(normalizeValue('email', 'Arjun.Mehta@Example.COM ')).toBe('arjun.mehta@example.com');
    expect(normalizeValue('phone', '+91 98765-43210')).toBe('+919876543210');
    expect(normalizeValue('card', '4111-1111 1111 1111')).toBe('4111111111111111');
    expect(normalizeValue('pan', 'abcpe1234f')).toBe('ABCPE1234F');
  });

  it('formats partial mask correctly for all categories', () => {
    expect(formatPartialMask('email', 'arjun.mehta@example.com')).toBe('a***@example.com');
    expect(formatPartialMask('phone', '+91 98765 43210')).toBe('+91-XXXXXX3210');
    expect(formatPartialMask('pan', 'ABCPE1234F')).toBe('ABCPE****F');
    expect(formatPartialMask('card', '4111 1111 1111 1111')).toBe('XXXX-XXXX-XXXX-1111');
    expect(formatPartialMask('aadhaar', '2345 6789 0124')).toBe('XXXX-XXXX-0124');
    expect(formatPartialMask('ip', '203.0.113.42')).toBe('203.0.***.42');
  });

  it('ensures overlapping matches are not claimed: cards first 12 digits must never be flagged as Aadhaar', () => {
    const text = 'Card number: 4111 1111 1111 1111 is present.';
    const result = scanAndSanitize(text);
    // Card should be detected, and its 16 digits should NOT also trigger an Aadhaar match
    expect(result.entities.length).toBe(1);
    expect(result.entities[0].category).toBe('card');
    expect(result.entities.filter(e => e.category === 'aadhaar').length).toBe(0);
  });

  it('silently consumes failed candidates so later detector cannot eat part of it', () => {
    // 1234 5678 9012 3456 fails card Luhn validation.
    // Because it fails card validation, its span is consumed silently and 1234 5678 9012 is NOT claimed by Aadhaar or phone!
    const text = 'Failed card: 1234 5678 9012 3456 end.';
    const result = scanAndSanitize(text);
    expect(result.entities.length).toBe(0);
    expect(result.falsePositives.length).toBe(1);
    expect(result.falsePositives[0].reason).toBe('Failed Luhn checksum');
  });

  it('handles repeated-entity pseudonymization consistently (same token, case-insensitive email)', () => {
    const text = 'Email arjun.mehta@example.com and ARJUN.MEHTA@EXAMPLE.COM and arjun.mehta@example.com';
    const result = scanAndSanitize(text, { mode: 'pseudonym' });
    expect(result.entities.length).toBe(3);
    expect(result.sanitizedText).toBe('Email EMAIL_01 and EMAIL_01 and EMAIL_01');
    expect(result.tokenMappings.length).toBe(1);
    expect(result.tokenMappings[0].token).toBe('EMAIL_01');
    expect(result.tokenMappings[0].occurrences).toBe(3);
  });

  it('supports full mask mode and typed mask toggle', () => {
    const text = 'Contact: test@example.com at 192.168.1.1';
    const resDefault = scanAndSanitize(text, { mode: 'full', useTypedMask: false });
    expect(resDefault.sanitizedText).toBe('Contact: [REDACTED] at [REDACTED]');

    const resTyped = scanAndSanitize(text, { mode: 'full', useTypedMask: true });
    expect(resTyped.sanitizedText).toBe('Contact: [EMAIL_REDACTED] at [IP_REDACTED]');
  });
});

describe('Preset Verification Tests (Strict Hackathon Criteria)', () => {
  it('Preset 1 — Support Ticket: expects 11 entities, 2 filtered', () => {
    const preset = SAMPLE_PRESETS[0];
    const res = scanAndSanitize(preset.content);
    expect(res.entities.length).toBe(preset.expectedEntities);
    expect(res.falsePositives.length).toBe(preset.expectedFiltered);

    // Verify the 2 filtered false positives:
    // 1) 300.12.4.1 (invalid IPv4 octet)
    // 2) 1234 5678 9012 3456 (failed Luhn)
    const reasons = res.falsePositives.map(fp => fp.reason);
    expect(reasons).toContain('Invalid IPv4 octet');
    expect(reasons).toContain('Failed Luhn checksum');
  });

  it('Preset 2 — Resume: expects 5 entities, 0 filtered', () => {
    const preset = SAMPLE_PRESETS[1];
    const res = scanAndSanitize(preset.content);
    expect(res.entities.length).toBe(preset.expectedEntities);
    expect(res.falsePositives.length).toBe(preset.expectedFiltered);
  });

  it('Preset 3 — Clinical Note: expects 5 entities, 1 filtered', () => {
    const preset = SAMPLE_PRESETS[2];
    const res = scanAndSanitize(preset.content);
    expect(res.entities.length).toBe(preset.expectedEntities);
    expect(res.falsePositives.length).toBe(preset.expectedFiltered);

    // Patient ID 1234567890123456 fails Luhn
    expect(res.falsePositives[0].reason).toBe('Failed Luhn checksum');
  });

  it('Preset 4 — Server Logs: expects 8 entities, 1 filtered', () => {
    const preset = SAMPLE_PRESETS[3];
    const res = scanAndSanitize(preset.content);
    expect(res.entities.length).toBe(preset.expectedEntities);
    expect(res.falsePositives.length).toBe(preset.expectedFiltered);

    // 300.12.4.1 invalid IPv4 octet
    expect(res.falsePositives[0].reason).toBe('Invalid IPv4 octet');
  });

  it('Preset 5 — Sample CSV: expects 13 entities, 4 filtered', () => {
    const preset = SAMPLE_PRESETS[4];
    const res = scanAndSanitize(preset.content);
    expect(res.entities.length).toBe(preset.expectedEntities);
    expect(res.falsePositives.length).toBe(preset.expectedFiltered);

    // Verify 4 false positives:
    // 1) XXXXX0000X (Invalid PAN entity character)
    // 2) 1111 2222 3333 (Failed Verhoeff checksum)
    // 3) 1234567890123456 (Failed Luhn checksum)
    // 4) 300.12.4.1 (Invalid IPv4 octet)
    const reasons = res.falsePositives.map(fp => fp.reason);
    expect(reasons).toContain('Invalid PAN entity character');
    expect(reasons).toContain('Failed Verhoeff checksum');
    expect(reasons).toContain('Failed Luhn checksum');
    expect(reasons).toContain('Invalid IPv4 octet');
  });
});
