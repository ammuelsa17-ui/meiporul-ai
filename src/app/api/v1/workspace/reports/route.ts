import type { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api/response";
import { assertCsrfOrigin, requireDemoRole } from "@/lib/auth";
import {
  createDemoWorkspaceRepository,
  createStatisticsRepository,
} from "@/lib/database/factory";
import { readBoundedJsonBody } from "@/lib/security/request-guard";

const SaveReportSchema = z
  .object({
    title: z.string().trim().min(1).max(160),
    scope: z.enum(["statewide_overview", "district_comparison"]),
    year: z.number().int().min(2021).max(2025),
    categoryId: z.union([z.literal("ALL"), z.string().uuid()]).default("ALL"),
    districtAId: z.string().uuid().optional(),
    districtBId: z.string().uuid().optional(),
    evidenceIds: z.array(z.string().max(32)).max(10).default([]),
  })
  .strict();

export async function GET(request: NextRequest) {
  try {
    const ctx = await requireDemoRole(request, "workspace:read");
    const repo = createDemoWorkspaceRepository();
    const reports = await repo.listSavedReports(ctx.session.id);
    return apiSuccess({
      data: {
        reports,
        reportGenerationAvailable: true,
      },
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
    const body = SaveReportSchema.parse(raw);

    const statsRepo = createStatisticsRepository();
    const dataset = await statsRepo.getActiveDataset();
    const workspaceRepo = createDemoWorkspaceRepository();

    const saved = await workspaceRepo.saveReport(ctx.session.id, {
      datasetId: dataset.id,
      reportMetadata: {
        ...body,
        datasetVersion: dataset.version,
        isSynthetic: true,
      },
    });

    return apiSuccess({
      data: { report: saved },
      datasetVersion: dataset.version,
      status: 201,
      cacheControl: "private, no-store",
    });
  } catch (err) {
    return apiError(err);
  }
}
