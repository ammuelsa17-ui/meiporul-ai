import { describe, expect, it } from "vitest";
import { CURATED_CLAIM_FIXTURES } from "@/lib/claims";
import { createStatisticsRepository } from "@/lib/database/factory";
import { buildDeterministicEvidenceId } from "@/lib/evidence";
import { explainHistoricalChange } from "@/lib/explanations";
import {
  compareDistrictsService,
  getCategoryBreakdown,
  getDashboardOverview,
  getDistrictProfile,
  getGisMetricLayer,
  getHistoricalTrends,
  validateClaimService,
} from "@/lib/services";

describe("Evidence Provenance, Bilingual Explanations & Application Services", () => {
  it("generates reproducible deterministic evidence IDs regardless of key/array order", () => {
    const id1 = buildDeterministicEvidenceId({
      datasetVersion: "synth-tn-v1.0.0",
      formulaId: "FORMULA_CRIME_RATE_PER_LAKH_V1",
      districtIds: ["d2", "d1"],
      categoryId: "ALL",
      years: [2024, 2023],
      metricName: "rate_per_lakh",
      calculationInputs: { a: 100, b: 200 },
    });
    const id2 = buildDeterministicEvidenceId({
      datasetVersion: "synth-tn-v1.0.0",
      formulaId: "FORMULA_CRIME_RATE_PER_LAKH_V1",
      districtIds: ["d1", "d2"],
      categoryId: "ALL",
      years: [2023, 2024],
      metricName: "rate_per_lakh",
      calculationInputs: { b: 200, a: 100 },
    });
    expect(id1).toBe(id2);
    expect(id1).toMatch(/^ev_[a-f0-9]{16}$/);
  });

  it("integrates repository -> validation -> analytics -> evidence -> bilingual explanations end-to-end", async () => {
    const repo = createStatisticsRepository({
      NODE_ENV: "test",
      DATA_REPOSITORY_MODE: "synthetic",
    });

    const overview = await getDashboardOverview(repo, { year: 2024, locale: "en" });
    expect(overview.isSynthetic).toBe(true);
    expect(overview.districtCount).toBe(38);
    expect(overview.statewide.isCompleteCoverage).toBe(true);
    expect(overview.evidence.evidenceId).toMatch(/^ev_/);

    const chennaiId = "10000000-0000-4000-8000-000000000003";
    const karurId = "10000000-0000-4000-8000-000000000012";

    const profileEn = await getDistrictProfile(repo, {
      districtId: chennaiId,
      year: 2024,
      locale: "en",
    });
    const profileTa = await getDistrictProfile(repo, {
      districtId: chennaiId,
      year: 2024,
      locale: "ta",
    });
    expect(profileEn.metrics.ratePerLakh).toBe(profileTa.metrics.ratePerLakh);
    expect(profileTa.explanation.summary).toContain("சென்னை");

    const categories = await getCategoryBreakdown(repo, { year: 2024 });
    expect(categories.categories).toHaveLength(12);

    const trends = await getHistoricalTrends(repo, {});
    expect(trends.trend).toHaveLength(5);

    const gis = await getGisMetricLayer(repo, { year: 2024 });
    expect(gis.features).toHaveLength(38);

    // Ranking reversal between Chennai (TN-INT-03) and Karur (TN-INT-12) in 2024
    const cmpEn = await compareDistrictsService(repo, {
      districtAId: chennaiId,
      districtBId: karurId,
      yearA: 2024,
      locale: "en",
    });
    const cmpTa = await compareDistrictsService(repo, {
      districtAId: chennaiId,
      districtBId: karurId,
      yearA: 2024,
      locale: "ta",
    });
    expect(cmpEn.comparison.reversal.reversalDetected).toBe(true);
    expect(cmpEn.explanation.summary).toContain("Ranking reversal detected");
    expect(cmpTa.explanation.summary).toContain("தரவரிசை மாற்றம் கண்டறியப்பட்டது");

    // Claim validation service across curated fixtures
    const misleadingRes = await validateClaimService(
      repo,
      CURATED_CLAIM_FIXTURES.misleading,
      "ta"
    );
    expect(misleadingRes.result.verdict).toBe("MISLEADING");
    expect(misleadingRes.explanation.summary).toContain("தவறாக வழிநடத்தும்");

    const insufficientRes = await validateClaimService(
      repo,
      CURATED_CLAIM_FIXTURES.insufficient,
      "en"
    );
    expect(insufficientRes.result.verdict).toBe("INSUFFICIENT_EVIDENCE");

    const safetyRes = await validateClaimService(
      repo,
      CURATED_CLAIM_FIXTURES.unverifiableSafety,
      "en"
    );
    expect(safetyRes.result.verdict).toBe("NOT_VERIFIABLE");

    const histEn = explainHistoricalChange({
      locale: "en",
      fromYear: 2021,
      toYear: 2025,
      casesFrom: 2000,
      casesTo: 2200,
      rateFrom: 200,
      rateTo: 176,
    });
    const histTa = explainHistoricalChange({
      locale: "ta",
      fromYear: 2021,
      toYear: 2025,
      casesFrom: 2000,
      casesTo: 2200,
      rateFrom: 200,
      rateTo: 176,
    });
    expect(histEn.summary).toContain("200.00");
    expect(histTa.summary).toContain("200.00");
  });
});
