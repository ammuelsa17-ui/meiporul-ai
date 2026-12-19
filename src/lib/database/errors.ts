export type DatabaseErrorCode =
  | "CONFIGURATION_ERROR"
  | "QUERY_FAILED"
  | "NOT_FOUND"
  | "SESSION_EXPIRED"
  | "UNAUTHORIZED_SESSION"
  | "VALIDATION_ERROR";

export class DatabaseRepositoryError extends Error {
  public readonly code: DatabaseErrorCode;
  public readonly statusCode: number;

  constructor(
    code: DatabaseErrorCode,
    message: string,
    statusCode: number = 500
  ) {
    super(message);
    this.name = "DatabaseRepositoryError";
    this.code = code;
    this.statusCode = statusCode;
  }
}
