# Claim Validator Engine — MEIPORUL AI

Location: `src/lib/claims/`

## 1. Verdict Decision Flow

```mermaid
flowchart TD
    IN["Structured Claim Input (Zod 4 Validated)"] --> S{"Scope = safety_assessment or predictive_risk?"}
    S -- Yes --> NV["NOT_VERIFIABLE + SAFETY_CONCLUSION_UNSUPPORTED"]
    S -- No --> M{"Required data or baseline missing?"}
    M -- Yes --> IE["INSUFFICIENT_EVIDENCE"]
    M -- No --> OP{"Matches observed data under operator?"}
    OP -- No --> CON["CONTRADICTED"]
    OP -- Yes --> REV{"metric = raw_count AND omitsPopulationContext AND reversal?"}
    REV -- Yes --> MIS["MISLEADING + RANKING_REVERSAL"]
    REV -- No --> SUP["SUPPORTED (with RANKING_REVERSAL warning if applicable)"]
```

## 2. Verdict Definitions

- `SUPPORTED`: Agrees with the synthetic demonstration dataset. Factually accurate raw-count claims remain `SUPPORTED` (with a `RANKING_REVERSAL` warning) unless population context is explicitly omitted.
- `CONTRADICTED`: Directly contradicted by valid demonstration data.
- `MISLEADING`: Technically accurate raw-count statement whose stated interpretation omits population normalization when a ranking reversal exists.
- `INSUFFICIENT_EVIDENCE`: Missing population, missing crime records, or missing comparison baseline.
- `NOT_VERIFIABLE`: Claims about actual regional safety or future criminal risk.
