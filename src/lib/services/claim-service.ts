import { z } from "zod";
import { aggregateByDistrict } from "@/lib/analytics";
import {
  StructuredClaimSchema,
  validateStructuredClaim,
  type ClaimSubjectData,
} from "@/lib/claims";
import type { CrimeStatisticsRepository } from "@/lib/database/contracts";
import { DatabaseRepositoryError } from "@/lib/database/errors";
import { explainClaimVerdict } from "@/lib/explanations";

const LocaleSchema = z.enum(["en", "ta"]).default("en");

export async function validateClaimService(
  repo: CrimeStatisticsRepository,
  rawClaim: unknown,
  rawLocale: unknown = "en"
) {
  const claim = StructuredClaimSchema.parse(rawClaim);
  const locale = LocaleSchema.parse(rawLocale);

  const [dataset, subjectDistrict, categories] = await Promise.all([
    repo.getActiveDataset(claim.datasetVersion),
    repo.getDistrictById(claim.subjectDistrictId),
    repo.getCategories(),
  ]);

  if (!subjectDistrict) {
    throw new DatabaseRepositoryError(
      "NOT_FOUND",
      `Subject district '${claim.subjectDistrictId}' not found.`,
      404
    );
  }

  const filterCat = claim.categoryId === "ALL" ? undefined : claim.categoryId;
  const expectedCatCount = filterCat ? 1 : categories.length;

  const [subPops, subCrimes] = await Promise.all([
    repo.getPopulationRecords({
      datasetVersion: dataset.version,
      districtId: subjectDistrict.id,
      year: claim.year,
    }),
    repo.getCrimeStatistics({
      datasetVersion: dataset.version,
      districtId: subjectDistrict.id,
      year: claim.year,
      categoryId: filterCat,
    }),
  ]);

  const subAgg = aggregateByDistrict({
    crimeRecords: subCrimes,
    populationRecords: subPops,
    districtIds: [subjectDistrict.id],
    expectedCategoryCount: expectedCatCount,
  })[0]!;

  const subjectData: ClaimSubjectData = {
    districtId: subjectDistrict.id,
    year: claim.year,
    categoryId: claim.categoryId,
    registeredCases: subAgg.registeredCases,
    population: subAgg.population,
    sourceRecordIds: subCrimes.map((c) => c.id),
  };

  let comparisonData: ClaimSubjectData | null = null;
  const compDistrictId = claim.comparisonDistrictId ?? claim.subjectDistrictId;
  const compYear = claim.comparisonYear ?? claim.year;

  if (claim.comparisonDistrictId || claim.comparisonYear) {
    const compDistrict = await repo.getDistrictById(compDistrictId);
    if (!compDistrict) {
      throw new DatabaseRepositoryError(
        "NOT_FOUND",
        `Comparison district '${compDistrictId}' not found.`,
        404
      );
    }

    const [compPops, compCrimes] = await Promise.all([
      repo.getPopulationRecords({
        datasetVersion: dataset.version,
        districtId: compDistrict.id,
        year: compYear,
      }),
      repo.getCrimeStatistics({
        datasetVersion: dataset.version,
        districtId: compDistrict.id,
        year: compYear,
        categoryId: filterCat,
      }),
    ]);

    const compAgg = aggregateByDistrict({
      crimeRecords: compCrimes,
      populationRecords: compPops,
      districtIds: [compDistrict.id],
      expectedCategoryCount: expectedCatCount,
    })[0]!;

    comparisonData = {
      districtId: compDistrict.id,
      year: compYear,
      categoryId: claim.categoryId,
      registeredCases: compAgg.registeredCases,
      population: compAgg.population,
      sourceRecordIds: compCrimes.map((c) => c.id),
    };
  }

  const result = validateStructuredClaim({
    rawInput: claim,
    subjectData,
    comparisonData,
  });

  const explanation = explainClaimVerdict(locale, result);

  return {
    result,
    explanation,
  };
}
