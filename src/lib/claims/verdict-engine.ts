import type { ClaimOperator, ClaimScope, ClaimVerdict } from "@/lib/claims/types";
import { detectRankingReversal } from "@/lib/comparison/reversal-detection";
import {
  createValidationIssue,
  WARNING_CODES,
  type StructuredValidationIssue,
} from "@/lib/validation/warning-codes";

export interface VerdictEvaluationParams {
  scope: ClaimScope;
  metric: "raw_count" | "rate_per_lakh" | "safety";
  operator: ClaimOperator;
  subjectCases: number | null;
  subjectPopulation: number | null;
  subjectRate: number | null;
  comparisonCases: number | null;
  comparisonPopulation: number | null;
  comparisonRate: number | null;
  claimedValue?: number;
  multiplier?: number;
  omitsPopulationContext?: boolean;
  hasMissingData: boolean;
}

export interface VerdictDecision {
  verdict: ClaimVerdict;
  reversalDetected: boolean;
  reasonCode: string;
  warnings: StructuredValidationIssue[];
}

function evaluateOperator(params: {
  operator: ClaimOperator;
  left: number;
  right: number | null;
  claimedValue?: number;
  multiplier?: number;
}): boolean | null {
  const target = params.right ?? params.claimedValue ?? null;

  switch (params.operator) {
    case "greater_than":
    case "historical_increase":
      return target === null ? null : params.left > target;
    case "less_than":
    case "historical_decrease":
      return target === null ? null : params.left < target;
    case "equal_to":
      return target === null ? null : Math.abs(params.left - target) < 1e-9;
    case "at_least":
      return target === null ? null : params.left >= target;
    case "at_most":
      return target === null ? null : params.left <= target;
    case "multiplicative":
      if (params.right === null || params.multiplier === undefined || params.right === 0) {
        return null;
      }
      return params.left >= params.right * params.multiplier;
    case "percentage_difference":
      if (params.right === null || params.claimedValue === undefined || params.right === 0) {
        return null;
      }
      return (
        Math.abs(((params.left - params.right) / params.right) * 100 - params.claimedValue) <= 1
      );
  }
}

export function evaluateClaimVerdict(
  params: VerdictEvaluationParams
): VerdictDecision {
  const warnings: StructuredValidationIssue[] = [];

  if (
    params.scope === "safety_assessment" ||
    params.scope === "predictive_risk" ||
    params.metric === "safety"
  ) {
    warnings.push(
      createValidationIssue({
        code: WARNING_CODES.SAFETY_CONCLUSION_UNSUPPORTED,
        severity: "warning",
        blocking: false,
        recordRef: "claim-scope",
        messageKey: "claims.safetyUnverifiable",
        description:
          "Synthetic registered crime statistics cannot establish actual regional safety or future risk.",
      })
    );
    return {
      verdict: "NOT_VERIFIABLE",
      reversalDetected: false,
      reasonCode: "SAFETY_OR_PREDICTIVE_CLAIM_NOT_VERIFIABLE",
      warnings,
    };
  }

  const subjectValue =
    params.metric === "raw_count" ? params.subjectCases : params.subjectRate;
  const comparisonValue =
    params.metric === "raw_count"
      ? params.comparisonCases
      : params.comparisonRate;

  if (params.hasMissingData || subjectValue === null) {
    return {
      verdict: "INSUFFICIENT_EVIDENCE",
      reversalDetected: false,
      reasonCode: "MISSING_REQUIRED_STATISTICAL_DATA",
      warnings,
    };
  }

  const reversal = detectRankingReversal({
    casesA: params.subjectCases,
    popA: params.subjectPopulation,
    casesB: params.comparisonCases,
    popB: params.comparisonPopulation,
  });

  if (reversal.reversalDetected) {
    warnings.push(
      createValidationIssue({
        code: WARNING_CODES.RANKING_REVERSAL,
        severity: "warning",
        blocking: false,
        recordRef: "claim-comparison",
        messageKey: "claims.rankingReversalContext",
        description:
          "Raw counts and population-normalized rates point in opposite directions.",
      })
    );
  }

  const matches = evaluateOperator({
    operator: params.operator,
    left: subjectValue,
    right: comparisonValue,
    claimedValue: params.claimedValue,
    multiplier: params.multiplier,
  });

  if (matches === null) {
    return {
      verdict: "INSUFFICIENT_EVIDENCE",
      reversalDetected: reversal.reversalDetected,
      reasonCode: "MISSING_COMPARISON_BASELINE",
      warnings,
    };
  }

  if (!matches) {
    return {
      verdict: "CONTRADICTED",
      reversalDetected: reversal.reversalDetected,
      reasonCode: "DATA_CONTRADICTS_CLAIM",
      warnings,
    };
  }

  // Technically true raw-count claim that explicitly omits population context when a reversal exists -> MISLEADING
  if (
    params.metric === "raw_count" &&
    params.omitsPopulationContext === true &&
    reversal.reversalDetected
  ) {
    return {
      verdict: "MISLEADING",
      reversalDetected: true,
      reasonCode: "RAW_COUNT_OMITS_POPULATION_REVERSAL",
      warnings,
    };
  }

  // Factually correct statement (even if a ranking reversal exists when not omitting context) -> SUPPORTED
  return {
    verdict: "SUPPORTED",
    reversalDetected: reversal.reversalDetected,
    reasonCode: "STATISTICAL_CLAIM_SUPPORTED",
    warnings,
  };
}
