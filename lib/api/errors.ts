export interface FieldError {
  field: string | null;
  message: string;
}

/** Thrown for every non-2xx answer from the API or the session layer. */
export class ApiError extends Error {
  readonly status: number;
  readonly errors: FieldError[];
  readonly requestId: string | null;
  readonly retryAfter: number | null;

  constructor(status: number, message: string, errors: FieldError[] = [], requestId: string | null = null, retryAfter: number | null = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
    this.requestId = requestId;
    this.retryAfter = retryAfter;
  }

  /** Field errors keyed by field name, for forms. Nested names ("body.amount") use the last part. */
  get fieldErrors(): Record<string, string> {
    const out: Record<string, string> = {};
    for (const e of this.errors) {
      if (!e.field) continue;
      const key = e.field.split(".").pop() ?? e.field;
      out[key] ??= e.message;
    }
    return out;
  }
}

export function errorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (error instanceof ApiError) {
    if (error.status === 429) {
      return error.retryAfter
        ? `Too many attempts. Try again in ${error.retryAfter} seconds.`
        : "Too many attempts. Please wait a moment and try again.";
    }
    if (error.status === 0) return "Can't reach clipNG right now. Check your connection.";
    // A validation failure with a single, non-field error reads better than the generic title.
    const general = error.errors.find((e) => !e.field);
    if (error.message === "Validation failed" && general) return general.message;
    if (error.message === "Validation failed" && error.errors.length) return error.errors[0].message;
    return error.message || fallback;
  }
  return fallback;
}
