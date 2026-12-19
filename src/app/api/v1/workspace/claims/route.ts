import type { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api/response";
import { assertCsrfOrigin, requireDemoRole } from "@/lib/auth";
import { StructuredClaimSchema } from "@/lib/claims/claim-schema";
import {
  createDemoWorkspaceRepository,
  createStatisticsRepository,
} from "@/lib/database/factory";
import { readBoundedJsonBody } from "@/lib/security/request-guard";

const SaveClaimSchema = z
  .object({
    claim: StructuredClaimSchema,
    verdict: z.enum([
      "SUPPORTED",
      "CONTRADICTED",
      "MISLEADING",
      "INSUFFICIENT_EVIDENCE",
      "NOT_VERIFIABLE",
    ]),
    evidenceIds: z.array(z.string().max(32)).max(10).default([]),
  })
  .strict();

export async function GET(request: NextRequest) {
  try {
    const ctx = await requireDemoRole(request, "workspace:read");
    const repo = createDemoWorkspaceRepository();
    const claims = await repo.listSavedClaims(ctx.session.id);
    return apiSuccess({
      data: { claims },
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
    const body = SaveClaimSchema.parse(raw);

    const statsRepo = createStatisticsRepository();
    const dataset = await statsRepo.getActiveDataset();
    const workspaceRepo = createDemoWorkspaceRepository();

    const saved = await workspaceRepo.saveClaim(ctx.session.id, {
      datasetId: dataset.id,
      claimParameters: {
        ...body.claim,
        evidenceIds: body.evidenceIds,
      },
      verdict: body.verdict,
    });

    await workspaceRepo.createNotification(ctx.session.id, {
      notificationType: "CLAIM_VALIDATION_SAVED",
      title: `[Demo] Claim Verdict Saved (${body.verdict})`,
      message: `Structured claim for ${body.claim.year} saved to your demo workspace.`,
      channel: "in_app",
      idempotencyKey: `claim:${ctx.session.id}:${saved.id}`,
      simulationStatus: "SIMULATED",
    });

    return apiSuccess({
      data: { claim: saved },
      datasetVersion: dataset.version,
      status: 201,
      cacheControl: "private, no-store",
    });
  } catch (err) {
    return apiError(err);
  }
}
