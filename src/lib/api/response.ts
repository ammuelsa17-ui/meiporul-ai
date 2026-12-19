import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AiPipelineError } from "@/lib/ai/errors";
import { DatabaseRepositoryError } from "@/lib/database/errors";
import type { ApiResponse, ValidationIssue } from "@/types/domain";

export function apiSuccess<T>(params: {
  data: T;
  datasetVersion: string;
  warnings?: ValidationIssue[];
  status?: number;
  cacheControl?: string;
}) {
  const body: ApiResponse<T> = {
    success: true,
    data: params.data,
    warnings: params.warnings ?? [],
    meta: {
      requestId: crypto.randomUUID(),
      datasetVersion: params.datasetVersion,
      isSynthetic: true,
      timestamp: new Date().toISOString(),
    },
  };

  return NextResponse.json(body, {
    status: params.status ?? 200,
    headers: params.cacheControl
      ? { "Cache-Control": params.cacheControl }
      : undefined,
  });
}

export function apiError(
  err: unknown,
  datasetVersion: string = "synth-tn-v1.0.0"
) {
  let status = 500;
  let code = "INTERNAL_ERROR";
  let message = "An unexpected error occurred while processing the request.";

  if (err instanceof ZodError) {
    status = 400;
    code = "INVALID_PARAMETERS";
    message = err.issues
      .map((i) => `${i.path.join(".") || "param"}: ${i.message}`)
      .join("; ");
  } else if (err instanceof DatabaseRepositoryError) {
    status = err.statusCode;
    code = err.code;
    message = err.message;
  } else if (err instanceof AiPipelineError) {
    status = err.statusCode;
    code = err.code;
    message = err.message;
  }

  const body: ApiResponse<null> = {
    success: false,
    data: null,
    warnings: [],
    error: { code, message },
    meta: {
      requestId: crypto.randomUUID(),
      datasetVersion,
      isSynthetic: true,
      timestamp: new Date().toISOString(),
    },
  };

  return NextResponse.json(body, { status });
}
