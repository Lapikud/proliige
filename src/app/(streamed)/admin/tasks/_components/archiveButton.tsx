"use client";

import { Archive, ArchiveRestore } from "lucide-react";
import type { FC } from "react";
import { toast } from "sonner";
import { archiveTaskAction } from "~/actions/task";
import { errorToast } from "~/lib/errorToast";
import { useAction } from "~/lib/form";
import { undoToast } from "~/lib/undoToast";
import { Button } from "~/components/ui/button";
import type { TaskView } from "~/components/admin/task/model";

export const ArchiveTaskButton: FC<{ readonly task: TaskView }> = ({ task }) => {
  const archive = useAction(archiveTaskAction, {
    onSuccess: (_data, { archived }) => {
      if (!archived) {
        toast.success(`Reactivated "${task.title}".`);

        return;
      }

      undoToast(
        `Archived "${task.title}".`,
        () =>
          archiveTaskAction({
            taskId: task.id,
            archived: false,
          }),
        `Reactivated "${task.title}".`,
      );
    },
    onError: errorToast,
  });

  const label = `${task.archived ? "Reactivate" : "Archive"} ${task.title}`;
  const Icon = task.archived ? ArchiveRestore : Archive;

  return (
    <Button
      variant="subtle"
      size="sm"
      className="w-9 shrink-0 px-0"
      aria-label={label}
      title={label}
      pending={archive.pending}
      onClick={() => {
        archive.run({
          taskId: task.id,
          archived: !task.archived,
        });
      }}
    >
      <Icon aria-hidden />
    </Button>
  );
};
