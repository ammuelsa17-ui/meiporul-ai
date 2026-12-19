import type { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api/response";
import { createStatisticsRepository } from "@/lib/database/factory";
import { getHistoricalTrends } from "@/lib/services/analytics-service";

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const districtId = sp.get("districtId") ?? undefined;
    const categoryId = sp.get("categoryId") ?? undefined;
    const datasetVersion = sp.get("datasetVersion") ?? undefined;

    const repo = createStatisticsRepository();
    const trends = await getHistoricalTrends(repo, {
      districtId,
      categoryId,
      datasetVersion,
    });

    return apiSuccess({
      data: trends,
      datasetVersion: trends.datasetVersion,
      cacheControl: "public, max-age=120, stale-while-revalidate=300",
    });
  } catch (err) {
    return apiError(err);
  }
}
