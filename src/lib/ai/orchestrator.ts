import crypto from "node:crypto";
import {
  buildAiCacheKey,
  getCachedAiNarrative,
  setCachedAiNarrative,
} from "@/lib/ai/cache";
import { getAiConfig } from "@/lib/ai/config";
import { AiPipelineError } from "@/lib/ai/errors";
import { buildGroundedEvidenceContext } from "@/lib/ai/evidence-context";
import { buildDeterministicFallbackResult } from "@/lib/ai/fallback";
import { GeminiAiProvider } from "@/lib/ai/gemini-provider";
import { extractStatisticalIntent } from "@/lib/ai/intent-extractor";
import { validateAiOutput } from "@/lib/ai/output-validator";
import { screenUserQuestion } from "@/lib/ai/privacy-guard";
import {
  buildGroundedPrompt,
  SYSTEM_INSTRUCTION,
} from "@/lib/ai/prompt-templates";
import type { AiInsightsResult, AiProvider } from "@/lib/ai/types";
import {
  recordAiTokenUsage,
  reserveAiCallBudget,
} from "@/lib/ai/usage-budget";
import type { CrimeStatisticsRepository } from "@/lib/database/contracts";
import { checkRateLimit } from "@/lib/security/rate-limit";
import type { Locale } from "@/types/domain";

export async function runAiInsightsPipeline(params: {
  repo: CrimeStatisticsRepository;
  question: string;
  locale: Locale;
  clientId: string;
  context?: {
    districtIds?: string[];
    categoryId?: string | "ALL";
    year?: number;
  };
  providerOverride?: AiProvider;
  envOverride?: Record<string, string | undefined>;
}): Promise<AiInsightsResult> {
  const requestId = crypto.randomUUID();
  const cfg = getAiConfig(params.envOverride);

  // 1. Privacy & Prompt Injection Screening
  const screen = screenUserQuestion(params.question, cfg.maxInputChars);
  if (!screen.safe) {
    throw new AiPipelineError(
      screen.reason === "OVERSIZED" ? "INVALID_INPUT" : "PRIVACY_BLOCKED",
      screen.reason === "PII_DETECTED"
        ? "Personal information (email, phone, or ID) is not permitted."
        : screen.reason === "PROMPT_INJECTION"
          ? "Request contains disallowed instruction or query syntax."
          : screen.reason === "PROHIBITED_TOPIC"
            ? "Individual crime prediction and surveillance queries are prohibited."
            : `Question must be between 1 and ${cfg.maxInputChars} characters.`,
      400
    );
  }

  // 2. Deterministic Intent Extraction
  const intent = extractStatisticalIntent({
    question: params.question,
    locale: params.locale,
    context: params.context,
  });

  if (intent.needsClarification) {
    return {
      requestId,
      mode: "clarification_required",
      intent,
      explanation: intent.clarificationQuestion ?? "",
      explanationSegments: [intent.clarificationQuestion ?? ""],
      evidence: [],
      warnings: [],
      limitations: [],
      suggestedFollowUps: [],
      datasetVersion: "synth-tn-v1.0.0",
      isSynthetic: true,
    };
  }

  // 3. Allowlisted Repository Retrieval & Deterministic Computation
  const bundle = await buildGroundedEvidenceContext(params.repo, intent);

  // 4. Check Validated Cache
  const cacheKey = buildAiCacheKey({
    datasetVersion: bundle.datasetVersion,
    intent,
    evidence: bundle.evidence,
    model: cfg.model,
    promptVersion: cfg.promptVersion,
    schemaVersion: cfg.schemaVersion,
  });

  const cached = await getCachedAiNarrative(cacheKey);
  if (cached) {
    return {
      requestId,
      mode: "cached_validated",
      intent,
      explanation: cached.explanationSegments.join(" "),
      explanationSegments: cached.explanationSegments,
      evidence: bundle.evidence,
      warnings: bundle.warnings,
      limitations: cached.contextualLimitations,
      suggestedFollowUps: cached.suggestedFollowUps,
      datasetVersion: bundle.datasetVersion,
      isSynthetic: true,
    };
  }

  // 5. Determine Provider Availability (Offline Deterministic Fallback if disabled)
  const provider =
    params.providerOverride ??
    (cfg.enabled ? new GeminiAiProvider(cfg.apiKey, cfg.model) : null);

  if (!provider) {
    return buildDeterministicFallbackResult({
      requestId,
      mode: "deterministic_fallback",
      intent,
      bundle,
    });
  }

  // 6. Enforce Rate Limit & Atomic Usage Budget
  const rl = await checkRateLimit("ai", params.clientId);
  if (!rl.allowed) {
    return buildDeterministicFallbackResult({
      requestId,
      mode:
        rl.reason === "REDIS_REQUIRED_IN_PROD"
          ? "ai_unavailable"
          : "usage_limit_reached",
      intent,
      bundle,
    });
  }

  const budget = await reserveAiCallBudget(params.clientId);
  if (!budget.allowed) {
    return buildDeterministicFallbackResult({
      requestId,
      mode: "usage_limit_reached",
      intent,
      bundle,
    });
  }

  // 7. Invoke Provider with Grounded Evidence Only & Validate Output
  try {
    const userPrompt = buildGroundedPrompt({
      question: params.question,
      intent,
      evidence: bundle.evidence,
      deterministicExplanation: bundle.deterministicExplanation,
    });

    const providerRes = await provider.generateStructuredJson({
      systemInstruction: SYSTEM_INSTRUCTION,
      userPrompt,
      maxOutputTokens: cfg.maxOutputTokens,
      timeoutMs: cfg.timeoutMs,
    });

    await recordAiTokenUsage(providerRes.tokensUsed);

    const validated = validateAiOutput({
      rawJsonText: providerRes.rawText,
      expectedLocale: params.locale,
      allowedEvidence: bundle.evidence,
    });

    if (!validated.valid || !validated.narrative) {
      return buildDeterministicFallbackResult({
        requestId,
        mode: "deterministic_fallback",
        intent,
        bundle,
      });
    }

    await setCachedAiNarrative(
      cacheKey,
      validated.narrative,
      cfg.cacheTtlSeconds
    );

    return {
      requestId,
      mode: "gemini_grounded",
      intent,
      explanation: validated.narrative.explanationSegments.join(" "),
      explanationSegments: validated.narrative.explanationSegments,
      evidence: bundle.evidence,
      warnings: bundle.warnings,
      limitations: validated.narrative.contextualLimitations,
      suggestedFollowUps: validated.narrative.suggestedFollowUps,
      datasetVersion: bundle.datasetVersion,
      isSynthetic: true,
      providerTelemetry: {
        model: providerRes.model,
        tokensUsed: providerRes.tokensUsed,
        latencyMs: providerRes.latencyMs,
      },
    };
  } catch {
    return buildDeterministicFallbackResult({
      requestId,
      mode: "ai_unavailable",
      intent,
      bundle,
    });
  }
}
