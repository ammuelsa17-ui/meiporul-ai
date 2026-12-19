import type { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api/response";
import { assertCsrfOrigin, requireDemoRole } from "@/lib/auth";
import { createDemoWorkspaceRepository } from "@/lib/database/factory";

export async function POST(request: NextRequest) {
  try {
    assertCsrfOrigin(request);
    const ctx = await requireDemoRole(request, "admin:demo_console");
    const repo = createDemoWorkspaceRepository();
    await repo.resetWorkspace(ctx.session.id);

    return apiSuccess({
      data: { reset: true, sessionId: ctx.session.id },
      datasetVersion: "synth-tn-v1.0.0",
      cacheControl: "private, no-store",
    });
  } catch (err) {
    return apiError(err);
  }
}
