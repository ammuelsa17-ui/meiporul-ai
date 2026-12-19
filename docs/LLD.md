# Low-Level Design (LLD) — MEIPORUL AI

## 1. Domain & Statistical Engines (`src/domain/`)

All domain modules are pure, strongly typed TypeScript with strict `null`/`undefined` handling. Missing values are **never** silently coerced to `0`.

### 1.1 Analytics Engine (`src/domain/analytics/`)

| Function | Responsibility | Key Edge-Case Rules |
| :--- | :--- | :--- |
| `calculateCrimeRate(cases, population)` | Computes rate per 100,000 (`(cases / population) * 100_000`) | Returns `null` + structured warning if `cases === null`, `population === null`, or `population <= 0` |
| `calculateYearOverYearChange(current, previous)` | Computes absolute and percentage YoY change | Handles `previous === 0` (returns `null` percentage with `ZERO_BASE` flag) and missing years |
| `calculateStatewideRate(records, populations)` | Computes `sum(applicableCases) / sum(applicablePopulation) * 100_000` | **Never** averages district rates; deduplicates district population across multiple categories |
| `aggregateByDistrict(records, populations)` | Sums valid case counts per district and attaches normalized rate | Excludes/flags incomplete category coverage explicitly |
| `aggregateByCategory(records, populations)` | Sums valid case counts per category statewide or per district | Preserves single district population denominator |
| `generateHistoricalTrend(records, populations, years)` | Builds ordered multi-year series with completeness metadata | Marks years with missing records rather than interpolating |
| `rankByMetric(items, metric, order)` | Ranks districts by raw count or normalized rate | Excludes districts with `null` metric from numeric rank and lists them separately |
| `calculatePercentageDifference(a, b)` | Computes relative percentage difference `((a - b) / b) * 100` | Guards `b === 0` and missing values |

### 1.2 Data Validation Engine (`src/domain/validation/`)

Detects and emits stable, typed `ValidationIssue` objects (`code`, `severity: 'error' | 'warning'`, `recordRef`, `messageKey`):

- `MISSING_CRIME_RECORD`
- `MISSING_POPULATION`
- `INVALID_POPULATION` (`<= 0` or non-finite)
- `NEGATIVE_CRIME_COUNT`
- `DUPLICATE_RECORD`
- `INCONSISTENT_YEAR`
- `INCOMPATIBLE_CATEGORY`
- `DATASET_VERSION_MISMATCH`
- `BOUNDARY_VERSION_INCONSISTENCY`
- `INCOMPLETE_GEOGRAPHIC_COVERAGE` (`< 38` districts)

### 1.3 Comparison Engine (`src/domain/comparison/`)

Supports:
- District-to-district comparison (raw count vs. rate per lakh)
- Historical & category-filtered comparison
- **Ranking Reversal Detection:** Flags when `District A.cases > District B.cases` AND `District A.ratePerLakh < District B.ratePerLakh` (or vice versa).
- **Validity Assessment:** Evaluates whether both districts share the same `datasetVersion`, `year`, `category`, and complete population records.
- **Safety Disclaimer:** Explicitly prevents equating registered crime counts with actual regional safety.

### 1.4 Claim Validator (`src/domain/claim-validator/`)

Evaluates structured claim inputs (and optional bounded <= 1,000-char natural-language claim extraction):

- **Extracted Parameters:** `districts[]`, `year`, `category`, `metric` (`raw_count` | `rate_per_lakh` | `yoy_change` | `safety`), `claimedRelationship` (`higher` | `lower` | `equal` | `increasing` | `decreasing` | `safer`).
- **Verdict Enum:**
  - `SUPPORTED`
  - `CONTRADICTED`
  - `MISLEADING` (e.g., true in raw counts, false when normalized by population)
  - `INSUFFICIENT_EVIDENCE` (missing records/population or ambiguous input)
  - `NOT_VERIFIABLE` (e.g., claims about "actual safety" from registered-crime synthetic data)
- **Output Contract:** `verdict`, `evidenceCards[]`, `calculations[]`, `missingContextKeys[]`, `limitations[]`, `suggestedInterpretation`, `datasetVersion`.

---

## 2. Repository & Service Contracts (`src/repositories/`, `src/services/`)

```typescript
export interface CrimeDataRepository {
  getDistricts(): Promise<District[]>;
  getCategories(): Promise<CrimeCategory[]>;
  getDatasets(): Promise<DatasetMetadata[]>;
  getPopulationRecords(filter: DataFilter): Promise<PopulationRecord[]>;
  getCrimeStatistics(filter: DataFilter): Promise<CrimeStatisticRecord[]>;
  getDataQualityIssues(datasetId: string): Promise<DataQualityIssue[]>;
}
```

- `SyntheticDataRepository`: Reads deterministic seeded JSON/TS fixtures in-process (zero external dependencies).
- `SupabaseDataRepository`: Executes parameterized queries via Supabase server client with RLS.

---

## 3. API Response Envelope (`src/types/api.ts`)

All `/api/v1/*` endpoints return a uniform envelope:

```typescript
export interface ApiResponse<T> {
  success: boolean;
  data: T | null;
  warnings: ValidationIssue[];
  error?: {
    code: string;
    message: string;
  };
  meta: {
    requestId: string;
    datasetVersion: string;
    isSynthetic: true;
    timestamp: string;
  };
}
```
