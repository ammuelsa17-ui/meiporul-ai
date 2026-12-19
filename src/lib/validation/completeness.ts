import {
  createValidationIssue,
  WARNING_CODES,
  type StructuredValidationIssue,
} from "@/lib/validation/warning-codes";

export interface CoverageReport {
  includedCount: number;
  expectedCount: number;
  coverageRatio: number;
  isComplete: boolean;
  issues: StructuredValidationIssue[];
}

export function assessDistrictCoverage(
  includedDistrictIds: readonly string[],
  expectedDistrictCount: number = 38,
  contextRef: string = "statewide"
): CoverageReport {
  const uniqueIncluded = new Set(includedDistrictIds).size;
  const coverageRatio =
    expectedDistrictCount > 0 ? uniqueIncluded / expectedDistrictCount : 0;
  const isComplete = uniqueIncluded >= expectedDistrictCount;

  const issues: StructuredValidationIssue[] = [];
  if (!isComplete) {
    issues.push(
      createValidationIssue({
        code: WARNING_CODES.INCOMPLETE_COVERAGE,
        severity: "warning",
        blocking: false,
        recordRef: contextRef,
        messageKey: "validation.incompleteCoverage",
        description: `Only ${uniqueIncluded} of ${expectedDistrictCount} districts have complete valid data.`,
        context: {
          includedDistricts: uniqueIncluded,
          expectedDistricts: expectedDistrictCount,
        },
      })
    );
  }

  return {
    includedCount: uniqueIncluded,
    expectedCount: expectedDistrictCount,
    coverageRatio,
    isComplete,
    issues,
  };
}
