import type { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api/response";
import { assertCsrfOrigin, requireDemoRole } from "@/lib/auth";
import { createDemoWorkspaceRepository } from "@/lib/database/factory";
import { readBoundedJsonBody } from "@/lib/security/request-guard";

const UpdatePreferencesSchema = z
  .object({
    locale: z.enum(["en", "ta"]).optional(),
    theme: z.enum(["light", "dark"]).optional(),
    defaultYear: z.number().int().min(2021).max(2025).optional(),
    defaultCategory: z.union([z.literal("ALL"), z.string().uuid()]).optional(),
    defaultMetric: z.enum(["rate", "cases"]).optional(),
    notificationPreferences: z
      .object({
        in_app: z.boolean().optional(),
        email_preview: z.boolean().optional(),
        sms_preview: z.boolean().optional(),
        push_preview: z.boolean().optional(),
      })
      .strict()
      .optional(),
  })
  .strict();

export async function GET(request: NextRequest) {
  try {
    const ctx = await requireDemoRole(request, "workspace:read");
    const repo = createDemoWorkspaceRepository();
    const preferences = await repo.getPreferences(ctx.session.id);
    return apiSuccess({
      data: { preferences },
      datasetVersion: "synth-tn-v1.0.0",
      cacheControl: "private, no-store",
    });
  } catch (err) {
    return apiError(err);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    assertCsrfOrigin(request);
    const ctx = await requireDemoRole(request, "workspace:write");
    const raw = await readBoundedJsonBody(request, 8192);
    const body = UpdatePreferencesSchema.parse(raw);

    const repo = createDemoWorkspaceRepository();
    const current = await repo.getPreferences(ctx.session.id);
    const updated = await repo.updatePreferences(ctx.session.id, {
      ...body,
      notificationPreferences: body.notificationPreferences
        ? {
            ...current.notificationPreferences,
            ...body.notificationPreferences,
          }
        : undefined,
    });

    return apiSuccess({
      data: { preferences: updated },
      datasetVersion: "synth-tn-v1.0.0",
      cacheControl: "private, no-store",
    });
  } catch (err) {
    return apiError(err);
  }
}
