export type ApiErrorKind = "HTTP" | "NETWORK" | "TIMEOUT" | "CANCELLED";

interface ErrorEnvelope {
  error?: { code?: unknown; message?: unknown; attempts_left?: unknown; retry_after_seconds?: unknown };
}

function envelopeError(details: unknown): ErrorEnvelope["error"] {
  if (!details || typeof details !== "object") return undefined;
  const { error } = details as ErrorEnvelope;
  return error && typeof error === "object" ? error : undefined;
}

export class ApiError extends Error {
  override readonly name = "ApiError";

  constructor(
    message: string,
    readonly status: number,
    readonly url: string,
    readonly details?: unknown,
    readonly kind: ApiErrorKind = status > 0 ? "HTTP" : "NETWORK",
    readonly retryAfterSeconds?: number,
  ) {
    super(message);
  }

  get code(): string | undefined {
    const code = envelopeError(this.details)?.code;
    return typeof code === "string" ? code : undefined;
  }

  get serverMessage(): string | undefined {
    const message = envelopeError(this.details)?.message;
    return typeof message === "string" ? message : undefined;
  }

  /** Tries left after a wrong OTP, when the backend says so. */
  get attemptsLeft(): number | undefined {
    const left = envelopeError(this.details)?.attempts_left;
    return typeof left === "number" ? left : undefined;
  }

  /** How long to wait: the Retry-After header, else the same figure in the error body. */
  get waitSeconds(): number | undefined {
    if (this.retryAfterSeconds !== undefined) return this.retryAfterSeconds;
    const wait = envelopeError(this.details)?.retry_after_seconds;
    return typeof wait === "number" ? wait : undefined;
  }

  get isNotFound(): boolean {
    return this.status === 404;
  }

  get isUnauthorized(): boolean {
    return this.status === 401 || this.status === 403;
  }

  get isRateLimited(): boolean {
    return this.status === 429;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}
