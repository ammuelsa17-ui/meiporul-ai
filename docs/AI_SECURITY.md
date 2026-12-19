# AI Security & Privacy Safeguards — MEIPORUL AI

- **Input Screening (`privacy-guard.ts`):** Rejects emails, Indian mobile numbers, 12-digit Aadhaar-like numbers, PAN-like IDs, prompt injection phrases, SQL keywords, `<script>` tags, `process.env` probes, and individual crime prediction/surveillance queries.
- **Rate Limiting & Budgets (`rate-limit.ts`, `usage-budget.ts`):**
  - Analytics: `60 req/min`; Claim Validator: `10 req/min`; AI Insights: `5 req/min`, `20 req/day/client`, `500 req/day global`, `250,000 tokens/day global`.
  - In `production`, if Upstash Redis is unavailable, new Gemini calls are disabled (`ai_unavailable`) rather than permitting unlimited provider usage.
- **Cache Isolation (`cache.ts`):** Cache keys hash `(datasetVersion, canonicalIntent, sorted evidenceIds, locale, model, promptVersion, schemaVersion)` — never raw user text.
