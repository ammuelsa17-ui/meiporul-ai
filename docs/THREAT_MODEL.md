# Threat Model & Security Architecture — MEIPORUL AI

## 1. Security Posture & Scope

MEIPORUL AI is a public-facing civic intelligence demonstration platform. Although it uses synthetic data and fictional personas, it must uphold production-grade security against web, API, database, and AI-specific threats.

## 2. Trust Boundaries

1. **Browser ↔ Next.js Edge/API Gateway:** Untrusted user inputs, query parameters, natural-language claims, and session cookies.
2. **API Gateway ↔ Domain/Data Layer:** Validated DTOs, parameterized queries, and server-enforced demo role authorization.
3. **Application Service ↔ Google Gemini API:** Untrusted user prompts must never reach Gemini unguarded; Gemini has zero direct database or tool access.
4. **Demo Session ↔ Demo Session:** Strict session isolation so one visitor cannot read, modify, or delete another visitor's saved workspace or admin sandbox state.

## 3. Threat Matrix & Mitigations

| Threat ID | Category | Threat Description | Mitigation Strategy |
| :--- | :--- | :--- | :--- |
| **T-01** | Injection | SQL injection via API filters or claim inputs | Parameterized Supabase/PostgreSQL queries + strict Zod schema validation |
| **T-02** | Injection | Spreadsheet formula injection in CSV exports (`=`, `+`, `-`, `@`) | Prefix dangerous leading characters with `'` during CSV serialization |
| **T-03** | XSS | Malicious script rendering in AI responses or saved titles | React auto-escaping, strict Content Security Policy (CSP), no `dangerouslySetInnerHTML` |
| **T-04** | CSRF | Unauthorized state changes on demo session/preferences/comparisons | `SameSite=Lax/Strict` HTTP-only cookies + origin/CSRF token validation on `POST`/`PATCH`/`DELETE` |
| **T-05** | Broken AuthZ | Visitor escalating to `admin` console or reading other sessions | Server-side persona/role check on demo session + RLS/session-ID scoping |
| **T-06** | AI Prompt Injection | User attempts to override system instructions or extract secrets | Treat NL input as untrusted data (<= 1,000 chars); extract structured intent; send only allowlisted numeric evidence to Gemini; validate output against authoritative numbers |
| **T-07** | AI Cost / DoS | Flooding `/api/v1/insights` to exhaust Gemini quota | Upstash Redis distributed rate limiting (5 req/min, 20 req/day per client), 15s timeout, global budget cap, deterministic fallback |
| **T-08** | Privacy / PII | Accidental collection or logging of user PII or raw queries | Fictional personas only; no PII fields; operational logs omit raw NL queries |
| **T-09** | Misinformation | Synthetic data misrepresented as real district safety | Persistent demo banner, `isSynthetic: true` API metadata, explicit `NOT_VERIFIABLE` verdict on safety claims |

## 4. Initial Configurable Rate Limits

- Analytics API: `60 req/min` per client
- Claim Validator: `10 req/min` per client
- AI Insights: `5 req/min` per client, `20 req/day` per client, `15s` timeout
- Max natural-language input: `1,000` characters
- If Redis is unavailable in public deployment, AI endpoints degrade safely to deterministic explanations while keeping analytics online.
