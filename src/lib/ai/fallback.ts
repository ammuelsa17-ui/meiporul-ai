import type { GroundedEvidenceBundle } from "@/lib/ai/evidence-context";
import type {
  AiInsightsResult,
  AiResponseMode,
  ValidatedAiIntent,
} from "@/lib/ai/types";

export function buildDeterministicFallbackResult(params: {
  requestId: string;
  mode: Extract<
    AiResponseMode,
    "deterministic_fallback" | "ai_unavailable" | "usage_limit_reached"
  >;
  intent: ValidatedAiIntent;
  bundle: GroundedEvidenceBundle;
}): AiInsightsResult {
  const segments = [params.bundle.deterministicExplanation, params.bundle.disclaimer];
  return {
    requestId: params.requestId,
    mode: params.mode,
    intent: params.intent,
    explanation: segments.join(" "),
    explanationSegments: segments,
    evidence: params.bundle.evidence,
    warnings: params.bundle.warnings,
    limitations: params.bundle.evidence[0]?.limitations ?? [
      params.bundle.disclaimer,
    ],
    suggestedFollowUps: params.bundle.suggestedFollowUps,
    datasetVersion: params.bundle.datasetVersion,
    isSynthetic: true,
  };
}
