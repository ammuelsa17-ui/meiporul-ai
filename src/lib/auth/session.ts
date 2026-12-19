import type { NextRequest, NextResponse } from "next/server";
import { DEMO_PERSONAS } from "@/data/demo-personas";
import { DatabaseRepositoryError } from "@/lib/database/errors";
import { createDemoWorkspaceRepository } from "@/lib/database/factory";
import type { DemoPersona, DemoSession } from "@/types/domain";

export const DEMO_SESSION_COOKIE = "meiporul_demo_session";

export interface AuthenticatedDemoContext {
  session: DemoSession;
  persona: DemoPersona;
}

export function setDemoSessionCookie(
  response: NextResponse,
  rawToken: string,
  expiresAtIso: string
): void {
  response.cookies.set({
    name: DEMO_SESSION_COOKIE,
    value: rawToken,
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    expires: new Date(expiresAtIso),
  });
}

export function clearDemoSessionCookie(response: NextResponse): void {
  response.cookies.set({
    name: DEMO_SESSION_COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 0,
  });
}

function getAllowedOrigins(request: NextRequest): Set<string> {
  const allowed = new Set<string>();
  const configuredAppUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configuredAppUrl) {
    try {
      allowed.add(new URL(configuredAppUrl).origin);
    } catch {
      // Ignore malformed NEXT_PUBLIC_APP_URL; fall back to request origin
    }
  }

  allowed.add(request.nextUrl.origin);

  const hostHeader = request.headers.get("host");
  if (hostHeader) {
    const protocol = request.nextUrl.protocol || "http:";
    allowed.add(`${protocol}//${hostHeader}`);
  }

  return allowed;
}

export function assertCsrfOrigin(request: NextRequest): void {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return;

  const allowedOrigins = getAllowedOrigins(request);
  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");

  const candidate = origin ?? referer;
  if (!candidate) {
    throw new DatabaseRepositoryError(
      "UNAUTHORIZED_SESSION",
      "Missing Origin or Referer header on state-changing request.",
      403
    );
  }

  try {
    const parsedOrigin = new URL(candidate).origin;
    if (!allowedOrigins.has(parsedOrigin)) {
      throw new DatabaseRepositoryError(
        "UNAUTHORIZED_SESSION",
        "Cross-origin state-changing request rejected by CSRF protection.",
        403
      );
    }
  } catch (err) {
    if (err instanceof DatabaseRepositoryError) throw err;
    throw new DatabaseRepositoryError(
      "UNAUTHORIZED_SESSION",
      "Invalid Origin or Referer header.",
      403
    );
  }
}

export async function getOptionalDemoContext(
  request: NextRequest
): Promise<AuthenticatedDemoContext | null> {
  const rawToken = request.cookies.get(DEMO_SESSION_COOKIE)?.value;
  if (!rawToken) return null;

  const repo = createDemoWorkspaceRepository();
  const session = await repo.verifySessionToken(rawToken);
  if (!session) return null;

  const persona = DEMO_PERSONAS.find((p) => p.id === session.personaId);
  if (!persona) return null;

  return { session, persona };
}

export async function requireDemoSession(
  request: NextRequest
): Promise<AuthenticatedDemoContext> {
  const ctx = await getOptionalDemoContext(request);
  if (!ctx) {
    throw new DatabaseRepositoryError(
      "UNAUTHORIZED_SESSION",
      "Active demo session required. Please select a fictional demo persona.",
      401
    );
  }
  return ctx;
}
