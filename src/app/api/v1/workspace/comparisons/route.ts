import type { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api/response";
import { assertCsrfOrigin, requireDemoRole } from "@/lib/auth";
import {
  createDemoWorkspaceRepository,
  createStatisticsRepository,
} from "@/lib/database/factory";
import { readBoundedJsonBody } from "@/lib/security/request-guard";

const SaveComparisonSchema = z
  .object({
    title: z.string().trim().min(1).max(160),
    districtAId: z.string().uuid(),
    districtBId: z.string().uuid(),
    yearA: z.number().int().min(2021).max(2025),
    yearB: z.number().int().min(2021).max(2025),
    categoryId: z.union([z.literal("ALL"), z.string().uuid()]),
    metric: z.enum(["rate", "cases"]),
    reversalDetected: z.boolean().default(false),
    evidenceIds: z.array(z.string().max(32)).max(10).default([]),
  })
  .strict();

export async function GET(request: NextRequest) {
  try {
    const ctx = await requireDemoRole(request, "workspace:read");
    const repo = createDemoWorkspaceRepository();
    const comparisons = await repo.listSavedComparisons(ctx.session.id);
    return apiSuccess({
      data: { comparisons },
      datasetVersion: "synth-tn-v1.0.0",
      cacheControl: "private, no-store",
    });
  } catch (err) {
    return apiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    assertCsrfOrigin(request);
    const ctx = await requireDemoRole(request, "workspace:write");
    const raw = await readBoundedJsonBody(request, 16_384);
    const body = SaveComparisonSchema.parse(raw);

    const statsRepo = createStatisticsRepository();
    const dataset = await statsRepo.getActiveDataset();
    const workspaceRepo = createDemoWorkspaceRepository();

    const saved = await workspaceRepo.saveComparison(ctx.session.id, {
      datasetId: dataset.id,
      title: body.title,
      comparisonParameters: {
        districtAId: body.districtAId,
        districtBId: body.districtBId,
        yearA: body.yearA,
        yearB: body.yearB,
        categoryId: body.categoryId,
        metric: body.metric,
        reversalDetected: body.reversalDetected,
        evidenceIds: body.evidenceIds,
        datasetVersion: dataset.version,
      },
    });

    if (body.reversalDetected) {
      await workspaceRepo.createNotification(ctx.session.id, {
        notificationType: "COMPARISON_REVERSAL_SAVED",
        title: "[Demo] Ranking Reversal Comparison Saved",
        message: `Saved comparison '${body.title}' flagged a raw-count vs. per-lakh ranking reversal.`,
        channel: "in_app",
        idempotencyKey: `cmp:${ctx.session.id}:${saved.id}`,
        simulationStatus: "SIMULATED",
      });
    }

    return apiSuccess({
      data: { comparison: saved },
      datasetVersion: dataset.version,
      status: 201,
      cacheControl: "private, no-store",
    });
  } catch (err) {
    return apiError(err);
  }
}
