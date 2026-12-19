import { z } from "zod";

export const ClaimMetricSchema = z.enum(["raw_count", "rate_per_lakh", "safety"]);

export const ClaimOperatorSchema = z.enum([
  "greater_than",
  "less_than",
  "equal_to",
  "at_least",
  "at_most",
  "percentage_difference",
  "multiplicative",
  "historical_increase",
  "historical_decrease",
]);

export const ClaimScopeSchema = z.enum([
  "statistical",
  "safety_assessment",
  "predictive_risk",
]);

export const StructuredClaimSchema = z
  .object({
    datasetVersion: z.string().trim().min(1).max(64),
    subjectDistrictId: z.string().uuid(),
    comparisonDistrictId: z.string().uuid().optional(),
    year: z.number().int().min(2021).max(2025),
    comparisonYear: z.number().int().min(2021).max(2025).optional(),
    categoryId: z.union([z.literal("ALL"), z.string().uuid()]),
    metric: ClaimMetricSchema,
    operator: ClaimOperatorSchema,
    claimedValue: z.number().finite().min(0).max(100_000_000).optional(),
    multiplier: z.number().finite().positive().max(1_000).optional(),
    scope: ClaimScopeSchema.default("statistical"),
    omitsPopulationContext: z.boolean().optional(),
  })
  .strict();

export type ValidatedStructuredClaim = z.infer<typeof StructuredClaimSchema>;
