# MEIPORUL AI — மெய்ப்பொருள் AI

**Tagline:** Beyond Numbers. Towards Truth.  
**Competition:** ADAPTIX 2026 — Open Innovation Hackathon, Round 2  

MEIPORUL AI is a bilingual (Tamil and English), explainable civic intelligence platform designed to help citizens, researchers, journalists, and policymakers understand, compare, and interpret Tamil Nadu's registered crime statistics responsibly.

> **Mandatory Demo-Mode Disclosure:** All crime and population statistics in this application are independently generated **synthetic data** for demonstration purposes only. They do not represent actual district crime figures or actual regional safety. All user personas and notifications are fictional/simulated.

---

## Repository Structure

```text
├── .env.example              # Environment variable template (no real credentials)
├── docs/
│   ├── PRD.md                # Product Requirements Document
│   ├── HLD.md                # High-Level Design & Architecture Diagrams
│   ├── LLD.md                # Low-Level Design & Engine Contracts
│   ├── ERD.md                # PostgreSQL Entity-Relationship Diagram
│   ├── THREAT_MODEL.md       # Security Trust Boundaries & Threat Matrix
│   └── PROGRESS.md           # Implementation Roadmap, Risks & Phase Checklists
├── src/
│   ├── app/                  # Next.js App Router pages & /api/v1/* Route Handlers
│   ├── domain/               # Pure TypeScript Analytics, Validation, Comparison & Claim engines (Phase 3)
│   ├── repositories/         # Data access interfaces (Supabase PG & Synthetic fallback) (Phase 2)
│   ├── services/             # Application orchestration services (Phase 3+)
│   ├── adapters/             # Server-only Gemini, Redis, and simulated notification adapters (Phase 7+)
│   ├── types/                # Shared TypeScript contracts
│   └── lib/                  # Utilities, env validation, logging
├── package.json
├── tsconfig.json
├── next.config.ts
└── eslint.config.mjs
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
4. Verify quality checks & security audit:
   ```bash
   npm run db:validate-seed
   npm test
   npm run test:coverage
   npm audit
   npm run lint
   npm run typecheck
   npm run build
   ```

## Verified Stack Versions (Phase 1)

- **Next.js:** `16.5.2` (App Router + Turbopack)
- **React / React DOM:** `19.3.1`
- **TypeScript:** `5.9.3` (strict mode)
- **Tailwind CSS / `@tailwindcss/postcss`:** `4.3.5` (`postcss@8.5.35` / `8.5.23`)
- **Zod:** `4.6.7`
- **ESLint / `eslint-config-next`:** `9.39.5` / `16.5.2` (native flat config)
