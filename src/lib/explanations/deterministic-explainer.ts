import type { Locale } from "@/types/domain";
import { roundForPresentation } from "@/lib/analytics/rates";
import type { ClaimValidationResult } from "@/lib/claims/types";
import type { DistrictComparisonResult } from "@/lib/comparison/types";
import { EN_TEMPLATES } from "@/lib/explanations/en";
import { TA_TEMPLATES } from "@/lib/explanations/ta";

export interface DeterministicExplanation {
  locale: Locale;
  summary: string;
  disclaimer: string;
}

function fmt(value: number | null): string {
  const rounded = roundForPresentation(value, 2);
  return rounded === null ? "N/A" : rounded.toFixed(2);
}

export function explainCrimeRate(params: {
  locale: Locale;
  districtName: string;
  registeredCases: number | null;
  population: number | null;
  ratePerLakh: number | null;
}): DeterministicExplanation {
  const t = params.locale === "ta" ? TA_TEMPLATES : EN_TEMPLATES;
  if (
    params.registeredCases === null ||
    params.population === null ||
    params.ratePerLakh === null
  ) {
    return {
      locale: params.locale,
      summary: t.rateUnavailableMissingData(params.districtName),
      disclaimer: t.syntheticDisclaimer,
    };
  }
  return {
    locale: params.locale,
    summary: t.rateAvailable(
      params.districtName,
      params.registeredCases,
      params.population,
      fmt(params.ratePerLakh)
    ),
    disclaimer: t.syntheticDisclaimer,
  };
}

export function explainDistrictComparison(
  locale: Locale,
  result: DistrictComparisonResult
): DeterministicExplanation {
  const t = locale === "ta" ? TA_TEMPLATES : EN_TEMPLATES;
  const nameA = locale === "ta" ? result.districtA.nameTa : result.districtA.nameEn;
  const nameB = locale === "ta" ? result.districtB.nameTa : result.districtB.nameEn;

  if (!result.validForComparison) {
    return {
      locale,
      summary: t.comparisonIncompatible,
      disclaimer: t.syntheticDisclaimer,
    };
  }

  if (
    !result.reversal.available ||
    result.districtA.registeredCases === null ||
    result.districtB.registeredCases === null ||
    result.districtA.ratePerLakh === null ||
    result.districtB.ratePerLakh === null
  ) {
    return {
      locale,
      summary: t.rateUnavailableMissingData(`${nameA} / ${nameB}`),
      disclaimer: t.syntheticDisclaimer,
    };
  }

  if (result.reversal.reversalDetected) {
    const aHasMoreCases =
      result.districtA.registeredCases > result.districtB.registeredCases;
    const higherCountName = aHasMoreCases ? nameA : nameB;
    const higherCount = aHasMoreCases
      ? result.districtA.registeredCases
      : result.districtB.registeredCases;
    const higherRateName = aHasMoreCases ? nameB : nameA;
    const higherRate = aHasMoreCases
      ? fmt(result.districtB.ratePerLakh)
      : fmt(result.districtA.ratePerLakh);
    const lowerRate = aHasMoreCases
      ? fmt(result.districtA.ratePerLakh)
      : fmt(result.districtB.ratePerLakh);

    return {
      locale,
      summary: t.comparisonReversal(
        higherCountName,
        higherCount,
        higherRateName,
        higherRate,
        nameA === higherRateName ? nameB : nameA,
        lowerRate
      ),
      disclaimer: t.syntheticDisclaimer,
    };
  }

  if (
    result.reversal.reasonCode === "NO_REVERSAL_EQUAL_COUNTS" ||
    result.reversal.reasonCode === "NO_REVERSAL_EQUAL_RATES"
  ) {
    return {
      locale,
      summary: t.comparisonEqual(nameA, nameB),
      disclaimer: t.syntheticDisclaimer,
    };
  }

  return {
    locale,
    summary: t.comparisonConsistent(
      nameA,
      result.districtA.registeredCases,
      fmt(result.districtA.ratePerLakh),
      nameB,
      result.districtB.registeredCases,
      fmt(result.districtB.ratePerLakh)
    ),
    disclaimer: t.syntheticDisclaimer,
  };
}

export function explainHistoricalChange(params: {
  locale: Locale;
  fromYear: number;
  toYear: number;
  casesFrom: number | null;
  casesTo: number | null;
  rateFrom: number | null;
  rateTo: number | null;
}): DeterministicExplanation {
  const t = params.locale === "ta" ? TA_TEMPLATES : EN_TEMPLATES;
  if (
    params.casesFrom === null ||
    params.casesTo === null ||
    params.rateFrom === null ||
    params.rateTo === null
  ) {
    return {
      locale: params.locale,
      summary: t.verdictInsufficient,
      disclaimer: t.syntheticDisclaimer,
    };
  }

  return {
    locale: params.locale,
    summary: t.historicalChange(
      params.fromYear,
      params.toYear,
      params.casesFrom,
      params.casesTo,
      fmt(params.rateFrom),
      fmt(params.rateTo)
    ),
    disclaimer: t.syntheticDisclaimer,
  };
}

export function explainClaimVerdict(
  locale: Locale,
  result: ClaimValidationResult
): DeterministicExplanation {
  const t = locale === "ta" ? TA_TEMPLATES : EN_TEMPLATES;
  const valA =
    result.input.metric === "raw_count"
      ? String(result.subjectValue ?? "N/A")
      : fmt(result.subjectValue);
  const valB =
    result.comparisonValue !== null
      ? result.input.metric === "raw_count"
        ? String(result.comparisonValue)
        : fmt(result.comparisonValue)
      : String(result.input.claimedValue ?? "N/A");

  let summary: string;
  switch (result.verdict) {
    case "SUPPORTED":
      summary = t.verdictSupported(valA, valB);
      break;
    case "CONTRADICTED":
      summary = t.verdictContradicted(valA, valB);
      break;
    case "MISLEADING":
      summary = t.verdictMisleading(valA, valB);
      break;
    case "INSUFFICIENT_EVIDENCE":
      summary = t.verdictInsufficient;
      break;
    case "NOT_VERIFIABLE":
      summary = t.verdictNotVerifiable;
      break;
  }

  return {
    locale,
    summary,
    disclaimer: t.syntheticDisclaimer,
  };
}
