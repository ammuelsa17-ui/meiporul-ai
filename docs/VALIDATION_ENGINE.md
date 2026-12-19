# Data Validation Engine — MEIPORUL AI

Location: `src/lib/validation/`

## 1. Severity Levels

- **Blocking Errors (`blocking: true, severity: "error"`):** Prevent invalid mathematical comparisons or corrupt aggregations (`INVALID_POPULATION`, `INVALID_CRIME_COUNT`, `DUPLICATE_RECORD`, `DATASET_VERSION_MISMATCH`, `YEAR_MISMATCH`, `CATEGORY_MISMATCH`).
- **Non-Blocking Contextual Warnings (`blocking: false, severity: "warning" | "info"`):** Surface data gaps or statistical caveats without silently coercing values (`MISSING_POPULATION`, `MISSING_CRIME_VALUE`, `MISSING_CRIME_RECORD`, `INCOMPLETE_COVERAGE`, `ZERO_BASELINE`, `RANKING_REVERSAL`, `BOUNDARY_VERSION_MISMATCH`, `SAFETY_CONCLUSION_UNSUPPORTED`, `EQUAL_COMPARISON_METRICS`).

## 2. Missing-Data Semantics

- `null` or `dataStatus = "missing"` is preserved explicitly across validation, aggregation, comparison, and explanation.
- Missing crime counts are **never** silently converted to `0`.
