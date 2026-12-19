import { compareRatesExact } from "@/lib/analytics/rates";
import type {
  ComparisonDirection,
  ReversalDetectionResult,
} from "@/lib/comparison/types";

export function detectRankingReversal(params: {
  casesA: number | null;
  popA: number | null;
  casesB: number | null;
  popB: number | null;
}): ReversalDetectionResult {
  const { casesA, popA, casesB, popB } = params;

  if (
    casesA === null ||
    casesB === null ||
    popA === null ||
    popB === null ||
    casesA < 0 ||
    casesB < 0 ||
    popA <= 0 ||
    popB <= 0 ||
    !Number.isFinite(casesA) ||
    !Number.isFinite(casesB) ||
    !Number.isFinite(popA) ||
    !Number.isFinite(popB)
  ) {
    return {
      reversalDetected: false,
      available: false,
      rawDirection: "unavailable",
      rateDirection: "unavailable",
      reasonCode: "UNAVAILABLE_MISSING_DATA",
    };
  }

  const rawDirection: ComparisonDirection =
    casesA > casesB ? "higher" : casesA < casesB ? "lower" : "equal";

  const rateCmp = compareRatesExact(casesA, popA, casesB, popB);
  const rateDirection: ComparisonDirection =
    rateCmp > 0 ? "higher" : rateCmp < 0 ? "lower" : "equal";

  if (rawDirection === "higher" && rateDirection === "lower") {
    return {
      reversalDetected: true,
      available: true,
      rawDirection,
      rateDirection,
      reasonCode: "REVERSAL_A_HIGHER_COUNT_LOWER_RATE",
    };
  }

  if (rawDirection === "lower" && rateDirection === "higher") {
    return {
      reversalDetected: true,
      available: true,
      rawDirection,
      rateDirection,
      reasonCode: "REVERSAL_B_HIGHER_COUNT_LOWER_RATE",
    };
  }

  if (rawDirection === "equal" && rateDirection !== "equal") {
    return {
      reversalDetected: false,
      available: true,
      rawDirection,
      rateDirection,
      reasonCode: "NO_REVERSAL_EQUAL_COUNTS",
    };
  }

  if (rateDirection === "equal") {
    return {
      reversalDetected: false,
      available: true,
      rawDirection,
      rateDirection,
      reasonCode: "NO_REVERSAL_EQUAL_RATES",
    };
  }

  return {
    reversalDetected: false,
    available: true,
    rawDirection,
    rateDirection,
    reasonCode: "NO_REVERSAL_CONSISTENT_DIRECTION",
  };
}
