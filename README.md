# MEIPORUL AI — மெய்ப்பொருள் AI

**Tagline:** Beyond Numbers. Towards Truth.  
**Competition:** ADAPTIX 2026 — Open Innovation Hackathon (Finalist)  
**Live Deployment:** https://meiporul-ai-zeta.vercel.app  
**Repository:** https://github.com/ammuelsa17-ui/meiporul-ai

MEIPORUL AI is a bilingual (Tamil and English), explainable civic intelligence platform designed to help citizens, researchers, journalists, and policymakers understand, compare, and interpret Tamil Nadu's registered crime statistics responsibly.

**Core Differentiator:** **Statistical Integrity + Comparison Validation + Evidence-Based Explainability.** Rather than merely displaying raw counts, MEIPORUL AI detects population-driven ranking reversals, validates reporting periods and missing values without coercing them to zero, evaluates statistical claims across five deterministic verdicts, and pairs evidence-grounded narration with transparent provenance.

> **Mandatory Demo-Mode Disclosure:** All crime and population statistics in this application are independently generated **synthetic data (`synth-tn-v1.0.0`)** for demonstration purposes only. They do not represent actual district crime figures, police records, or actual regional safety. All user personas and notification deliveries (email/SMS/push) are fictional/simulated.

---

## Implemented Modules

- **Public Landing Page (`/en`, `/ta`):** Problem framing, bilingual switch, and navigation into the analytics workflow.
- **Intelligence Dashboard (`/en/dashboard`, `/ta/dashboard`):** Statewide & district KPIs, year/category/district/metric filters with URL sync (loop-free with `AbortController`), Recharts historical trends and category distribution, data-quality coverage, and sortable 38-district overview table.
- **GIS District Explorer (`/en/explorer`, `/ta/explorer`):** Self-contained 38-district Tamil Nadu Leaflet choropleth map using MIT-licensed boundaries (`datta07/INDIAN-SHAPEFILES`), equal-interval legend, missing-data representation, accessible table fallback, and sticky desktop district profile panel.
- **Comparison Lab (`/en/compare`, `/ta/compare`):** Side-by-side district comparison, **Rank-Reversal Slopegraph** (raw registered cases vs. cases per lakh population with crossing highlight and explicit missing-data state), educational fixture scenarios (Ranking Reversal, Equal Rates, Zero Cases, Missing Population, Incompatible Years), trend charts, and deterministic calculation inspector.
- **Statistical Claim Validator (`/en/validate`, `/ta/validate`):** Structured claim builder + optional natural-language extraction returning five deterministic verdicts (`Supported`, `Contradicted`, `Misleading`, `Insufficient Evidence`, `Not Verifiable`) with reasoning and supporting evidence.
- **Explainable AI Insights (`/en/insights`, `/ta/insights`):** Evidence-grounded English & Tamil explanations using server-only `@google/genai` (`gemini-3.5-flash-lite`) with privacy/PII screening, prompt-injection guards, Upstash Redis rate limiting, and explicit deterministic fallback when upstream AI is unavailable.
- **Reports & Data Transparency Centre (`/en/reports`, `/en/methodology`, `/en/privacy`, `/en/terms`):** Formula-safe CSV exports, print-friendly PDF layout, synthetic methodology disclosures, government research citations (`NCRB Crime in India 2022`, `Tamil Nadu Crime Review 2023`), and geographic licensing attribution.
- **Demo Authentication, Workspace, Notifications & Admin Console (`/en/demo`, `/en/workspace`, `/en/notifications`, `/en/admin`):** Four fictional personas (`Citizen`, `Researcher`, `Journalist`, `Demo Admin`), opaque HttpOnly server-verified sessions, CSRF origin checks, strict session-scoped isolation, simulated notification previews, and role-aware Admin Console.

---

## Repository Structure

```text
├── .env.example              # Environment variable template (no real credentials)
├── docs/                     # PRD, HLD, LLD, ERD, Threat Model, Phase 12A/12B, Integration & Testing logs
├── public/
│   ├── fonts/                # Self-hosted WOFF2 fonts (Plus Jakarta Sans, Noto Sans Tamil)
│   └── geo/                  # Optimized 38-district Tamil Nadu GeoJSON (MIT-licensed source)
├── src/
│   ├── app/                  # Next.js App Router pages ([locale]/*) & /api/v1/* Route Handlers
│   ├── components/           # Accessible bilingual UI, charts, Leaflet explorer, shell & module clients
│   ├── data/                 # Master 38 districts, 12 categories, deterministic PRNG dataset & fixtures
│   ├── lib/
│   │   ├── analytics/        # Pure TS rates, aggregation, trends & ranking engines
│   │   ├── validation/       # Completeness, compatibility & warning-code engines
│   │   ├── comparison/       # District comparison & ranking-reversal detection
│   │   ├── claims/           # Zod schemas & 5-verdict claim validator
│   │   ├── evidence/         # Deterministic evidence IDs & provenance builder
│   │   ├── explanations/     # Bilingual EN/TA deterministic explanation templates
│   │   ├── ai/               # Server-only Gemini adapter, privacy/injection screening & fallback
│   │   ├── auth/             # Demo sessions, CSRF origin validation & RBAC guards
│   │   ├── database/         # Dual-mode repository factory (Supabase PostgreSQL / synthetic fallback)
│   │   └── security/         # Trusted-proxy HMAC client hashing & rate limiting (Upstash Redis)
│   ├── scripts/              # Dataset & GeoJSON validation scripts
│   └── types/                # Shared TypeScript contracts
├── supabase/migrations/      # PostgreSQL schema, RLS policies & grants (0001–0004)
└── tests/                    # Vitest unit/integration suites (17 files) & Playwright E2E + axe-core suites
```

---

## Local Development

1. Copy `.env.example` to `.env.local` (no external API keys are required to run in local synthetic demo mode):
   ```bash
   cp .env.example .env.local
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run development server:
   ```bash
   npm run dev
   ```
4. Verify quality checks:
   ```bash
   npm run db:validate-seed
   npm run geo:validate
   npm run test:coverage
   npm run lint
   npm run typecheck
   npm run build
   npx playwright test --workers=1
   ```
   *(Run Playwright with `--workers=1` when Upstash Redis is configured so shared `127.0.0.1` rate-limit buckets are not tripped by parallel workers.)*

---

## Verified Tech Stack

- **Next.js:** `16.5.2` (App Router + Turbopack)
- **React / React DOM:** `19.3.1`
- **TypeScript:** `5.9.3` (strict mode)
- **Tailwind CSS / `@tailwindcss/postcss`:** `4.3.5`
- **Zod:** `4.6.7`
- **Visualization & GIS:** Recharts, Leaflet (`react-leaflet`), self-hosted MIT-licensed GeoJSON (`datta07/INDIAN-SHAPEFILES`)
- **Database / Cache / AI:** Supabase PostgreSQL (RLS), Upstash Redis (sliding-window rate limiting & dataset caching), Google Gemini (`@google/genai`, `gemini-3.5-flash-lite`)
- **Testing:** Vitest (`v5.1.2`, V8 coverage), Playwright + `@axe-core/playwright` (WCAG 2 AA)
- **ESLint / `eslint-config-next`:** `9.39.5` / `16.5.2` (native flat config)
