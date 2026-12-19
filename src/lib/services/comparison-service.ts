import { z } from "zod";
import { aggregateByDistrict } from "@/lib/analytics";
import { compareDistricts } from "@/lib/comparison";
import type { CrimeStatisticsRepository } from "@/lib/database/contracts";
import { DatabaseRepositoryError } from "@/lib/database/errors";
import { explainDistrictComparison } from "@/lib/explanations";

const CompareServiceInputSchema = z.object({
  districtAId: z.string().uuid(),
  districtBId: z.string().uuid(),
  yearA: z.number().int().min(2021).max(2025).default(2024),
  yearB: z.number().int().min(2021).max(2025).optional(),
  categoryId: z.union([z.literal("ALL"), z.string().uuid()]).default("ALL"),
  datasetVersion: z.string().trim().min(1).max(64).optional(),
  locale: z.enum(["en", "ta"]).default("en"),
});

export async function compareDistrictsService(
  repo: CrimeStatisticsRepository,
  rawInput: unknown
) {
  const input = CompareServiceInputSchema.parse(rawInput);
  const yearB = input.yearB ?? input.yearA;

  const [dataset, distA, distB, categories] = await Promise.all([
    repo.getActiveDataset(input.datasetVersion),
    repo.getDistrictById(input.districtAId),
    repo.getDistrictById(input.districtBId),
    repo.getCategories(),
  ]);

  if (!distA || !distB) {
    throw new DatabaseRepositoryError(
      "NOT_FOUND",
      "One or both requested districts were not found.",
      404
    );
  }

  const filterCat = input.categoryId === "ALL" ? undefined : input.categoryId;
  const expectedCatCount = filterCat ? 1 : categories.length;

  const [popA, crimesA, popB, crimesB] = await Promise.all([
    repo.getPopulationRecords({
      datasetVersion: dataset.version,
      districtId: distA.id,
      year: input.yearA,
    }),
    repo.getCrimeStatistics({
      datasetVersion: dataset.version,
      districtId: distA.id,
      year: input.yearA,
      categoryId: filterCat,
    }),
    repo.getPopulationRecords({
      datasetVersion: dataset.version,
      districtId: distB.id,
      year: yearB,
    }),
    repo.getCrimeStatistics({
      datasetVersion: dataset.version,
      districtId: distB.id,
      year: yearB,
      categoryId: filterCat,
    }),
  ]);

  const aggA = aggregateByDistrict({
    crimeRecords: crimesA,
    populationRecords: popA,
    districtIds: [distA.id],
    expectedCategoryCount: expectedCatCount,
  })[0]!;

  const aggB = aggregateByDistrict({
    crimeRecords: crimesB,
    populationRecords: popB,
    districtIds: [distB.id],
    expectedCategoryCount: expectedCatCount,
  })[0]!;

  const comparison = compareDistricts({
    districtA: {
      districtId: distA.id,
      districtCode: distA.districtCode,
      nameEn: distA.nameEn,
      nameTa: distA.nameTa,
      boundaryVersion: distA.boundaryVersion,
      datasetVersion: dataset.version,
      year: input.yearA,
      categoryId: input.categoryId,
      registeredCases: aggA.registeredCases,
      population: aggA.population,
      sourceRecordIds: crimesA.map((c) => c.id),
      isCompleteCoverage: aggA.isComplete,
    },
    districtB: {
      districtId: distB.id,
      districtCode: distB.districtCode,
      nameEn: distB.nameEn,
      nameTa: distB.nameTa,
      boundaryVersion: distB.boundaryVersion,
      datasetVersion: dataset.version,
      year: yearB,
      categoryId: input.categoryId,
      registeredCases: aggB.registeredCases,
      population: aggB.population,
      sourceRecordIds: crimesB.map((c) => c.id),
      isCompleteCoverage: aggB.isComplete,
    },
  });

  const explanation = explainDistrictComparison(input.locale, comparison);

  return {
    comparison,
    explanation,
  };
}
