import { apiError, apiSuccess } from "@/lib/api/response";
import { createStatisticsRepository } from "@/lib/database/factory";

export async function GET() {
  try {
    const repo = createStatisticsRepository();
    const [districts, categories, active] = await Promise.all([
      repo.getDistricts(),
      repo.getCategories(),
      repo.getActiveDataset(),
    ]);
    return apiSuccess({
      data: { districts, categories },
      datasetVersion: active.version,
      cacheControl: "public, max-age=300, stale-while-revalidate=600",
    });
  } catch (err) {
    return apiError(err);
  }
}
