import type { IssueSeverity, ValidationIssue } from "@/types/domain";

export const WARNING_CODES = {
  MISSING_CRIME_RECORD: "MISSING_CRIME_RECORD",
  MISSING_CRIME_VALUE: "MISSING_CRIME_VALUE",
  MISSING_POPULATION: "MISSING_POPULATION",
  INVALID_POPULATION: "INVALID_POPULATION",
  INVALID_CRIME_COUNT: "INVALID_CRIME_COUNT",
  DUPLICATE_RECORD: "DUPLICATE_RECORD",
  YEAR_MISMATCH: "YEAR_MISMATCH",
  CATEGORY_MISMATCH: "CATEGORY_MISMATCH",
  DATASET_VERSION_MISMATCH: "DATASET_VERSION_MISMATCH",
  BOUNDARY_VERSION_MISMATCH: "BOUNDARY_VERSION_MISMATCH",
  INCOMPLETE_COVERAGE: "INCOMPLETE_COVERAGE",
  ZERO_BASELINE: "ZERO_BASELINE",
  RANKING_REVERSAL: "RANKING_REVERSAL",
  EQUAL_COMPARISON_METRICS: "EQUAL_COMPARISON_METRICS",
  SAFETY_CONCLUSION_UNSUPPORTED: "SAFETY_CONCLUSION_UNSUPPORTED",
  SYNTHETIC_DATA_ONLY: "SYNTHETIC_DATA_ONLY",
  UNSUPPORTED_AGGREGATION: "UNSUPPORTED_AGGREGATION",
} as const;

export type WarningCode = (typeof WARNING_CODES)[keyof typeof WARNING_CODES];

export interface StructuredValidationIssue extends ValidationIssue {
  code: WarningCode;
  blocking: boolean;
  context?: Record<string, string | number | boolean | null>;
}

export function createValidationIssue(params: {
  code: WarningCode;
  severity: IssueSeverity;
  blocking: boolean;
  recordRef: string;
  messageKey: string;
  description?: string;
  context?: Record<string, string | number | boolean | null>;
}): StructuredValidationIssue {
  return {
    code: params.code,
    severity: params.severity,
    blocking: params.blocking,
    recordRef: params.recordRef,
    messageKey: params.messageKey,
    description: params.description,
    context: params.context,
  };
}
