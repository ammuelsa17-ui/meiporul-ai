import { describe, expect, it } from "vitest";
import { CURATED_SCENARIOS } from "@/data/test-fixtures";
import {
  StructuredClaimSchema,
  validateStructuredClaim,
} from "@/lib/claims";
import {
  compareDistricts,
  compareDistrictTrends,
  detectRankingReversal,
} from "@/lib/comparison";
import { WARNING_CODES } from "@/lib/validation";

describe("Comparison Engine & Claim Validator Engine", () => {
  it("detects ranking reversal using Scenario A fixture", () => {
    const { districtA, districtB } = CURATED_SCENARIOS.scenarioA_rankingReversal;

    const result = compareDistricts({
      districtA: {
        districtId: "10000000-0000-4000-8000-000000000001",
        districtCode: districtA.districtCode,
        nameEn: "Fixture District A",
        nameTa: "மாவட்டம் A",
        boundaryVersion: "v1",
        datasetVersion: "synth-tn-v1.0.0",
        year: 2024,
        categoryId: "ALL",
        registeredCases: districtA.registeredCases,
        population: districtA.population,
        sourceRecordIds: ["rec-a"],
        isCompleteCoverage: true,
      },
      districtB: {
        districtId: "10000000-0000-4000-8000-000000000002",
        districtCode: districtB.districtCode,
        nameEn: "Fixture District B",
        nameTa: "மாவட்டம் B",
        boundaryVersion: "v1",
        datasetVersion: "synth-tn-v1.0.0",
        year: 2024,
        categoryId: "ALL",
        registeredCases: districtB.registeredCases,
        population: districtB.population,
        sourceRecordIds: ["rec-b"],
        isCompleteCoverage: true,
      },
    });

    expect(result.validForComparison).toBe(true);
    expect(result.districtA.ratePerLakh).toBe(300);
    expect(result.districtB.ratePerLakh).toBe(600);
    expect(result.reversal.reversalDetected).toBe(true);
    expect(result.reversal.reasonCode).toBe("REVERSAL_A_HIGHER_COUNT_LOWER_RATE");
    expect(result.warnings.some((w) => w.code === WARNING_CODES.RANKING_REVERSAL)).toBe(true);
  });

  it("handles no reversal, equal counts, equal rates, and trend comparisons", () => {
    expect(
      detectRankingReversal({
        casesA: 1000,
        popA: 1_000_000,
        casesB: 500,
        popB: 1_000_000,
      }).reversalDetected
    ).toBe(false);

    expect(
      detectRankingReversal({
        casesA: 500,
        popA: 1_000_000,
        casesB: 500,
        popB: 2_000_000,
      }).reasonCode
    ).toBe("NO_REVERSAL_EQUAL_COUNTS");

    expect(
      detectRankingReversal({
        casesA: 300,
        popA: 100_000,
        casesB: 600,
        popB: 200_000,
      }).reasonCode
    ).toBe("NO_REVERSAL_EQUAL_RATES");

    const trendCmp = compareDistrictTrends({
      trendA: [
        {
          year: 2024,
          registeredCases: 1200,
          population: 400_000,
          ratePerLakh: 300,
          casesYoYAbsolute: null,
          casesYoYPercent: null,
          rateYoYAbsolute: null,
          rateYoYPercent: null,
          isCompleteCoverage: true,
          warnings: [],
        },
      ],
      trendB: [
        {
          year: 2024,
          registeredCases: 600,
          population: 100_000,
          ratePerLakh: 600,
          casesYoYAbsolute: null,
          casesYoYPercent: null,
          rateYoYAbsolute: null,
          rateYoYPercent: null,
          isCompleteCoverage: true,
          warnings: [],
        },
      ],
    });
    expect(trendCmp[0]?.rateGap).toBe(-300);
  });

  it("evaluates all 5 deterministic claim verdicts accurately", () => {
    const distA = {
      districtId: "10000000-0000-4000-8000-000000000001",
      year: 2024,
      categoryId: "ALL" as const,
      registeredCases: 12_000,
      population: 4_000_000,
      sourceRecordIds: ["r1"],
    };
    const distB = {
      districtId: "10000000-0000-4000-8000-000000000002",
      year: 2024,
      categoryId: "ALL" as const,
      registeredCases: 6_000,
      population: 1_000_000,
      sourceRecordIds: ["r2"],
    };

    // 1. SUPPORTED (factually true raw-count claim with ranking reversal warning, NOT omitting context)
    const supported = validateStructuredClaim({
      rawInput: {
        datasetVersion: "synth-tn-v1.0.0",
        subjectDistrictId: distA.districtId,
        comparisonDistrictId: distB.districtId,
        year: 2024,
        categoryId: "ALL",
        metric: "raw_count",
        operator: "greater_than",
        scope: "statistical",
        omitsPopulationContext: false,
      },
      subjectData: distA,
      comparisonData: distB,
    });
    expect(supported.verdict).toBe("SUPPORTED");
    expect(supported.reversalDetected).toBe(true);

    // 2. MISLEADING (raw-count claim that omits population context when reversal exists)
    const misleading = validateStructuredClaim({
      rawInput: {
        datasetVersion: "synth-tn-v1.0.0",
        subjectDistrictId: distA.districtId,
        comparisonDistrictId: distB.districtId,
        year: 2024,
        categoryId: "ALL",
        metric: "raw_count",
        operator: "greater_than",
        scope: "statistical",
        omitsPopulationContext: true,
      },
      subjectData: distA,
      comparisonData: distB,
    });
    expect(misleading.verdict).toBe("MISLEADING");

    // 3. CONTRADICTED (claims District A has higher rate per lakh than B)
    const contradicted = validateStructuredClaim({
      rawInput: {
        datasetVersion: "synth-tn-v1.0.0",
        subjectDistrictId: distA.districtId,
        comparisonDistrictId: distB.districtId,
        year: 2024,
        categoryId: "ALL",
        metric: "rate_per_lakh",
        operator: "greater_than",
        scope: "statistical",
      },
      subjectData: distA,
      comparisonData: distB,
    });
    expect(contradicted.verdict).toBe("CONTRADICTED");

    // 4. INSUFFICIENT_EVIDENCE (missing population)
    const insufficient = validateStructuredClaim({
      rawInput: {
        datasetVersion: "synth-tn-v1.0.0",
        subjectDistrictId: distA.districtId,
        year: 2024,
        categoryId: "ALL",
        metric: "rate_per_lakh",
        operator: "greater_than",
        claimedValue: 100,
        scope: "statistical",
      },
      subjectData: { ...distA, population: null },
    });
    expect(insufficient.verdict).toBe("INSUFFICIENT_EVIDENCE");

    // 5. NOT_VERIFIABLE (safety assessment claim)
    const unverifiable = validateStructuredClaim({
      rawInput: {
        datasetVersion: "synth-tn-v1.0.0",
        subjectDistrictId: distA.districtId,
        comparisonDistrictId: distB.districtId,
        year: 2024,
        categoryId: "ALL",
        metric: "safety",
        operator: "less_than",
        scope: "safety_assessment",
      },
      subjectData: distA,
      comparisonData: distB,
    });
    expect(unverifiable.verdict).toBe("NOT_VERIFIABLE");
    expect(
      unverifiable.warnings.some(
        (w) => w.code === WARNING_CODES.SAFETY_CONCLUSION_UNSUPPORTED
      )
    ).toBe(true);
  });

  it("rejects oversized or malformed claim inputs via Zod", () => {
    expect(() =>
      StructuredClaimSchema.parse({
        datasetVersion: "synth-tn-v1.0.0",
        subjectDistrictId: "not-a-uuid",
        year: 2099,
        categoryId: "ALL",
        metric: "raw_count",
        operator: "greater_than",
        claimedValue: 999_999_999_999,
      })
    ).toThrow();
  });
});
