import { z } from "zod";
import { AiIntentTypeSchema } from "@/lib/ai/intent-schema";

export const AiStructuredNarrativeSchema = z
  .object({
    intent: AiIntentTypeSchema,
    locale: z.enum(["en", "ta"]),
    explanationSegments: z.array(z.string().min(1).max(600)).min(1).max(6),
    referencedEvidenceIds: z.array(z.string().regex(/^ev_[a-f0-9]{16}$/)).min(1).max(10),
    contextualLimitations: z.array(z.string().min(1).max(300)).min(1).max(5),
    suggestedFollowUps: z.array(z.string().min(1).max(200)).max(4),
  })
  .strict();
