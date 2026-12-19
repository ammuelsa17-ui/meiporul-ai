import type { NextRequest } from "next/server";
import { DatabaseRepositoryError } from "@/lib/database/errors";

export async function readBoundedJsonBody<T = unknown>(
  request: NextRequest,
  maxBytes: number = 16_384
): Promise<T> {
  const rawText = await request.text();
  if (Buffer.byteLength(rawText, "utf8") > maxBytes) {
    throw new DatabaseRepositoryError(
      "VALIDATION_ERROR",
      `Request payload exceeds maximum allowed size (${maxBytes} bytes).`,
      413
    );
  }
  try {
    return JSON.parse(rawText) as T;
  } catch {
    throw new DatabaseRepositoryError(
      "VALIDATION_ERROR",
      "Malformed JSON request body.",
      400
    );
  }
}
