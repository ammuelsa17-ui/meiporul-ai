import { apiError, apiSuccess } from "@/lib/api/response";
import { createStatisticsRepository } from "@/lib/database/factory";

export async function GET() {
  try {
    const repo = createStatisticsRepository();
    const [datasets, active] = await Promise.all([
      repo.getDatasets(),
      repo.getActiveDataset(),
    ]);
    return apiSuccess({
      data: { datasets },
      datasetVersion: active.version,
      cacheControl: "public, max-age=300, stale-while-revalidate=600",
    });
  } catch (err) {
    return apiError(err);
  }
}
