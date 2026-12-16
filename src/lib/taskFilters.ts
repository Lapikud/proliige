import type { TaskPolicy } from "~/domain/task";
import { type Filter, parseQuery, selectedValue } from "./searchQuery";

export const ruleValues: Record<TaskPolicy, string> = {
  single_winner: "first",
  one_per_user: "once",
  repeatable: "repeatable",
};

export const categoryFilter = (names: Iterable<string>): Filter => ({
  key: "category",
  label: "Category",
  options: [...new Set(names)].map((name) => ({
    value: name.toLocaleLowerCase(),
    label: name,
  })),
});

export const ruleFilter: Filter = {
  key: "rule",
  label: "Rule",
  options: [
    {
      value: ruleValues.single_winner,
      label: "First to complete it",
    },
    {
      value: ruleValues.one_per_user,
      label: "Once per user",
    },
    {
      value: ruleValues.repeatable,
      label: "Repeatable",
    },
  ],
};

const needsFilter: Filter = {
  key: "needs",
  label: "Needs",
  options: [
    {
      value: "photo",
      label: "Photo",
    },
    {
      value: "text",
      label: "Written answer",
    },
    {
      value: "nothing",
      label: "Nothing extra",
    },
  ],
};

export const pointsFilter: Filter = {
  key: "points",
  label: "Points",
  numeric: true,
  options: [
    {
      value: ">=50",
      label: "50 or more",
    },
    {
      value: "<50",
      label: "Less than 50",
    },
    {
      value: "10..100",
      label: "Between 10 and 100",
    },
  ],
};

const sortFilter: Filter = {
  key: "sort",
  label: "Sort",
  options: [
    {
      value: "most-points",
      label: "Most points",
    },
    {
      value: "fewest-points",
      label: "Fewest points",
    },
    {
      value: "name",
      label: "Name",
    },
  ],
};

const browseStatus: Filter = {
  key: "is",
  label: "Status",
  options: [
    {
      value: "open",
      label: "Open to you",
    },
    {
      value: "pinned",
      label: "Pinned",
    },
    {
      value: "waiting",
      label: "Awaiting review",
    },
    {
      value: "later",
      label: "Open again later",
    },
    {
      value: "done",
      label: "Done",
    },
    {
      value: "taken",
      label: "Taken",
    },
  ],
};

const manageStatus: Filter = {
  key: "is",
  label: "Status",
  options: [
    {
      value: "active",
      label: "Active",
    },
    {
      value: "suggested",
      label: "Suggested",
    },
    {
      value: "archived",
      label: "Archived",
    },
    {
      value: "removed",
      label: "Removed",
    },
  ],
};

export const browseTaskFilters = (categories: Iterable<string>): ReadonlyArray<Filter> => [
  categoryFilter(categories),
  browseStatus,
  ruleFilter,
  needsFilter,
  sortFilter,
  pointsFilter,
];

export const manageTaskFilters = (categories: Iterable<string>): ReadonlyArray<Filter> => [
  categoryFilter(categories),
  manageStatus,
  ruleFilter,
  needsFilter,
  sortFilter,
  pointsFilter,
];

interface FilterableTask {
  readonly title: string;
  readonly description: string;
  readonly categoryName: string;
  readonly points: number;
  readonly policy: TaskPolicy;
  readonly photoRequired: boolean;
  readonly textRequired: boolean;
}

export function searchableTask(task: FilterableTask, status: ReadonlyArray<string>) {
  const needs = [...(task.photoRequired ? ["photo"] : []), ...(task.textRequired ? ["text"] : [])];

  return {
    text: [task.title, task.description],
    values: {
      category: [task.categoryName],
      is: status,
      rule: [ruleValues[task.policy]],
      needs: needs.length > 0 ? needs : ["nothing"],
      points: task.points,
    },
  };
}

export function taskOrder(query: string, filters: ReadonlyArray<Filter>) {
  switch (selectedValue(query, sortFilter, filters)) {
    case "most-points":
      return (a: FilterableTask, b: FilterableTask) => b.points - a.points;
    case "fewest-points":
      return (a: FilterableTask, b: FilterableTask) => a.points - b.points;
    case "name":
      return (a: FilterableTask, b: FilterableTask) => a.title.localeCompare(b.title);
    case undefined:
    default:
      return undefined;
  }
}

export function narrowsResults(query: string, filters: ReadonlyArray<Filter>): boolean {
  const { words, terms } = parseQuery(query, filters);

  return words.length > 0 || terms.some(({ filter }) => filter.key !== sortFilter.key);
}
