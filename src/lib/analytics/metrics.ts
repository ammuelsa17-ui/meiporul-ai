import type {
  DifferenceResult,
  YearOverYearResult,
} from "@/lib/analytics/types";
import {
  createValidationIssue,
  WARNING_CODES,
  type StructuredValidationIssue,
} from "@/lib/validation/warning-codes";

export function calculateAbsoluteDifference(
  valueA: number | null | undefined,
  valueB: number | null | undefined
): number | null {
  if (
    valueA === null ||
    valueA === undefined ||
    valueB === null ||
    valueB === undefined ||
    !Number.isFinite(valueA) ||
    !Number.isFinite(valueB)
  ) {
    return null;
  }
  return valueA - valueB;
}

/**
 * Computes percentage difference relative to baseline B: ((A - B) / B) * 100.
 * Never returns Infinity or NaN; emits ZERO_BASELINE when B === 0.
 */
export function calculatePercentageDifference(
  valueA: number | null | undefined,
  valueB: number | null | undefined,
  recordRef: string = "diff"
): DifferenceResult {
  const warnings: StructuredValidationIssue[] = [];
  const absoluteDifference = calculateAbsoluteDifference(valueA, valueB);

  if (absoluteDifference === null || valueB === null || valueB === undefined) {
    return {
      absoluteDifference: null,
      percentageDifference: null,
      available: false,
      warnings,
    };
  }

  if (valueB === 0) {
    warnings.push(
      createValidationIssue({
        code: WARNING_CODES.ZERO_BASELINE,
        severity: "warning",
        blocking: false,
        recordRef,
        messageKey: "analytics.zeroBaseline",
        description:
          "Baseline value is zero; relative percentage difference is undefined.",
      })
    );
    return {
      absoluteDifference,
      percentageDifference: null,
      available: false,
      warnings,
    };
  }

  return {
    absoluteDifference,
    percentageDifference: (absoluteDifference / valueB) * 100,
    available: true,
    warnings,
  };
}

export function calculateYearOverYearChange(params: {
  previousYear: number;
  currentYear: number;
  previousValue: number | null | undefined;
  currentValue: number | null | undefined;
  recordRef?: string;
}): YearOverYearResult {
  const diff = calculatePercentageDifference(
    params.currentValue,
    params.previousValue,
    params.recordRef ?? `${params.previousYear}-${params.currentYear}`
  );

  return {
    previousYear: params.previousYear,
    currentYear: params.currentYear,
    previousValue: params.previousValue ?? null,
    currentValue: params.currentValue ?? null,
    absoluteChange: diff.absoluteDifference,
    percentageChange: diff.percentageDifference,
    warnings: diff.warnings,
  };
}

export function calculateDataCoverage(
  availableCount: number,
  expectedCount: number
): number {
  if (expectedCount <= 0) return 0;
  return Math.min(1, Math.max(0, availableCount / expectedCount));
}
