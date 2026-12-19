# Data Access Layer Architecture — MEIPORUL AI

## 1. Dual-Mode Repository Pattern

MEIPORUL AI supports two data access modes selected explicitly via `DATA_REPOSITORY_MODE` in [env.ts](file:///Volumes/Disk%20D/menporul%20ai/src/lib/env.ts):

1. **`synthetic` (Default for Local Demo Mode):** Uses `SyntheticStatisticsRepository` backed by the bundled deterministic dataset ([synthetic-dataset.json](file:///Volumes/Disk%20D/menporul%20ai/src/data/generated/synthetic-dataset.json)) and `SyntheticDemoWorkspaceRepository` for in-memory session-scoped workspace storage. Requires zero external credentials.
2. **`supabase` (Deployed PostgreSQL Mode):** Uses `SupabaseStatisticsRepository` ([supabase-repository.ts](file:///Volumes/Disk%20D/menporul%20ai/src/lib/database/supabase-repository.ts)) with parameterized PostgREST queries via `@supabase/supabase-js` on the server.

## 2. Explicit Error Handling (No Silent Fallback)

When `DATA_REPOSITORY_MODE=supabase` is configured:
- Missing credentials throw `DatabaseRepositoryError("CONFIGURATION_ERROR", ..., 500)`.
- Failed PostgreSQL queries throw `DatabaseRepositoryError("QUERY_FAILED", ..., 502)`.
- Failed Supabase queries are **never** silently replaced with synthetic data.

## 3. Modules (`src/lib/database/`)

- `contracts.ts` — `CrimeStatisticsRepository` and `DemoWorkspaceRepository` interfaces.
- `errors.ts` — `DatabaseRepositoryError` with typed error codes.
- `mappers.ts` — PostgreSQL snake_case row to TypeScript camelCase domain mappers.
- `synthetic-repository.ts` — Bundled synthetic statistics & session-isolated workspace store.
- `supabase-repository.ts` — Parameterized Supabase PostgreSQL adapter.
- `factory.ts` — Environment-validated repository factory.
