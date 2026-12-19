import type { NextRequest } from "next/server";
import { z } from "zod";
import { AiPipelineError } from "@/lib/ai/errors";
import { extractStatisticalIntent } from "@/lib/ai/intent-extractor";
import { screenUserQuestion } from "@/lib/ai/privacy-guard";
import { apiError, apiSuccess } from "@/lib/api/response";
import { createStatisticsRepository } from "@/lib/database/factory";
import { getPrivacyPreservingClientId } from "@/lib/security/client-identifier";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { readBoundedJsonBody } from "@/lib/security/request-guard";
import { validateClaimService } from "@/lib/services/claim-service";

const StructuredBodySchema = z
  .object({
    claim: z.record(z.string(), z.unknown()),
    locale: z.enum(["en", "ta"]).default("en"),
  })
  .strict();

const NaturalLanguageBodySchema = z
  .object({
    naturalLanguageClaim: z.string().trim().min(1).max(1000),
    locale: z.enum(["en", "ta"]).default("en"),
  })
  .strict();

const ValidateClaimBodySchema = z.union([
  StructuredBodySchema,
  NaturalLanguageBodySchema,
]);

export async function POST(request: NextRequest) {
  try {
    const clientId = getPrivacyPreservingClientId(request);
    const rl = await checkRateLimit("claim", clientId);
    if (!rl.allowed) {
      throw new AiPipelineError(
        "RATE_LIMITED",
        "Too many claim validation requests. Please wait a minute.",
        429
      );
    }

    const parsedJson = await readBoundedJsonBody(request, 16_384);
    const body = ValidateClaimBodySchema.parse(parsedJson);
    const repo = createStatisticsRepository();

    if ("claim" in body) {
      const validated = await validateClaimService(
        repo,
        body.claim,
        body.locale
      );
      return apiSuccess({
        data: validated,
        datasetVersion: validated.result.datasetVersion,
        warnings: validated.result.warnings,
      });
    }

    // Natural-language extraction -> deterministic verdict engine
    const screen = screenUserQuestion(body.naturalLanguageClaim, 1000);
    if (!screen.safe) {
      throw new AiPipelineError(
        screen.reason === "OVERSIZED" ? "INVALID_INPUT" : "PRIVACY_BLOCKED",
        "Claim input blocked by privacy or injection screening.",
        400
      );
    }

    const intent = extractStatisticalIntent({
      question: body.naturalLanguageClaim,
      locale: body.locale,
    });

    if (intent.needsClarification || intent.districtIds.length === 0) {
      return apiSuccess({
        data: {
          needsClarification: true,
          clarificationQuestion:
            intent.clarificationQuestion ??
            (body.locale === "ta"
              ? "தயவுசெய்து குறைந்தபட்சம் ஒரு தமிழ்நாடு மாவட்டத்தைக் குறிப்பிடவும்."
              : "Please specify at least one Tamil Nadu district to validate this claim."),
          extractedIntent: intent,
        },
        datasetVersion: "synth-tn-v1.0.0",
      });
    }

    const structuredClaim = {
      datasetVersion: "synth-tn-v1.0.0",
      subjectDistrictId: intent.districtIds[0]!,
      ...(intent.districtIds[1]
        ? { comparisonDistrictId: intent.districtIds[1] }
        : {}),
      year: intent.year,
      categoryId: intent.categoryId,
      metric: intent.metric,
      operator: intent.operator ?? "greater_than",
      scope: intent.scope,
      omitsPopulationContext:
        intent.metric === "raw_count" && intent.districtIds.length === 2,
    };

    const validated = await validateClaimService(
      repo,
      structuredClaim,
      body.locale
    );

    return apiSuccess({
      data: {
        ...validated,
        extractedClaim: structuredClaim,
      },
      datasetVersion: validated.result.datasetVersion,
      warnings: validated.result.warnings,
    });
  } catch (err) {
    return apiError(err);
  }
}
