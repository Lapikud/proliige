"use client";

import { useSearchParams } from "next/navigation";
import { type FC, useEffect, useMemo, useState } from "react";
import { useQueryParam } from "~/lib/queryParam";
import { manageTaskFilters } from "~/lib/taskFilters";
import type { CategoryView, TaskDraft, TaskView } from "~/components/admin/task/model";
import { CategoryManagementDialog } from "./category/managementDialog";
import { type TaskDialog, TaskEditorDialog } from "./editorDialog";
import { TaskWorkspaceView } from "./workspaceView";
import { groupWorkspaceTasks } from "./workspaceState";

interface Props {
  readonly tasks: Array<TaskView>;
  readonly categories: Array<CategoryView>;
  readonly draft: TaskDraft | null;
}

export const TaskManager: FC<Props> = ({ tasks, categories, draft }) => {
  const searchParams = useSearchParams();
  const [query, setQuery] = useQueryParam("q");

  const [dialog, setDialog] = useState<TaskDialog | null>(
    () =>
      draft && {
        kind: "create",
        categoryId: draft.categoryId,
        draft,
      },
  );

  const [categoryDialogOpen, setCategoryDialogOpen] = useState(
    () => searchParams.get("categories") === "1",
  );

  const filters = useMemo(
    () => manageTaskFilters(categories.map(({ name }) => name)),
    [categories],
  );

  const groups = useMemo(
    () => groupWorkspaceTasks(tasks, categories, query, filters),
    [categories, tasks, query, filters],
  );

  const editedTask =
    dialog?.kind === "edit" ? tasks.find(({ id }) => id === dialog.taskId) : undefined;

  useEffect(() => {
    const url = new URL(globalThis.location.href);

    if (!url.searchParams.has("categories") && !url.searchParams.has("from")) {
      return;
    }

    url.searchParams.delete("categories");
    url.searchParams.delete("from");
    globalThis.history.replaceState(null, "", url);
  }, []);

  return (
    <>
      <TaskWorkspaceView
        categories={categories}
        groups={groups}
        query={query}
        filters={filters}
        onManageCategories={() => {
          setCategoryDialogOpen(true);
        }}
        onQueryChange={setQuery}
        onCreate={(categoryId) => {
          setDialog({
            kind: "create",
            categoryId,
          });
        }}
        onEdit={(task) => {
          setDialog({
            kind: "edit",
            taskId: task.id,
          });
        }}
      />
      <CategoryManagementDialog
        open={categoryDialogOpen}
        categories={categories}
        tasks={tasks}
        onOpenChange={setCategoryDialogOpen}
      />
      <TaskEditorDialog
        dialog={dialog}
        task={editedTask}
        categories={categories}
        onClose={() => {
          setDialog(null);
        }}
      />
    </>
  );
};
