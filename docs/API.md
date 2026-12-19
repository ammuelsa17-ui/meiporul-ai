# Versioned REST API Specification (`/api/v1/*`) — MEIPORUL AI

All endpoints return the typed `ApiResponse<T>` envelope (`success`, `data`, `warnings`, `error`, `meta: { requestId, datasetVersion, isSynthetic: true, timestamp }`).

- `GET /api/v1/health` — Operational readiness check (`Cache-Control: no-store`) returning `{ status: "ok" | "degraded", mode, datasetVersion, readiness: { datasetReady, repositoryMode, supabaseConfigured, redisConfigured, aiEnabled }, timestamp }` (booleans only; never exposes secrets).
- `GET /api/v1/datasets` — Lists available synthetic dataset metadata.
- `GET /api/v1/districts` — Returns all 38 districts and 12 demonstration crime categories.
- `GET /api/v1/districts/[id]?year=2024&locale=en` — District profile + deterministic `explainCrimeRate` summary.
- `GET /api/v1/overview?year=2024&categoryId=ALL&locale=en` — Statewide weighted overview + category breakdown + evidence.
- `GET /api/v1/trends?districtId=...&categoryId=ALL` — 5-year historical trend (`2021`–`2025`) with YoY changes.
- `GET /api/v1/map?year=2024&categoryId=ALL&locale=en` — 38-district GIS choropleth feature metrics.
- `GET /api/v1/compare?districtA=...&districtB=...&year=2024&yearB=2024&category=ALL&metric=rate&locale=en` — Side-by-side district comparison, ranking reversal detection, 5-year trends for both districts, and bilingual deterministic summary.
- `POST /api/v1/validate-claim` — Bounded (<= 16 KB) strict Zod 4 structured claim validation (or `naturalLanguageClaim` extraction -> deterministic verdict) returning verdict, evidence, and bilingual explanation.
- `POST /api/v1/insights` — Bounded (<= 16 KB, <= 1,000-char question) grounded AI insights pipeline returning `mode` (`gemini_grounded`, `deterministic_fallback`, `cached_validated`, `clarification_required`, `usage_limit_reached`, `ai_unavailable`), `intent`, `explanation`, `evidence`, and `suggestedFollowUps`.
- `GET /api/v1/reports/export?scope=statewide_overview|district_comparison&year=2024&category=ALL&districtA=...&districtB=...&format=json|csv&locale=en|ta` — Generates verified statistical report from `synth-tn-v1.0.0`, returning JSON or formula-injection-safe CSV (`text/csv`, `X-Content-Type-Options: nosniff`).
- `GET /api/v1/workspace/reports` & `POST /api/v1/workspace/reports` — Session-isolated (`private, no-store`, CSRF-checked, `workspace:read`/`workspace:write`) saved report listing and persistence (capped at 25 per session).
- `DELETE /api/v1/workspace/reports/[id]` — Session-isolated (`private, no-store`, CSRF-checked, `workspace:write`) deletion of a saved report owned by the current demo session.
