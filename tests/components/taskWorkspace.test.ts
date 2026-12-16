import { describe, expect, it } from "vitest";
import type { CategoryView, TaskView } from "~/components/admin/task/model";
import { groupWorkspaceTasks } from "~/app/(streamed)/admin/tasks/_components/workspaceState";
import { manageTaskFilters } from "~/lib/taskFilters";

const categories: Array<CategoryView> = [
  {
    id: "food",
    name: "Food",
    slug: "food",
  },
  {
    id: "home",
    name: "Home",
    slug: "home",
  },
  {
    id: "empty",
    name: "Empty",
    slug: "empty",
  },
];

const tasks: Array<TaskView> = [
  {
    id: "task-1",
    title: "Bake bread",
    description: "Use the rye flour",
    categoryId: "food",
    categoryName: "Food",
    points: 5,
    policy: "one_per_user",
    cooldownSeconds: null,
    photoRequired: false,
    photoInstructions: null,
    textRequired: false,
    showOnFeed: true,
    archived: false,
    removed: false,
    suggestedBy: null,
    suggestionPending: false,
  },
  {
    id: "task-2",
    title: "Clean room",
    description: "Put away toys",
    categoryId: "home",
    categoryName: "Home",
    points: 3,
    policy: "single_winner",
    cooldownSeconds: null,
    photoRequired: false,
    photoInstructions: null,
    textRequired: false,
    showOnFeed: true,
    archived: true,
    removed: false,
    suggestedBy: null,
    suggestionPending: false,
  },
  {
    id: "task-3",
    title: "Retired task",
    description: "Historical",
    categoryId: "food",
    categoryName: "Food",
    points: 2,
    policy: "repeatable",
    cooldownSeconds: null,
    photoRequired: false,
    photoInstructions: null,
    textRequired: false,
    showOnFeed: true,
    archived: true,
    removed: true,
    suggestedBy: null,
    suggestionPending: false,
  },
];

const filters = manageTaskFilters(categories.map(({ name }) => name));

describe("task workspace grouping", () => {
  it("shows active tasks and empty categories by default", () => {
    const groups = groupWorkspaceTasks(tasks, categories, "", filters);

    expect(
      groups.map(({ category, tasks: groupTasks }) => [category.name, groupTasks.length]),
    ).toEqual([
      ["Food", 2],
      ["Home", 0],
      ["Empty", 0],
    ]);
  });

  it("searches task titles and descriptions and omits non-matching categories", () => {
    const groups = groupWorkspaceTasks(tasks, categories, "RYE", filters);

    expect(groups.map(({ category }) => category.name)).toEqual(["Food"]);
    expect(groups[0]?.tasks.map(({ id }) => id)).toEqual(["task-1"]);
  });

  it("keeps removed tasks visible regardless of archive visibility", () => {
    const groups = groupWorkspaceTasks(tasks, categories, "", filters);

    expect(groups[0]?.tasks.map(({ id }) => id)).toEqual(["task-1", "task-3"]);
  });

  it("shows archived tasks only when asked for", () => {
    const groups = groupWorkspaceTasks(tasks, categories, "is:archived", filters);

    expect(groups.map(({ category }) => category.name)).toEqual(["Home"]);
    expect(groups[0]?.tasks.map(({ id }) => id)).toEqual(["task-2"]);
  });

  it("keeps empty categories and archived tasks as they were when only sorting", () => {
    const groups = groupWorkspaceTasks(tasks, categories, "sort:fewest-points", filters);

    expect(groups.map(({ tasks: groupTasks }) => groupTasks.map(({ id }) => id))).toEqual([
      ["task-3", "task-1"],
      [],
      [],
    ]);
  });

  it("keeps archived tasks hidden when a status is excluded", () => {
    const groups = groupWorkspaceTasks(tasks, categories, "-is:removed", filters);

    expect(groups.flatMap(({ tasks: groupTasks }) => groupTasks.map(({ id }) => id))).toEqual([
      "task-1",
    ]);
  });
});
