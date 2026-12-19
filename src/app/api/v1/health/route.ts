import { NextResponse } from "next/server";
import { createStatisticsRepository } from "@/lib/database/factory";
import { getServerEnv } from "@/lib/env";

export async function GET() {
  const env = getServerEnv();
  let datasetVersion = "unavailable";
  let datasetReady = false;

  try {
    const repo = createStatisticsRepository();
    const dataset = await repo.getActiveDataset();
    datasetVersion = dataset.version;
    datasetReady = true;
  } catch {
    datasetReady = false;
  }

  return NextResponse.json(
    {
      status: datasetReady ? "ok" : "degraded",
      mode:
        env.DATA_REPOSITORY_MODE === "supabase"
          ? "supabase_postgres"
          : "synthetic_demo",
      datasetVersion,
      readiness: {
        datasetReady,
        repositoryMode: env.DATA_REPOSITORY_MODE,
        supabaseConfigured: Boolean(
          env.NEXT_PUBLIC_SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY
        ),
        redisConfigured: Boolean(
          env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN
        ),
        aiEnabled: env.AI_ENABLED === "true" && Boolean(env.GEMINI_API_KEY),
      },
      timestamp: new Date().toISOString(),
    },
    {
      status: datasetReady ? 200 : 503,
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
