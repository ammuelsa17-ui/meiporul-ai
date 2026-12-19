import type { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api/response";
import { createStatisticsRepository } from "@/lib/database/factory";
import { getGisMetricLayer } from "@/lib/services/analytics-service";

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const yearParam = sp.get("year");
    const categoryId = sp.get("categoryId") ?? undefined;
    const locale = sp.get("locale") ?? undefined;
    const datasetVersion = sp.get("datasetVersion") ?? undefined;

    const repo = createStatisticsRepository();
    const layer = await getGisMetricLayer(repo, {
      year: yearParam ? Number(yearParam) : undefined,
      categoryId,
      locale,
      datasetVersion,
    });

    return apiSuccess({
      data: layer,
      datasetVersion: layer.datasetVersion,
      cacheControl: "public, max-age=120, stale-while-revalidate=300",
    });
  } catch (err) {
    return apiError(err);
  }
}
