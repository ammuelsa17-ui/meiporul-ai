import type { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api/response";
import { createStatisticsRepository } from "@/lib/database/factory";
import {
  getCategoryBreakdown,
  getDashboardOverview,
} from "@/lib/services/analytics-service";

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const yearParam = sp.get("year");
    const categoryId = sp.get("categoryId") ?? undefined;
    const locale = sp.get("locale") ?? undefined;
    const datasetVersion = sp.get("datasetVersion") ?? undefined;

    const repo = createStatisticsRepository();
    const query = {
      year: yearParam ? Number(yearParam) : undefined,
      categoryId,
      locale,
      datasetVersion,
    };

    const [overview, categories] = await Promise.all([
      getDashboardOverview(repo, query),
      getCategoryBreakdown(repo, query),
    ]);

    return apiSuccess({
      data: { overview, categoryBreakdown: categories.categories },
      datasetVersion: overview.datasetVersion,
      warnings: overview.validationIssues,
      cacheControl: "public, max-age=120, stale-while-revalidate=300",
    });
  } catch (err) {
    return apiError(err);
  }
}
