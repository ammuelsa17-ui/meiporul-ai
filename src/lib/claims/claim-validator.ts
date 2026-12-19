import { calculateCrimeRate } from "@/lib/analytics/rates";
import { StructuredClaimSchema } from "@/lib/claims/claim-schema";
import type {
  ClaimEvaluationInput,
  ClaimValidationResult,
} from "@/lib/claims/types";
import { evaluateClaimVerdict } from "@/lib/claims/verdict-engine";
import { buildStatisticalEvidence } from "@/lib/evidence/evidence-builder";
import { STANDARD_INTERPRETATION_LIMITATIONS } from "@/lib/evidence/provenance";
import type { StructuredValidationIssue } from "@/lib/validation/warning-codes";

export interface ClaimSubjectData {
  districtId: string;
  year: number;
  categoryId: string | "ALL";
  registeredCases: number | null;
  population: number | null;
  sourceRecordIds: string[];
}

export function validateStructuredClaim(params: {
  rawInput: unknown;
  subjectData: ClaimSubjectData;
  comparisonData?: ClaimSubjectData | null;
}): ClaimValidationResult {
  const parsed = StructuredClaimSchema.parse(params.rawInput);
  const input: ClaimEvaluationInput = parsed;

  const subjectRate = calculateCrimeRate(
    params.subjectData.registeredCases,
    params.subjectData.population,
    params.subjectData.districtId
  );

  const compRate = params.comparisonData
    ? calculateCrimeRate(
        params.comparisonData.registeredCases,
        params.comparisonData.population,
        params.comparisonData.districtId
      )
    : null;

  const warnings: StructuredValidationIssue[] = [
    ...subjectRate.warnings,
    ...(compRate?.warnings ?? []),
  ];

  const needsComparisonDistrict = Boolean(input.comparisonDistrictId || input.comparisonYear);
  const hasMissingData =
    params.subjectData.registeredCases === null ||
    (input.metric === "rate_per_lakh" && params.subjectData.population === null) ||
    (needsComparisonDistrict &&
      (!params.comparisonData ||
        params.comparisonData.registeredCases === null ||
        (input.metric === "rate_per_lakh" &&
          params.comparisonData.population === null)));

  const decision = evaluateClaimVerdict({
    scope: input.scope,
    metric: input.metric,
    operator: input.operator,
    subjectCases: params.subjectData.registeredCases,
    subjectPopulation: params.subjectData.population,
    subjectRate: subjectRate.ratePerLakh,
    comparisonCases: params.comparisonData?.registeredCases ?? null,
    comparisonPopulation: params.comparisonData?.population ?? null,
    comparisonRate: compRate?.ratePerLakh ?? null,
    claimedValue: input.claimedValue,
    multiplier: input.multiplier,
    omitsPopulationContext: input.omitsPopulationContext,
    hasMissingData,
  });

  warnings.push(...decision.warnings);

  const subjectValue =
    input.metric === "raw_count"
      ? params.subjectData.registeredCases
      : input.metric === "rate_per_lakh"
        ? subjectRate.ratePerLakh
        : null;

  const comparisonValue = params.comparisonData
    ? input.metric === "raw_count"
      ? params.comparisonData.registeredCases
      : input.metric === "rate_per_lakh"
        ? compRate?.ratePerLakh ?? null
        : null
    : null;

  const evidence = [
    buildStatisticalEvidence({
      datasetVersion: input.datasetVersion,
      districtIds: params.comparisonData
        ? [params.subjectData.districtId, params.comparisonData.districtId]
        : [params.subjectData.districtId],
      categoryId: input.categoryId,
      years: params.comparisonData
        ? [params.subjectData.year, params.comparisonData.year]
        : [params.subjectData.year],
      sourceRecordIds: [
        ...params.subjectData.sourceRecordIds,
        ...(params.comparisonData?.sourceRecordIds ?? []),
      ],
      metricName: input.metric,
      metricValue: subjectValue,
      unit: input.metric === "raw_count" ? "cases" : "per_100k_population",
      formulaId: "FORMULA_CLAIM_VERDICT_V1",
      calculationInputs: {
        subjectCases: params.subjectData.registeredCases,
        subjectPopulation: params.subjectData.population,
        comparisonCases: params.comparisonData?.registeredCases ?? null,
        comparisonPopulation: params.comparisonData?.population ?? null,
      },
      dataCoverage: {
        includedCount: hasMissingData ? 0 : 1,
        expectedCount: 1,
        isComplete: !hasMissingData,
      },
      warnings,
    }),
  ];

  return {
    verdict: decision.verdict,
    datasetVersion: input.datasetVersion,
    isSynthetic: true,
    input,
    subjectValue,
    comparisonValue,
    subjectRatePerLakh: subjectRate.ratePerLakh,
    comparisonRatePerLakh: compRate?.ratePerLakh ?? null,
    reversalDetected: decision.reversalDetected,
    warnings,
    evidence,
    limitations: [...STANDARD_INTERPRETATION_LIMITATIONS],
    reasonCode: decision.reasonCode,
  };
}
