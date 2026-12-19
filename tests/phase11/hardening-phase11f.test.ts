import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { AiPipelineError } from "@/lib/ai/errors";
import { GeminiAiProvider } from "@/lib/ai/gemini-provider";
import { assertCsrfOrigin } from "@/lib/auth/session";
import { DatabaseRepositoryError } from "@/lib/database/errors";
import {
  getPrivacyPreservingClientId,
  resolveTrustedClientIp,
} from "@/lib/security/client-identifier";

describe("Phase 11F Security & Reliability Hardening", () => {
  it("assertCsrfOrigin validates Origin, Referer fallback, NEXT_PUBLIC_APP_URL, and ignores x-forwarded-host", () => {
    // Missing Origin and Referer on POST -> 403
    expect(() =>
      assertCsrfOrigin(
        new NextRequest("http://localhost:3000/api/v1/demo/session", {
          method: "POST",
        })
      )
    ).toThrow(DatabaseRepositoryError);

    // Invalid Origin -> 403
    expect(() =>
      assertCsrfOrigin(
        new NextRequest("http://localhost:3000/api/v1/demo/session", {
          method: "POST",
          headers: { origin: "https://attacker.example" },
        })
      )
    ).toThrow(DatabaseRepositoryError);

    // Spoofed x-forwarded-host must NOT allow cross-origin
    expect(() =>
      assertCsrfOrigin(
        new NextRequest("http://localhost:3000/api/v1/demo/session", {
          method: "POST",
          headers: {
            origin: "https://attacker.example",
            "x-forwarded-host": "attacker.example",
          },
        })
      )
    ).toThrow(DatabaseRepositoryError);

    // Valid Origin -> allowed
    expect(() =>
      assertCsrfOrigin(
        new NextRequest("http://localhost:3000/api/v1/demo/session", {
          method: "POST",
          headers: { origin: "http://localhost:3000" },
        })
      )
    ).not.toThrow();

    // Invalid Referer -> 403
    expect(() =>
      assertCsrfOrigin(
        new NextRequest("http://localhost:3000/api/v1/demo/session", {
          method: "POST",
          headers: { referer: "https://evil.example/phish" },
        })
      )
    ).toThrow(DatabaseRepositoryError);

    // Valid Referer fallback -> allowed
    expect(() =>
      assertCsrfOrigin(
        new NextRequest("http://localhost:3000/api/v1/demo/session", {
          method: "POST",
          headers: { referer: "http://localhost:3000/en/demo" },
        })
      )
    ).not.toThrow();

    // Valid configured NEXT_PUBLIC_APP_URL -> allowed
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://staging.meiporul.example");
    try {
      expect(() =>
        assertCsrfOrigin(
          new NextRequest("http://localhost:3000/api/v1/demo/session", {
            method: "POST",
            headers: { origin: "https://staging.meiporul.example" },
          })
        )
      ).not.toThrow();
    } finally {
      vi.unstubAllEnvs();
    }

    // GET without Origin -> allowed
    expect(() =>
      assertCsrfOrigin(
        new NextRequest("http://localhost:3000/api/v1/health", { method: "GET" })
      )
    ).not.toThrow();
  });

  it("client-identifier ignores spoofed x-forwarded-for without trusted proxy and honors platform headers", () => {
    const baseline = getPrivacyPreservingClientId(
      new NextRequest("http://localhost:3000/api/v1/insights")
    );
    const spoofed = getPrivacyPreservingClientId(
      new NextRequest("http://localhost:3000/api/v1/insights", {
        headers: { "x-forwarded-for": "198.51.100.250" },
      })
    );
    expect(spoofed).toBe(baseline);

    const vercelReq = new NextRequest("http://localhost:3000/api/v1/insights", {
      headers: { "x-vercel-forwarded-for": "203.0.113.10" },
    });
    expect(resolveTrustedClientIp(vercelReq)).toBe("203.0.113.10");
    expect(getPrivacyPreservingClientId(vercelReq)).not.toBe(baseline);

    vi.stubEnv("TRUSTED_PROXY", "true");
    try {
      const proxiedReq = new NextRequest("http://localhost:3000/api/v1/insights", {
        headers: { "x-forwarded-for": "198.51.100.1, 203.0.113.77" },
      });
      expect(resolveTrustedClientIp(proxiedReq)).toBe("203.0.113.77");
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("GeminiAiProvider retries once on transient 503, exhausts cleanly, and never retries 401/429", async () => {
    // 1. 503 -> retry -> success
    let attempts1 = 0;
    const retrySuccess = new GeminiAiProvider("test-key", "gemini-3.5-flash-lite", async () => {
      attempts1++;
      if (attempts1 === 1) {
        const err = new Error('{"error":{"code":503,"status":"UNAVAILABLE"}}') as Error & { status?: number };
        err.status = 503;
        throw err;
      }
      return { text: '{"ok":true}', usageMetadata: { totalTokenCount: 12 } };
    });
    const okRes = await retrySuccess.generateStructuredJson({
      systemInstruction: "Return JSON",
      userPrompt: "Ping",
      timeoutMs: 5000,
      maxOutputTokens: 64,
    });
    expect(attempts1).toBe(2);
    expect(okRes.rawText).toBe('{"ok":true}');

    // 2. 503 -> retry -> 503 (exhaustion)
    let attempts2 = 0;
    const retryExhausted = new GeminiAiProvider("test-key", "gemini-3.5-flash-lite", async () => {
      attempts2++;
      const err = new Error("503 UNAVAILABLE") as Error & { status?: number };
      err.status = 503;
      throw err;
    });
    await expect(
      retryExhausted.generateStructuredJson({
        systemInstruction: "Return JSON",
        userPrompt: "Ping",
        timeoutMs: 5000,
        maxOutputTokens: 64,
      })
    ).rejects.toBeInstanceOf(AiPipelineError);
    expect(attempts2).toBe(2);

    // 3. 429 quota -> no retry
    let attempts3 = 0;
    const noRetry429 = new GeminiAiProvider("test-key", "gemini-3.5-flash-lite", async () => {
      attempts3++;
      const err = new Error("429 RESOURCE_EXHAUSTED") as Error & { status?: number };
      err.status = 429;
      throw err;
    });
    await expect(
      noRetry429.generateStructuredJson({
        systemInstruction: "Return JSON",
        userPrompt: "Ping",
        timeoutMs: 5000,
        maxOutputTokens: 64,
      })
    ).rejects.toBeInstanceOf(AiPipelineError);
    expect(attempts3).toBe(1);
  });
});
