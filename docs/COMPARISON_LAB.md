# Comparison Lab — MEIPORUL AI

Location: `src/app/[locale]/compare/page.tsx`, `src/components/compare/`

## Features
- **Side-by-Side Workbench:** Compares any two Tamil Nadu districts (`District A` vs `District B`), reporting years (`2021`–`2025`), crime categories (`ALL` or any of the 12 demo categories), and metrics (`rate` | `cases`), synchronized with URL query parameters.
- **Ranking Reversal Detection:** Uses `BigInt` cross-multiplication (`compareRatesExact`) to detect when one district has higher registered cases while the other has a higher population-adjusted rate per lakh.
- **Calculation & Methodology Inspector:** Exposes unrounded rates, absolute/percentage differences, reversal reason codes, and `EvidenceInspector` provenance.
- **Educational Demonstration Scenarios:** One-click curated fixtures (`Ranking Reversal`, `Equal Normalized Rates`, `Zero Registered Cases`, `Missing Population`, `Incompatible Years`) clearly separated from dataset-backed district comparisons.
