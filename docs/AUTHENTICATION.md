# Demo Authentication & Session Architecture — MEIPORUL AI

- **Fictional Personas:** `PERSONA_CITIZEN`, `PERSONA_RESEARCHER`, `PERSONA_JOURNALIST`, `PERSONA_ADMIN` (`src/data/demo-personas.ts`). Zero real PII or credentials.
- **Session Tokens:** 256-bit random opaque tokens (`crypto.randomBytes(32)`), stored server-side as SHA-256 hashes only.
- **Cookies:** `meiporul_demo_session` (`HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` in production, 24h configurable TTL via `DEMO_SESSION_TTL_HOURS`).
- **CSRF Protection:** `assertCsrfOrigin` validates `Origin` against `Host` on all `POST`/`PATCH`/`DELETE` requests.
- **Revocation & Rotation:** Signing in as another persona revokes the prior session; `DELETE /api/v1/demo/session` revokes the server session immediately.
