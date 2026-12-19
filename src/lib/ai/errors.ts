export type AiErrorCode =
  | "INVALID_INPUT"
  | "PRIVACY_BLOCKED"
  | "RATE_LIMITED"
  | "BUDGET_EXHAUSTED"
  | "PROVIDER_TIMEOUT"
  | "PROVIDER_UNAVAILABLE"
  | "OUTPUT_VALIDATION_FAILED";

export class AiPipelineError extends Error {
  public readonly code: AiErrorCode;
  public readonly statusCode: number;

  constructor(code: AiErrorCode, message: string, statusCode: number = 400) {
    super(message);
    this.name = "AiPipelineError";
    this.code = code;
    this.statusCode = statusCode;
  }
}
