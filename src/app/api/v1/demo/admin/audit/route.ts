import type { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api/response";
import { requireDemoRole } from "@/lib/auth";
import { createDemoWorkspaceRepository } from "@/lib/database/factory";

export async function GET(request: NextRequest) {
  try {
    const ctx = await requireDemoRole(request, "admin:demo_console");
    const repo = createDemoWorkspaceRepository();
    const logs = await repo.listAuditLogs(ctx.session.id);

    return apiSuccess({
      data: { auditLogs: logs },
      datasetVersion: "synth-tn-v1.0.0",
      cacheControl: "private, no-store",
    });
  } catch (err) {
    return apiError(err);
  }
}
