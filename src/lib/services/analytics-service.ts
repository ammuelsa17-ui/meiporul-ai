import { z } from "zod";
import {
  aggregateByCategory,
  aggregateByDistrict,
  calculateStatewideRate,
  generateHistoricalTrend,
  rankByMetric,
} from "@/lib/analytics";
import type { CrimeStatisticsRepository } from "@/lib/database/contracts";
import { DatabaseRepositoryError } from "@/lib/database/errors";
import { buildStatisticalEvidence } from "@/lib/evidence";
import { explainCrimeRate, type DeterministicExplanation } from "@/lib/explanations";
import { validateDatasetRecords } from "@/lib/validation";
import type { Locale } from "@/types/domain";

const OverviewQuerySchema = z.object({
  year: z.number().int().min(2021).max(2025).default(2024),
  categoryId: z.union([z.literal("ALL"), z.string().uuid()]).default("ALL"),
  datasetVersion: z.string().trim().min(1).max(64).optional(),
  locale: z.enum(["en", "ta"]).default("en"),
});

const DistrictProfileQuerySchema = z.object({
  districtId: z.string().uuid(),
  year: z.number().int().min(2021).max(2025).default(2024),
  datasetVersion: z.string().trim().min(1).max(64).optional(),
  locale: z.enum(["en", "ta"]).default("en"),
});

const TrendsQuerySchema = z.object({
  districtId: z.string().uuid().optional(),
  categoryId: z.union([z.literal("ALL"), z.string().uuid()]).default("ALL"),
  datasetVersion: z.string().trim().min(1).max(64).optional(),
});

export async function getDashboardOverview(
  repo: CrimeStatisticsRepository,
  rawQuery: unknown
) {
  const query = OverviewQuerySchema.parse(rawQuery ?? {});
  const [dataset, districts, categories] = await Promise.all([
    repo.getActiveDataset(query.datasetVersion),
    repo.getDistricts(),
    repo.getCategories(),
  ]);

  const filterCategoryId =
    query.categoryId === "ALL" ? undefined : query.categoryId;

  const [populations, crimes] = await Promise.all([
    repo.getPopulationRecords({
      datasetVersion: dataset.version,
      year: query.year,
    }),
    repo.getCrimeStatistics({
      datasetVersion: dataset.version,
      year: query.year,
      categoryId: filterCategoryId,
    }),
  ]);

  const expectedCategoryCount = filterCategoryId ? 1 : categories.length;
  const validation = validateDatasetRecords({
    populations,
    crimes,
    expectedDatasetId: dataset.id,
  });

  const statewide = calculateStatewideRate({
    crimeRecords: crimes,
    populationRecords: populations,
    expectedDistrictIds: districts.map((d) => d.id),
    expectedCategoryCount,
    contextRef: `overview:${query.year}`,
  });

  const districtAggs = aggregateByDistrict({
    crimeRecords: crimes,
    populationRecords: populations,
    districtIds: districts.map((d) => d.id),
    expectedCategoryCount,
  });

  const topByRate = rankByMetric(
    districtAggs.map((d) => ({ districtId: d.districtId, value: d.ratePerLakh })),
    "desc"
  );

  const evidence = buildStatisticalEvidence({
    datasetVersion: dataset.version,
    districtIds: statewide.includedDistrictIds,
    categoryId: query.categoryId,
    years: [query.year],
    sourceRecordIds: crimes.map((c) => c.id),
    metricName: "statewide_rate_per_lakh",
    metricValue: statewide.ratePerLakh,
    unit: "per_100k_population",
    formulaId: "FORMULA_STATEWIDE_WEIGHTED_RATE_V1",
    calculationInputs: {
      totalRegisteredCases: statewide.totalRegisteredCases,
      totalApplicablePopulation: statewide.totalApplicablePopulation,
    },
    dataCoverage: {
      includedCount: statewide.includedDistrictIds.length,
      expectedCount: districts.length,
      isComplete: statewide.isCompleteCoverage,
    },
    warnings: statewide.warnings,
  });

  return {
    datasetVersion: dataset.version,
    isSynthetic: true as const,
    year: query.year,
    categoryId: query.categoryId,
    statewide,
    districtCount: districts.length,
    topDistrictsByRate: topByRate.slice(0, 10),
    validationIssues: validation.issues,
    evidence,
  };
}

export async function getDistrictProfile(
  repo: CrimeStatisticsRepository,
  rawQuery: unknown
) {
  const query = DistrictProfileQuerySchema.parse(rawQuery);
  const [dataset, district, categories] = await Promise.all([
    repo.getActiveDataset(query.datasetVersion),
    repo.getDistrictById(query.districtId),
    repo.getCategories(),
  ]);

  if (!district) {
    throw new DatabaseRepositoryError(
      "NOT_FOUND",
      `District '${query.districtId}' not found.`,
      404
    );
  }

  const [populations, crimes] = await Promise.all([
    repo.getPopulationRecords({
      datasetVersion: dataset.version,
      districtId: district.id,
      year: query.year,
    }),
    repo.getCrimeStatistics({
      datasetVersion: dataset.version,
      districtId: district.id,
      year: query.year,
    }),
  ]);

  const agg = aggregateByDistrict({
    crimeRecords: crimes,
    populationRecords: populations,
    districtIds: [district.id],
    expectedCategoryCount: categories.length,
  })[0]!;

  const explanation: DeterministicExplanation = explainCrimeRate({
    locale: query.locale as Locale,
    districtName: query.locale === "ta" ? district.nameTa : district.nameEn,
    registeredCases: agg.registeredCases,
    population: agg.population,
    ratePerLakh: agg.ratePerLakh,
  });

  return {
    datasetVersion: dataset.version,
    isSynthetic: true as const,
    district,
    year: query.year,
    metrics: agg,
    explanation,
  };
}

export async function getCategoryBreakdown(
  repo: CrimeStatisticsRepository,
  rawQuery: unknown
) {
  const query = OverviewQuerySchema.parse(rawQuery ?? {});
  const [dataset, districts, categories] = await Promise.all([
    repo.getActiveDataset(query.datasetVersion),
    repo.getDistricts(),
    repo.getCategories(),
  ]);

  const [populations, crimes] = await Promise.all([
    repo.getPopulationRecords({
      datasetVersion: dataset.version,
      year: query.year,
    }),
    repo.getCrimeStatistics({
      datasetVersion: dataset.version,
      year: query.year,
    }),
  ]);

  const breakdown = aggregateByCategory({
    crimeRecords: crimes,
    populationRecords: populations,
    categoryIds: categories.map((c) => c.id),
    expectedDistrictCount: districts.length,
  });

  return {
    datasetVersion: dataset.version,
    isSynthetic: true as const,
    year: query.year,
    categories: breakdown,
  };
}

export async function getHistoricalTrends(
  repo: CrimeStatisticsRepository,
  rawQuery: unknown
) {
  const query = TrendsQuerySchema.parse(rawQuery ?? {});
  const [dataset, districts, categories] = await Promise.all([
    repo.getActiveDataset(query.datasetVersion),
    repo.getDistricts(),
    repo.getCategories(),
  ]);

  const filterCategoryId =
    query.categoryId === "ALL" ? undefined : query.categoryId;

  const [populations, crimes] = await Promise.all([
    repo.getPopulationRecords({
      datasetVersion: dataset.version,
      districtId: query.districtId,
    }),
    repo.getCrimeStatistics({
      datasetVersion: dataset.version,
      districtId: query.districtId,
      categoryId: filterCategoryId,
    }),
  ]);

  const expectedDistrictIds = query.districtId
    ? [query.districtId]
    : districts.map((d) => d.id);
  const expectedCategoryCount = filterCategoryId ? 1 : categories.length;

  const trend = generateHistoricalTrend({
    years: [2021, 2022, 2023, 2024, 2025],
    crimeRecords: crimes,
    populationRecords: populations,
    expectedDistrictIds,
    expectedCategoryCount,
  });

  return {
    datasetVersion: dataset.version,
    isSynthetic: true as const,
    districtId: query.districtId ?? "ALL",
    categoryId: query.categoryId,
    trend,
  };
}

export async function getGisMetricLayer(
  repo: CrimeStatisticsRepository,
  rawQuery: unknown
) {
  const query = OverviewQuerySchema.parse(rawQuery ?? {});
  const [dataset, districts, categories] = await Promise.all([
    repo.getActiveDataset(query.datasetVersion),
    repo.getDistricts(),
    repo.getCategories(),
  ]);

  const filterCategoryId =
    query.categoryId === "ALL" ? undefined : query.categoryId;

  const [populations, crimes] = await Promise.all([
    repo.getPopulationRecords({
      datasetVersion: dataset.version,
      year: query.year,
    }),
    repo.getCrimeStatistics({
      datasetVersion: dataset.version,
      year: query.year,
      categoryId: filterCategoryId,
    }),
  ]);

  const districtAggs = aggregateByDistrict({
    crimeRecords: crimes,
    populationRecords: populations,
    districtIds: districts.map((d) => d.id),
    expectedCategoryCount: filterCategoryId ? 1 : categories.length,
  });

  const districtMap = new Map(districts.map((d) => [d.id, d]));

  return {
    datasetVersion: dataset.version,
    isSynthetic: true as const,
    year: query.year,
    categoryId: query.categoryId,
    features: districtAggs.map((agg) => {
      const dist = districtMap.get(agg.districtId)!;
      return {
        districtId: dist.id,
        districtCode: dist.districtCode,
        nameEn: dist.nameEn,
        nameTa: dist.nameTa,
        boundaryVersion: dist.boundaryVersion,
        registeredCases: agg.registeredCases,
        population: agg.population,
        ratePerLakh: agg.ratePerLakh,
        isComplete: agg.isComplete,
        warnings: agg.warnings,
      };
    }),
  };
}
