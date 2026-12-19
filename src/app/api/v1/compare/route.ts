import type { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api/response";
import { createStatisticsRepository } from "@/lib/database/factory";
import { getHistoricalTrends } from "@/lib/services/analytics-service";
import { compareDistrictsService } from "@/lib/services/comparison-service";

const CompareQuerySchema = z.object({
  districtA: z.string().uuid(),
  districtB: z.string().uuid(),
  year: z.coerce.number().int().min(2021).max(2025).default(2024),
  yearB: z.coerce.number().int().min(2021).max(2025).optional(),
  category: z.union([z.literal("ALL"), z.string().uuid()]).default("ALL"),
  metric: z.enum(["rate", "cases"]).default("rate"),
  datasetVersion: z.string().trim().min(1).max(64).optional(),
  locale: z.enum(["en", "ta"]).default("en"),
});

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const query = CompareQuerySchema.parse({
      districtA: sp.get("districtA"),
      districtB: sp.get("districtB"),
      year: sp.get("year") ?? 2024,
      yearB: sp.get("yearB") ?? undefined,
      category: sp.get("category") ?? "ALL",
      metric: sp.get("metric") ?? "rate",
      datasetVersion: sp.get("datasetVersion") ?? undefined,
      locale: sp.get("locale") ?? "en",
    });

    const repo = createStatisticsRepository();
    const [cmpResult, trendA, trendB] = await Promise.all([
      compareDistrictsService(repo, {
        districtAId: query.districtA,
        districtBId: query.districtB,
        yearA: query.year,
        yearB: query.yearB,
        categoryId: query.category,
        datasetVersion: query.datasetVersion,
        locale: query.locale,
      }),
      getHistoricalTrends(repo, {
        districtId: query.districtA,
        categoryId: query.category,
        datasetVersion: query.datasetVersion,
      }),
      getHistoricalTrends(repo, {
        districtId: query.districtB,
        categoryId: query.category,
        datasetVersion: query.datasetVersion,
      }),
    ]);

    return apiSuccess({
      data: {
        metric: query.metric,
        comparison: cmpResult.comparison,
        explanation: cmpResult.explanation,
        trends: {
          districtA: trendA.trend,
          districtB: trendB.trend,
        },
      },
      datasetVersion: cmpResult.comparison.datasetVersion,
      warnings: cmpResult.comparison.warnings,
      cacheControl: "public, max-age=120, stale-while-revalidate=300",
    });
  } catch (err) {
    return apiError(err);
  }
}
