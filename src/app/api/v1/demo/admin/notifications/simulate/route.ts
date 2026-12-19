import type { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api/response";
import { assertCsrfOrigin, requireDemoRole } from "@/lib/auth";
import { DatabaseRepositoryError } from "@/lib/database/errors";
import { createDemoWorkspaceRepository } from "@/lib/database/factory";
import { readBoundedJsonBody } from "@/lib/security/request-guard";

const SimulateNotificationSchema = z
  .object({
    templateCode: z.string().trim().min(1).max(64),
    channel: z.enum(["in_app", "email_preview", "sms_preview", "push_preview"]),
    locale: z.enum(["en", "ta"]).default("en"),
  })
  .strict();

export async function POST(request: NextRequest) {
  try {
    assertCsrfOrigin(request);
    const ctx = await requireDemoRole(request, "admin:demo_console");
    const raw = await readBoundedJsonBody(request, 4096);
    const body = SimulateNotificationSchema.parse(raw);

    const repo = createDemoWorkspaceRepository();
    const templates = await repo.listNotificationTemplates();
    const tpl = templates.find((t) => t.templateCode === body.templateCode);
    if (!tpl) {
      throw new DatabaseRepositoryError(
        "NOT_FOUND",
        `Notification template '${body.templateCode}' not found.`,
        404
      );
    }

    const title = body.locale === "ta" ? tpl.subjectTa : tpl.subjectEn;
    const rawMsg =
      body.locale === "ta" ? tpl.templateContentTa : tpl.templateContentEn;
    const message = rawMsg
      .replace(/\{\{datasetVersion\}\}/g, "synth-tn-v1.0.0")
      .replace(/\{\{districtA\}\}/g, "Chennai")
      .replace(/\{\{districtB\}\}/g, "Karur")
      .replace(/\{\{year\}\}/g, "2024")
      .replace(/\{\{recordRef\}\}/g, "TN-INT-19:2021")
      .replace(/\{\{reportTitle\}\}/g, "Demo Summary");

    const notification = await repo.createNotification(ctx.session.id, {
      notificationType: tpl.templateCode,
      title,
      message,
      channel: body.channel,
      simulationStatus: "PREVIEW_GENERATED",
    });

    await repo.recordAuditLog(ctx.session.id, {
      actionCode: "NOTIFICATION_SIMULATED",
      status: "success",
      metadata: { templateCode: tpl.templateCode, channel: body.channel },
    });

    return apiSuccess({
      data: { notification },
      datasetVersion: "synth-tn-v1.0.0",
      status: 201,
      cacheControl: "private, no-store",
    });
  } catch (err) {
    return apiError(err);
  }
}
