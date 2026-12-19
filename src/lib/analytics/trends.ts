import type { CrimeStatisticRecord, PopulationRecord } from "@/types/domain";
import { calculateStatewideRate } from "@/lib/analytics/aggregation";
import { calculateYearOverYearChange } from "@/lib/analytics/metrics";
import type { HistoricalTrendPoint } from "@/lib/analytics/types";

export function generateHistoricalTrend(params: {
  years: readonly number[];
  crimeRecords: readonly CrimeStatisticRecord[];
  populationRecords: readonly PopulationRecord[];
  expectedDistrictIds: readonly string[];
  expectedCategoryCount: number;
}): HistoricalTrendPoint[] {
  const sortedYears = [...params.years].sort((a, b) => a - b);
  const points: HistoricalTrendPoint[] = [];

  for (let i = 0; i < sortedYears.length; i += 1) {
    const year = sortedYears[i]!;
    const yearCrimes = params.crimeRecords.filter((c) => c.year === year);
    const yearPops = params.populationRecords.filter((p) => p.year === year);

    const statewide = calculateStatewideRate({
      crimeRecords: yearCrimes,
      populationRecords: yearPops,
      expectedDistrictIds: params.expectedDistrictIds,
      expectedCategoryCount: params.expectedCategoryCount,
      contextRef: `trend:${year}`,
    });

    const cases =
      statewide.includedDistrictIds.length > 0
        ? statewide.totalRegisteredCases
        : null;
    const population =
      statewide.includedDistrictIds.length > 0
        ? statewide.totalApplicablePopulation
        : null;

    const prev = i > 0 ? points[i - 1]! : null;
    const casesYoY = prev
      ? calculateYearOverYearChange({
          previousYear: prev.year,
          currentYear: year,
          previousValue: prev.registeredCases,
          currentValue: cases,
          recordRef: `trend:cases:${prev.year}-${year}`,
        })
      : null;

    const rateYoY = prev
      ? calculateYearOverYearChange({
          previousYear: prev.year,
          currentYear: year,
          previousValue: prev.ratePerLakh,
          currentValue: statewide.ratePerLakh,
          recordRef: `trend:rate:${prev.year}-${year}`,
        })
      : null;

    points.push({
      year,
      registeredCases: cases,
      population,
      ratePerLakh: statewide.ratePerLakh,
      casesYoYAbsolute: casesYoY?.absoluteChange ?? null,
      casesYoYPercent: casesYoY?.percentageChange ?? null,
      rateYoYAbsolute: rateYoY?.absoluteChange ?? null,
      rateYoYPercent: rateYoY?.percentageChange ?? null,
      isCompleteCoverage: statewide.isCompleteCoverage,
      warnings: [
        ...statewide.warnings,
        ...(casesYoY?.warnings ?? []),
        ...(rateYoY?.warnings ?? []),
      ],
    });
  }

  return points;
}
