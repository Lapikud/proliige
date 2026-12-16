"use client";

import { Minus, Pin, Plus } from "lucide-react";
import Link from "next/link";
import type { FC } from "react";
import { maxPinnedTimes } from "~/domain/task";
import { describeTaskPolicy } from "~/lib/taskLabels";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Dialog, DialogHeader, DialogTrigger } from "~/components/ui/dialog";
import { EmptyState } from "~/components/ui/feedback";
import { SheetContent } from "~/components/ui/sheet";
import type { BrowsableTask } from "./list";
import { PinButton } from "~/components/task/pinButton";
import { usePinnedTimes } from "~/components/task/usePinnedTimes";

export const PinnedTasks: FC<{ readonly tasks: ReadonlyArray<BrowsableTask> }> = ({ tasks }) => {
  const total = tasks.reduce((sum, { plan }) => sum + plan.points, 0);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          title="Pinned tasks"
          className="shrink-0 tabular-nums max-md:px-3"
        >
          <Pin aria-hidden />
          <span className="max-md:sr-only">Pinned</span>
          {tasks.length > 0 && (
            <span className="font-normal text-muted-foreground">
              {tasks.length}
              <span className="max-md:sr-only"> · {total} pts</span>
            </span>
          )}
        </Button>
      </DialogTrigger>
      <SheetContent side="right">
        <DialogHeader
          title="Pinned tasks"
          description={
            tasks.length > 0
              ? `Worth ${String(total)} pts in total once approved.`
              : "Keep the tasks you plan to do in one place."
          }
        />
        {tasks.length === 0 && (
          <EmptyState
            title="No pinned tasks"
            description="Use the pin next to a task to add it here."
          />
        )}
        <ul className="list-none p-0">
          {tasks.map((task) => (
            <PinnedTask key={task.id} task={task} />
          ))}
        </ul>
      </SheetContent>
    </Dialog>
  );
};

const PinnedTask: FC<{ readonly task: BrowsableTask }> = ({ task }) => (
  <li className="flex items-center gap-2 border-b border-border/70 py-2 last:border-b-0">
    <PinButton taskId={task.id} title={task.title} pinned={task.pinned} />
    <div className="min-w-0 flex-1">
      <Link
        href={`/tasks/${task.id}`}
        className="font-semibold wrap-break-word hover:text-brand-ink"
      >
        {task.title}
      </Link>
      <p className="text-xs text-muted-foreground">
        {task.repeatable ? `${String(task.points)} pts each` : describeTaskPolicy(task.policy)}
        {task.plan.wait && ` · takes at least ${task.plan.wait}`}
      </p>
    </div>
    {task.repeatable && <RepeatCounter task={task} />}
    <Badge variant="points" className="shrink-0 tabular-nums">
      {task.plan.points} pts
    </Badge>
  </li>
);

const RepeatCounter: FC<{ readonly task: BrowsableTask }> = ({ task: { id, title, plan } }) => {
  const { setTimes, pending } = usePinnedTimes(id);

  return (
    <fieldset
      aria-label={`How many times to do ${title}`}
      className="inline-flex shrink-0 items-center rounded-xl border border-input bg-card"
    >
      <Button
        type="button"
        variant="ghost"
        className="size-9 rounded-r-none px-0"
        aria-label="One time fewer"
        disabled={pending || plan.times <= 1}
        onClick={() => {
          setTimes(plan.times - 1);
        }}
      >
        <Minus aria-hidden />
      </Button>
      <span
        aria-live="polite"
        className="flex h-9 min-w-8 items-center justify-center border-x border-input px-1 text-sm font-bold tabular-nums"
      >
        {plan.times}
        <span className="sr-only"> {plan.times === 1 ? "time" : "times"}</span>
      </span>
      <Button
        type="button"
        variant="ghost"
        className="size-9 rounded-l-none px-0"
        aria-label="One time more"
        disabled={pending || plan.times >= maxPinnedTimes}
        onClick={() => {
          setTimes(plan.times + 1);
        }}
      >
        <Plus aria-hidden />
      </Button>
    </fieldset>
  );
};
