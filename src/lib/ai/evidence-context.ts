import type { ValidatedAiIntent } from "@/lib/ai/types";
import { validateClaimService } from "@/lib/services/claim-service";
import { compareDistrictsService } from "@/lib/services/comparison-service";
import {
  getCategoryBreakdown,
  getDashboardOverview,
  getDistrictProfile,
  getHistoricalTrends,
} from "@/lib/services/analytics-service";
import type { CrimeStatisticsRepository } from "@/lib/database/contracts";
import { buildStatisticalEvidence } from "@/lib/evidence/evidence-builder";
import type { EvidenceRecord } from "@/lib/evidence/evidence-types";
import { EN_TEMPLATES } from "@/lib/explanations/en";
import { TA_TEMPLATES } from "@/lib/explanations/ta";
import type { StructuredValidationIssue } from "@/lib/validation/warning-codes";

const DEFAULT_CHENNAI_ID = "10000000-0000-4000-8000-000000000003";
const DEFAULT_KARUR_ID = "10000000-0000-4000-8000-000000000012";

export interface GroundedEvidenceBundle {
  datasetVersion: string;
  evidence: EvidenceRecord[];
  warnings: StructuredValidationIssue[];
  deterministicExplanation: string;
  disclaimer: string;
  suggestedFollowUps: string[];
}

export async function buildGroundedEvidenceContext(
  repo: CrimeStatisticsRepository,
  intent: ValidatedAiIntent
): Promise<GroundedEvidenceBundle> {
  const t = intent.locale === "ta" ? TA_TEMPLATES : EN_TEMPLATES;

  if (intent.intent === "ranking_reversal" || intent.intent === "district_comparison") {
    const distAId = intent.districtIds[0] ?? DEFAULT_CHENNAI_ID;
    const distBId = intent.districtIds[1] ?? DEFAULT_KARUR_ID;
    const res = await compareDistrictsService(repo, {
      districtAId: distAId,
      districtBId: distBId,
      yearA: intent.year,
      yearB: intent.comparisonYear ?? intent.year,
      categoryId: intent.categoryId,
      locale: intent.locale,
    });
    return {
      datasetVersion: res.comparison.datasetVersion,
      evidence: res.comparison.evidence,
      warnings: res.comparison.warnings,
      deterministicExplanation: res.explanation.summary,
      disclaimer: res.explanation.disclaimer,
      suggestedFollowUps:
        intent.locale === "ta"
          ? [
              "ஒரு லட்சத்திற்கான விகிதம் ஏன் முக்கியம்?",
              "2021 முதல் 2025 வரையிலான போக்கு என்ன?",
            ]
          : [
              "Why is population normalization important?",
              "How did this comparison change from 2021 to 2025?",
            ],
    };
  }

  if (intent.intent === "claim_validation" || intent.scope === "safety_assessment") {
    const subjId = intent.districtIds[0] ?? DEFAULT_CHENNAI_ID;
    const res = await validateClaimService(
      repo,
      {
        datasetVersion: "synth-tn-v1.0.0",
        subjectDistrictId: subjId,
        comparisonDistrictId: intent.districtIds[1],
        year: intent.year,
        categoryId: intent.categoryId,
        metric: intent.metric,
        operator: intent.operator ?? "greater_than",
        scope: intent.scope,
      },
      intent.locale
    );
    return {
      datasetVersion: res.result.datasetVersion,
      evidence: res.result.evidence,
      warnings: res.result.warnings,
      deterministicExplanation: res.explanation.summary,
      disclaimer: res.explanation.disclaimer,
      suggestedFollowUps:
        intent.locale === "ta"
          ? [
              "பதிவு செய்யப்பட்ட வழக்குகளுக்கும் பாதுகாப்பிற்கும் உள்ள வேறுபாடு என்ன?",
            ]
          : [
              "Explain the difference between registered cases and actual regional safety.",
            ],
    };
  }

  if (
    (intent.intent === "normalized_rate" || intent.intent === "district_overview") &&
    intent.districtIds.length === 1
  ) {
    const profile = await getDistrictProfile(repo, {
      districtId: intent.districtIds[0]!,
      year: intent.year,
      locale: intent.locale,
    });
    const ev = buildStatisticalEvidence({
      datasetVersion: profile.datasetVersion,
      districtIds: [profile.district.id],
      categoryId: "ALL",
      years: [intent.year],
      sourceRecordIds: [profile.district.id],
      metricName: "rate_per_lakh",
      metricValue: profile.metrics.ratePerLakh,
      unit: "per_100k_population",
      formulaId: "FORMULA_CRIME_RATE_PER_LAKH_V1",
      calculationInputs: {
        registeredCases: profile.metrics.registeredCases,
        population: profile.metrics.population,
      },
      dataCoverage: {
        includedCount: profile.metrics.isComplete ? 1 : 0,
        expectedCount: 1,
        isComplete: profile.metrics.isComplete,
      },
      warnings: profile.metrics.warnings,
    });
    return {
      datasetVersion: profile.datasetVersion,
      evidence: [ev],
      warnings: profile.metrics.warnings,
      deterministicExplanation: profile.explanation.summary,
      disclaimer: profile.explanation.disclaimer,
      suggestedFollowUps:
        intent.locale === "ta"
          ? ["இந்த மாவட்டத்தை மற்றொரு மாவட்டத்துடன் ஒப்பிடு."]
          : ["Compare this district with Karur for 2024."],
    };
  }

  if (intent.intent === "historical_trend") {
    const trends = await getHistoricalTrends(repo, {
      districtId: intent.districtIds[0],
      categoryId: intent.categoryId,
    });
    const first = trends.trend[0];
    const last = trends.trend[trends.trend.length - 1];
    const ev = buildStatisticalEvidence({
      datasetVersion: trends.datasetVersion,
      districtIds: intent.districtIds,
      categoryId: intent.categoryId,
      years: [2021, 2022, 2023, 2024, 2025],
      sourceRecordIds: [],
      metricName: "historical_rate_trend",
      metricValue: last?.ratePerLakh ?? null,
      unit: "per_100k_population",
      formulaId: "FORMULA_HISTORICAL_TREND_V1",
      calculationInputs: {
        rate2021: first?.ratePerLakh ?? null,
        rate2025: last?.ratePerLakh ?? null,
      },
      dataCoverage: {
        includedCount: trends.trend.filter((p) => p.isCompleteCoverage).length,
        expectedCount: 5,
        isComplete: trends.trend.every((p) => p.isCompleteCoverage),
      },
    });
    const summary =
      intent.locale === "ta"
        ? `2021 முதல் 2025 வரை மாநில அளவிலான செயற்கை விகிதம் ${first?.ratePerLakh?.toFixed(2) ?? "N/A"} இலிருந்து ${last?.ratePerLakh?.toFixed(2) ?? "N/A"} ஆக மாறியுள்ளது.`
        : `From 2021 to 2025, the synthetic rate moved from ${first?.ratePerLakh?.toFixed(2) ?? "N/A"} to ${last?.ratePerLakh?.toFixed(2) ?? "N/A"} per lakh.`;
    return {
      datasetVersion: trends.datasetVersion,
      evidence: [ev],
      warnings: [],
      deterministicExplanation: summary,
      disclaimer: t.syntheticDisclaimer,
      suggestedFollowUps: [],
    };
  }

  // Methodology, data_quality, category_analysis, or general statewide overview
  const [overview, catBreakdown] = await Promise.all([
    getDashboardOverview(repo, {
      year: intent.year,
      categoryId: intent.categoryId,
      locale: intent.locale,
    }),
    getCategoryBreakdown(repo, { year: intent.year, locale: intent.locale }),
  ]);

  let deterministicExplanation: string;
  if (intent.intent === "methodology") {
    deterministicExplanation =
      intent.locale === "ta"
        ? "ஒரு லட்சம் மக்கள்தொகைக்கான விகிதம் = (பதிவு செய்யப்பட்ட வழக்குகள் × 100,000) / மக்கள்தொகை. விடுபட்ட தரவுகள் ஒருபோதும் பூஜ்ஜியமாக மாற்றப்படாது."
        : "Crime rate per lakh = (Registered Cases × 100,000) / Population. Statewide rates use population-weighted totals, and missing records are never coerced to zero.";
  } else if (intent.intent === "data_quality") {
    deterministicExplanation =
      intent.locale === "ta"
        ? `செயற்கை தரவுத்தொகுப்பில் ${overview.validationIssues.length} தரவுத் தர எச்சரிக்கைகள் உள்ளன (எ.கா., 2021 பெரம்பலூர் மக்கள்தொகை மற்றும் அரியலூர் சைபர் குற்றப் பதிவு விடுபட்டுள்ளது).`
        : `The synthetic dataset explicitly tracks ${overview.validationIssues.length} data quality flag(s) in this scope; missing population or case records render normalized rates as unavailable rather than zero.`;
  } else {
    deterministicExplanation =
      intent.locale === "ta"
        ? `${intent.year} ஆண்டில் ${overview.statewide.includedDistrictIds.length}/${overview.districtCount} மாவட்டங்களில் மொத்தம் ${overview.statewide.totalRegisteredCases.toLocaleString("en-US")} செயற்கை வழக்குகள் (விகிதம்: ${overview.statewide.ratePerLakh?.toFixed(2) ?? "N/A"}/லட்சம்) பதிவாகியுள்ளன (${catBreakdown.categories.length} வகைகள்).`
        : `In ${intent.year}, ${overview.statewide.includedDistrictIds.length}/${overview.districtCount} districts recorded ${overview.statewide.totalRegisteredCases.toLocaleString("en-US")} synthetic cases (weighted rate: ${overview.statewide.ratePerLakh?.toFixed(2) ?? "N/A"} per lakh) across ${catBreakdown.categories.length} categories.`;
  }

  return {
    datasetVersion: overview.datasetVersion,
    evidence: [overview.evidence],
    warnings: overview.validationIssues,
    deterministicExplanation,
    disclaimer: t.syntheticDisclaimer,
    suggestedFollowUps:
      intent.locale === "ta"
        ? [
            "சென்னை மற்றும் கரூர் மாவட்டங்களை ஒப்பிடுக.",
            "மக்கள்தொகை தரவு இல்லாதபோது என்ன நடக்கும்?",
          ]
        : [
            "Why does a district have more registered cases but a lower rate?",
            "What happens when population information is missing?",
          ],
  };
}
