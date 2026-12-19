import { isHttpError, json, type RequestEvent } from "@sveltejs/kit";
import type { HandleServerError } from "@sveltejs/kit/hooks";
import { randomUUID } from "node:crypto";

export const SERVICE_NAME = "printer-server";

export interface ApiErrorPayload {
  error: {
    code: string;
    message: string;
    requestId: string;
    details?: unknown;
  };
}

export interface AppErrorOptions {
  status?: number;
  code?: string;
  details?: unknown;
  expose?: boolean;
  cause?: unknown;
}

export class AppError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;
  readonly expose: boolean;

  constructor(message: string, options: AppErrorOptions = {}) {
    super(
      message,
      options.cause !== undefined ? { cause: options.cause } : undefined,
    );
    this.name = "AppError";
    this.status = options.status ?? 500;
    this.code = options.code ?? statusToDefaultCode(this.status);
    this.details = options.details;
    this.expose = options.expose ?? this.status < 500;
  }
}

export function statusToDefaultCode(status: number): string {
  switch (status) {
    case 400:
      return "BAD_REQUEST";
    case 401:
      return "UNAUTHORIZED";
    case 403:
      return "FORBIDDEN";
    case 404:
      return "NOT_FOUND";
    case 409:
      return "CONFLICT";
    case 413:
      return "PAYLOAD_TOO_LARGE";
    case 422:
      return "UNPROCESSABLE_ENTITY";
    case 429:
      return "TOO_MANY_REQUESTS";
    case 502:
      return "BAD_GATEWAY";
    case 503:
      return "SERVICE_UNAVAILABLE";
    case 504:
      return "GATEWAY_TIMEOUT";
    default:
      return status >= 500 ? "INTERNAL_ERROR" : "REQUEST_ERROR";
  }
}

function defaultSafeMessage(status: number): string {
  switch (status) {
    case 400:
      return "ข้อมูลคำขอไม่ถูกต้อง";
    case 401:
      return "กรุณาเข้าสู่ระบบใหม่อีกครั้ง";
    case 403:
      return "คุณไม่มีสิทธิ์ดำเนินการนี้";
    case 404:
      return "ไม่พบข้อมูลที่ร้องขอ";
    case 502:
      return "ไม่สามารถเชื่อมต่อบริการปลายทางได้";
    case 503:
      return "บริการไม่พร้อมใช้งานชั่วคราว";
    default:
      return status >= 500
        ? "เกิดข้อผิดพลาดภายในระบบ กรุณาลองใหม่อีกครั้ง"
        : "ไม่สามารถดำเนินการตามคำขอได้";
  }
}

export function generateRequestId(): string {
  return `req_${randomUUID().replace(/-/g, "").slice(0, 16)}`;
}

export function resolveRequestId(
  event?: Pick<RequestEvent, "locals" | "request"> | null,
  explicitRequestId?: string,
): string {
  if (explicitRequestId && explicitRequestId.trim()) {
    return explicitRequestId.trim();
  }
  const localsId = event?.locals?.requestId;
  if (typeof localsId === "string" && localsId.trim()) {
    return localsId.trim();
  }
  const headerId = event?.request?.headers?.get("x-request-id")?.trim();
  if (headerId && /^[A-Za-z0-9._-]{1,64}$/.test(headerId)) {
    return headerId;
  }
  const generated = generateRequestId();
  if (event?.locals) {
    event.locals.requestId = generated;
  }
  return generated;
}

function serializeError(err: unknown): Record<string, unknown> {
  if (err instanceof Error) {
    const anyErr = err as Error & {
      status?: unknown;
      code?: unknown;
      response?: unknown;
      data?: unknown;
      cause?: unknown;
    };
    return {
      name: err.name,
      message: err.message,
      ...(anyErr.status !== undefined ? { status: anyErr.status } : {}),
      ...(anyErr.code !== undefined ? { code: anyErr.code } : {}),
      ...(anyErr.response !== undefined ? { pbResponse: anyErr.response } : {}),
      ...(anyErr.cause !== undefined ? { cause: serializeError(anyErr.cause) } : {}),
      stack: err.stack,
    };
  }
  if (typeof err === "object" && err !== null) {
    return { raw: err };
  }
  return { value: String(err) };
}

export interface LogErrorMeta {
  service?: string;
  requestId?: string;
  status?: number;
  code?: string;
  level?: "error" | "warn";
  [key: string]: unknown;
}

export function logError(
  context: string,
  err: unknown,
  meta: LogErrorMeta = {},
): void {
  try {
    const {
      service = SERVICE_NAME,
      level,
      requestId,
      status,
      code,
      ...rest
    } = meta;
    const effectiveLevel =
      level ?? (status !== undefined && status < 500 ? "warn" : "error");
    const entry = {
      timestamp: new Date().toISOString(),
      level: effectiveLevel,
      service,
      context,
      ...(requestId ? { requestId } : {}),
      ...(status !== undefined ? { status } : {}),
      ...(code ? { code } : {}),
      ...rest,
      error: serializeError(err),
    };
    const logFn = effectiveLevel === "warn" ? console.warn : console.error;
    logFn(`[${service}] ${context}`, JSON.stringify(entry));
  } catch (loggingErr) {
    console.error(`[${SERVICE_NAME}] logError fallback (${context}):`, err, loggingErr);
  }
}

export interface JsonErrorOptions {
  status?: number;
  code?: string;
  message?: string;
  requestId?: string;
  event?: Pick<RequestEvent, "locals" | "request" | "url">;
  details?: unknown;
  headers?: HeadersInit;
  context?: string;
  log?: boolean;
}

export function jsonErrorResponse(
  errorOrOptions: unknown,
  maybeOptions?: JsonErrorOptions,
): Response {
  const isOptionsOnly =
    maybeOptions === undefined &&
    typeof errorOrOptions === "object" &&
    errorOrOptions !== null &&
    !(errorOrOptions instanceof Error) &&
    ("status" in errorOrOptions ||
      "code" in errorOrOptions ||
      "message" in errorOrOptions ||
      "event" in errorOrOptions);

  const err = isOptionsOnly ? undefined : errorOrOptions;
  const options: JsonErrorOptions = isOptionsOnly
    ? (errorOrOptions as JsonErrorOptions)
    : (maybeOptions ?? {});

  const appErr = err instanceof AppError ? err : null;
  const status = options.status ?? appErr?.status ?? 500;
  const code = options.code ?? appErr?.code ?? statusToDefaultCode(status);
  const requestId = resolveRequestId(options.event, options.requestId);
  const details = options.details !== undefined ? options.details : appErr?.details;

  let safeMessage = options.message;
  if (!safeMessage) {
    if (appErr && appErr.expose) {
      safeMessage = appErr.message;
    } else if (status < 500 && err instanceof Error && err.message.trim()) {
      safeMessage = err.message.trim();
    } else {
      safeMessage = defaultSafeMessage(status);
    }
  }

  const shouldLog = options.log ?? (status >= 500 || err !== undefined);
  if (shouldLog) {
    logError(options.context ?? "api.error", err ?? new Error(safeMessage), {
      requestId,
      status,
      code,
      method: options.event?.request?.method,
      path: options.event?.url?.pathname,
    });
  }

  const headers = new Headers(options.headers);
  headers.set("x-request-id", requestId);

  const body: ApiErrorPayload = {
    error: {
      code,
      message: safeMessage,
      requestId,
      ...(details !== undefined ? { details } : {}),
    },
  };

  return json(body, { status, headers });
}

export function createHandleError(
  serviceName = SERVICE_NAME,
): HandleServerError {
  return ({ error, event, kind }) => {
    const requestId = resolveRequestId(event);
    const appErr = error instanceof AppError ? error : null;
    const status =
      appErr?.status ??
      (isHttpError(error)
        ? error.status
        : kind === "framework" || kind === "validation"
          ? error.status
          : typeof (error as { status?: unknown })?.status === "number"
            ? Number((error as { status: number }).status)
            : 500);
    const message =
      kind === "framework" || kind === "validation" || kind === "app"
        ? error.message
        : error instanceof Error
          ? error.message
          : "";
    const code = appErr?.code ?? statusToDefaultCode(status);

    logError("hooks.handleError", error, {
      service: serviceName,
      requestId,
      status,
      code,
      method: event.request.method,
      path: event.url.pathname,
      level: status < 500 ? "warn" : "error",
    });

    let safeMessage: string;
    if (appErr && appErr.expose) {
      safeMessage = appErr.message;
    } else if (status < 500 && message && message !== "Internal Error") {
      safeMessage = message;
    } else if (status < 500 && error instanceof Error && error.message.trim()) {
      safeMessage = error.message.trim();
    } else {
      safeMessage = defaultSafeMessage(status);
    }

    return {
      message: safeMessage,
      code,
      requestId,
    };
  };
}
