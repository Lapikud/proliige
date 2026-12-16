export const logLevels = ["debug", "info", "warn", "error"] as const;

export type LogLevel = (typeof logLevels)[number];
export type LogContext = Readonly<Record<string, unknown>>;

const sensitiveKey =
  /(authorization|cookie|password|passwd|secret|token|api[-_]?key|session|credential|set-cookie)/i;

export function sanitizeLogData(value: unknown, depth = 0): unknown {
  if (depth > 4) {
    return "[truncated]";
  }

  if (typeof value === "object" && value !== null) {
    return sanitizeObject(value, depth);
  }

  return sanitizePrimitive(value);
}

function sanitizePrimitive(value: unknown): unknown {
  if (typeof value === "bigint") {
    return `${value}n`;
  }

  if (typeof value === "function" || typeof value === "symbol") {
    return `[${typeof value}]`;
  }

  if (value === undefined || (typeof value === "number" && !Number.isFinite(value))) {
    return String(value);
  }

  return value;
}

function sanitizeObject(value: object, depth: number): unknown {
  if (value instanceof Error) {
    return serializeError(value, depth);
  }

  if (Array.isArray(value)) {
    return value.slice(0, 50).map((item) => sanitizeLogData(item, depth + 1));
  }

  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      key,
      sensitiveKey.test(key) ? "[redacted]" : sanitizeLogData(item, depth + 1),
    ]),
  );
}

const errorDetails = ["code", "reason", "detail", "cause"];

export function serializeError(error: unknown, depth = 0): Record<string, unknown> {
  if (error instanceof Error) {
    const digest: unknown = Reflect.get(error, "digest");

    return {
      name: error.name,
      message: error.message,
      ...(error.stack && { stack: error.stack }),
      ...(typeof digest === "string" && { digest }),
      ...Object.fromEntries(
        errorDetails
          .filter((key) => Reflect.get(error, key) !== undefined)
          .map((key) => [key, sanitizeLogData(Reflect.get(error, key), depth + 1)]),
      ),
    };
  }

  const safeValue = sanitizeLogData(error);

  return { message: typeof safeValue === "string" ? safeValue : JSON.stringify(safeValue) };
}

export function levelWeight(level: LogLevel): number {
  return logLevels.indexOf(level);
}
