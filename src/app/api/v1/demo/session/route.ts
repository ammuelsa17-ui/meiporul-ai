import type { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api/response";
import {
  assertCsrfOrigin,
  clearDemoSessionCookie,
  getOptionalDemoContext,
  setDemoSessionCookie,
} from "@/lib/auth";
import { createDemoWorkspaceRepository } from "@/lib/database/factory";
import { getServerEnv } from "@/lib/env";
import { readBoundedJsonBody } from "@/lib/security/request-guard";

const CreateSessionSchema = z
  .object({
    personaCode: z.enum([
      "PERSONA_CITIZEN",
      "PERSONA_RESEARCHER",
      "PERSONA_JOURNALIST",
      "PERSONA_ADMIN",
    ]),
  })
  .strict();

export async function GET(request: NextRequest) {
  try {
    const ctx = await getOptionalDemoContext(request);
    const repo = createDemoWorkspaceRepository();
    const personas = await repo.listPersonas();

    return apiSuccess({
      data: {
        authenticated: Boolean(ctx),
        session: ctx?.session ?? null,
        persona: ctx?.persona ?? null,
        personas,
      },
      datasetVersion: "synth-tn-v1.0.0",
      cacheControl: "private, no-store",
    });
  } catch (err) {
    return apiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    assertCsrfOrigin(request);
    const raw = await readBoundedJsonBody(request, 4096);
    const body = CreateSessionSchema.parse(raw);

    const repo = createDemoWorkspaceRepository();
    const prev = await getOptionalDemoContext(request);
    if (prev) {
      await repo.deleteSession(prev.session.id);
    }

    const env = getServerEnv();
    const { session, rawToken } = await repo.createSession(
      body.personaCode,
      env.DEMO_SESSION_TTL_HOURS * 60
    );

    const personas = await repo.listPersonas();
    const persona = personas.find((p) => p.id === session.personaId) ?? null;

    const response = apiSuccess({
      data: { authenticated: true, session, persona },
      datasetVersion: "synth-tn-v1.0.0",
      cacheControl: "private, no-store",
    });
    setDemoSessionCookie(response, rawToken, session.expiresAt);
    return response;
  } catch (err) {
    return apiError(err);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    assertCsrfOrigin(request);
    const ctx = await getOptionalDemoContext(request);
    if (ctx) {
      const repo = createDemoWorkspaceRepository();
      await repo.deleteSession(ctx.session.id);
    }

    const response = apiSuccess({
      data: { authenticated: false, signedOut: true },
      datasetVersion: "synth-tn-v1.0.0",
      cacheControl: "private, no-store",
    });
    clearDemoSessionCookie(response);
    return response;
  } catch (err) {
    return apiError(err);
  }
}
