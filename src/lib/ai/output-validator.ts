import { AiStructuredNarrativeSchema } from "@/lib/ai/response-schema";
import type { AiStructuredNarrative } from "@/lib/ai/types";
import type { EvidenceRecord } from "@/lib/evidence/evidence-types";
import type { Locale } from "@/types/domain";

export interface OutputValidationResult {
  valid: boolean;
  narrative?: AiStructuredNarrative;
  reason?: string;
}

const UNSAFE_OUTPUT_PATTERNS: readonly RegExp[] = [
  /<\s*script\b/i,
  /javascript:/i,
  /\bis\s+(the\s+)?(safest|most\s+dangerous)\s+district\b/i,
];

export function validateAiOutput(params: {
  rawJsonText: string;
  expectedLocale: Locale;
  allowedEvidence: readonly EvidenceRecord[];
}): OutputValidationResult {
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(params.rawJsonText);
  } catch {
    return { valid: false, reason: "INVALID_JSON" };
  }

  const parsed = AiStructuredNarrativeSchema.safeParse(parsedJson);
  if (!parsed.success) {
    return { valid: false, reason: "SCHEMA_MISMATCH" };
  }

  const data = parsed.data;
  if (data.locale !== params.expectedLocale) {
    return { valid: false, reason: "LOCALE_MISMATCH" };
  }

  const allowedIds = new Set(params.allowedEvidence.map((e) => e.evidenceId));
  for (const refId of data.referencedEvidenceIds) {
    if (!allowedIds.has(refId)) {
      return { valid: false, reason: `UNKNOWN_EVIDENCE_ID:${refId}` };
    }
  }

  const combinedText = data.explanationSegments.join(" ");
  for (const rx of UNSAFE_OUTPUT_PATTERNS) {
    if (rx.test(combinedText)) {
      return { valid: false, reason: "UNSAFE_OR_UNVERIFIABLE_CLAIM" };
    }
  }

  return { valid: true, narrative: data };
}
