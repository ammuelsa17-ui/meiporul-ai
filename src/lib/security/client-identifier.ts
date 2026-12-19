import crypto from "node:crypto";
import type { NextRequest } from "next/server";
import { getServerEnv } from "@/lib/env";

/**
 * Resolves a privacy-preserving HMAC-SHA256 client identifier for rate limiting.
 *
 * Trusted Proxy Assumptions:
 * - On Vercel, `x-vercel-forwarded-for` is set by the platform edge and cannot be
 *   forged by external clients.
 * - Behind another trusted reverse proxy (`TRUSTED_PROXY="true"`), the rightmost
 *   address in `x-forwarded-for` (or `x-real-ip`) is appended by the trusted proxy.
 * - On direct connections without a trusted proxy, client-supplied `x-forwarded-for`
 *   headers are ignored so attackers cannot spoof arbitrary IPs to bypass rate limits.
 */
export function resolveTrustedClientIp(request: NextRequest): string {
  const vercelIp = request.headers.get("x-vercel-forwarded-for");
  if (vercelIp) {
    return vercelIp.split(",")[0]!.trim() || "127.0.0.1";
  }

  const cfIp = request.headers.get("cf-connecting-ip");
  if (cfIp && process.env.TRUSTED_PROXY === "true") {
    return cfIp.trim();
  }

  if (process.env.TRUSTED_PROXY === "true" || process.env.VERCEL === "1") {
    const realIp = request.headers.get("x-real-ip");
    if (realIp) return realIp.trim();

    const forwarded = request.headers.get("x-forwarded-for");
    if (forwarded) {
      const parts = forwarded
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      return parts[parts.length - 1] ?? "127.0.0.1";
    }
  }

  return "127.0.0.1";
}

export function getPrivacyPreservingClientId(request: NextRequest): string {
  const env = getServerEnv();
  const trustedIp = resolveTrustedClientIp(request);
  return crypto
    .createHmac("sha256", env.RATE_LIMIT_IDENTIFIER_SECRET)
    .update(trustedIp)
    .digest("hex")
    .slice(0, 24);
}
