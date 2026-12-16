import { describe, expect, it } from "vitest";
import { readReviewQuery, reviewHref, toProofFilters } from "~/lib/reviewFilters";

const categories = [
  {
    id: "4d7f4117-1060-4f1f-8c1f-8b36ea881a16",
    name: "Community",
    slug: "community",
  },
  {
    id: "0a3f9c52-0f0d-4c8e-9f43-5a1c2f3c8b11",
    name: "Big Events",
    slug: "big-events",
  },
];

describe("review filters", () => {
  it("reads the search and the selected queue, ignoring invalid values", () => {
    expect(
      readReviewQuery({
        q: " bread ",
        view: "reported",
      }),
    ).toEqual({
      q: "bread",
      view: "reported",
    });

    expect(
      readReviewQuery({
        q: ["a", "b"],
        view: "unknown",
      }),
    ).toEqual({ q: "" });
  });

  it("turns typed filters into proof filters", () => {
    expect(
      toProofFilters('poster category:"big events" rule:repeatable is:own', categories),
    ).toEqual({
      words: ["poster"],
      categoryIds: ["0a3f9c52-0f0d-4c8e-9f43-5a1c2f3c8b11"],
      policies: ["repeatable"],
      origins: ["own"],
    });
  });

  it("leaves unused filters open and matches nothing for an unknown category", () => {
    expect(toProofFilters("", categories)).toEqual({ words: [] });

    expect(toProofFilters("category:unknown", categories).categoryIds).toEqual([]);
  });

  it("keeps the search when switching queues", () => {
    const params = new URL(reviewHref("is:own bread", "requested"), "https://example.org")
      .searchParams;

    expect(params.get("q")).toBe("is:own bread");
    expect(params.get("view")).toBe("requested");
    expect(reviewHref("")).toBe("/admin/review");
  });
});
