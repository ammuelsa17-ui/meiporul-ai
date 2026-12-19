# Production Deployment & Operations Guide — MEIPORUL AI

## 1. Required & Optional Environment Variables

Configure via `.env.local` (local) or platform secret manager (e.g., Vercel Environment Variables). Never commit `.env.local`.

### Core Application
- `NEXT_PUBLIC_APP_NAME="MEIPORUL AI"`
- `NEXT_PUBLIC_DEMO_MODE="true"`
- `NEXT_PUBLIC_APP_URL` — Public HTTPS origin (used for CSRF origin validation).
- `DATA_REPOSITORY_MODE` — `"synthetic"` (default, zero external DB needed) or `"supabase"`.
- `DEMO_SESSION_SECRET` — Cryptographically random string (>= 32 chars).
- `DEMO_SESSION_TTL_HOURS` — Session lifetime in hours (default `"24"`).

### Optional External Services
- **Supabase PostgreSQL:** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
- **Upstash Redis:** `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `RATE_LIMIT_IDENTIFIER_SECRET` (required in `NODE_ENV=production` to enable `/api/v1/insights` AI calls).
- **Google Gemini API:** `GEMINI_API_KEY`, `GEMINI_MODEL="gemini-3.5-flash-lite"`, `AI_ENABLED="true"`.

## 2. Database Migration & Seed Procedure (Supabase Mode)

1. Apply SQL migrations in order from `supabase/migrations/`:
   - `0001_core_statistical_schema.sql`
   - `0002_demo_workspace_schema.sql`
   - `0003_rls_and_grants.sql`
   - `0004_workspace_enhancements.sql`
2. Verify seed integrity locally: `npm run db:validate-seed`.
3. Load the generated SQL seed into PostgreSQL and verify `DATA_REPOSITORY_MODE="supabase"` against `/api/v1/health`.

## 3. Build, Verification & Start Commands

```bash
npm ci
npm run db:validate-seed
npm run geo:validate
npm run test:coverage
npm run lint
npm run typecheck
npm run build
npm run start
```

## 4. Health Check & Post-Deploy Verification

- **Health Check & Post-Deploy Verification**
  - Query `GET /api/v1/health` (`Cache-Control: no-store`).
  - Expected HTTP `200` with `"status": "ok"`, `"datasetReady": true`, and expected boolean readiness flags (`supabaseConfigured`, `redisConfigured`, `aiEnabled`).
  - Confirm HTTP security headers (`Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`) are present.
- **Staging Pre-Flight Notes (Phase 11E & 11F):**
  - `.next/static` bundle size: `2.1M`; GeoJSON asset: `440K`.
  - Set `NEXT_PUBLIC_APP_URL` to the exact staging HTTPS origin so CSRF (`assertCsrfOrigin`) and cookie `Secure` flags align with production TLS.
  - Set `TRUSTED_PROXY="true"` only when deploying behind a reverse proxy that overwrites `x-forwarded-for` / `x-real-ip` (Vercel sets `x-vercel-forwarded-for` automatically).

## 5. Rollback Procedure

1. **Application Rollback (Vercel / Node):** Promote the previous verified deployment artifact or git tag and restart `next start`.
2. **External Service Fallback:**
   - Set `AI_ENABLED="false"` to immediately revert `/api/v1/insights` to deterministic bilingual explanations.
   - Set `DATA_REPOSITORY_MODE="synthetic"` to revert statistical reads to the bundled `synth-tn-v1.0.0` dataset.
3. **Database Rollback:** Restore from the pre-migration PostgreSQL snapshot taken before applying new SQL migrations.
