import { describe, expect, it } from "vitest";
import { validateStructuredClaim } from "@/lib/claims";
import { compareDistricts } from "@/lib/comparison";
import {
  explainClaimVerdict,
  explainCrimeRate,
  explainDistrictComparison,
  explainHistoricalChange,
} from "@/lib/explanations";

const BASE_SUBJECT = {
  districtId: "10000000-0000-4000-8000-000000000001",
  year: 2024,
  categoryId: "ALL" as const,
  registeredCases: 600,
  population: 100_000,
  sourceRecordIds: ["s1"],
};

const BASE_COMP = {
  districtId: "10000000-0000-4000-8000-000000000002",
  year: 2024,
  categoryId: "ALL" as const,
  registeredCases: 300,
  population: 100_000,
  sourceRecordIds: ["c1"],
};

describe("Core Engine Edge-Branch Coverage", () => {
  it("covers all claim operators and missing comparison baselines", () => {
    const ops = [
      { operator: "less_than", claimedValue: 1000, expected: "SUPPORTED" },
      { operator: "equal_to", claimedValue: 600, expected: "SUPPORTED" },
      { operator: "at_least", claimedValue: 600, expected: "SUPPORTED" },
      { operator: "at_most", claimedValue: 600, expected: "SUPPORTED" },
    ] as const;

    for (const tc of ops) {
      const res = validateStructuredClaim({
        rawInput: {
          datasetVersion: "synth-tn-v1.0.0",
          subjectDistrictId: BASE_SUBJECT.districtId,
          year: 2024,
          categoryId: "ALL",
          metric: "raw_count",
          operator: tc.operator,
          claimedValue: tc.claimedValue,
          scope: "statistical",
        },
        subjectData: BASE_SUBJECT,
      });
      expect(res.verdict).toBe(tc.expected);
    }

    const mult = validateStructuredClaim({
      rawInput: {
        datasetVersion: "synth-tn-v1.0.0",
        subjectDistrictId: BASE_SUBJECT.districtId,
        comparisonDistrictId: BASE_COMP.districtId,
        year: 2024,
        categoryId: "ALL",
        metric: "raw_count",
        operator: "multiplicative",
        multiplier: 2,
        scope: "statistical",
      },
      subjectData: BASE_SUBJECT,
      comparisonData: BASE_COMP,
    });
    expect(mult.verdict).toBe("SUPPORTED");

    const pctDiff = validateStructuredClaim({
      rawInput: {
        datasetVersion: "synth-tn-v1.0.0",
        subjectDistrictId: BASE_SUBJECT.districtId,
        comparisonDistrictId: BASE_COMP.districtId,
        year: 2024,
        categoryId: "ALL",
        metric: "raw_count",
        operator: "percentage_difference",
        claimedValue: 100,
        scope: "statistical",
      },
      subjectData: BASE_SUBJECT,
      comparisonData: BASE_COMP,
    });
    expect(pctDiff.verdict).toBe("SUPPORTED");

    const missingBaseline = validateStructuredClaim({
      rawInput: {
        datasetVersion: "synth-tn-v1.0.0",
        subjectDistrictId: BASE_SUBJECT.districtId,
        year: 2024,
        categoryId: "ALL",
        metric: "raw_count",
        operator: "multiplicative",
        multiplier: 2,
        scope: "statistical",
      },
      subjectData: BASE_SUBJECT,
    });
    expect(missingBaseline.verdict).toBe("INSUFFICIENT_EVIDENCE");
  });

  it("covers comparison blocking errors, incomplete coverage, equal metrics, and bilingual templates", () => {
    const incompatible = compareDistricts({
      districtA: {
        districtId: BASE_SUBJECT.districtId,
        districtCode: "TN-INT-01",
        nameEn: "Ariyalur",
        nameTa: "அரியலூர்",
        boundaryVersion: "v1",
        datasetVersion: "synth-tn-v1.0.0",
        year: 2023,
        categoryId: "ALL",
        registeredCases: 500,
        population: 100_000,
        sourceRecordIds: ["a1"],
        isCompleteCoverage: false,
      },
      districtB: {
        districtId: BASE_COMP.districtId,
        districtCode: "TN-INT-02",
        nameEn: "Chengalpattu",
        nameTa: "செங்கல்பட்டு",
        boundaryVersion: "v1",
        datasetVersion: "synth-tn-v1.0.0",
        year: 2024,
        categoryId: "ALL",
        registeredCases: 500,
        population: 100_000,
        sourceRecordIds: ["b1"],
        isCompleteCoverage: true,
      },
    });
    expect(incompatible.validForComparison).toBe(false);
    expect(explainDistrictComparison("en", incompatible).summary).toContain("blocked");
    expect(explainDistrictComparison("ta", incompatible).summary).toContain("தடுக்கப்பட்டுள்ளது");

    const equalCmp = compareDistricts({
      districtA: {
        districtId: BASE_SUBJECT.districtId,
        districtCode: "TN-INT-01",
        nameEn: "Ariyalur",
        nameTa: "அரியலூர்",
        boundaryVersion: "v1",
        datasetVersion: "synth-tn-v1.0.0",
        year: 2024,
        categoryId: "ALL",
        registeredCases: 500,
        population: 100_000,
        sourceRecordIds: ["a1"],
        isCompleteCoverage: true,
      },
      districtB: {
        districtId: BASE_COMP.districtId,
        districtCode: "TN-INT-02",
        nameEn: "Chengalpattu",
        nameTa: "செங்கல்பட்டு",
        boundaryVersion: "v1",
        datasetVersion: "synth-tn-v1.0.0",
        year: 2024,
        categoryId: "ALL",
        registeredCases: 500,
        population: 200_000,
        sourceRecordIds: ["b1"],
        isCompleteCoverage: true,
      },
    });
    expect(explainDistrictComparison("en", equalCmp).summary).toContain("equal");
    expect(explainDistrictComparison("ta", equalCmp).summary).toContain("சம மதிப்பைக்");

    expect(
      explainCrimeRate({
        locale: "ta",
        districtName: "பெரம்பலூர்",
        registeredCases: 100,
        population: null,
        ratePerLakh: null,
      }).summary
    ).toContain("பூஜ்ஜியமாக மாற்றப்படவில்லை");

    expect(
      explainHistoricalChange({
        locale: "ta",
        fromYear: 2021,
        toYear: 2022,
        casesFrom: null,
        casesTo: 100,
        rateFrom: null,
        rateTo: 10,
      }).summary
    ).toContain("போதிய ஆதாரம் இல்லை");

    const supportedClaim = validateStructuredClaim({
      rawInput: {
        datasetVersion: "synth-tn-v1.0.0",
        subjectDistrictId: BASE_SUBJECT.districtId,
        comparisonDistrictId: BASE_COMP.districtId,
        year: 2024,
        categoryId: "ALL",
        metric: "raw_count",
        operator: "greater_than",
        scope: "statistical",
      },
      subjectData: BASE_SUBJECT,
      comparisonData: BASE_COMP,
    });
    expect(explainClaimVerdict("en", supportedClaim).summary).toContain("Supported");
    expect(explainClaimVerdict("ta", supportedClaim).summary).toContain("ஆதரிக்கப்படுகிறது");
  });
});
