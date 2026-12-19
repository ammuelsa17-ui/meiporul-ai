import type { NextRequest } from "next/server";
import { z } from "zod";
import { runAiInsightsPipeline } from "@/lib/ai/orchestrator";
import { apiError, apiSuccess } from "@/lib/api/response";
import { createStatisticsRepository } from "@/lib/database/factory";
import { getPrivacyPreservingClientId } from "@/lib/security/client-identifier";
import { readBoundedJsonBody } from "@/lib/security/request-guard";

const InsightsRequestSchema = z
  .object({
    question: z.string().trim().min(1).max(1000),
    locale: z.enum(["en", "ta"]).default("en"),
    context: z
      .object({
        districtIds: z.array(z.string().uuid()).max(2).optional(),
        categoryId: z.union([z.literal("ALL"), z.string().uuid()]).optional(),
        year: z.number().int().min(2021).max(2025).optional(),
      })
      .strict()
      .optional(),
  })
  .strict();

export async function POST(request: NextRequest) {
  try {
    const raw = await readBoundedJsonBody(request, 16_384);
    const body = InsightsRequestSchema.parse(raw);
    const clientId = getPrivacyPreservingClientId(request);
    const repo = createStatisticsRepository();

    const result = await runAiInsightsPipeline({
      repo,
      question: body.question,
      locale: body.locale,
      clientId,
      context: body.context,
    });

    return apiSuccess({
      data: result,
      datasetVersion: result.datasetVersion,
      warnings: result.warnings,
    });
  } catch (err) {
    return apiError(err);
  }
}
