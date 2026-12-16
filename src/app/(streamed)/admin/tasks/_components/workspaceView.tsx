"use client";

import { FolderTree, Plus } from "lucide-react";
import type { FC } from "react";
import { Button } from "~/components/ui/button";
import { Notice } from "~/components/ui/feedback";
import { FilterBar } from "~/components/ui/filterBar";
import { Page } from "~/components/ui/page";
import { SelectableAccordion } from "~/components/ui/selectableAccordion";
import { GroupTitle } from "~/components/ui/accordion";
import { TaskGroups } from "~/components/task/groups";
import { TaskBulkActions } from "./bulkActions";
import type { CategoryView, TaskView } from "~/components/admin/task/model";
import { TaskRow } from "~/components/task/row";
import { ArchiveTaskButton } from "./archiveButton";
import { SuggestionActions } from "./suggestionActions";
import { Badge } from "~/components/ui/badge";
import type { Filter } from "~/lib/searchQuery";
import { describeTaskPolicy } from "~/lib/taskLabels";
import type { TaskGroup } from "./workspaceState";
import { countOf } from "~/lib/utils";

interface Props {
  readonly categories: Array<CategoryView>;
  readonly groups: Array<TaskGroup>;
  readonly query: string;
  readonly filters: ReadonlyArray<Filter>;
  readonly onManageCategories: () => void;
  readonly onQueryChange: (query: string) => void;
  readonly onCreate: (categoryId?: string) => void;
  readonly onEdit: (task: TaskView) => void;
}

export const TaskWorkspaceView: FC<Props> = ({
  categories,
  groups,
  query,
  filters,
  onManageCategories,
  onQueryChange,
  onCreate,
  onEdit,
}) => {
  return (
    <Page
      title="Tasks"
      back={{
        href: "/admin",
        label: "Manage",
      }}
      description="Tasks grouped by category. Select tasks to move or archive them together."
    >
      {categories.length === 0 && (
        <Notice>
          Every task needs a category.{" "}
          <button type="button" onClick={onManageCategories} className="text-brand-ink underline">
            Create one first.
          </button>
        </Notice>
      )}

      <FilterBar
        label="Search tasks"
        query={query}
        filters={filters}
        onQueryChange={onQueryChange}
        count={countOf(
          groups.reduce((total, { tasks }) => total + tasks.length, 0),
          "task",
        )}
        disabled={categories.length === 0}
      >
        <Button
          variant="outline"
          size="icon"
          className="shrink-0"
          aria-label="Manage categories"
          title="Manage categories"
          onClick={onManageCategories}
        >
          <FolderTree aria-hidden />
        </Button>
        <Button
          className="max-sm:w-11 max-sm:px-0"
          aria-label="New task"
          title="New task"
          onClick={() => {
            onCreate();
          }}
          disabled={categories.length === 0}
        >
          <Plus aria-hidden />
          <span className="hidden sm:inline">New task</span>
        </Button>
      </FilterBar>

      <TaskGroups
        groupIds={groups.map(({ category }) => category.id)}
        query={query}
        onClear={() => {
          onQueryChange("");
        }}
      >
        {groups.map(({ category, tasks }) => (
          <SelectableAccordion
            key={category.id}
            value={category.id}
            label={category.name}
            title={<GroupTitle name={category.name} count={tasks.length} />}
            items={tasks}
            itemLabel={(task) => task.title}
            isItemDisabled={(task) => task.removed}
            renderItem={(task) => (
              <TaskRow
                title={task.title}
                policy={describeTaskPolicy(task.policy)}
                points={task.points}
                photoRequired={task.photoRequired}
                textRequired={task.textRequired}
                muted={task.archived || task.removed}
                disabled={task.removed}
                status={<TaskStatus task={task} />}
                aria-label={`Edit ${task.title}`}
                onClick={() => {
                  onEdit(task);
                }}
                opens={!task.suggestionPending}
                action={<TaskAction task={task} />}
              />
            )}
            actions={(selected, clear) => (
              <TaskBulkActions
                tasks={selected}
                categories={categories}
                categoryId={category.id}
                onDone={clear}
              />
            )}
            headerAction={
              <Button
                size="sm"
                variant="ghost"
                className="w-9 px-0"
                aria-label={`Add task to ${category.name}`}
                title={`Add task to ${category.name}`}
                onClick={() => {
                  onCreate(category.id);
                }}
              >
                <Plus className="size-4" aria-hidden />
              </Button>
            }
            empty={
              <p className="py-3 text-sm text-muted-foreground">
                No active tasks in this category.{" "}
                <Button
                  variant="link"
                  size="sm"
                  className="h-auto px-0"
                  onClick={() => {
                    onCreate(category.id);
                  }}
                >
                  Add a task
                </Button>
              </p>
            }
          />
        ))}
      </TaskGroups>
    </Page>
  );
};

const TaskStatus: FC<{ readonly task: TaskView }> = ({ task }) => {
  if (task.removed) {
    return <Badge variant="neutral">Removed</Badge>;
  }

  if (task.suggestionPending) {
    return <Badge variant="brand">Suggested by {task.suggestedBy ?? "a member"}</Badge>;
  }

  return task.archived ? <Badge>Archived</Badge> : null;
};

const TaskAction: FC<{ readonly task: TaskView }> = ({ task }) => {
  if (task.removed) {
    return <span className="w-9 shrink-0" />;
  }

  if (task.suggestionPending) {
    return <SuggestionActions task={task} />;
  }

  return <ArchiveTaskButton task={task} />;
};
