# Testing & Verification Guide — MEIPORUL AI

## 1. Automated Unit & Dataset Tests (Phase 2 & Phase 3)

Run Vitest suite with V8 branch coverage:
```bash
npm test
npm run test:coverage
```

Run dataset reproducibility & integrity validation:
```bash
npm run db:validate-seed
```

### Coverage (Phase 2 & Phase 3)
- `tests/phase2/master-data.test.ts`: 38 unique districts, EN/TA names, 12 mutually exclusive categories, 4 fictional personas, 5 simulated notification templates.
- `tests/phase2/dataset-generator.test.ts`: Deterministic seed reproducibility, 190 population rows, 2,280 crime rows, zero duplicates, explicit missingness (`null`), valid zero-count records, curated scenarios A–F & invalid fixtures.
- `tests/phase2/repository-and-security.test.ts`: Synthetic repository filtering, explicit failure when `supabase` mode lacks credentials, Zod env validation, server-verified session tokens, expiration, and cross-session isolation.
- `tests/phase3/analytics-and-validation.test.ts`: Crime rates, zero counts, missing/invalid inputs, integer cross-multiplication, weighted statewide rates, incomplete coverage, YoY/zero baselines, tie ranking, compatibility checks.
- `tests/phase3/comparison-and-claims.test.ts`: Ranking reversal (Scenario A), equal metrics, trend comparison, all 5 claim verdicts, Zod rejection of oversized/malformed claim inputs.
- `tests/phase3/evidence-explanations-services.test.ts`: Deterministic evidence IDs, EN/TA numerical consistency, repository-to-service integration.
- `tests/phase3/edge-branches.test.ts`: Claim operator edge branches, blocking comparison errors, bilingual fallback templates.
- `tests/phase4/i18n-and-routes.test.ts`: Locale validation, 100% EN/TA dictionary key parity, missing-number formatting, all 15 localized routes & sidebar slug integrity, dynamic interactive reversal demo.

## 2. Database Migration & RLS Integration Status

- **Local PostgreSQL / Supabase Status:** Not running in the local verification environment (`pg_isready` returned no response on port 5432; `supabase` CLI not installed).
- **Verification Status:** SQL migrations (`0001`–`0003`) and seed SQL (`0001_synthetic_seed.sql`) are **unverified against a live PostgreSQL instance** and must be executed against a target Supabase/PostgreSQL instance before production deployment.
