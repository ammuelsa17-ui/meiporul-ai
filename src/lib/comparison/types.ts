import type { EvidenceRecord } from "@/lib/evidence/evidence-types";
import type { StructuredValidationIssue } from "@/lib/validation/warning-codes";

export type ComparisonDirection = "higher" | "lower" | "equal" | "unavailable";

export interface DistrictSnapshotInput {
  districtId: string;
  districtCode: string;
  nameEn: string;
  nameTa: string;
  boundaryVersion: string;
  datasetVersion: string;
  year: number;
  categoryId: string | "ALL";
  registeredCases: number | null;
  population: number | null;
  sourceRecordIds: string[];
  isCompleteCoverage: boolean;
}

export interface DistrictMetricsSnapshot extends DistrictSnapshotInput {
  ratePerLakh: number | null;
}

export interface ReversalDetectionResult {
  reversalDetected: boolean;
  available: boolean;
  rawDirection: ComparisonDirection;
  rateDirection: ComparisonDirection;
  reasonCode:
    | "REVERSAL_A_HIGHER_COUNT_LOWER_RATE"
    | "REVERSAL_B_HIGHER_COUNT_LOWER_RATE"
    | "NO_REVERSAL_CONSISTENT_DIRECTION"
    | "NO_REVERSAL_EQUAL_COUNTS"
    | "NO_REVERSAL_EQUAL_RATES"
    | "UNAVAILABLE_MISSING_DATA";
}

export interface DistrictComparisonResult {
  datasetVersion: string;
  isSynthetic: true;
  validForComparison: boolean;
  districtA: DistrictMetricsSnapshot;
  districtB: DistrictMetricsSnapshot;
  rawCountDifference: number | null;
  rawCountPercentDifference: number | null;
  rateDifference: number | null;
  ratePercentDifference: number | null;
  reversal: ReversalDetectionResult;
  warnings: StructuredValidationIssue[];
  evidence: EvidenceRecord[];
  limitations: string[];
}
