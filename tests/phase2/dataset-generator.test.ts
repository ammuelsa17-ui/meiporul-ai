import { describe, expect, it } from "vitest";
import {
  generateSyntheticDataset,
  SYNTHETIC_DATASET_VERSION,
} from "@/data/seed-generator";
import {
  CURATED_SCENARIOS,
  INVALID_TEST_FIXTURES,
} from "@/data/test-fixtures";

describe("Deterministic Synthetic Dataset Generator & Fixtures", () => {
  it("produces identical output across repeated invocations with the same seed", () => {
    const run1 = generateSyntheticDataset();
    const run2 = generateSyntheticDataset();
    expect(run1).toEqual(run2);
  });

  it("generates 190 population records and 2,280 crime statistic records with consistent dataset ID", () => {
    const data = generateSyntheticDataset();
    expect(data.dataset.isSynthetic).toBe(true);
    expect(data.dataset.version).toBe(SYNTHETIC_DATASET_VERSION);
    expect(data.populationRecords).toHaveLength(190);
    expect(data.crimeStatistics).toHaveLength(2280);

    for (const p of data.populationRecords) {
      expect(p.datasetId).toBe(data.dataset.id);
      if (p.dataStatus === "valid") {
        expect(p.population).not.toBeNull();
        expect(p.population!).toBeGreaterThan(0);
      } else {
        expect(p.population).toBeNull();
      }
    }

    for (const c of data.crimeStatistics) {
      expect(c.datasetId).toBe(data.dataset.id);
      if (c.dataStatus === "valid") {
        expect(c.registeredCases).not.toBeNull();
        expect(c.registeredCases!).toBeGreaterThanOrEqual(0);
      } else {
        expect(c.registeredCases).toBeNull();
      }
    }
  });

  it("has zero duplicate district-year population keys or district-category-year crime keys", () => {
    const data = generateSyntheticDataset();

    const popKeys = new Set(
      data.populationRecords.map((p) => `${p.districtId}:${p.datasetId}:${p.year}`)
    );
    expect(popKeys.size).toBe(data.populationRecords.length);

    const crimeKeys = new Set(
      data.crimeStatistics.map(
        (c) => `${c.districtId}:${c.categoryId}:${c.datasetId}:${c.year}`
      )
    );
    expect(crimeKeys.size).toBe(data.crimeStatistics.length);
  });

  it("explicitly represents missing records and valid zero-count records without coercion", () => {
    const data = generateSyntheticDataset();

    const missingPop = data.populationRecords.filter(
      (p) => p.dataStatus === "missing"
    );
    expect(missingPop.length).toBeGreaterThanOrEqual(1);
    expect(missingPop[0]?.population).toBeNull();

    const missingCrime = data.crimeStatistics.filter(
      (c) => c.dataStatus === "missing"
    );
    expect(missingCrime.length).toBeGreaterThanOrEqual(1);
    expect(missingCrime[0]?.registeredCases).toBeNull();

    const validZero = data.crimeStatistics.filter(
      (c) => c.dataStatus === "valid" && c.registeredCases === 0
    );
    expect(validZero.length).toBeGreaterThanOrEqual(1);
    expect(data.dataQualityIssues.length).toBe(
      missingPop.length + missingCrime.length
    );
  });

  it("keeps curated scenarios A-F and invalid fixtures separate from DB seed", () => {
    expect(CURATED_SCENARIOS.scenarioA_rankingReversal.districtA.expectedRatePerLakh).toBe(300);
    expect(CURATED_SCENARIOS.scenarioA_rankingReversal.districtB.expectedRatePerLakh).toBe(600);
    expect(CURATED_SCENARIOS.scenarioB_missingPopulation.record.population).toBeNull();
    expect(CURATED_SCENARIOS.scenarioC_zeroRegisteredCases.expectedRatePerLakh).toBe(0);
    expect(INVALID_TEST_FIXTURES.negativeCasesRecord.registeredCases).toBeLessThan(0);
    expect(INVALID_TEST_FIXTURES.zeroPopulationRecord.population).toBe(0);
  });
});
