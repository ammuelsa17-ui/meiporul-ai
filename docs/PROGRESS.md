# MEIPORUL AI — Implementation Roadmap & Progress Log

**Project:** MEIPORUL AI (மெய்ப்பொருள் AI) — *Beyond Numbers. Towards Truth.*  
**Competition:** ADAPTIX 2026 — Open Innovation Hackathon (Finalist)  
**Current Phase:** Post-Phase 12B Finalist Readiness (`main` deployed at https://meiporul-ai-zeta.vercel.app)

---

## 1. Execution Roadmap (Phases 1–11)

| Phase | Scope | Status |
| :--- | :--- | :--- |
| **Phase 1** | Requirements, architecture docs (PRD, HLD, LLD, ERD, Threat Model), repo structure, `.env.example`, Next.js TypeScript foundation & build verification | **Completed** |
| **Phase 2** | PostgreSQL SQL migrations, RLS policies, reproducible seeded synthetic dataset (38 TN districts, 2021–2025, 12 categories), repository layer | **Completed** |
| **Phase 3** | Analytics Engine, Data Validation Engine, Comparison Engine, Claim Validator, Evidence Engine, Bilingual Explainer, Application Services, and Vitest coverage | **Completed** |
| **Phase 4** | Design system (Navy `#0B192C`, Teal `#087F8C`, Off-white `#F7F8FA`, Amber `#D97706`, Slate `#64748B`), EN/TA localization, app shell, and Public Landing Page | **Completed** |
| **Phase 5** | Intelligence Dashboard (filters, Recharts, KPIs, data quality) & GIS District Explorer (38-district MIT GeoJSON, Leaflet choropleth, Playwright & axe-core) | **Completed** |
| **Phase 6** | Comparison Lab (ranking reversal, scenarios, calculation inspector), Claim Validator (all 5 verdicts), `/api/v1/compare`, `/api/v1/validate-claim`, GeoJSON optimization (436.2 KB) | **Completed** |
| **Phase 7** | Server-only `@google/genai` adapter, Upstash Redis rate-limit/cache/budget, privacy & injection guard, `/api/v1/insights`, NL Claim Validator, AI Insights UI, 42+ eval tests | **Completed** |
| **Phase 8** | Demo auth (4 personas, HttpOnly opaque sessions, CSRF), RBAC (`DEMO_ADMIN`), Saved Workspace, Notification Centre (simulated previews), Admin Console | **Completed** |
| **Phase 9** | CSV (formula-safe) & print-friendly PDF report generation, Data Transparency Centre | **Completed** |
| **Phase 10** | Security hardening (CSP, CSRF, headers), performance optimization, Playwright E2E, axe-core accessibility, readiness validation | **Completed** |
| **Phase 11** | Live Supabase PostgreSQL/RLS, Upstash Redis, Google Gemini integration, Phase 11E audit & Phase 11F security/reliability hardening | **Completed** (Tamil live Gemini partially verified due to upstream 503; fallback verified) |
| **Phase 12A–12B** | UX audit, feature roadmap, self-hosted EN/TA WOFF2 fonts, accessible mobile drawer & tooltips, semantic `h1`, role-aware Admin nav, UI/UX polish (`64a63a7`), Dashboard fetch-loop fix (`2377e7d`) | **Completed & Deployed** |
| **Finalist Polish** | Rank-Reversal Slopegraph in Comparison Lab (`CompareCharts.tsx` / `CompareClient.tsx`), mobile Swap button `aria-label`, docs alignment (`README`, `PROGRESS`, `INTEGRATION_STATUS`, `TESTING`) | **Locally verified** (pending user approval to commit/deploy) |

---

## 2. Identified Risks, Compatibility & Prerequisites

### 2.1 Package Compatibility Considerations
- **Next.js + React + React Leaflet:** `react-leaflet` relies on browser `window`/`document` APIs and must be dynamically imported (`next/dynamic` with `ssr: false`) inside Client Components to avoid SSR build errors.
- **Tailwind CSS v4 vs shadcn/ui:** `create-next-app` installs Tailwind CSS v4 by default; shadcn/ui components and theme tokens must use compatible CSS variable definitions (`@theme` / `:root`) and verified component primitives.
- **next-intl with App Router:** Requires clean `[locale]` routing or cookie/header-based locale negotiation configured alongside `next.config.ts`.
- **Node.js v26.3.1:** Very recent Node runtime; verify all native/WASM dependencies (e.g., `lucide-react`, `zod`, `vitest`, `playwright`) resolve cleanly without native compilation issues.

### 2.2 External Integration Prerequisites (Deferred to Later Phases)
- **Supabase PostgreSQL:** Project URL, anon key, and server-side service role key (used only in Phase 2+ when connecting remote DB; local synthetic repository works with zero credentials).
- **Upstash Redis:** REST URL and token for distributed rate limiting and AI response caching (Phase 7+).
- **Google Gemini API:** Server-side API key (`GEMINI_API_KEY`) for grounded bilingual explanations (Phase 7+; deterministic fallback operates without it).

### 2.3 Geographic Licensing Constraints
- **38 Tamil Nadu Districts:** Official administrative boundaries must only be bundled from verified, openly licensed sources (e.g., OpenStreetMap / ODbL-compliant or official open-government GeoJSON with explicit attribution in `docs/LICENSES.md`).
- **Fallback Rule:** If verified licensed 38-district polygons cannot be validated before Phase 5, the GIS Explorer will render a clearly labeled schematic/hex-grid representation rather than fabricating administrative polygons.

### 2.4 Architectural Risks & Mitigations
- **Risk:** Silent coercion of missing values to `0` skewing district rankings.  
  **Mitigation:** Strict `number | null` domain types and mandatory `ValidationIssue` propagation.
- **Risk:** AI hallucinating numbers or bypassing safety disclaimers.  
  **Mitigation:** Gemini receives only pre-computed, allowlisted JSON evidence; authoritative numbers are rendered directly from the deterministic engine.
- **Risk:** Cross-session data leakage in demo mode.  
  **Mitigation:** Server-generated HTTP-only demo session IDs scoping all mutable workspace/admin records.

---

## 3. Phase 1 Completion Checklist & Acceptance Criteria

- [x] Workspace inspected and confirmed accessible
- [x] Next.js (`16.5.2`) + TypeScript (`5.9.3`) + Tailwind (`4.3.5`) + ESLint (`9.39.5` / `eslint-config-next@16.5.2`) + Zod (`4.6.7`) project initialized and remediated
- [x] `docs/PRD.md`, `docs/HLD.md`, `docs/LLD.md`, `docs/ERD.md`, `docs/THREAT_MODEL.md`, `docs/PROGRESS.md` created
- [x] `.env.example` created without real credentials
- [x] `README.md` created with repository structure and local setup instructions
- [x] `npm audit` (`0 vulnerabilities`), `npm run lint`, `npm run typecheck`, and `npm run build` all pass cleanly

### Phase 1 Security Remediation Summary
- **Previous vulnerabilities:** 1 moderate, 2 high (`next@15.5.31` bundling `postcss@8.4.31` — `GHSA-qx2v-qp2m-jg93`, `GHSA-6g55-p6wh-862q`, `GHSA-fxqj-rqcc-2cmp`, `GHSA-r28c-9q8g-f849`; and `zod@3.25.76` — `GHSA-mrhx-c7xc-m3w5`).
- **Remediation:** Upgraded `next` to `^16.5.2` (resolving bundled `postcss` to `8.5.23`), `eslint-config-next` to `^16.5.2`, and `zod` to `^4.6.7`; migrated `eslint.config.mjs` to Next.js 16 native ESLint flat config (`eslint-config-next/core-web-vitals` and `eslint-config-next/typescript`).
- **Post-remediation `npm audit`:** `found 0 vulnerabilities`.

---

## 4. Phase 9 Verification Summary (Local Implementation)

### Passed Checks
- **Unit & Integration Tests (`npm run test:coverage`):** 14 test files, 54/54 tests passing (95.12% statement coverage, 87.91% branch coverage, 95.78% function coverage, 95.36% line coverage), including Phase 9 CSV formula-injection neutralization (`=`, `+`, `-`, `@`, `\t`, `\r`), verified report builder, `/api/v1/reports/export`, and session-isolated `/api/v1/workspace/reports`.
- **Dataset & GeoJSON Validation (`npm run db:validate-seed`, `npm run geo:validate`):** 38 districts, 12 categories, 190 population rows (1 missing), 2,280 crime rows (1 missing, 1 valid zero); 38 GeoJSON features verified.
- **Static Analysis & Build (`npm run lint`, `npm run typecheck`, `npm run build`):** 0 ESLint errors/warnings, 0 TypeScript errors, Next.js 16.5.2 production build succeeded with 55 static/SSG pages.
- **Playwright E2E & Accessibility (`npm run test:e2e`):** 11/11 Playwright + `axe-core` WCAG 2 AA suites passed, covering Reports generation/saving, Workspace Saved Reports tab, Data Transparency Centre (`en`/`ta`), Privacy Policy, and Terms of Use.
- **Security Audit (`npm audit`):** `found 0 vulnerabilities`.

### Unverified / Deferred External Integrations
- **Live PostgreSQL / Supabase RLS Execution:** Not executed locally (requires external Supabase credentials).
- **Live Upstash Redis & Google Gemini API:** Not executed locally (requires external credentials; deterministic local fallbacks verified).

---

## 5. Phase 10 Verification Summary (Production Readiness & Integration Audit)

### Hardening & Fixes Applied
- **HTTP Security Headers (`next.config.ts`):** Added `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, and `Strict-Transport-Security`.
- **Operational Health Endpoint (`/api/v1/health`):** Extended with `Cache-Control: no-store`, `datasetVersion`, and non-secret boolean `readiness` flags (`datasetReady`, `repositoryMode`, `supabaseConfigured`, `redisConfigured`, `aiEnabled`).
- **Adapter Reliability:** Added `clearTimeout` cleanup in `GeminiAiProvider` (`src/lib/ai/gemini-provider.ts`) and bounded expired-bucket pruning in `checkRateLimit` (`src/lib/security/rate-limit.ts`).
- **Mobile Accessibility:** Added keyboard-accessible `tabIndex={0}` and `role="region"` to horizontal table wrappers in `src/app/[locale]/methodology/page.tsx` after `axe-core` flagged `scrollable-region-focusable` at 375px.

### Verification Results
- **Seed & GeoJSON (`npm run db:validate-seed`, `npm run geo:validate`):** PASSED (38 districts, 12 categories, 190 population rows, 2,280 crime rows; 38 GeoJSON features).
- **Unit & Integration (`npm run test:coverage`):** PASSED — 15 test files, 58/58 tests (`95.12%` statements, `87.91%` branches).
- **Lint, Typecheck & Build (`npm run lint`, `npm run typecheck`, `npm run build`):** PASSED — 0 ESLint errors, 0 TypeScript errors, 55 static/SSG pages.
- **Playwright E2E & `axe-core` (`npm run test:e2e`):** PASSED — 12/12 suites passing across desktop (1440px), tablet (768px), and mobile (375px) in EN and TA.
- **Live External Services (Supabase, Upstash Redis, Gemini API):** **Unverified** (no external credentials in environment; configuration/failure/fallback paths tested).
- **`npm audit` (Latest Run):** Failed with TLS proxy error (`unable to verify the first certificate`); earlier run in this session returned `found 0 vulnerabilities`.

---

## 6. Phase 11A Verification Summary (Live Integration Preparation Without Credentials)

- **Supabase Workspace Repository (`SupabaseDemoWorkspaceRepository` & `0004_workspace_enhancements.sql`):** Implemented full `DemoWorkspaceRepository` persistence for sessions, preferences, saved comparisons/claims/reports, idempotent notifications, and audit logs with bounded caps and strict `session_id` isolation.
- **Repository Factory (`src/lib/database/factory.ts`):** Updated `createDemoWorkspaceRepository` to select `SupabaseDemoWorkspaceRepository` when `DATA_REPOSITORY_MODE="supabase"` and fail explicitly with `CONFIGURATION_ERROR` when credentials are missing (zero silent fallback).
- **Health Endpoint Fix (`src/app/api/v1/health/route.ts`):** Fixed `aiEnabled` check to require `env.AI_ENABLED === "true" && Boolean(env.GEMINI_API_KEY)`.
- **Adapter & Contract Tests (`tests/phase11/live-readiness-adapters.test.ts`):** Added 4 deterministic adapter/contract tests covering `SupabaseDemoWorkspaceRepository` (with in-memory client stub), factory credential enforcement, Redis production fail-closed behavior, and Gemini disabled-by-default/failure handling.
- **Local Verification:** `npm run db:validate-seed`, `npm run geo:validate`, `npm run test:coverage` (16 files, 62/62 tests, 95.12% statements), `npm run lint`, `npm run typecheck`, and `npm run build` all passed. Live Supabase, Upstash Redis, and Gemini API calls remain **Unverified** pending Phase 11B credentials.

---

## 7. Phase 11B & 11C Live Verification Summary (Supabase & Upstash Redis)

- **Supabase PostgreSQL (Phase 11B — Fully verified live):** Applied migrations `0001`–`0004` and seeded `synth-tn-v1.0.0` (`38` districts, `12` categories, `190` population rows, `2,280` crime rows, `4` personas, `5` notification templates, `2` data quality issues). Verified live CRUD, 2-session isolation, revoked session invalidation, notification idempotency, audit logs, `anon` RLS denial (`401 42501`), `/api/v1/health` (`supabase_postgres`), and workspace persistence across `next start` restarts.
- **Upstash Redis (Phase 11C — Fully verified live):** Verified live REST `PING` (`PONG`), `SET`/`GET`/`DEL`, concurrent sliding-window rate limiting (`ai` 5/min burst: 5 allowed, 3 blocked), invalid-token rejection, `HMAC-SHA256` client identifier hashing, and `redisConfigured: true` on `/api/v1/health`.
- **Live E2E Investigation & Root-Cause Fixes:**
  - *Genuine application defect:* `SupabaseDemoWorkspaceRepository.listPersonas()` sorted by `persona_code` alphabetically (`PERSONA_ADMIN` first instead of `PERSONA_CITIZEN` first). Fixed to sort by role order (`citizen`, `researcher`, `journalist`, `admin`).
  - *Remote DB round-trip latency:* `createSession`, `saveComparison`, `saveClaim`, and `saveReport` in `SupabaseDemoWorkspaceRepository` previously executed up to 10 sequential Supabase queries. Parallelized post-insert `enforceMaxRows`, audit logging, and notification inserts via `Promise.all`, restoring standard 5,000ms Playwright assertion timeouts.
  - *Test race conditions & shared Upstash state:* Added explicit `waitForResponse` for `POST`/`DELETE /api/v1/demo/session` in `tests/e2e/phase8.spec.ts` (and `test.setTimeout(60_000)` for the 10-step remote-DB journey). Note: Playwright workers share `127.0.0.1` in live Upstash Redis, so running with `--workers=5` triggers the `10/min` `claim` rate limit on `/api/v1/validate-claim` across parallel workers; running `npx playwright test --workers=1` passes **12/12 suites (1.2m)** with zero `axe-core` violations.
- **Google Gemini API (Phase 11D — Fully verified live):**
  - Updated `GEMINI_MODEL` from `gemini-2.5-flash` (which returned `404 NOT_FOUND` for new keys) to `gemini-3.5-flash-lite` in `.env.local`, `.env.example`, `src/lib/env.ts`, and `docs/DEPLOYMENT.md`.
  - Verified live connectivity (`gemini-3.5-flash-lite`, `latencyMs=3052`, `tokens=47`), `GET /api/v1/health` (`aiEnabled: true`, `redisConfigured: true`, `supabaseConfigured: true`), live `POST /api/v1/insights` (`mode=gemini_grounded`, `evidence=1`, `isSynthetic: true`), deterministic fallback on unvalidated/failed model output (`mode=ai_unavailable`, `evidence=2`), timeout (`PROVIDER_TIMEOUT`), invalid key (`PROVIDER_UNAVAILABLE`), prompt-injection blocking (`400 PRIVACY_BLOCKED`), and PII blocking (`400`).

---

## 8. Phase 11E Staging Readiness Audit Summary

- **Dependency Audit:** `npm audit` passed (`found 0 vulnerabilities`).
- **Client Secret Scan:** Zero server secrets found in `src/components/` or `src/app/[locale]/`.
- **Tamil Gemini Root Cause:** Diagnosed raw `@google/genai` error during Tamil prompt test — Google returned transient upstream `503 UNAVAILABLE` ("experiencing high demand"), not a Tamil validator defect; deterministic Tamil fallback preserved availability cleanly.
- **Build & Asset Footprint:** `.next/static` = `2.1M`; `public/geo/tamil-nadu-districts.geojson` = `440K`.
- **Staging Status:** **Ready for staging deployment** once staging host credentials/approval are provided, with medium-priority hardening recommended for `assertCsrfOrigin` missing-`Origin` handling and read-only `synth-tn-v1.0.0` query caching.

---

## 9. Phase 11F Security & Reliability Hardening Summary

- **CSRF Protection (`src/lib/auth/session.ts` & `src/lib/env.ts`):** `assertCsrfOrigin` now enforces `Origin` or `Referer` fallback against `NEXT_PUBLIC_APP_URL` / `request.nextUrl.origin` / `host`, rejects missing `Origin`+`Referer` (`403`), and ignores `x-forwarded-host`.
- **Trusted Proxy Boundary (`src/lib/security/client-identifier.ts`):** `resolveTrustedClientIp` prevents `x-forwarded-for` spoofing on direct connections while honoring `x-vercel-forwarded-for` and `TRUSTED_PROXY="true"`.
- **Gemini Bounded 503 Retry (`src/lib/ai/gemini-provider.ts`):** Added at most 1 jittered retry on transient upstream `503` within `AI_TIMEOUT_MS`; never retries `400`/`401`/`403`/`404`/`429` or schema errors.
- **Synthetic Dataset Caching (`src/lib/database/supabase-repository.ts`):** Added dataset-version-aware caching (`3600s` TTL, bounded 64-entry memory + Upstash Redis with graceful fallback) in `getCrimeStatistics()`.
- **Verification:** `db:validate-seed`, `geo:validate`, `test:coverage` (17 files, 65/65 tests), `lint`, `typecheck`, `npm audit` (`found 0 vulnerabilities`), `next build` (55 pages), and `npx playwright test --workers=1` (12/12 suites + `axe-core`) all passed.

---

## 10. Phase 12A & 12B UI/UX Foundation Summary

- **Phase 12A (Audit & Strategy):** Created `docs/PHASE_12A_UX_AUDIT.md` and `docs/PHASE_12A_FEATURE_ROADMAP.md`.
- **Phase 12B (UI/UX Foundation):**
  - Bundled self-hosted OFL WOFF2 fonts (`public/fonts/plus-jakarta-sans-latin.woff2` and `public/fonts/noto-sans-tamil.woff2`) via `@font-face` in `src/app/globals.css` (zero external font requests at runtime) and tuned Tamil line-height/wrapping.
  - Upgraded `src/components/shell/AppShell.tsx` with mobile drawer focus movement, `Tab` focus trapping, `Escape` closing, trigger focus restoration, `aria-expanded`/`aria-controls`, accessible `role="tooltip"` on collapsed sidebar items, and role-aware `ADMINISTRATION` nav visibility (`activeRole === "admin"`).
  - Promoted page titles across all 14 `AppShell` routes to `<h1>` and updated `CardTitle` (`src/components/ui/Card.tsx`) to `<h2>` for strict semantic heading order.
  - Added grapheme-safe Tamil chart truncation (`Intl.Segmenter`) in `DashboardCharts.tsx` and `aria-live="polite"` status feedback in `CompareClient`, `ValidateClient`, `ReportsClient`, and `InsightsClient`.
  - **Verification:** `test:coverage` (17 files, 65/65 tests), `lint`, `typecheck`, `next build` (55 pages), and `npx playwright test --workers=1` (**14/14 suites** including `tests/e2e/phase12b.spec.ts` across `375px`, `390px`, `768px`, `1024px`, `1440px` in EN & TA with zero `axe-core` violations) all passed. See `docs/PHASE_12B_IMPLEMENTATION_REPORT.md`.
