# ShieldMask — Client-Side Zero-Transmission PII Sanitizer

**NIAT PromptWars 2026**

[![ShieldMask CI](https://github.com/ashish-jagdale-ai/shieldmask/actions/workflows/ci.yml/badge.svg)](https://github.com/ashish-jagdale-ai/shieldmask/actions)
![Tests](https://img.shields.io/badge/tests-29%20passed-emerald)
![Privacy](https://img.shields.io/badge/transmission-0%20bytes-cyan)
![Node](https://img.shields.io/badge/node-24%20LTS-blue)

## Try it live

**Live demo:** https://shieldmask.netlify.app/
**Source code:** https://github.com/ashish-jagdale-ai/shieldmask
**LinkedIn post:** https://www.linkedin.com/posts/ashish-jagdale_promptwars-niatpune-hack2skill-ugcPost-7532004286944333824-dUup/

### What it does

- Detects PII entirely client-side — emails, phone numbers, IPv4, Indian PAN, Aadhaar, and credit cards with Luhn validation
- Three redaction modes: Full Mask, Partial Mask, and Consistent Pseudonymization
- Live side-by-side diff of the original and sanitized document
- One-click sanitized file download
- Five one-click sample presets (Support Ticket, Resume, Clinical Note, Server Logs, Sample CSV)
- Local compliance brief (DPDP Act 2023, GDPR, HIPAA) from count-only metadata — no document text ever leaves the browser

---

## Exact Problem Statement (Verbatim)

> "Build a browser-based data sanitization tool that allows users to paste raw text or upload .txt or .csv files and automatically detect, classify, and redact sensitive PII entirely on the client side without sending data to any external server.
>
> Mandatory categories: email addresses, phone numbers, IPv4 addresses, Indian PAN, Indian Aadhaar, credit card numbers with Luhn validation.
>
> Mandatory redaction modes:
> 1. Full Mask
> 2. Partial Mask
> 3. Consistent Pseudonymization
>
> Mandatory deliverables: one-click sample noisy text loader, side-by-side original and sanitized diff, entity detection counts, one-click sanitized file download, prompt log."

---

## Architecture & Privacy Boundary

ShieldMask is built on a non-negotiable zero-transmission client-side architecture. **All document processing, entity detection, redaction, and file downloads execute exclusively inside the browser tab using a deterministic TypeScript engine.** 

```mermaid
flowchart TD
    subgraph Browser["Client Browser Tab (Strict Zero-Transmission Isolation Boundary)"]
        UI["React 19 + Tailwind Cyber Dashboard"]
        Ingest["Raw Text Paste / .txt & .csv Ingestion"]
        Worker["Web Worker / Sync Engine Fallback"]
        Engine["Deterministic Detection & Validation Engine<br/>Scan Order: Email &rarr; PAN &rarr; Card &rarr; Aadhaar &rarr; IP &rarr; Phone"]
        Validators["Luhn Checksum (Cards)<br/>Verhoeff Checksum (Aadhaar)<br/>Octet Check (IPv4)<br/>Holder Char Check (PAN)"]
        Modes["Redaction Formatter<br/>1. Full Mask ([REDACTED] / Typed)<br/>2. Partial Mask (a***@d.com, XXXX-1111)<br/>3. Consistent Pseudonymization (EMAIL_01)"]
        Audit["Client-Side Audit Report Generator<br/>1-Click JSON Export (Zero Raw PII)"]
        Charts["Google Charts Visualization"]

        Ingest --> Engine
        Engine <--> Validators
        Engine --> Modes
        Modes --> UI
        Engine --> Audit
        Engine --> Charts
    end

    subgraph Hosting["Netlify (Live Static Hosting)"]
        Static["Built Static Files (dist/)<br/>Auto-deployed from main branch"]
    end

    subgraph GoogleAI["Google Gemini API (Optional Stage 4)"]
        GeminiFlash["Gemini 3.8 Flash (@google/genai)<br/>Receives Only Aggregate Counts & Document Statistics"]
    end

    Static -. "Serves HTML/JS" .-> Browser
    UI -. "Optional: Gemini brief (metadata only)<br/>Falls back to local deterministic audit" .-> GeminiFlash
```

---

## Exact Problem Statement Alignment Checklist

| Requirement (Verbatim from Statement) | Status | Implementing File / Feature |
| :--- | :---: | :--- |
| **Browser-based data sanitization tool** | **Complete** | [App.tsx](src/App.tsx) — Full React 19 single-page dashboard. |
| **Paste raw text or upload .txt or .csv files** | **Complete** | [App.tsx](src/App.tsx#L125-L165) — Paste textarea + Drag-and-drop & file picker for `.txt` and `.csv`. Raw text scanned directly without parsing CSV cells first. |
| **Client-side sanitization without external transmission** | **Complete** | [engine.ts](src/engine/engine.ts) & [PrivacyPanel.tsx](src/components/PrivacyPanel.tsx) — 0 bytes outbound document transmission. |
| **Mandatory Category: Email addresses** | **Complete** | `/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g` in [engine.ts](src/engine/engine.ts#L102). |
| **Mandatory Category: Indian phone numbers** | **Complete** | `/(?:\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/g` in [engine.ts](src/engine/engine.ts#L248). |
| **Mandatory Category: IPv4 addresses** | **Complete** | `/\b(?:\d{1,3}\.){3}\d{1,3}\b/g` + strict octet validation (0–255, rejects `300.12.4.1`) in [validators.ts](src/engine/validators.ts#L64). |
| **Mandatory Category: Indian PAN** | **Complete** | `/\b[A-Z]{5}[0-9]{4}[A-Z]\b/g` + 4th character holder validation (C, P, H, F, A, T, B, L, J, G) in [validators.ts](src/engine/validators.ts#L52). |
| **Mandatory Category: Indian Aadhaar** | **Complete** | `/\b\d{4}\s\d{4}\s\d{4}\b/g` & `/\b\d{12}\b/g` + 1st digit 2–9 + Verhoeff tables D & P checksum in [validators.ts](src/engine/validators.ts#L18). |
| **Mandatory Category: Credit card numbers with Luhn validation** | **Complete** | `/\b(?:\d[ -]?){12,18}\d\b/g` + Luhn checksum + network label helper (Visa, Mastercard, Amex, Discover) in [validators.ts](src/engine/validators.ts#L4). |
| **Deterministic Scan Order & Overlap Prevention** | **Complete** | Order: email &rarr; PAN &rarr; card &rarr; Aadhaar &rarr; IP &rarr; phone. Non-overlapping spans. Failed candidates silently consume spans so subsequent patterns cannot eat parts of them ([engine.ts](src/engine/engine.ts#L17)). |
| **Mandatory Mode 1: Full Mask** | **Complete** | Replaces with `[REDACTED]` or typed `[EMAIL_REDACTED]`, `[CARD_REDACTED]`, etc. via toggle ([engine.ts](src/engine/engine.ts#L305)). |
| **Mandatory Mode 2: Partial Mask** | **Complete** | Email `a***@domain.com`, phone `+91-XXXXXX7890`, PAN `ABCDE****F`, card `XXXX-XXXX-XXXX-1111`, Aadhaar `XXXX-XXXX-0124`, IP `203.0.***.42` ([engine.ts](src/engine/engine.ts#L47)). |
| **Mandatory Mode 3: Consistent Pseudonymization** | **Complete** | Normalized mapping per type (`EMAIL_01`, `PHONE_01`, `IP_01`, `PAN_01`, `AADHAAR_01`, `CARD_01`) created on first appearance and never reset mid-document ([engine.ts](src/engine/engine.ts#L295)). |
| **One-click sample noisy text loader (5 presets)** | **Complete** | Support Ticket (11 ent, 2 flt), Resume (5 ent, 0 flt), Clinical Note (5 ent, 1 flt), Server Logs (8 ent, 1 flt), Sample CSV (13 ent, 4 flt) in [presets.ts](src/engine/presets.ts). |
| **Side-by-side original and sanitized diff** | **Complete** | Live highlighted original + sanitized text in [App.tsx](src/App.tsx#L400-L460). |
| **Entity detection counts & False-positive counter** | **Complete** | Individual category cards + total card + real scan false-positive counter with expandable breakdown reasons in [FalsePositiveCounter.tsx](src/components/FalsePositiveCounter.tsx). |
| **One-click sanitized file download** | **Complete** | Preserves original filename with `-sanitized.txt` suffix ([App.tsx](src/App.tsx#L96)). |
| **Prompt Log** | **Complete** | [PROMPT_LOG.md](PROMPT_LOG.md) + in-app viewer modal ([PromptLogModal.tsx](src/components/PromptLogModal.tsx)). |

---

## Services & Deployment

| Google Service | Purpose & Privacy Guarantee | Implementation File Path |
| :--- | :--- | :--- |
| **Netlify (Live)** | Production static hosting for the [live demo](https://shieldmask.netlify.app/) — auto-deploys from `main`. Serves `dist/` with full client-side zero-transmission processing. | Netlify (connected to this repo) |
| **Google Cloud Run (Optional)** | Optional multi-stage container deployment for plain static files and the metadata-only API. Listens on `$PORT` (8080) and handles `SIGTERM` gracefully. Not the live host — see Netlify above. | [Dockerfile](Dockerfile), [server.mjs](server.mjs) |
| **Google Charts** | Client-side visual distribution of detected entities by category. Includes automatic fallback if CDN fails to load. | [GoogleEntityChart.tsx](src/components/GoogleEntityChart.tsx) |
| **Google Gemini API (`@google/genai`)** | Optional compliance brief using **Gemini 3.8 Flash**. Evaluates aggregate metadata (counts, character lengths) only. Enforced via Zod `.strict()` schema rejecting raw text with HTTP 400. In-memory API key input with deterministic local fallback. | [complianceApi.ts](src/server/complianceApi.ts), [GeminiComplianceModal.tsx](src/components/GeminiComplianceModal.tsx) |

---

## Verification & Testing Suite

All 29 tests pass with zero errors:

```bash
npm test
```

### Test Suite Summary:
- **`tests/engine.test.ts` (16 tests)**:
  - Luhn algorithm validation (valid and invalid card numbers)
  - Verhoeff checksum algorithm for Aadhaar (valid and invalid formats)
  - Indian PAN 4th-character entity type check (C, P, H, F, A, T, B, L, J, G)
  - IPv4 octet bounds (0–255) and reject `300.12.4.1`
  - Card network identification (Visa, Mastercard, Amex, Discover)
  - Non-overlapping span protection (Card's first 12 digits never flagged as Aadhaar)
  - Candidate rejection with silent span consumption
  - Consistent pseudonymization normalization & token mapping across case variants
  - Verification of all 5 Hackathon Presets against exact expected entity and filtered counts
- **`tests/complianceApi.test.ts` (3 tests)**:
  - Supertest validation of metadata-only compliance endpoint
  - Strict rejection (HTTP 400) of payloads containing raw text or extra non-allowlisted keys
  - Handling of missing required metadata fields
- **`tests/moreCoverage.test.ts` (10 tests)**:
  - Multi-variant email handling
  - Indian phone formatting (+91 prefix, hyphens, mobile prefixes 6–9)
  - Complete PAN entity character coverage
  - Client-side 1-click JSON Audit Report verification (verifies zero raw PII inclusion)
  - Category filter toggling

---

## Local Setup & Deployment

### 1. Local Development
```bash
# Install dependencies
npm install

# Start Vite development server
npm run dev
```

### 2. Run Tests
```bash
npm test
```

### 3. Production Build
```bash
npm run build
npm run server
```

### 4. Production Deployment — Netlify & Cloud Run
- **Live Netlify Deployment**: [https://shieldmask.netlify.app/](https://shieldmask.netlify.app/)
  - Deploys static single-page app from `dist/` with full client-side zero-transmission processing.
  - Automated deterministic compliance audit in-browser for static hosting.

- **Optional Google Cloud Run Deployment**:
```bash
# Build multi-stage image
docker build -t shieldmask:latest .

# Run container locally listening on port 8080
docker run -p 8080:8080 shieldmask:latest

# Deploy to Cloud Run
gcloud run deploy shieldmask \
  --source . \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars GEMINI_MODEL=gemini-3.8-flash
```

---

## License & Attribution
Built for **NIAT PromptWars 2026**. Licensed under the MIT License.
