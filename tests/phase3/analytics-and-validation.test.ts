import { describe, expect, it } from "vitest";
import { INVALID_TEST_FIXTURES } from "@/data/test-fixtures";
import {
  aggregateByCategory,
  aggregateByDistrict,
  calculateAbsoluteDifference,
  calculateCrimeRate,
  calculateDataCoverage,
  calculatePercentageDifference,
  calculateStatewideRate,
  calculateYearOverYearChange,
  compareRatesExact,
  generateHistoricalTrend,
  rankByMetric,
  roundForPresentation,
} from "@/lib/analytics";
import {
  validateComparisonCompatibility,
  validateDatasetRecords,
  WARNING_CODES,
} from "@/lib/validation";
import type { CrimeStatisticRecord, PopulationRecord } from "@/types/domain";

describe("Statistical Analytics & Data Validation Engines", () => {
  it("computes valid crime rates, valid zero counts, and handles missing/invalid inputs", () => {
    const valid = calculateCrimeRate(300, 1_000_000, "d1");
    expect(valid.available).toBe(true);
    expect(valid.ratePerLakh).toBe(30);

    const zero = calculateCrimeRate(0, 850_000, "d-zero");
    expect(zero.available).toBe(true);
    expect(zero.ratePerLakh).toBe(0);

    const missingPop = calculateCrimeRate(450, null, "d-no-pop");
    expect(missingPop.available).toBe(false);
    expect(missingPop.ratePerLakh).toBeNull();
    expect(missingPop.warnings[0]?.code).toBe(WARNING_CODES.MISSING_POPULATION);

    const missingCases = calculateCrimeRate(null, 500_000, "d-no-cases");
    expect(missingCases.available).toBe(false);
    expect(missingCases.ratePerLakh).toBeNull();
    expect(missingCases.warnings[0]?.code).toBe(WARNING_CODES.MISSING_CRIME_VALUE);

    const negCases = calculateCrimeRate(-5, 500_000, "d-neg");
    expect(negCases.available).toBe(false);
    expect(negCases.warnings[0]?.code).toBe(WARNING_CODES.INVALID_CRIME_COUNT);

    const zeroPop = calculateCrimeRate(100, 0, "d-zero-pop");
    expect(zeroPop.available).toBe(false);
    expect(zeroPop.warnings[0]?.code).toBe(WARNING_CODES.INVALID_POPULATION);
  });

  it("uses exact integer cross-multiplication to avoid floating-point comparison errors", () => {
    // 1 / 3 vs 333333 / 1000000 -> 1*1000000 > 333333*3 (1000000 > 999999)
    expect(compareRatesExact(1, 3, 333_333, 1_000_000)).toBe(1);
    expect(compareRatesExact(300, 100_000, 600, 200_000)).toBe(0);
    expect(compareRatesExact(12_000, 4_000_000, 6_000, 1_000_000)).toBe(-1);
    expect(roundForPresentation(12.345, 2)).toBe(12.35);
    expect(roundForPresentation(null)).toBeNull();
  });

  it("calculates weighted statewide rates without double-counting district population across categories", () => {
    const pops: PopulationRecord[] = [
      { id: "p1", districtId: "d1", datasetId: "ds1", year: 2024, population: 4_000_000, dataStatus: "valid" },
      { id: "p2", districtId: "d2", datasetId: "ds1", year: 2024, population: 1_000_000, dataStatus: "valid" },
    ];
    const crimes: CrimeStatisticRecord[] = [
      { id: "c1", districtId: "d1", categoryId: "cat1", datasetId: "ds1", year: 2024, registeredCases: 8_000, dataStatus: "valid" },
      { id: "c2", districtId: "d1", categoryId: "cat2", datasetId: "ds1", year: 2024, registeredCases: 4_000, dataStatus: "valid" },
      { id: "c3", districtId: "d2", categoryId: "cat1", datasetId: "ds1", year: 2024, registeredCases: 4_000, dataStatus: "valid" },
      { id: "c4", districtId: "d2", categoryId: "cat2", datasetId: "ds1", year: 2024, registeredCases: 2_000, dataStatus: "valid" },
    ];

    const statewide = calculateStatewideRate({
      crimeRecords: crimes,
      populationRecords: pops,
      expectedDistrictIds: ["d1", "d2"],
      expectedCategoryCount: 2,
    });

    // Total cases = 18,000; Total pop = 5,000,000 (NOT 10,000,000!) -> 360 per lakh
    // Note: unweighted average of 300 and 600 would be 450 (wrong).
    expect(statewide.totalRegisteredCases).toBe(18_000);
    expect(statewide.totalApplicablePopulation).toBe(5_000_000);
    expect(statewide.ratePerLakh).toBe(360);
    expect(statewide.isCompleteCoverage).toBe(true);

    const byCat = aggregateByCategory({
      crimeRecords: crimes,
      populationRecords: pops,
      categoryIds: ["cat1", "cat2"],
      expectedDistrictCount: 2,
    });
    expect(byCat[0]?.registeredCases).toBe(12_000);
    expect(byCat[0]?.applicablePopulation).toBe(5_000_000);
    expect(byCat[0]?.ratePerLakh).toBe(240);
  });

  it("handles incomplete statewide coverage and excludes incomplete districts from complete-case statewide totals", () => {
    const pops: PopulationRecord[] = [
      { id: "p1", districtId: "d1", datasetId: "ds1", year: 2024, population: 1_000_000, dataStatus: "valid" },
      { id: "p2", districtId: "d2", datasetId: "ds1", year: 2024, population: null, dataStatus: "missing" },
    ];
    const crimes: CrimeStatisticRecord[] = [
      { id: "c1", districtId: "d1", categoryId: "cat1", datasetId: "ds1", year: 2024, registeredCases: 500, dataStatus: "valid" },
      { id: "c2", districtId: "d2", categoryId: "cat1", datasetId: "ds1", year: 2024, registeredCases: 400, dataStatus: "valid" },
    ];

    const statewide = calculateStatewideRate({
      crimeRecords: crimes,
      populationRecords: pops,
      expectedDistrictIds: ["d1", "d2"],
      expectedCategoryCount: 1,
    });

    expect(statewide.isCompleteCoverage).toBe(false);
    expect(statewide.includedDistrictIds).toEqual(["d1"]);
    expect(statewide.excludedDistrictIds).toEqual(["d2"]);
    expect(statewide.totalRegisteredCases).toBe(500);
    expect(statewide.warnings.some((w) => w.code === WARNING_CODES.INCOMPLETE_COVERAGE)).toBe(true);
  });

  it("handles YoY changes, zero baselines without Infinity/NaN, and historical trends", () => {
    expect(calculateAbsoluteDifference(120, 100)).toBe(20);
    expect(calculateAbsoluteDifference(null, 100)).toBeNull();

    const zeroBase = calculatePercentageDifference(50, 0, "yoy-zero");
    expect(zeroBase.available).toBe(false);
    expect(zeroBase.percentageDifference).toBeNull();
    expect(zeroBase.warnings[0]?.code).toBe(WARNING_CODES.ZERO_BASELINE);

    const yoy = calculateYearOverYearChange({
      previousYear: 2021,
      currentYear: 2022,
      previousValue: 100,
      currentValue: 125,
    });
    expect(yoy.absoluteChange).toBe(25);
    expect(yoy.percentageChange).toBe(25);
    expect(calculateDataCoverage(19, 38)).toBe(0.5);

    const trend = generateHistoricalTrend({
      years: [2021, 2022],
      crimeRecords: [
        { id: "c1", districtId: "d1", categoryId: "cat1", datasetId: "ds1", year: 2021, registeredCases: 2000, dataStatus: "valid" },
        { id: "c2", districtId: "d1", categoryId: "cat1", datasetId: "ds1", year: 2022, registeredCases: 2200, dataStatus: "valid" },
      ],
      populationRecords: [
        { id: "p1", districtId: "d1", datasetId: "ds1", year: 2021, population: 1_000_000, dataStatus: "valid" },
        { id: "p2", districtId: "d1", datasetId: "ds1", year: 2022, population: 1_250_000, dataStatus: "valid" },
      ],
      expectedDistrictIds: ["d1"],
      expectedCategoryCount: 1,
    });
    expect(trend[0]?.ratePerLakh).toBe(200);
    expect(trend[1]?.ratePerLakh).toBe(176);
    expect(trend[1]?.casesYoYAbsolute).toBe(200);
    expect(trend[1]?.rateYoYAbsolute).toBe(-24);
  });

  it("ranks districts with tie-handling and separates unavailable metrics", () => {
    const ranked = rankByMetric([
      { districtId: "d1", value: 300 },
      { districtId: "d2", value: 300 },
      { districtId: "d3", value: 150 },
      { districtId: "d4", value: null },
    ]);
    expect(ranked[0]?.rank).toBe(1);
    expect(ranked[0]?.isTied).toBe(true);
    expect(ranked[1]?.rank).toBe(1);
    expect(ranked[2]?.rank).toBe(3);
    expect(ranked[3]?.rank).toBeNull();
  });

  it("detects duplicates, absent records, invalid fixtures, and compatibility mismatches", () => {
    const validation = validateDatasetRecords({
      populations: [INVALID_TEST_FIXTURES.zeroPopulationRecord].map((p, i) => ({
        ...p,
        id: `p-${i}`,
      })),
      crimes: [
        ...INVALID_TEST_FIXTURES.duplicateCrimeRecords.map((c, i) => ({
          ...c,
          id: `dup-${i}`,
        })),
        { ...INVALID_TEST_FIXTURES.negativeCasesRecord, id: "neg-1" },
      ],
      expectedDistrictIds: [INVALID_TEST_FIXTURES.negativeCasesRecord.districtId],
      expectedCategoryIds: [
        INVALID_TEST_FIXTURES.negativeCasesRecord.categoryId,
        "20000000-0000-4000-8000-000000000002",
      ],
      expectedYears: [2024],
    });

    expect(validation.hasBlockingErrors).toBe(true);
    const codes = new Set(validation.issues.map((i) => i.code));
    expect(codes.has(WARNING_CODES.INVALID_POPULATION)).toBe(true);
    expect(codes.has(WARNING_CODES.DUPLICATE_RECORD)).toBe(true);
    expect(codes.has(WARNING_CODES.INVALID_CRIME_COUNT)).toBe(true);
    expect(codes.has(WARNING_CODES.MISSING_CRIME_RECORD)).toBe(true);

    const compatIssues = validateComparisonCompatibility({
      leftDatasetVersion: "v1",
      rightDatasetVersion: "v2",
      leftYear: 2023,
      rightYear: 2024,
      leftCategoryId: "cat1",
      rightCategoryId: "cat2",
      leftBoundaryVersion: "b1",
      rightBoundaryVersion: "b2",
    });
    const compatCodes = new Set(compatIssues.map((i) => i.code));
    expect(compatCodes.has(WARNING_CODES.DATASET_VERSION_MISMATCH)).toBe(true);
    expect(compatCodes.has(WARNING_CODES.YEAR_MISMATCH)).toBe(true);
    expect(compatCodes.has(WARNING_CODES.CATEGORY_MISMATCH)).toBe(true);
    expect(compatCodes.has(WARNING_CODES.BOUNDARY_VERSION_MISMATCH)).toBe(true);

    // AggregateByDistrict also flags missing records cleanly
    const distAgg = aggregateByDistrict({
      crimeRecords: [],
      populationRecords: [],
      districtIds: ["d-missing"],
      expectedCategoryCount: 1,
    });
    expect(distAgg[0]?.isComplete).toBe(false);
    expect(distAgg[0]?.registeredCases).toBeNull();
  });
});
