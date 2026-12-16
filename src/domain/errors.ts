export type DomainErrorCode =
  "UNAUTHENTICATED" | "FORBIDDEN" | "NOT_FOUND" | "VALIDATION" | "CONFLICT" | "RATE_LIMITED";

export class DomainError extends Error {
  override readonly name = "DomainError";
  constructor(
    readonly code: DomainErrorCode,
    message: string,
    readonly details?: Record<string, unknown>,
  ) {
    super(message);
  }
}

export const unauthenticated = (m = "Authentication required.") =>
  new DomainError("UNAUTHENTICATED", m);
export const forbidden = (m = "You are not allowed to do that.") => new DomainError("FORBIDDEN", m);
export const notFound = (m = "Not found.") => new DomainError("NOT_FOUND", m);
export const validation = (m: string, details?: Record<string, unknown>) =>
  new DomainError("VALIDATION", m, details);
export const conflict = (m: string, details?: Record<string, unknown>) =>
  new DomainError("CONFLICT", m, details);
export const rateLimited = (m: string, details?: Record<string, unknown>) =>
  new DomainError("RATE_LIMITED", m, details);

export const proofNotFound = () => notFound("That proof does not exist.");
export const categoryNotFound = () => notFound("That category does not exist.");
export const taskNotFound = () => notFound("That task does not exist.");
export const postNotOnFeed = () => notFound("That post is not on the feed.");
export const taskRemoved = () => conflict("Removed tasks cannot be changed.");

export function isDomainError(value: unknown): value is DomainError {
  return value instanceof DomainError;
}
