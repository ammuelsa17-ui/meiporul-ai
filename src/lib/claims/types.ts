import type { EvidenceRecord } from "@/lib/evidence/evidence-types";
import type { StructuredValidationIssue } from "@/lib/validation/warning-codes";

export type ClaimVerdict =
  | "SUPPORTED"
  | "CONTRADICTED"
  | "MISLEADING"
  | "INSUFFICIENT_EVIDENCE"
  | "NOT_VERIFIABLE";

export type ClaimMetric = "raw_count" | "rate_per_lakh" | "safety";

export type ClaimOperator =
  | "greater_than"
  | "less_than"
  | "equal_to"
  | "at_least"
  | "at_most"
  | "percentage_difference"
  | "multiplicative"
  | "historical_increase"
  | "historical_decrease";

export type ClaimScope =
  | "statistical"
  | "safety_assessment"
  | "predictive_risk";

export interface ClaimEvaluationInput {
  datasetVersion: string;
  subjectDistrictId: string;
  comparisonDistrictId?: string;
  year: number;
  comparisonYear?: number;
  categoryId: string | "ALL";
  metric: ClaimMetric;
  operator: ClaimOperator;
  claimedValue?: number;
  multiplier?: number;
  scope: ClaimScope;
  omitsPopulationContext?: boolean;
}

export interface ClaimValidationResult {
  verdict: ClaimVerdict;
  datasetVersion: string;
  isSynthetic: true;
  input: ClaimEvaluationInput;
  subjectValue: number | null;
  comparisonValue: number | null;
  subjectRatePerLakh: number | null;
  comparisonRatePerLakh: number | null;
  reversalDetected: boolean;
  warnings: StructuredValidationIssue[];
  evidence: EvidenceRecord[];
  limitations: string[];
  reasonCode: string;
}
