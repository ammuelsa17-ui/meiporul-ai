import type { EvidenceRecord } from "@/lib/evidence/evidence-types";
import type { StructuredValidationIssue } from "@/lib/validation/warning-codes";
import type { Locale } from "@/types/domain";

export type AiIntentType =
  | "district_overview"
  | "district_comparison"
  | "historical_trend"
  | "category_analysis"
  | "normalized_rate"
  | "ranking_reversal"
  | "claim_validation"
  | "data_quality"
  | "methodology"
  | "unsupported";

export type AiResponseMode =
  | "gemini_grounded"
  | "deterministic_fallback"
  | "cached_validated"
  | "clarification_required"
  | "usage_limit_reached"
  | "ai_unavailable";

export interface ValidatedAiIntent {
  intent: AiIntentType;
  districtIds: string[];
  categoryId: string | "ALL";
  year: number;
  comparisonYear?: number;
  metric: "raw_count" | "rate_per_lakh" | "safety";
  operator?:
    | "greater_than"
    | "less_than"
    | "equal_to"
    | "at_least"
    | "at_most";
  scope: "statistical" | "safety_assessment" | "predictive_risk";
  locale: Locale;
  needsClarification: boolean;
  clarificationQuestion?: string;
}

export interface AiStructuredNarrative {
  intent: AiIntentType;
  locale: Locale;
  explanationSegments: string[];
  referencedEvidenceIds: string[];
  contextualLimitations: string[];
  suggestedFollowUps: string[];
}

export interface AiInsightsResult {
  requestId: string;
  mode: AiResponseMode;
  intent: ValidatedAiIntent;
  explanation: string;
  explanationSegments: string[];
  evidence: EvidenceRecord[];
  warnings: StructuredValidationIssue[];
  limitations: string[];
  suggestedFollowUps: string[];
  datasetVersion: string;
  isSynthetic: true;
  providerTelemetry?: {
    model: string;
    tokensUsed: number;
    latencyMs: number;
  };
}

export interface AiProviderGenerateParams {
  systemInstruction: string;
  userPrompt: string;
  maxOutputTokens: number;
  timeoutMs: number;
}

export interface AiProviderGenerateResult {
  rawText: string;
  model: string;
  tokensUsed: number;
  latencyMs: number;
}

export interface AiProvider {
  readonly name: string;
  generateStructuredJson(
    params: AiProviderGenerateParams
  ): Promise<AiProviderGenerateResult>;
}
