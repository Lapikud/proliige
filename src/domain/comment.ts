import { feedConfig } from "~/config/feed";

export type CommentValidationFailure =
  | { kind: "empty" }
  | {
      kind: "too_long";
      length: number;
      maxLength: number;
    };

export function validateCommentBody(raw: string): CommentValidationFailure | null {
  const trimmed = raw.trim();

  if (trimmed.length === 0) {
    return { kind: "empty" };
  }

  if (trimmed.length > feedConfig.maxCommentLength) {
    return {
      kind: "too_long",
      length: trimmed.length,
      maxLength: feedConfig.maxCommentLength,
    };
  }

  return null;
}

export function describeCommentFailure(failure: CommentValidationFailure): string {
  return failure.kind === "empty"
    ? "Write something first."
    : `Comments are limited to ${failure.maxLength} characters.`;
}

export function normaliseCommentBody(raw: string): string {
  return raw.trim().replaceAll("\r\n", "\n");
}

export const rateLimitWindowStart = (now: Date, limit = feedConfig.commentRateLimit): Date =>
  new Date(now.getTime() - limit.windowSeconds * 1000);

export function rateLimitRetryAt(
  recentCommentTimes: ReadonlyArray<Date>,
  now: Date,
  limit = feedConfig.commentRateLimit,
): Date | null {
  const windowStart = rateLimitWindowStart(now, limit);
  const withinWindow = recentCommentTimes.filter((time) => time >= windowStart);

  if (withinWindow.length < limit.maxComments) {
    return null;
  }

  const oldest = Math.min(...withinWindow.map((time) => time.getTime()));

  return new Date(oldest + limit.windowSeconds * 1000);
}
