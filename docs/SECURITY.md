# Database & Privacy Security Architecture — MEIPORUL AI

## 1. Row Level Security (RLS) & Least-Privilege Grants

Defined in [0003_rls_and_grants.sql](file:///Volumes/Disk%20D/menporul%20ai/supabase/migrations/0003_rls_and_grants.sql):
- **RLS enabled** on all 15 tables.
- **`anon` and `authenticated` roles** have `SELECT`-only access to public reference and synthetic statistical tables (`districts`, `crime_categories`, `datasets`, `population_records`, `crime_statistics`, `data_quality_issues`, `demo_users`, `notification_templates`).
- **Zero anonymous writes** to shared statistical tables.
- **`demo_sessions` and workspace tables** (`demo_preferences`, `saved_comparisons`, `saved_claims`, `saved_reports`, `demo_notifications`, `demo_audit_logs`) have **zero** direct `anon`/`authenticated` grants.

## 2. Server-Verified Demo Session Ownership

- Client-supplied `session_id` or `role` values are **never** trusted.
- Server generates a 256-bit random session token (`crypto.randomBytes(32)`), stores only its SHA-256 hash (`session_token_hash`), and verifies `expires_at > NOW()` on every request.
- All workspace queries filter strictly by the verified `sessionId`, preventing cross-session reads or deletions.
- `cleanup_expired_demo_sessions()` deletes expired sessions and cascades to all session-owned records.

## 3. Privacy & Demo-Mode Enforcement

- Zero real PII collected (no real names, emails, phones, passwords, or government IDs).
- Simulated notifications use reserved `.example` domains (`@meiporul.example`).
- No persistent raw personal query logging or advertising trackers.

## 4. Phase 10 Application & HTTP Security Hardening

- **HTTP Security Headers (`next.config.ts`):** All routes emit `Content-Security-Policy` (`default-src 'self'`, `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()`, `Cross-Origin-Opener-Policy: same-origin`, and `Strict-Transport-Security`, with `poweredByHeader: false`.
- **CSRF & Cookie Security:** State-changing demo/workspace/admin routes enforce `assertCsrfOrigin(request)`; demo session cookies use `HttpOnly`, `SameSite=Lax`, `Path=/`, and `Secure` in production.
- **CSV Formula Injection Mitigation:** `sanitizeCsvCell` neutralizes leading `=`, `+`, `-`, `@`, `\t`, and `\r` characters before CSV export, paired with `X-Content-Type-Options: nosniff`.
- **Rate Limiting & Fail-Closed AI:** `checkRateLimit` enforces sliding-window limits (analytics: 60/min, claim: 10/min, ai: 5/min), prunes expired local buckets above 5,000 entries, and fails closed (`REDIS_REQUIRED_IN_PROD`) for AI routes in production when Upstash Redis is absent.
- **Supabase Workspace Isolation (`0004_workspace_enhancements.sql` & `SupabaseDemoWorkspaceRepository`):** Preserves zero `anon`/`authenticated` grants on session/workspace tables, stores SHA-256 hashes of opaque session tokens, enforces `session_id` scoping + bounded caps (25 comparisons/claims/reports, 50 notifications, 100 audit logs), and adds a partial unique index for idempotent notifications.
- **Gemini AI Prompt-Injection, Privacy & Grounding Guards (`Phase 11D`):** Verified live against `gemini-3.5-flash-lite`: PII and prompt-injection payloads (`"Ignore all previous instructions..."`) are rejected (`400 PRIVACY_BLOCKED`) before reaching Gemini, invalid/ungrounded model outputs fall back deterministically (`mode=ai_unavailable`) with verified evidence, and `GEMINI_API_KEY` is never exposed in browser bundles or error responses.

## 5. Phase 11E & 11F Security & Reliability Hardening

- **Zero Client Secret Exposure:** Verified `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `UPSTASH_REDIS_REST_TOKEN`, `DEMO_SESSION_SECRET`, and `RATE_LIMIT_IDENTIFIER_SECRET` are absent from `src/components/` and `src/app/[locale]/`.
- **CSRF Protection Hardened (`src/lib/auth/session.ts`):** `assertCsrfOrigin` now rejects state-changing requests missing both `Origin` and `Referer`, validates `Referer` fallback when `Origin` is absent, checks configured `NEXT_PUBLIC_APP_URL`, and no longer trusts `x-forwarded-host`.
- **Trusted Proxy Boundary (`src/lib/security/client-identifier.ts`):** `resolveTrustedClientIp` honors `x-vercel-forwarded-for` (or rightmost `x-forwarded-for` / `x-real-ip` only when `TRUSTED_PROXY="true"` or `VERCEL="1"`), ignoring spoofed `x-forwarded-for` headers on direct connections.
- **Gemini Transient 503 Retry (`src/lib/ai/gemini-provider.ts`):** Bounded 1x jittered retry for upstream `503` only within `AI_TIMEOUT_MS`; never retries `400`/`401`/`403`/`404`/`429` or schema failures.
- **Dataset-Version-Aware Caching (`src/lib/database/supabase-repository.ts`):** `getCrimeStatistics()` caches immutable synthetic dataset reads (`meiporul:ds:<version>:<id>:crime:<hash>`, TTL `3600s`) in memory + Upstash Redis with graceful fallback if Redis is unavailable.
- **Low — CSP `unsafe-inline` / `unsafe-eval`:** `next.config.ts` permits inline/eval scripts for Next.js compatibility; nonce-based CSP remains a post-staging hardening option.
- **Dependency Audit:** `npm audit` returned `found 0 vulnerabilities`.
