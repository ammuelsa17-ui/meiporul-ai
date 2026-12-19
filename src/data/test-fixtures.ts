/**
 * Curated Statistical Demonstration Scenarios (A-F) and Intentionally Invalid Fixtures.
 * Kept strictly separate from database seed records for isolated engine & validation testing.
 */

export const CURATED_SCENARIOS = {
  scenarioA_rankingReversal: {
    description:
      "District A has higher raw registered cases (12,000 vs 6,000) but lower rate per lakh (300 vs 600) due to 4x population.",
    districtA: {
      districtCode: "FIXTURE-DIST-A",
      population: 4_000_000,
      registeredCases: 12_000,
      expectedRatePerLakh: 300,
    },
    districtB: {
      districtCode: "FIXTURE-DIST-B",
      population: 1_000_000,
      registeredCases: 6_000,
      expectedRatePerLakh: 600,
    },
    expectedOutcome: "RANKING_REVERSAL_DETECTED",
  },
  scenarioB_missingPopulation: {
    description: "Registered cases exist, but population is unavailable (null).",
    record: {
      districtCode: "FIXTURE-DIST-C",
      year: 2023,
      registeredCases: 450,
      population: null as number | null,
      dataStatus: "missing" as const,
    },
    expectedOutcome: "NORMALIZED_RATE_UNAVAILABLE",
  },
  scenarioC_zeroRegisteredCases: {
    description: "Valid record with 0 registered cases and positive population.",
    record: {
      districtCode: "FIXTURE-DIST-D",
      year: 2023,
      registeredCases: 0,
      population: 850_000,
      dataStatus: "valid" as const,
    },
    expectedRatePerLakh: 0,
    expectedOutcome: "VALID_ZERO_RATE",
  },
  scenarioD_missingCrimeRecord: {
    description: "Required district-year-category record is missing (null).",
    record: {
      districtCode: "FIXTURE-DIST-E",
      categoryCode: "CAT_CYBERCRIME",
      year: 2022,
      registeredCases: null as number | null,
      dataStatus: "missing" as const,
    },
    expectedOutcome: "INCOMPLETE_COVERAGE_WARNING",
  },
  scenarioE_mismatchedYears: {
    description: "Two district records belong to different reporting years.",
    left: { districtCode: "FIXTURE-DIST-A", year: 2023, registeredCases: 1200 },
    right: { districtCode: "FIXTURE-DIST-B", year: 2024, registeredCases: 1100 },
    expectedOutcome: "COMPARISON_YEAR_MISMATCH_WARNING",
  },
  scenarioF_historicalNormalization: {
    description:
      "Registered case counts increase from 2021 to 2025 while population-adjusted rate per lakh decreases.",
    series: [
      { year: 2021, registeredCases: 2_000, population: 1_000_000, expectedRatePerLakh: 200 },
      { year: 2025, registeredCases: 2_200, population: 1_250_000, expectedRatePerLakh: 176 },
    ],
    expectedOutcome: "ABSOLUTE_UP_RATE_DOWN",
  },
} as const;

export const INVALID_TEST_FIXTURES = {
  negativeCasesRecord: {
    districtId: "10000000-0000-4000-8000-000000000001",
    categoryId: "20000000-0000-4000-8000-000000000001",
    datasetId: "50000000-0000-4000-8000-000000000001",
    year: 2024,
    registeredCases: -5,
    dataStatus: "invalid" as const,
  },
  zeroPopulationRecord: {
    districtId: "10000000-0000-4000-8000-000000000001",
    datasetId: "50000000-0000-4000-8000-000000000001",
    year: 2024,
    population: 0,
    dataStatus: "invalid" as const,
  },
  duplicateCrimeRecords: [
    {
      districtId: "10000000-0000-4000-8000-000000000001",
      categoryId: "20000000-0000-4000-8000-000000000001",
      datasetId: "50000000-0000-4000-8000-000000000001",
      year: 2024,
      registeredCases: 12,
      dataStatus: "valid" as const,
    },
    {
      districtId: "10000000-0000-4000-8000-000000000001",
      categoryId: "20000000-0000-4000-8000-000000000001",
      datasetId: "50000000-0000-4000-8000-000000000001",
      year: 2024,
      registeredCases: 14,
      dataStatus: "valid" as const,
    },
  ],
  mismatchedDatasetVersions: ["synth-tn-v1.0.0", "synth-tn-v0.9.0-legacy"],
} as const;
