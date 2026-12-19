import type { ValidatedAiIntent } from "@/lib/ai/types";
import type { EvidenceRecord } from "@/lib/evidence/evidence-types";

export const SYSTEM_INSTRUCTION = [
  "You are the MEIPORUL AI explanation assistant.",
  "You MUST ONLY explain the verified statistical evidence provided in the JSON context.",
  "All statistics are 100% synthetic demonstration data for Tamil Nadu.",
  "NEVER invent numbers, districts, government citations, or safety/danger conclusions.",
  "NEVER claim any district is safe, safest, dangerous, or predict future crime.",
  "Respond ONLY with valid JSON matching the requested schema, referencing only the provided evidenceId values.",
].join(" ");

export function buildGroundedPrompt(params: {
  question: string;
  intent: ValidatedAiIntent;
  evidence: readonly EvidenceRecord[];
  deterministicExplanation: string;
}): string {
  const compactEvidence = params.evidence.map((e) => ({
    evidenceId: e.evidenceId,
    datasetVersion: e.datasetVersion,
    metricName: e.metricName,
    metricValue: e.metricValue,
    unit: e.unit,
    formulaId: e.formulaId,
    calculationInputs: e.calculationInputs,
    dataCoverage: e.dataCoverage,
  }));

  return JSON.stringify({
    targetLocale: params.intent.locale,
    intent: params.intent.intent,
    untrustedUserQuestion: params.question,
    authoritativeSummary: params.deterministicExplanation,
    verifiedEvidence: compactEvidence,
    requiredOutputShape: {
      intent: params.intent.intent,
      locale: params.intent.locale,
      explanationSegments: ["string (1-6 concise grounded paragraphs)"],
      referencedEvidenceIds: compactEvidence.map((e) => e.evidenceId),
      contextualLimitations: ["string (synthetic data & registration limitations)"],
      suggestedFollowUps: ["string (1-3 relevant follow-up questions)"],
    },
  });
}
