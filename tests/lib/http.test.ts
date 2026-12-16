import { describe, expect, it, vi } from "vitest";
import { notFound } from "~/domain/errors";
import { route } from "~/lib/http";

const requestId = "review-test";

const { errorLog } = vi.hoisted(() => ({ errorLog: vi.fn() }));

vi.mock("~/lib/logging/server", () => ({ logger: { error: errorLog } }));

const request = () =>
  new Request("http://example.test/api/photos/x/y", {
    headers: { "x-request-id": requestId },
  });

describe("route errors", () => {
  it("returns an expected 404 without logging an unhandled error", async () => {
    errorLog.mockClear();

    const response = await route(() => Promise.reject(notFound("That photo does not exist.")))(
      request(),
      undefined,
    );

    expect(response.status).toBe(404);
    expect(response.headers.get("x-request-id")).toBe(requestId);

    expect(await response.json()).toEqual({
      error: "That photo does not exist.",
      code: "NOT_FOUND",
    });

    expect(errorLog).not.toHaveBeenCalled();
  });

  it("logs unexpected failures and returns a generic 500", async () => {
    errorLog.mockClear();
    const failure = new Error("Database unavailable");
    const response = await route(() => Promise.reject(failure))(request(), undefined);

    expect(response.status).toBe(500);
    expect(response.headers.get("x-request-id")).toBe(requestId);
    expect(await response.json()).toEqual({ error: "Something went wrong." });

    expect(errorLog).toHaveBeenCalledWith("route.unhandled_error", failure, {
      method: "GET",
      path: "/api/photos/x/y",
      requestId,
    });
  });
});
