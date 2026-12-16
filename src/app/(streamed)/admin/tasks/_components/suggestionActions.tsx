"use client";

import { Check, X } from "lucide-react";
import { type FC, useState } from "react";
import { toast } from "sonner";
import { declineSuggestionAction, publishSuggestionAction } from "~/actions/task";
import { errorToast } from "~/lib/errorToast";
import { useAction } from "~/lib/form";
import { Button } from "~/components/ui/button";
import { ConfirmDialog } from "~/components/ui/dialog";
import type { TaskView } from "~/components/admin/task/model";

export const SuggestionActions: FC<{ readonly task: TaskView }> = ({ task }) => {
  const [confirming, setConfirming] = useState(false);

  const options = {
    onError: errorToast,
  };

  const publish = useAction(publishSuggestionAction, {
    ...options,
    onSuccess: () => {
      toast.success(`Published "${task.title}".`);
    },
  });

  const decline = useAction(declineSuggestionAction, {
    ...options,
    onSuccess: () => {
      setConfirming(false);
      toast.success(`Declined "${task.title}".`);
    },
  });

  const pending = publish.pending || decline.pending;

  return (
    <span className="flex shrink-0 gap-1">
      <Button
        variant="subtle"
        size="sm"
        className="w-9 px-0"
        aria-label={`Publish ${task.title}`}
        title={`Publish ${task.title}`}
        disabled={pending}
        pending={publish.pending}
        onClick={() => {
          publish.run({ taskId: task.id });
        }}
      >
        <Check aria-hidden />
      </Button>
      <Button
        variant="subtle"
        size="sm"
        className="w-9 px-0"
        aria-label={`Decline ${task.title}`}
        title={`Decline ${task.title}`}
        disabled={pending}
        onClick={() => {
          setConfirming(true);
        }}
      >
        <X aria-hidden />
      </Button>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`Decline "${task.title}"?`}
        description="The suggestion is deleted. This cannot be undone."
        confirmLabel="Decline"
        pendingLabel="Declining…"
        pending={decline.pending}
        onConfirm={() => {
          decline.run({ taskId: task.id });
        }}
      />
    </span>
  );
};
