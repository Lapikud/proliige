import { describe, expect, it } from "vitest";
import { decodeFeedCursor, encodeFeedCursor, readFeedCategory } from "~/domain/feed";

const approvedAt = "2026-09-18T12:34:56.789Z";
const proofId = "3f0c8a52-6f1e-4b7a-9c55-0d2f4b6f1a11";

describe("readFeedCategory", () => {
  it.each([
    ["recognitions", "recognitions"],
    ["3f2504e0-4f89-41d3-9a0c-0305e82c3301", "3f2504e0-4f89-41d3-9a0c-0305e82c3301"],
    ["not-a-category", null],
    [["a", "b"], null],
    [undefined, null],
  ])("reads %j as %j", (value, expected) => {
    expect(readFeedCategory(value)).toBe(expected);
  });
});

describe("feed cursor", () => {
  it("round-trips an approval timestamp and proof id", () => {
    const cursor = {
      approvedAt: new Date(approvedAt),
      proofId,
    };

    const decoded = decodeFeedCursor(encodeFeedCursor(cursor));

    expect(decoded?.proofId).toBe(proofId);
    expect(decoded?.approvedAt.toISOString()).toBe(approvedAt);
  });

  it("is URL-safe", () => {
    const encoded = encodeFeedCursor({
      approvedAt: new Date(approvedAt),
      proofId,
    });

    expect(encoded).toBe(encodeURIComponent(encoded));
  });

  it("treats a missing cursor as the first page", () => {
    expect(decodeFeedCursor(null)).toBeNull();
    expect(decodeFeedCursor(undefined)).toBeNull();
    expect(decodeFeedCursor("")).toBeNull();
  });

  it("rejects a cursor whose id is not a uuid", () => {
    expect(
      decodeFeedCursor(Buffer.from("2026-09-18T12:34:56.789Z|proof-1").toString("base64url")),
    ).toBeNull();
  });

  it("rejects a malformed cursor instead of throwing", () => {
    expect(decodeFeedCursor("not-base64-%%%")).toBeNull();
    expect(decodeFeedCursor(Buffer.from("no-separator").toString("base64url"))).toBeNull();

    expect(
      decodeFeedCursor(
        Buffer.from("not-a-date|3f0c8a52-6f1e-4b7a-9c55-0d2f4b6f1a11").toString("base64url"),
      ),
    ).toBeNull();
  });
});
