import { z } from "zod";
import type { ProofFilters } from "~/domain/proof";
import { type Category, taskPolicies } from "~/domain/task";
import { allowedValues, type Filter, parseQuery } from "./searchQuery";
import { categoryFilter, ruleFilter, ruleValues } from "./taskFilters";

const reviewQuerySchema = z.object({
  q: z.string().trim().max(200).catch(""),
  view: z.enum(["requested", "all", "reported"]).optional().catch(undefined),
});

export type ReviewQuery = z.output<typeof reviewQuerySchema>;
export type ReviewView = ReviewQuery["view"];

export function readReviewQuery(
  params: Record<string, string | Array<string> | undefined>,
): ReviewQuery {
  return reviewQuerySchema.parse(params);
}

const originFilter: Filter = {
  key: "is",
  label: "Task",
  options: [
    {
      value: "listed",
      label: "From the task list",
    },
    {
      value: "own",
      label: "Own task",
    },
  ],
};

export const reviewFilters = (categories: Iterable<string>): ReadonlyArray<Filter> => [
  categoryFilter(categories),
  ruleFilter,
  originFilter,
];

export function toProofFilters(query: string, categories: ReadonlyArray<Category>): ProofFilters {
  const filters = reviewFilters(categories.map(({ name }) => name));
  const parsed = parseQuery(query, filters);
  const byKey = new Map(filters.map((filter) => [filter.key, allowedValues(parsed, filter)]));
  const names = byKey.get("category");
  const rules = byKey.get("rule");
  const origins = byKey.get("is");

  return {
    words: parsed.words,
    categoryIds:
      names &&
      categories.filter(({ name }) => names.includes(name.toLocaleLowerCase())).map(({ id }) => id),
    policies: rules && taskPolicies.filter((policy) => rules.includes(ruleValues[policy])),
    origins: origins?.map((origin) => (origin === "own" ? "own" : "listed")),
  };
}

export function reviewHref(query: string, view?: ReviewView): string {
  const params = new URLSearchParams();

  if (view !== undefined) {
    params.set("view", view);
  }

  if (query.trim()) {
    params.set("q", query.trim());
  }

  const search = params.toString();

  return search ? `/admin/review?${search}` : "/admin/review";
}
