# Evidence & Provenance Model — MEIPORUL AI

Location: `src/lib/evidence/`

## 1. Deterministic Evidence Structure

Every statistical output and claim verdict emits an `EvidenceRecord`:
- `evidenceId`: Deterministic `ev_<16-hex>` SHA-256 hash of canonicalized `(datasetVersion, formulaId, sorted districtIds, categoryId, sorted years, metricName, calculationInputs)`.
- `isSynthetic: true`: Always set on synthetic demonstration outputs.
- `sourceRecordIds`: Sorted database/seed record UUIDs used in computation.
- `formulaId`: Versioned formula identifier (e.g., `FORMULA_CRIME_RATE_PER_LAKH_V1`).
- `dataCoverage`: `{ includedCount, expectedCount, isComplete }`.
- `provenanceNote`: Explicitly separates synthetic dataset provenance from external research citations.

## 2. Gemini Integration Contract (Phase 7)

In Phase 7, the server-only Gemini adapter will consume `EvidenceRecord` objects as read-only context and will never compute authoritative statistics independently.
