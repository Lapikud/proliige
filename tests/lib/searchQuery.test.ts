import { describe, expect, it } from "vitest";
import {
  type Filter,
  matchesQuery,
  parseQuery,
  selectedValue,
  suggestTerms,
  withFilter,
} from "~/lib/searchQuery";

const bigEvents = "big events";
const helpdeskOnly = "category:helpdesk";

const category: Filter = {
  key: "category",
  label: "Category",
  options: [
    {
      value: "helpdesk",
      label: "Helpdesk",
    },
    {
      value: bigEvents,
      label: "Big Events",
    },
  ],
};

const status: Filter = {
  key: "is",
  label: "Status",
  options: [
    {
      value: "open",
      label: "Open",
    },
    {
      value: "pinned",
      label: "Pinned",
    },
  ],
};

const points: Filter = {
  key: "points",
  label: "Points",
  numeric: true,
  options: [],
};

const filters = [category, status, points];

const matches = (query: string) =>
  matchesQuery(parseQuery(query, filters), {
    text: ["Bake bread", "Use rye flour"],
    values: {
      category: ["Big Events"],
      is: ["open", "pinned"],
      points: 50,
    },
  });

const queries = (query: string) => suggestTerms(query, filters).map((item) => item.query);

describe("search query", () => {
  it.each([
    "",
    "RYE bread",
    'category:"big events"',
    "category:helpdesk,big",
    "is:open is:pinned",
    "-category:helpdesk",
    "points:50",
    "points:>=50 points:<51",
    "points:10..60",
  ])("matches %j", (query) => {
    expect(matches(query)).toBe(true);
  });

  it.each([
    "cake",
    "unknown:value",
    helpdeskOnly,
    "is:taken",
    "-is:pinned",
    "points:>50",
    "points:1..49",
  ])("does not match %j", (query) => {
    expect(matches(query)).toBe(false);
  });

  it.each(["category:", "category:b", 'category:"big ev', "points:", "points:>", "-", "-i"])(
    "does not empty the list while typing %j",
    (query) => {
      expect(matches(query)).toBe(true);
    },
  );

  it("replaces, adds and removes one filter without touching the rest", () => {
    const added = withFilter("bread is:open", category, bigEvents, filters);

    expect(added).toBe('bread is:open category:"big events"');
    expect(selectedValue(added, category, filters)).toBe(bigEvents);

    expect(withFilter(added, category, "helpdesk", filters)).toBe(
      "bread is:open category:helpdesk",
    );

    expect(withFilter(added, category, undefined, filters)).toBe("bread is:open");
  });

  it("suggests filters, then their values", () => {
    expect(queries("bread cat")).toEqual(["bread category:"]);
    expect(queries("category:")).toEqual([`${helpdeskOnly} `, 'category:"big events" ']);
    expect(queries("category:helpdesk,b")).toEqual(['category:helpdesk,"big events" ']);
    expect(queries("-is:p")).toEqual(["-is:pinned "]);
    expect(queries("help")).toEqual([`${helpdeskOnly} `]);
    expect(queries("is:open")).toEqual([]);
    expect(queries("bread ")).toEqual([]);
  });
});
