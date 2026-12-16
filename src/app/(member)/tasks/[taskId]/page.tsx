import { Camera, ChevronLeft, PenLine } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { type FC, cache } from "react";
import { z } from "zod";
import { ProofPanel } from "./_components/panel";
import { PinButton } from "~/components/task/pinButton";
import { Badge } from "~/components/ui/badge";
import { Card, CardContent } from "~/components/ui/card";
import { userCanBrowseTasks, userCanSubmitProof } from "~/domain/rules";
import { proofService, taskService } from "~/infra";
import {
  canStillDo,
  describeTaskPolicy,
  describeUnavailability,
  taskAvailability,
} from "~/lib/taskLabels";
import { requireUser } from "~/lib/user";
import type { Task } from "~/domain/task";
import { describeDuration } from "~/lib/taskDuration";
import { formatDateTime } from "~/lib/utils";

async function readTaskId(params: PageProps<"/tasks/[taskId]">["params"]) {
  const { taskId } = await params;

  if (!z.uuid().safeParse(taskId).success) {
    notFound();
  }

  return taskId;
}

const loadTask = cache(async (taskId: string) =>
  taskService.getTask(await requireUser(userCanBrowseTasks), taskId),
);

export async function generateMetadata({
  params,
}: PageProps<"/tasks/[taskId]">): Promise<Metadata> {
  const item = await loadTask(await readTaskId(params));

  return { title: item?.task.title ?? "Task" };
}

const TaskPage: FC<PageProps<"/tasks/[taskId]">> = async ({ params }) => {
  const taskId = await readTaskId(params);
  const user = await requireUser(userCanBrowseTasks);

  const [item, reviewers, myProofs] = await Promise.all([
    loadTask(taskId),
    proofService.listReviewers(user),
    userCanSubmitProof(user) ? proofService.listMyProofs(user) : [],
  ]);

  if (!item) {
    notFound();
  }

  const { task, categoryName } = item;
  const latest = myProofs.find((entry) => entry.proof.taskId === task.id)?.proof;
  const rejection = latest?.status === "rejected" ? { reason: latest.rejectionReason } : null;

  const availability = taskAvailability(
    {
      ...item,
      policy: task.policy,
    },
    new Date(),
  );

  const done = availability === "done";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/tasks"
          className="inline-flex min-h-11 items-center gap-1 rounded-lg text-sm font-semibold text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="size-4" aria-hidden />
          Tasks
        </Link>
        <div className="flex items-center gap-1">
          {canStillDo(availability) && (
            <PinButton taskId={task.id} title={task.title} pinned={item.pinnedTimes > 0} />
          )}
          <Badge variant="points" className="px-3 py-1 text-sm tabular-nums">
            {task.points} pts
          </Badge>
        </div>
      </div>

      <TaskHeader task={task} categoryName={categoryName} />
      {task.description && (
        <Card>
          <CardContent>
            <p className="text-sm leading-relaxed whitespace-pre-wrap text-foreground/85">
              {task.description}
            </p>
          </CardContent>
        </Card>
      )}
      <ProofPanel
        taskId={task.id}
        points={task.points}
        photoRequired={task.photoRequired}
        photoInstructions={task.photoInstructions}
        textRequired={task.textRequired}
        reviewers={reviewers}
        rejection={rejection}
        status={item.userProofStatus === "approved" && !done ? null : item.userProofStatus}
        unavailable={describeUnavailability(
          {
            archived: task.archivedAt !== null,
            takenByAnother: item.takenByAnother,
            cooldownUntil: item.userCooldownUntil,
            now: new Date(),
          },
          formatDateTime,
        )}
      />
    </div>
  );
};

interface TaskHeaderProps {
  readonly task: Task;
  readonly categoryName: string;
}

const TaskHeader: FC<TaskHeaderProps> = ({ task, categoryName }) => {
  const cooldown = task.cooldownSeconds ? describeDuration(task.cooldownSeconds) : null;

  return (
    <header className="rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-card sm:p-6">
      <p className="text-sm text-muted-foreground">{categoryName}</p>
      <h1 className="mt-1 font-heading text-xl font-bold tracking-wide wrap-break-word uppercase sm:text-3xl">
        {task.title}
      </h1>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Badge>{describeTaskPolicy(task.policy)}</Badge>
        {cooldown && <Badge>every {cooldown}</Badge>}
        {task.photoRequired && (
          <Badge>
            <Camera className="size-3.5" aria-hidden />
            photo required
          </Badge>
        )}
        {task.textRequired && (
          <Badge>
            <PenLine className="size-3.5" aria-hidden />
            Written answer required
          </Badge>
        )}
      </div>
    </header>
  );
};

export default TaskPage;
