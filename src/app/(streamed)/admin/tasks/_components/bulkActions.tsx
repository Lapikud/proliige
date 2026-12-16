"use client";

import { toast } from "sonner";
import { moveTasksAction, setTasksArchivedAction, undoMoveTasksAction } from "~/actions/task";
import { useAction } from "~/lib/form";
import { undoToast } from "~/lib/undoToast";
import { ErrorState } from "~/components/ui/feedback";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MoreButton,
} from "~/components/ui/menu";
import type { CategoryView, TaskView } from "~/components/admin/task/model";
import { countOf } from "~/lib/utils";

interface Props {
  readonly tasks: Array<TaskView>;
  readonly categories: Array<CategoryView>;
  readonly categoryId: string;
  readonly onDone: () => void;
}

export function TaskBulkActions({ tasks, categories, categoryId, onDone }: Props) {
  const destinations = categories.filter(({ id }) => id !== categoryId);
  const activeIds = tasks.filter(({ archived }) => !archived).map(({ id }) => id);
  const archivedIds = tasks.filter(({ archived }) => archived).map(({ id }) => id);

  const move = useAction(moveTasksAction, {
    onSuccess: (moves) => {
      onDone();

      if (moves.length === 0) {
        return;
      }

      undoToast(
        `Moved ${countOf(moves.length, "task")}.`,
        () => undoMoveTasksAction({ moves }),
        `Moved ${countOf(moves.length, "task")} back.`,
      );
    },
  });

  const archive = useAction(setTasksArchivedAction, {
    onSuccess: (changedIds) => {
      onDone();

      if (changedIds.length === 0) {
        return;
      }

      undoToast(
        `Archived ${countOf(changedIds.length, "task")}.`,
        () =>
          setTasksArchivedAction({
            taskIds: changedIds,
            archived: false,
          }),
        `Reactivated ${countOf(changedIds.length, "task")}.`,
      );
    },
  });

  const reactivate = useAction(setTasksArchivedAction, {
    onSuccess: (changedIds) => {
      onDone();

      if (changedIds.length > 0) {
        toast.success(`Reactivated ${countOf(changedIds.length, "task")}.`);
      }
    },
  });

  const pending = move.pending || archive.pending || reactivate.pending;
  const error = move.error ?? archive.error ?? reactivate.error;

  return (
    <>
      <Menu>
        <MoreButton
          label="Actions for selected tasks"
          size="sm"
          variant="subtle"
          className="w-9 px-0"
          pending={pending}
        />
        <MenuContent align="start">
          <MenuSub>
            <MenuSubTrigger disabled={destinations.length === 0}>Move to</MenuSubTrigger>
            <MenuSubContent>
              {destinations.map((category) => (
                <MenuItem
                  key={category.id}
                  onSelect={() => {
                    move.run({
                      taskIds: tasks.map(({ id }) => id),
                      categoryId: category.id,
                    });
                  }}
                >
                  {category.name}
                </MenuItem>
              ))}
            </MenuSubContent>
          </MenuSub>
          {activeIds.length > 0 && (
            <MenuItem
              onSelect={() => {
                archive.run({
                  taskIds: activeIds,
                  archived: true,
                });
              }}
            >
              Archive {countOf(activeIds.length, "task")}
            </MenuItem>
          )}
          {archivedIds.length > 0 && (
            <MenuItem
              onSelect={() => {
                reactivate.run({
                  taskIds: archivedIds,
                  archived: false,
                });
              }}
            >
              Reactivate {countOf(archivedIds.length, "task")}
            </MenuItem>
          )}
        </MenuContent>
      </Menu>
      {error && (
        <div className="w-full">
          <ErrorState description={error} />
        </div>
      )}
    </>
  );
}
