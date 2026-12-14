"use client";

import { type FC, useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import { removeTaskAction } from "~/actions/task";
import { useAction } from "~/lib/form";
import { Button } from "../../ui/button";
import {
  ConfirmDialog,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "../../ui/dialog";
import { EmptyState } from "../../ui/feedback";
import type { CategoryView, TaskView } from "./model";
import { TaskForm } from "./taskForm";

export type TaskDialog =
  { kind: "create"; categoryId: string | undefined } | { kind: "edit"; taskId: string };

interface Props {
  readonly dialog: TaskDialog | null;
  readonly task: TaskView | undefined;
  readonly categories: Array<CategoryView>;
  readonly onClose: () => void;
}

export const TaskEditorDialog: FC<Props> = ({ dialog, task, categories, onClose }) => {
  const dirty = useRef(false);
  const [pending, setPending] = useState(false);
  const [confirming, setConfirming] = useState<"discard" | "remove" | null>(null);
  const remove = useAction(removeTaskAction, {
    onSuccess: () => {
      dirty.current = false;
      setPending(false);
      setConfirming(null);
      onClose();
      toast.success("Task removed. Its proofs and history were retained.");
    },
    onError: (message) => toast.error(message),
  });
  const onDirtyChange = useCallback((value: boolean) => {
    dirty.current = value;
  }, []);

  const close = () => {
    if (pending || remove.pending) return;
    if (dirty.current) {
      setConfirming("discard");

      return;
    }
    onClose();
  };
  const saved = () => {
    dirty.current = false;
    setPending(false);
    onClose();
  };

  return (
    <Dialog
      open={dialog !== null}
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent className="fixed inset-0 top-0 left-0 z-50 flex h-dvh w-full max-w-none translate-x-0 translate-y-0 flex-col overflow-hidden rounded-none border-0 bg-card p-0 text-card-foreground shadow-none outline-none md:top-1/2 md:left-1/2 md:h-auto md:max-h-[min(90dvh,900px)] md:w-[min(44rem,calc(100vw-2rem))] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-2xl md:border md:border-border md:shadow-card">
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-border px-4 py-4 sm:px-6">
          <div>
            <DialogTitle className="text-lg font-bold text-foreground">
              {dialog?.kind === "create" ? "New task" : "Edit task"}
            </DialogTitle>
            <DialogDescription className="mt-1 text-sm text-muted-foreground">
              Set the task details, points, category, and completion policy.
            </DialogDescription>
          </div>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={close}
            disabled={pending || remove.pending}
            aria-label="Close task editor"
          >
            Close
          </Button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {dialog?.kind === "edit" && !task ? (
            <EmptyState title="Task not found" description="This task may have been removed." />
          ) : (
            dialog && (
              <TaskForm
                key={task?.id ?? "new"}
                task={task}
                categoryId={dialog.kind === "create" ? dialog.categoryId : undefined}
                categories={categories}
                onDone={saved}
                onCancel={close}
                onDirtyChange={onDirtyChange}
                onPendingChange={setPending}
              />
            )
          )}
          {dialog?.kind === "edit" && task && !task.removed && (
            <section
              aria-labelledby="remove-task-heading"
              className="m-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive-soft p-4 sm:mx-5"
            >
              <div className="flex min-w-0 flex-col gap-1">
                <h3 id="remove-task-heading" className="text-sm font-bold text-destructive">
                  Remove task
                </h3>
                <p className="text-sm text-foreground/80">
                  Editing or archiving may be enough. Removing closes pending proofs and reverses
                  credited points.
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="danger"
                disabled={pending || remove.pending}
                onClick={() => {
                  setConfirming("remove");
                }}
              >
                Remove task…
              </Button>
            </section>
          )}
        </div>
        <ConfirmDialog
          open={confirming === "discard"}
          onOpenChange={(open) => {
            if (!open) setConfirming(null);
          }}
          title="Discard changes?"
          description="Your unsaved task changes will be lost."
          confirmLabel="Discard"
          pendingLabel="Discarding…"
          pending={false}
          onConfirm={() => {
            dirty.current = false;
            setConfirming(null);
            onClose();
          }}
        />
        {task && (
          <ConfirmDialog
            open={confirming === "remove"}
            onOpenChange={(open) => {
              if (!open) setConfirming(null);
            }}
            title={`Remove "${task.title}"?`}
            description="Its proofs stay, pending proofs close, and credited points are reversed. This cannot be undone."
            confirmLabel="Remove task"
            pendingLabel="Removing…"
            pending={remove.pending}
            onConfirm={() => {
              remove.run({ taskId: task.id });
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
};
