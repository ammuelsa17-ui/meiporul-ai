import type { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api/response";
import { createStatisticsRepository } from "@/lib/database/factory";
import { getDistrictProfile } from "@/lib/services/analytics-service";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const sp = request.nextUrl.searchParams;
    const yearParam = sp.get("year");
    const localeParam = sp.get("locale");
    const datasetVersion = sp.get("datasetVersion") ?? undefined;

    const repo = createStatisticsRepository();
    const profile = await getDistrictProfile(repo, {
      districtId: id,
      year: yearParam ? Number(yearParam) : undefined,
      locale: localeParam ?? undefined,
      datasetVersion,
    });

    return apiSuccess({
      data: profile,
      datasetVersion: profile.datasetVersion,
      warnings: profile.metrics.warnings,
      cacheControl: "public, max-age=120, stale-while-revalidate=300",
    });
  } catch (err) {
    return apiError(err);
  }
}
