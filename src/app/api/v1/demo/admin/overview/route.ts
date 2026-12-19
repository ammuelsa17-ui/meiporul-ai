import type { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api/response";
import { requireDemoRole } from "@/lib/auth";
import {
  createDemoWorkspaceRepository,
  createStatisticsRepository,
} from "@/lib/database/factory";

export async function GET(request: NextRequest) {
  try {
    const ctx = await requireDemoRole(request, "admin:demo_console");
    const workspaceRepo = createDemoWorkspaceRepository();
    const statsRepo = createStatisticsRepository();

    const [
      comparisons,
      claims,
      notifications,
      templates,
      dataset,
      districts,
      categories,
    ] = await Promise.all([
      workspaceRepo.listSavedComparisons(ctx.session.id),
      workspaceRepo.listSavedClaims(ctx.session.id),
      workspaceRepo.listNotifications(ctx.session.id),
      workspaceRepo.listNotificationTemplates(),
      statsRepo.getActiveDataset(),
      statsRepo.getDistricts(),
      statsRepo.getCategories(),
    ]);

    const qualityIssues = await statsRepo.getDataQualityIssues(dataset.id);

    return apiSuccess({
      data: {
        workspaceSummary: {
          savedComparisons: comparisons.length,
          savedClaims: claims.length,
          notifications: notifications.length,
          sessionExpiresAt: ctx.session.expiresAt,
          role: ctx.session.role,
        },
        datasetInfo: {
          version: dataset.version,
          isSynthetic: dataset.isSynthetic,
          districtCount: districts.length,
          categoryCount: categories.length,
          qualityIssues,
        },
        templates,
      },
      datasetVersion: dataset.version,
      cacheControl: "private, no-store",
    });
  } catch (err) {
    return apiError(err);
  }
}
