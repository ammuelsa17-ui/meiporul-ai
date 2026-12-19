import { z } from "zod";

export const AiIntentTypeSchema = z.enum([
  "district_overview",
  "district_comparison",
  "historical_trend",
  "category_analysis",
  "normalized_rate",
  "ranking_reversal",
  "claim_validation",
  "data_quality",
  "methodology",
  "unsupported",
]);

export const ValidatedAiIntentSchema = z
  .object({
    intent: AiIntentTypeSchema,
    districtIds: z.array(z.string().uuid()).max(2),
    categoryId: z.union([z.literal("ALL"), z.string().uuid()]),
    year: z.number().int().min(2021).max(2025),
    comparisonYear: z.number().int().min(2021).max(2025).optional(),
    metric: z.enum(["raw_count", "rate_per_lakh", "safety"]),
    operator: z
      .enum(["greater_than", "less_than", "equal_to", "at_least", "at_most"])
      .optional(),
    scope: z.enum(["statistical", "safety_assessment", "predictive_risk"]),
    locale: z.enum(["en", "ta"]),
    needsClarification: z.boolean(),
    clarificationQuestion: z.string().max(300).optional(),
  })
  .strict();
