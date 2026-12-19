# Integration & Verification Status — MEIPORUL AI

Every system capability and external integration is classified strictly into one of five statuses:
**Fully verified** | **Locally verified** | **Simulated** | **Unverified** | **Failed**

| Component / Integration | Classification | Evidence & Notes |
| :--- | :--- | :--- |
| **Deterministic Analytics, Validation, Comparison, Claim & Evidence Engines** | **Locally verified** | 15 Vitest files / 58 tests passing (`95.12%` statement coverage), zero external dependencies. |
| **Bundled Synthetic Dataset (`synth-tn-v1.0.0`)** | **Locally verified** | `npm run db:validate-seed` passed (38 districts, 12 categories, 190 population rows, 2,280 crime rows). |
| **Tamil Nadu 38-District GeoJSON & Leaflet Map** | **Locally verified** | `npm run geo:validate` passed (38 features, MIT-licensed `datta07/INDIAN-SHAPEFILES`). |
| **Bilingual UI (EN/TA), Reports (CSV/PDF), Dashboard, Explorer, Compare, Validate, Transparency, Privacy, Terms** | **Locally verified** | `next build` (55 static/SSG pages) + 12/12 Playwright & `axe-core` WCAG 2 AA E2E suites passed. |
| **HTTP Security Headers & `/api/v1/health`** | **Locally verified** | Verified in `tests/phase10/production-readiness.test.ts` and `tests/e2e/phase10.spec.ts`. |
| **Demo Auth (4 Fictional Personas), RBAC, CSRF, In-Memory Workspace** | **Locally verified** | Verified in `tests/phase8/auth-rbac-workspace.test.ts` and `tests/phase9/reports-and-csv.test.ts`. Workspace persistence is in-memory only in local mode. |
| **Email / SMS / Push Notification Previews** | **Simulated** | Intentionally simulated in-app using `.example` domains; no external messaging providers exist. |
| **Supabase PostgreSQL & RLS Live Execution** | **Fully verified** | Migrations `0001`–`0004` and `synth-tn-v1.0.0` seed applied and verified live (`38` districts, `12` categories, `190` population rows, `2,280` crime rows, `4` personas, `5` notification templates). Live CRUD, 2-session isolation, notification idempotency, audit logs, `anon` RLS denial (`401 42501`), and persistence across `next start` restarts verified. |
| **Upstash Redis Live Connectivity** | **Fully verified** | Live REST `PING` (`PONG`), namespaced `SET`/`GET`/`DEL`, concurrent sliding-window rate limiting (`ai`: 5 allowed / 3 blocked), dataset-version-aware caching (`meiporul:ds:...`), invalid-token rejection, trusted-proxy `HMAC-SHA256` client hashing, and `redisConfigured: true` on `/api/v1/health` verified. |
| **Google Gemini API Live Connectivity** | **Partially verified** | Live `POST /api/v1/insights` verified with `gemini-3.5-flash-lite` for English (`mode=gemini_grounded`, `evidence=1`, `isSynthetic: true`; `gemini-2.5-flash` returned `404 NOT_FOUND`). Tamil live calls hit upstream Google `503 UNAVAILABLE` ("experiencing high demand") and safely served the deterministic Tamil fallback (`mode=ai_unavailable`, `evidence=2`). Timeout, invalid key, prompt injection (`400 PRIVACY_BLOCKED`), and PII guard (`400`) all verified. |
| **`npm audit` (Phase 11E Re-check)** | **Locally verified** | `npm audit` passed with `found 0 vulnerabilities`. |
