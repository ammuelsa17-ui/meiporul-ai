# High-Level Design (HLD) — MEIPORUL AI

## 1. Architectural Pattern

MEIPORUL AI is implemented as a **Modular Monolith** built on Next.js App Router, enforcing strict separation between presentation, API gateway, application services, deterministic domain engines, data access repositories, and external adapters.

```mermaid
flowchart TB
    UI["1. Presentation Layer (Next.js App Router, React, Tailwind, Recharts, Leaflet)"]
    API["2. API & Security Gateway (Route Handlers, Zod, Rate Limiter, CSRF, AuthZ)"]
    APP["3. Application Services (Overview, Compare, Claim, Insights, Demo Session, Admin)"]
    DOM["4. Domain & Statistical Engines (Analytics, Validation, Comparison, Claim Validator)"]
    DAL["5. Data Access Layer (Repository Interfaces)"]
    PG["PostgreSQL (Supabase) + RLS"]
    SYN["Bundled Synthetic Seed Repository (Local Fallback)"]
    EXT["6. External Adapters (Gemini AI, Upstash Redis, Simulated Notifications)"]

    UI --> API
    API --> APP
    APP --> DOM
    APP --> DAL
    DAL --> PG
    DAL --> SYN
    APP --> EXT
```

---

## 2. Core Request Flow

Every analytical and AI-assisted request follows a deterministic-first pipeline:

```mermaid
sequenceDiagram
    participant U as User Interface
    participant G as API Gateway (Zod + Rate Limit)
    participant S as Application Service
    participant R as Repository (PG / Synthetic)
    participant V as Validation & Analytics Engine
    participant AI as Gemini Adapter (Optional)

    U->>G: HTTP Request (en/ta)
    G->>G: Validate schema, check session & rate limit
    G->>S: Dispatch typed command/query
    S->>R: Fetch allowlisted district/population/crime data
    R-->>S: Raw records + dataset metadata
    S->>V: Validate completeness & compute deterministic metrics
    V-->>S: Verified numbers + warnings + verdicts
    alt AI Explanation Requested & Available
        S->>AI: Send structured verified evidence context only
        AI-->>S: Structured bilingual explanation
        S->>S: Validate AI output against authoritative numbers
    else Gemini Unavailable / Rate Limited / Invalid
        S->>S: Generate deterministic bilingual explanation
    end
    S-->>U: Typed JSON response (data, warnings, metadata, requestId)
```

---

## 3. Layer Responsibilities

1. **Presentation Layer (`src/app`, `src/components`)**
   - Bilingual UI (`next-intl`), responsive layouts, accessible charts (Recharts) and maps (Leaflet), theme support, and persistent demo-mode disclosure.
   - Zero business logic or statistical formulas in React components.
2. **API & Security Gateway (`src/app/api/v1/...`)**
   - Versioned REST endpoints (`/api/v1/*`), Zod request validation, security headers, request size limits, rate limiting, and session/role enforcement.
3. **Application Services (`src/services`)**
   - Orchestrates data retrieval, domain computation, caching, audit logging, and optional AI narration.
4. **Domain & Statistical Engines (`src/domain`)**
   - Pure TypeScript modules (`analytics`, `validation`, `comparison`, `claim-validator`) with zero framework or database dependencies.
5. **Data Access Layer (`src/repositories`)**
   - Repository interfaces supporting both **Supabase PostgreSQL** and **Bundled Synthetic Data** so the app runs seamlessly in local demo mode without external credentials.
6. **External Integration Adapters (`src/adapters`)**
   - Server-only Google Gemini adapter, Upstash Redis cache/rate-limit adapter (with in-memory fallback), and simulated notification/delivery adapters.
7. **Infrastructure & Monitoring (`src/lib/env.ts`, `src/lib/logger.ts`, `.github/workflows`)**
   - Environment validation, structured operational logging (without raw personal queries), CI/CD checks, and health endpoints.

---

## 4. Resilience & Graceful Degradation

| Dependency | Normal Mode | Degraded / Local Demo Mode |
| :--- | :--- | :--- |
| **PostgreSQL (Supabase)** | Parameterized queries with RLS | Bundled deterministic synthetic dataset repository |
| **Upstash Redis** | Distributed rate limiting & AI response caching | In-memory bounded rate limiter / safe AI disablement in public prod if unconfigured |
| **Google Gemini API** | Grounded bilingual explanations from verified evidence | Deterministic bilingual template explanations |
| **GeoJSON Boundaries** | Verified licensed TN 38-district boundaries | Clearly labeled schematic fallback with boundary-version disclosure |
