import { calculatePercentageDifference } from "@/lib/analytics/metrics";
import { calculateCrimeRate } from "@/lib/analytics/rates";
import { detectRankingReversal } from "@/lib/comparison/reversal-detection";
import type {
  DistrictComparisonResult,
  DistrictMetricsSnapshot,
  DistrictSnapshotInput,
} from "@/lib/comparison/types";
import { buildStatisticalEvidence } from "@/lib/evidence/evidence-builder";
import { STANDARD_INTERPRETATION_LIMITATIONS } from "@/lib/evidence/provenance";
import { validateComparisonCompatibility } from "@/lib/validation/compatibility";
import {
  createValidationIssue,
  WARNING_CODES,
  type StructuredValidationIssue,
} from "@/lib/validation/warning-codes";

export function compareDistricts(params: {
  districtA: DistrictSnapshotInput;
  districtB: DistrictSnapshotInput;
}): DistrictComparisonResult {
  const { districtA, districtB } = params;
  const warnings: StructuredValidationIssue[] = [];

  warnings.push(
    ...validateComparisonCompatibility({
      leftDatasetVersion: districtA.datasetVersion,
      rightDatasetVersion: districtB.datasetVersion,
      leftYear: districtA.year,
      rightYear: districtB.year,
      leftCategoryId: districtA.categoryId,
      rightCategoryId: districtB.categoryId,
      leftBoundaryVersion: districtA.boundaryVersion,
      rightBoundaryVersion: districtB.boundaryVersion,
      allowDifferentYears: false,
    })
  );

  const rateA = calculateCrimeRate(
    districtA.registeredCases,
    districtA.population,
    districtA.districtCode
  );
  const rateB = calculateCrimeRate(
    districtB.registeredCases,
    districtB.population,
    districtB.districtCode
  );
  warnings.push(...rateA.warnings, ...rateB.warnings);

  if (!districtA.isCompleteCoverage || !districtB.isCompleteCoverage) {
    warnings.push(
      createValidationIssue({
        code: WARNING_CODES.INCOMPLETE_COVERAGE,
        severity: "warning",
        blocking: false,
        recordRef: `${districtA.districtCode}:${districtB.districtCode}`,
        messageKey: "comparison.incompleteCoverage",
        description:
          "One or both districts have incomplete category coverage; totals reflect available records only.",
      })
    );
  }

  const snapA: DistrictMetricsSnapshot = {
    ...districtA,
    ratePerLakh: rateA.ratePerLakh,
  };
  const snapB: DistrictMetricsSnapshot = {
    ...districtB,
    ratePerLakh: rateB.ratePerLakh,
  };

  const hasBlockingCompatibilityError = warnings.some((w) => w.blocking);

  const rawDiff = hasBlockingCompatibilityError
    ? { absoluteDifference: null, percentageDifference: null, warnings: [] }
    : calculatePercentageDifference(
        snapA.registeredCases,
        snapB.registeredCases,
        `${snapA.districtCode}-vs-${snapB.districtCode}:cases`
      );

  const rateDiff = hasBlockingCompatibilityError
    ? { absoluteDifference: null, percentageDifference: null, warnings: [] }
    : calculatePercentageDifference(
        snapA.ratePerLakh,
        snapB.ratePerLakh,
        `${snapA.districtCode}-vs-${snapB.districtCode}:rate`
      );

  warnings.push(...rawDiff.warnings, ...rateDiff.warnings);

  const reversal = hasBlockingCompatibilityError
    ? {
        reversalDetected: false,
        available: false,
        rawDirection: "unavailable" as const,
        rateDirection: "unavailable" as const,
        reasonCode: "UNAVAILABLE_MISSING_DATA" as const,
      }
    : detectRankingReversal({
        casesA: snapA.registeredCases,
        popA: snapA.population,
        casesB: snapB.registeredCases,
        popB: snapB.population,
      });

  if (reversal.reversalDetected) {
    warnings.push(
      createValidationIssue({
        code: WARNING_CODES.RANKING_REVERSAL,
        severity: "warning",
        blocking: false,
        recordRef: `${snapA.districtCode}:${snapB.districtCode}`,
        messageKey: "comparison.rankingReversal",
        description:
          "Raw case counts and population-normalized rates rank these districts in opposite order.",
      })
    );
  } else if (
    reversal.reasonCode === "NO_REVERSAL_EQUAL_COUNTS" ||
    reversal.reasonCode === "NO_REVERSAL_EQUAL_RATES"
  ) {
    warnings.push(
      createValidationIssue({
        code: WARNING_CODES.EQUAL_COMPARISON_METRICS,
        severity: "info",
        blocking: false,
        recordRef: `${snapA.districtCode}:${snapB.districtCode}`,
        messageKey: "comparison.equalMetrics",
      })
    );
  }

  const evidenceA = buildStatisticalEvidence({
    datasetVersion: snapA.datasetVersion,
    districtIds: [snapA.districtId],
    categoryId: snapA.categoryId,
    years: [snapA.year],
    sourceRecordIds: snapA.sourceRecordIds,
    metricName: "rate_per_lakh",
    metricValue: snapA.ratePerLakh,
    unit: "per_100k_population",
    formulaId: "FORMULA_CRIME_RATE_PER_LAKH_V1",
    calculationInputs: {
      registeredCases: snapA.registeredCases,
      population: snapA.population,
    },
    dataCoverage: {
      includedCount: snapA.isCompleteCoverage ? 1 : 0,
      expectedCount: 1,
      isComplete: snapA.isCompleteCoverage,
    },
    warnings: rateA.warnings,
  });

  const evidenceB = buildStatisticalEvidence({
    datasetVersion: snapB.datasetVersion,
    districtIds: [snapB.districtId],
    categoryId: snapB.categoryId,
    years: [snapB.year],
    sourceRecordIds: snapB.sourceRecordIds,
    metricName: "rate_per_lakh",
    metricValue: snapB.ratePerLakh,
    unit: "per_100k_population",
    formulaId: "FORMULA_CRIME_RATE_PER_LAKH_V1",
    calculationInputs: {
      registeredCases: snapB.registeredCases,
      population: snapB.population,
    },
    dataCoverage: {
      includedCount: snapB.isCompleteCoverage ? 1 : 0,
      expectedCount: 1,
      isComplete: snapB.isCompleteCoverage,
    },
    warnings: rateB.warnings,
  });

  return {
    datasetVersion: snapA.datasetVersion,
    isSynthetic: true,
    validForComparison: !hasBlockingCompatibilityError,
    districtA: snapA,
    districtB: snapB,
    rawCountDifference: rawDiff.absoluteDifference,
    rawCountPercentDifference: rawDiff.percentageDifference,
    rateDifference: rateDiff.absoluteDifference,
    ratePercentDifference: rateDiff.percentageDifference,
    reversal,
    warnings,
    evidence: [evidenceA, evidenceB],
    limitations: [...STANDARD_INTERPRETATION_LIMITATIONS],
  };
}
