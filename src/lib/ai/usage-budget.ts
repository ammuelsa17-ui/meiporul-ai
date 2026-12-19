import { Redis } from "@upstash/redis";
import { getAiConfig } from "@/lib/ai/config";
import { getServerEnv } from "@/lib/env";

export interface BudgetReservation {
  allowed: boolean;
  reason?: "CLIENT_DAILY_LIMIT" | "GLOBAL_DAILY_LIMIT" | "TOKEN_BUDGET_EXHAUSTED";
}

const memoryClientDaily = new Map<string, number>();
let memoryGlobalDay = "";
let memoryGlobalCalls = 0;
let memoryGlobalTokens = 0;

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function getRedis(): Redis | null {
  const env = getServerEnv();
  if (!env.UPSTASH_REDIS_REST_URL || !env.UPSTASH_REDIS_REST_TOKEN) return null;
  return new Redis({
    url: env.UPSTASH_REDIS_REST_URL,
    token: env.UPSTASH_REDIS_REST_TOKEN,
  });
}

export async function reserveAiCallBudget(
  clientId: string
): Promise<BudgetReservation> {
  const cfg = getAiConfig();
  const day = todayKey();
  const redis = getRedis();

  if (redis) {
    try {
      const clientKey = `meiporul:budget:client:${day}:${clientId}`;
      const globalKey = `meiporul:budget:global:${day}`;
      const tokenKey = `meiporul:budget:tokens:${day}`;

      const [tokensUsed, clientCount, globalCount] = await Promise.all([
        redis.get<number>(tokenKey),
        redis.incr(clientKey),
        redis.incr(globalKey),
      ]);

      if (clientCount === 1) await redis.expire(clientKey, 90_000);
      if (globalCount === 1) await redis.expire(globalKey, 90_000);

      if ((tokensUsed ?? 0) >= cfg.dailyTokenBudget) {
        return { allowed: false, reason: "TOKEN_BUDGET_EXHAUSTED" };
      }
      if (clientCount > cfg.dailyClientLimit) {
        return { allowed: false, reason: "CLIENT_DAILY_LIMIT" };
      }
      if (globalCount > cfg.dailyGlobalLimit) {
        return { allowed: false, reason: "GLOBAL_DAILY_LIMIT" };
      }
      return { allowed: true };
    } catch {
      return { allowed: false, reason: "GLOBAL_DAILY_LIMIT" };
    }
  }

  if (memoryGlobalDay !== day) {
    memoryGlobalDay = day;
    memoryGlobalCalls = 0;
    memoryGlobalTokens = 0;
    memoryClientDaily.clear();
  }

  if (memoryGlobalTokens >= cfg.dailyTokenBudget) {
    return { allowed: false, reason: "TOKEN_BUDGET_EXHAUSTED" };
  }

  const nextClient = (memoryClientDaily.get(clientId) ?? 0) + 1;
  if (nextClient > cfg.dailyClientLimit) {
    return { allowed: false, reason: "CLIENT_DAILY_LIMIT" };
  }
  if (memoryGlobalCalls + 1 > cfg.dailyGlobalLimit) {
    return { allowed: false, reason: "GLOBAL_DAILY_LIMIT" };
  }

  memoryClientDaily.set(clientId, nextClient);
  memoryGlobalCalls += 1;
  return { allowed: true };
}

export async function recordAiTokenUsage(tokens: number): Promise<void> {
  if (tokens <= 0) return;
  const day = todayKey();
  const redis = getRedis();
  if (redis) {
    try {
      const tokenKey = `meiporul:budget:tokens:${day}`;
      const next = await redis.incrby(tokenKey, tokens);
      if (next === tokens) await redis.expire(tokenKey, 90_000);
    } catch {
      // Ignore telemetry failure
    }
    return;
  }
  memoryGlobalTokens += tokens;
}

export function resetInMemoryBudgetForTest(): void {
  memoryClientDaily.clear();
  memoryGlobalDay = "";
  memoryGlobalCalls = 0;
  memoryGlobalTokens = 0;
}
