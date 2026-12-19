# Product Requirements Document (PRD) — MEIPORUL AI (மெய்ப்பொருள் AI)

**Tagline:** Beyond Numbers. Towards Truth.  
**Competition:** ADAPTIX 2026 — Open Innovation Hackathon, Round 2  
**Status:** Phase 1 — Foundation & Architecture  
**Mode:** Demonstration Mode Only (Synthetic Data)

---

## 1. Executive Summary & Problem Statement

MEIPORUL AI is a bilingual (Tamil and English), explainable civic intelligence platform designed to help citizens, researchers, journalists, and policymakers understand, compare, and interpret Tamil Nadu's registered crime statistics responsibly.

### Problems Addressed

1. **Complex government reports:** Raw crime tables are difficult for non-specialists to navigate.
2. **Population differences between districts:** Comparing raw case counts between high-population districts (e.g., Chennai) and smaller districts distorts risk perception.
3. **Misleading raw-count comparisons:** Ranking reversals occur when a district has more registered cases but a lower crime rate per lakh population.
4. **Missing statistical context:** Year-over-year shifts, reporting coverage gaps, and category definitions are rarely surfaced alongside numbers.
5. **Language accessibility barriers:** Civic data tools are predominantly English-only, excluding Tamil-first citizens and local journalists.
6. **Inconsistent reporting periods & incomplete coverage:** Missing or unverified records are often silently treated as zero.
7. **Unsupported conclusions about regional safety:** Registered crime counts reflect reporting and registration activity, not a direct measure of actual safety.

### Core Differentiator

MEIPORUL AI is built to **detect misleading statistical comparisons** through deterministic statistical validation, population normalization, ranking-reversal detection, and evidence-backed claim verification—rather than acting as a generic dashboard or superficial AI wrapper.

---

## 2. Mandatory Demo-Mode & Responsible AI Policy

- **100% Synthetic Data:** All crime and population figures are independently generated using a fixed random seed across all 38 Tamil Nadu districts (2021–2025, 12 non-overlapping categories).
- **No Real PII:** Predefined fictional demo personas only (`Citizen`, `Researcher`, `Journalist`, `Administrator`). No real names, emails, phone numbers, passwords, or government IDs are collected.
- **Simulated External Services:** Email, SMS, push notifications, account registration, and government database connectivity are explicitly simulated and labeled.
- **Prohibited Capabilities:** No facial recognition, individual crime-risk scoring, predictive policing, criminal surveillance, location tracking, or ad trackers.
- **Persistent Demo Disclosure:** Every view displays an unobtrusive synthetic-data indicator and links to the Data Transparency Centre.

---

## 3. Target Personas

| Persona Code | Role | Primary Workflows |
| :--- | :--- | :--- |
| `citizen` | Citizen | Explore district map, check bilingual explanations, validate viral claims |
| `researcher` | Researcher | Analyze multi-year trends, inspect data quality flags, export CSV/PDF reports |
| `journalist` | Journalist | Run side-by-side district comparisons, verify statistical claims, cite methodology |
| `admin` | Administrator | Monitor dataset versions, data completeness, validation issues, AI/cache health (isolated to demo workspace) |

---

## 4. Product Modules (12 Core Modules)

1. **Public Landing Page:** Civic tech introduction, problem statement, interactive misleading-comparison demo, capabilities, responsible AI & transparency, Tamil/English switcher.
2. **Demo Authentication:** One-click fictional persona sign-in, server-generated temporary demo sessions, realistic non-PII login/registration previews.
3. **Intelligence Dashboard:** District coverage, registered case totals, population-adjusted rates, historical trends, category distribution, data completeness.
4. **GIS District Explorer:** Interactive 38-district map (Leaflet + React Leaflet), choropleth raw vs. normalized rate modes, district profile drawer, accessible tabular alternative, licensed/schematic boundary disclosure.
5. **Comparison Lab:** Side-by-side district comparison, independent population context, ranking-reversal warnings, data quality alerts, save & export.
6. **Claim Validator:** Structured + optional natural-language claim evaluation returning `Supported`, `Contradicted`, `Misleading`, `Insufficient evidence`, or `Not verifiable` with calculation evidence.
7. **Explainable AI Assistant:** Server-only Google Gemini adapter with strict allowlisted evidence context, bilingual output, and deterministic fallback when Gemini is unavailable.
8. **Notification Centre:** In-app demo notifications, unread counts, preferences, simulated email/SMS previews and delivery history.
9. **Reports & Saved Workspace:** Saved comparisons/claims, formula-injection-safe CSV export, print-friendly PDF reports with dataset attribution.
10. **Demo Profile & Settings:** Fictional profile view, language/theme/notification preferences, session reset.
11. **Administrator Console:** Isolated demo workspace for dataset versions, data completeness, validation issues, AI/cache metrics, and audit logs.
12. **Data Transparency Centre:** Synthetic methodology, formulas, data quality checks, geographic licensing, government reference citations (NCRB Crime in India 2022, Tamil Nadu Crime Review 2023), privacy & terms.

---

## 5. Non-Functional Requirements

- **Performance:** Target Lighthouse Performance > 90, Accessibility > 95, LCP < 2.5s.
- **Reliability:** Core deterministic analytics and bilingual fallback must operate locally without external API keys (Supabase, Redis, or Gemini).
- **Security:** Strict Zod validation, parameterized queries, CSP & security headers, CSRF protection, RLS, rate limiting, prompt-injection mitigation.
- **Localization:** Complete English (`en`) and Tamil (`ta`) UI, charts, and explanations using `next-intl`, Plus Jakarta Sans, and Noto Sans Tamil.
- **Testability:** Core statistical engine unit test coverage > 90% (Vitest), E2E & accessibility checks (Playwright + axe-core).

---

## 6. Acceptance Criteria (Phase 1–11 Summary)

- All 38 Tamil Nadu districts represented with reproducible seeded synthetic data.
- Zero silent conversion of missing values to `0`.
- Ranking reversals detected and explained deterministically.
- Safety claims explicitly flagged as `Not verifiable` from registered crime counts.
- Production build (`npm run build`), TypeScript (`tsc --noEmit`), and lint (`npm run lint`) pass cleanly at every phase gate.
