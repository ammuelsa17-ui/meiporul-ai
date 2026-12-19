import { z } from "zod";

const RepositoryModeSchema = z.enum(["synthetic", "supabase"]);

const ServerEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_APP_URL: z.string().url().optional().or(z.literal("")).default(""),
  NEXT_PUBLIC_DEMO_MODE: z.string().default("true"),
  DATA_REPOSITORY_MODE: RepositoryModeSchema.default("synthetic"),
  DEMO_SESSION_SECRET: z.string().min(16).optional(),
  DEMO_SESSION_TTL_HOURS: z.coerce.number().int().min(1).max(168).default(24),
  NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional().or(z.literal("")),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional().or(z.literal("")),

  // Phase 7: AI & Upstash Redis Configuration
  GEMINI_API_KEY: z.string().optional().default(""),
  GEMINI_MODEL: z.string().min(1).default("gemini-3.5-flash-lite"),
  AI_ENABLED: z.string().default("false"),
  AI_TIMEOUT_MS: z.coerce.number().int().min(1000).max(60000).default(15000),
  AI_MAX_INPUT_CHARS: z.coerce.number().int().min(100).max(2000).default(1000),
  AI_MAX_OUTPUT_TOKENS: z.coerce.number().int().min(128).max(4096).default(1024),
  AI_DAILY_CLIENT_LIMIT: z.coerce.number().int().min(1).max(1000).default(20),
  AI_DAILY_GLOBAL_LIMIT: z.coerce.number().int().min(1).max(100000).default(500),
  AI_DAILY_TOKEN_BUDGET: z.coerce.number().int().min(1000).max(10000000).default(250000),
  AI_CACHE_TTL_SECONDS: z.coerce.number().int().min(60).max(86400).default(3600),
  UPSTASH_REDIS_REST_URL: z.string().url().optional().or(z.literal("")),
  UPSTASH_REDIS_REST_TOKEN: z.string().optional().default(""),
  RATE_LIMIT_IDENTIFIER_SECRET: z.string().optional().default("meiporul-local-dev-rate-limit-secret"),
});

export type RepositoryMode = z.infer<typeof RepositoryModeSchema>;
export type ServerEnv = z.infer<typeof ServerEnvSchema>;

export function getServerEnv(
  source: Record<string, string | undefined> = process.env
): ServerEnv {
  const parsed = ServerEnvSchema.safeParse({
    NODE_ENV: source.NODE_ENV,
    NEXT_PUBLIC_APP_URL: source.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_DEMO_MODE: source.NEXT_PUBLIC_DEMO_MODE,
    DATA_REPOSITORY_MODE: source.DATA_REPOSITORY_MODE,
    DEMO_SESSION_SECRET: source.DEMO_SESSION_SECRET,
    DEMO_SESSION_TTL_HOURS: source.DEMO_SESSION_TTL_HOURS,
    NEXT_PUBLIC_SUPABASE_URL: source.NEXT_PUBLIC_SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: source.SUPABASE_SERVICE_ROLE_KEY,
    GEMINI_API_KEY: source.GEMINI_API_KEY,
    GEMINI_MODEL: source.GEMINI_MODEL,
    AI_ENABLED: source.AI_ENABLED,
    AI_TIMEOUT_MS: source.AI_TIMEOUT_MS,
    AI_MAX_INPUT_CHARS: source.AI_MAX_INPUT_CHARS,
    AI_MAX_OUTPUT_TOKENS: source.AI_MAX_OUTPUT_TOKENS,
    AI_DAILY_CLIENT_LIMIT: source.AI_DAILY_CLIENT_LIMIT,
    AI_DAILY_GLOBAL_LIMIT: source.AI_DAILY_GLOBAL_LIMIT,
    AI_DAILY_TOKEN_BUDGET: source.AI_DAILY_TOKEN_BUDGET,
    AI_CACHE_TTL_SECONDS: source.AI_CACHE_TTL_SECONDS,
    UPSTASH_REDIS_REST_URL: source.UPSTASH_REDIS_REST_URL,
    UPSTASH_REDIS_REST_TOKEN: source.UPSTASH_REDIS_REST_TOKEN,
    RATE_LIMIT_IDENTIFIER_SECRET: source.RATE_LIMIT_IDENTIFIER_SECRET,
  });

  if (!parsed.success) {
    throw new Error(
      `Invalid server environment configuration: ${parsed.error.issues
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; ")}`
    );
  }

  return parsed.data;
}

export function validateSupabaseCredentials(env: ServerEnv): {
  url: string;
  serviceRoleKey: string;
} {
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error(
      "DATA_REPOSITORY_MODE=supabase requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY."
    );
  }
  return {
    url: env.NEXT_PUBLIC_SUPABASE_URL,
    serviceRoleKey: env.SUPABASE_SERVICE_ROLE_KEY,
  };
}
