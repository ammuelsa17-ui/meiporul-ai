# Integration & Verification Status — MEIPORUL AI

Every system capability and external integration is classified strictly into one of five statuses:
**Fully verified** | **Locally verified** | **Partially verified** | **Simulated** | **Unverified**

| Component / Integration | Classification | Evidence & Notes |
| :--- | :--- | :--- |
| **Deterministic Analytics, Validation, Comparison, Claim & Evidence Engines** | **Locally verified** | 17 Vitest files / **65/65 tests** passing (`95.12%` statements, `87.91%` branches, `95.78%` functions, `95.36%` lines), zero external dependencies. |
| **Bundled Synthetic Dataset (`synth-tn-v1.0.0`)** | **Locally verified** | `npm run db:validate-seed` passed (38 districts, 12 categories, 190 population rows incl. 1 missing, 2,280 crime rows incl. 1 missing & 1 valid zero). |
| **Tamil Nadu 38-District GeoJSON & Leaflet Map** | **Locally verified** | `npm run geo:validate` passed (38 features, 38 unique districts, `bbox=[76.233,8.0777,80.3465,13.5646]`, MIT-licensed `datta07/INDIAN-SHAPEFILES`). |
| **Bilingual UI (EN/TA), Dashboard (fetch-loop fix `2377e7d`), Explorer, Compare (Rank-Reversal Slopegraph), Validate, Reports (CSV/PDF), Methodology, Privacy, Terms** | **Locally verified** | `next build` (55/55 static/SSG pages) + Playwright E2E & `axe-core` WCAG 2 AA suites (`--workers=1`). |
| **Live Production Deployment (`https://meiporul-ai-zeta.vercel.app`)** | **Fully verified** | Commit `2377e7d` live: `/api/v1/health` HTTP 200 (`supabaseConfigured: true`, `redisConfigured: true`, `aiEnabled: true`, `datasetReady: true`), `/en/dashboard` & `/ta/dashboard` 6 KPI cards with zero refetch loop. *(Rank-Reversal Slopegraph is local/uncommitted pending approval.)* |
| **HTTP Security Headers & CSRF / Trusted Proxy Hardening** | **Locally verified** | Verified in `tests/phase10/production-readiness.test.ts`, `tests/phase11/hardening-phase11f.test.ts`, and `tests/e2e/phase10.spec.ts`. |
| **Demo Auth (4 Fictional Personas), RBAC & Workspace Isolation** | **Fully verified** | Verified locally (Vitest + Playwright) and live on Supabase PostgreSQL (`0001`–`0004`, RLS `anon` denied `401 42501`, 2-session isolation, restart persistence). |
| **Email / SMS / Push Notification Previews** | **Simulated** | Intentionally simulated in-app using `.example` domains; no external messaging providers exist. |
| **Supabase PostgreSQL & RLS Live Execution** | **Fully verified** | Migrations `0001`–`0004` and `synth-tn-v1.0.0` seed verified live (`38` districts, `12` categories, `190` population rows, `2,280` crime rows, `4` personas, `5` notification templates). |
| **Upstash Redis Live Connectivity** | **Fully verified** | Live REST `PING` (`PONG`), sliding-window rate limiting, dataset-version-aware caching (`meiporul:ds:...`), trusted-proxy `HMAC-SHA256` hashing, and `redisConfigured: true` on production `/api/v1/health`. |
| **Google Gemini API Live Connectivity** | **Partially verified** | English live `POST /api/v1/insights` verified with `gemini-3.5-flash-lite` (`mode=gemini_grounded`, `evidence=1`, `isSynthetic: true`). Tamil live calls hit transient upstream Google `503 UNAVAILABLE` and safely returned the deterministic Tamil fallback (`mode=ai_unavailable`, `evidence=2`). Privacy/PII (`400`), prompt injection (`400 PRIVACY_BLOCKED`), timeout, and invalid-key handling verified. |
| **`npm audit` (Current Local Machine)** | **Unverified** | Local network TLS proxy blocked the audit endpoint (`unable to verify the first certificate`). Earlier Phase 11F run passed with `found 0 vulnerabilities`. |
| **Authorised Real-World Government Datasets / Multi-State Expansion** | **Planned / Future Scope** | Not implemented. Prototype uses independently generated synthetic data (`synth-tn-v1.0.0`) exclusively. |
