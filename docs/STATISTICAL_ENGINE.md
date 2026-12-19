# Statistical Analytics Engine — MEIPORUL AI

Location: `src/lib/analytics/`

## 1. Core Formulas

- **Crime Rate per Lakh:**
  $$\text{ratePerLakh} = \frac{\text{registeredCases} \times 100{,}000}{\text{population}}$$
  - Returns `null` (`available: false`) when `registeredCases` or `population` is `null` or invalid (`population <= 0`, negative/non-integer `registeredCases`).
  - Returns `0` (`available: true`) when `registeredCases === 0` and `population > 0`.

- **Population-Weighted Statewide Rate:**
  $$\text{statewideRate} = \frac{\sum_{d \in I} \text{cases}_d \times 100{,}000}{\sum_{d \in I} \text{population}_d}$$
  - Uses a **complete-case aggregation rule**: only districts $d \in I$ with both valid positive population and complete valid category coverage contribute to **both** the numerator and denominator.
  - District population is added **once per district**, never multiplied by the number of categories.
  - Unweighted averages of district rates are never used.

- **Year-over-Year & Percentage Difference:**
  $$\text{pctDiff} = \frac{A - B}{B} \times 100$$
  - When $B = 0$, returns `percentageDifference: null` with `ZERO_BASELINE` warning (never `Infinity` or `NaN`).

## 2. Numerical Precision & Tie-Handling

- All intermediate calculations retain full IEEE-754 double precision; rounding (`roundForPresentation(value, 2)`) occurs only at presentation/explanation time.
- Rate comparisons and ranking-reversal checks (`compareRatesExact`) use `BigInt` exact integer cross-multiplication (`casesA * popB` vs `casesB * popA`) to eliminate floating-point boundary errors.
- `rankByMetric` assigns standard competition ranking (`1, 1, 3`) for ties (`isTied: true`) and places `null` metrics at the end with `rank: null`.
