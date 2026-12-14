export interface ExtractedErrorInfo {
  message: string;
  code?: string;
  requestId?: string;
  details?: unknown;
}

const DEFAULT_FALLBACK = "เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง";

function nonEmptyString(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

/**
 * Extracts normalized error info from standardized `{ error: { code, message, requestId, details } }`,
 * legacy `{ error: string }` / `{ message: string }`, string, or `Error` payloads so client UI
 * never renders `[object Object]`.
 */
export function extractErrorInfo(
  payload: unknown,
  fallback = DEFAULT_FALLBACK,
): ExtractedErrorInfo {
  const directString = nonEmptyString(payload);
  if (directString) {
    return { message: directString };
  }

  if (payload instanceof Error) {
    return {
      message: nonEmptyString(payload.message) ?? fallback,
    };
  }

  if (typeof payload !== "object" || payload === null) {
    return { message: fallback };
  }

  const record = payload as Record<string, unknown>;
  const nestedError = record.error;

  if (typeof nestedError === "object" && nestedError !== null) {
    const errObj = nestedError as Record<string, unknown>;
    const code = nonEmptyString(errObj.code);
    const requestId = nonEmptyString(errObj.requestId);
    const message =
      nonEmptyString(errObj.message) ??
      nonEmptyString(record.message) ??
      fallback;

    return {
      message,
      ...(code ? { code } : {}),
      ...(requestId ? { requestId } : {}),
      ...(errObj.details !== undefined ? { details: errObj.details } : {}),
    };
  }

  const legacyErrorString = nonEmptyString(nestedError);
  const topLevelMessage = nonEmptyString(record.message);
  const code = nonEmptyString(record.code);
  const requestId = nonEmptyString(record.requestId);

  return {
    message: legacyErrorString ?? topLevelMessage ?? fallback,
    ...(code ? { code } : {}),
    ...(requestId ? { requestId } : {}),
    ...(record.details !== undefined ? { details: record.details } : {}),
  };
}

export function extractErrorMessage(
  payload: unknown,
  fallback = DEFAULT_FALLBACK,
): string {
  return extractErrorInfo(payload, fallback).message;
}
