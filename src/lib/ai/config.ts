import { getServerEnv } from "@/lib/env";

export interface AiRuntimeConfig {
  enabled: boolean;
  apiKey: string;
  model: string;
  timeoutMs: number;
  maxInputChars: number;
  maxOutputTokens: number;
  dailyClientLimit: number;
  dailyGlobalLimit: number;
  dailyTokenBudget: number;
  cacheTtlSeconds: number;
  promptVersion: string;
  schemaVersion: string;
}

export function getAiConfig(
  envOverride?: Record<string, string | undefined>
): AiRuntimeConfig {
  const env = getServerEnv(envOverride);
  return {
    enabled: env.AI_ENABLED === "true" && Boolean(env.GEMINI_API_KEY),
    apiKey: env.GEMINI_API_KEY,
    model: env.GEMINI_MODEL,
    timeoutMs: env.AI_TIMEOUT_MS,
    maxInputChars: env.AI_MAX_INPUT_CHARS,
    maxOutputTokens: env.AI_MAX_OUTPUT_TOKENS,
    dailyClientLimit: env.AI_DAILY_CLIENT_LIMIT,
    dailyGlobalLimit: env.AI_DAILY_GLOBAL_LIMIT,
    dailyTokenBudget: env.AI_DAILY_TOKEN_BUDGET,
    cacheTtlSeconds: env.AI_CACHE_TTL_SECONDS,
    promptVersion: "v1.0.0",
    schemaVersion: "v1.0.0",
  };
}
