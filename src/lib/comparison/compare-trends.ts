import type { HistoricalTrendPoint } from "@/lib/analytics/types";
import { calculatePercentageDifference } from "@/lib/analytics/metrics";

export interface TrendComparisonPoint {
  year: number;
  districtACases: number | null;
  districtBCases: number | null;
  districtARate: number | null;
  districtBRate: number | null;
  rateGap: number | null;
}

export function compareDistrictTrends(params: {
  trendA: readonly HistoricalTrendPoint[];
  trendB: readonly HistoricalTrendPoint[];
}): TrendComparisonPoint[] {
  const byYearB = new Map(params.trendB.map((p) => [p.year, p]));
  const years = Array.from(
    new Set([...params.trendA.map((p) => p.year), ...params.trendB.map((p) => p.year)])
  ).sort((a, b) => a - b);

  const byYearA = new Map(params.trendA.map((p) => [p.year, p]));

  return years.map((year) => {
    const a = byYearA.get(year);
    const b = byYearB.get(year);
    const diff = calculatePercentageDifference(
      a?.ratePerLakh ?? null,
      b?.ratePerLakh ?? null,
      `trend-compare:${year}`
    );

    return {
      year,
      districtACases: a?.registeredCases ?? null,
      districtBCases: b?.registeredCases ?? null,
      districtARate: a?.ratePerLakh ?? null,
      districtBRate: b?.ratePerLakh ?? null,
      rateGap: diff.absoluteDifference,
    };
  });
}
