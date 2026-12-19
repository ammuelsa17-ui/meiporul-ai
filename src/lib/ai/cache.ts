import crypto from "node:crypto";
import { Redis } from "@upstash/redis";
import { AiStructuredNarrativeSchema } from "@/lib/ai/response-schema";
import type { AiStructuredNarrative, ValidatedAiIntent } from "@/lib/ai/types";
import { getServerEnv } from "@/lib/env";
import type { EvidenceRecord } from "@/lib/evidence/evidence-types";

const memoryCache = new Map<
  string,
  { value: AiStructuredNarrative; expiresAt: number }
>();

function getRedis(): Redis | null {
  const env = getServerEnv();
  if (!env.UPSTASH_REDIS_REST_URL || !env.UPSTASH_REDIS_REST_TOKEN) return null;
  return new Redis({
    url: env.UPSTASH_REDIS_REST_URL,
    token: env.UPSTASH_REDIS_REST_TOKEN,
  });
}

/**
 * Builds deterministic cache key strictly from validated statistical parameters
 * and evidence IDs — never from raw user question text.
 */
export function buildAiCacheKey(params: {
  datasetVersion: string;
  intent: ValidatedAiIntent;
  evidence: readonly EvidenceRecord[];
  model: string;
  promptVersion: string;
  schemaVersion: string;
}): string {
  const canonical = JSON.stringify({
    datasetVersion: params.datasetVersion,
    intent: params.intent.intent,
    districtIds: [...params.intent.districtIds].sort(),
    categoryId: params.intent.categoryId,
    year: params.intent.year,
    comparisonYear: params.intent.comparisonYear ?? null,
    metric: params.intent.metric,
    scope: params.intent.scope,
    locale: params.intent.locale,
    evidenceIds: params.evidence.map((e) => e.evidenceId).sort(),
    model: params.model,
    promptVersion: params.promptVersion,
    schemaVersion: params.schemaVersion,
  });

  const digest = crypto.createHash("sha256").update(canonical).digest("hex").slice(0, 24);
  return `meiporul:ai:cache:${digest}`;
}

export async function getCachedAiNarrative(
  cacheKey: string
): Promise<AiStructuredNarrative | null> {
  const redis = getRedis();
  if (redis) {
    try {
      const raw = await redis.get<unknown>(cacheKey);
      if (!raw) return null;
      const parsed = AiStructuredNarrativeSchema.safeParse(raw);
      return parsed.success ? parsed.data : null;
    } catch {
      return null;
    }
  }

  const entry = memoryCache.get(cacheKey);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    memoryCache.delete(cacheKey);
    return null;
  }
  const parsed = AiStructuredNarrativeSchema.safeParse(entry.value);
  return parsed.success ? parsed.data : null;
}

export async function setCachedAiNarrative(
  cacheKey: string,
  narrative: AiStructuredNarrative,
  ttlSeconds: number
): Promise<void> {
  const parsed = AiStructuredNarrativeSchema.safeParse(narrative);
  if (!parsed.success) return;

  const redis = getRedis();
  if (redis) {
    try {
      await redis.set(cacheKey, parsed.data, { ex: ttlSeconds });
    } catch {
      // Ignore cache write errors
    }
    return;
  }

  memoryCache.set(cacheKey, {
    value: parsed.data,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
}

export function clearInMemoryAiCacheForTest(): void {
  memoryCache.clear();
}
