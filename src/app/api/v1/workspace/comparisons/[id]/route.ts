import type { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api/response";
import { assertCsrfOrigin, requireDemoRole } from "@/lib/auth";
import { DatabaseRepositoryError } from "@/lib/database/errors";
import { createDemoWorkspaceRepository } from "@/lib/database/factory";

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    assertCsrfOrigin(request);
    const ctx = await requireDemoRole(request, "workspace:write");
    const { id } = await context.params;
    const repo = createDemoWorkspaceRepository();
    const deleted = await repo.deleteSavedComparison(ctx.session.id, id);

    if (!deleted) {
      throw new DatabaseRepositoryError(
        "NOT_FOUND",
        "Saved comparison not found in current session.",
        404
      );
    }

    return apiSuccess({
      data: { deleted: true, id },
      datasetVersion: "synth-tn-v1.0.0",
      cacheControl: "private, no-store",
    });
  } catch (err) {
    return apiError(err);
  }
}
