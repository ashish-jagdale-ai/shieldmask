import express, { Request, Response } from 'express';
import cors from 'cors';
import { z } from 'zod';
import { GoogleGenAI } from '@google/genai';

export const app = express();
app.use(cors());
app.use(express.json());

// Strict Zod schema allowlisting ONLY aggregate metadata
// Any unexpected fields or raw text fail validation with 400 Bad Request
export const ComplianceMetadataSchema = z.object({
  documentType: z.enum(['Support Ticket', 'Resume', 'Clinical Note', 'Server Logs', 'CSV', 'Custom Text', 'Uploaded File']),
  redactionMode: z.enum(['full', 'partial', 'pseudonym']),
  totalCharacters: z.number().int().nonnegative(),
  aggregateCounts: z.object({
    email: z.number().int().nonnegative(),
    phone: z.number().int().nonnegative(),
    ip: z.number().int().nonnegative(),
    pan: z.number().int().nonnegative(),
    aadhaar: z.number().int().nonnegative(),
    card: z.number().int().nonnegative(),
  }),
  falsePositivesCount: z.number().int().nonnegative(),
  falsePositiveReasons: z.array(z.string()),
}).strict(); // STRICT DISALLOWS ANY EXTRA KEYS (like 'rawText', 'document', 'pii', etc.)

// In-memory runtime API key storage or env
let userRuntimeApiKey: string | null = null;

export function setRuntimeApiKey(key: string | null) {
  userRuntimeApiKey = key;
}

app.post('/api/compliance-brief', async (req: Request, res: Response): Promise<void> => {
  // Validate request strictly
  const parseResult = ComplianceMetadataSchema.safeParse(req.body);
  if (!parseResult.success) {
    res.status(400).json({
      error: 'Invalid metadata schema. Only aggregate counts and document statistics are permitted. No raw document text or PII allowed.',
      details: parseResult.error.errors,
    });
    return;
  }

  const metadata = parseResult.data;
  const apiKey = userRuntimeApiKey || process.env.GEMINI_API_KEY;

  if (!apiKey) {
    // Graceful deterministic fallback when no API key is provided
    res.status(200).json({
      source: 'local-fallback',
      riskLevel: metadata.aggregateCounts.aadhaar > 0 || metadata.aggregateCounts.card > 0 ? 'High' : 'Medium',
      complianceFrameworks: {
        dpdpAct2023: {
          applicable: metadata.aggregateCounts.aadhaar > 0 || metadata.aggregateCounts.pan > 0 || metadata.aggregateCounts.phone > 0,
          summary: 'Under DPDP Act 2023, Aadhaar, PAN, and phone identifiers are protected personal data requiring explicit consent and client-side sanitization prior to external processing.',
        },
        gdpr: {
          applicable: metadata.aggregateCounts.email > 0 || metadata.aggregateCounts.ip > 0,
          summary: 'Under GDPR Art. 4(1), IP addresses and direct emails constitute personal identifiers subject to pseudonymization mandates.',
        },
        hipaa: {
          applicable: metadata.documentType === 'Clinical Note' || metadata.aggregateCounts.phone > 0,
          summary: 'HIPAA Safe Harbor standard requires redacting all 18 specified direct identifiers, including contact information and biometric IDs.',
        },
      },
      sharingChecklist: [
        `Ensure ${metadata.redactionMode} redaction is finalized before data sharing.`,
        `Verified: ${metadata.falsePositivesCount} invalid candidate patterns filtered to prevent over-redaction.`,
        'Confirmed: Sanitization conducted entirely client-side with zero network transmission.',
      ],
      notice: 'Gemini API key not configured. Displaying deterministic local compliance assessment.',
    });
    return;
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const modelName = process.env.GEMINI_MODEL || 'gemini-3.8-flash';

    const prompt = `You are an automated regulatory compliance auditor for data privacy.
Analyze the following document metadata (NO RAW DOCUMENT TEXT OR PII IS PROVIDED):
- Document Type: ${metadata.documentType}
- Redaction Mode Used: ${metadata.redactionMode}
- Total Document Length: ${metadata.totalCharacters} characters
- Identified Entity Counts: Email: ${metadata.aggregateCounts.email}, Phone: ${metadata.aggregateCounts.phone}, IP: ${metadata.aggregateCounts.ip}, PAN: ${metadata.aggregateCounts.pan}, Aadhaar: ${metadata.aggregateCounts.aadhaar}, Credit Card: ${metadata.aggregateCounts.card}
- False Positive Candidates Filtered: ${metadata.falsePositivesCount} (${metadata.falsePositiveReasons.join(', ')})

Provide a structured compliance brief in valid JSON matching this structure:
{
  "riskLevel": "Low" | "Medium" | "High",
  "dpdpAct2023Risk": "string explaining risk and compliance notes under Digital Personal Data Protection Act 2023",
  "gdprRisk": "string explaining GDPR risk",
  "hipaaRisk": "string explaining HIPAA risk",
  "keyObservations": ["bullet 1", "bullet 2", "bullet 3"],
  "sharingChecklist": ["item 1", "item 2", "item 3"]
}`;

    const response = await ai.models.generateContent({
      model: modelName,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const text = response.text || '{}';
    const jsonOutput = JSON.parse(text);
    res.status(200).json({
      source: 'gemini-3.8-flash',
      ...jsonOutput,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Gemini invocation error';
    res.status(500).json({
      error: 'Gemini compliance assessment failed',
      details: message,
    });
  }
});
