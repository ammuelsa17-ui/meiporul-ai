import {
  createValidationIssue,
  WARNING_CODES,
  type StructuredValidationIssue,
} from "@/lib/validation/warning-codes";

export interface CompatibilityInput {
  leftDatasetVersion: string;
  rightDatasetVersion: string;
  leftYear: number;
  rightYear: number;
  leftCategoryId?: string | null;
  rightCategoryId?: string | null;
  leftBoundaryVersion?: string;
  rightBoundaryVersion?: string;
  allowDifferentYears?: boolean;
}

export function validateComparisonCompatibility(
  input: CompatibilityInput
): StructuredValidationIssue[] {
  const issues: StructuredValidationIssue[] = [];

  if (input.leftDatasetVersion !== input.rightDatasetVersion) {
    issues.push(
      createValidationIssue({
        code: WARNING_CODES.DATASET_VERSION_MISMATCH,
        severity: "error",
        blocking: true,
        recordRef: `${input.leftDatasetVersion} vs ${input.rightDatasetVersion}`,
        messageKey: "validation.datasetVersionMismatch",
        description: "Cannot compare records from different dataset versions.",
        context: {
          leftDatasetVersion: input.leftDatasetVersion,
          rightDatasetVersion: input.rightDatasetVersion,
        },
      })
    );
  }

  if (!input.allowDifferentYears && input.leftYear !== input.rightYear) {
    issues.push(
      createValidationIssue({
        code: WARNING_CODES.YEAR_MISMATCH,
        severity: "error",
        blocking: true,
        recordRef: `${input.leftYear} vs ${input.rightYear}`,
        messageKey: "validation.yearMismatch",
        description: "Same-period district comparison requires matching reporting years.",
        context: {
          leftYear: input.leftYear,
          rightYear: input.rightYear,
        },
      })
    );
  }

  if (
    input.leftCategoryId !== undefined &&
    input.rightCategoryId !== undefined &&
    input.leftCategoryId !== input.rightCategoryId
  ) {
    issues.push(
      createValidationIssue({
        code: WARNING_CODES.CATEGORY_MISMATCH,
        severity: "error",
        blocking: true,
        recordRef: `${input.leftCategoryId ?? "ALL"} vs ${input.rightCategoryId ?? "ALL"}`,
        messageKey: "validation.categoryMismatch",
        description: "Cannot compare incompatible crime categories directly.",
      })
    );
  }

  if (
    input.leftBoundaryVersion &&
    input.rightBoundaryVersion &&
    input.leftBoundaryVersion !== input.rightBoundaryVersion
  ) {
    issues.push(
      createValidationIssue({
        code: WARNING_CODES.BOUNDARY_VERSION_MISMATCH,
        severity: "warning",
        blocking: false,
        recordRef: `${input.leftBoundaryVersion} vs ${input.rightBoundaryVersion}`,
        messageKey: "validation.boundaryVersionMismatch",
        description: "District geographic boundary versions differ.",
      })
    );
  }

  return issues;
}
