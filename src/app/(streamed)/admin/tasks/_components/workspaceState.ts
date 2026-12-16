import { type Filter, matchesQuery, parseQuery } from "~/lib/searchQuery";
import { narrowsResults, searchableTask, taskOrder } from "~/lib/taskFilters";
import type { CategoryView, TaskView } from "~/components/admin/task/model";

export interface TaskGroup {
  category: CategoryView;
  tasks: Array<TaskView>;
}

function statusOf(task: TaskView): string {
  if (task.removed) {
    return "removed";
  }

  if (task.archived) {
    return "archived";
  }

  return task.suggestionPending ? "suggested" : "active";
}

export function groupWorkspaceTasks(
  tasks: Array<TaskView>,
  categories: Array<CategoryView>,
  query: string,
  filters: ReadonlyArray<Filter>,
): Array<TaskGroup> {
  const parsed = parseQuery(query, filters);
  const statusChosen = parsed.terms.some(({ filter, negated }) => filter.key === "is" && !negated);
  const order = taskOrder(query, filters);

  const shown = tasks.filter((task) => {
    const status = statusOf(task);

    return (
      (statusChosen || status !== "archived") &&
      matchesQuery(parsed, searchableTask(task, [status]))
    );
  });

  const groups = categories.map((category) => {
    const own = shown.filter(({ categoryId }) => categoryId === category.id);

    return {
      category,
      tasks: order ? own.toSorted(order) : own,
    };
  });

  return narrowsResults(query, filters)
    ? groups.filter(({ tasks: visibleTasks }) => visibleTasks.length > 0)
    : groups;
}
