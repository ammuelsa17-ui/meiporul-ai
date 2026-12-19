import type { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api/response";
import { assertCsrfOrigin, requireDemoRole } from "@/lib/auth";
import { createDemoWorkspaceRepository } from "@/lib/database/factory";

export async function POST(request: NextRequest) {
  try {
    assertCsrfOrigin(request);
    const ctx = await requireDemoRole(request, "notifications:manage");
    const repo = createDemoWorkspaceRepository();
    const markedCount = await repo.markAllNotificationsRead(ctx.session.id);

    return apiSuccess({
      data: { markedCount },
      datasetVersion: "synth-tn-v1.0.0",
      cacheControl: "private, no-store",
    });
  } catch (err) {
    return apiError(err);
  }
}
