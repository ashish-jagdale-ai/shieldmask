# PROMPT LOG — ShieldMask Build History

This log tracks all instructions, architectural prompts, and design decisions used during the development of ShieldMask for NIAT PromptWars 2026.

---

### Prompt 1 — Hackathon Specification & Architecture Definition
**Timestamp:** 2026-11-27T11:40:48+05:30  
**Prompt Content:**
> Build ShieldMask — Client-Side Zero-Transmission PII Sanitizer.
> Stack: Vite + React + TypeScript (strict) + Tailwind CSS + Vitest.
> Mandatory categories: email addresses, phone numbers, IPv4 addresses, Indian PAN, Indian Aadhaar, credit card numbers with Luhn validation.
> Mandatory redaction modes: Full Mask, Partial Mask, Consistent Pseudonymization.
> Non-negotiable privacy rule: All document processing happens inside the browser. Never send raw text, uploaded files, detected PII, or sanitized document contents to any external API or server.
> Detection order: email -> PAN -> card -> Aadhaar -> IP -> phone. Claimed only if not overlapping. Candidates that fail validation consume their span silently.
> Card network label: 4 = Visa, 5 or 2 = Mastercard, 3 = Amex, 6 = Discover.
> False-positive counter: real count with expandable breakdown.
> Presets: 5 exact presets (Support Ticket, Resume, Clinical Note, Server Logs, Sample CSV) with exact expected counts.
> Google services: Cloud Run deployment, Google Charts visualization, optional Stage 4 Gemini 3.8 Flash compliance brief with strict Zod metadata-only validation.

**Actions Taken:**
- Configured project directory with strict TypeScript (`tsconfig.json`), Tailwind CSS, PostCSS, and Vite configuration with Vitest.
- Implemented core mathematical algorithms: Luhn checksum (`luhnValid`), Verhoeff permutations and multiplications for Aadhaar (`verhoeffValid`), PAN 4th-character entity type check (`panHolderValid`), and strict IPv4 octet validation (`ipv4Valid`).
- Implemented ordered scanning engine in `src/engine/engine.ts` with silent span reservation for rejected candidates.
- Configured all 5 hackathon test presets with exact verification fixtures in `src/engine/presets.ts`.
- Implemented audit report generator in `src/engine/audit.ts` ensuring zero raw PII inclusion.

---

### Prompt 2 — Web Worker & Client-Side Execution Engine
**Timestamp:** 2026-11-27T11:43:50+05:30  
**Goal:**
> Enable Web Worker offloading for performance and smooth typing with synchronous fallback for test runners and unsupported browser environments.

**Actions Taken:**
- Created `src/engine/worker.ts` with message passing.
- Implemented `SanitizerClient` in `src/engine/sanitizerClient.ts` providing graceful fallback to `scanAndSanitize` if Web Worker is unavailable.
