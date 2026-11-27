import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from '../src/server/complianceApi';

describe('Compliance API Security & Validation Tests', () => {
  it('accepts valid count-only metadata and returns compliance brief', async () => {
    const validPayload = {
      documentType: 'Support Ticket',
      redactionMode: 'full',
      totalCharacters: 1250,
      aggregateCounts: {
        email: 3,
        phone: 2,
        ip: 1,
        pan: 1,
        aadhaar: 1,
        card: 2,
      },
      falsePositivesCount: 2,
      falsePositiveReasons: ['Failed Luhn checksum', 'Invalid IPv4 octet'],
    };

    const res = await request(app)
      .post('/api/compliance-brief')
      .send(validPayload);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('riskLevel');
    expect(res.body).toHaveProperty('sharingChecklist');
  });

  it('rejects payloads containing raw text or extra non-allowlisted keys with HTTP 400', async () => {
    const maliciousPayload = {
      documentType: 'Support Ticket',
      redactionMode: 'full',
      totalCharacters: 1250,
      aggregateCounts: {
        email: 3,
        phone: 2,
        ip: 1,
        pan: 1,
        aadhaar: 1,
        card: 2,
      },
      falsePositivesCount: 2,
      falsePositiveReasons: ['Failed Luhn checksum'],
      rawText: 'This is raw confidential customer text: arjun@example.com', // PROHIBITED!
    };

    const res = await request(app)
      .post('/api/compliance-brief')
      .send(maliciousPayload);

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('Only aggregate counts and document statistics are permitted');
  });

  it('rejects payload with missing required metadata fields with HTTP 400', async () => {
    const incompletePayload = {
      documentType: 'Support Ticket',
      // missing redactionMode and aggregateCounts
      totalCharacters: 500,
    };

    const res = await request(app)
      .post('/api/compliance-brief')
      .send(incompletePayload);

    expect(res.status).toBe(400);
  });
});
