import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { getServerEnv } from "@/lib/env";

export type RateLimitScope = "analytics" | "claim" | "ai";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
  reason?: "RATE_LIMITED" | "REDIS_REQUIRED_IN_PROD";
}

const SCOPE_LIMITS: Record<RateLimitScope, { max: number; windowMs: number }> = {
  analytics: { max: 60, windowMs: 60_000 },
  claim: { max: 10, windowMs: 60_000 },
  ai: { max: 5, windowMs: 60_000 },
};

const inMemoryBuckets = new Map<string, { count: number; resetAt: number }>();

let cachedRedis: Redis | null = null;
const cachedLimiters = new Map<RateLimitScope, Ratelimit>();

function getUpstashRedis(): Redis | null {
  const env = getServerEnv();
  if (!env.UPSTASH_REDIS_REST_URL || !env.UPSTASH_REDIS_REST_TOKEN) {
    return null;
  }
  if (!cachedRedis) {
    cachedRedis = new Redis({
      url: env.UPSTASH_REDIS_REST_URL,
      token: env.UPSTASH_REDIS_REST_TOKEN,
    });
  }
  return cachedRedis;
}

export async function checkRateLimit(
  scope: RateLimitScope,
  clientId: string
): Promise<RateLimitResult> {
  const env = getServerEnv();
  const cfg = SCOPE_LIMITS[scope];
  const redis = getUpstashRedis();

  if (redis) {
    try {
      let limiter = cachedLimiters.get(scope);
      if (!limiter) {
        limiter = new Ratelimit({
          redis,
          limiter: Ratelimit.slidingWindow(cfg.max, "60 s"),
          prefix: `meiporul:rl:${scope}`,
        });
        cachedLimiters.set(scope, limiter);
      }
      const res = await limiter.limit(clientId);
      return {
        allowed: res.success,
        remaining: res.remaining,
        resetAt: res.reset,
        reason: res.success ? undefined : "RATE_LIMITED",
      };
    } catch {
      // If Redis fails in production for AI, fail closed for AI calls
      if (scope === "ai" && env.NODE_ENV === "production") {
        return {
          allowed: false,
          remaining: 0,
          resetAt: Date.now() + cfg.windowMs,
          reason: "REDIS_REQUIRED_IN_PROD",
        };
      }
    }
  } else if (scope === "ai" && env.NODE_ENV === "production") {
    // In production without Redis, disable expensive AI calls safely
    return {
      allowed: false,
      remaining: 0,
      resetAt: Date.now() + cfg.windowMs,
      reason: "REDIS_REQUIRED_IN_PROD",
    };
  }

  // Bounded in-memory sliding window for local development/testing
  const now = Date.now();
  if (inMemoryBuckets.size > 5_000) {
    for (const [bucketKey, bucketVal] of inMemoryBuckets.entries()) {
      if (bucketVal.resetAt <= now) {
        inMemoryBuckets.delete(bucketKey);
      }
    }
  }
  const key = `${scope}:${clientId}`;
  const existing = inMemoryBuckets.get(key);
  if (!existing || existing.resetAt <= now) {
    inMemoryBuckets.set(key, { count: 1, resetAt: now + cfg.windowMs });
    return {
      allowed: true,
      remaining: cfg.max - 1,
      resetAt: now + cfg.windowMs,
    };
  }

  if (existing.count >= cfg.max) {
    return {
      allowed: false,
      remaining: 0,
      resetAt: existing.resetAt,
      reason: "RATE_LIMITED",
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: cfg.max - existing.count,
    resetAt: existing.resetAt,
  };
}

export function resetInMemoryRateLimitsForTest(): void {
  inMemoryBuckets.clear();
}
