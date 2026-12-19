# Synthetic Dataset Specification — MEIPORUL AI

> **Mandatory Disclosure:** All population and crime figures in `synth-tn-v1.0.0` are **100% independently generated synthetic data** produced by a deterministic PRNG (`Mulberry32` seeded with `MEIPORUL-AI-2026-SEED-V1`). They do **not** represent actual district crime figures or actual regional safety.

---

## 1. Coverage & Volume

- **Districts:** 38 Tamil Nadu districts (`TN-INT-01` through `TN-INT-38` — internally generated codes, not government-issued codes).
- **Years:** 5 demonstration years (`2021`–`2025`).
- **Crime Categories:** 12 mutually exclusive demonstration categories (`CAT_MURDER` through `CAT_OTHER`).
- **Population Records:** `190` rows (`38 × 5`), including `1` explicit missing record (`TN-INT-19`, `2021`).
- **Crime Statistic Records:** `2,280` rows (`38 × 5 × 12`), including `1` explicit missing record (`TN-INT-01`, `CAT_CYBERCRIME`, `2021`) and `1+` valid zero-count records (`TN-INT-18`, `CAT_KIDNAPPING`, `2023`).
- **Data Quality Issues:** `2` automatically logged issues corresponding to the missing records.

---

## 2. Missing-Data Semantics

- Missing values are stored as `NULL` (SQL) / `null` (TypeScript/JSON) with `data_status = 'missing'`.
- Missing crime counts are **never** silently converted to `0`.
- Valid zero-count records store `0` with `data_status = 'valid'`.
- Database `CHECK` constraints enforce `(data_status = 'valid' AND value IS NOT NULL)` vs `(data_status <> 'valid' AND value IS NULL)`.

---

## 3. Classification Rules (12 Mutually Exclusive Demo Categories)

These categories are simplified demonstration groupings and are **not** an authoritative reproduction of NCRB or statutory IPC/BNS classifications:

- **General Theft (`CAT_THEFT`)** explicitly excludes Motor Vehicle Theft (`CAT_MV_THEFT`), Burglary (`CAT_BURGLARY`), and Robbery (`CAT_ROBBERY`).
- **Cheating & Financial Fraud (`CAT_FRAUD`)** explicitly excludes cyber-enabled financial fraud, which is classified under **Cybercrime (`CAT_CYBERCRIME`)**.
- **Other Registered Offences (`CAT_OTHER`)** is strictly residual and excludes categories 1–11.

---

## 4. Reproducible Seed Generation

Both [synthetic-dataset.json](file:///Volumes/Disk%20D/menporul%20ai/src/data/generated/synthetic-dataset.json) and [0001_synthetic_seed.sql](file:///Volumes/Disk%20D/menporul%20ai/supabase/seed/0001_synthetic_seed.sql) are generated from a single source of truth ([seed-generator.ts](file:///Volumes/Disk%20D/menporul%20ai/src/data/seed-generator.ts)):

```bash
npm run db:generate-seed
npm run db:validate-seed
```

---

## 5. Curated Statistical Test Fixtures

Isolated in [test-fixtures.ts](file:///Volumes/Disk%20D/menporul%20ai/src/data/test-fixtures.ts) (separate from database seeds):
- **Scenario A (Ranking Reversal):** District A (`4,000,000` pop, `12,000` cases = `300/lakh`) vs District B (`1,000,000` pop, `6,000` cases = `600/lakh`).
- **Scenario B (Missing Population):** Cases exist, `population: null` -> normalized rate unavailable.
- **Scenario C (Zero Registered Cases):** `0` cases, positive population -> valid rate of `0`.
- **Scenario D (Missing Crime Record):** `registeredCases: null` -> incomplete coverage warning.
- **Scenario E (Mismatched Years):** `2023` vs `2024` -> comparison compatibility warning.
- **Scenario F (Historical Normalization):** Cases rise (`2,000` -> `2,200`) while rate drops (`200` -> `176/lakh`).
