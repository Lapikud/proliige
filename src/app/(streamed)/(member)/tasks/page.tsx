import type { Metadata } from "next";
import Link from "next/link";
import type { FC } from "react";
import { TaskList } from "./_components/list";
import { Button } from "~/components/ui/button";
import { Page } from "~/components/ui/page";
import { taskService } from "~/infra";
import { taskAvailability } from "~/lib/taskLabels";
import { describeDuration } from "~/lib/taskDuration";
import { formatDate } from "~/lib/utils";
import { planRepeats } from "~/domain/task";
import { userCanBrowseTasks, userCanAddOwnTask } from "~/domain/rules";
import { requireUser } from "~/lib/user";

export const metadata: Metadata = { title: "Tasks" };

const TasksPage: FC = async () => {
  const user = await requireUser(userCanBrowseTasks);
  const items = await taskService.listOpenTasks(user);
  const now = new Date();

  const tasks = items.map((item) => {
    const { waitSeconds, ...plan } = planRepeats(item.task, item.pinnedTimes);

    return {
      id: item.task.id,
      title: item.task.title,
      description: item.task.description,
      categoryId: item.task.categoryId,
      categoryName: item.categoryName,
      points: item.task.points,
      policy: item.task.policy,
      photoRequired: item.task.photoRequired,
      textRequired: item.task.textRequired,
      availability: taskAvailability(
        {
          ...item,
          policy: item.task.policy,
        },
        now,
      ),
      cooldownUntil: item.userCooldownUntil && formatDate(item.userCooldownUntil),
      pinned: item.pinnedTimes > 0,
      repeatable: item.task.policy === "repeatable",
      plan: {
        ...plan,
        wait: waitSeconds > 0 ? describeDuration(waitSeconds) : null,
      },
    };
  });

  const open = tasks.filter((task) => task.availability === "open").length;

  return (
    <Page
      title="Tasks"
      description={`${open} available to you now. Do one, submit proof, and a reviewer approves it for points.`}
      actions={
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="ghost">
            <Link href="/tasks/suggest">Suggest a task</Link>
          </Button>
          {userCanAddOwnTask(user) && (
            <Button asChild variant="outline">
              <Link href="/tasks/new">Add your own task</Link>
            </Button>
          )}
        </div>
      }
    >
      <TaskList tasks={tasks} />
    </Page>
  );
};

export default TasksPage;
