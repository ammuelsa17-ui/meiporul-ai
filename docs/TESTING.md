# Testing & Verification Guide — MEIPORUL AI

## 1. Automated Verification Commands

```bash
npm run db:validate-seed      # Reproducibility & integrity of synthetic dataset
npm run geo:validate          # 38-district Tamil Nadu GeoJSON validation
npm run test:coverage         # Vitest unit/integration suite with V8 coverage
npm run lint                  # ESLint flat config
npm run typecheck             # TypeScript strict check (tsc --noEmit)
npm run build                 # Production Next.js build (55 static/SSG pages)
npx playwright test --workers=1  # Full E2E + axe-core WCAG 2 AA accessibility
```

*(Run Playwright with `--workers=1` when Upstash Redis is enabled so parallel workers do not share and trip the `127.0.0.1` rate-limit bucket.)*

## 2. Unit & Integration Test Suites (17 files, 65/65 tests)

- **Phase 2 (`tests/phase2/`):** Master 38 districts & 12 categories, deterministic PRNG seed reproducibility (`190` population rows, `2,280` crime rows, explicit `null` missingness, valid zero-count row), repository contracts & security env validation.
- **Phase 3 (`tests/phase3/`):** Crime rates, weighted statewide aggregation, YoY edge cases, ranking reversal (Scenario A), all 5 claim verdicts, deterministic evidence IDs, EN/TA numerical consistency, edge branches.
- **Phase 4 (`tests/phase4/`):** Locale validation, EN/TA dictionary key parity, missing-number formatting, 15 localized routes.
- **Phase 5–7 (`tests/phase5/`, `phase6/`, `phase7/`):** GeoJSON & analytics APIs, compare/claim APIs, AI insights pipeline, prompt-injection/PII screening, deterministic fallback evaluation.
- **Phase 8–9 (`tests/phase8/`, `phase9/`):** Demo auth, RBAC, workspace isolation, formula-safe CSV export, report generation.
- **Phase 10–11 (`tests/phase10/`, `phase11/`):** Production readiness, security headers, adapter failure modes, CSRF origin/Referer checks, trusted-proxy IP resolution, Gemini bounded `503` retry, dataset-version-aware caching.

**Latest Measured Coverage (`npm run test:coverage`):**
- Statements: **`95.12%`**
- Branches: **`87.91%`**
- Functions: **`95.78%`**
- Lines: **`95.36%`**

## 3. End-to-End & Accessibility Suites (Playwright + `axe-core`)

- `tests/e2e/dashboard-fetch-loop.spec.ts` — EN/TA hydration, zero background refetch loop, year/metric filters, rapid switches, simulated HTTP `500` → `Retry` recovery.
- `tests/e2e/phase5.spec.ts` — Landing → Dashboard → Explorer (map/table toggle, search, profile panel) & mobile `375px`.
- `tests/e2e/phase6.spec.ts` — Comparison Lab (reversal & scenarios), Claim Validator (all 5 verdicts), responsive layouts.
- `tests/e2e/phase7.spec.ts` — AI Insights question → evidence → Tamil switch → clear + NL claim extraction.
- `tests/e2e/phase8.spec.ts` — Demo sign-in, save comparison/claim, notifications, Admin RBAC, logout, 2-context workspace isolation.
- `tests/e2e/phase9.spec.ts` — Reports, Methodology, Privacy & Terms WCAG 2 AA checks.
- `tests/e2e/phase10.spec.ts` — Health readiness, Settings & Admin EN/TA accessibility.
- `tests/e2e/phase12b.spec.ts` — Self-hosted WOFF2 fonts, mobile drawer focus management, role-aware Admin nav, zero overflow & WCAG 2 AA across `375px`, `390px`, `768px`, `1024px`, `1440px` in EN & TA.

## 4. Live Infrastructure Status

- **Supabase PostgreSQL & RLS:** **Fully verified** live (`0001`–`0004` migrations, `synth-tn-v1.0.0` seed, CRUD, RLS denial for `anon`, 2-session isolation, persistence across restarts).
- **Upstash Redis:** **Fully verified** live (`PING`, sliding-window rate limits, dataset cache, production `/api/v1/health` `redisConfigured: true`).
- **Google Gemini (`gemini-3.5-flash-lite`):** **Partially verified** live (English grounded response verified; Tamil upstream transient `503` triggered safe deterministic fallback).
- **`npm audit`:** Local TLS proxy blocked the latest run (`unable to verify the first certificate`); previous Phase 11F run reported `found 0 vulnerabilities`.
