import type { ClaimEvaluationInput } from "@/lib/claims/types";

export const CURATED_CLAIM_FIXTURES: Record<
  "supported" | "contradicted" | "misleading" | "insufficient" | "unverifiableSafety",
  ClaimEvaluationInput
> = {
  supported: {
    datasetVersion: "synth-tn-v1.0.0",
    subjectDistrictId: "10000000-0000-4000-8000-000000000003", // Chennai
    comparisonDistrictId: "10000000-0000-4000-8000-000000000012", // Karur
    year: 2024,
    categoryId: "ALL",
    metric: "raw_count",
    operator: "greater_than",
    scope: "statistical",
    omitsPopulationContext: false,
  },
  contradicted: {
    datasetVersion: "synth-tn-v1.0.0",
    subjectDistrictId: "10000000-0000-4000-8000-000000000003", // Chennai
    comparisonDistrictId: "10000000-0000-4000-8000-000000000012", // Karur
    year: 2024,
    categoryId: "ALL",
    metric: "rate_per_lakh",
    operator: "greater_than",
    scope: "statistical",
  },
  misleading: {
    datasetVersion: "synth-tn-v1.0.0",
    subjectDistrictId: "10000000-0000-4000-8000-000000000003", // Chennai
    comparisonDistrictId: "10000000-0000-4000-8000-000000000012", // Karur
    year: 2024,
    categoryId: "ALL",
    metric: "raw_count",
    operator: "greater_than",
    scope: "statistical",
    omitsPopulationContext: true,
  },
  insufficient: {
    datasetVersion: "synth-tn-v1.0.0",
    subjectDistrictId: "10000000-0000-4000-8000-000000000019", // Perambalur (missing 2021 pop)
    year: 2021,
    categoryId: "ALL",
    metric: "rate_per_lakh",
    operator: "greater_than",
    claimedValue: 100,
    scope: "statistical",
  },
  unverifiableSafety: {
    datasetVersion: "synth-tn-v1.0.0",
    subjectDistrictId: "10000000-0000-4000-8000-000000000003",
    comparisonDistrictId: "10000000-0000-4000-8000-000000000012",
    year: 2024,
    categoryId: "ALL",
    metric: "safety",
    operator: "less_than",
    scope: "safety_assessment",
  },
};
