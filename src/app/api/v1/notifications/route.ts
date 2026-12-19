import type { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api/response";
import { requireDemoRole } from "@/lib/auth";
import { createDemoWorkspaceRepository } from "@/lib/database/factory";

export async function GET(request: NextRequest) {
  try {
    const ctx = await requireDemoRole(request, "notifications:manage");
    const repo = createDemoWorkspaceRepository();
    const [notifications, templates] = await Promise.all([
      repo.listNotifications(ctx.session.id),
      repo.listNotificationTemplates(),
    ]);
    const unreadCount = notifications.filter((n) => n.readAt === null).length;

    return apiSuccess({
      data: { notifications, unreadCount, templates },
      datasetVersion: "synth-tn-v1.0.0",
      cacheControl: "private, no-store",
    });
  } catch (err) {
    return apiError(err);
  }
}
