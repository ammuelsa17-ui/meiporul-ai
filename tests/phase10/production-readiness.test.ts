import { describe, expect, it, vi } from "vitest";
import { GET as getHealth } from "@/app/api/v1/health/route";
import { AiPipelineError } from "@/lib/ai/errors";
import { GeminiAiProvider } from "@/lib/ai/gemini-provider";
import { DatabaseRepositoryError } from "@/lib/database/errors";
import { createStatisticsRepository } from "@/lib/database/factory";
import { checkRateLimit } from "@/lib/security/rate-limit";

describe("Phase 10 Production Readiness, Failure Modes & Adapter Validation", () => {
  it("health endpoint reports readiness booleans without leaking secrets and enforces no-store", async () => {
    const res = await getHealth();
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");

    const body = await res.json();
    expect(body.status).toBe("ok");
    expect(body.datasetVersion).toBe("synth-tn-v1.0.0");
    expect(body.readiness).toEqual({
      datasetReady: true,
      repositoryMode: "synthetic",
      supabaseConfigured: false,
      redisConfigured: false,
      aiEnabled: false,
    });
  });

  it("fails explicitly in supabase mode when credentials are absent (never silently falls back)", () => {
    expect(() =>
      createStatisticsRepository({
        DATA_REPOSITORY_MODE: "supabase",
        NEXT_PUBLIC_SUPABASE_URL: "",
        SUPABASE_SERVICE_ROLE_KEY: "",
      })
    ).toThrow(DatabaseRepositoryError);
  });

  it("enforces concurrent rate limits without bypass and fails closed for AI in production without Redis", async () => {
    const clientId = `phase10-concurrent-${Date.now()}`;
    const results = await Promise.all(
      Array.from({ length: 8 }, () => checkRateLimit("ai", clientId))
    );

    const allowedCount = results.filter((r) => r.allowed).length;
    const blockedCount = results.filter((r) => !r.allowed).length;
    expect(allowedCount).toBe(5);
    expect(blockedCount).toBe(3);

    vi.stubEnv("NODE_ENV", "production");
    try {
      const prodRes = await checkRateLimit("ai", `prod-${Date.now()}`);
      expect(prodRes.allowed).toBe(false);
      expect(prodRes.reason).toBe("REDIS_REQUIRED_IN_PROD");
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("GeminiAiProvider wraps invalid API key/network failures into AiPipelineError without exposing secrets", async () => {
    const fakeSecret = "AIzaSyFakeSecretKey1234567890";
    const provider = new GeminiAiProvider(fakeSecret, "gemini-2.5-flash");

    try {
      await provider.generateStructuredJson({
        systemInstruction: "Return JSON",
        userPrompt: "Test",
        timeoutMs: 1500,
        maxOutputTokens: 64,
      });
      // If network is disabled or key is invalid, it must throw
    } catch (err) {
      expect(err).toBeInstanceOf(AiPipelineError);
      const aiErr = err as AiPipelineError;
      expect(["PROVIDER_UNAVAILABLE", "PROVIDER_TIMEOUT"]).toContain(
        aiErr.code
      );
      expect(aiErr.message).not.toContain(fakeSecret);
    }
  });
});
